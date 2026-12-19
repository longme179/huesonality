import { useEffect, useRef, type ReactNode } from 'react';
import { annotate } from 'rough-notation';
import type { RoughAnnotation, RoughAnnotationType, RoughPadding } from 'rough-notation/lib/model';
import { prefersReducedMotion } from './useRoughSize';

export interface SketchAnnotationProps {
  readonly children: ReactNode;
  readonly type: RoughAnnotationType;
  readonly show?: boolean;
  readonly color?: string;
  readonly strokeWidth?: number;
  readonly padding?: RoughPadding;
  readonly iterations?: number;
  readonly multiline?: boolean;
  readonly delayMs?: number;
  readonly className?: string;
}

export function SketchAnnotation({
  children,
  type,
  show = true,
  color = 'var(--personal-color-ink)',
  strokeWidth = 2,
  padding = 5,
  iterations = 2,
  multiline = false,
  delayMs = 0,
  className = '',
}: SketchAnnotationProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const paddingKey = Array.isArray(padding) ? padding.join(',') : String(padding);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !show) return;

    let cancelled = false;
    let annotation: RoughAnnotation | null = null;
    let timer: number | undefined;
    let resizeTimer: number | undefined;

    const mountAnnotation = (animateNow: boolean) => {
      if (cancelled || !spanRef.current) return;
      annotation?.remove();
      annotation = annotate(spanRef.current, {
        type,
        color,
        strokeWidth,
        padding,
        iterations,
        multiline,
        animate: animateNow && !prefersReducedMotion(),
        animationDuration: 500,
      });
      if (animateNow && delayMs > 0 && !prefersReducedMotion()) {
        timer = window.setTimeout(() => {
          if (!cancelled) annotation?.show();
        }, delayMs);
      } else {
        annotation.show();
      }
    };

    const onResize = () => {
      if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => mountAnnotation(false), 140);
    };

    window.addEventListener('resize', onResize);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => mountAnnotation(true));
    } else {
      mountAnnotation(true);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      if (timer !== undefined) window.clearTimeout(timer);
      if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
      annotation?.remove();
    };
    // paddingKey stabilizes array padding values across renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, show, color, strokeWidth, paddingKey, iterations, multiline, delayMs]);

  return (
    <span ref={spanRef} className={className} style={{ display: 'inline-block' }}>
      {children}
    </span>
  );
}
