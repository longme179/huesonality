import { EVT_CATALOG } from './evtCatalog';
import { clamp } from './oklch';
import type { AssessmentInput, EvtCardId, OuAxesInput, TipiAnswerTuple } from './types';

// 41-char alphabet representing quantized Ou axis integers 0..40 (-1.00 .. +1.00 in 0.05 steps)
const OU_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDE';
const HASH_PREFIX = 'c1.';

const EVT_INDEX_BY_ID: Readonly<Record<EvtCardId, number>> = Object.fromEntries(
  EVT_CATALOG.map((card, idx) => [card.id, idx]),
) as Record<EvtCardId, number>;

function encodeOuValue(v: number): string {
  const stepIdx = Math.round(((clamp(v, -1, 1) + 1) / 2) * 40);
  return OU_ALPHABET[clamp(stepIdx, 0, 40)];
}

function decodeOuChar(ch: string): number | null {
  const idx = OU_ALPHABET.indexOf(ch);
  if (idx < 0) return null;
  return Number(((idx / 40) * 2 - 1).toFixed(2));
}

/**
 * Encode assessment answers into a compact ~24-char URL hash payload (no leading '#').
 * Browser hash fragments are never transmitted to servers (RFC 3986).
 * Format: c1.<10 digits 1-7>.<4 ou chars>.<1-6 hex evt indices>
 */
export function encodeShareHash(input: AssessmentInput): string {
  const tipiStr = input.tipi.map((n) => String(Math.round(clamp(n, 1, 7)))).join('');
  const ouStr =
    encodeOuValue(input.ou.warmCool) +
    encodeOuValue(input.ou.activePassive) +
    encodeOuValue(input.ou.lightHeavy) +
    encodeOuValue(input.ou.softHard);

  const uniqueCards = Array.from(new Set(input.evtCards)).slice(0, 6);
  const evtStr = uniqueCards
    .map((id) => EVT_INDEX_BY_ID[id])
    .filter((idx): idx is number => typeof idx === 'number')
    .map((idx) => idx.toString(16))
    .join('');

  return `${HASH_PREFIX}${tipiStr}.${ouStr}.${evtStr}`;
}

/**
 * Strictly decode a URL hash string (with or without leading '#').
 * Returns null on any invalid or tampered payload so the app falls back safely to Landing.
 */
export function decodeShareHash(rawHash: string): AssessmentInput | null {
  const cleaned = rawHash.trim().replace(/^#/, '');
  if (!cleaned.startsWith(HASH_PREFIX)) return null;

  const parts = cleaned.slice(HASH_PREFIX.length).split('.');
  if (parts.length !== 3) return null;

  const [tipiStr, ouStr, evtStr] = parts;
  if (!/^[1-7]{10}$/.test(tipiStr)) return null;
  if (ouStr.length !== 4) return null;
  if (!/^[0-9a-f]{1,6}$/.test(evtStr)) return null;

  const tipi = Array.from(tipiStr, (ch) => Number(ch)) as unknown as TipiAnswerTuple;

  const warmCool = decodeOuChar(ouStr[0]);
  const activePassive = decodeOuChar(ouStr[1]);
  const lightHeavy = decodeOuChar(ouStr[2]);
  const softHard = decodeOuChar(ouStr[3]);
  if (warmCool === null || activePassive === null || lightHeavy === null || softHard === null) {
    return null;
  }

  const evtCards: EvtCardId[] = [];
  const seen = new Set<EvtCardId>();
  for (const ch of evtStr) {
    const idx = parseInt(ch, 16);
    const meta = EVT_CATALOG[idx];
    if (!meta || seen.has(meta.id)) return null;
    seen.add(meta.id);
    evtCards.push(meta.id);
  }

  const ou: OuAxesInput = { warmCool, activePassive, lightHeavy, softHard };
  return { tipi, ou, evtCards };
}
