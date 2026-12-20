import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { synthesizePersonalColor } from '../src/engine/colorSynthesizer';
import { EVT_CATALOG } from '../src/engine/evtCatalog';
import { decodeShareHash, encodeShareHash } from '../src/engine/shareCodec';
import type { AssessmentInput } from '../src/engine/types';

function walkFiles(dir: string, exts: readonly string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

describe('URL Hash Share Codec (#c1...)', () => {
  it('round-trips AssessmentInput compactly and reproduces identical Personal Color', () => {
    const input: AssessmentInput = {
      tipi: [6, 2, 7, 3, 5, 2, 6, 4, 6, 1],
      ou: { warmCool: -0.65, activePassive: 0.4, lightHeavy: -1, softHard: 1 },
      evtCards: ['forest', 'clear_sky', 'night_stars', 'plum_blossom'],
    };

    const encoded = encodeShareHash(input);
    expect(encoded.length).toBeLessThanOrEqual(26);
    expect(encoded.startsWith('c1.')).toBe(true);

    const decoded = decodeShareHash(`#${encoded}`);
    expect(decoded).toEqual(input);

    const original = synthesizePersonalColor(input);
    const restored = synthesizePersonalColor(decoded!);
    expect(restored.coreColor.hex).toBe(original.coreColor.hex);
    expect(restored.contextPalette.focusColor.hex).toBe(original.contextPalette.focusColor.hex);
    expect(restored.contextPalette.restColor.hex).toBe(original.contextPalette.restColor.hex);
  });

  it('encodes and decodes all 16 EVT cards cleanly', () => {
    for (let i = 0; i < EVT_CATALOG.length; i += 4) {
      const slice = EVT_CATALOG.slice(i, i + 4).map((c) => c.id);
      const input: AssessmentInput = {
        tipi: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
        ou: { warmCool: 0, activePassive: 0, lightHeavy: 0, softHard: 0 },
        evtCards: slice,
      };
      expect(decodeShareHash(encodeShareHash(input))).toEqual(input);
    }
  });

  it('rejects corrupted, out-of-range, or duplicate-card hashes safely', () => {
    const badHashes = [
      '',
      '#',
      '#c2.4444444444.kkkk.0123',
      '#c1.444444444.kkkk.0123', // 9 tipi digits
      '#c1.9444444444.kkkk.0123', // rating 9 out of 1..7
      '#c1.4444444444.kkkZ.0123', // invalid ou char
      '#c1.4444444444.kkkk.0012', // duplicate evt card
      '#c1.4444444444.kkkk.012g', // invalid hex card
      '#c1.4444444444.kkkk.', // empty evt
    ];
    for (const bad of badHashes) {
      expect(decodeShareHash(bad), `should reject ${bad}`).toBeNull();
    }
  });
});

describe('Zero-Data & Zero-Network Privacy Audit', () => {
  const rootDir = decodeURIComponent(new URL('..', import.meta.url).pathname);
  const srcDir = join(rootDir, 'src');
  const distDir = join(rootDir, 'dist');

  it('contains zero network, tracking, cookie, or storage APIs in src/', () => {
    const forbiddenPatterns: readonly RegExp[] = [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bsendBeacon\b/,
      /\bnew\s+WebSocket\b/,
      /\bnew\s+EventSource\b/,
      /\bdocument\.cookie\b/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bindexedDB\b/,
      /https?:\/\//i,
    ];

    const files = walkFiles(srcDir, ['.ts', '.tsx', '.css']);
    expect(files.length).toBeGreaterThan(10);

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(pattern.test(content), `Forbidden pattern ${pattern} found in ${file}`).toBe(false);
      }
    }
  });

  it('enforces strict connect-src none CSP and zero external assets in dist/', () => {
    const htmlPath = join(distDir, 'index.html');
    expect(existsSync(htmlPath), 'Run npm run build before privacy audit').toBe(true);

    const html = readFileSync(htmlPath, 'utf8');
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).toContain("connect-src 'none'");
    expect(html).toContain('property="og:image"');
    expect(html).toContain('property="og:image:secure_url"');
    expect(html).toContain('content="https://huesonality.longme.workers.dev/og-preview.jpg"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(existsSync(join(distDir, 'og-preview.jpg'))).toBe(true);

    // Strip only SVG xmlns and self-origin Open Graph / canonical metadata; zero third-party URLs allowed
    const htmlWithoutAllowedMeta = html
      .replace(/xmlns=['"]http:\/\/www\.w3\.org\/2000\/svg['"]/g, '')
      .replace(
        /<(?:meta|link)\b[^>]*https:\/\/huesonality\.longme\.workers\.dev\/[^"']*[^>]*>/gi,
        '',
      );
    expect(/https?:\/\//i.test(htmlWithoutAllowedMeta)).toBe(false);

    const cssFiles = walkFiles(join(distDir, 'assets'), ['.css']);
    expect(cssFiles.length).toBeGreaterThan(0);
    for (const cssFile of cssFiles) {
      const css = readFileSync(cssFile, 'utf8');
      expect(/https?:\/\//i.test(css), `External URL found in built CSS ${cssFile}`).toBe(false);
    }
  });
});
