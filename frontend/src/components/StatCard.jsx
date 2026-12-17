export default function StatCard({ icon: Icon, label, value, hint, tone = 'indigo' }) {
    return (
        <div className={`stat-card tone-${tone}`}>
            <div className="stat-top">
                <span className="stat-label">{label}</span>
                <span className="stat-icon">
                    {Icon ? <Icon size={17} /> : null}
                </span>
            </div>
            <strong className="stat-value">{value}</strong>
            {hint ? <span className="stat-hint">{hint}</span> : null}
        </div>
    );
}
