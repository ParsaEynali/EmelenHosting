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


-- Backfill service records for all already-paid orders, without duplicating existing services.
INSERT INTO hosting_services
  (user_id, order_id, product_id, plan_id, status, resources, activated_at,
   hostname, provisioned_at, control_state)
SELECT o.user_id, o.id, pl.product_id, pl.id, 'ACTIVE',
  jsonb_build_object(
    'storageMb', pl.storage_mb,
    'ramMb', pl.ram_mb,
    'cpuCores', pl.cpu_cores,
    'bandwidthGb', pl.bandwidth_gb,
    'websites', pl.websites,
    'features', pl.features
  ),
  COALESCE(o.updated_at, NOW()),
  'srv-' || LEFT(REPLACE(o.id::text, '-', ''), 10) || '.elemenhost.app',
  COALESCE(o.updated_at, NOW()),
  jsonb_build_object(
    'phpVersion', '8.3',
    'nodeVersion', '22 LTS',
    'pythonVersion', '3.12',
    'diskUsageMb', 64,
    'bandwidthUsedGb', 0.4,
    'sslEnabled', TRUE,
    'databases', jsonb_build_array(
      jsonb_build_object('name', 'eh_' || LEFT(REPLACE(o.id::text, '-', ''), 8) || '_main', 'engine', 'PostgreSQL 16', 'sizeMb', 24, 'status', 'ACTIVE')
    ),
    'domains', jsonb_build_array(
      jsonb_build_object('name', 'srv-' || LEFT(REPLACE(o.id::text, '-', ''), 10) || '.elemenhost.app', 'type', 'Primary', 'status', 'ACTIVE')
    ),
    'emailAccounts', '[]'::jsonb,
    'ftpAccounts', '[]'::jsonb,
    'backups', jsonb_build_array(
      jsonb_build_object('id', gen_random_uuid(), 'label', 'Initial service snapshot', 'createdAt', NOW(), 'sizeMb', 64)
    ),
    'cronJobs', '[]'::jsonb,
    'files', jsonb_build_array(
      jsonb_build_object('name', 'public_html', 'kind', 'directory', 'size', '—'),
      jsonb_build_object('name', 'logs', 'kind', 'directory', 'size', '—'),
      jsonb_build_object('name', 'README.txt', 'kind', 'file', 'size', '1.2 KB')
    ),
    'lastActions', '[]'::jsonb
  )
FROM orders o
JOIN plans pl ON pl.id = o.plan_id
WHERE o.status IN ('PAID', 'ACTIVE', 'COMPLETED')
ON CONFLICT (order_id) DO NOTHING;

UPDATE hosting_services s
SET resources = COALESCE(s.resources, '{}'::jsonb) || jsonb_build_object(
  'storageMb', pl.storage_mb,
  'ramMb', pl.ram_mb,
  'cpuCores', pl.cpu_cores,
  'bandwidthGb', pl.bandwidth_gb,
  'websites', pl.websites,
  'features', pl.features
)
FROM plans pl
WHERE pl.id = s.plan_id AND s.status = 'ACTIVE';
