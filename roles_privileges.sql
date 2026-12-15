--  Creating database roles

CREATE ROLE sc_admin NOLOGIN;
CREATE ROLE sc_employee NOLOGIN;
CREATE ROLE sc_technical_staff NOLOGIN;
CREATE ROLE sc_citizen NOLOGIN;


--  Admin privileges

GRANT SELECT, INSERT, UPDATE, DELETE
ON roles, users, districts, departments,
   citizens, employees, service_requests,
   iot_devices, sensor_readings, maintenance_tasks
TO sc_admin;

GRANT SELECT ON audit_log
TO sc_admin;


--  Employee privileges

GRANT SELECT
ON districts, departments, citizens,
   iot_devices, maintenance_tasks
TO sc_employee;

GRANT SELECT (employee_id, full_name, department_id, job_title)
ON employees
TO sc_employee;

GRANT SELECT ON service_requests
TO sc_employee;

GRANT UPDATE (status, assigned_employee_id, resolved_at)
ON service_requests
TO sc_employee;


--  Technical staff privileges

GRANT SELECT ON districts, departments
TO sc_technical_staff;

GRANT SELECT (employee_id, full_name, department_id, job_title)
ON employees
TO sc_technical_staff;

GRANT SELECT, INSERT, UPDATE, DELETE
ON iot_devices, sensor_readings, maintenance_tasks
TO sc_technical_staff;


--  Citizen privileges

GRANT SELECT ON districts, departments
TO sc_citizen;


--  Demonstration of GRANT and REVOKE

BEGIN;

GRANT DELETE ON service_requests
TO sc_employee;

REVOKE DELETE ON service_requests
FROM sc_employee;

COMMIT;