import { supabase } from '../config/supabaseClient.js';

/**
 * Retrieve employees with their department information.
 */
export async function getEmployees() {
    const { data, error } = await supabase
        .from('employees')
        .select(`
            employee_id,
            full_name,
            job_title,
            hire_date,
            department:departments!fk_emp_dept(name)
        `)
        .order('full_name');

    if (error) {
        return { data: null, error: error.message };
    }

    return { data, error: null };
}

/**
 * Retrieve employees belonging to a specific department.
 */
export async function getEmployeesByDepartment(departmentId) {
    const { data, error } = await supabase
        .from('employees')
        .select('employee_id, full_name, job_title, department_id')
        .eq('department_id', departmentId)
        .order('full_name');

    if (error) {
        return { data: null, error: error.message };
    }

    return { data, error: null };
}