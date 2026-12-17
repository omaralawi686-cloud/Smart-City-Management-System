import { useMemo, useState } from 'react';
import { Users, Search, X, Phone, MapPin } from 'lucide-react';
import { useAsyncData, loadAll } from '../hooks/useAsyncData.js';
import { getCitizens, getDistricts } from '../services/index.js';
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

export default function CitizensPage() {
    const [search, setSearch] = useState('');
    const [districtFilter, setDistrictFilter] = useState('ALL');

    const { data, error, loading, reload } = useAsyncData(async () => {
        return loadAll({
            citizens: getCitizens,
            districts: getDistricts
        });
    }, []);

    const citizens = data?.citizens ?? [];
    const districts = data?.districts ?? [];

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return citizens.filter((citizen) => {
            if (districtFilter !== 'ALL' && String(citizen.district_id) !== String(districtFilter)) {
                return false;
            }
            if (query) {
                const haystack = [
                    citizen.citizen_id,
                    citizen.full_name,
                    citizen.phone,
                    citizen.address,
                    citizen.district?.name
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [citizens, search, districtFilter]);

    const filtersActive = search.trim() !== '' || districtFilter !== 'ALL';

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Citizens</h2>
                    <p className="section-subtitle">Directory of registered citizens and their home districts.</p>
                </div>
            </div>

            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search name, phone or address…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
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
                        <button
                            type="button"
                            className="btn btn-small btn-ghost"
                            onClick={() => {
                                setSearch('');
                                setDistrictFilter('ALL');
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
                        icon={Users}
                        title={citizens.length === 0 ? 'No citizens visible' : 'No matching citizens'}
                        message={
                            citizens.length === 0
                                ? 'If the database already has citizens, Row Level Security may be blocking access — run rls_policies.sql in Supabase.'
                                : 'Try adjusting or clearing the filters.'
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filtered.length} of {citizens.length} citizens
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Citizen</th>
                                        <th>Phone</th>
                                        <th>Address</th>
                                        <th>District</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((citizen) => (
                                        <tr key={citizen.citizen_id}>
                                            <td className="muted">#{citizen.citizen_id}</td>
                                            <td>
                                                <div className="person-cell">
                                                    <span className="avatar avatar-sm">{initials(citizen.full_name)}</span>
                                                    <span className="cell-title">{citizen.full_name}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="inline-icon"><Phone size={13} /> {citizen.phone || '—'}</span>
                                            </td>
                                            <td>{citizen.address || '—'}</td>
                                            <td>
                                                <span className="inline-icon"><MapPin size={13} /> {citizen.district?.name || '—'}</span>
                                            </td>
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
