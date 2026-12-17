import { supabase } from '../config/supabaseClient.js';

// Normalise every query to { data, error: string|null } (same shape as the
// other service files). Previously this file returned raw Supabase errors.
async function run(query) {
  const { data, error } = await query;
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function getIotDevices() {
  return run(
    supabase
      .from('iot_devices')
      .select('device_id, device_type, location_desc, district_id, install_date, status, district:districts!fk_dev_district(name)')
      .order('device_id')
  );
}

export async function getIotDevicesByDistrict(districtId) {
  return run(
    supabase
      .from('iot_devices')
      .select('device_id, device_type, location_desc, district_id, install_date, status')
      .eq('district_id', districtId)
      .order('device_id')
  );
}

export async function getSensorReadings(deviceId, limit = 50) {
  return run(
    supabase
      .from('sensor_readings')
      .select('device_id, recorded_at, reading_value, unit')
      .eq('device_id', deviceId)
      .order('recorded_at', { ascending: false })
      .limit(limit)
  );
}
