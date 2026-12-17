import { useMemo, useState } from 'react';
import { UserCog, Search, X } from 'lucide-react';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import { getEmployees, getDepartments } from '../services/index.js';
import { formatDate } from '../lib/format.js';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

function initials(name) {
    return String(name || '?')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');
}

export default function EmployeesPage() {
    const [search, setSearch] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('ALL');

    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            employees: getEmployees,
            departments: getDepartments
        });
    }, []);

    const employees = data?.employees ?? [];
    const departments = data?.departments ?? [];

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return employees.filter((employee) => {
            if (departmentFilter !== 'ALL' && String(employee.department_id) !== String(departmentFilter)) {
                return false;
            }
            if (query) {
                const haystack = [
                    employee.employee_id,
                    employee.full_name,
                    employee.job_title,
                    employee.department?.name
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [employees, search, departmentFilter]);

    const filtersActive = search.trim() !== '' || departmentFilter !== 'ALL';

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Employees</h2>
                    <p className="section-subtitle">Municipal staff and the departments they work for.</p>
                </div>
            </div>

            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search name, job title or department…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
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
                    {filtersActive ? (
                        <button
                            type="button"
                            className="btn btn-small btn-ghost"
                            onClick={() => {
                                setSearch('');
                                setDepartmentFilter('ALL');
                            }}
                        >
                            <X size={14} /> Clear
                        </button>
                    ) : null}
                </div>

                {loading ? (
                    <LoadingState />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        icon={UserCog}
                        title={employees.length === 0 ? 'No employees visible' : 'No matching employees'}
                        message={
                            employees.length === 0
                                ? 'If the database already has employees, Row Level Security may be blocking access — run rls_policies.sql in Supabase.'
                                : 'Try adjusting or clearing the filters.'
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filtered.length} of {employees.length} employees
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Employee</th>
                                        <th>Job Title</th>
                                        <th>Department</th>
                                        <th>Hire Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((employee) => (
                                        <tr key={employee.employee_id}>
                                            <td className="muted">#{employee.employee_id}</td>
                                            <td>
                                                <div className="person-cell">
                                                    <span className="avatar avatar-sm">{initials(employee.full_name)}</span>
                                                    <span className="cell-title">{employee.full_name}</span>
                                                </div>
                                            </td>
                                            <td>{employee.job_title || '—'}</td>
                                            <td>
                                                <span className="badge badge-neutral">
                                                    {employee.department?.name || '—'}
                                                </span>
                                            </td>
                                            <td className="muted">{formatDate(employee.hire_date)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
