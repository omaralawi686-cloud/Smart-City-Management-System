import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

// Salary is intentionally excluded from reads used by the frontend.
const EMPLOYEE_FIELDS = `
    employee_id,
    user_id,
    full_name,
    job_title,
    hire_date,
    department_id,
    department:departments!fk_emp_dept(name)
`;

export async function getEmployees() {
    return run(
        supabase
            .from('employees')
            .select(EMPLOYEE_FIELDS)
            .order('full_name', { ascending: true })
    );
}

export async function getEmployeeById(employeeId) {
    return run(
        supabase
            .from('employees')
            .select(EMPLOYEE_FIELDS)
            .eq('employee_id', employeeId)
            .single()
    );
}

export async function getEmployeesByDepartment(departmentId) {
    return run(
        supabase
            .from('employees')
            .select(EMPLOYEE_FIELDS)
            .eq('department_id', departmentId)
            .order('full_name', { ascending: true })
    );
}
