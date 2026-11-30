-- Optional server attestation kept outside the original trip payload and digest.
-- The same append-only migration must be applied on every trip shard.
alter table trip_observations add column forecast_witness text
  check (forecast_witness is null or (json_valid(forecast_witness) and length(forecast_witness) <= 256));
