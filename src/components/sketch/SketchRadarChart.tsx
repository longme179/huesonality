import { useEffect, useId, useRef } from 'react';
import rough from 'roughjs';
import type { BigFiveProfile, PadCoordinates } from '../../engine/types';
import { hashSeed } from './useRoughSize';

export interface SketchRadarChartProps {
  readonly bigFive: BigFiveProfile;
  readonly pad: PadCoordinates;
  readonly seed?: number | string;
}

const AXES: readonly {
  readonly key: keyof BigFiveProfile;
  readonly label: string;
  readonly short: string;
}[] = [
  { key: 'openness', label: 'Cởi mở', short: 'O' },
  { key: 'conscientiousness', label: 'Tận tâm', short: 'C' },
  { key: 'extraversion', label: 'Hướng ngoại', short: 'E' },
  { key: 'agreeableness', label: 'Đồng cảm', short: 'A' },
  { key: 'emotionalStability', label: 'Ổn định', short: 'ES' },
] as const;

const PAD_ROWS: readonly {
  readonly key: keyof PadCoordinates;
  readonly labelVi: string;
  readonly lowVi: string;
  readonly highVi: string;
}[] = [
  { key: 'pleasure', labelVi: 'Pleasure (Dễ chịu)', lowVi: 'Trầm tư', highVi: 'Hân hoan' },
  { key: 'arousal', labelVi: 'Arousal (Kích thích)', lowVi: 'Tĩnh tại', highVi: 'Sôi nổi' },
  { key: 'dominance', labelVi: 'Dominance (Chủ động)', lowVi: 'Mềm dịu', highVi: 'Vững chãi' },
] as const;

function polarPoint(cx: number, cy: number, radius: number, index: number, total: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function PadSketchMeter({ value, seed }: { readonly value: number; readonly seed: number }) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const w = 240;
    const h = 20;
    const mid = w / 2;

    // Outer frame
    svg.appendChild(
      rc.rectangle(2, 3, w - 4, h - 6, {
        seed,
        roughness: 1.05,
        stroke: 'var(--pencil)',
        strokeWidth: 1.2,
      }),
    );

    // Center zero divider
    svg.appendChild(
      rc.line(mid, 1, mid, h - 1, {
        seed: seed + 19,
        roughness: 0.7,
        stroke: 'var(--ink-muted)',
        strokeWidth: 1.3,
      }),
    );

    // Directional fill from center toward value [-1, +1]
    const clamped = Math.max(-1, Math.min(1, value));
    const barW = Math.abs(clamped) * (mid - 4);
    if (barW > 2) {
      const x = clamped >= 0 ? mid : mid - barW;
      svg.appendChild(
        rc.rectangle(x, 4, barW, h - 8, {
          seed: seed + 37,
          roughness: 1.1,
          stroke: 'var(--personal-color-ink)',
          strokeWidth: 1.2,
          fill: 'var(--personal-color)',
          fillStyle: 'hachure',
          hachureAngle: -42,
          hachureGap: 3.5,
          fillWeight: 2,
        }),
      );
    }
  }, [value, seed]);

  return <svg ref={svgRef} className="sk-pad-item__bar" viewBox="0 0 240 20" aria-hidden="true" />;
}

export function SketchRadarChart({ bigFive, pad, seed }: SketchRadarChartProps) {
  const autoId = useId();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layerRef = useRef<SVGGElement | null>(null);
  const resolvedSeed = hashSeed(seed ?? autoId);

  const cx = 210;
  const cy = 166;
  const maxR = 88;

  useEffect(() => {
    const svg = svgRef.current;
    const layer = layerRef.current;
    if (!svg || !layer) return;
    while (layer.firstChild) layer.removeChild(layer.firstChild);

    const rc = rough.svg(svg);

    // 3 concentric pentagon web rings (33%, 66%, 100%)
    for (const [idx, level] of [0.33, 0.66, 1].entries()) {
      const pts = AXES.map((_, i) => polarPoint(cx, cy, maxR * level, i, AXES.length));
      layer.appendChild(
        rc.polygon(pts, {
          seed: resolvedSeed + idx * 17,
          roughness: 1.05,
          stroke: 'var(--pencil)',
          strokeWidth: level === 1 ? 1.3 : 0.9,
        }),
      );
    }

    // Axis spokes
    for (let i = 0; i < AXES.length; i++) {
      const [px, py] = polarPoint(cx, cy, maxR, i, AXES.length);
      layer.appendChild(
        rc.line(cx, cy, px, py, {
          seed: resolvedSeed + 60 + i,
          roughness: 0.85,
          stroke: 'var(--pencil)',
          strokeWidth: 1,
        }),
      );
    }

    // Data polygon: map [-1, +1] -> [0.18, 1.0] radius so every vertex stays clearly legible
    const dataPts = AXES.map((axis, i) => {
      const norm = Math.max(-1, Math.min(1, bigFive[axis.key]));
      const frac = 0.18 + ((norm + 1) / 2) * 0.82;
      return polarPoint(cx, cy, maxR * frac, i, AXES.length);
    });

    layer.appendChild(
      rc.polygon(dataPts, {
        seed: resolvedSeed + 201,
        roughness: 1.4,
        stroke: 'var(--personal-color-ink)',
        strokeWidth: 2.3,
        fill: 'var(--personal-color-soft)',
        fillStyle: 'solid',
      }),
    );

    layer.appendChild(
      rc.polygon(dataPts, {
        seed: resolvedSeed + 211,
        roughness: 1.2,
        stroke: 'none',
        fill: 'var(--personal-color)',
        fillStyle: 'hachure',
        hachureAngle: -40,
        hachureGap: 6.5,
        fillWeight: 1.15,
      }),
    );

    // Vertex ink dots
    for (const [i, [px, py]] of dataPts.entries()) {
      layer.appendChild(
        rc.circle(px, py, 9, {
          seed: resolvedSeed + 250 + i,
          roughness: 0.9,
          stroke: 'var(--personal-color-ink)',
          strokeWidth: 1.6,
          fill: 'var(--paper)',
          fillStyle: 'solid',
        }),
      );
    }
  }, [bigFive, resolvedSeed]);

  return (
    <div className="sk-radar-grid">
      <div style={{ position: 'relative' }}>
        <svg
          ref={svgRef}
          className="sk-radar__svg"
          viewBox="0 0 420 324"
          role="img"
          aria-label="Biểu đồ Radar 5 chiều tính cách Big Five"
        >
          <g ref={layerRef} />
          {AXES.map((axis, i) => {
            const [lx, ly] = polarPoint(cx, cy, maxR + 24, i, AXES.length);
            const pct = Math.round(((bigFive[axis.key] + 1) / 2) * 100);
            const anchor = Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end';
            const yOffset = i === 0 ? -10 : i === 2 || i === 3 ? 6 : -4;
            return (
              <text
                key={axis.key}
                x={lx}
                y={ly + yOffset}
                textAnchor={anchor}
                dominantBaseline="middle"
                style={{
                  fontFamily: 'var(--font-hand)',
                  fontSize: '13px',
                  fontWeight: 700,
                  fill: 'var(--ink)',
                }}
              >
                <tspan x={lx} dy="0">
                  {axis.label}
                </tspan>
                <tspan
                  x={lx}
                  dy="15"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    fill: 'var(--ink-muted)',
                  }}
                >
                  {pct}%
                </tspan>
              </text>
            );
          })}
        </svg>
      </div>

      <div className="sk-pad-list" aria-label="Tọa độ cảm xúc PAD">
        <h3 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>Tọa độ cảm xúc PAD</h3>
        {PAD_ROWS.map((row, idx) => {
          const val = pad[row.key];
          const formatted = `${val >= 0 ? '+' : ''}${val.toFixed(2)}`;
          return (
            <div key={row.key} className="sk-pad-item">
              <div className="sk-pad-item__head">
                <span style={{ fontWeight: 600 }}>{row.labelVi}</span>
                <span className="sk-mono sk-accent-text">{formatted}</span>
              </div>
              <PadSketchMeter value={val} seed={resolvedSeed + 400 + idx * 53} />
              <div className="sk-slider__poles" style={{ fontSize: '0.76rem' }}>
                <span>{row.lowVi}</span>
                <span>{row.highVi}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
