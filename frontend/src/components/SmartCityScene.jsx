const VIEW_W = 1440;
const VIEW_H = 600;
const BASE = 548;

const FAR_BUILDINGS = [
    { x: 0, w: 70, h: 104 },
    { x: 76, w: 54, h: 142 },
    { x: 136, w: 82, h: 88 },
    { x: 224, w: 60, h: 126 },
    { x: 290, w: 88, h: 96 },
    { x: 384, w: 52, h: 152 },
    { x: 442, w: 74, h: 110 },
    { x: 522, w: 64, h: 84 },
    { x: 592, w: 86, h: 118 },
    { x: 684, w: 58, h: 92 },
    { x: 748, w: 78, h: 132 },
    { x: 832, w: 66, h: 96 },
    { x: 904, w: 60, h: 144 },
    { x: 970, w: 84, h: 90 },
    { x: 1060, w: 64, h: 122 },
    { x: 1130, w: 86, h: 100 },
    { x: 1222, w: 56, h: 138 },
    { x: 1284, w: 80, h: 92 },
    { x: 1368, w: 72, h: 110 }
];

const MID_BUILDINGS = [
    { x: 92, w: 58, h: 118 },
    { x: 196, w: 44, h: 96 },
    { x: 304, w: 62, h: 134 },
    { x: 418, w: 48, h: 86 },
    { x: 548, w: 56, h: 102 },
    { x: 664, w: 46, h: 78 },
    { x: 788, w: 54, h: 112 },
    { x: 900, w: 42, h: 88 },
    { x: 1044, w: 58, h: 126 },
    { x: 1206, w: 46, h: 82 },
    { x: 1304, w: 56, h: 104 }
];

const NEAR_BUILDINGS = [
    { x: 24, w: 78, h: 262, cols: 5, rows: 15, seed: 11, antenna: true },
    { x: 110, w: 64, h: 188, cols: 4, rows: 10, seed: 23 },
    { x: 182, w: 92, h: 228, cols: 6, rows: 13, seed: 37, penthouse: true },
    { x: 282, w: 58, h: 146, cols: 4, rows: 8, seed: 41 },
    { x: 348, w: 84, h: 204, cols: 5, rows: 11, seed: 53 },
    { x: 440, w: 66, h: 124, cols: 4, rows: 6, seed: 61 },
    { x: 514, w: 74, h: 170, cols: 5, rows: 9, seed: 71 },
    { x: 596, w: 60, h: 106, cols: 4, rows: 5, seed: 83 },
    { x: 664, w: 88, h: 136, cols: 6, rows: 7, seed: 97, penthouse: true },
    { x: 760, w: 64, h: 98, cols: 4, rows: 5, seed: 103 },
    { x: 832, w: 78, h: 160, cols: 5, rows: 8, seed: 113 },
    { x: 918, w: 58, h: 198, cols: 4, rows: 10, seed: 127 },
    { x: 984, w: 96, h: 252, cols: 6, rows: 15, seed: 139, antenna: true },
    { x: 1088, w: 62, h: 142, cols: 4, rows: 8, seed: 149 },
    { x: 1158, w: 86, h: 216, cols: 5, rows: 12, seed: 157, penthouse: true },
    { x: 1252, w: 70, h: 122, cols: 4, rows: 6, seed: 163 },
    { x: 1330, w: 86, h: 180, cols: 5, rows: 10, seed: 173 }
];

const PINGS = [
    { x: 40, y: 286, delay: 0 },
    { x: 1008, y: 296, delay: 1.4 },
    { x: 1234, y: 332, delay: 2.3 }
];

const STARS = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 211 + 37) % VIEW_W,
    y: 22 + ((i * 97 + 13) % 235),
    r: 0.7 + ((i * 13) % 5) * 0.14,
    o: 0.16 + ((i * 7) % 5) * 0.06,
    delay: ((i * 3.1) % 8).toFixed(2),
    dur: 6 + (i % 5) * 1.6
}));

function rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function NearBuilding({ b }) {
    const { x, w, h, cols, rows, seed, antenna, penthouse } = b;
    const top = BASE - h;
    const rnd = rng(seed * 7919 + w * 31 + h);

    const padX = 11;
    const cellW = (w - padX * 2) / cols;
    const winW = Math.max(2.4, Math.min(4.2, cellW * 0.42));
    const winH = 4.6;
    const startY = top + 14;

    const windows = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const roll = rnd();
            const wx = x + padX + c * cellW + (cellW - winW) / 2;
            const wy = startY + r * 12.5;

            if (roll < 0.2) {
                const cool = rnd() < 0.25;
                const delay = (rnd() * 14).toFixed(2);
                const dur = (8 + rnd() * 8).toFixed(2);
                windows.push(
                    <rect
                        key={`${r}-${c}`}
                        x={wx}
                        y={wy}
                        width={winW}
                        height={winH}
                        rx="0.6"
                        className={`sc-win-on${cool ? ' sc-win-cool' : ''}`}
                        style={{ animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
                    />
                );
            } else if (roll < 0.34) {
                windows.push(
                    <rect
                        key={`${r}-${c}`}
                        x={wx}
                        y={wy}
                        width={winW}
                        height={winH}
                        rx="0.6"
                        className="sc-win-dim"
                    />
                );
            }
        }
    }

    return (
        <g>
            {antenna && (
                <g>
                    <line
                        x1={x + w / 2}
                        y1={top}
                        x2={x + w / 2}
                        y2={top - 32}
                        stroke="rgba(163, 191, 235, 0.35)"
                        strokeWidth="1.2"
                    />
                    <circle
                        cx={x + w / 2}
                        cy={top - 32}
                        r="2"
                        className="sc-beacon"
                        style={{ animationDelay: `${(seed % 5) * 0.7}s` }}
                    />
                </g>
            )}

            {penthouse && (
                <g>
                    <rect x={x + w * 0.16} y={top - 8} width={w * 0.3} height="8" fill="url(#sc-near)" />
                    <line
                        x1={x + w * 0.16}
                        y1={top - 8}
                        x2={x + w * 0.46}
                        y2={top - 8}
                        stroke="rgba(147, 183, 240, 0.16)"
                        strokeWidth="1"
                    />
                </g>
            )}

            <rect x={x} y={top} width={w} height={h} fill="url(#sc-near)" />
            <line
                x1={x}
                y1={top + 0.5}
                x2={x + w}
                y2={top + 0.5}
                stroke="rgba(147, 183, 240, 0.16)"
                strokeWidth="1"
            />
            {windows}
        </g>
    );
}

export default function SmartCityScene() {
    return (
        <div className="sc-scene" aria-hidden="true">
            <div className="sc-scan" />

            <svg
                className="sc-city"
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                preserveAspectRatio="xMidYMax slice"
            >
                <defs>
                    <linearGradient id="sc-near" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#0c1931" />
                        <stop offset="1" stopColor="#050911" />
                    </linearGradient>
                    <linearGradient id="sc-horizon" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#9dc0ff" stopOpacity="0" />
                        <stop offset="0.5" stopColor="#9dc0ff" stopOpacity="0.4" />
                        <stop offset="1" stopColor="#9dc0ff" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="sc-streak" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#8fb7f5" stopOpacity="0" />
                        <stop offset="0.55" stopColor="#cfe2ff" stopOpacity="0.55" />
                        <stop offset="1" stopColor="#8fb7f5" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="sc-ground" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#070d1a" />
                        <stop offset="1" stopColor="#03060d" />
                    </linearGradient>
                </defs>

                {STARS.map((s, i) => (
                    <circle
                        key={i}
                        cx={s.x}
                        cy={s.y}
                        r={s.r}
                        className="sc-star"
                        style={{
                            '--o': s.o,
                            animationDelay: `${s.delay}s`,
                            animationDuration: `${s.dur}s`
                        }}
                    />
                ))}

                <g>
                    {FAR_BUILDINGS.map((b, i) => (
                        <rect
                            key={i}
                            x={b.x}
                            y={BASE - b.h}
                            width={b.w}
                            height={b.h}
                            fill="#12203f"
                            opacity="0.55"
                        />
                    ))}
                </g>

                <g>
                    {MID_BUILDINGS.map((b, i) => (
                        <rect
                            key={i}
                            x={b.x}
                            y={BASE - b.h}
                            width={b.w}
                            height={b.h}
                            fill="#0e1a34"
                            opacity="0.9"
                        />
                    ))}
                </g>

                <g>
                    {NEAR_BUILDINGS.map((b) => (
                        <NearBuilding key={b.seed} b={b} />
                    ))}
                </g>

                {PINGS.map((p, i) => (
                    <g key={i} transform={`translate(${p.x} ${p.y})`}>
                        <circle r="2" fill="#9ec2f5" />
                        <circle r="2" className="sc-ping" style={{ animationDelay: `${p.delay}s` }} />
                        <circle
                            r="2"
                            className="sc-ping"
                            style={{ animationDelay: `${p.delay + 1.9}s` }}
                        />
                    </g>
                ))}

                <rect x="0" y={BASE} width={VIEW_W} height={VIEW_H - BASE} fill="url(#sc-ground)" />
                <rect x="0" y={BASE - 0.5} width={VIEW_W} height="1.5" fill="url(#sc-horizon)" />
                <rect x="0" y="561" width="150" height="1.6" fill="url(#sc-streak)" className="sc-streak" />
                <rect
                    x="0"
                    y="576"
                    width="120"
                    height="1.4"
                    fill="url(#sc-streak)"
                    className="sc-streak sc-streak-b"
                />
            </svg>
        </div>
    );
}
