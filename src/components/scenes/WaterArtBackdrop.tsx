import { useEffect, useId, useRef, useState } from 'react';
import { PAPER_BG_HEX, hexToRgb01 } from '../../engine/oklch';
import type { CssThemeTokens } from '../../engine/types';
import {
  clampRippleOrigin,
  type RippleOrigin,
  type WaveFrameState,
} from '../effects/ColorShockwave';
import { prefersReducedMotion } from '../sketch';

export const WATER_RIPPLE_DURATION_MS = 3400;

export interface WaterArtBackdropProps {
  readonly artworkUrl: string;
  readonly tokens: CssThemeTokens;
  readonly origin: RippleOrigin | null;
  readonly revealing: boolean;
  readonly onWaveFrame?: (frame: WaveFrameState) => void;
  readonly onRevealSettled?: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computeWaveMetrics(
  rawT: number,
  viewW: number,
  viewH: number,
  originX: number,
  originY: number,
): WaveFrameState {
  const clampedT = Math.max(0, Math.min(1, rawT));
  const eased = 1 - Math.pow(1 - clampedT, 2.5);
  const maxRadius =
    Math.hypot(Math.max(originX, viewW - originX), Math.max(originY, viewH - originY)) * 1.16;
  const frontR = maxRadius * eased;
  const damping = smoothstep(0.0, 0.05, clampedT) * (1 - smoothstep(0.74, 1.0, clampedT));
  return { viewW, viewH, originX, originY, frontR, maxRadius, rawT: clampedT, damping };
}

const VERT_SRC = `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

/**
 * Hardware-accelerated water-surface refraction & 6-stop single-Hue OKLCH LUT shader.
 * Every pixel of the grayscale Sumi-e painting is strictly mapped onto the 6 single-Hue
 * tonal stops (0° hue drift), warped optically by radial water waves over 2.8s, and then
 * settled completely static with 0% idle GPU cost.
 */
const FRAG_SRC = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform sampler2D uTex;
  uniform vec2 uViewSize;
  uniform vec2 uTexSize;
  uniform float uDpr;
  uniform vec2 uOrigin;
  uniform float uMaxRadius;
  uniform float uRawT;
  uniform float uTime;
  uniform vec3 uPaper;
  uniform vec3 uLut0;
  uniform vec3 uLut1;
  uniform vec3 uLut2;
  uniform vec3 uLut3;
  uniform vec3 uLut4;
  uniform vec3 uLut5;

  vec2 coverUv(vec2 uv, vec2 viewSize, vec2 texSize) {
    float viewAspect = viewSize.x / max(viewSize.y, 1.0);
    float texAspect = texSize.x / max(texSize.y, 1.0);
    vec2 scale = vec2(1.0);
    if (viewAspect > texAspect) {
      scale.y = texAspect / viewAspect;
    } else {
      scale.x = viewAspect / texAspect;
    }
    // On portrait mobile screens, shift crop away from the blank Ma center toward illustrated brushwork
    float centerX = mix(0.18, 0.5, smoothstep(0.6, 1.15, viewAspect));
    return clamp((uv - 0.5) * scale + vec2(centerX, 0.5), 0.001, 0.999);
  }

  vec3 sampleMonochromeLut(float lum) {
    // 6-stop perceptual ramp locked strictly to the single analyzed Hue
    if (lum < 0.24) return mix(uLut0, uLut1, lum / 0.24);
    if (lum < 0.46) return mix(uLut1, uLut2, (lum - 0.24) / 0.22);
    if (lum < 0.72) return mix(uLut2, uLut3, (lum - 0.46) / 0.26);
    if (lum < 0.90) return mix(uLut3, uLut4, (lum - 0.72) / 0.18);
    return mix(uLut4, uLut5, clamp((lum - 0.90) / 0.10, 0.0, 1.0));
  }

  void main() {
    // Convert WebGL bottom-left coordinates into CSS top-left pixel coordinates
    vec2 p = vec2(gl_FragCoord.x / uDpr, uViewSize.y - (gl_FragCoord.y / uDpr));
    vec2 delta = p - uOrigin;
    float dist = length(delta);
    vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0);
    float angle = atan(delta.y, delta.x);

    // Smooth unhurried liquid deceleration synchronized with CSS card ripple (3.4s)
    float eased = 1.0 - pow(1.0 - clamp(uRawT, 0.0, 1.0), 2.5);

    // Subtle organic liquid wobble so wavefront feels like real water on paper
    float wobble = (
      sin(angle * 4.0 + uTime * 1.4) * 0.48 +
      sin(angle * 7.0 - uTime * 1.9) * 0.34 +
      cos(angle * 11.0 + uTime * 1.1) * 0.18
    ) * 16.0 * (1.0 - eased * 0.65);

    float frontR = uMaxRadius * eased + wobble;
    float behind = frontR - dist;

    // Soft transition edge between untouched monochrome paper and revealed Sumi-e art
    float reveal = uRawT >= 0.999 ? 1.0 : smoothstep(-18.0, 34.0, behind);

    // Multi-crest physical water wave refraction (primary crest + trailing damped ripple)
    float damping = smoothstep(0.0, 0.05, uRawT) * (1.0 - smoothstep(0.74, 1.0, uRawT));
    float env1 = exp(-pow((behind - 56.0) / 60.0, 2.0));
    float env2 = exp(-pow((behind - 190.0) / 78.0, 2.0)) * 0.56;
    float env3 = exp(-pow((behind - 315.0) / 88.0, 2.0)) * 0.24;

    float slope = (
      cos((behind - 56.0) * 0.048) * env1 +
      cos((behind - 190.0) * 0.041) * env2 +
      cos((behind - 315.0) * 0.036) * env3
    );

    // Refracted screen coordinates (strong radial liquid bend right at the rolling wave)
    vec2 refractPx = dir * (slope * 42.0 * damping);
    vec2 refractedScreen = clamp(p - refractPx, vec2(1.0), uViewSize - vec2(1.0));
    vec2 texUv = coverUv(refractedScreen / uViewSize, uViewSize, uTexSize);

    // Sample pure grayscale Sumi-e luminance and remap strictly into single-Hue OKLCH LUT
    float rawLum = texture2D(uTex, texUv).r;
    // Slight clean lift so pure white background maps crisply to uLut5 (paper wash)
    float cleanLum = clamp((rawLum - 0.03) / 0.94, 0.0, 1.0);
    vec3 artColor = sampleMonochromeLut(cleanLum);

    // Adaptive 'Ma' mist veil:
    // Desktop (>=960px): 100% pure paper wash across the central 768px Poster column, full Sumi-e margins.
    // Mobile (<560px): soft 76%->52% watercolor wash so monochrome brushwork & water refraction remain visible
    // behind the header and card gaps while solid card backgrounds preserve crisp text contrast.
    float wideFactor = smoothstep(560.0, 960.0, uViewSize.x);
    float distFromCenterX = abs(p.x - uViewSize.x * 0.5);
    float desktopVeil = 1.0 - smoothstep(384.0, 528.0, distFromCenterX);
    float mobileEdgeFade = smoothstep(uViewSize.x * 0.28, uViewSize.x * 0.5, distFromCenterX);
    float mobileVeil = mix(0.76, 0.52, mobileEdgeFade);
    float maVeil = mix(mobileVeil, desktopVeil, wideFactor);
    artColor = mix(artColor, uLut5, maVeil);

    // Subtle sketchbook dot-grid that also bends with the passing water wave!
    vec2 gridCell = mod(refractedScreen + vec2(1.0), 24.0) - vec2(12.0);
    float dotMask = 1.0 - smoothstep(0.85, 1.45, length(gridCell));
    artColor = mix(artColor, uLut2, dotMask * 0.13);

    // Physical water-surface caustics (bright crest shimmer + subtle deep outer meniscus)
    float causticCrest = (
      exp(-pow((behind - 24.0) / 20.0, 2.0)) * 0.42 +
      exp(-pow((behind - 156.0) / 26.0, 2.0)) * 0.20
    ) * damping;
    float meniscusTrough = (
      exp(-pow((behind + 4.0) / 18.0, 2.0)) * 0.24 +
      exp(-pow((behind - 102.0) / 22.0, 2.0)) * 0.11
    ) * damping;

    artColor = mix(artColor, uLut5, clamp(causticCrest, 0.0, 0.55));
    artColor = mix(artColor, uLut0, clamp(meniscusTrough, 0.0, 0.35));

    // Ahead of wave: crisp untouched white sketchbook dot-paper
    vec2 baseCell = mod(p + vec2(1.0), 24.0) - vec2(12.0);
    float baseDot = 1.0 - smoothstep(0.85, 1.45, length(baseCell));
    vec3 untouched = mix(uPaper, vec3(0.106, 0.106, 0.122), baseDot * 0.085);

    vec3 finalRgb = mix(untouched, artColor, reveal);
    gl_FragColor = vec4(finalRgb, 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildLutStops(tokens: CssThemeTokens) {
  return [
    hexToRgb01(tokens.toneDeep),
    hexToRgb01(tokens.personalColorInk),
    hexToRgb01(tokens.personalColor),
    hexToRgb01(tokens.toneLight),
    hexToRgb01(tokens.toneMist),
    hexToRgb01(tokens.tonePaperWash),
  ] as const;
}

/** Static SVG <feComponentTransfer> fallback reproducing the exact 6-stop single-Hue LUT. */
function StaticSvgLutBackdrop({
  artworkUrl,
  tokens,
}: {
  readonly artworkUrl: string;
  readonly tokens: CssThemeTokens;
}) {
  const rawId = useId();
  const filterId = `huesonality-lut-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const stops = buildLutStops(tokens);
  const rTable = stops.map((c) => c[0].toFixed(4)).join(' ');
  const gTable = stops.map((c) => c[1].toFixed(4)).join(' ');
  const bTable = stops.map((c) => c[2].toFixed(4)).join(' ');

  return (
    <div className="water-art-backdrop water-art-backdrop--svg" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="table" tableValues={rTable} />
              <feFuncG type="table" tableValues={gTable} />
              <feFuncB type="table" tableValues={bTable} />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <img
        src={artworkUrl}
        alt=""
        className="water-art-backdrop__img"
        style={{ filter: `url(#${filterId})` }}
      />
      <div className="water-art-backdrop__ma-veil" />
      <div className="water-art-backdrop__dots" />
    </div>
  );
}

export function WaterArtBackdrop({
  artworkUrl,
  tokens,
  origin,
  revealing,
  onWaveFrame,
  onRevealSettled,
}: WaterArtBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallbackSvg, setFallbackSvg] = useState<boolean>(() => prefersReducedMotion());
  const onWaveFrameRef = useRef(onWaveFrame);
  onWaveFrameRef.current = onWaveFrame;
  const onSettledRef = useRef(onRevealSettled);
  onSettledRef.current = onRevealSettled;
  const startRevealingRef = useRef(revealing);
  if (revealing) startRevealingRef.current = true;

  // Fallback clock when WebGL is unavailable (still drives the SVG paper curtain smoothly unless reduced motion)
  useEffect(() => {
    if (!fallbackSvg || !revealing) return;
    if (prefersReducedMotion()) {
      startRevealingRef.current = false;
      onSettledRef.current?.();
      return;
    }

    let disposed = false;
    let rafId = 0;
    const startTs = performance.now();

    const tickFallback = (now: number) => {
      if (disposed) return;
      const viewW = Math.max(1, window.innerWidth);
      const viewH = Math.max(1, window.innerHeight);
      const safeOrigin = clampRippleOrigin(origin, viewW, viewH);
      const rawT = Math.min(1, (now - startTs) / WATER_RIPPLE_DURATION_MS);
      onWaveFrameRef.current?.(computeWaveMetrics(rawT, viewW, viewH, safeOrigin.x, safeOrigin.y));
      if (rawT < 1) {
        rafId = window.requestAnimationFrame(tickFallback);
      } else {
        startRevealingRef.current = false;
        onSettledRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(tickFallback);
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [fallbackSvg, revealing, origin]);

  useEffect(() => {
    if (fallbackSvg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      setFallbackSvg(true);
      return;
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) setFallbackSvg(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallbackSvg(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setFallbackSvg(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallbackSvg(true);
      return;
    }
    gl.useProgram(program);

    // Full-screen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Upload grayscale Sumi-e panorama texture
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // 1x1 pure white placeholder while local WebP decodes (~1-2ms)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    );

    const loc = {
      uTex: gl.getUniformLocation(program, 'uTex'),
      uViewSize: gl.getUniformLocation(program, 'uViewSize'),
      uTexSize: gl.getUniformLocation(program, 'uTexSize'),
      uDpr: gl.getUniformLocation(program, 'uDpr'),
      uOrigin: gl.getUniformLocation(program, 'uOrigin'),
      uMaxRadius: gl.getUniformLocation(program, 'uMaxRadius'),
      uRawT: gl.getUniformLocation(program, 'uRawT'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uPaper: gl.getUniformLocation(program, 'uPaper'),
      uLut0: gl.getUniformLocation(program, 'uLut0'),
      uLut1: gl.getUniformLocation(program, 'uLut1'),
      uLut2: gl.getUniformLocation(program, 'uLut2'),
      uLut3: gl.getUniformLocation(program, 'uLut3'),
      uLut4: gl.getUniformLocation(program, 'uLut4'),
      uLut5: gl.getUniformLocation(program, 'uLut5'),
    };

    const stops = buildLutStops(tokens);
    const paperRgb = hexToRgb01(PAPER_BG_HEX);
    gl.uniform1i(loc.uTex, 0);
    gl.uniform3f(loc.uPaper, paperRgb[0], paperRgb[1], paperRgb[2]);
    gl.uniform3f(loc.uLut0, stops[0][0], stops[0][1], stops[0][2]);
    gl.uniform3f(loc.uLut1, stops[1][0], stops[1][1], stops[1][2]);
    gl.uniform3f(loc.uLut2, stops[2][0], stops[2][1], stops[2][2]);
    gl.uniform3f(loc.uLut3, stops[3][0], stops[3][1], stops[3][2]);
    gl.uniform3f(loc.uLut4, stops[4][0], stops[4][1], stops[4][2]);
    gl.uniform3f(loc.uLut5, stops[5][0], stops[5][1], stops[5][2]);

    let texW = 1920;
    let texH = 1080;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let originX = viewW * 0.5;
    let originY = viewH * 0.35;

    const resize = () => {
      // Measure actual CSS box (guards against mobile URL-bar aspect stretch vs innerHeight)
      const rect = canvas.getBoundingClientRect();
      viewW = Math.max(1, Math.round(rect.width || window.innerWidth));
      viewH = Math.max(1, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const safeOrigin = clampRippleOrigin(origin, viewW, viewH);
      originX = safeOrigin.x;
      originY = safeOrigin.y;
      canvas.width = Math.max(1, Math.round(viewW * dpr));
      canvas.height = Math.max(1, Math.round(viewH * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(loc.uViewSize, viewW, viewH);
      gl.uniform1f(loc.uDpr, dpr);
      gl.uniform2f(loc.uOrigin, originX, originY);
      const maxR =
        Math.hypot(Math.max(originX, viewW - originX), Math.max(originY, viewH - originY)) * 1.16;
      gl.uniform1f(loc.uMaxRadius, maxR);
    };

    const drawFrame = (rawT: number, timeSec: number) => {
      gl.uniform2f(loc.uTexSize, texW, texH);
      gl.uniform1f(loc.uRawT, rawT);
      gl.uniform1f(loc.uTime, timeSec);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (startRevealingRef.current) {
        onWaveFrameRef.current?.(computeWaveMetrics(rawT, viewW, viewH, originX, originY));
      }
    };

    resize();

    let disposed = false;
    let rafId = 0;
    let waitTimer: number | undefined;
    const animateOnMount = startRevealingRef.current;
    let settled = !animateOnMount;
    let animationStarted = false;
    let startTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const elapsed = now - startTs;
      const rawT = Math.min(1, elapsed / WATER_RIPPLE_DURATION_MS);
      drawFrame(rawT, elapsed * 0.001);

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!settled) {
        settled = true;
        startRevealingRef.current = false;
        // Render final completely static frame & stop animation loop (0% idle GPU usage)
        drawFrame(1, WATER_RIPPLE_DURATION_MS * 0.001);
        onSettledRef.current?.();
      }
    };

    const startAnimationOnce = () => {
      if (disposed || animationStarted) return;
      animationStarted = true;
      if (waitTimer !== undefined) {
        window.clearTimeout(waitTimer);
        waitTimer = undefined;
      }
      startTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      texW = img.naturalWidth || 1920;
      texH = img.naturalHeight || 1080;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (animateOnMount && !animationStarted) {
        startAnimationOnce();
      } else if (settled) {
        drawFrame(1, WATER_RIPPLE_DURATION_MS * 0.001);
      }
    };
    img.onerror = () => {
      if (!disposed) setFallbackSvg(true);
    };
    img.src = artworkUrl;

    if (animateOnMount) {
      // Wait briefly (up to 240ms) for remote WebP so the ripple rarely starts on a blank placeholder
      if (img.complete && img.naturalWidth > 0) {
        startAnimationOnce();
      } else {
        drawFrame(0, 0);
        waitTimer = window.setTimeout(startAnimationOnce, 240);
      }
    } else {
      drawFrame(1, WATER_RIPPLE_DURATION_MS * 0.001);
    }

    const onResize = () => {
      resize();
      if (settled) drawFrame(1, WATER_RIPPLE_DURATION_MS * 0.001);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && settled) {
        drawFrame(1, WATER_RIPPLE_DURATION_MS * 0.001);
      }
    };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (waitTimer !== undefined) window.clearTimeout(waitTimer);
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [fallbackSvg, artworkUrl, tokens, origin]);

  if (fallbackSvg) {
    return <StaticSvgLutBackdrop artworkUrl={artworkUrl} tokens={tokens} />;
  }

  return <canvas ref={canvasRef} className="water-art-backdrop" aria-hidden="true" />;
}
