import { useEffect, useState } from 'react';
import { prefersReducedMotion } from './useRoughSize';

export interface WigglyDoodleProps {
  readonly size?: number;
}

// 3 hand-drawn frame variations for WigglyPaint-style subtle line boil on Landing Page
const LANDING_FRAMES = [
  {
    drop: 'M62 24 C78 44 86 58 84 74 C82 91 68 98 54 96 C38 94 30 81 33 65 C36 51 48 39 62 24 Z',
    pen: 'M88 22 L114 48 L74 88 L64 92 L68 82 Z',
    spark1: 'M24 34 L24 44 M19 39 L29 39',
    spark2: 'M105 76 L105 84 M101 80 L109 80',
    underline: 'M28 108 Q64 103 108 109',
  },
  {
    drop: 'M61 25 C79 43 85 59 83 75 C81 90 67 99 53 96 C39 93 31 80 34 64 C37 50 49 38 61 25 Z',
    pen: 'M89 21 L115 47 L75 89 L64 93 L67 81 Z',
    spark1: 'M25 33 L24 45 M18 39 L30 38',
    spark2: 'M106 75 L104 85 M100 80 L110 79',
    underline: 'M27 109 Q65 104 109 108',
  },
  {
    drop: 'M63 23 C77 45 87 57 84 73 C81 92 69 97 55 97 C37 95 29 82 32 66 C35 52 47 40 63 23 Z',
    pen: 'M87 23 L113 49 L73 87 L65 91 L69 83 Z',
    spark1: 'M23 35 L25 43 M20 40 L28 39',
    spark2: 'M104 77 L106 83 M102 81 L108 80',
    underline: 'M29 107 Q63 105 107 110',
  },
] as const;

export function WigglyDoodle({ size = 132 }: WigglyDoodleProps) {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % LANDING_FRAMES.length);
    }, 280);
    return () => window.clearInterval(id);
  }, []);

  const f = LANDING_FRAMES[frameIdx];

  return (
    <span className="sk-wiggly" role="img" aria-label="Hình phác thảo giọt màu và cây bút chì">
      <svg width={size} height={size} viewBox="0 0 136 124" fill="none">
        <path
          d={f.drop}
          stroke="var(--ink)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="var(--paper)"
        />
        <path
          d="M44 74 L56 62 M46 84 L68 62 M58 88 L74 72"
          stroke="var(--pencil)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d={f.pen}
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="var(--paper)"
        />
        <path d={f.spark1} stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <path d={f.spark2} stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" />
        <path d={f.underline} stroke="var(--pencil)" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}
