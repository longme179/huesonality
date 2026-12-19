import { OU_AXIS_QUESTIONS } from '../../data/questions';
import type { OuAxesInput } from '../../engine/types';
import { SketchButton, SketchCard, SketchSlider } from '../sketch';
import { ProgressSketch } from './ProgressSketch';

export interface StageBOuAxesProps {
  readonly values: OuAxesInput;
  readonly onChange: (key: keyof OuAxesInput, value: number) => void;
  readonly onBack: () => void;
  readonly onNext: () => void;
}

export function StageBOuAxes({ values, onChange, onBack, onNext }: StageBOuAxesProps) {
  return (
    <section className="sk-stack sk-stack--lg sk-stage-enter" aria-label="Chặng B: Phản xạ cảm xúc trên 4 trục đối lập">
      <ProgressSketch currentStage="B" caption="Chặng 2 / 3 · 4 trục cảm nhận (~30 giây)" />

      <header className="sk-stage-head">
        <h2>Chặng B — Phản xạ cảm xúc &amp; Trạng thái</h2>
        <p className="sk-muted">
          Không có đáp án đúng hay sai — hãy kéo nhẹ 4 thanh trượt theo cảm giác trực giác đang gần với bạn nhất
          lúc này. Giao diện vẫn giữ nét mực đen trắng để không dẫn dắt thị giác.
        </p>
      </header>

      <SketchCard seed="stage-b-axes">
        <div className="sk-stack sk-stack--lg">
          {OU_AXIS_QUESTIONS.map((axis, idx) => {
            const current = values[axis.key];
            return (
              <SketchSlider
                key={axis.key}
                label={`${idx + 1}. ${axis.promptVi}`}
                value={current}
                min={-1}
                max={1}
                step={0.05}
                mode="bipolar"
                tickCount={5}
                valueLabel={axis.describeValue(current)}
                leftLabel={axis.leftLabelVi}
                rightLabel={axis.rightLabelVi}
                onChange={(val) => onChange(axis.key, val)}
                seed={`ou-${axis.key}`}
              />
            );
          })}
        </div>
      </SketchCard>

      <div className="sk-stage-nav">
        <SketchButton variant="secondary" onClick={onBack} seed="b-back">
          ← Quay lại Chặng A
        </SketchButton>
        <SketchButton variant="primary" onClick={onNext} seed="b-next">
          Tiếp sang Chặng C →
        </SketchButton>
      </div>
    </section>
  );
}
