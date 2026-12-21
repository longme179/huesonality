export interface ProgressSketchProps {
  readonly currentStage: 'A' | 'B' | 'C';
  readonly caption: string;
}

const STAGES: readonly { readonly id: 'A' | 'B' | 'C'; readonly label: string }[] = [
  { id: 'A', label: 'A. Tính cách' },
  { id: 'B', label: 'B. Cảm giác' },
  { id: 'C', label: 'C. Hình ảnh' },
] as const;

export function ProgressSketch({ currentStage, caption }: ProgressSketchProps) {
  const activeIdx = STAGES.findIndex((s) => s.id === currentStage);

  return (
    <nav className="sk-progress" aria-label="Tiến độ bài đánh giá">
      <div className="sk-progress__steps">
        {STAGES.map((stage, idx) => {
          const state = idx < activeIdx ? 'done' : idx === activeIdx ? 'active' : 'upcoming';
          return (
            <div key={stage.id} className={`sk-progress__step sk-progress__step--${state}`}>
              <span className="sk-progress__dot" aria-hidden="true">
                {state === 'done' ? '✓' : idx + 1}
              </span>
              <span className="sk-progress__label">{stage.label}</span>
              {idx < STAGES.length - 1 && <span className="sk-progress__dash" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
      <span className="sk-progress__caption">{caption}</span>
    </nav>
  );
}
