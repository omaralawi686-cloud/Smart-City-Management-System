import { useMemo, useState } from 'react';
import {
    Wrench,
    Plus,
    Search,
    X,
    CheckCircle2,
    AlertTriangle,
    DollarSign,
    Clock,
    Trash2,
    RotateCcw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import {
    getMaintenanceTasks,
    getIotDevices,
    getEmployees,
    createMaintenanceTask,
    setMaintenanceTaskCompletion,
    deleteMaintenanceTask
} from '../services/index.js';
import { DEVICE_TYPE_META } from '../lib/constants.js';
import { formatDate, formatCurrency, isOverdue, todayISO, truncate } from '../lib/format.js';
import StatCard from '../components/StatCard.jsx';
import Modal from '../components/Modal.jsx';
import EntityPicker from '../components/EntityPicker.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

function AddTaskModal({ devices, employees, onClose, onCreated }) {
    const [form, setForm] = useState({
        device_id: '',
        employee_id: '',
        description: '',
        scheduled_date: todayISO(),
        cost: '0'
    });
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const update = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

    const deviceOptions = devices.map((device) => ({
        value: device.device_id,
        label: `${DEVICE_TYPE_META[device.device_type]?.label || device.device_type} · ${device.location_desc || `Device #${device.device_id}`}`
    }));
    const employeeOptions = employees.map((employee) => ({
        value: employee.employee_id,
        label: `${employee.full_name}${employee.job_title ? ` · ${employee.job_title}` : ''}`
    }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError('');
        if (!form.device_id) return setFormError('Please choose a device.');
        if (!form.employee_id) return setFormError('Please choose an employee.');
        if (!form.description.trim()) return setFormError('Description is required.');
        if (!form.scheduled_date) return setFormError('Scheduled date is required.');
        const cost = Number(form.cost);
        if (!Number.isFinite(cost) || cost < 0) return setFormError('Cost must be zero or greater.');

        setSubmitting(true);
        const result = await createMaintenanceTask({
            device_id: Number(form.device_id),
            employee_id: Number(form.employee_id),
            description: form.description,
            scheduled_date: form.scheduled_date,
            cost
        });
        setSubmitting(false);
        if (result.error) {
            setFormError(result.error);
            return;
        }
        onCreated();
    };

    return (
        <Modal title="New Maintenance Task" subtitle="Schedule work on an IoT device" onClose={onClose}>
            <form className="form-stack" onSubmit={handleSubmit}>
                {formError ? (
                    <div className="alert alert-error">
                        <div className="alert-content"><span>{formError}</span></div>
                    </div>
                ) : null}

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="mt-device">Device *</label>
                        <EntityPicker
                            options={deviceOptions}
                            value={form.device_id}
                            onChange={update('device_id')}
                            placeholder="Select device"
                            fallbackLabel="Device ID"
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="mt-employee">Technician *</label>
                        <EntityPicker
                            options={employeeOptions}
                            value={form.employee_id}
                            onChange={update('employee_id')}
                            placeholder="Select employee"
                            fallbackLabel="Employee ID"
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="mt-description">Description *</label>
                    <input
                        id="mt-description"
                        className="input"
                        placeholder="e.g. Replace faulty fill sensor"
                        value={form.description}
                        onChange={(event) => update('description')(event.target.value)}
                    />
                </div>

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="mt-date">Scheduled Date *</label>
                        <input
                            id="mt-date"
                            className="input"
                            type="date"
                            value={form.scheduled_date}
                            onChange={(event) => update('scheduled_date')(event.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="mt-cost">Cost</label>
                        <input
                            id="mt-cost"
                            className="input"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.cost}
                            onChange={(event) => update('cost')(event.target.value)}
                        />
                    </div>
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Creating…' : 'Create task'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default function MaintenancePage() {
    const { user } = useAuth();
    const canManage = user.role === 'admin' || user.role === 'technical_staff';

    const [search, setSearch] = useState('');
    const [completionFilter, setCompletionFilter] = useState('ALL');
    const [employeeFilter, setEmployeeFilter] = useState('ALL');
    const [addOpen, setAddOpen] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [flash, setFlash] = useState(null);

    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            tasks: getMaintenanceTasks,
            devices: getIotDevices,
            employees: getEmployees
        });
    }, []);

    const tasks = data?.tasks ?? [];
    const devices = data?.devices ?? [];
    const employees = data?.employees ?? [];

    const stats = useMemo(() => {
        const pending = tasks.filter((task) => !task.is_completed);
        const completed = tasks.filter((task) => task.is_completed);
        const overdue = pending.filter(isOverdue);
        const completedCost = completed.reduce((sum, task) => sum + Number(task.cost || 0), 0);
        return { pending, completed, overdue, completedCost };
    }, [tasks]);

    const filteredTasks = useMemo(() => {
        const query = search.trim().toLowerCase();
        return tasks.filter((task) => {
            if (completionFilter === 'PENDING' && task.is_completed) return false;
            if (completionFilter === 'COMPLETED' && !task.is_completed) return false;
            if (employeeFilter !== 'ALL' && String(task.employee_id) !== String(employeeFilter)) return false;
            if (query) {
                const haystack = [
                    task.task_id,
                    task.description,
                    task.employee?.full_name,
                    task.device?.location_desc,
                    DEVICE_TYPE_META[task.device?.device_type]?.label
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [tasks, search, completionFilter, employeeFilter]);

    const filtersActive = search.trim() !== ''
        || completionFilter !== 'ALL'
        || employeeFilter !== 'ALL';

    const clearFilters = () => {
        setSearch('');
        setCompletionFilter('ALL');
        setEmployeeFilter('ALL');
    };

    const handleToggle = async (task) => {
        setFlash(null);
        setBusyId(task.task_id);
        const result = await setMaintenanceTaskCompletion(task.task_id, !task.is_completed);
        setBusyId(null);
        if (result.error) {
            setFlash({ type: 'error', text: result.error });
            return;
        }
        setFlash({
            type: 'success',
            text: task.is_completed ? 'Task reopened.' : 'Task marked as completed.'
        });
        reload();
    };

    const handleDelete = async (task) => {
        if (!window.confirm(`Delete maintenance task #${task.task_id}? This cannot be undone.`)) return;
        setFlash(null);
        setBusyId(task.task_id);
        const result = await deleteMaintenanceTask(task.task_id);
        setBusyId(null);
        if (result.error) {
            setFlash({ type: 'error', text: result.error });
            return;
        }
        setFlash({ type: 'success', text: 'Task deleted.' });
        reload();
    };

    const handleCreated = () => {
        setAddOpen(false);
        setFlash({ type: 'success', text: 'Maintenance task created.' });
        reload();
    };

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Maintenance Tasks</h2>
                    <p className="section-subtitle">
                        {canManage
                            ? 'Schedule device maintenance, track completion and control costs.'
                            : 'View scheduled device maintenance and costs.'}
                    </p>
                </div>
                {canManage ? (
                    <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                        <Plus size={16} /> New Task
                    </button>
                ) : null}
            </div>

            {flash ? (
                <div className={`alert alert-${flash.type === 'error' ? 'error' : 'success'}`}>
                    <div className="alert-content"><span>{flash.text}</span></div>
                    <button type="button" className="icon-btn" onClick={() => setFlash(null)} aria-label="Dismiss">
                        <X size={14} />
                    </button>
                </div>
            ) : null}

            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="stats-grid">
                <StatCard
                    icon={Clock}
                    label="Pending Tasks"
                    value={stats.pending.length}
                    hint={`${stats.overdue.length} overdue`}
                    tone="amber"
                />
                <StatCard
                    icon={CheckCircle2}
                    label="Completed Tasks"
                    value={stats.completed.length}
                    hint={`of ${tasks.length} total`}
                    tone="emerald"
                />
                <StatCard
                    icon={AlertTriangle}
                    label="Overdue"
                    value={stats.overdue.length}
                    hint="Past scheduled date"
                    tone="rose"
                />
                <StatCard
                    icon={DollarSign}
                    label="Completed Cost"
                    value={formatCurrency(stats.completedCost)}
                    hint="Completed tasks only"
                    tone="sky"
                />
            </div>

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search task, device or technician…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <select
                        className="input filter-select"
                        value={completionFilter}
                        onChange={(event) => setCompletionFilter(event.target.value)}
                        aria-label="Filter by completion"
                    >
                        <option value="ALL">All tasks</option>
                        <option value="PENDING">Pending</option>
                        <option value="COMPLETED">Completed</option>
                    </select>
                    <select
                        className="input filter-select"
                        value={employeeFilter}
                        onChange={(event) => setEmployeeFilter(event.target.value)}
                        aria-label="Filter by technician"
                    >
                        <option value="ALL">All technicians</option>
                        {employees.map((employee) => (
                            <option key={employee.employee_id} value={employee.employee_id}>
                                {employee.full_name}
                            </option>
                        ))}
                    </select>
                    {filtersActive ? (
                        <button type="button" className="btn btn-small btn-ghost" onClick={clearFilters}>
                            <X size={14} /> Clear
                        </button>
                    ) : null}
                </div>

                {loading ? (
                    <LoadingState />
                ) : filteredTasks.length === 0 ? (
                    <EmptyState
                        icon={Wrench}
                        title={tasks.length === 0 ? 'No maintenance tasks yet' : 'No matching tasks'}
                        message={
                            tasks.length === 0
                                ? 'If the database already has tasks, Row Level Security may be blocking access — run rls_policies.sql in Supabase.'
                                : 'Try adjusting or clearing the filters.'
                        }
                        action={
                            canManage ? (
                                <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                                    <Plus size={16} /> New Task
                                </button>
                            ) : null
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filteredTasks.length} of {tasks.length} tasks
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Task</th>
                                        <th>Device</th>
                                        <th>Technician</th>
                                        <th>Scheduled</th>
                                        <th>Cost</th>
                                        <th>Status</th>
                                        {canManage ? <th>Actions</th> : null}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTasks.map((task) => {
                                        const overdue = isOverdue(task);
                                        const deviceMeta = DEVICE_TYPE_META[task.device?.device_type];
                                        return (
                                            <tr key={task.task_id}>
                                                <td className="muted">#{task.task_id}</td>
                                                <td>
                                                    <span className="cell-title">{truncate(task.description, 54)}</span>
                                                </td>
                                                <td>
                                                    <span className="cell-title">{deviceMeta?.label || task.device?.device_type || '—'}</span>
                                                    <span className="cell-sub">{task.device?.location_desc || '—'}</span>
                                                </td>
                                                <td>{task.employee?.full_name || '—'}</td>
                                                <td>
                                                    <span className={overdue ? 'text-danger' : ''}>
                                                        {formatDate(task.scheduled_date)}
                                                    </span>
                                                    {overdue ? (
                                                        <span className="cell-sub"><AlertTriangle size={12} /> Overdue</span>
                                                    ) : null}
                                                </td>
                                                <td>{formatCurrency(task.cost)}</td>
                                                <td>
                                                    <span className={`badge ${task.is_completed ? 'device-active' : 'status-open'}`}>
                                                        {task.is_completed ? 'Completed' : 'Pending'}
                                                    </span>
                                                </td>
                                                {canManage ? (
                                                    <td>
                                                        <div className="row-actions">
                                                            <button
                                                                type="button"
                                                                className="btn btn-small btn-secondary"
                                                                onClick={() => handleToggle(task)}
                                                                disabled={busyId === task.task_id}
                                                            >
                                                                {task.is_completed ? (
                                                                    <><RotateCcw size={13} /> Reopen</>
                                                                ) : (
                                                                    <><CheckCircle2 size={13} /> Complete</>
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="icon-btn danger"
                                                                title="Delete task"
                                                                aria-label="Delete task"
                                                                onClick={() => handleDelete(task)}
                                                                disabled={busyId === task.task_id}
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                ) : null}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {addOpen ? (
                <AddTaskModal
                    devices={devices}
                    employees={employees}
                    onClose={() => setAddOpen(false)}
                    onCreated={handleCreated}
                />
            ) : null}
        </div>
    );
}
