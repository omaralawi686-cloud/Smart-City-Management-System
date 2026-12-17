import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Search, ClipboardList, X, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import {
    getServiceRequests,
    getServiceRequestsByCitizen,
    getDepartments,
    getDistricts,
    getEmployees,
    getCitizens,
    createServiceRequest,
    updateServiceRequestStatus,
    assignEmployeeToRequest
} from '../services/index.js';
import {
    REQUEST_STATUSES,
    STATUS_META,
    PRIORITIES,
    PRIORITY_META,
    REQUEST_CATEGORIES
} from '../lib/constants.js';
import { formatDate, formatDateTime, truncate } from '../lib/format.js';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';
import Modal from '../components/Modal.jsx';
import EntityPicker from '../components/EntityPicker.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

const emptyResult = async () => ({ data: [], error: null });

function Flash({ flash, onClose }) {
    if (!flash) return null;
    return (
        <div className={`alert alert-${flash.type === 'error' ? 'error' : 'success'}`}>
            <div className="alert-content">
                <span>{flash.text}</span>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Dismiss">
                <X size={14} />
            </button>
        </div>
    );
}

function CreateRequestModal({ user, departments, districts, citizens, canManage, onClose, onCreated }) {
    const isCitizen = user.role === 'citizen';
    const [form, setForm] = useState({
        citizen_id: isCitizen ? String(user.citizenId ?? '') : '',
        department_id: '',
        district_id: isCitizen ? String(user.districtId ?? '') : '',
        category: '',
        description: '',
        priority: 'MEDIUM'
    });
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const update = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError('');

        if (!form.citizen_id) return setFormError('Please choose a citizen.');
        if (!form.department_id) return setFormError('Please choose a department.');
        if (!form.district_id) return setFormError('Please choose a district.');
        if (!form.category.trim()) return setFormError('Category is required.');
        if (!form.description.trim()) return setFormError('Description is required.');

        setSubmitting(true);
        const result = await createServiceRequest({
            citizen_id: Number(form.citizen_id),
            department_id: Number(form.department_id),
            district_id: Number(form.district_id),
            category: form.category,
            description: form.description,
            priority: form.priority
        });
        setSubmitting(false);

        if (result.error) {
            setFormError(result.error);
            return;
        }
        onCreated(result.data);
    };

    const citizenOptions = citizens.map((citizen) => ({
        value: citizen.citizen_id,
        label: citizen.full_name
    }));
    const departmentOptions = departments.map((department) => ({
        value: department.department_id,
        label: department.name
    }));
    const districtOptions = districts.map((district) => ({
        value: district.district_id,
        label: district.name
    }));

    return (
        <Modal
            title="New Service Request"
            subtitle="Report an issue to the responsible department"
            onClose={onClose}
            size="md"
        >
            <form className="form-stack" onSubmit={handleSubmit}>
                {formError ? (
                    <div className="alert alert-error">
                        <div className="alert-content"><span>{formError}</span></div>
                    </div>
                ) : null}

                {isCitizen ? (
                    <div className="form-group">
                        <label>Submitting as</label>
                        <div className="readonly-field">{user.name} · citizen #{user.citizenId}</div>
                    </div>
                ) : (
                    <div className="form-group">
                        <label htmlFor="req-citizen">Citizen *</label>
                        <EntityPicker
                            options={citizenOptions}
                            value={form.citizen_id}
                            onChange={update('citizen_id')}
                            placeholder="Select citizen"
                            fallbackLabel="Citizen ID"
                        />
                        {canManage && citizens.length === 0 ? (
                            <span className="field-hint">Citizen list is empty; enter the citizen_id manually.</span>
                        ) : null}
                    </div>
                )}

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="req-department">Department *</label>
                        <EntityPicker
                            options={departmentOptions}
                            value={form.department_id}
                            onChange={update('department_id')}
                            placeholder="Select department"
                            fallbackLabel="Department ID"
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="req-district">District *</label>
                        <EntityPicker
                            options={districtOptions}
                            value={form.district_id}
                            onChange={update('district_id')}
                            placeholder="Select district"
                            fallbackLabel="District ID"
                        />
                    </div>
                </div>

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="req-category">Category *</label>
                        <input
                            id="req-category"
                            className="input"
                            list="request-categories"
                            placeholder="e.g. Street Light"
                            value={form.category}
                            onChange={(event) => update('category')(event.target.value)}
                        />
                        <datalist id="request-categories">
                            {REQUEST_CATEGORIES.map((category) => (
                                <option key={category} value={category} />
                            ))}
                        </datalist>
                    </div>
                    <div className="form-group">
                        <label htmlFor="req-priority">Priority</label>
                        <select
                            id="req-priority"
                            className="input"
                            value={form.priority}
                            onChange={(event) => update('priority')(event.target.value)}
                        >
                            {PRIORITIES.map((priority) => (
                                <option key={priority} value={priority}>
                                    {PRIORITY_META[priority].label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="req-description">Description *</label>
                    <textarea
                        id="req-description"
                        className="input textarea"
                        rows={4}
                        placeholder="Describe the problem and where it is located…"
                        value={form.description}
                        onChange={(event) => update('description')(event.target.value)}
                    />
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Submitting…' : 'Submit request'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function RequestDetailModal({ request, user, canManage, employees, onClose, onSaved }) {
    const [status, setStatus] = useState(request.status);
    const [employeeId, setEmployeeId] = useState(
        request.assigned_employee_id ? String(request.assigned_employee_id) : ''
    );
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    const eligibleEmployees = employees.filter((employee) => (
        Number(employee.department_id) === Number(request.department_id)
        || Number(employee.employee_id) === Number(request.assigned_employee_id)
    ));
    const employeeOptions = eligibleEmployees.map((employee) => ({
        value: employee.employee_id,
        label: `${employee.full_name}${employee.department?.name ? ` · ${employee.department.name}` : ''}`
    }));

    const handleSave = async () => {
        setSaveError('');
        setSaving(true);

        if (status !== request.status) {
            const statusResult = await updateServiceRequestStatus(request.request_id, status);
            if (statusResult.error) {
                setSaving(false);
                setSaveError(statusResult.error);
                return;
            }
        }

        const originalEmployee = request.assigned_employee_id
            ? String(request.assigned_employee_id)
            : '';
        if (employeeId !== originalEmployee) {
            const assignResult = await assignEmployeeToRequest(
                request.request_id,
                employeeId === '' ? null : Number(employeeId)
            );
            if (assignResult.error) {
                setSaving(false);
                setSaveError(assignResult.error);
                return;
            }
        }

        setSaving(false);
        onSaved();
    };

    return (
        <Modal
            title={`Request #${request.request_id}`}
            subtitle={`Created ${formatDateTime(request.created_at)}`}
            onClose={onClose}
            size="lg"
        >
            <div className="detail-stack">
                <div className="badge-row">
                    <StatusBadge status={request.status} />
                    <PriorityBadge priority={request.priority} />
                    <span className="badge badge-neutral">{request.category}</span>
                </div>

                <div className="detail-grid">
                    <div>
                        <span className="detail-label">Citizen</span>
                        <strong>{request.citizen?.full_name || '—'}</strong>
                        {request.citizen?.phone ? <span className="muted">{request.citizen.phone}</span> : null}
                    </div>
                    <div>
                        <span className="detail-label">Department</span>
                        <strong>{request.department?.name || '—'}</strong>
                    </div>
                    <div>
                        <span className="detail-label">District</span>
                        <strong>{request.district?.name || '—'}</strong>
                    </div>
                    <div>
                        <span className="detail-label">Assigned Employee</span>
                        <strong>{request.assigned_employee?.full_name || 'Not assigned'}</strong>
                        {request.assigned_employee?.job_title ? (
                            <span className="muted">{request.assigned_employee.job_title}</span>
                        ) : null}
                    </div>
                    <div>
                        <span className="detail-label">Created</span>
                        <strong>{formatDateTime(request.created_at)}</strong>
                    </div>
                    <div>
                        <span className="detail-label">Resolved / Closed</span>
                        <strong>{request.resolved_at ? formatDateTime(request.resolved_at) : '—'}</strong>
                    </div>
                </div>

                <div>
                    <span className="detail-label">Description</span>
                    <p className="description-box">{request.description}</p>
                </div>

                {canManage ? (
                    <div className="manage-panel">
                        <div className="manage-head">
                            <h3>Manage request</h3>
                            {user.employeeId && Number(user.departmentId) === Number(request.department_id) ? (
                                <button
                                    type="button"
                                    className="btn btn-small btn-ghost"
                                    onClick={() => setEmployeeId(String(user.employeeId))}
                                >
                                    <UserCheck size={14} /> Assign to me
                                </button>
                            ) : null}
                        </div>

                        {saveError ? (
                            <div className="alert alert-error">
                                <div className="alert-content"><span>{saveError}</span></div>
                            </div>
                        ) : null}

                        <div className="form-grid-2">
                            <div className="form-group">
                                <label htmlFor="detail-status">Status</label>
                                <select
                                    id="detail-status"
                                    className="input"
                                    value={status}
                                    onChange={(event) => setStatus(event.target.value)}
                                >
                                    {REQUEST_STATUSES.map((item) => (
                                        <option key={item} value={item}>
                                            {STATUS_META[item].label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label htmlFor="detail-employee">Assigned Employee</label>
                                <EntityPicker
                                    options={employeeOptions}
                                    value={employeeId}
                                    onChange={setEmployeeId}
                                    fallbackLabel="Employee ID"
                                    allowEmpty
                                    emptyLabel="Unassigned"
                                />
                            </div>
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
                                Close
                            </button>
                            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                                {saving ? 'Saving…' : 'Save changes'}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>
        </Modal>
    );
}

export default function ServiceRequestsPage() {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const isCitizen = user.role === 'citizen';
    const canManage = user.role === 'admin' || user.role === 'employee';
    const canCreate = user.role === 'admin' || (isCitizen && Boolean(user.citizenId));

    const [createOpen, setCreateOpen] = useState(Boolean(location.state?.openCreate && canCreate));
    const [detailRequest, setDetailRequest] = useState(null);
    const [flash, setFlash] = useState(null);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [districtFilter, setDistrictFilter] = useState('ALL');
    const [departmentFilter, setDepartmentFilter] = useState('ALL');
    const [scope, setScope] = useState('ALL');

    useEffect(() => {
        if (location.state?.openCreate) {
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.state, location.pathname, navigate]);

    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            requests: isCitizen
                ? (user.citizenId ? () => getServiceRequestsByCitizen(user.citizenId) : emptyResult)
                : getServiceRequests,
            departments: getDepartments,
            districts: getDistricts,
            employees: canManage ? getEmployees : emptyResult,
            citizens: canManage ? getCitizens : emptyResult
        });
    }, [isCitizen, canManage, user.citizenId]);

    const requests = data?.requests ?? [];
    const departments = data?.departments ?? [];
    const districts = data?.districts ?? [];
    const employees = data?.employees ?? [];
    const citizens = data?.citizens ?? [];

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase();
        return requests.filter((request) => {
            if (statusFilter !== 'ALL' && request.status !== statusFilter) return false;
            if (priorityFilter !== 'ALL' && request.priority !== priorityFilter) return false;
            if (districtFilter !== 'ALL' && String(request.district_id) !== String(districtFilter)) return false;
            if (departmentFilter !== 'ALL' && String(request.department_id) !== String(departmentFilter)) return false;
            if (scope === 'MINE' && Number(request.assigned_employee_id) !== Number(user.employeeId)) {
                return false;
            }
            if (query) {
                const haystack = [
                    request.request_id,
                    request.category,
                    request.description,
                    request.status,
                    request.priority,
                    request.citizen?.full_name,
                    request.department?.name,
                    request.district?.name,
                    request.assigned_employee?.full_name
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [requests, search, statusFilter, priorityFilter, districtFilter, departmentFilter, scope, user.employeeId]);

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('ALL');
        setPriorityFilter('ALL');
        setDistrictFilter('ALL');
        setDepartmentFilter('ALL');
        setScope('ALL');
    };

    const filtersActive = search.trim() !== ''
        || statusFilter !== 'ALL'
        || priorityFilter !== 'ALL'
        || districtFilter !== 'ALL'
        || departmentFilter !== 'ALL'
        || scope !== 'ALL';

    const handleCreated = () => {
        setCreateOpen(false);
        setFlash({ type: 'success', text: 'Service request submitted successfully.' });
        reload();
    };

    const handleSaved = () => {
        setDetailRequest(null);
        setFlash({ type: 'success', text: 'Service request updated successfully.' });
        reload();
    };

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">
                        {isCitizen ? 'My Service Requests' : 'Service Requests'}
                    </h2>
                    <p className="section-subtitle">
                        {isCitizen
                            ? 'Track the status of issues you reported to the city.'
                            : 'Review, assign and resolve citizen requests.'}
                    </p>
                </div>
                {canCreate ? (
                    <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                        <Plus size={16} /> New Request
                    </button>
                ) : null}
            </div>

            <Flash flash={flash} onClose={() => setFlash(null)} />
            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search category, description, citizen…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <select
                        className="input filter-select"
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        aria-label="Filter by status"
                    >
                        <option value="ALL">All statuses</option>
                        {REQUEST_STATUSES.map((status) => (
                            <option key={status} value={status}>{STATUS_META[status].label}</option>
                        ))}
                    </select>
                    <select
                        className="input filter-select"
                        value={priorityFilter}
                        onChange={(event) => setPriorityFilter(event.target.value)}
                        aria-label="Filter by priority"
                    >
                        <option value="ALL">All priorities</option>
                        {PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>{PRIORITY_META[priority].label}</option>
                        ))}
                    </select>
                    <select
                        className="input filter-select"
                        value={districtFilter}
                        onChange={(event) => setDistrictFilter(event.target.value)}
                        aria-label="Filter by district"
                    >
                        <option value="ALL">All districts</option>
                        {districts.map((district) => (
                            <option key={district.district_id} value={district.district_id}>
                                {district.name}
                            </option>
                        ))}
                    </select>
                    {!isCitizen ? (
                        <select
                            className="input filter-select"
                            value={departmentFilter}
                            onChange={(event) => setDepartmentFilter(event.target.value)}
                            aria-label="Filter by department"
                        >
                            <option value="ALL">All departments</option>
                            {departments.map((department) => (
                                <option key={department.department_id} value={department.department_id}>
                                    {department.name}
                                </option>
                            ))}
                        </select>
                    ) : null}
                    {canManage && user.employeeId ? (
                        <select
                            className="input filter-select"
                            value={scope}
                            onChange={(event) => setScope(event.target.value)}
                            aria-label="Filter by assignment"
                        >
                            <option value="ALL">Everyone</option>
                            <option value="MINE">Assigned to me</option>
                        </select>
                    ) : null}
                    {filtersActive ? (
                        <button type="button" className="btn btn-small btn-ghost" onClick={clearFilters}>
                            <X size={14} /> Clear
                        </button>
                    ) : null}
                </div>

                {loading ? (
                    <LoadingState />
                ) : filteredRequests.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title={requests.length === 0 ? 'No service requests yet' : 'No matching requests'}
                        message={
                            requests.length === 0
                                ? (isCitizen
                                    ? 'You have not submitted any service requests yet.'
                                    : 'If the database already has requests, Row Level Security may be blocking access — run rls_policies.sql in Supabase.')
                                : 'Try adjusting or clearing the filters.'
                        }
                        action={
                            canCreate ? (
                                <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                                    <Plus size={16} /> New Request
                                </button>
                            ) : null
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filteredRequests.length} of {requests.length} requests
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Category & Description</th>
                                        {!isCitizen ? <th>Citizen</th> : null}
                                        <th>Department</th>
                                        <th>District</th>
                                        <th>Priority</th>
                                        <th>Status</th>
                                        <th>Assigned To</th>
                                        <th>Created</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRequests.map((request) => (
                                        <tr
                                            key={request.request_id}
                                            className="clickable-row"
                                            onClick={() => setDetailRequest(request)}
                                        >
                                            <td className="muted">#{request.request_id}</td>
                                            <td>
                                                <span className="cell-title">{request.category}</span>
                                                <span className="cell-sub">{truncate(request.description, 60)}</span>
                                            </td>
                                            {!isCitizen ? (
                                                <td>{request.citizen?.full_name || '—'}</td>
                                            ) : null}
                                            <td>{request.department?.name || '—'}</td>
                                            <td>{request.district?.name || '—'}</td>
                                            <td><PriorityBadge priority={request.priority} /></td>
                                            <td><StatusBadge status={request.status} /></td>
                                            <td>{request.assigned_employee?.full_name || <span className="muted">Unassigned</span>}</td>
                                            <td className="muted">{formatDate(request.created_at)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-small btn-ghost"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        setDetailRequest(request);
                                                    }}
                                                >
                                                    Details
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {createOpen ? (
                <CreateRequestModal
                    user={user}
                    departments={departments}
                    districts={districts}
                    citizens={citizens}
                    canManage={canManage}
                    onClose={() => setCreateOpen(false)}
                    onCreated={handleCreated}
                />
            ) : null}

            {detailRequest ? (
                <RequestDetailModal
                    key={detailRequest.request_id}
                    request={detailRequest}
                    user={user}
                    canManage={canManage}
                    employees={employees}
                    onClose={() => setDetailRequest(null)}
                    onSaved={handleSaved}
                />
            ) : null}
        </div>
    );
}
