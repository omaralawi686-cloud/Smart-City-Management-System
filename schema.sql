-- =====================================================================
-- SMART CITY MANAGEMENT SYSTEM  (PostgreSQL / Supabase)
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Then view: Database -> Schema Visualizer (schema = public)
-- Safe to re-run: it drops the old tables first.
-- =====================================================================

DROP TABLE IF EXISTS audit_log, maintenance_tasks, sensor_readings, service_requests,
                     iot_devices, employees, citizens, departments, districts,
                     users, roles CASCADE;

-- =====================================================================
-- 1. STRONG ENTITIES: AUTHENTICATION
-- =====================================================================
CREATE TABLE roles (
    role_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name    VARCHAR(30) NOT NULL UNIQUE,
    description  VARCHAR(200)
);

CREATE TABLE users (
    user_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username       VARCHAR(50)  NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    email          VARCHAR(100) NOT NULL UNIQUE,
    role_id        INT NOT NULL,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_users_role  FOREIGN KEY (role_id) REFERENCES roles(role_id),
    CONSTRAINT chk_users_email CHECK (email LIKE '%_@_%._%')
);

-- =====================================================================
-- 2. STRONG ENTITIES: CITY STRUCTURE
-- population_density is a DERIVED attribute (calculated, not typed in)
-- =====================================================================
CREATE TABLE districts (
    district_id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name                VARCHAR(80) NOT NULL UNIQUE,
    population          INT NOT NULL DEFAULT 0 CHECK (population >= 0),
    area_km2            NUMERIC(8,2) NOT NULL CHECK (area_km2 > 0),
    population_density  NUMERIC(12,2)
        GENERATED ALWAYS AS (ROUND(population / area_km2, 2)) STORED
);

CREATE TABLE departments (
    department_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name           VARCHAR(80) NOT NULL UNIQUE,
    description    VARCHAR(250)
);

-- =====================================================================
-- 3. STRONG ENTITIES: PEOPLE  (1:1 with users)
-- =====================================================================
CREATE TABLE citizens (
    citizen_id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      INT NOT NULL UNIQUE,               -- UNIQUE makes it 1:1
    national_id  VARCHAR(20) NOT NULL UNIQUE,
    full_name    VARCHAR(100) NOT NULL,
    phone        VARCHAR(20),
    address      VARCHAR(200),
    district_id  INT NOT NULL,
    CONSTRAINT fk_citizens_user     FOREIGN KEY (user_id)     REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_citizens_district FOREIGN KEY (district_id) REFERENCES districts(district_id)
);

CREATE TABLE employees (
    employee_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        INT NOT NULL UNIQUE,             -- UNIQUE makes it 1:1
    department_id  INT NOT NULL,
    full_name      VARCHAR(100) NOT NULL,
    job_title      VARCHAR(80)  NOT NULL,
    hire_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    salary         NUMERIC(10,2) NOT NULL CHECK (salary > 0),
    CONSTRAINT fk_emp_user FOREIGN KEY (user_id)       REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_emp_dept FOREIGN KEY (department_id) REFERENCES departments(department_id)
);

-- =====================================================================
-- 4. STRONG ENTITY: SERVICE REQUESTS
-- assigned_employee_id is optional (partial participation)
-- =====================================================================
CREATE TABLE service_requests (
    request_id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    citizen_id            INT NOT NULL,
    department_id         INT NOT NULL,
    district_id           INT NOT NULL,
    assigned_employee_id  INT,
    category              VARCHAR(50) NOT NULL,
    description           TEXT NOT NULL,
    status                VARCHAR(20) NOT NULL DEFAULT 'OPEN'
                          CHECK (status IN ('OPEN','IN_PROGRESS','RESOLVED','REJECTED')),
    priority              VARCHAR(10) NOT NULL DEFAULT 'MEDIUM'
                          CHECK (priority IN ('LOW','MEDIUM','HIGH','URGENT')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at           TIMESTAMPTZ,
    CONSTRAINT fk_sr_citizen  FOREIGN KEY (citizen_id)           REFERENCES citizens(citizen_id),
    CONSTRAINT fk_sr_dept     FOREIGN KEY (department_id)        REFERENCES departments(department_id),
    CONSTRAINT fk_sr_district FOREIGN KEY (district_id)          REFERENCES districts(district_id),
    CONSTRAINT fk_sr_employee FOREIGN KEY (assigned_employee_id) REFERENCES employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT chk_sr_dates   CHECK (resolved_at IS NULL OR resolved_at >= created_at)
);

-- =====================================================================
-- 5. SMART CITY IoT
-- =====================================================================
CREATE TABLE iot_devices (
    device_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    device_type    VARCHAR(30) NOT NULL
                   CHECK (device_type IN ('TRAFFIC','AIR_QUALITY','STREET_LIGHT','WASTE_BIN','WATER')),
    location_desc  VARCHAR(150),
    district_id    INT NOT NULL,
    install_date   DATE NOT NULL DEFAULT CURRENT_DATE,
    status         VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                   CHECK (status IN ('ACTIVE','INACTIVE','FAULTY')),
    CONSTRAINT fk_dev_district FOREIGN KEY (district_id) REFERENCES districts(district_id)
);

-- ---------------------------------------------------------------------
-- WEAK ENTITY: a reading cannot exist without its device and has no
-- key of its own. Primary key = owner key (device_id) + partial key
-- (recorded_at)  -> composite PK. Identifying relationship = fk_read_device.
-- ---------------------------------------------------------------------
CREATE TABLE sensor_readings (
    device_id      INT NOT NULL,
    recorded_at    TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    reading_value  NUMERIC(10,2) NOT NULL,
    unit           VARCHAR(15) NOT NULL,
    PRIMARY KEY (device_id, recorded_at),
    CONSTRAINT fk_read_device FOREIGN KEY (device_id)
        REFERENCES iot_devices(device_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- ASSOCIATIVE ENTITY: resolves the M:N relationship between
-- iot_devices and employees (a device has many tasks done by many
-- employees; an employee works on many devices).
-- ---------------------------------------------------------------------
CREATE TABLE maintenance_tasks (
    task_id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    device_id       INT NOT NULL,
    employee_id     INT NOT NULL,
    description     VARCHAR(250) NOT NULL,
    scheduled_date  DATE NOT NULL,
    is_completed    BOOLEAN NOT NULL DEFAULT FALSE,
    cost            NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
    CONSTRAINT fk_mt_device   FOREIGN KEY (device_id)   REFERENCES iot_devices(device_id) ON DELETE CASCADE,
    CONSTRAINT fk_mt_employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

-- =====================================================================
-- 6. STANDALONE LOG (filled by triggers, no foreign keys on purpose)
-- =====================================================================
CREATE TABLE audit_log (
    log_id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     INT,
    table_name  VARCHAR(50) NOT NULL,
    action      VARCHAR(10) NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
    record_id   INT,
    changed_by  VARCHAR(50) DEFAULT CURRENT_USER,
    changed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE SET NULL
);

-- =====================================================================
-- SAMPLE DATA (insert order follows the foreign keys)
-- =====================================================================
INSERT INTO roles (role_name, description) VALUES
('admin','Manages the system and users'),
('employee','Municipal staff with full operational access'),
('technical_staff','Manages IoT devices and maintenance'),
('citizen','Submits and tracks service requests');

INSERT INTO districts (name, population, area_km2) VALUES
('Center', 85000, 12.5),
('Seaside', 54000, 18.2),
('Industrial Zone', 21000, 25.0),
('Old Town', 33000, 6.8);

INSERT INTO departments (name, description) VALUES
('Public Works','Roads, lighting and infrastructure'),
('Environment','Waste and air quality'),
('Transport','Traffic and public transport'),
('IT & Smart City','Sensors and digital services');

-- password_hash values are placeholders; the backend must store real bcrypt hashes
INSERT INTO users (username, password_hash, email, role_id) VALUES
('admin1','hash_admin','admin@smartcity.com',1),
('emp_ayse','hash_1','ayse@smartcity.com',2),
('tech_mert','hash_2','mert@smartcity.com',3),
('tech_elif','hash_3','elif@smartcity.com',3),
('cit_ali','hash_4','ali@mail.com',4),
('cit_zeynep','hash_5','zeynep@mail.com',4),
('cit_can','hash_6','can@mail.com',4);

INSERT INTO employees (user_id, department_id, full_name, job_title, salary) VALUES
(2,1,'Ayse Demir','Operations Manager',2500.00),
(3,4,'Mert Kaya','Sensor Technician',1800.00),
(4,4,'Elif Sahin','Network Engineer',2100.00);

INSERT INTO citizens (user_id, national_id, full_name, phone, address, district_id) VALUES
(5,'10000000001','Ali Yilmaz','05320000001','Main St 12',1),
(6,'10000000002','Zeynep Arslan','05320000002','Beach Rd 5',2),
(7,'10000000003','Can Ozturk','05320000003','Castle St 8',4);

INSERT INTO service_requests (citizen_id, department_id, district_id, assigned_employee_id, category, description, status, priority) VALUES
(1,1,1,1,'Street Light','Light broken near the park','IN_PROGRESS','HIGH'),
(2,2,2,NULL,'Waste','Overflowing bin on Beach Rd','OPEN','MEDIUM'),
(3,3,4,1,'Traffic','Traffic light stuck on red','RESOLVED','URGENT'),
(1,2,1,1,'Waste','Garbage not collected for 3 days','OPEN','HIGH'),
(2,1,2,1,'Road','Large pothole on Beach Rd','IN_PROGRESS','MEDIUM'),
(3,4,4,NULL,'Wi-Fi','Public Wi-Fi not working','OPEN','LOW'),
(1,3,1,1,'Parking','Illegal parking near school','REJECTED','LOW');

INSERT INTO iot_devices (device_type, location_desc, district_id, status) VALUES
('TRAFFIC','Main St junction',1,'ACTIVE'),
('AIR_QUALITY','City Park',1,'ACTIVE'),
('WASTE_BIN','Beach Rd 5',2,'FAULTY'),
('STREET_LIGHT','Castle St',4,'ACTIVE');

-- explicit timestamps because recorded_at is part of the composite key
INSERT INTO sensor_readings (device_id, recorded_at, reading_value, unit) VALUES
(1,'2026-11-27 08:00:00+00',42.00,'veh/min'),
(1,'2026-11-27 09:00:00+00',38.00,'veh/min'),
(1,'2026-11-27 10:00:00+00',51.00,'veh/min'),
(2,'2026-11-27 08:00:00+00',55.30,'AQI'),
(2,'2026-11-27 09:00:00+00',61.10,'AQI'),
(2,'2026-11-27 10:00:00+00',48.70,'AQI'),
(3,'2026-11-27 08:00:00+00',95.00,'%fill'),
(3,'2026-11-27 09:00:00+00',60.00,'%fill'),
(3,'2026-11-27 10:00:00+00',88.00,'%fill'),
(4,'2026-11-27 08:00:00+00',1.00,'on/off'),
(4,'2026-11-27 09:00:00+00',0.00,'on/off');

INSERT INTO maintenance_tasks (device_id, employee_id, description, scheduled_date, is_completed, cost) VALUES
(3,2,'Replace faulty fill sensor','2026-12-05',FALSE,120.00),
(4,3,'Inspect lamp controller','2026-11-20',TRUE,45.50),
(1,2,'Calibrate traffic camera','2026-12-10',FALSE,200.00),
(2,3,'Replace air filter','2026-11-25',TRUE,75.00);

-- =====================================================================
-- CHECK: should list 11 tables
-- =====================================================================
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;
