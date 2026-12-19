import { TIPI_QUESTIONS, TIPI_SCALE_LABELS } from '../../data/questions';
import type { TipiAnswerTuple } from '../../engine/types';
import { SketchButton, SketchCard, SketchSlider } from '../sketch';
import { ProgressSketch } from './ProgressSketch';

export interface StageATipiProps {
  readonly answers: TipiAnswerTuple;
  readonly onChange: (index: number, value: number) => void;
  readonly onBack: () => void;
  readonly onNext: () => void;
}

export function StageATipi({ answers, onChange, onBack, onNext }: StageATipiProps) {
  const firstHalf = TIPI_QUESTIONS.slice(0, 5);
  const secondHalf = TIPI_QUESTIONS.slice(5, 10);

  return (
    <section className="sk-stack sk-stack--lg sk-stage-enter" aria-label="Chặng A: Khí chất và tính cách nền">
      <ProgressSketch currentStage="A" caption="Chặng 1 / 3 · 10 câu hỏi (~1 phút)" />

      <header className="sk-stage-head">
        <h2>Chặng A — Khí chất &amp; Tính cách nền</h2>
        <p className="sk-muted">
          Hãy tự soi chiếu theo thói quen thường ngày của bạn với mệnh đề:{' '}
          <strong>“Mình thường thấy bản thân là người…”</strong> (thang 1 đến 7, mức 4 là trung lập).
        </p>
      </header>

      <SketchCard seed="stage-a-part-1">
        <div className="sk-stack sk-stack--lg">
          {firstHalf.map((q) => (
            <SketchSlider
              key={q.index}
              label={`${q.index + 1}. ${q.promptVi}`}
              value={answers[q.index]}
              min={1}
              max={7}
              step={1}
              mode="likert"
              valueLabel={TIPI_SCALE_LABELS[answers[q.index] - 1]}
              leftLabel="Hoàn toàn không đúng"
              rightLabel="Hoàn toàn đúng"
              onChange={(val) => onChange(q.index, val)}
              seed={`tipi-${q.index}`}
            />
          ))}
        </div>
      </SketchCard>

      <SketchCard seed="stage-a-part-2">
        <div className="sk-stack sk-stack--lg">
          {secondHalf.map((q) => (
            <SketchSlider
              key={q.index}
              label={`${q.index + 1}. ${q.promptVi}`}
              value={answers[q.index]}
              min={1}
              max={7}
              step={1}
              mode="likert"
              valueLabel={TIPI_SCALE_LABELS[answers[q.index] - 1]}
              leftLabel="Hoàn toàn không đúng"
              rightLabel="Hoàn toàn đúng"
              onChange={(val) => onChange(q.index, val)}
              seed={`tipi-${q.index}`}
            />
          ))}
        </div>
      </SketchCard>

      <div className="sk-stage-nav">
        <SketchButton variant="secondary" onClick={onBack} seed="a-back">
          ← Về trang đầu
        </SketchButton>
        <SketchButton variant="primary" onClick={onNext} seed="a-next">
          Tiếp sang Chặng B →
        </SketchButton>
      </div>
    </section>
  );
}
