import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ColorShockwave, type RippleOrigin } from './components/effects/ColorShockwave';
import { WaterArtBackdrop } from './components/scenes/WaterArtBackdrop';
import { LandingView } from './components/stages/LandingView';
import { ResultPosterView } from './components/stages/ResultPosterView';
import { StageATipi } from './components/stages/StageATipi';
import { StageBOuAxes } from './components/stages/StageBOuAxes';
import { EVT_REQUIRED_COUNT, StageCEvtCards } from './components/stages/StageCEvtCards';
import { synthesizePersonalColor } from './engine/colorSynthesizer';
import { decodeShareHash } from './engine/shareCodec';
import type { EvtCardId, OuAxesInput, TipiAnswerTuple } from './engine/types';
import { pickRandomBackdrop } from './data/backdropGallery';

type FlowStep = 'landing' | 'stageA' | 'stageB' | 'stageC' | 'result';

const INITIAL_TIPI: TipiAnswerTuple = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
const INITIAL_OU: OuAxesInput = {
  warmCool: 0,
  activePassive: 0,
  lightHeavy: 0,
  softHard: 0,
};

function readInitialHash() {
  if (typeof window === 'undefined') return null;
  return decodeShareHash(window.location.hash);
}

function centerRippleOrigin(): RippleOrigin {
  if (typeof window === 'undefined') return { x: 640, y: 280 };
  return { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.35) };
}

export function App() {
  const initialShared = useMemo(() => readInitialHash(), []);

  const [step, setStep] = useState<FlowStep>(initialShared ? 'result' : 'landing');
  const [isSharedView, setIsSharedView] = useState<boolean>(Boolean(initialShared));
  const [tipi, setTipi] = useState<TipiAnswerTuple>(initialShared?.tipi ?? INITIAL_TIPI);
  const [ou, setOu] = useState<OuAxesInput>(initialShared?.ou ?? INITIAL_OU);
  const [evtCards, setEvtCards] = useState<EvtCardId[]>(
    initialShared ? [...initialShared.evtCards] : [],
  );
  const [revealOrigin, setRevealOrigin] = useState<RippleOrigin | null>(
    initialShared ? centerRippleOrigin() : null,
  );
  const [revealing, setRevealing] = useState<boolean>(Boolean(initialShared));
  const [backdropUrl, setBackdropUrl] = useState<string>(() => pickRandomBackdrop());
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [shellClipGeom, setShellClipGeom] = useState<{
    readonly x: number;
    readonly y: number;
    readonly maxR: number;
  } | null>(null);

  // React to pasted #c1... links and browser Back navigation clearing the hash
  useEffect(() => {
    const onHashChange = () => {
      const raw = window.location.hash.trim();
      if (!raw || raw === '#') {
        setIsSharedView(false);
        setRevealing(false);
        setRevealOrigin(null);
        setStep('landing');
        return;
      }
      const decoded = decodeShareHash(raw);
      if (!decoded) return;
      setTipi(decoded.tipi);
      setOu(decoded.ou);
      setEvtCards([...decoded.evtCards]);
      setIsSharedView(true);
      setBackdropUrl((prev) => pickRandomBackdrop(prev));
      setRevealOrigin(centerRippleOrigin());
      setRevealing(true);
      setStep('result');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Preload the next rolled local static WebP during Stage C so ripple reveal never pops in on slow networks
  useEffect(() => {
    if (step !== 'stageC') return;
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.src = backdropUrl;
  }, [step, backdropUrl]);

  // Scroll back to top smoothly on stage transitions (instant top-jump on ripple reveal, Safari-safe)
  useEffect(() => {
    if (step === 'result') {
      window.scrollTo(0, 0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  // Measure the full Result document height at scrollY = 0 before first painted reveal frame
  // so clip-path circle aligns dead-center and expands smoothly past the bottom card & footer.
  useLayoutEffect(() => {
    if (step !== 'result' || !revealing || !revealOrigin) {
      setShellClipGeom(null);
      return;
    }
    window.scrollTo(0, 0);
    const el = shellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const localX = Math.round(revealOrigin.x - rect.left);
    const localY = Math.round(revealOrigin.y - rect.top);
    const fullW = Math.max(el.offsetWidth, rect.width);
    const fullH = Math.max(el.scrollHeight, el.offsetHeight, window.innerHeight);
    const maxR = Math.ceil(
      Math.hypot(Math.max(localX, fullW - localX), Math.max(localY, fullH - localY)) + 120,
    );
    setShellClipGeom({ x: localX, y: localY, maxR });
  }, [step, revealing, revealOrigin]);

  const input = useMemo(() => ({ tipi, ou, evtCards }), [tipi, ou, evtCards]);

  const result = useMemo(() => {
    if (step !== 'result') return null;
    return synthesizePersonalColor(input);
  }, [step, input]);

  const handleTipiChange = useCallback((index: number, value: number) => {
    setTipi((prev) => {
      const next = [...prev];
      next[index] = value;
      return next as unknown as TipiAnswerTuple;
    });
  }, []);

  const handleOuChange = useCallback((key: keyof OuAxesInput, value: number) => {
    setOu((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleEvtToggle = useCallback((id: EvtCardId) => {
    setEvtCards((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= EVT_REQUIRED_COUNT) return prev;
      return [...prev, id];
    });
  }, []);

  const handleRevealResult = useCallback((origin: RippleOrigin) => {
    setIsSharedView(false);
    // Keep the backdropUrl already preloaded during Stage C; roll fresh on next reset
    setRevealOrigin(origin);
    setRevealing(true);
    setStep('result');
  }, []);

  const handleShockwaveDone = useCallback(() => {
    setRevealing(false);
  }, []);

  const handleReset = useCallback(() => {
    setTipi(INITIAL_TIPI);
    setOu(INITIAL_OU);
    setEvtCards([]);
    setIsSharedView(false);
    setRevealing(false);
    setRevealOrigin(null);
    setBackdropUrl((prev) => pickRandomBackdrop(prev));
    setStep('landing');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  // Only bleed Personal Color onto the page at the final Result screen (never during test!)
  const themeStyle: CSSProperties =
    step === 'result' && result
      ? ({
          '--personal-color': result.cssTokens.personalColor,
          '--personal-color-ink': result.cssTokens.personalColorInk,
          '--personal-color-soft': result.cssTokens.personalColorSoft,
          '--tone-paper-wash': result.cssTokens.tonePaperWash,
          '--tone-mist': result.cssTokens.toneMist,
          '--tone-light': result.cssTokens.toneLight,
          '--tone-deep': result.cssTokens.toneDeep,
          '--personal-color-dot': result.cssTokens.personalColorDot,
        } as CSSProperties)
      : {};

  const posterRevealStyle: CSSProperties | undefined =
    step === 'result' && revealing && revealOrigin
      ? ({
          '--ripple-x': `${shellClipGeom ? shellClipGeom.x : revealOrigin.x}px`,
          '--ripple-y': `${shellClipGeom ? shellClipGeom.y : revealOrigin.y}px`,
          '--ripple-max-r': `${shellClipGeom ? shellClipGeom.maxR : 3800}px`,
        } as CSSProperties)
      : undefined;

  return (
    <div className="app-root" style={themeStyle}>
      {step === 'result' && result && (
        <WaterArtBackdrop
          artworkUrl={backdropUrl}
          tokens={result.cssTokens}
          origin={revealOrigin}
          revealing={revealing}
          onRevealSettled={handleShockwaveDone}
        />
      )}

      {step === 'result' && result && revealing && revealOrigin && (
        <ColorShockwave origin={revealOrigin} />
      )}

      <div
        ref={shellRef}
        className={`app-shell ${step === 'result' && revealing ? 'sk-ripple-clip' : ''}`}
        style={posterRevealStyle}
      >
        <main className="app-main">
          {step === 'landing' && (
            <LandingView
              onStart={() => {
                setIsSharedView(false);
                setStep('stageA');
              }}
            />
          )}

          {step === 'stageA' && (
            <StageATipi
              answers={tipi}
              onChange={handleTipiChange}
              onBack={() => setStep('landing')}
              onNext={() => setStep('stageB')}
            />
          )}

          {step === 'stageB' && (
            <StageBOuAxes
              values={ou}
              onChange={handleOuChange}
              onBack={() => setStep('stageA')}
              onNext={() => setStep('stageC')}
            />
          )}

          {step === 'stageC' && (
            <StageCEvtCards
              selected={evtCards}
              onToggle={handleEvtToggle}
              onBack={() => setStep('stageB')}
              onSubmit={handleRevealResult}
            />
          )}

          {step === 'result' && result && (
            <ResultPosterView
              input={input}
              result={result}
              isSharedView={isSharedView}
              onReset={handleReset}
            />
          )}
        </main>

        {step === 'result' && (
          <footer className="app-footer">
            Công cụ phục vụ tự khám phá dựa trên mô hình tâm lý học thực nghiệm, không mang tính chẩn đoán lâm sàng.
          </footer>
        )}
      </div>
    </div>
  );
}
