ALTER TABLE injection_pod_reservations
    DROP CONSTRAINT IF EXISTS injection_pod_reservations_status_check;

ALTER TABLE injection_pod_reservations
    ADD CONSTRAINT injection_pod_reservations_status_check
    CHECK (status IN ('starting', 'active', 'deleting', 'preserved'));

ALTER TABLE injection_pod_reservations
    ADD COLUMN IF NOT EXISTS preserved_until TIMESTAMPTZ;

UPDATE injection_pod_reservations
SET preserved_until = updated_at + INTERVAL '30 minutes'
WHERE status = 'preserved' AND preserved_until IS NULL;

