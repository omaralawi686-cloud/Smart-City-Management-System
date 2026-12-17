import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const TASK_FIELDS = `
    task_id,
    device_id,
    employee_id,
    description,
    scheduled_date,
    is_completed,
    cost,
    device:iot_devices!fk_mt_device(device_id, device_type, location_desc, status, district_id),
    employee:employees!fk_mt_employee(employee_id, full_name, job_title)
`;

export async function getMaintenanceTasks() {
    return run(
        supabase
            .from('maintenance_tasks')
            .select(TASK_FIELDS)
            .order('scheduled_date', { ascending: true })
    );
}

export async function getMaintenanceTasksByEmployee(employeeId) {
    return run(
        supabase
            .from('maintenance_tasks')
            .select(TASK_FIELDS)
            .eq('employee_id', employeeId)
            .order('scheduled_date', { ascending: true })
    );
}

export async function getMaintenanceTasksByDevice(deviceId) {
    return run(
        supabase
            .from('maintenance_tasks')
            .select(TASK_FIELDS)
            .eq('device_id', deviceId)
            .order('scheduled_date', { ascending: true })
    );
}

export async function createMaintenanceTask(task) {
    return run(
        supabase
            .from('maintenance_tasks')
            .insert({
                device_id: Number(task.device_id),
                employee_id: Number(task.employee_id),
                description: String(task.description || '').trim(),
                scheduled_date: task.scheduled_date,
                is_completed: Boolean(task.is_completed),
                cost: Number(task.cost ?? 0)
            })
            .select(TASK_FIELDS)
            .single()
    );
}

export async function updateMaintenanceTask(taskId, updates) {
    return run(
        supabase
            .from('maintenance_tasks')
            .update(updates)
            .eq('task_id', taskId)
            .select(TASK_FIELDS)
            .single()
    );
}

export async function setMaintenanceTaskCompletion(taskId, isCompleted) {
    return updateMaintenanceTask(taskId, { is_completed: Boolean(isCompleted) });
}

export async function deleteMaintenanceTask(taskId) {
    return run(
        supabase
            .from('maintenance_tasks')
            .delete()
            .eq('task_id', taskId)
    );
}

/**
 * Calls district_maintenance_cost(INT) from functions.sql.
 */
export async function getDistrictMaintenanceCost(districtId) {
    return run(
        supabase.rpc('district_maintenance_cost', { p_district_id: Number(districtId) })
    );
}
