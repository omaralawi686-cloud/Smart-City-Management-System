import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
    return (
        <div className="empty-state">
            <div className="empty-icon">
                <Icon size={24} />
            </div>
            <h3>{title}</h3>
            {message ? <p>{message}</p> : null}
            {action ? <div className="empty-action">{action}</div> : null}
        </div>
    );
}
