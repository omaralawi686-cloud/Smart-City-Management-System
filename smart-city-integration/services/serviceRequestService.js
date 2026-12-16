import { supabase } from '../config/supabaseClient.js';

const REQUEST_FIELDS = `
    request_id,
    category,
    description,
    status,
    priority,
    created_at,
    resolved_at,
    citizen:citizens!fk_sr_citizen(full_name),
    department:departments!fk_sr_dept(name),
    district:districts!fk_sr_district(name),
    assigned_employee:employees!fk_sr_employee(full_name)
`;

/**
 * Retrieve all service requests with related information.
 */
export async function getServiceRequests() {
    const { data, error } = await supabase
        .from('service_requests')
        .select(REQUEST_FIELDS)
        .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message };

    return { data, error: null };
}

/**
 * Retrieve one service request by ID.
 */
export async function getServiceRequestById(requestId) {
    const { data, error } = await supabase
        .from('service_requests')
        .select(REQUEST_FIELDS)
        .eq('request_id', requestId)
        .single();

    if (error) return { data: null, error: error.message };

    return { data, error: null };
}

/**
 * Create a new service request.
 */
export async function createServiceRequest(request) {
    const { data, error } = await supabase
        .from('service_requests')
        .insert({
            citizen_id: request.citizen_id,
            department_id: request.department_id,
            district_id: request.district_id,
            category: request.category,
            description: request.description,
            priority: request.priority ?? 'MEDIUM'
        })
        .select('request_id, category, description, status, priority, created_at')
        .single();

    if (error) return { data: null, error: error.message };

    return { data, error: null };
}

/**
 * Update the status of a service request.
 */
export async function updateServiceRequestStatus(requestId, status) {
    const { data, error } = await supabase
        .from('service_requests')
        .update({
            status,
            resolved_at: status === 'RESOLVED'
                ? new Date().toISOString()
                : null
        })
        .eq('request_id', requestId)
        .select('request_id, status, resolved_at')
        .single();

    if (error) return { data: null, error: error.message };

    return { data, error: null };
}

/**
 * Assign an employee to a service request.
 */
export async function assignEmployeeToRequest(requestId, employeeId) {
    const { data, error } = await supabase
        .from('service_requests')
        .update({ assigned_employee_id: employeeId })
        .eq('request_id', requestId)
        .select('request_id, assigned_employee_id')
        .single();

    if (error) return { data: null, error: error.message };

    return { data, error: null };
}