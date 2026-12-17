/**
 * Renders a select when options are available, otherwise falls back to a
 * numeric ID input. This keeps forms usable even when a table is hidden by
 * missing Row Level Security policies.
 */
export default function EntityPicker({
    options = [],
    value,
    onChange,
    placeholder = 'Select…',
    fallbackLabel = 'ID',
    disabled = false,
    allowEmpty = false,
    emptyLabel = 'Unassigned'
}) {
    const list = Array.isArray(options) ? options : [];
    const current = value === null || value === undefined ? '' : String(value);

    if (list.length > 0) {
        return (
            <select
                className="input"
                value={current}
                onChange={(event) => onChange(event.target.value)}
                disabled={disabled}
            >
                {allowEmpty ? (
                    <option value="">{emptyLabel}</option>
                ) : current === '' ? (
                    <option value="" disabled>{placeholder}</option>
                ) : null}
                {list.map((option) => (
                    <option key={option.value} value={String(option.value)}>
                        {option.label}
                    </option>
                ))}
            </select>
        );
    }

    return (
        <input
            className="input"
            type="number"
            min="1"
            placeholder={`${fallbackLabel} (no list available)`}
            value={current}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled}
        />
    );
}
