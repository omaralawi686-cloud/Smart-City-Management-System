import { useMemo } from 'react';
import { MapPin, Users, Ruler, Cpu, ClipboardList, Wrench } from 'lucide-react';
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
import { useAuth } from '../context/AuthContext.jsx';
import {
    getDistricts,
    getIotDevices,
    getServiceRequests,
    getServiceRequestsByCitizen,
    getMaintenanceTasks
} from '../services/index.js';
import { formatCurrency, formatNumber } from '../lib/format.js';
import { CHART_COLORS, CHART_GRID, CHART_TICK, CHART_TOOLTIP } from '../lib/chartTheme.js';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

const BAR_COLORS = CHART_COLORS;
const emptyResult = async () => ({ data: [], error: null });

export default function DistrictsPage() {
    const { user } = useAuth();
    const role = user.role;
    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            districts: getDistricts,
            devices: role === 'citizen' ? emptyResult : getIotDevices,
            requests: role === 'citizen'
                ? (user.citizenId ? () => getServiceRequestsByCitizen(user.citizenId) : emptyResult)
                : role === 'technical_staff'
                    ? emptyResult
                    : getServiceRequests,
            tasks: role === 'citizen' ? emptyResult : getMaintenanceTasks
        });
    }, [role, user.citizenId]);

    const districts = data?.districts ?? [];
    const devices = data?.devices ?? [];
    const requests = data?.requests ?? [];
    const tasks = data?.tasks ?? [];

    const enriched = useMemo(() => {
        return districts.map((district) => {
            const id = Number(district.district_id);
            const districtDevices = devices.filter((device) => Number(device.district_id) === id);
            const districtRequests = requests.filter((request) => Number(request.district_id) === id);
            const openRequests = districtRequests.filter(
                (request) => request.status === 'OPEN' || request.status === 'IN_PROGRESS'
            );
            const deviceIds = new Set(districtDevices.map((device) => Number(device.device_id)));
            const spend = tasks
                .filter((task) => task.is_completed && deviceIds.has(Number(task.device_id)))
                .reduce((sum, task) => sum + Number(task.cost || 0), 0);

            return {
                ...district,
                deviceCount: districtDevices.length,
                activeDevices: districtDevices.filter((device) => device.status === 'ACTIVE').length,
                requestCount: districtRequests.length,
                openRequests: openRequests.length,
                completedSpend: spend
            };
        });
    }, [districts, devices, requests, tasks]);

    const totals = useMemo(() => {
        const population = districts.reduce((sum, district) => sum + Number(district.population || 0), 0);
        const area = districts.reduce((sum, district) => sum + Number(district.area_km2 || 0), 0);
        const maxDensity = Math.max(1, ...enriched.map((district) => Number(district.population_density || 0)));
        const maxPopulation = Math.max(1, ...districts.map((district) => Number(district.population || 0)));
        return {
            population,
            area,
            density: area > 0 ? population / area : 0,
            maxDensity,
            maxPopulation
        };
    }, [districts, enriched]);

    const chartData = districts.map((district, index) => ({
        name: district.name,
        value: Number(district.population || 0),
        color: BAR_COLORS[index % BAR_COLORS.length]
    }));

    if (loading) return <LoadingState />;

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Districts</h2>
                    <p className="section-subtitle">Population, density and smart city coverage by district.</p>
                </div>
            </div>

            {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="stats-grid">
                <StatCard
                    icon={MapPin}
                    label="Districts"
                    value={districts.length}
                    hint="Administrative areas"
                    tone="indigo"
                />
                <StatCard
                    icon={Users}
                    label="Total Population"
                    value={formatNumber(totals.population)}
                    hint="All districts combined"
                    tone="sky"
                />
                <StatCard
                    icon={Ruler}
                    label="Total Area"
                    value={`${formatNumber(totals.area, 2)} km²`}
                    hint={`${formatNumber(totals.density, 1)} people per km² overall`}
                    tone="emerald"
                />
                {role !== 'citizen' ? (
                    <StatCard
                        icon={Cpu}
                        label="IoT Devices"
                        value={devices.length}
                        hint={`${clampSum(enriched, 'activeDevices')} active in the field`}
                        tone="amber"
                    />
                ) : null}
            </div>

            {districts.length === 0 ? (
                <div className="card">
                    <EmptyState icon={MapPin} title="No districts found" message="District records will appear here." />
                </div>
            ) : (
                <>
                    <div className="card chart-card">
                        <div className="card-head">
                            <div>
                                <h3>Population by District</h3>
                                <p className="card-subtitle">Resident count per district</p>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart
                                data={chartData}
                                margin={{ top: 10, right: 8, left: -6, bottom: 0 }}
                                barCategoryGap="28%"
                            >
                                <defs>
                                    {chartData.map((entry, index) => (
                                        <pattern
                                            key={entry.name}
                                            id={`district-bar-${index}`}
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
                                    tick={CHART_TICK}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip
                                    {...CHART_TOOLTIP}
                                    cursor={{ fill: 'rgba(17, 24, 39, 0.035)' }}
                                    formatter={(value) => formatNumber(value)}
                                />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={46}>
                                    {chartData.map((entry, index) => (
                                        <Cell key={entry.name} fill={`url(#district-bar-${index})`} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="district-grid">
                        {enriched.map((district, index) => {
                            const densityPct = Math.min(
                                100,
                                (Number(district.population_density || 0) / totals.maxDensity) * 100
                            );
                            const color = BAR_COLORS[index % BAR_COLORS.length];
                            return (
                                <div className="card district-card" key={district.district_id}>
                                    <div className="district-card-head">
                                        <span className="district-mark" style={{ background: `${color}18`, color }}>
                                            <MapPin size={20} />
                                        </span>
                                        <div>
                                            <h3>{district.name}</h3>
                                            <span className="muted">District #{district.district_id}</span>
                                        </div>
                                    </div>

                                    <div className="district-numbers">
                                        <div>
                                            <span>Population</span>
                                            <strong>{formatNumber(district.population)}</strong>
                                        </div>
                                        <div>
                                            <span>Area</span>
                                            <strong>{formatNumber(district.area_km2, 2)} km²</strong>
                                        </div>
                                        <div>
                                            <span>Density</span>
                                            <strong>{formatNumber(district.population_density, 1)} /km²</strong>
                                        </div>
                                    </div>

                                    <div className="density-bar">
                                        <div className="density-bar-label">
                                            <span>Relative density</span>
                                            <strong>{Math.round(densityPct)}%</strong>
                                        </div>
                                        <div className="progress-track">
                                            <div
                                                className="progress-fill"
                                                style={{
                                                    width: `${densityPct}%`,
                                                    background: `repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0 2px, transparent 2px 6px), ${color}`
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div className="district-chips">
                                        {role !== 'citizen' ? (
                                            <span className="chip"><Cpu size={13} /> {district.deviceCount} devices</span>
                                        ) : null}
                                        {role !== 'technical_staff' ? (
                                            <span className="chip"><ClipboardList size={13} /> {district.requestCount} requests</span>
                                        ) : null}
                                        {role !== 'citizen' ? (
                                            <span className="chip"><Wrench size={13} /> {formatCurrency(district.completedSpend)}</span>
                                        ) : null}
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

function clampSum(items, key) {
    return items.reduce((sum, item) => sum + Number(item[key] || 0), 0);
}
