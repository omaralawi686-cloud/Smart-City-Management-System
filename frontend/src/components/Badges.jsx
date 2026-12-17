import {
    STATUS_META,
    PRIORITY_META,
    DEVICE_STATUS_META,
    ROLE_LABELS
} from '../lib/constants.js';

export function StatusBadge({ status }) {
    const meta = STATUS_META[status] || { label: status || 'Unknown', className: '' };
    return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}

export function PriorityBadge({ priority }) {
    const meta = PRIORITY_META[priority] || { label: priority || 'Unknown', className: '' };
    return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}

export function DeviceStatusBadge({ status }) {
    const meta = DEVICE_STATUS_META[status] || { label: status || 'Unknown', className: '' };
    return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}

export function RoleBadge({ role }) {
    return <span className={`badge role-${role}`}>{ROLE_LABELS[role] || role}</span>;
}

export function ActionBadge({ action }) {
    const classes = {
        INSERT: 'action-insert',
        UPDATE: 'action-update',
        DELETE: 'action-delete'
    };
    return <span className={`badge ${classes[action] || ''}`}>{action}</span>;
}
