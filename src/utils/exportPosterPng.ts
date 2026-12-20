import rough from 'roughjs';
import type { BigFiveProfile, ColorSwatch, PersonalColorResult } from '../engine/types';

const POSTER_W = 1080;
const POSTER_H = 1350;
const PAPER = '#FDFDFB';
const INK = '#1B1B1F';
const INK_MUTED = '#585862';
const PENCIL = '#B8B8B8';

const BIG5_AXES: readonly { readonly key: keyof BigFiveProfile; readonly label: string }[] = [
  { key: 'openness', label: 'Cởi mở' },
  { key: 'conscientiousness', label: 'Tận tâm' },
  { key: 'extraversion', label: 'Hướng ngoại' },
  { key: 'agreeableness', label: 'Đồng cảm' },
  { key: 'emotionalStability', label: 'Ổn định' },
];

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDotPaper(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  ctx.fillStyle = 'rgba(27, 27, 31, 0.08)';
  for (let y = 24; y < POSTER_H; y += 28) {
    for (let x = 24; x < POSTER_W; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMiniSwatch(
  ctx: CanvasRenderingContext2D,
  rc: ReturnType<typeof rough.canvas>,
  swatch: ColorSwatch,
  x: number,
  y: number,
  w: number,
  seed: number,
) {
  const h = 112;
  rc.rectangle(x + 3, y + 3, w - 6, h - 6, {
    seed: seed + 5,
    roughness: 1.5,
    stroke: 'none',
    fill: swatch.hex,
    fillStyle: 'solid',
  });
  rc.rectangle(x, y, w, h, {
    seed,
    roughness: 1.7,
    stroke: INK,
    strokeWidth: 2,
    fill: swatch.hex,
    fillStyle: 'hachure',
    hachureAngle: -38,
    hachureGap: 6,
    fillWeight: 2.5,
  });

  ctx.fillStyle = INK_MUTED;
  ctx.font = '600 15px "Playpen Sans", cursive, sans-serif';
  ctx.fillText(swatch.roleLabelVi.toUpperCase(), x, y + h + 26);

  ctx.fillStyle = INK;
  ctx.font = '700 21px "Shantell Sans", cursive, sans-serif';
  ctx.fillText(swatch.nameVi, x, y + h + 56, w);

  ctx.fillStyle = INK;
  ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(swatch.hex, x, y + h + 84);
}

function drawRadarOnCanvas(
  ctx: CanvasRenderingContext2D,
  rc: ReturnType<typeof rough.canvas>,
  result: PersonalColorResult,
  cx: number,
  cy: number,
  maxR: number,
) {
  const polar = (r: number, i: number): [number, number] => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  for (const [idx, level] of [0.33, 0.66, 1].entries()) {
    const pts = BIG5_AXES.map((_, i) => polar(maxR * level, i));
    rc.polygon(pts, {
      seed: 601 + idx * 13,
      roughness: 1.1,
      stroke: PENCIL,
      strokeWidth: level === 1 ? 1.8 : 1.2,
    });
  }

  for (let i = 0; i < 5; i++) {
    const [px, py] = polar(maxR, i);
    rc.line(cx, cy, px, py, { seed: 640 + i, roughness: 0.9, stroke: PENCIL, strokeWidth: 1.2 });
  }

  const dataPts = BIG5_AXES.map((axis, i) => {
    const norm = result.psychometric.bigFive[axis.key];
    const frac = 0.18 + ((norm + 1) / 2) * 0.82;
    return polar(maxR * frac, i);
  });

  rc.polygon(dataPts, {
    seed: 701,
    roughness: 1.4,
    stroke: result.cssTokens.personalColorInk,
    strokeWidth: 3,
    fill: result.coreColor.hex,
    fillStyle: 'hachure',
    hachureAngle: -40,
    hachureGap: 8,
    fillWeight: 2,
  });

  BIG5_AXES.forEach((axis, i) => {
    const [lx, ly] = polar(maxR + 24, i);
    const pct = Math.round(((result.psychometric.bigFive[axis.key] + 1) / 2) * 100);
    ctx.textAlign = Math.abs(lx - cx) < 16 ? 'center' : lx > cx ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    const yShift = i === 0 ? -12 : i === 2 || i === 3 ? 6 : -6;
    ctx.fillStyle = INK;
    ctx.font = '700 17px "Shantell Sans", cursive, sans-serif';
    ctx.fillText(axis.label, lx, ly + yShift);
    ctx.fillStyle = INK_MUTED;
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${pct}%`, lx, ly + yShift + 20);
  });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function slugifyName(nameVi: string): string {
  return nameVi
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Render a 1080×1350 Sketchy Personal Color Scientific Poster purely on an offscreen
 * HTMLCanvasElement with Rough.js and local fonts, returning the PNG Blob and suggested filename.
 */
export async function renderPosterPngBlob(
  result: PersonalColorResult,
): Promise<{ readonly blob: Blob; readonly filename: string }> {
  if (document.fonts) {
    // Explicitly load exact font weights used on the offscreen Canvas so browsers don't skip unused weights
    await Promise.allSettled([
      document.fonts.load('700 48px "Shantell Sans"'),
      document.fonts.load('500 21px "Playpen Sans"'),
      document.fonts.load('600 19px "Playpen Sans"'),
      document.fonts.ready,
    ]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const rc = rough.canvas(canvas);

  // 1. Paper backdrop & outer hand-drawn frame
  drawDotPaper(ctx);
  rc.rectangle(42, 42, POSTER_W - 84, POSTER_H - 84, {
    seed: 101,
    roughness: 1.6,
    stroke: result.cssTokens.personalColorInk,
    strokeWidth: 2.6,
  });

  // 2. Poster Header
  const left = 84;
  const contentW = POSTER_W - left * 2;
  ctx.fillStyle = INK_MUTED;
  ctx.font = '600 18px "Playpen Sans", cursive, sans-serif';
  ctx.fillText('HUESONALITY · PERSONAL COLOR', left, 102);

  ctx.fillStyle = INK;
  ctx.font = '700 48px "Shantell Sans", cursive, sans-serif';
  ctx.fillText(result.coreColor.nameVi, left, 164);

  // Sketched accent underline beneath poetic title
  const titleW = Math.min(ctx.measureText(result.coreColor.nameVi).width, contentW);
  rc.line(left, 178, left + titleW, 180, {
    seed: 142,
    roughness: 1.6,
    stroke: result.cssTokens.personalColorInk,
    strokeWidth: 4,
  });

  // 3. Hero Wax-Crayon Core Swatch
  const heroY = 208;
  const heroH = 216;
  rc.rectangle(left + 4, heroY + 4, contentW - 8, heroH - 8, {
    seed: 205,
    roughness: 1.8,
    stroke: 'none',
    fill: result.coreColor.hex,
    fillStyle: 'solid',
  });
  rc.rectangle(left, heroY, contentW, heroH, {
    seed: 201,
    roughness: 2.1,
    stroke: INK,
    strokeWidth: 2.6,
    fill: result.coreColor.hex,
    fillStyle: 'zigzag',
    hachureAngle: -35,
    hachureGap: 7,
    fillWeight: 4,
  });

  // Code row + summary under Hero Swatch
  ctx.fillStyle = result.cssTokens.personalColorInk;
  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(result.coreColor.hex, left, heroY + heroH + 44);

  ctx.fillStyle = INK;
  ctx.font = '500 21px "Playpen Sans", cursive, sans-serif';
  const summaryLines = wrapLines(ctx, result.summaryVi, contentW);
  summaryLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, left, heroY + heroH + 84 + idx * 31);
  });

  // 4. Context Palette Row (3 swatches: Core / Focus / Rest)
  const palTitleY = 616;
  ctx.fillStyle = INK;
  ctx.font = '700 24px "Shantell Sans", cursive, sans-serif';
  ctx.fillText('Bảng màu (Elliot & Maier, 2012)', left, palTitleY);

  const gap = 28;
  const colW = (contentW - gap * 2) / 3;
  const swatchY = palTitleY + 24;
  drawMiniSwatch(ctx, rc, result.coreColor, left, swatchY, colW, 311);
  drawMiniSwatch(ctx, rc, result.contextPalette.focusColor, left + colW + gap, swatchY, colW, 337);
  drawMiniSwatch(ctx, rc, result.contextPalette.restColor, left + (colW + gap) * 2, swatchY, colW, 359);

  // Dashed divider
  rc.line(left, 874, POSTER_W - left, 874, {
    seed: 410,
    roughness: 1.1,
    stroke: PENCIL,
    strokeWidth: 1.6,
    strokeLineDash: [8, 7],
  });

  // 5. Bottom Scientific Panel: Big Five Radar (left) + PAD & EVT Summary (right)
  ctx.fillStyle = INK;
  ctx.font = '700 23px "Shantell Sans", cursive, sans-serif';
  ctx.fillText('Hồ sơ Big Five (TIPI)', left, 924);
  drawRadarOnCanvas(ctx, rc, result, left + 204, 1108, 96);

  const rightX = left + 492;
  const rightW = contentW - 492;
  ctx.fillStyle = INK;
  ctx.font = '700 23px "Shantell Sans", cursive, sans-serif';
  ctx.fillText('Tọa độ PAD & Liên tưởng EVT', rightX, 924);

  const padEntries: readonly [string, number][] = [
    ['Pleasure (Dễ chịu)', result.psychometric.targetPad.pleasure],
    ['Arousal (Kích thích)', result.psychometric.targetPad.arousal],
    ['Dominance (Chủ động)', result.psychometric.targetPad.dominance],
  ];

  padEntries.forEach(([label, val], idx) => {
    const y = 972 + idx * 74;
    ctx.fillStyle = INK;
    ctx.font = '600 19px "Playpen Sans", cursive, sans-serif';
    ctx.fillText(label, rightX, y);

    ctx.fillStyle = result.cssTokens.personalColorInk;
    ctx.font = '700 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${val >= 0 ? '+' : ''}${val.toFixed(2)}`, rightX + rightW, y);
    ctx.textAlign = 'left';

    const barY = y + 14;
    const barH = 22;
    const mid = rightX + rightW / 2;
    rc.rectangle(rightX, barY, rightW, barH, {
      seed: 800 + idx * 17,
      roughness: 1.1,
      stroke: PENCIL,
      strokeWidth: 1.5,
    });
    rc.line(mid, barY - 3, mid, barY + barH + 3, {
      seed: 830 + idx,
      roughness: 0.7,
      stroke: INK_MUTED,
      strokeWidth: 1.6,
    });

    const fillW = Math.abs(val) * (rightW / 2 - 4);
    if (fillW > 2) {
      rc.rectangle(val >= 0 ? mid : mid - fillW, barY + 2, fillW, barH - 4, {
        seed: 860 + idx * 19,
        roughness: 1.1,
        stroke: result.cssTokens.personalColorInk,
        strokeWidth: 1.4,
        fill: result.coreColor.hex,
        fillStyle: 'hachure',
        hachureAngle: -42,
        hachureGap: 4.5,
        fillWeight: 2.2,
      });
    }
  });

  // Selected EVT tags
  ctx.fillStyle = INK_MUTED;
  ctx.font = '600 17px "Playpen Sans", cursive, sans-serif';
  ctx.fillText('MỐC SINH THÁI ĐÃ CHỌN (EVT):', rightX, 1196);
  ctx.fillStyle = INK;
  ctx.font = '500 18px "Playpen Sans", cursive, sans-serif';
  const evtText = result.selectedEvtCards.map((c) => c.labelVi).join(' · ');
  wrapLines(ctx, evtText, rightW)
    .slice(0, 3)
    .forEach((line, idx) => ctx.fillText(line, rightX, 1226 + idx * 25));

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });

  const filename = `huesonality-${slugifyName(result.coreColor.nameVi) || 'personal-color'}.png`;
  return { blob, filename };
}

/** Render and trigger local PNG file download without touching any server. */
export async function exportPosterPng(result: PersonalColorResult): Promise<void> {
  const { blob, filename } = await renderPosterPngBlob(result);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export type NativeShareOutcome = 'shared_with_image' | 'shared_link' | 'cancelled' | 'unsupported';

/**
 * Invoke native Web Share API (primarily mobile iOS/Android) to share the locally rendered
 * Poster PNG file together with the stateless #hash link directly to Messenger/Zalo/etc.
 */
export async function sharePosterWithLink(
  result: PersonalColorResult,
  shareUrl: string,
): Promise<NativeShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }

  const title = `${result.coreColor.nameVi} (${result.coreColor.hex}) — Huesonality`;
  const text = `Màu sắc tâm lý cá nhân của mình là ${result.coreColor.nameVi} (${result.coreColor.hex}) — Huesonality:`;

  try {
    const { blob, filename } = await renderPosterPngBlob(result);
    const file = new File([blob], filename, { type: 'image/png' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, text, url: shareUrl, files: [file] });
      return 'shared_with_image';
    }
    await navigator.share({ title, text, url: shareUrl });
    return 'shared_link';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}
