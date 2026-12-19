const BULB_COLORS = ['#ef4444', '#f5c542', '#22c55e', '#ffffff', '#dc2626', '#fbbf24'];

export function GarlandLights() {
  const bulbs = Array.from({ length: 24 }, (_, idx) => ({
    id: idx,
    color: BULB_COLORS[idx % BULB_COLORS.length],
    delay: `${(idx * 0.27) % 2.4}s`,
    duration: `${1.8 + (idx % 3) * 0.6}s`,
    x: 20 + idx * 50,
    y: 12 + (idx % 2 === 0 ? 10 : 18),
  }));

  return (
    <div
      className="w-full overflow-hidden pointer-events-none select-none leading-none -mt-px"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 42"
        className="w-full h-7 sm:h-8 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0,4 Q75,26 150,6 T300,6 T450,6 T600,6 T750,6 T900,6 T1050,6 T1200,4"
          fill="none"
          stroke="rgba(212,160,23,0.45)"
          strokeWidth="2"
        />
        {bulbs.map((b) => (
          <g key={b.id}>
            <line
              x1={b.x}
              y1={b.y - 8}
              x2={b.x}
              y2={b.y - 1}
              stroke="rgba(212,160,23,0.65)"
              strokeWidth="1.5"
            />
            <rect
              x={b.x - 3}
              y={b.y - 2}
              width="6"
              height="4"
              rx="1"
              fill="#d4a017"
            />
            <circle
              cx={b.x}
              cy={b.y + 6}
              r="5.5"
              fill={b.color}
              className="garland-bulb"
              style={{
                animationDelay: b.delay,
                animationDuration: b.duration,
                filter: `drop-shadow(0 0 6px ${b.color})`,
              }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
