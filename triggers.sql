--  Trigger 1: Audit service request changes

BEGIN;

CREATE OR REPLACE FUNCTION log_service_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF TG_OP = 'DELETE' THEN

        INSERT INTO public.audit_log
            (table_name, action, record_id, changed_by)
        VALUES
            (TG_TABLE_NAME, TG_OP, OLD.request_id,
             LEFT(session_user::TEXT, 50));

    ELSE

        INSERT INTO public.audit_log
            (table_name, action, record_id, changed_by)
        VALUES
            (TG_TABLE_NAME, TG_OP, NEW.request_id,
             LEFT(session_user::TEXT, 50));

    END IF;

    RETURN NULL;

END;
$$;

REVOKE EXECUTE ON FUNCTION log_service_request()
FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER audit_service_request
AFTER INSERT OR UPDATE OR DELETE
ON service_requests
FOR EACH ROW
EXECUTE FUNCTION log_service_request();

COMMIT;


--  Trigger 2: Prevent Readings from Inactive Devices

CREATE OR REPLACE FUNCTION validate_sensor_reading()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_status VARCHAR(20);
BEGIN

    SELECT status INTO v_status
    FROM iot_devices
    WHERE device_id = NEW.device_id;

    IF v_status IN ('INACTIVE', 'FAULTY') THEN
        RAISE EXCEPTION
            'Cannot add readings from an inactive or faulty device';
    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER check_sensor_reading
BEFORE INSERT ON sensor_readings
FOR EACH ROW
EXECUTE FUNCTION validate_sensor_reading();