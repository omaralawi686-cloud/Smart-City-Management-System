import { supabase } from '../config/supabaseClient.js';

export async function getMaintenanceTasks() {
  return await supabase
    .from('maintenance_tasks')
    .select(`
      task_id, description, scheduled_date, is_completed, cost,
      device:iot_devices!fk_mt_device(device_id, device_type, location_desc),
      employee:employees!fk_mt_employee(employee_id, full_name)
    `)
    .order('scheduled_date');
}
