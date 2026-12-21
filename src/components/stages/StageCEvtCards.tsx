import type { MouseEvent } from 'react';
import { EVT_BY_ID, EVT_DISPLAY_ORDER } from '../../engine/evtCatalog';
import type { EvtCardId } from '../../engine/types';
import { EvtDoodleIcon } from '../doodles/EvtDoodleIcons';
import type { RippleOrigin } from '../effects/ColorShockwave';
import { SketchButton } from '../sketch';
import { ProgressSketch } from './ProgressSketch';

export const EVT_REQUIRED_COUNT = 4;

export interface StageCEvtCardsProps {
  readonly selected: readonly EvtCardId[];
  readonly onToggle: (id: EvtCardId) => void;
  readonly onBack: () => void;
  readonly onSubmit: (origin: RippleOrigin) => void;
}

export function StageCEvtCards({ selected, onToggle, onBack, onSubmit }: StageCEvtCardsProps) {
  const count = selected.length;
  const isFull = count >= EVT_REQUIRED_COUNT;

  const handleRevealClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hasPointer = (e.clientX > 0 || e.clientY > 0) && Number.isFinite(e.clientX) && Number.isFinite(e.clientY);
    const x = hasPointer ? e.clientX : rect.left + rect.width / 2;
    const y = hasPointer ? e.clientY : rect.top + rect.height / 2;
    onSubmit({ x, y });
  };

  return (
    <section className="sk-stack sk-stack--lg sk-stage-enter" aria-label="Chặng C: Chọn 4 hình ảnh bạn thấy dễ chịu nhất">
      <ProgressSketch currentStage="C" caption={`Chặng 3 / 3 · Đã chọn ${count} / ${EVT_REQUIRED_COUNT} hình`} />

      <header className="sk-stage-head">
        <div className="sk-stage-head__row">
          <h2>Chặng C — Chọn 4 hình ảnh bạn thấy dễ chịu nhất</h2>
          <span
            className={`sk-counter-pill ${isFull ? 'sk-counter-pill--done' : ''}`}
            aria-live="polite"
          >
            {count} / {EVT_REQUIRED_COUNT} thẻ
          </span>
        </div>
        <p className="sk-muted">
          Nhìn qua 16 hình vẽ dưới đây và chọn đúng <strong>{EVT_REQUIRED_COUNT} hình</strong> khiến bạn thấy gần gũi,
          dễ chịu hoặc có cảm tình nhất. Mọi hình đều vẽ đen trắng để bạn chọn hoàn toàn theo cảm giác tự nhiên.
        </p>
      </header>

      <div className="evt-grid" role="group" aria-label="Chọn 4 hình vẽ bạn thấy dễ chịu nhất">
        {EVT_DISPLAY_ORDER.map((id) => {
          const card = EVT_BY_ID[id];
          const isSelected = selected.includes(id);
          const isMuted = isFull && !isSelected;

          return (
            <button
              key={id}
              type="button"
              className={[
                'evt-card',
                isSelected ? 'evt-card--selected' : '',
                isMuted ? 'evt-card--muted' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={isSelected}
              disabled={isMuted}
              onClick={() => onToggle(id)}
            >
              {isSelected && (
                <span className="evt-card__check" aria-hidden="true">
                  ✓
                </span>
              )}
              <span className="evt-card__icon">
                <EvtDoodleIcon id={id} size={62} />
              </span>
              <span className="evt-card__title">{card.labelVi}</span>
              <span className="evt-card__cue">{card.cueVi}</span>
            </button>
          );
        })}
      </div>

      {isFull && (
        <p className="sk-muted" style={{ textAlign: 'center', fontSize: '0.88rem' }}>
          Đã chọn đủ {EVT_REQUIRED_COUNT} hình — bạn có thể bấm lại vào hình đã chọn để đổi, hoặc nhấn tiếp để xem màu
          của mình.
        </p>
      )}

      <div className="sk-stage-nav">
        <SketchButton variant="secondary" onClick={onBack} seed="c-back">
          ← Quay lại Chặng B
        </SketchButton>
        <SketchButton
          variant="primary"
          size="md"
          className={isFull ? 'sk-idle-cta' : ''}
          disabled={!isFull}
          onClick={handleRevealClick}
          seed="c-submit"
        >
          {isFull ? 'Xem màu của bạn →' : `Chọn thêm ${EVT_REQUIRED_COUNT - count} hình nữa`}
        </SketchButton>
      </div>
    </section>
  );
}
