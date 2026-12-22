-- =====================================================================
-- Smart City Management System — Management / statistical SQL queries
-- (JOINs, subqueries, GROUP BY, HAVING, ORDER BY, SUM/AVG/COUNT/MIN/MAX)
-- Each query is stored as a VIEW so the GUI can simply: SELECT * FROM vw_...
-- security_invoker = on  -> the view respects the RLS policies of the base tables
-- =====================================================================

-- Q1. Service requests per district (LEFT JOIN + GROUP BY + COUNT FILTER + ORDER BY)
--     Shows load per district and requests per 10 000 residents.
create or replace view vw_requests_by_district with (security_invoker = on) as
select d.district_id,
       d.name                                                    as district,
       d.population,
       count(sr.request_id)                                      as total_requests,
       count(sr.request_id) filter (where sr.status = 'OPEN')        as open_requests,
       count(sr.request_id) filter (where sr.status = 'IN_PROGRESS') as in_progress,
       count(sr.request_id) filter (where sr.status = 'RESOLVED')    as resolved,
       round(count(sr.request_id) * 10000.0 / nullif(d.population, 0), 2) as requests_per_10k
from districts d
left join service_requests sr on sr.district_id = d.district_id
group by d.district_id, d.name, d.population
order by total_requests desc, d.name;

-- Q2. Department workload (scalar subqueries + JOIN + AVG/SUM)
--     Staff size, salary statistics and number of requests per department.
create or replace view vw_department_workload with (security_invoker = on) as
select dep.department_id,
       dep.name                                                       as department,
       count(e.employee_id)                                           as employees,
       round(avg(e.salary), 2)                                        as avg_salary,
       coalesce(sum(e.salary), 0)                                     as total_salary,
       (select count(*) from service_requests sr
         where sr.department_id = dep.department_id)                  as total_requests,
       (select count(*) from service_requests sr
         where sr.department_id = dep.department_id
           and sr.status in ('OPEN', 'IN_PROGRESS'))                  as active_requests
from departments dep
left join employees e on e.department_id = dep.department_id
group by dep.department_id, dep.name
order by active_requests desc, department;

-- Q3. Employee performance (multi-table JOIN + aggregates + correlated subquery)
create or replace view vw_employee_performance with (security_invoker = on) as
select e.employee_id,
       e.full_name,
       e.job_title,
       dep.name                                                   as department,
       count(mt.task_id)                                          as maintenance_tasks,
       count(mt.task_id) filter (where mt.is_completed)           as completed_tasks,
       coalesce(sum(mt.cost), 0)                                  as maintenance_cost,
       (select count(*) from service_requests sr
         where sr.assigned_employee_id = e.employee_id)           as assigned_requests
from employees e
join departments dep          on dep.department_id = e.department_id
left join maintenance_tasks mt on mt.employee_id   = e.employee_id
group by e.employee_id, e.full_name, e.job_title, dep.name
order by maintenance_tasks desc, assigned_requests desc;

-- Q4. IoT device status per district and type (JOIN + GROUP BY two columns)
create or replace view vw_device_status_by_district with (security_invoker = on) as
select d.name                                                   as district,
       dev.device_type,
       count(*)                                                 as devices,
       count(*) filter (where dev.status = 'ACTIVE')            as active,
       count(*) filter (where dev.status = 'INACTIVE')          as inactive,
       count(*) filter (where dev.status = 'FAULTY')            as faulty,
       round(100.0 * count(*) filter (where dev.status = 'ACTIVE') / count(*), 1) as active_pct
from iot_devices dev
join districts d on d.district_id = dev.district_id
group by d.name, dev.device_type
order by d.name, dev.device_type;

-- Q5. Sensor statistics per device (3-table JOIN + COUNT/AVG/MIN/MAX)
create or replace view vw_sensor_statistics with (security_invoker = on) as
select dev.device_id,
       dev.device_type,
       d.name                                  as district,
       max(r.unit)                             as unit,
       count(r.reading_value)                  as readings,
       round(avg(r.reading_value), 2)          as avg_value,
       min(r.reading_value)                    as min_value,
       max(r.reading_value)                    as max_value,
       max(r.recorded_at)                      as last_reading_at
from iot_devices dev
join districts d             on d.district_id = dev.district_id
left join sensor_readings r  on r.device_id   = dev.device_id
group by dev.device_id, dev.device_type, d.name
order by readings desc, dev.device_id;

-- Q6. Employees paid above their department average (nested / correlated subquery)
create or replace view vw_above_avg_salary with (security_invoker = on) as
select e.employee_id,
       e.full_name,
       dep.name                                                     as department,
       e.salary,
       round((select avg(e2.salary) from employees e2
               where e2.department_id = e.department_id), 2)        as dept_avg_salary
from employees e
join departments dep on dep.department_id = e.department_id
where e.salary > (select avg(e2.salary) from employees e2
                   where e2.department_id = e.department_id)
order by e.salary desc;

-- Q7. Most active citizens (JOIN users/districts + GROUP BY + HAVING with subquery)
--     Citizens who submitted at least the average number of requests per citizen.
create or replace view vw_active_citizens with (security_invoker = on) as
select c.citizen_id,
       c.full_name,
       u.email,
       d.name                                                       as district,
       count(sr.request_id)                                         as requests,
       count(sr.request_id) filter (where sr.priority in ('HIGH', 'URGENT')) as high_priority,
       max(sr.created_at)                                           as last_request_at
from citizens c
join users u                  on u.user_id     = c.user_id
join districts d              on d.district_id = c.district_id
left join service_requests sr on sr.citizen_id = c.citizen_id
group by c.citizen_id, c.full_name, u.email, d.name
having count(sr.request_id) >= (select count(*)::numeric / nullif((select count(*) from citizens), 0)
                                  from service_requests)
order by requests desc, c.full_name;

-- Q8. Maintenance cost per device type (JOIN + SUM/AVG + HAVING)
create or replace view vw_maintenance_cost_by_type with (security_invoker = on) as
select dev.device_type,
       count(mt.task_id)                                      as tasks,
       count(mt.task_id) filter (where not mt.is_completed)   as pending_tasks,
       sum(mt.cost)                                           as total_cost,
       round(avg(mt.cost), 2)                                 as avg_cost
from maintenance_tasks mt
join iot_devices dev on dev.device_id = mt.device_id
group by dev.device_type
having count(mt.task_id) > 0
order by total_cost desc;

-- Usage examples (GUI / report):
-- select * from vw_requests_by_district;
-- select * from vw_department_workload;
-- select * from vw_employee_performance;
-- select * from vw_device_status_by_district;
-- select * from vw_sensor_statistics;
-- select * from vw_above_avg_salary;
-- select * from vw_active_citizens;
-- select * from vw_maintenance_cost_by_type;
