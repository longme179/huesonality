import { SketchAnnotation, SketchButton, WigglyDoodle } from '../sketch';

export interface LandingViewProps {
  readonly onStart: () => void;
}

export function LandingView({ onStart }: LandingViewProps) {
  return (
    <section className="sk-landing sk-stage-enter" aria-label="Trang mở đầu Huesonality">
      {/* Subtle monochrome sketchbook corner doodles idling on white paper */}
      <svg
        className="sk-landing-sparkle sk-landing-sparkle--tl"
        width="54"
        height="54"
        viewBox="0 0 54 54"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 10 L22 26 M14 18 L30 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M38 30 L38 38 M34 34 L42 34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M10 38 Q22 33 32 41" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="3 5" />
      </svg>

      <svg
        className="sk-landing-sparkle sk-landing-sparkle--br"
        width="58"
        height="58"
        viewBox="0 0 58 58"
        fill="none"
        aria-hidden="true"
      >
        <path d="M34 14 L34 30 M26 22 L42 22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="18" cy="36" r="3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M24 44 Q38 40 48 47" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="3 5" />
      </svg>

      <div className="sk-landing__hero">
        <div className="sk-idle-float">
          <WigglyDoodle size={144} />
        </div>

        <h1 className="sk-landing__title">
          <SketchAnnotation type="underline" color="#1B1B1F" strokeWidth={2.4} delayMs={150}>
            <span className="sk-brand-hue">Hue</span>
            <span className="sk-brand-rest">sonality</span>
          </SketchAnnotation>
        </h1>

        <SketchButton
          variant="primary"
          size="lg"
          className="sk-idle-cta"
          onClick={onStart}
          seed="landing-cta"
        >
          Bắt đầu phác thảo màu của bạn →
        </SketchButton>
      </div>
    </section>
  );
}
