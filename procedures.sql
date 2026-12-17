--  Procedure 1: Resolve a service request

CREATE OR REPLACE PROCEDURE resolve_request(p_request_id INT)
LANGUAGE plpgsql
AS $$
BEGIN

    UPDATE service_requests
    SET status = 'RESOLVED',
        resolved_at = NOW()
    WHERE request_id = p_request_id
    AND status IN ('OPEN', 'IN_PROGRESS');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Request cannot be resolved';
    END IF;

END;
$$;


--  Procedure 2: Complete a maintenance task

CREATE OR REPLACE PROCEDURE complete_maintenance(p_task_id INT)
LANGUAGE plpgsql
AS $$
DECLARE
    v_device_id INT;
BEGIN

    UPDATE maintenance_tasks
    SET is_completed = TRUE
    WHERE task_id = p_task_id AND is_completed = FALSE
    RETURNING device_id INTO v_device_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Task does not exist or is already completed';
    END IF;

    UPDATE iot_devices
    SET status = 'ACTIVE'
    WHERE device_id = v_device_id;

END;
$$;


--  Procedure 3: Assign an employee to a service request

CREATE OR REPLACE PROCEDURE assign_employee(
    p_request_id INT,
    p_employee_id INT
)
LANGUAGE plpgsql
AS $$
BEGIN

    UPDATE service_requests sr
    SET assigned_employee_id = p_employee_id,
        status = 'IN_PROGRESS'
    FROM employees e
    WHERE sr.request_id = p_request_id
    AND e.employee_id = p_employee_id
    AND sr.department_id = e.department_id
    AND sr.status IN ('OPEN', 'IN_PROGRESS');

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Employee cannot be assigned to this request';
    END IF;

END;
$$;