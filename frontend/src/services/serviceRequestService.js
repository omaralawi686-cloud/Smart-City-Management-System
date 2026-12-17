import { supabase } from '../lib/supabaseClient.js';
import { run } from '../lib/errors.js';

export const REQUEST_FIELDS = `
    request_id,
    citizen_id,
    department_id,
    district_id,
    assigned_employee_id,
    category,
    description,
    status,
    priority,
    created_at,
    resolved_at,
    citizen:citizens!fk_sr_citizen(full_name, phone),
    department:departments!fk_sr_dept(name),
    district:districts!fk_sr_district(name),
    assigned_employee:employees!fk_sr_employee(employee_id, full_name, job_title)
`;

export const VALID_REQUEST_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'];
export const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

/**
 * Retrieve all service requests with related information.
 */
export async function getServiceRequests() {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .order('created_at', { ascending: false })
    );
}

export async function getServiceRequestById(requestId) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('request_id', requestId)
            .single()
    );
}

export async function getServiceRequestsByStatus(status) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('status', status)
            .order('created_at', { ascending: false })
    );
}

export async function getServiceRequestsByPriority(priority) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('priority', priority)
            .order('created_at', { ascending: false })
    );
}

export async function getServiceRequestsByCitizen(citizenId) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('citizen_id', citizenId)
            .order('created_at', { ascending: false })
    );
}

export async function getServiceRequestsByDepartment(departmentId) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('department_id', departmentId)
            .order('created_at', { ascending: false })
    );
}

export async function getServiceRequestsByDistrict(districtId) {
    return run(
        supabase
            .from('service_requests')
            .select(REQUEST_FIELDS)
            .eq('district_id', districtId)
            .order('created_at', { ascending: false })
    );
}

/**
 * Create a new service request. Status defaults to OPEN in the database.
 */
export async function createServiceRequest(request) {
    const payload = {
        citizen_id: Number(request.citizen_id),
        department_id: Number(request.department_id),
        district_id: Number(request.district_id),
        category: String(request.category || '').trim(),
        description: String(request.description || '').trim(),
        priority: VALID_PRIORITIES.includes(request.priority) ? request.priority : 'MEDIUM'
    };

    if (request.assigned_employee_id) {
        payload.assigned_employee_id = Number(request.assigned_employee_id);
    }

    return run(
        supabase
            .from('service_requests')
            .insert(payload)
            .select(REQUEST_FIELDS)
            .single()
    );
}

/**
 * Update the status of a service request.
 *
 * Closing statuses (RESOLVED / REJECTED) receive a resolved_at timestamp; the
 * existing timestamp is preserved if the request is already closed. Reopening
 * (OPEN / IN_PROGRESS) clears resolved_at.
 */
export async function updateServiceRequestStatus(requestId, status) {
    if (!VALID_REQUEST_STATUSES.includes(status)) {
        return { data: null, error: `Invalid status: ${status}` };
    }

    const existing = await run(
        supabase
            .from('service_requests')
            .select('request_id, status, resolved_at')
            .eq('request_id', requestId)
            .single()
    );
    if (existing.error) return existing;

    const isClosing = status === 'RESOLVED' || status === 'REJECTED';
    const resolvedAt = isClosing
        ? existing.data.resolved_at ?? new Date().toISOString()
        : null;

    return run(
        supabase
            .from('service_requests')
            .update({ status, resolved_at: resolvedAt })
            .eq('request_id', requestId)
            .select(REQUEST_FIELDS)
            .single()
    );
}

/**
 * Assign an employee to a request. Pass null to unassign.
 */
export async function assignEmployeeToRequest(requestId, employeeId) {
    const value = employeeId === null || employeeId === undefined || employeeId === ''
        ? null
        : Number(employeeId);

    return run(
        supabase
            .from('service_requests')
            .update({ assigned_employee_id: value })
            .eq('request_id', requestId)
            .select(REQUEST_FIELDS)
            .single()
    );
}

export async function updateServiceRequest(requestId, updates) {
    return run(
        supabase
            .from('service_requests')
            .update(updates)
            .eq('request_id', requestId)
            .select(REQUEST_FIELDS)
            .single()
    );
}
