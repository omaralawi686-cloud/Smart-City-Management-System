import { supabase } from '../config/supabaseClient.js';

export async function getIotDevices() {
  return await supabase
    .from('iot_devices')
    .select('device_id, device_type, location_desc, install_date, status, district:districts!fk_dev_district(name)')
    .order('device_id');
}

export async function getIotDevicesByDistrict(districtId) {
  return await supabase
    .from('iot_devices')
    .select('device_id, device_type, location_desc, install_date, status')
    .eq('district_id', districtId)
    .order('device_id');
}

export async function getSensorReadings(deviceId, limit = 50) {
  return await supabase
    .from('sensor_readings')
    .select('device_id, recorded_at, reading_value, unit')
    .eq('device_id', deviceId)
    .order('recorded_at', { ascending: false })
    .limit(limit);
}
