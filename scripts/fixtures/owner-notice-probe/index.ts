import { requireAuthenticatedUserId } from "../_shared/public-gateway.ts";
import { tripGatewaySignature, verifyTripGatewaySignature } from "../_shared/trip-storage.js";
import { readInactivityNoticeDelivery } from "../_shared/inactivity-notice-mail.mjs";
import { createHostedOwnerNoticeProbe } from "./hosted-owner-adapter-v1/hosted-owner-notice-probe.mjs";
import reservation from "./reservation.mjs";

const ADMIN_ORIGIN = "https://ravradar.dk";
const PATH = "/inactivity-notice-owner-probe";
const CORS = {
  "Access-Control-Allow-Origin": ADMIN_ORIGIN,
  "Access-Control-Allow-Methods": "POST",
  "Access-Control-Allow-Headers": "apikey, authorization",
  "Cache-Control": "no-store",
  "Vary": "Origin",
};

type Reservation = {
  ownerId: string;
  recipient: string;
  noticeId: string;
  reservedAt: number;
  expiresAt: number;
  inactivityCopy?: true;
};

function notFound() {
  return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}

async function optionsBodyIsEmpty(request: Request) {
  if (request.body === null) return true;
  if (request.bodyUsed || request.body.locked) return false;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<{ ok: boolean; result?: ReadableStreamReadResult<Uint8Array> }> | undefined;
  let empty = false;
  const timeout = Symbol("timeout");
  try {
    reader = request.body.getReader();
    // The same absolute bound covers zero-length chunks as well as the EOF.
    const deadline = new Promise<typeof timeout>((resolve) => { timer = setTimeout(() => resolve(timeout), 1_000); });
    for (let count = 0; count < 4; count++) {
      pending = reader.read().then((result) => ({ ok: true, result }), () => ({ ok: false }));
      const observed = await Promise.race([pending, deadline]);
      if (observed === timeout || !observed.ok) break;
      if (observed.result!.done) { empty = true; break; }
      if (!(observed.result!.value instanceof Uint8Array) || observed.result!.value.byteLength !== 0) break;
    }
  } catch {
    empty = false;
  } finally {
    clearTimeout(timer);
    if (reader) {
      // No timed-out read is abandoned. Cancel once, observe settlement, and
      // release our lock; unknown cancellation can never authorize a request.
      let settleTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        const closed = reader.closed.then(() => true, () => false);
        const cancelled = reader.cancel().then(() => true, () => false);
        const settled = await Promise.race([
          Promise.all([cancelled, closed, pending ?? Promise.resolve(null)]).then(([cancel, close]) => cancel && close),
          new Promise<false>((resolve) => { settleTimer = setTimeout(() => resolve(false), 250); }),
        ]);
        if (!settled) empty = false;
      } catch {
        empty = false;
      } finally {
        clearTimeout(settleTimer);
        try { reader.releaseLock(); } catch { empty = false; }
      }
    }
  }
  return empty;
}

function reportGatewayGuard(request: Request, bindingPresent: boolean, category: string, window = "UNOBSERVED") {
  if (request.method !== "OPTIONS") return;
  try {
    const url = new URL(request.url);
    console.info("OWNER_NOTICE_PROBE_GATEWAY_GUARD", {
      bindingPresent,
      pathClass: url.pathname === PATH ? "FUNCTION" : url.pathname === "/functions/v1" + PATH ? "PUBLIC" : "OTHER",
      queryPresent: url.search !== "",
      originMatches: request.headers.get("origin") === ADMIN_ORIGIN,
      requestedMethodMatches: request.headers.get("access-control-request-method") === "POST",
      bodyPointerPresent: request.body !== null,
      window,
      category,
    });
  } catch {
    // Private diagnostics cannot alter the existing response or authorize mail.
  }
}

export function createOwnerNoticeEdgeHandler(binding: Reservation | null) {
  if (!binding) return (request: Request) => {
    reportGatewayGuard(request, false, "BINDING_MISSING", "UNBOUND");
    return notFound();
  };

  const { ownerId, recipient, noticeId, reservedAt, expiresAt, inactivityCopy = false } = binding;
  const handleProbe = createHostedOwnerNoticeProbe({
    ownerId, recipient, noticeId, reservedAt, expiresAt, inactivityCopy,
    projectUrl: Deno.env.get("SUPABASE_URL"),
    anonKey: Deno.env.get("SUPABASE_ANON_KEY"),
    requireAuthenticatedUserId,
    sign: tripGatewaySignature,
    verifySignature: verifyTripGatewaySignature,
    readSecret: (name: string) => Deno.env.get(name),
    fetchImpl: fetch,
  });

  return async (request: Request) => {
    // Reserve two seconds of the admin button's 25 s budget for the response.
    const receiptDeadline = Math.min(expiresAt, Date.now() + 23_000);
    const url = new URL(request.url);
    const reject = (category: string, window = "UNOBSERVED") => {
      reportGatewayGuard(request, true, category, window);
      return notFound();
    };
    if (url.pathname !== PATH && url.pathname !== "/functions/v1" + PATH) return reject("PATH_REJECTED");
    if (url.search) return reject("QUERY_REJECTED");
    if (request.headers.get("origin") !== ADMIN_ORIGIN) return reject("ORIGIN_REJECTED");
    if (request.method === "OPTIONS") {
      if (request.headers.get("access-control-request-method") !== "POST") return reject("REQUESTED_METHOD_REJECTED");
      if (!await optionsBodyIsEmpty(request)) return reject("BODY_NOT_PROVED_EMPTY");
      if (Date.now() < reservedAt) return reject("WINDOW_REJECTED", "BEFORE");
      if (Date.now() >= expiresAt) return reject("WINDOW_REJECTED", "AFTER");
      reportGatewayGuard(request, true, "OPTIONS_ACCEPTED", "IN");
      return new Response(null, { status: 204, headers: CORS });
    }
    // Hosted gateways can expose a physically empty POST as a body stream.
    // Only a proved empty EOF may cross the unchanged bodyless inner boundary.
    const probeRequest = request.method === "POST" && request.body !== null
      && await optionsBodyIsEmpty(request)
      ? new Request(request.url, {
        method: request.method, headers: request.headers, signal: request.signal,
      }) : request;
    const response = await handleProbe(probeRequest);
    if (response.status === 200 && inactivityCopy) {
      try {
        const { providerId } = await response.clone().json();
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(providerId));
        const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        console.info("ACCOUNT_INACTIVITY_TEST_SEND_ACCEPTED", hex);
      } catch {
        // Mail acceptance is independent of this diagnostic.
      }
    }
    if (response.status === 200 && Date.now() < receiptDeadline) {
      // Only the authenticated, one-recipient acceptance can authorize this read.
      // Keep the admin response and send result unchanged.
      try {
        const { providerId } = await response.clone().json();
        const stopAt = Math.min(receiptDeadline, Date.now() + 8_000);
        if (Date.now() < stopAt) {
          const checkDelivery = () => readInactivityNoticeDelivery({
            key: Deno.env.get("RAVRADAR_RESEND_NOTICE_SEND_KEY"),
            providerId, recipient, probe: !inactivityCopy,
            signal: AbortSignal.timeout(Math.max(1, Math.min(3_000, stopAt - Date.now()))),
          });
          let delivery = await checkDelivery();
          // The provider can accept the test mail before recording delivery.
          if (delivery === "pending" && stopAt - Date.now() > 2_000) {
            await new Promise(resolve => setTimeout(resolve, 2_000));
            if (Date.now() < stopAt) delivery = await checkDelivery();
          }
          console.info("OWNER_NOTICE_PROBE_PROVIDER_DELIVERY", delivery);
        }
      } catch {
        console.info("OWNER_NOTICE_PROBE_PROVIDER_DELIVERY", "unavailable");
      }
    }
    for (const [header, value] of Object.entries(CORS)) response.headers.set(header, value);
    return response;
  };
}

Deno.serve(createOwnerNoticeEdgeHandler(reservation));
