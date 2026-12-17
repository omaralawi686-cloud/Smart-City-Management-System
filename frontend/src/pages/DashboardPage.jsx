import { useId, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ClipboardList,
    CheckCircle2,
    Cpu,
    Wrench,
    Users,
    MapPin,
    AlertTriangle,
    DollarSign,
    Plus,
    ArrowRight,
    Clock,
    CalendarDays,
    Sparkles
} from 'lucide-react';
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import {
    getDistricts,
    getServiceRequests,
    getServiceRequestsByCitizen,
    getIotDevices,
    getMaintenanceTasks,
    getEmployees,
    getCitizens,
    getDepartments
} from '../services/index.js';
import {
    REQUEST_STATUSES,
    STATUS_META,
    PRIORITIES,
    PRIORITY_META,
    DEVICE_TYPES,
    DEVICE_TYPE_META,
    ROLE_LABELS
} from '../lib/constants.js';
import { formatDate, formatCurrency, formatNumber, isOverdue, truncate } from '../lib/format.js';
import { CHART_GRID, CHART_TICK, CHART_TOOLTIP } from '../lib/chartTheme.js';
import StatCard from '../components/StatCard.jsx';
import { StatusBadge, PriorityBadge } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner, InfoBanner } from '../components/States.jsx';

const emptyResult = async () => ({ data: [], error: null });

const DEVICE_SHORT = {
    TRAFFIC: 'Traffic',
    AIR_QUALITY: 'Air',
    STREET_LIGHT: 'Light',
    WASTE_BIN: 'Waste',
    WATER: 'Water'
};

function ChartCard({ title, subtitle, children, isEmpty, span = 6 }) {
    return (
        <div className={`card chart-card chart-span-${span}`}>
            <div className="card-head">
                <div>
                    <h3>{title}</h3>
                    {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
                </div>
            </div>
            <div className="chart-body">
                {isEmpty ? (
                    <EmptyState title="No data yet" message="Charts appear once records are available." />
                ) : (
                    children
                )}
            </div>
        </div>
    );
}

function StatusDonut({ data }) {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    if (!total) return null;

    return (
        <div className="donut-wrap">
            <div className="donut-chart">
                <ResponsiveContainer width="100%" height={224}>
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={64}
                            outerRadius={94}
                            paddingAngle={3}
                            cornerRadius={6}
                            stroke="none"
                        >
                            {data.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip {...CHART_TOOLTIP} />
                    </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                    <strong>{total}</strong>
                    <span>Total</span>
                </div>
            </div>
            <div className="donut-legend">
                {data.map((item) => (
                    <div className="legend-row" key={item.name}>
                        <span className="legend-dot" style={{ background: item.color }} />
                        <span className="legend-label">{item.name}</span>
                        <strong>{item.value}</strong>
                    </div>
                ))}
            </div>
        </div>
    );
}

function BarChartCard({ data }) {
    const uid = useId().replace(/:/g, '');
    return (
        <ResponsiveContainer width="100%" height={236}>
            <BarChart
                data={data}
                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                barCategoryGap="28%"
            >
                <defs>
                    {data.map((entry, index) => (
                        <pattern
                            key={entry.name}
                            id={`${uid}-bar-${index}`}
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
                    cursor={{ fill: 'var(--chart-cursor)' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={38}>
                    {data.map((entry, index) => (
                        <Cell key={entry.name} fill={`url(#${uid}-bar-${index})`} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}

function RecentRequests({ requests, showCitizen }) {
    if (!requests.length) {
        return (
            <EmptyState
                icon={ClipboardList}
                title="No service requests yet"
                message="New citizen requests will appear here."
            />
        );
    }

    return (
        <div className="table-wrap">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Category</th>
                        {showCitizen ? <th>Citizen</th> : null}
                        <th>District</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Created</th>
                    </tr>
                </thead>
                <tbody>
                    {requests.slice(0, 6).map((request) => (
                        <tr key={request.request_id}>
                            <td className="muted">#{request.request_id}</td>
                            <td>
                                <span className="cell-title">{request.category}</span>
                                <span className="cell-sub">{truncate(request.description, 48)}</span>
                            </td>
                            {showCitizen ? (
                                <td>{request.citizen?.full_name || '—'}</td>
                            ) : null}
                            <td>{request.district?.name || '—'}</td>
                            <td><PriorityBadge priority={request.priority} /></td>
                            <td><StatusBadge status={request.status} /></td>
                            <td className="muted">{formatDate(request.created_at)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function UpcomingTasks({ tasks, districtsById }) {
    const pending = tasks
        .filter((task) => !task.is_completed)
        .sort((a, b) => String(a.scheduled_date).localeCompare(String(b.scheduled_date)))
        .slice(0, 5);

    if (!pending.length) {
        return (
            <EmptyState
                icon={Wrench}
                title="No pending maintenance"
                message="All scheduled maintenance tasks are completed."
            />
        );
    }

    return (
        <ul className="task-list">
            {pending.map((task) => {
                const overdue = isOverdue(task);
                const deviceMeta = DEVICE_TYPE_META[task.device?.device_type];
                const districtName = districtsById.get(Number(task.device?.district_id));
                return (
                    <li key={task.task_id} className="task-list-item">
                        <div className={`task-icon ${overdue ? 'task-icon-overdue' : ''}`}>
                            {overdue ? <AlertTriangle size={16} /> : <Wrench size={16} />}
                        </div>
                        <div className="task-info">
                            <strong>{truncate(task.description, 44)}</strong>
                            <span>
                                {deviceMeta?.label || 'Device'}
                                {task.device?.location_desc ? ` · ${task.device.location_desc}` : ''}
                                {districtName ? ` · ${districtName}` : ''}
                            </span>
                            <span className="task-meta">
                                <Clock size={12} /> {formatDate(task.scheduled_date)} · {task.employee?.full_name || 'Unassigned'}
                            </span>
                        </div>
                        <div className="task-side">
                            {overdue ? <span className="badge status-rejected">Overdue</span> : null}
                            <strong>{formatCurrency(task.cost)}</strong>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

export default function DashboardPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const role = user.role;

    const { data, error, loading, reload } = useAsyncData(async () => {
        const ops = role !== 'citizen';
        const requestsTask = role === 'citizen'
            ? (user.citizenId ? () => getServiceRequestsByCitizen(user.citizenId) : emptyResult)
            : role === 'technical_staff'
                ? emptyResult
                : getServiceRequests;

        return loadAll({
            districts: getDistricts,
            requests: requestsTask,
            devices: ops ? getIotDevices : emptyResult,
            tasks: ops ? getMaintenanceTasks : emptyResult,
            employees: ops ? getEmployees : emptyResult,
            citizens: role === 'admin' || role === 'employee' ? getCitizens : emptyResult,
            departments: role === 'admin' || role === 'employee' ? getDepartments : emptyResult
        });
    }, [role, user.citizenId]);

    const districts = data?.districts ?? [];
    const requests = data?.requests ?? [];
    const devices = data?.devices ?? [];
    const tasks = data?.tasks ?? [];
    const employees = data?.employees ?? [];
    const citizens = data?.citizens ?? [];

    const stats = useMemo(() => {
        const byStatus = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0, REJECTED: 0 };
        requests.forEach((request) => {
            if (byStatus[request.status] !== undefined) byStatus[request.status] += 1;
        });

        const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };
        requests.forEach((request) => {
            if (byPriority[request.priority] !== undefined) byPriority[request.priority] += 1;
        });

        const devicesByType = Object.fromEntries(DEVICE_TYPES.map((type) => [type, 0]));
        devices.forEach((device) => {
            devicesByType[device.device_type] = (devicesByType[device.device_type] || 0) + 1;
        });

        const devicesByStatus = { ACTIVE: 0, INACTIVE: 0, FAULTY: 0 };
        devices.forEach((device) => {
            if (devicesByStatus[device.status] !== undefined) devicesByStatus[device.status] += 1;
        });

        const pendingTasks = tasks.filter((task) => !task.is_completed);
        const completedTasks = tasks.filter((task) => task.is_completed);
        const overdueTasks = pendingTasks.filter(isOverdue);
        const completedCost = completedTasks.reduce((sum, task) => sum + Number(task.cost || 0), 0);

        const districtNameById = new Map(
            districts.map((district) => [Number(district.district_id), district.name])
        );

        const requestsByDistrict = {};
        requests.forEach((request) => {
            const name = request.district?.name
                || districtNameById.get(Number(request.district_id))
                || 'Other';
            requestsByDistrict[name] = (requestsByDistrict[name] || 0) + 1;
        });

        const spendByDistrict = {};
        completedTasks.forEach((task) => {
            const name = districtNameById.get(Number(task.device?.district_id)) || 'Other';
            spendByDistrict[name] = (spendByDistrict[name] || 0) + Number(task.cost || 0);
        });

        return {
            byStatus,
            byPriority,
            devicesByType,
            devicesByStatus,
            pendingTasks,
            completedTasks,
            overdueTasks,
            completedCost,
            requestsByDistrict,
            spendByDistrict
        };
    }, [requests, devices, tasks, districts]);

    const totalPopulation = districts.reduce((sum, district) => sum + Number(district.population || 0), 0);

    const statusChartData = REQUEST_STATUSES.map((status) => ({
        name: STATUS_META[status].label,
        value: stats.byStatus[status],
        color: STATUS_META[status].color
    }));

    const priorityChartData = PRIORITIES.map((priority) => ({
        name: PRIORITY_META[priority].label,
        value: stats.byPriority[priority],
        color: PRIORITY_META[priority].color
    }));

    const deviceTypeChartData = DEVICE_TYPES.map((type) => ({
        name: DEVICE_SHORT[type],
        value: stats.devicesByType[type],
        color: DEVICE_TYPE_META[type].color
    }));

    const deviceStatusChartData = [
        { name: 'Active', value: stats.devicesByStatus.ACTIVE, color: '#2f9e6b' },
        { name: 'Inactive', value: stats.devicesByStatus.INACTIVE, color: '#b4bed5' },
        { name: 'Faulty', value: stats.devicesByStatus.FAULTY, color: '#bd5539' }
    ];

    const districtRequestChartData = Object.entries(stats.requestsByDistrict).map(([name, value]) => ({
        name,
        value,
        color: '#1d4bc8'
    }));

    const districtSpendChartData = Object.entries(stats.spendByDistrict).map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        color: '#6696d2'
    }));

    const insight = useMemo(() => {
        if (role === 'technical_staff') {
            const total = devices.length;
            if (!total) return null;
            const active = stats.devicesByStatus.ACTIVE;
            return {
                value: Math.round((active / total) * 100),
                tag: 'Operations insight',
                title: `${active} of ${total} devices are active in the field`,
                text: active === total
                    ? 'Every monitored device is reporting normally.'
                    : `${stats.devicesByStatus.FAULTY} faulty and ${stats.devicesByStatus.INACTIVE} inactive devices may need attention.`,
                segments: [
                    { value: stats.devicesByStatus.ACTIVE, color: '#63d09b' },
                    { value: stats.devicesByStatus.INACTIVE, color: '#9db1d8' },
                    { value: stats.devicesByStatus.FAULTY, color: '#ec8a6f' }
                ]
            };
        }

        const total = requests.length;
        if (!total) return null;
        const resolved = stats.byStatus.RESOLVED;
        return {
            value: Math.round((resolved / total) * 100),
            tag: 'Service insight',
            title: role === 'citizen'
                ? `${resolved} of ${total} of your requests are resolved`
                : `${resolved} of ${total} service requests are resolved`,
            text: role === 'citizen'
                ? 'Track the remaining updates from My Requests.'
                : `${stats.byStatus.OPEN} open and ${stats.byStatus.IN_PROGRESS} in progress across the city.`,
            segments: [
                { value: stats.byStatus.OPEN, color: '#e8b566' },
                { value: stats.byStatus.IN_PROGRESS, color: '#7ea7ee' },
                { value: stats.byStatus.RESOLVED, color: '#63d09b' },
                { value: stats.byStatus.REJECTED, color: '#e58267' }
            ]
        };
    }, [role, requests, devices, stats]);

    const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    const districtsById = new Map(
        districts.map((district) => [Number(district.district_id), district.name])
    );

    const canCreateRequest = role === 'citizen' ? Boolean(user.citizenId) : role === 'admin';
    const isOps = role === 'admin' || role === 'employee';

    const restrictedNotice = districts.length > 0 && (
        role === 'citizen'
            ? requests.length === 0
            : role === 'technical_staff'
                ? devices.length === 0 && tasks.length === 0
                : requests.length === 0 && devices.length === 0 && tasks.length === 0
    );

    return (
        <div className="page-stack">
            <div className="welcome-banner">
                <div>
                    <p className="eyebrow">{ROLE_LABELS[role]} workspace</p>
                    <h2>Overview</h2>
                    <p className="welcome-text">
                        <strong>Welcome back, {user.name}.</strong>{' '}
                        {role === 'citizen'
                            ? 'Follow your service requests and stay up to date with your district.'
                            : role === 'technical_staff'
                                ? 'Monitor IoT devices and keep maintenance tasks on track.'
                                : 'Here is what is happening across the city today.'}
                    </p>
                </div>
                <div className="page-head-actions">
                    <span className="date-pill">
                        <CalendarDays size={15} /> {todayLabel}
                    </span>
                    {canCreateRequest ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate('/requests', { state: { openCreate: true } })}
                        >
                            <Plus size={16} /> New request
                        </button>
                    ) : null}
                </div>
            </div>

            {restrictedNotice ? (
                <InfoBanner tone="warning" title="Some tables returned no records">
                    If the database contains data, some records may be hidden by your account&apos;s role
                    permissions. Ask the database administrator to review the RLS policies for your role.
                </InfoBanner>
            ) : null}

            {loading ? <LoadingState /> : null}
            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            {!loading ? (
                <>
                    {insight ? (
                        <section className="insight-card" aria-label="City insight">
                            <span className="insight-ring" aria-hidden="true" />
                            <div className="insight-copy">
                                <span className="insight-pill">
                                    <Sparkles size={13} /> {insight.tag}
                                </span>
                                <h3>
                                    <strong>{insight.value}%</strong>
                                    {insight.title}
                                </h3>
                                <p>{insight.text}</p>
                            </div>
                            <div className="insight-segments" aria-hidden="true">
                                {insight.segments.map((segment, index) => (
                                    segment.value > 0 ? (
                                        <span
                                            key={index}
                                            style={{ flexGrow: segment.value, background: segment.color }}
                                        />
                                    ) : null
                                ))}
                            </div>
                        </section>
                    ) : null}

                    <div className="stats-grid">
                        {isOps ? (
                            <>
                                <StatCard
                                    icon={ClipboardList}
                                    label="Total Requests"
                                    value={requests.length}
                                    hint={`${stats.byStatus.OPEN} open · ${stats.byStatus.IN_PROGRESS} in progress`}
                                    tone="indigo"
                                />
                                <StatCard
                                    icon={CheckCircle2}
                                    label="Resolved"
                                    value={stats.byStatus.RESOLVED}
                                    hint={`${stats.byStatus.REJECTED} rejected`}
                                    tone="emerald"
                                />
                                <StatCard
                                    icon={Cpu}
                                    label="Active Devices"
                                    value={stats.devicesByStatus.ACTIVE}
                                    hint={`${devices.length} total · ${stats.devicesByStatus.FAULTY} faulty`}
                                    tone="sky"
                                />
                                <StatCard
                                    icon={Wrench}
                                    label="Pending Tasks"
                                    value={stats.pendingTasks.length}
                                    hint={`${stats.overdueTasks.length} overdue`}
                                    tone="amber"
                                />
                                <StatCard
                                    icon={Users}
                                    label="Citizens"
                                    value={citizens.length}
                                    hint={`${employees.length} employees`}
                                    tone="violet"
                                />
                                <StatCard
                                    icon={MapPin}
                                    label="Districts"
                                    value={districts.length}
                                    hint={`${formatNumber(totalPopulation)} residents`}
                                    tone="rose"
                                />
                            </>
                        ) : null}

                        {role === 'technical_staff' ? (
                            <>
                                <StatCard
                                    icon={Cpu}
                                    label="Active Devices"
                                    value={stats.devicesByStatus.ACTIVE}
                                    hint={`${devices.length} devices total`}
                                    tone="emerald"
                                />
                                <StatCard
                                    icon={AlertTriangle}
                                    label="Faulty Devices"
                                    value={stats.devicesByStatus.FAULTY}
                                    hint={`${stats.devicesByStatus.INACTIVE} inactive`}
                                    tone="rose"
                                />
                                <StatCard
                                    icon={Wrench}
                                    label="Pending Tasks"
                                    value={stats.pendingTasks.length}
                                    hint={`${stats.overdueTasks.length} overdue`}
                                    tone="amber"
                                />
                                <StatCard
                                    icon={CheckCircle2}
                                    label="Completed Tasks"
                                    value={stats.completedTasks.length}
                                    hint={`of ${tasks.length} tasks`}
                                    tone="sky"
                                />
                                <StatCard
                                    icon={DollarSign}
                                    label="Maintenance Spend"
                                    value={formatCurrency(stats.completedCost)}
                                    hint="Completed tasks only"
                                    tone="violet"
                                />
                                <StatCard
                                    icon={MapPin}
                                    label="Districts"
                                    value={districts.length}
                                    hint={`${formatNumber(totalPopulation)} residents`}
                                    tone="indigo"
                                />
                            </>
                        ) : null}

                        {role === 'citizen' ? (
                            <>
                                <StatCard
                                    icon={ClipboardList}
                                    label="My Requests"
                                    value={requests.length}
                                    hint="Submitted by you"
                                    tone="indigo"
                                />
                                <StatCard
                                    icon={Clock}
                                    label="Open"
                                    value={stats.byStatus.OPEN}
                                    hint={`${stats.byStatus.IN_PROGRESS} in progress`}
                                    tone="amber"
                                />
                                <StatCard
                                    icon={CheckCircle2}
                                    label="Resolved"
                                    value={stats.byStatus.RESOLVED}
                                    hint={`${stats.byStatus.REJECTED} rejected`}
                                    tone="emerald"
                                />
                                <StatCard
                                    icon={MapPin}
                                    label="Districts"
                                    value={districts.length}
                                    hint={`${formatNumber(totalPopulation)} residents`}
                                    tone="sky"
                                />
                            </>
                        ) : null}
                    </div>

                    {role === 'technical_staff' ? (
                        <div className="charts-grid">
                            <ChartCard span={4} title="Devices by Type" subtitle="Installed IoT sensors" isEmpty={!devices.length}>
                                <BarChartCard data={deviceTypeChartData} />
                            </ChartCard>
                            <ChartCard span={4} title="Device Status" subtitle="Operational health" isEmpty={!devices.length}>
                                <StatusDonut data={deviceStatusChartData} />
                            </ChartCard>
                            <ChartCard span={4} title="Maintenance Spend by District" subtitle="Completed tasks cost">
                                {districtSpendChartData.length ? (
                                    <BarChartCard data={districtSpendChartData} />
                                ) : (
                                    <EmptyState title="No spend recorded" message="Complete a maintenance task to see costs." />
                                )}
                            </ChartCard>
                        </div>
                    ) : null}

                    {isOps ? (
                        <div className="charts-grid">
                            <ChartCard span={4} title="Requests by Status" subtitle="All service requests" isEmpty={!requests.length}>
                                <StatusDonut data={statusChartData} />
                            </ChartCard>
                            <ChartCard span={8} title="Requests by Priority" subtitle="Urgency distribution" isEmpty={!requests.length}>
                                <BarChartCard data={priorityChartData} />
                            </ChartCard>
                            <ChartCard span={6} title="Devices by Type" subtitle="Installed IoT sensors" isEmpty={!devices.length}>
                                <BarChartCard data={deviceTypeChartData} />
                            </ChartCard>
                            <ChartCard span={6} title="Requests by District" subtitle="Where requests come from">
                                {districtRequestChartData.length ? (
                                    <BarChartCard data={districtRequestChartData} />
                                ) : (
                                    <EmptyState title="No requests yet" message="Charts appear once requests exist." />
                                )}
                            </ChartCard>
                        </div>
                    ) : null}

                    {role === 'citizen' ? (
                        <div className="charts-grid">
                            <ChartCard span={6} title="My Requests by Status" subtitle="Track your submissions" isEmpty={!requests.length}>
                                <StatusDonut data={statusChartData} />
                            </ChartCard>
                            <ChartCard span={6} title="My Requests by Priority" subtitle="Urgency breakdown" isEmpty={!requests.length}>
                                <BarChartCard data={priorityChartData} />
                            </ChartCard>
                        </div>
                    ) : null}

                    <div className="grid-two">
                        {role !== 'technical_staff' ? (
                            <div className="card">
                                <div className="card-head">
                                    <div>
                                        <h3>{role === 'citizen' ? 'My Recent Requests' : 'Recent Service Requests'}</h3>
                                        <p className="card-subtitle">Latest activity</p>
                                    </div>
                                    <Link to="/requests" className="btn btn-small btn-ghost">
                                        View all <ArrowRight size={14} />
                                    </Link>
                                </div>
                                <RecentRequests requests={requests} showCitizen={role !== 'citizen'} />
                            </div>
                        ) : null}

                        {role !== 'citizen' ? (
                            <div className="card">
                                <div className="card-head">
                                    <div>
                                        <h3>Upcoming Maintenance</h3>
                                        <p className="card-subtitle">Pending tasks by date</p>
                                    </div>
                                    <Link to="/maintenance" className="btn btn-small btn-ghost">
                                        View all <ArrowRight size={14} />
                                    </Link>
                                </div>
                                <UpcomingTasks tasks={tasks} districtsById={districtsById} />
                            </div>
                        ) : (
                            <div className="card">
                                <div className="card-head">
                                    <div>
                                        <h3>City Districts</h3>
                                        <p className="card-subtitle">Population and density</p>
                                    </div>
                                    <Link to="/districts" className="btn btn-small btn-ghost">
                                        View all <ArrowRight size={14} />
                                    </Link>
                                </div>
                                <ul className="task-list">
                                    {districts.map((district) => (
                                        <li key={district.district_id} className="task-list-item">
                                            <div className="task-icon">
                                                <MapPin size={16} />
                                            </div>
                                            <div className="task-info">
                                                <strong>{district.name}</strong>
                                                <span>{formatNumber(district.population)} residents · {district.area_km2} km²</span>
                                            </div>
                                            <div className="task-side">
                                                <strong>{formatNumber(district.population_density, 1)}</strong>
                                                <span className="muted">per km²</span>
                                            </div>
                                        </li>
                                    ))}
                                    {!districts.length ? (
                                        <EmptyState title="No districts found" />
                                    ) : null}
                                </ul>
                            </div>
                        )}
                    </div>
                </>
            ) : null}
        </div>
    );
}
