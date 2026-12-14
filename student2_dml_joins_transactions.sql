-- =====================================================================
-- Smart City Management System — Student 2
-- DML (INSERT / UPDATE / DELETE), JOIN queries, transactions
-- Database: PostgreSQL (Supabase)
-- Primary keys are GENERATED ALWAYS AS IDENTITY, so INSERTs never give ids;
-- foreign keys are looked up by natural keys (username, national_id, name).
-- =====================================================================


-- =====================================================================
-- PART 1. INSERT — additional test data (one transaction, safe to re-run)
-- =====================================================================
begin;

-- 1.1 New user accounts (2 employees, 2 citizens)
insert into users (username, password_hash, email, role_id, is_active)
values ('emp_burak', 'hash_7',  'burak@smartcity.com', (select role_id from roles where role_name = 'employee'), true),
       ('emp_selin', 'hash_8',  'selin@smartcity.com', (select role_id from roles where role_name = 'employee'), true),
       ('cit_deniz', 'hash_9',  'deniz@mail.com',      (select role_id from roles where role_name = 'citizen'),  true),
       ('cit_emre',  'hash_10', 'emre@mail.com',       (select role_id from roles where role_name = 'citizen'),  true)
on conflict (username) do nothing;

-- 1.2 Employees for the departments that had no staff (Environment, Transport)
insert into employees (user_id, department_id, full_name, job_title, hire_date, salary)
select u.user_id, d.department_id, v.full_name, v.job_title, v.hire_date, v.salary
from (values ('emp_burak', 'Environment', 'Burak Celik', 'Environmental Inspector', date '2026-12-01', 1900.00),
             ('emp_selin', 'Transport',   'Selin Aydin', 'Traffic Planner',         date '2026-12-01', 2200.00))
     as v(username, dept, full_name, job_title, hire_date, salary)
join users u       on u.username = v.username
join departments d on d.name     = v.dept
on conflict (user_id) do nothing;

-- 1.3 Citizens
insert into citizens (user_id, national_id, full_name, phone, address, district_id)
select u.user_id, v.national_id, v.full_name, v.phone, v.address, d.district_id
from (values ('cit_deniz', '10000000004', 'Deniz Koc',   '05320000004', 'Factory Rd 3', 'Industrial Zone'),
             ('cit_emre',  '10000000005', 'Emre Polat',  '05320000005', 'Harbor St 21', 'Seaside'))
     as v(username, national_id, full_name, phone, address, district)
join users u     on u.username = v.username
join districts d on d.name     = v.district
on conflict (national_id) do nothing;

-- 1.4 IoT devices (only if not already present at that location)
insert into iot_devices (device_type, location_desc, district_id, install_date, status)
select v.device_type, v.location_desc, d.district_id, v.install_date, v.status
from (values ('WATER',       'Industrial water main', 'Industrial Zone', date '2026-12-01', 'ACTIVE'),
             ('TRAFFIC',     'Harbor St crossing',    'Seaside',         date '2026-12-01', 'ACTIVE'),
             ('AIR_QUALITY', 'Factory Rd station',    'Industrial Zone', date '2026-12-01', 'INACTIVE'))
     as v(device_type, location_desc, district, install_date, status)
join districts d on d.name = v.district
where not exists (select 1 from iot_devices x where x.location_desc = v.location_desc);

-- 1.5 Sensor readings for the new devices
insert into sensor_readings (device_id, recorded_at, reading_value, unit)
select dev.device_id, v.recorded_at, v.reading_value, v.unit
from (values ('Industrial water main', timestamptz '2026-12-10 08:00+00', 3.20, 'bar'),
             ('Industrial water main', timestamptz '2026-12-10 09:00+00', 3.05, 'bar'),
             ('Harbor St crossing',    timestamptz '2026-12-10 08:00+00', 27.0, 'veh/min'),
             ('Harbor St crossing',    timestamptz '2026-12-10 09:00+00', 33.0, 'veh/min'))
     as v(location_desc, recorded_at, reading_value, unit)
join iot_devices dev on dev.location_desc = v.location_desc
on conflict (device_id, recorded_at) do nothing;

-- 1.6 Service requests from the new citizens
insert into service_requests (citizen_id, department_id, district_id, category, description, status, priority)
select c.citizen_id, dep.department_id, c.district_id, v.category, v.description, 'OPEN', v.priority
from (values ('10000000004', 'Environment', 'Air',     'Bad smell from the factory area', 'HIGH'),
             ('10000000005', 'Transport',   'Traffic', 'Traffic jam at Harbor St every morning', 'MEDIUM'))
     as v(national_id, dept, category, description, priority)
join citizens c      on c.national_id = v.national_id
join departments dep on dep.name      = v.dept
where not exists (select 1 from service_requests x where x.description = v.description);

-- 1.7 Maintenance task for the new water sensor
insert into maintenance_tasks (device_id, employee_id, description, scheduled_date, is_completed, cost)
select dev.device_id, e.employee_id, 'Check pressure sensor calibration', date '2026-12-20', false, 60.00
from iot_devices dev
join employees e on e.full_name = 'Mert Kaya'
where dev.location_desc = 'Industrial water main'
  and not exists (select 1 from maintenance_tasks x where x.description = 'Check pressure sensor calibration');

commit;


-- =====================================================================
-- PART 2. UPDATE queries
-- =====================================================================

-- 2.1 Simple UPDATE: requests marked RESOLVED must have a resolve time
update service_requests
set resolved_at = now()
where status = 'RESOLVED' and resolved_at is null;

-- 2.2 UPDATE with JOIN (UPDATE ... FROM): assign every unassigned open request
--     to an employee of the responsible department
update service_requests sr
set assigned_employee_id = e.employee_id,
    status               = 'IN_PROGRESS'
from employees e
where e.department_id = sr.department_id
  and sr.assigned_employee_id is null
  and sr.status = 'OPEN';

-- 2.3 UPDATE with subquery: a device whose maintenance is completed becomes ACTIVE again
update iot_devices
set status = 'ACTIVE'
where status = 'FAULTY'
  and device_id in (select device_id from maintenance_tasks where is_completed);

-- 2.4 UPDATE with calculation: 5 % raise for staff of the 'IT & Smart City' department
--     (shown for the report; run only when needed)
-- update employees
-- set salary = round(salary * 1.05, 2)
-- where department_id = (select department_id from departments where name = 'IT & Smart City');


-- =====================================================================
-- PART 3. DELETE queries
-- =====================================================================

-- 3.1 Simple DELETE: insert a test request and delete it again
insert into service_requests (citizen_id, department_id, district_id, category, description, status, priority)
select c.citizen_id, (select department_id from departments where name = 'Public Works'),
       c.district_id, 'Test', 'TEST REQUEST - to be deleted', 'OPEN', 'LOW'
from citizens c where c.national_id = '10000000001';

delete from service_requests
where description = 'TEST REQUEST - to be deleted';

-- 3.2 DELETE with JOIN (DELETE ... USING): remove readings of INACTIVE devices older than 1 year
delete from sensor_readings r
using iot_devices dev
where dev.device_id = r.device_id
  and dev.status = 'INACTIVE'
  and r.recorded_at < now() - interval '1 year';

-- 3.3 DELETE with subquery: deactivated users that are neither citizens nor employees
delete from users
where is_active = false
  and user_id not in (select user_id from citizens)
  and user_id not in (select user_id from employees);


-- =====================================================================
-- PART 4. JOIN queries
-- =====================================================================

-- 4.1 INNER JOIN (4 tables): every service request with citizen, district and department
select sr.request_id, c.full_name as citizen, d.name as district, dep.name as department,
       sr.category, sr.priority, sr.status
from service_requests sr
join citizens c      on c.citizen_id      = sr.citizen_id
join districts d     on d.district_id     = sr.district_id
join departments dep on dep.department_id = sr.department_id
order by sr.request_id;

-- 4.2 LEFT JOIN: all requests and the employee assigned (NULL = not assigned yet)
select sr.request_id, sr.category, sr.status,
       coalesce(e.full_name, '— not assigned —') as assigned_employee
from service_requests sr
left join employees e on e.employee_id = sr.assigned_employee_id
order by sr.request_id;

-- 4.3 RIGHT JOIN: all departments, also those without employees
select dep.name as department, e.full_name, e.job_title
from employees e
right join departments dep on dep.department_id = e.department_id
order by dep.name, e.full_name;

-- 4.4 FULL OUTER JOIN: districts and IoT devices, also districts without devices
select d.name as district, dev.device_id, dev.device_type, dev.status
from districts d
full outer join iot_devices dev on dev.district_id = d.district_id
order by d.name, dev.device_id;

-- 4.5 Multi-table JOIN (6 tables): who maintains which device, where, and their login
select mt.task_id, mt.description, mt.scheduled_date, mt.is_completed,
       dev.device_type, d.name as district,
       e.full_name as technician, dep.name as department, u.username
from maintenance_tasks mt
join iot_devices dev on dev.device_id     = mt.device_id
join districts d     on d.district_id     = dev.district_id
join employees e     on e.employee_id     = mt.employee_id
join departments dep on dep.department_id = e.department_id
join users u         on u.user_id         = e.user_id
order by mt.scheduled_date;

-- 4.6 SELF JOIN: pairs of devices installed in the same district
select d.name as district, a.device_id as device_a, a.device_type as type_a,
       b.device_id as device_b, b.device_type as type_b
from iot_devices a
join iot_devices b on b.district_id = a.district_id and b.device_id > a.device_id
join districts d   on d.district_id = a.district_id
order by d.name, a.device_id;

-- 4.7 CROSS JOIN: coverage matrix — which device types are missing in which district
select d.name as district, t.device_type,
       exists (select 1 from iot_devices x
               where x.district_id = d.district_id and x.device_type = t.device_type) as installed
from districts d
cross join (values ('TRAFFIC'), ('AIR_QUALITY'), ('STREET_LIGHT'), ('WASTE_BIN'), ('WATER')) as t(device_type)
order by d.name, t.device_type;

-- 4.8 JOIN users + roles: login information for authentication / user groups
select u.user_id, u.username, u.email, r.role_name, u.is_active
from users u
join roles r on r.role_id = u.role_id
order by r.role_id, u.username;


-- =====================================================================
-- PART 5. Transactions
-- =====================================================================

-- 5.1 COMMIT: an employee takes a request — both changes succeed or none
begin;
  update service_requests
  set status = 'IN_PROGRESS',
      assigned_employee_id = (select employee_id from employees where full_name = 'Selin Aydin')
  where description = 'Traffic jam at Harbor St every morning';

  insert into audit_log (user_id, table_name, action, record_id)
  select u.user_id, 'service_requests', 'UPDATE', sr.request_id
  from service_requests sr
  join employees e on e.employee_id = sr.assigned_employee_id
  join users u     on u.user_id     = e.user_id
  where sr.description = 'Traffic jam at Harbor St every morning';
commit;

-- 5.2 SAVEPOINT / ROLLBACK TO SAVEPOINT: keep the first change, undo the second
begin;
  update iot_devices set status = 'ACTIVE'
  where location_desc = 'Factory Rd station';            -- kept

  savepoint before_mass_update;
  update iot_devices set status = 'INACTIVE';            -- mistake: all devices!
  rollback to savepoint before_mass_update;              -- undo only the mistake
commit;

-- 5.3 ROLLBACK: the whole transaction is cancelled, nothing changes
begin;
  delete from sensor_readings;                            -- accidental delete
  select count(*) as readings_inside_transaction from sensor_readings;   -- 0
rollback;
select count(*) as readings_after_rollback from sensor_readings;         -- unchanged

-- 5.4 Atomicity on error (run separately): the 2nd statement violates
--     CHECK (salary > 0), so PostgreSQL aborts and the 1st insert is not saved either.
-- begin;
--   insert into departments (name, description) values ('Energy', 'City energy grid');
--   update employees set salary = -100 where full_name = 'Burak Celik';  -- ERROR
-- commit;   -- becomes ROLLBACK, 'Energy' department is not created
