import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Loading data…' }) {
    return (
        <div className="loading-state" role="status">
            <Loader2 size={22} className="spin" />
            <span>{message}</span>
        </div>
    );
}

export function ErrorBanner({ message, onRetry }) {
    if (!message) return null;
    return (
        <div className="alert alert-error" role="alert">
            <AlertTriangle size={18} />
            <div className="alert-content">
                <strong>Something went wrong</strong>
                <span>{message}</span>
            </div>
            {onRetry ? (
                <button type="button" className="btn btn-small btn-ghost" onClick={onRetry}>
                    <RefreshCw size={14} /> Retry
                </button>
            ) : null}
        </div>
    );
}

export function InfoBanner({ title, children, tone = 'info' }) {
    return (
        <div className={`alert alert-${tone}`}>
            <div className="alert-content">
                {title ? <strong>{title}</strong> : null}
                <div className="alert-text">{children}</div>
            </div>
        </div>
    );
}
