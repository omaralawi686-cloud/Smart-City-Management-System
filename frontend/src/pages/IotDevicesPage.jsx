import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Cpu,
    Plus,
    Search,
    X,
    MapPin,
    CalendarDays,
    Activity,
    Car,
    Wind,
    Lightbulb,
    Trash2,
    Droplets,
    RefreshCw
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import {
    getIotDevices,
    getDistricts,
    createIotDevice,
    updateIotDeviceStatus,
    getSensorReadings,
    createSensorReading
} from '../services/index.js';
import {
    DEVICE_TYPES,
    DEVICE_TYPE_META,
    DEVICE_STATUSES,
    DEVICE_STATUS_META
} from '../lib/constants.js';
import { formatDate, formatDateTime, formatNumber, formatShortDateTime, todayISO } from '../lib/format.js';
import { CHART_GRID, CHART_TICK, CHART_TOOLTIP } from '../lib/chartTheme.js';
import { DeviceStatusBadge } from '../components/Badges.jsx';
import Modal from '../components/Modal.jsx';
import EntityPicker from '../components/EntityPicker.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner } from '../components/States.jsx';

const DEVICE_ICONS = {
    TRAFFIC: Car,
    AIR_QUALITY: Wind,
    STREET_LIGHT: Lightbulb,
    WASTE_BIN: Trash2,
    WATER: Droplets
};

function DeviceIcon({ type, size = 20 }) {
    const Icon = DEVICE_ICONS[type] || Cpu;
    return <Icon size={size} />;
}

function AddDeviceModal({ districts, onClose, onCreated }) {
    const [form, setForm] = useState({
        device_type: 'TRAFFIC',
        location_desc: '',
        district_id: '',
        install_date: todayISO(),
        status: 'ACTIVE'
    });
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const update = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

    const districtOptions = districts.map((district) => ({
        value: district.district_id,
        label: district.name
    }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError('');
        if (!form.district_id) return setFormError('Please choose a district.');
        if (!form.location_desc.trim()) return setFormError('Location description is required.');

        setSubmitting(true);
        const result = await createIotDevice({
            device_type: form.device_type,
            location_desc: form.location_desc,
            district_id: Number(form.district_id),
            install_date: form.install_date,
            status: form.status
        });
        setSubmitting(false);
        if (result.error) {
            setFormError(result.error);
            return;
        }
        onCreated(result.data);
    };

    return (
        <Modal title="Add IoT Device" subtitle="Register a new smart city sensor" onClose={onClose}>
            <form className="form-stack" onSubmit={handleSubmit}>
                {formError ? (
                    <div className="alert alert-error">
                        <div className="alert-content"><span>{formError}</span></div>
                    </div>
                ) : null}

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="dev-type">Device Type *</label>
                        <select
                            id="dev-type"
                            className="input"
                            value={form.device_type}
                            onChange={(event) => update('device_type')(event.target.value)}
                        >
                            {DEVICE_TYPES.map((type) => (
                                <option key={type} value={type}>{DEVICE_TYPE_META[type].label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label htmlFor="dev-status">Status</label>
                        <select
                            id="dev-status"
                            className="input"
                            value={form.status}
                            onChange={(event) => update('status')(event.target.value)}
                        >
                            {DEVICE_STATUSES.map((status) => (
                                <option key={status} value={status}>{DEVICE_STATUS_META[status].label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="dev-location">Location Description *</label>
                    <input
                        id="dev-location"
                        className="input"
                        placeholder="e.g. Main St junction"
                        value={form.location_desc}
                        onChange={(event) => update('location_desc')(event.target.value)}
                    />
                </div>

                <div className="form-grid-2">
                    <div className="form-group">
                        <label htmlFor="dev-district">District *</label>
                        <EntityPicker
                            options={districtOptions}
                            value={form.district_id}
                            onChange={update('district_id')}
                            placeholder="Select district"
                            fallbackLabel="District ID"
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="dev-install">Install Date</label>
                        <input
                            id="dev-install"
                            className="input"
                            type="date"
                            value={form.install_date}
                            onChange={(event) => update('install_date')(event.target.value)}
                        />
                    </div>
                </div>

                <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Adding…' : 'Add device'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function DeviceDetailModal({ device, canManage, canReadReadings, onClose, onChanged }) {
    const meta = DEVICE_TYPE_META[device.device_type] || { label: device.device_type, unit: 'unit', color: '#6366f1' };

    const [readings, setReadings] = useState([]);
    const [readingsLoading, setReadingsLoading] = useState(true);
    const [readingsError, setReadingsError] = useState('');

    const [statusValue, setStatusValue] = useState(device.status);
    const [statusSaving, setStatusSaving] = useState(false);
    const [statusError, setStatusError] = useState('');
    const [statusSuccess, setStatusSuccess] = useState('');

    const [readingValue, setReadingValue] = useState('');
    const [readingUnit, setReadingUnit] = useState(meta.unit);
    const [readingError, setReadingError] = useState('');
    const [readingSaving, setReadingSaving] = useState(false);

    const loadReadings = useCallback(async () => {
        if (!canReadReadings) {
            setReadingsLoading(false);
            return;
        }
        setReadingsLoading(true);
        setReadingsError('');
        const result = await getSensorReadings(device.device_id, 30);
        if (result.error) {
            setReadingsError(result.error);
            setReadings([]);
        } else {
            setReadings(result.data ?? []);
        }
        setReadingsLoading(false);
    }, [device.device_id, canReadReadings]);

    useEffect(() => {
        loadReadings();
    }, [loadReadings]);

    const sortedAsc = useMemo(
        () => [...readings].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at)),
        [readings]
    );

    const chartData = useMemo(
        () => sortedAsc.map((reading) => ({
            time: formatShortDateTime(reading.recorded_at),
            value: Number(reading.reading_value)
        })),
        [sortedAsc]
    );

    const readingStats = useMemo(() => {
        const values = readings.map((reading) => Number(reading.reading_value)).filter(Number.isFinite);
        if (!values.length) return null;
        const sum = values.reduce((total, value) => total + value, 0);
        return {
            latest: values[0],
            average: sum / values.length,
            min: Math.min(...values),
            max: Math.max(...values)
        };
    }, [readings]);

    const handleStatusSave = async () => {
        setStatusError('');
        setStatusSuccess('');
        if (statusValue === device.status) {
            setStatusSuccess('Status is already up to date.');
            return;
        }
        setStatusSaving(true);
        const result = await updateIotDeviceStatus(device.device_id, statusValue);
        setStatusSaving(false);
        if (result.error) {
            setStatusError(result.error);
            return;
        }
        setStatusSuccess(`Device status changed to ${DEVICE_STATUS_META[statusValue].label}.`);
        onChanged();
    };

    const handleAddReading = async (event) => {
        event.preventDefault();
        setReadingError('');
        const numeric = Number(readingValue);
        if (readingValue === '' || !Number.isFinite(numeric)) {
            setReadingError('Enter a valid numeric reading.');
            return;
        }
        if (!readingUnit.trim()) {
            setReadingError('Unit is required.');
            return;
        }
        setReadingSaving(true);
        const result = await createSensorReading({
            device_id: device.device_id,
            reading_value: numeric,
            unit: readingUnit
        });
        setReadingSaving(false);
        if (result.error) {
            setReadingError(result.error);
            return;
        }
        setReadingValue('');
        await loadReadings();
        onChanged();
    };

    return (
        <Modal
            title={meta.label}
            subtitle={`Device #${device.device_id} · ${device.location_desc || 'No location'}`}
            onClose={onClose}
            size="lg"
        >
            <div className="detail-stack">
                <div className="device-detail-head">
                    <span
                        className="device-type-icon"
                        style={{ background: `${meta.color}18`, color: meta.color }}
                    >
                        <DeviceIcon type={device.device_type} size={22} />
                    </span>
                    <div className="device-detail-info">
                        <strong>{device.location_desc || 'No location description'}</strong>
                        <span className="muted">
                            <MapPin size={13} /> {device.district?.name || `District ${device.district_id}`}
                            {' · '}
                            <CalendarDays size={13} /> Installed {formatDate(device.install_date)}
                        </span>
                    </div>
                    <DeviceStatusBadge status={statusValue} />
                </div>

                {canManage ? (
                    <div className="manage-panel">
                        <div className="manage-head">
                            <h3>Device status</h3>
                        </div>
                        {statusError ? (
                            <div className="alert alert-error">
                                <div className="alert-content"><span>{statusError}</span></div>
                            </div>
                        ) : null}
                        {statusSuccess ? (
                            <div className="alert alert-success">
                                <div className="alert-content"><span>{statusSuccess}</span></div>
                            </div>
                        ) : null}
                        <div className="inline-form">
                            <select
                                className="input"
                                value={statusValue}
                                onChange={(event) => setStatusValue(event.target.value)}
                                aria-label="Device status"
                            >
                                {DEVICE_STATUSES.map((status) => (
                                    <option key={status} value={status}>{DEVICE_STATUS_META[status].label}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleStatusSave}
                                disabled={statusSaving}
                            >
                                {statusSaving ? 'Updating…' : 'Update status'}
                            </button>
                        </div>
                    </div>
                ) : null}

                {canReadReadings ? (
                <div>
                    <div className="section-head-inline">
                        <div>
                            <h3 className="sub-section-title">Sensor Readings</h3>
                            <p className="section-subtitle">Latest 30 readings recorded by this device</p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-small btn-ghost"
                            onClick={loadReadings}
                            disabled={readingsLoading}
                        >
                            <RefreshCw size={14} /> Refresh
                        </button>
                    </div>

                    {readingsLoading ? (
                        <LoadingState message="Loading readings…" />
                    ) : readingsError ? (
                        <ErrorBanner message={readingsError} onRetry={loadReadings} />
                    ) : readings.length === 0 ? (
                        <EmptyState
                            icon={Activity}
                            title="No readings recorded"
                            message="New sensor readings for this device will appear here."
                        />
                    ) : (
                        <>
                            <div className="mini-stats">
                                <div>
                                    <span>Latest</span>
                                    <strong>{formatNumber(readingStats.latest, 2)} {readings[0]?.unit}</strong>
                                </div>
                                <div>
                                    <span>Average</span>
                                    <strong>{formatNumber(readingStats.average, 2)} {readings[0]?.unit}</strong>
                                </div>
                                <div>
                                    <span>Minimum</span>
                                    <strong>{formatNumber(readingStats.min, 2)}</strong>
                                </div>
                                <div>
                                    <span>Maximum</span>
                                    <strong>{formatNumber(readingStats.max, 2)}</strong>
                                </div>
                            </div>

                            <div className="reading-chart">
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="readingFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor={meta.color} stopOpacity={0.35} />
                                                <stop offset="100%" stopColor={meta.color} stopOpacity={0.02} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="4 6" vertical={false} stroke={CHART_GRID} />
                                        <XAxis
                                            dataKey="time"
                                            tick={CHART_TICK}
                                            axisLine={false}
                                            tickLine={false}
                                            minTickGap={24}
                                        />
                                        <YAxis
                                            tick={CHART_TICK}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip {...CHART_TOOLTIP} cursor={{ stroke: 'var(--chart-cursor-line)', strokeWidth: 1 }} />
                                        <Area
                                            type="monotone"
                                            dataKey="value"
                                            stroke={meta.color}
                                            strokeWidth={2.4}
                                            fill="url(#readingFill)"
                                            dot={{ r: 0, strokeWidth: 0 }}
                                            activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="table-wrap">
                                <table className="data-table compact-table">
                                    <thead>
                                        <tr>
                                            <th>Recorded At</th>
                                            <th>Reading</th>
                                            <th>Unit</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {readings.slice(0, 8).map((reading) => (
                                            <tr key={`${reading.device_id}-${reading.recorded_at}`}>
                                                <td>{formatDateTime(reading.recorded_at)}</td>
                                                <td><strong>{formatNumber(reading.reading_value, 2)}</strong></td>
                                                <td className="muted">{reading.unit}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
                ) : (
                    <p className="field-hint">Sensor readings are visible to administrators and technical staff.</p>
                )}

                {canManage ? (
                    <div className="manage-panel">
                        <div className="manage-head">
                            <h3>Record a reading</h3>
                        </div>
                        {statusValue !== 'ACTIVE' ? (
                            <div className="alert alert-warning">
                                <div className="alert-content">
                                    <span>
                                        New readings are blocked while this device is {DEVICE_STATUS_META[statusValue].label}.
                                        Set its status to Active first (database trigger rule).
                                    </span>
                                </div>
                            </div>
                        ) : null}
                        {readingError ? (
                            <div className="alert alert-error">
                                <div className="alert-content"><span>{readingError}</span></div>
                            </div>
                        ) : null}
                        <form className="inline-form" onSubmit={handleAddReading}>
                            <input
                                className="input"
                                type="number"
                                step="any"
                                placeholder="Reading value"
                                value={readingValue}
                                onChange={(event) => setReadingValue(event.target.value)}
                                disabled={statusValue !== 'ACTIVE' || readingSaving}
                            />
                            <input
                                className="input"
                                type="text"
                                placeholder="Unit"
                                value={readingUnit}
                                onChange={(event) => setReadingUnit(event.target.value)}
                                disabled={statusValue !== 'ACTIVE' || readingSaving}
                            />
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={statusValue !== 'ACTIVE' || readingSaving}
                            >
                                {readingSaving ? 'Saving…' : 'Add reading'}
                            </button>
                        </form>
                    </div>
                ) : null}
            </div>
        </Modal>
    );
}

export default function IotDevicesPage() {
    const { user } = useAuth();
    const canManage = user.role === 'admin' || user.role === 'technical_staff';

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [districtFilter, setDistrictFilter] = useState('ALL');
    const [selectedDevice, setSelectedDevice] = useState(null);
    const [addOpen, setAddOpen] = useState(false);
    const [flash, setFlash] = useState('');

    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            devices: getIotDevices,
            districts: getDistricts
        });
    }, []);

    const devices = data?.devices ?? [];
    const districts = data?.districts ?? [];

    const filteredDevices = useMemo(() => {
        const query = search.trim().toLowerCase();
        return devices.filter((device) => {
            if (typeFilter !== 'ALL' && device.device_type !== typeFilter) return false;
            if (statusFilter !== 'ALL' && device.status !== statusFilter) return false;
            if (districtFilter !== 'ALL' && String(device.district_id) !== String(districtFilter)) return false;
            if (query) {
                const haystack = [
                    device.device_id,
                    device.location_desc,
                    device.district?.name,
                    DEVICE_TYPE_META[device.device_type]?.label
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [devices, search, typeFilter, statusFilter, districtFilter]);

    const filtersActive = search.trim() !== ''
        || typeFilter !== 'ALL'
        || statusFilter !== 'ALL'
        || districtFilter !== 'ALL';

    const clearFilters = () => {
        setSearch('');
        setTypeFilter('ALL');
        setStatusFilter('ALL');
        setDistrictFilter('ALL');
    };

    const handleAdded = () => {
        setAddOpen(false);
        setFlash('Device added successfully.');
        reload();
    };

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">IoT Devices</h2>
                    <p className="section-subtitle">
                        {canManage
                            ? 'Monitor sensors, update statuses and record readings.'
                            : 'Browse smart city sensors and device details.'}
                    </p>
                </div>
                {canManage ? (
                    <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                        <Plus size={16} /> Add Device
                    </button>
                ) : null}
            </div>

            {flash ? (
                <div className="alert alert-success">
                    <div className="alert-content"><span>{flash}</span></div>
                    <button type="button" className="icon-btn" onClick={() => setFlash('')} aria-label="Dismiss">
                        <X size={14} />
                    </button>
                </div>
            ) : null}

            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search location or district…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <select
                        className="input filter-select"
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value)}
                        aria-label="Filter by type"
                    >
                        <option value="ALL">All types</option>
                        {DEVICE_TYPES.map((type) => (
                            <option key={type} value={type}>{DEVICE_TYPE_META[type].label}</option>
                        ))}
                    </select>
                    <select
                        className="input filter-select"
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        aria-label="Filter by status"
                    >
                        <option value="ALL">All statuses</option>
                        {DEVICE_STATUSES.map((status) => (
                            <option key={status} value={status}>{DEVICE_STATUS_META[status].label}</option>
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
                    {filtersActive ? (
                        <button type="button" className="btn btn-small btn-ghost" onClick={clearFilters}>
                            <X size={14} /> Clear
                        </button>
                    ) : null}
                </div>

                {loading ? (
                    <LoadingState />
                ) : filteredDevices.length === 0 ? (
                    <EmptyState
                        icon={Cpu}
                        title={devices.length === 0 ? 'No IoT devices found' : 'No matching devices'}
                        message={
                            devices.length === 0
                                ? 'If the database already has devices, they may be hidden by your account role permissions.'
                                : 'Try adjusting or clearing the filters.'
                        }
                        action={
                            canManage ? (
                                <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
                                    <Plus size={16} /> Add Device
                                </button>
                            ) : null
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filteredDevices.length} of {devices.length} devices
                        </div>
                        <div className="device-grid">
                            {filteredDevices.map((device) => {
                                const meta = DEVICE_TYPE_META[device.device_type] || { label: device.device_type, color: '#6366f1' };
                                return (
                                    <button
                                        key={device.device_id}
                                        type="button"
                                        className="device-card"
                                        onClick={() => setSelectedDevice(device)}
                                    >
                                        <div className="device-card-top">
                                            <span
                                                className="device-type-icon"
                                                style={{ background: `${meta.color}18`, color: meta.color }}
                                            >
                                                <DeviceIcon type={device.device_type} size={20} />
                                            </span>
                                            <DeviceStatusBadge status={device.status} />
                                        </div>
                                        <h3>{meta.label}</h3>
                                        <p className="device-loc">
                                            <MapPin size={14} /> {device.location_desc || 'No location set'}
                                        </p>
                                        <div className="device-card-meta">
                                            <span>{device.district?.name || `District ${device.district_id}`}</span>
                                            <span>Installed {formatDate(device.install_date)}</span>
                                        </div>
                                        <span className="device-card-link">{canManage ? 'View readings →' : 'View details →'}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>

            {addOpen ? (
                <AddDeviceModal
                    districts={districts}
                    onClose={() => setAddOpen(false)}
                    onCreated={handleAdded}
                />
            ) : null}

            {selectedDevice ? (
                <DeviceDetailModal
                    key={selectedDevice.device_id}
                    device={selectedDevice}
                    canManage={canManage}
                    canReadReadings={canManage}
                    onClose={() => setSelectedDevice(null)}
                    onChanged={reload}
                />
            ) : null}
        </div>
    );
}
