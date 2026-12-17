import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, subtitle, onClose, children, footer, size = 'md' }) {
    useEffect(() => {
        const handleKey = (event) => {
            if (event.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    return (
        <div
            className="modal-overlay"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose?.();
            }}
        >
            <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
                <div className="modal-header">
                    <div>
                        <h2>{title}</h2>
                        {subtitle ? <p className="modal-subtitle">{subtitle}</p> : null}
                    </div>
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
                        <X size={18} />
                    </button>
                </div>
                <div className="modal-body">{children}</div>
                {footer ? <div className="modal-footer">{footer}</div> : null}
            </div>
        </div>
    );
}
