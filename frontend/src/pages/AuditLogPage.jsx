import { useMemo, useState } from 'react';
import { ScrollText, Search, X } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { getAuditLogs } from '../services/index.js';
import { formatDateTime } from '../lib/format.js';
import { ActionBadge } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { LoadingState, ErrorBanner, InfoBanner } from '../components/States.jsx';

export default function AuditLogPage() {
    const [search, setSearch] = useState('');
    const [actionFilter, setActionFilter] = useState('ALL');

    const { data, error, loading, reload } = useAsyncData(async () => {
        return getAuditLogs(100);
    }, []);

    const logs = data ?? [];

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return logs.filter((log) => {
            if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
            if (query) {
                const haystack = [
                    log.log_id,
                    log.table_name,
                    log.action,
                    log.record_id,
                    log.changed_by
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });
    }, [logs, search, actionFilter]);

    const filtersActive = search.trim() !== '' || actionFilter !== 'ALL';

    return (
        <div className="page-stack">
            <div className="page-actions">
                <div>
                    <h2 className="section-title">Audit Log</h2>
                    <p className="section-subtitle">Automatic history of service request changes.</p>
                </div>
            </div>

            <InfoBanner title="How this is recorded">
                The <code>audit_service_request</code> database trigger writes an entry here whenever a
                service request is inserted, updated or deleted. Up to 100 most recent entries are shown.
            </InfoBanner>

            {error && !loading ? <ErrorBanner message={error} onRetry={reload} /> : null}

            <div className="card">
                <div className="filters-row">
                    <div className="search-box">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search table, record ID or user…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <select
                        className="input filter-select"
                        value={actionFilter}
                        onChange={(event) => setActionFilter(event.target.value)}
                        aria-label="Filter by action"
                    >
                        <option value="ALL">All actions</option>
                        <option value="INSERT">Insert</option>
                        <option value="UPDATE">Update</option>
                        <option value="DELETE">Delete</option>
                    </select>
                    {filtersActive ? (
                        <button
                            type="button"
                            className="btn btn-small btn-ghost"
                            onClick={() => {
                                setSearch('');
                                setActionFilter('ALL');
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
                        icon={ScrollText}
                        title={logs.length === 0 ? 'No audit entries yet' : 'No matching entries'}
                        message={
                            logs.length === 0
                                ? 'Entries appear after service requests are created or updated. If changes already happened, Row Level Security may be hiding audit_log — run rls_policies.sql in Supabase.'
                                : 'Try adjusting or clearing the filters.'
                        }
                    />
                ) : (
                    <>
                        <div className="table-meta">
                            Showing {filtered.length} of {logs.length} entries
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Log #</th>
                                        <th>Changed At</th>
                                        <th>Table</th>
                                        <th>Action</th>
                                        <th>Record ID</th>
                                        <th>Changed By</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((log) => (
                                        <tr key={log.log_id}>
                                            <td className="muted">#{log.log_id}</td>
                                            <td>{formatDateTime(log.changed_at)}</td>
                                            <td>
                                                <span className="badge badge-neutral">{log.table_name}</span>
                                            </td>
                                            <td><ActionBadge action={log.action} /></td>
                                            <td>{log.record_id ?? '—'}</td>
                                            <td>{log.changed_by || '—'}</td>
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
