import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';

interface PetalSpec {
  id: number;
  leftPercent: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  kind: 'petal' | 'heart';
  tone: string;
}

export function AmbientPetals() {
  const prefersReduced = useReducedMotion();

  const items = useMemo<PetalSpec[]>(
    () => [
      { id: 1, leftPercent: 8, size: 12, duration: 19, delay: 0, driftX: 28, kind: 'petal', tone: 'rgba(231, 166, 185, 0.24)' },
      { id: 2, leftPercent: 21, size: 9, duration: 23, delay: 3, driftX: -22, kind: 'heart', tone: 'rgba(212, 175, 112, 0.22)' },
      { id: 3, leftPercent: 37, size: 13, duration: 21, delay: 7, driftX: 30, kind: 'petal', tone: 'rgba(231, 166, 185, 0.18)' },
      { id: 4, leftPercent: 54, size: 10, duration: 25, delay: 2, driftX: -26, kind: 'petal', tone: 'rgba(212, 175, 112, 0.2)' },
      { id: 5, leftPercent: 72, size: 11, duration: 20, delay: 5, driftX: 24, kind: 'heart', tone: 'rgba(231, 166, 185, 0.2)' },
      { id: 6, leftPercent: 88, size: 12, duration: 24, delay: 8, driftX: -20, kind: 'petal', tone: 'rgba(231, 166, 185, 0.22)' },
    ],
    [],
  );

  if (prefersReduced) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {items.map((item) => (
        <motion.div
          key={item.id}
          initial={{ y: '-8vh', x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: '108vh',
            x: [0, item.driftX, -item.driftX * 0.6, item.driftX * 0.4],
            opacity: [0, 0.75, 0.65, 0],
            rotate: [0, 140, 260, 360],
          }}
          transition={{
            duration: item.duration,
            delay: item.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            position: 'absolute',
            left: `${item.leftPercent}%`,
            top: 0,
            color: item.tone,
          }}
        >
          {item.kind === 'heart' ? (
            <svg width={item.size} height={item.size} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : (
            <svg width={item.size} height={item.size * 1.3} viewBox="0 0 20 26" fill="currentColor">
              <path d="M10 0C15 5 19 11 18 18C17 23 13 26 10 26C7 26 3 23 2 18C1 11 5 5 10 0Z" />
            </svg>
          )}
        </motion.div>
      ))}
    </div>
  );
}
