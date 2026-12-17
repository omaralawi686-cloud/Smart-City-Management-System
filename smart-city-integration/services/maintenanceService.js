import { supabase } from '../config/supabaseClient.js';

// Normalise every query to { data, error: string|null } instead of returning
// the raw Supabase error object.
async function run(query) {
  const { data, error } = await query;
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function getMaintenanceTasks() {
  return run(
    supabase
      .from('maintenance_tasks')
      .select(`
        task_id, device_id, employee_id, description, scheduled_date, is_completed, cost,
        device:iot_devices!fk_mt_device(device_id, device_type, location_desc, status, district_id),
        employee:employees!fk_mt_employee(employee_id, full_name, job_title)
      `)
      .order('scheduled_date')
  );
}

export async function getMaintenanceTasksByEmployee(employeeId) {
  return run(
    supabase
      .from('maintenance_tasks')
      .select(`
        task_id, device_id, employee_id, description, scheduled_date, is_completed, cost,
        device:iot_devices!fk_mt_device(device_id, device_type, location_desc, status, district_id)
      `)
      .eq('employee_id', employeeId)
      .order('scheduled_date')
  );
}
