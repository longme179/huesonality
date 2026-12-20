import { useState } from 'react';
import { encodeShareHash } from '../../engine/shareCodec';
import type { AssessmentInput, PersonalColorResult } from '../../engine/types';
import { exportPosterPng, sharePosterWithLink } from '../../utils/exportPosterPng';
import { EvtDoodleIcon } from '../doodles/EvtDoodleIcons';
import {
  InkSwatch,
  SketchAnnotation,
  SketchButton,
  SketchCard,
  SketchRadarChart,
} from '../sketch';

export interface ResultPosterViewProps {
  readonly input: AssessmentInput;
  readonly result: PersonalColorResult;
  readonly isSharedView: boolean;
  readonly onReset: () => void;
}

export function ResultPosterView({
  input,
  result,
  isSharedView,
  onReset,
}: ResultPosterViewProps) {
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'url_updated'>('idle');
  const [nativeShareState, setNativeShareState] = useState<'idle' | 'busy' | 'done'>('idle');
  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const buildShareUrl = () => {
    const hash = encodeShareHash(input);
    return {
      hash,
      shareUrl: `${window.location.origin}${window.location.pathname}#${hash}`,
    };
  };

  const handleDownloadPng = async () => {
    setExportState('busy');
    try {
      await exportPosterPng(result);
      setExportState('done');
      window.setTimeout(() => setExportState('idle'), 2200);
    } catch {
      setExportState('error');
      window.setTimeout(() => setExportState('idle'), 2500);
    }
  };

  const handleCopyShareLink = async () => {
    const { hash, shareUrl } = buildShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareState('copied');
      window.setTimeout(() => setShareState('idle'), 2400);
    } catch {
      // Fallback: place hash in address bar so user can copy manually without touching any server
      window.history.replaceState(null, '', `#${hash}`);
      setShareState('url_updated');
      window.setTimeout(() => setShareState('idle'), 3000);
    }
  };

  const handleNativeShare = async () => {
    setNativeShareState('busy');
    const { shareUrl } = buildShareUrl();
    const outcome = await sharePosterWithLink(result, shareUrl);
    if (outcome === 'shared_with_image' || outcome === 'shared_link') {
      setNativeShareState('done');
      window.setTimeout(() => setNativeShareState('idle'), 2400);
      return;
    }
    setNativeShareState('idle');
    if (outcome === 'unsupported') {
      await handleCopyShareLink();
    }
  };

  return (
    <article className="sk-stack sk-stack--lg" aria-label="Kết quả Huesonality">
      {isSharedView && (
        <SketchCard variant="subtle" seed="shared-banner">
          <div className="sk-shared-banner">
            <span>
              Bạn đang xem một thẻ màu được chia sẻ qua <strong>URL hash cục bộ</strong> (không lưu trên máy chủ).
            </span>
            <SketchButton variant="secondary" size="sm" accent onClick={onReset} seed="shared-own">
              Tự phác màu của bạn →
            </SketchButton>
          </div>
        </SketchCard>
      )}

      {/* 1. Hero Header & Core Swatch */}
      <header className="sk-result-head sk-poster-block">
        <span className="sk-landing__eyebrow sk-accent-text">
          <strong className="sk-brand-hue">Hue</strong>
          <span className="sk-brand-rest">sonality</span>
        </span>
        <h1 className="sk-result-head__title">
          <SketchAnnotation
            type="underline"
            color={result.cssTokens.personalColorInk}
            strokeWidth={2.6}
            delayMs={180}
          >
            {result.coreColor.nameVi}
          </SketchAnnotation>
        </h1>
        <p className="sk-result-head__summary">{result.summaryVi}</p>
      </header>

      <SketchCard variant="accent" seed="result-core-card" className="sk-poster-block">
        <InkSwatch swatch={result.coreColor} size="hero" seed="result-core-swatch" />
      </SketchCard>

      {/* 2. Context Palette (Elliot & Maier, 2012) */}
      <section className="sk-stack sk-poster-block" aria-label="Bảng màu theo ngữ cảnh">
        <div className="sk-section-title">
          <h2>
            <SketchAnnotation
              type="highlight"
              color={result.cssTokens.personalColorSoft}
              padding={[2, 8]}
              delayMs={350}
            >
              Bảng màu theo ngữ cảnh
            </SketchAnnotation>
          </h2>
          <p className="sk-muted">
            Cùng một bản sắc tâm lý nhưng dịch chuyển độ sáng &amp; sắc độ theo bối cảnh sử dụng (Color-in-Context,
            Elliot &amp; Maier, 2012).
          </p>
        </div>

        <div className="sk-context-grid">
          <SketchCard variant="accent" seed="ctx-core">
            <InkSwatch swatch={result.coreColor} size="compact" seed="ctx-swatch-core" />
          </SketchCard>
          <SketchCard seed="ctx-focus">
            <InkSwatch swatch={result.contextPalette.focusColor} size="compact" seed="ctx-swatch-focus" />
          </SketchCard>
          <SketchCard seed="ctx-rest">
            <InkSwatch swatch={result.contextPalette.restColor} size="compact" seed="ctx-swatch-rest" />
          </SketchCard>
        </div>
      </section>

      {/* 3. Big Five Radar + PAD Coordinates + Selected EVT Motifs */}
      <SketchCard variant="accent" seed="result-radar-card" className="sk-poster-block">
        <div className="sk-stack sk-stack--lg">
          <div className="sk-section-title">
            <h2>Bản đồ Khí chất &amp; Tọa độ Cảm xúc</h2>
            <p className="sk-muted">
              Biểu đồ ngũ giác Big Five (TIPI) quy đổi sang không gian PAD (Pleasure – Arousal – Dominance).
            </p>
          </div>

          <SketchRadarChart
            bigFive={result.psychometric.bigFive}
            pad={result.psychometric.targetPad}
            seed="result-radar-svg"
          />

          {result.selectedEvtCards.length > 0 && (
            <div className="sk-evt-recap">
              <span className="sk-swatch__role">
                {result.selectedEvtCards.length} liên tưởng sinh thái bạn đã chọn (EVT)
              </span>
              <div className="sk-evt-recap__list">
                {result.selectedEvtCards.map((card) => (
                  <span key={card.id} className="sk-evt-pill">
                    <EvtDoodleIcon id={card.id} size={28} />
                    <span>{card.labelVi}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </SketchCard>

      {/* 4. Scientific Knowledge Base & Personalized Citations */}
      <SketchCard variant="subtle" seed="result-science-card" className="sk-poster-block">
        <div className="sk-stack">
          <div className="sk-section-title">
            <h2>Góc Cơ sở Khoa học</h2>
            <p className="sk-muted">
              Mọi thông số <span className="sk-mono">OKLCH</span> của bạn được tính minh bạch hoàn toàn trên máy bạn
              từ 5 nhóm nghiên cứu thực nghiệm đã bình duyệt — không dùng mô hình giả khoa học hay Lüscher Color Test.
            </p>
          </div>

          <ol className="sk-citations">
            {result.citations.map((item) => (
              <li key={item.id} className="sk-citation">
                <div className="sk-citation__head">
                  <strong className="sk-accent-text">{item.roleVi}</strong>
                  <span className="sk-citation__study">{item.study}</span>
                </div>
                <p className="sk-muted">{item.insightVi}</p>
              </li>
            ))}
          </ol>
        </div>
      </SketchCard>

      {/* 5. Local Export & Zero-Data Actions */}
      <SketchCard variant="accent" seed="result-actions-card" className="sk-poster-block">
        <div className="sk-stack">
          <div className="sk-row" style={{ justifyContent: 'space-between' }}>
            <div className="sk-row">
              <SketchButton
                variant="primary"
                accent
                disabled={exportState === 'busy'}
                onClick={handleDownloadPng}
                seed="btn-export-png"
              >
                {exportState === 'busy'
                  ? 'Đang vẽ Poster PNG...'
                  : exportState === 'done'
                    ? '✓ Đã tải thẻ màu PNG!'
                    : exportState === 'error'
                      ? 'Không thể xuất PNG — thử lại'
                      : 'Tải thẻ màu PNG'}
              </SketchButton>

              {supportsNativeShare && (
                <SketchButton
                  variant="secondary"
                  accent
                  disabled={nativeShareState === 'busy'}
                  onClick={handleNativeShare}
                  seed="btn-native-share"
                >
                  {nativeShareState === 'busy'
                    ? 'Đang chuẩn bị ảnh...'
                    : nativeShareState === 'done'
                      ? '✓ Đã mở chia sẻ!'
                      : 'Chia sẻ ảnh & link'}
                </SketchButton>
              )}

              <SketchButton
                variant="secondary"
                accent
                onClick={handleCopyShareLink}
                seed="btn-share-hash"
              >
                {shareState === 'copied'
                  ? '✓ Đã chép link (#hash cục bộ)'
                  : shareState === 'url_updated'
                    ? '✓ Đã gắn link lên thanh địa chỉ'
                    : 'Sao chép link kết quả'}
              </SketchButton>
            </div>

            <SketchButton variant="ghost" onClick={onReset} seed="btn-reset-all">
              Xóa sạch &amp; làm lại
            </SketchButton>
          </div>

          <p className="sk-muted" style={{ fontSize: '0.84rem' }}>
            Thẻ PNG được vẽ trực tiếp bằng Canvas ngay trong trình duyệt. Link chia sẻ chỉ mã hóa kết quả ở phần{' '}
            <span className="sk-mono">#hash</span> (trình duyệt không gửi lên máy chủ).
          </p>
        </div>
      </SketchCard>
    </article>
  );
}
