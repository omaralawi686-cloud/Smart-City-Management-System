-- =====================================================================
-- Smart City Management System — Nested queries (subqueries)
-- Author: Alisher Pshtayev (DML, JOINs, nested queries, aggregates, views)
-- =====================================================================

-- N1. Subquery with IN: citizens who submitted at least one HIGH or URGENT request
select c.citizen_id, c.full_name, c.phone
from citizens c
where c.citizen_id in (select sr.citizen_id
                       from service_requests sr
                       where sr.priority in ('HIGH', 'URGENT'))
order by c.full_name;

-- N2. Subquery with NOT EXISTS: IoT devices that never had a maintenance task
select dev.device_id, dev.device_type, dev.location_desc, dev.status
from iot_devices dev
where not exists (select 1
                  from maintenance_tasks mt
                  where mt.device_id = dev.device_id)
order by dev.device_id;

-- N3. Subquery in FROM (derived table) + subquery in WHERE:
--     districts with more requests than the average number of requests per district
select t.district, t.requests
from (select d.name as district, count(sr.request_id) as requests
      from districts d
      left join service_requests sr on sr.district_id = d.district_id
      group by d.name) t
where t.requests > (select count(*)::numeric / (select count(*) from districts)
                    from service_requests)
order by t.requests desc;

-- N4. Subquery with ALL: the highest paid employee(s)
select e.full_name, e.job_title, e.salary
from employees e
where e.salary >= all (select salary from employees);

-- N5. Correlated subqueries: sensor readings above their own device's average
select r.device_id, r.recorded_at, r.reading_value, r.unit,
       round((select avg(r2.reading_value) from sensor_readings r2
              where r2.device_id = r.device_id), 2) as device_avg
from sensor_readings r
where r.reading_value > (select avg(r2.reading_value) from sensor_readings r2
                         where r2.device_id = r.device_id)
order by r.device_id, r.recorded_at;
