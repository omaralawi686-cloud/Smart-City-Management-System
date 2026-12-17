export const CHART_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
    'var(--chart-6)'
];

export const CHART_GRID = 'var(--chart-grid)';

export const CHART_TICK = { fontSize: 11.5, fill: 'var(--chart-tick)' };

export const CHART_TOOLTIP = {
    contentStyle: {
        background: 'var(--chart-tooltip-bg)',
        border: '1px solid var(--chart-tooltip-border)',
        borderRadius: 14,
        boxShadow: 'var(--chart-tooltip-shadow)',
        padding: '10px 12px',
        fontSize: 12,
        color: 'var(--chart-tooltip-text)'
    },
    labelStyle: { color: 'var(--chart-tooltip-muted)', fontSize: 11, marginBottom: 4 },
    itemStyle: { color: 'var(--chart-tooltip-text)', fontSize: 12, fontWeight: 600, padding: 0 }
};
