--  Revoke default execution privileges

REVOKE EXECUTE ON PROCEDURE resolve_request(INT)
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON PROCEDURE complete_maintenance(INT)
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON PROCEDURE assign_employee(INT, INT)
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION average_sensor_reading(INT)
FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION district_maintenance_cost(INT)
FROM PUBLIC, anon, authenticated;


-- Procedure privileges

GRANT EXECUTE ON PROCEDURE resolve_request(INT)
TO sc_admin, sc_employee;

GRANT EXECUTE ON PROCEDURE complete_maintenance(INT)
TO sc_admin, sc_technical_staff;

GRANT EXECUTE ON PROCEDURE assign_employee(INT, INT)
TO sc_admin, sc_employee;


--  Function privileges

GRANT EXECUTE ON FUNCTION average_sensor_reading(INT)
TO sc_admin, sc_technical_staff;

GRANT EXECUTE ON FUNCTION district_maintenance_cost(INT)
TO sc_admin, sc_employee, sc_technical_staff;