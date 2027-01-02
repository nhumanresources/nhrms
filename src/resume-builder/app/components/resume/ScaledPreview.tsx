import { useEffect, useRef, useState } from 'react';
import type { Resume } from '@/lib/resume/types';
import { ResumeDocument } from './ResumeDocument';

const PAGE_W_PX = 793.7; // 210mm at 96dpi
const PAGE_H_PX = 1122.5; // 297mm

/** The A4 page scaled to fit its container, with page-break guides. */
export function ScaledPreview({ resume, maxScale = 1 }: { resume: Resume; maxScale?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.7);
  const [height, setHeight] = useState(PAGE_H_PX);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(maxScale, el.clientWidth / PAGE_W_PX)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxScale]);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.scrollHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pages = Math.max(1, Math.ceil((height - 2) / PAGE_H_PX));

  return (
    <div ref={outer} className="w-full">
      <div style={{ height: height * scale, position: 'relative' }}>
        <div
          ref={inner}
          data-testid="resume-preview"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: PAGE_W_PX, position: 'absolute', top: 0, left: 0 }}
          className="shadow-lg ring-1 ring-black/5 bg-white"
        >
          <ResumeDocument resume={resume} />
          {Array.from({ length: pages - 1 }, (_, i) => (
            <div
              key={i}
              aria-hidden
              title="Page break"
              style={{ position: 'absolute', left: 0, right: 0, top: PAGE_H_PX * (i + 1), borderTop: '2px dashed #f97316', opacity: 0.6 }}
            />
          ))}
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {pages === 1 ? '1 page' : `${pages} pages`} · A4
      </p>
    </div>
  );
}
