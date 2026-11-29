import { enforceRateLimits, fetchWithTimeout, GatewayError } from "./public-gateway.ts";
import { tripStorageMode } from "./trip-store.ts";
import { externalOwnerSubject, normalizeCloudflareGatewayUrl, tripGatewaySignature } from "./trip-storage.js";
import { TRIP_FORECAST_WITNESS_PATH } from "./trip-forecast-witness-contract.js";

export function tripForecastWitnessEnabled() {
  return Deno.env.get("TRIP_FORECAST_WITNESS_ENABLED") === "true";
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
    || BigInt(revision) > 9223372036854775807n
    || (source !== "stored" && !(source === "default" && revision === "0"))) return null;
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
  await enforceRateLimits(request, "trip-forecast-witness", { minute: 4, hour: 24, globalDay: 24 });
  const preference = await readEnabledStatisticsPreference(request);
  if (!preference) return false;
  const secret = Deno.env.get("TRIP_PSEUDONYM_SECRET_V1");
  if (!secret) throw new GatewayError(503, "TRIP_FORECAST_WITNESS_UNAVAILABLE");
  const owner = await externalOwnerSubject({ userId, secret });
  const identity = { trip_id: tripId, client_observation_id: clientObservationId, owner_subject: owner.subject };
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
