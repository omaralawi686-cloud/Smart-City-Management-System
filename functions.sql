--  Function 1: Calculate the average sensor reading

CREATE OR REPLACE FUNCTION average_sensor_reading(
    p_device_id INT
)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_average NUMERIC;
BEGIN

    SELECT ROUND(AVG(reading_value), 2)
    INTO v_average
    FROM sensor_readings
    WHERE device_id = p_device_id;

    RETURN v_average;

END;
$$;

--  Function 2: Calculate district maintenance costs

CREATE OR REPLACE FUNCTION district_maintenance_cost(
    p_district_id INT
)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_total_cost NUMERIC;
BEGIN

    SELECT COALESCE(SUM(mt.cost), 0)
    INTO v_total_cost
    FROM maintenance_tasks mt
    JOIN iot_devices d
    ON mt.device_id = d.device_id
    WHERE d.district_id = p_district_id
    AND mt.is_completed = TRUE;

    RETURN v_total_cost;

END;
$$;