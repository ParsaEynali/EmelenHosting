ALTER TABLE hosting_services
  ADD COLUMN IF NOT EXISTS hostname VARCHAR(255),
  ADD COLUMN IF NOT EXISTS control_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS provisioned_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS service_terminal_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES hosting_services(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  command VARCHAR(160) NOT NULL,
  output TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_terminal_events_service
  ON service_terminal_events(service_id, created_at DESC);

-- Existing paid services are made available in the service workspace.
UPDATE hosting_services
SET hostname = COALESCE(hostname, 'node-' || LEFT(REPLACE(id::text, '-', ''), 10) || '.elemenhost.local'),
    provisioned_at = COALESCE(provisioned_at, activated_at, created_at),
    control_state = CASE WHEN control_state = '{}'::jsonb THEN
      jsonb_build_object(
        'phpVersion', '8.3',
        'nodeVersion', '22 LTS',
        'pythonVersion', '3.12',
        'diskUsageMb', 0,
        'bandwidthUsedGb', 0,
        'databases', '[]'::jsonb,
        'domains', '[]'::jsonb,
        'emailAccounts', '[]'::jsonb,
        'backups', '[]'::jsonb,
        'sslEnabled', TRUE
      )
      ELSE control_state END
WHERE status = 'ACTIVE';
