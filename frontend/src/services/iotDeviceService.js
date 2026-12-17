import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

const DEVICE_FIELDS = `
    device_id,
    device_type,
    location_desc,
    district_id,
    install_date,
    status,
    district:districts!fk_dev_district(name)
`;

export async function getIotDevices() {
    return run(
        supabase
            .from('iot_devices')
            .select(DEVICE_FIELDS)
            .order('device_id', { ascending: true })
    );
}

export async function getIotDeviceById(deviceId) {
    return run(
        supabase
            .from('iot_devices')
            .select(DEVICE_FIELDS)
            .eq('device_id', deviceId)
            .single()
    );
}

export async function getIotDevicesByDistrict(districtId) {
    return run(
        supabase
            .from('iot_devices')
            .select(DEVICE_FIELDS)
            .eq('district_id', districtId)
            .order('device_id', { ascending: true })
    );
}

export async function getIotDevicesByType(deviceType) {
    return run(
        supabase
            .from('iot_devices')
            .select(DEVICE_FIELDS)
            .eq('device_type', deviceType)
            .order('device_id', { ascending: true })
    );
}

export async function createIotDevice(device) {
    const payload = {
        device_type: device.device_type,
        location_desc: device.location_desc?.trim() || null,
        district_id: Number(device.district_id),
        status: device.status || 'ACTIVE'
    };
    if (device.install_date) payload.install_date = device.install_date;

    return run(
        supabase
            .from('iot_devices')
            .insert(payload)
            .select(DEVICE_FIELDS)
            .single()
    );
}

export async function updateIotDevice(deviceId, updates) {
    return run(
        supabase
            .from('iot_devices')
            .update(updates)
            .eq('device_id', deviceId)
            .select(DEVICE_FIELDS)
            .single()
    );
}

export async function updateIotDeviceStatus(deviceId, status) {
    return updateIotDevice(deviceId, { status });
}

export async function deleteIotDevice(deviceId) {
    return run(
        supabase
            .from('iot_devices')
            .delete()
            .eq('device_id', deviceId)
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

export async function createSensorReading(reading) {
    const payload = {
        device_id: Number(reading.device_id),
        reading_value: Number(reading.reading_value),
        unit: String(reading.unit || '').trim()
    };
    if (reading.recorded_at) payload.recorded_at = reading.recorded_at;

    return run(
        supabase
            .from('sensor_readings')
            .insert(payload)
            .select('device_id, recorded_at, reading_value, unit')
            .single()
    );
}

/**
 * Calls the database function average_sensor_reading(INT) from functions.sql.
 * If the database revoked EXECUTE from anon, this returns an error string and
 * the UI falls back to computing the average from the fetched readings.
 */
export async function getAverageSensorReading(deviceId) {
    return run(
        supabase.rpc('average_sensor_reading', { p_device_id: Number(deviceId) })
    );
}
