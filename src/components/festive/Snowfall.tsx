import { useMemo } from 'react';

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: string;
  opacity: number;
}

export function Snowfall({ count = 34 }: { count?: number }) {
  const flakes = useMemo<Flake[]>(() => {
    const items: Flake[] = [];
    for (let i = 0; i < count; i += 1) {
      const seed = (i * 73 + 19) % 100;
      items.push({
        id: i,
        left: `${(i * 100) / count + ((seed % 7) - 3) * 0.6}%`,
        size: 3 + (seed % 5),
        duration: 9 + (seed % 11),
        delay: -((i * 1.7) % 16),
        drift: `${(i % 2 === 0 ? 1 : -1) * (20 + (seed % 38))}px`,
        opacity: 0.35 + ((seed % 5) * 0.12),
      });
    }
    return items;
  }, [count]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-10"
      aria-hidden="true"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-flake absolute top-0 rounded-full bg-white"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            opacity: f.opacity,
            // @ts-expect-error custom css var for drift
            '--drift': f.drift,
            boxShadow: '0 0 6px rgba(255,255,255,0.65)',
          }}
        />
      ))}
    </div>
  );
}
