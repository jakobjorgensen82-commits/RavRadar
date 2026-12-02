import { fetchWithTimeout, GatewayError } from "./public-gateway.ts";
import { tripStorageMode } from "./trip-store.ts";
import { externalOwnerSubject, normalizeCloudflareGatewayUrl, tripGatewaySignature } from "./trip-storage.js";
import { TRIP_FORECAST_WITNESS_PATH } from "./trip-forecast-witness-contract.js";

const WITNESS_RATE_SCOPE = "trip-forecast-witness";

export function tripForecastWitnessEnabled() {
  return Deno.env.get("TRIP_FORECAST_WITNESS_ENABLED") === "true";
}

async function consumeWitnessLimit(window: string, subjectHash: string, limit: number, windowSeconds: number) {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new GatewayError(503, "RATE_LIMIT_NOT_CONFIGURED");
  const headers: Record<string, string> = { apikey: serviceKey, "Content-Type": "application/json" };
  if (!serviceKey.startsWith("sb_secret_")) headers.Authorization = `Bearer ${serviceKey}`;
  const response = await fetchWithTimeout(new URL("/rest/v1/rpc/consume_public_request_limit", url), {
    method: "POST",
    headers,
    body: JSON.stringify({ p_scope: `${WITNESS_RATE_SCOPE}:${window}`, p_subject_hash: subjectHash,
      p_limit: limit, p_window_seconds: windowSeconds }),
    redirect: "error",
  }, 5_000);
  if (!response.ok) throw new GatewayError(503, "RATE_LIMIT_UNAVAILABLE");
  return (await response.json()) === true;
}

async function enforceWitnessClientLimits(request: Request) {
  const secret = Deno.env.get("PUBLIC_RATE_LIMIT_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new GatewayError(503, "RATE_LIMIT_NOT_CONFIGURED");
  // Match the existing client buckets when separating the daily quota.
  const forwarded = request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip")
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const agent = request.headers.get("user-agent") || "unknown";
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(`${WITNESS_RATE_SCOPE}|${forwarded}|${agent}`));
  const subject = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const checks = await Promise.all([consumeWitnessLimit("minute", subject, 4, 60),
    consumeWitnessLimit("hour", subject, 24, 3600)]);
  if (checks.some(allowed => !allowed)) throw new GatewayError(429, "RATE_LIMITED");
}

async function readEnabledStatisticsPreference(request: Request) {
  const url = Deno.env.get("SUPABASE_URL");
  const apikey = Deno.env.get("SUPABASE_ANON_KEY");
  const authorization = request.headers.get("authorization");
  if (!url || !apikey || !authorization) return null;
  const preferenceUrl = new URL("/rest/v1/rpc/get_own_statistics_preference", url);
  const response = await fetchWithTimeout(preferenceUrl, {
    method: "POST",
    headers: { apikey, authorization, "Content-Type": "application/json" },
    body: "{}",
  }, 3_000);
  if (!response.ok) return null;
  const { enabled, source, revision } = await response.json() ?? {};
  if (enabled !== true || typeof revision !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(revision)
    || BigInt(revision) > 9223372036854775807n || source !== "stored") return null;
  return { source, revision };
}

async function callWitnessGateway(body: Record<string, unknown>) {
  const gateway = Deno.env.get("CLOUDFLARE_TRIP_GATEWAY_URL");
  const secret = Deno.env.get("TRIP_GATEWAY_SHARED_SECRET");
  if (!gateway || !secret) throw new GatewayError(503, "TRIP_FORECAST_WITNESS_UNAVAILABLE");
  const origin = normalizeCloudflareGatewayUrl(gateway);
  const timestamp = String(Date.now());
  const bodyText = JSON.stringify(body);
  const signature = await tripGatewaySignature({
    secret, timestamp, method: "POST", pathname: TRIP_FORECAST_WITNESS_PATH, bodyText,
  });
  const response = await fetchWithTimeout(origin + TRIP_FORECAST_WITNESS_PATH, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RavRadar-Signature": signature,
      "X-RavRadar-Timestamp": timestamp,
    },
    body: bodyText,
    redirect: "error",
  }, 3_000);
  if (!response.ok) throw new GatewayError(503, "TRIP_FORECAST_WITNESS_UNAVAILABLE");
  const result = await response.json();
  if (result?.ok !== true) throw new GatewayError(503, "TRIP_FORECAST_WITNESS_UNAVAILABLE");
  return result;
}

let lookupRunning = false;

export async function captureOwnTripForecastWitness(request: Request, userId: string, tripId: string, clientObservationId: string) {
  if (!tripForecastWitnessEnabled() || tripStorageMode() !== "d1") return false;
  await enforceWitnessClientLimits(request);
  const preference = await readEnabledStatisticsPreference(request);
  if (!preference) return false;
  const secret = Deno.env.get("TRIP_PSEUDONYM_SECRET_V1");
  if (!secret) throw new GatewayError(503, "TRIP_FORECAST_WITNESS_UNAVAILABLE");
  const owner = await externalOwnerSubject({ userId, secret });
  const identity = { trip_id: tripId, client_observation_id: clientObservationId, owner_subject: owner.subject };
  if (!(await consumeWitnessLimit("global-day", "global", 24, 86400))) throw new GatewayError(429, "RATE_LIMITED");
  const { candidate } = await callWitnessGateway(identity);
  if (!candidate || lookupRunning) return false;

  // Serialize the large forecast-hour reads within an isolate. The existing
  // central rate limiter also caps the total across all isolates.
  lookupRunning = true;
  try {
    const { readTripForecastWitness } = await import("./trip-forecast-witness.js");
    const witness = await readTripForecastWitness(candidate.payload);
    if (!witness || !tripForecastWitnessEnabled() || tripStorageMode() !== "d1") return false;
    const currentPreference = await readEnabledStatisticsPreference(request);
    if (!currentPreference || currentPreference.source !== preference.source
      || currentPreference.revision !== preference.revision) return false;
    const result = await callWitnessGateway({ ...identity, payload_sha256: candidate.payload_sha256, witness });
    return result.witness_stored === true;
  } finally {
    lookupRunning = false;
  }
}
