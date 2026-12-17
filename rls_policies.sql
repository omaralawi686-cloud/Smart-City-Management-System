-- =====================================================================
-- SMART CITY MANAGEMENT SYSTEM — Row Level Security policies
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Run AFTER schema.sql. Safe to re-run.
-- =====================================================================
--
-- WHY THIS FILE EXISTS
-- RLS was enabled on these tables without any policies, so the public API
-- role received empty arrays for every table except districts (and writes
-- failed with "violates row-level security policy").
--
-- SECURITY NOTE
-- This project currently uses a role-based DEMO login in the frontend.
-- The seeded users table is not connected to Supabase Auth, so the
-- policies below intentionally allow the anon/authenticated API roles to
-- read the tables the demo UI needs and to write operational data
-- (service requests, devices, readings, maintenance tasks).
-- For a real deployment, replace the `USING (true)` policies with
-- auth.uid()/JWT-role based policies and require real authentication.
-- =====================================================================

-- 1. Enable RLS on every application table (idempotent)
ALTER TABLE roles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE districts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizens          ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees         ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_requests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_devices       ENABLE ROW LEVEL SECURITY;
ALTER TABLE sensor_readings   ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log         ENABLE ROW LEVEL SECURITY;

-- 2. Table privileges for the API roles (needed if defaults were revoked)
GRANT SELECT ON
    roles, departments, districts, citizens, employees,
    service_requests, iot_devices, sensor_readings, maintenance_tasks, audit_log
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON service_requests  TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON iot_devices       TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON maintenance_tasks TO anon, authenticated;
GRANT INSERT                 ON sensor_readings   TO anon, authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 3. Drop old demo policies so the script can be re-run safely
DROP POLICY IF EXISTS "demo_read_roles"             ON roles;
DROP POLICY IF EXISTS "demo_read_departments"       ON departments;
DROP POLICY IF EXISTS "demo_read_districts"         ON districts;
DROP POLICY IF EXISTS "demo_read_citizens"          ON citizens;
DROP POLICY IF EXISTS "demo_read_employees"         ON employees;
DROP POLICY IF EXISTS "demo_read_service_requests"  ON service_requests;
DROP POLICY IF EXISTS "demo_insert_service_requests" ON service_requests;
DROP POLICY IF EXISTS "demo_update_service_requests" ON service_requests;
DROP POLICY IF EXISTS "demo_delete_service_requests" ON service_requests;
DROP POLICY IF EXISTS "demo_read_iot_devices"       ON iot_devices;
DROP POLICY IF EXISTS "demo_insert_iot_devices"     ON iot_devices;
DROP POLICY IF EXISTS "demo_update_iot_devices"     ON iot_devices;
DROP POLICY IF EXISTS "demo_delete_iot_devices"     ON iot_devices;
DROP POLICY IF EXISTS "demo_read_sensor_readings"   ON sensor_readings;
DROP POLICY IF EXISTS "demo_insert_sensor_readings" ON sensor_readings;
DROP POLICY IF EXISTS "demo_read_maintenance_tasks" ON maintenance_tasks;
DROP POLICY IF EXISTS "demo_insert_maintenance_tasks" ON maintenance_tasks;
DROP POLICY IF EXISTS "demo_update_maintenance_tasks" ON maintenance_tasks;
DROP POLICY IF EXISTS "demo_delete_maintenance_tasks" ON maintenance_tasks;
DROP POLICY IF EXISTS "demo_read_audit_log"         ON audit_log;

-- 4. Reference / read-only tables
CREATE POLICY "demo_read_roles"
    ON roles FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_read_departments"
    ON departments FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_read_districts"
    ON districts FOR SELECT TO anon, authenticated USING (true);

-- Citizens and employees: read-only for the demo (salary is not selected by
-- the frontend services; for real protection move sensitive columns to a
-- private table or restrict via authentication).
CREATE POLICY "demo_read_citizens"
    ON citizens FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_read_employees"
    ON employees FOR SELECT TO anon, authenticated USING (true);

-- 5. Service requests (citizens create; employees/admins update/assign)
CREATE POLICY "demo_read_service_requests"
    ON service_requests FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_insert_service_requests"
    ON service_requests FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "demo_update_service_requests"
    ON service_requests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "demo_delete_service_requests"
    ON service_requests FOR DELETE TO anon, authenticated USING (true);

-- 6. IoT devices & sensor readings
CREATE POLICY "demo_read_iot_devices"
    ON iot_devices FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_insert_iot_devices"
    ON iot_devices FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "demo_update_iot_devices"
    ON iot_devices FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "demo_delete_iot_devices"
    ON iot_devices FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "demo_read_sensor_readings"
    ON sensor_readings FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_insert_sensor_readings"
    ON sensor_readings FOR INSERT TO anon, authenticated WITH CHECK (true);

-- 7. Maintenance tasks
CREATE POLICY "demo_read_maintenance_tasks"
    ON maintenance_tasks FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "demo_insert_maintenance_tasks"
    ON maintenance_tasks FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "demo_update_maintenance_tasks"
    ON maintenance_tasks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "demo_delete_maintenance_tasks"
    ON maintenance_tasks FOR DELETE TO anon, authenticated USING (true);

-- 8. Audit log: readable only. The trigger is SECURITY DEFINER and inserts
--    rows itself, so no INSERT policy is required for the API roles.
CREATE POLICY "demo_read_audit_log"
    ON audit_log FOR SELECT TO anon, authenticated USING (true);

-- 9. Database functions from functions.sql (only if they exist)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'average_sensor_reading'
    ) THEN
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.average_sensor_reading(INT) TO anon, authenticated';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'district_maintenance_cost'
    ) THEN
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.district_maintenance_cost(INT) TO anon, authenticated';
    END IF;
END $$;

-- Done. Refresh the frontend: districts, citizens, employees, service
-- requests, devices, readings, tasks and audit log should now load.
