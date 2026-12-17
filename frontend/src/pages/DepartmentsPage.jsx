import { useMemo } from 'react';
import { Landmark, UserCog, ClipboardList, Clock3 } from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Cell
} from 'recharts';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import { getDepartments, getEmployees, getServiceRequests } from '../services/index.js';
import { CHART_COLORS, CHART_GRID, CHART_TICK, CHART_TOOLTIP } from '../lib/chartTheme.js';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

const COLORS = CHART_COLORS;

export default function DepartmentsPage() {
    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            departments: getDepartments,
            employees: getEmployees,
            requests: getServiceRequests
        });
    }, []);

    const departments = data?.departments ?? [];
    const employees = data?.employees ?? [];
    const requests = data?.requests ?? [];

    const enriched = useMemo(() => {
        return departments.map((department) => {
            const departmentEmployees = employees.filter(
                (employee) => Number(employee.department_id) === Number(department.department_id)
            );
            const departmentRequests = requests.filter(
                (request) => Number(request.department_id) === Number(department.department_id)
            );
            const openRequests = departmentRequests.filter(
                (request) => request.status === 'OPEN' || request.status === 'IN_PROGRESS'
            );
            return {
                ...department,
                employeeCount: departmentEmployees.length,
                requestCount: departmentRequests.length,
                openRequests: openRequests.length
            };
        });
    }, [departments, employees, requests]);

    const maxRequests = Math.max(1, ...enriched.map((department) => department.requestCount));
    const chartData = enriched.map((department, index) => ({
        name: department.name,
        value: department.requestCount,
        color: COLORS[index % COLORS.length]
    }));

    if (loading) return <LoadingState />;

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Departments</h2>
                    <p className="section-subtitle">Municipal departments, staffing and request workload.</p>
                </div>
            </div>

            {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="stats-grid">
                <StatCard icon={Landmark} label="Departments" value={departments.length} hint="Municipal units" tone="indigo" />
                <StatCard icon={UserCog} label="Employees" value={employees.length} hint="Across all departments" tone="sky" />
                <StatCard icon={ClipboardList} label="Service Requests" value={requests.length} hint="All departments" tone="emerald" />
                <StatCard
                    icon={Clock3}
                    label="Active Requests"
                    value={enriched.reduce((sum, department) => sum + department.openRequests, 0)}
                    hint="Open or in progress"
                    tone="amber"
                />
            </div>

            {departments.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={Landmark}
                        title="No departments visible"
                        message="If the database already has departments, Row Level Security may be blocking access — run rls_policies.sql in Supabase."
                    />
                </div>
            ) : (
                <>
                    <div className="card chart-card">
                        <div className="card-head">
                            <div>
                                <h3>Requests by Department</h3>
                                <p className="card-subtitle">Total service requests per department</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart
                                data={chartData}
                                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                                barCategoryGap="28%"
                            >
                                <defs>
                                    {chartData.map((entry, index) => (
                                        <pattern
                                            key={entry.name}
                                            id={`dept-bar-${index}`}
                                            width="8"
                                            height="8"
                                            patternUnits="userSpaceOnUse"
                                            patternTransform="rotate(45)"
                                        >
                                            <rect width="8" height="8" fill={entry.color} />
                                            <rect width="2.6" height="8" fill="rgba(255, 255, 255, 0.4)" />
                                        </pattern>
                                    ))}
                                </defs>
                                <CartesianGrid strokeDasharray="4 6" vertical={false} stroke={CHART_GRID} />
                                <XAxis
                                    dataKey="name"
                                    tick={CHART_TICK}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={CHART_TICK}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    {...CHART_TOOLTIP}
                                    cursor={{ fill: 'rgba(17, 24, 39, 0.035)' }}
                                />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={46}>
                                    {chartData.map((entry, index) => (
                                        <Cell key={entry.name} fill={`url(#dept-bar-${index})`} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="department-grid">
                        {enriched.map((department, index) => {
                            const color = COLORS[index % COLORS.length];
                            const workloadPct = Math.round((department.requestCount / maxRequests) * 100);
                            return (
                                <div className="card department-card" key={department.department_id}>
                                    <div className="district-card-head">
                                        <span className="district-mark" style={{ background: `${color}18`, color }}>
                                            <Landmark size={20} />
                                        </span>
                                        <div>
                                            <h3>{department.name}</h3>
                                            <span className="muted">Department #{department.department_id}</span>
                                        </div>
                                    </div>
                                    <p className="department-desc">
                                        {department.description || 'No description provided.'}
                                    </p>
                                    <div className="district-numbers two-col">
                                        <div>
                                            <span>Employees</span>
                                            <strong>{department.employeeCount}</strong>
                                        </div>
                                        <div>
                                            <span>Requests</span>
                                            <strong>{department.requestCount}</strong>
                                        </div>
                                    </div>
                                    <div className="density-bar">
                                        <div className="density-bar-label">
                                            <span>Active workload</span>
                                            <strong>{department.openRequests} active</strong>
                                        </div>
                                        <div className="progress-track">
                                            <div
                                                className="progress-fill"
                                                style={{
                                                    width: `${workloadPct}%`,
                                                    background: `repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0 2px, transparent 2px 6px), ${color}`
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
