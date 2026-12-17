-- Remove excessive API privileges

REVOKE ALL PRIVILEGES ON TABLE
    public.audit_log,
    public.citizens,
    public.departments,
    public.districts,
    public.employees,
    public.iot_devices,
    public.maintenance_tasks,
    public.roles,
    public.sensor_readings,
    public.service_requests,
    public.users
FROM PUBLIC, anon, authenticated;


-- Restrict direct access to analytical views

REVOKE ALL PRIVILEGES ON TABLE
    public.vw_above_avg_salary,
    public.vw_active_citizens,
    public.vw_department_workload,
    public.vw_device_status_by_district,
    public.vw_employee_performance,
    public.vw_maintenance_cost_by_type,
    public.vw_requests_by_district,
    public.vw_sensor_statistics
FROM PUBLIC, anon, authenticated;


-- Public reference tables

GRANT SELECT ON
    public.districts,
    public.departments
TO anon, authenticated;


-- Authenticated operational access

GRANT SELECT ON
    public.roles,
    public.service_requests,
    public.iot_devices,
    public.sensor_readings,
    public.maintenance_tasks,
    public.audit_log
TO authenticated;


-- Safe user profile fields

GRANT SELECT (
    user_id,
    username,
    email,
    role_id,
    is_active,
    created_at,
    auth_user_id
)
ON public.users
TO authenticated;


-- Citizen information without national ID

GRANT SELECT (
    citizen_id,
    user_id,
    full_name,
    phone,
    address,
    district_id
)
ON public.citizens
TO authenticated;


-- Employee information without salary

GRANT SELECT (
    employee_id,
    user_id,
    department_id,
    full_name,
    job_title,
    hire_date
)
ON public.employees
TO authenticated;

-- Public district access

ALTER POLICY "Allow public read districts"
ON public.districts
TO anon, authenticated;


-- Public department access

CREATE POLICY "Allow public read departments"
ON public.departments
FOR SELECT
TO anon, authenticated
USING (true);


-- Allow users to read their own profiles
-- Allow admins to read all profiles

CREATE POLICY app_read_users
ON public.users
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role()) = 'admin'
    OR (
        auth_user_id = (SELECT auth.uid())
        AND is_active = TRUE
    )
);


-- Allow recognized application users to read roles

CREATE POLICY app_read_roles
ON public.roles
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'employee', 'technical_staff', 'citizen')
);


-- Admins and employees can read citizen information
-- Citizens can read only their own records

CREATE POLICY app_read_citizens
ON public.citizens
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee')

    OR (
        (SELECT smart_city_private.get_current_user_role()) = 'citizen'
        AND user_id IN (
            SELECT user_id
            FROM public.users
            WHERE auth_user_id = (SELECT auth.uid())
        )
    )
);


-- Employee directory access

CREATE POLICY app_read_employees
ON public.employees
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee', 'technical_staff')
);


CREATE POLICY app_read_service_requests
ON public.service_requests
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee')

    OR (
        (SELECT smart_city_private.get_current_user_role()) = 'citizen'

        AND citizen_id IN (
            SELECT c.citizen_id
            FROM public.citizens c
            JOIN public.users u
                ON c.user_id = u.user_id
            WHERE u.auth_user_id = (SELECT auth.uid())
        )
    )
);


-- IoT devices

CREATE POLICY app_read_devices
ON public.iot_devices
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee', 'technical_staff')
);


-- Sensor readings

CREATE POLICY app_read_sensor_readings
ON public.sensor_readings
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'technical_staff')
);


-- Maintenance tasks

CREATE POLICY app_read_maintenance
ON public.maintenance_tasks
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee', 'technical_staff')
);


-- Only administrators can read audit records

CREATE POLICY app_read_audit_log
ON public.audit_log
FOR SELECT TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role()) = 'admin'
);


-- ==========================================
-- SERVICE REQUEST WRITE PRIVILEGES
-- ==========================================

GRANT INSERT (
    citizen_id,
    department_id,
    district_id,
    category,
    description,
    priority
)
ON public.service_requests
TO authenticated;

GRANT UPDATE (
    status,
    assigned_employee_id,
    resolved_at
)
ON public.service_requests
TO authenticated;

GRANT DELETE
ON public.service_requests
TO authenticated;


-- Admins can create requests
-- Citizens can create their own requests

CREATE POLICY app_insert_service_requests
ON public.service_requests
FOR INSERT TO authenticated
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role()) = 'admin'

    OR (
        (SELECT smart_city_private.get_current_user_role()) = 'citizen'

        AND citizen_id IN (
            SELECT c.citizen_id
            FROM public.citizens c
            JOIN public.users u
                ON c.user_id = u.user_id
            WHERE u.auth_user_id = (SELECT auth.uid())
        )
    )
);


-- Admins and employees can update service requests

CREATE POLICY app_update_service_requests
ON public.service_requests
FOR UPDATE TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee')
)
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
        IN ('admin', 'employee')

    AND (
        assigned_employee_id IS NULL
        OR EXISTS (
            SELECT 1
            FROM public.employees e
            WHERE e.employee_id =
                service_requests.assigned_employee_id
            AND e.department_id =
                service_requests.department_id
        )
    )

    AND (
        (status = 'RESOLVED' AND resolved_at IS NOT NULL)
        OR
        (status <> 'RESOLVED' AND resolved_at IS NULL)
    )
);


-- Only admins can delete service requests

CREATE POLICY app_delete_service_requests
ON public.service_requests
FOR DELETE TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role()) = 'admin'
);


-- ==========================================
-- IOT DEVICE WRITE ACCESS
-- ==========================================

GRANT INSERT (
    device_type,
    location_desc,
    district_id,
    install_date,
    status
)
ON public.iot_devices TO authenticated;

GRANT UPDATE (status)
ON public.iot_devices TO authenticated;


CREATE POLICY app_insert_devices
ON public.iot_devices
FOR INSERT TO authenticated
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);


CREATE POLICY app_update_devices
ON public.iot_devices
FOR UPDATE TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
)
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);


-- ==========================================
-- SENSOR READING WRITE ACCESS
-- ==========================================

GRANT INSERT (
    device_id,
    recorded_at,
    reading_value,
    unit
)
ON public.sensor_readings TO authenticated;


CREATE POLICY app_insert_sensor_readings
ON public.sensor_readings
FOR INSERT TO authenticated
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);


-- ==========================================
-- MAINTENANCE TASK WRITE ACCESS
-- ==========================================

GRANT INSERT (
    device_id,
    employee_id,
    description,
    scheduled_date,
    is_completed,
    cost
)
ON public.maintenance_tasks TO authenticated;

GRANT UPDATE (is_completed)
ON public.maintenance_tasks TO authenticated;

GRANT DELETE
ON public.maintenance_tasks TO authenticated;


CREATE POLICY app_insert_maintenance
ON public.maintenance_tasks
FOR INSERT TO authenticated
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);


CREATE POLICY app_update_maintenance
ON public.maintenance_tasks
FOR UPDATE TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
)
WITH CHECK (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);


CREATE POLICY app_delete_maintenance
ON public.maintenance_tasks
FOR DELETE TO authenticated
USING (
    (SELECT smart_city_private.get_current_user_role())
    IN ('admin', 'technical_staff')
);