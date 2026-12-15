--  Service Requests Indexes

CREATE INDEX IF NOT EXISTS idx_sr_status
ON service_requests(status);

CREATE INDEX IF NOT EXISTS idx_sr_citizen
ON service_requests(citizen_id);

CREATE INDEX IF NOT EXISTS idx_sr_department
ON service_requests(department_id);

CREATE INDEX IF NOT EXISTS idx_sr_employee
ON service_requests(assigned_employee_id);


--  Employees Indexes

CREATE INDEX IF NOT EXISTS idx_employees_department
ON employees(department_id);


--  IoT Devices Composite Index

CREATE INDEX IF NOT EXISTS idx_devices_district_type
ON iot_devices(district_id, device_type);


--  Maintenance Tasks Indexes

CREATE INDEX IF NOT EXISTS idx_maintenance_device
ON maintenance_tasks(device_id);

CREATE INDEX IF NOT EXISTS idx_maintenance_employee
ON maintenance_tasks(employee_id);