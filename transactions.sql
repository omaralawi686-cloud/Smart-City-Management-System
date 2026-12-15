--  Transaction 1: Complete device maintenance

BEGIN;

UPDATE maintenance_tasks
SET is_completed = TRUE
WHERE task_id = 1;

UPDATE iot_devices
SET status = 'ACTIVE'
WHERE device_id = 3;

COMMIT;


--  Transaction 2: Cancel salary changes

BEGIN;

UPDATE employees
SET salary = salary * 1.20;

ROLLBACK;


--  Transaction 3: Partial rollback

BEGIN;

UPDATE service_requests
SET priority = 'URGENT'
WHERE request_id = 2;

SAVEPOINT priority_updated;

UPDATE service_requests
SET description = 'Incorrect description'
WHERE request_id = 2;

ROLLBACK TO SAVEPOINT priority_updated;

COMMIT;