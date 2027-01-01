import React from 'react';
import { LangCode, SampleScenario } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { playButtonTap } from '../audio/livingAudio';

interface BehindSceneDrawerProps {
  open: boolean;
  sample: SampleScenario;
  paperImage: string;
  lang: LangCode;
  onClose: () => void;
}

export const BehindSceneDrawer: React.FC<BehindSceneDrawerProps> = ({
  open,
  sample,
  paperImage,
  lang,
  onClose,
}) => {
  if (!open) return null;
  const t = COPY[lang];
  const bts = sample.behindTheScene;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-[#11131A]/30 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <aside className="glass-sheet anim-pop-spring relative z-10 w-full md:w-[380px] max-h-[82dvh] md:max-h-full overflow-y-auto rounded-t-[28px] md:rounded-l-[28px] md:rounded-r-none p-5 pb-safe flex flex-col gap-4">
        <div className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-black/15 md:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-[#7C3AED]/12 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#5627B5]">
              {t.drawerBadge}
            </span>
            <h2 className="text-lg font-extrabold text-[#11131A] mt-1">{t.drawerTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onClose();
            }}
            className="glass-pill spring-btn h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0"
            aria-label={t.close}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#4A5164] bg-[#F5F2FF] border border-[#7C3AED]/15 rounded-2xl p-3">
          {t.drawerNote}
        </p>

        {/* Source Paper Thumbnail */}
        <div className="rounded-2xl bg-white/85 border border-black/8 p-3">
          <div className="font-mono-tech text-[10px] font-bold text-[#5C6478] uppercase mb-2">
            {t.originalSketch}
          </div>
          <img
            src={paperImage}
            alt={t.originalSketch}
            className="w-full h-36 object-cover rounded-xl border border-black/6"
          />
        </div>

        {/* Pipeline Telemetry */}
        <div className="rounded-2xl bg-white/85 border border-black/8 p-3 font-mono-tech text-[11px] leading-relaxed text-[#1E2432] space-y-1">
          <div>
            <span className="font-bold text-[#5627B5]">gate:</span> gemini-decision-2 → {sample.engine} ({bts.gateLatency})
          </div>
          <div>
            <span className="font-bold text-[#124EB3]">scene:</span> {bts.primaryModel}
          </div>
          <div>
            <span className="font-bold text-[#9A5504]">fallback:</span> {bts.fallbackModel}
          </div>
          <div className="pt-1">
            <span className="inline-flex rounded-full bg-[#E2FAF0] px-2.5 py-0.5 text-[10px] font-bold text-[#056648]">
              ✓ {bts.verifiedDelta}
            </span>
          </div>
        </div>

        {/* Python Verification Snippet */}
        <div>
          <div className="font-mono-tech text-[10px] font-bold text-[#5C6478] uppercase mb-1.5">
            {t.verifiedPython} (&lt;20 lines)
          </div>
          <pre className="rounded-2xl bg-[#11131A] text-[#A7F3D0] font-mono-tech text-[10px] leading-relaxed p-3.5 whitespace-pre-wrap break-words">
            {bts.pythonSnippet}
          </pre>
        </div>
      </aside>
    </div>
  );
};
