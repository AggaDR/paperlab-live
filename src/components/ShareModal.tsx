import React, { useMemo, useState } from 'react';
import {
  encodeLabHash,
  GradeMode,
  LabParams,
  LangCode,
  SampleScenario,
} from '../types/simulation';
import { COPY } from '../i18n/copy';
import { buildQrMatrix, getQrQuietZone } from '../utils/qrMatrix';
import { playButtonTap, playSuccessChime } from '../audio/livingAudio';

interface ShareModalProps {
  open: boolean;
  sample: SampleScenario;
  grade: GradeMode;
  lang: LangCode;
  params: LabParams;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  sample,
  grade,
  lang,
  params,
  onClose,
}) => {
  const t = COPY[lang];
  const [copied, setCopied] = useState(false);
  const [savedPng, setSavedPng] = useState(false);

  const shareUrl = useMemo(() => {
    const isCustom = sample.id.startsWith('scan-');
    const hash = encodeLabHash({
      sampleId: sample.id,
      grade,
      lang,
      params,
      ...(isCustom
        ? {
            customEngine: sample.engine,
            customMechanicsVariant: sample.mechanicsVariant,
            customBuoyancyVariant: sample.buoyancyVariant,
            customTitle: sample.title[lang],
          }
        : {}),
    });
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://aggadr.github.io/paperlab-live/';
    return `${base}${hash}`;
  }, [sample, grade, lang, params]);

  const qrMatrix = useMemo(() => buildQrMatrix(shareUrl), [shareUrl]);
  const qrSize = qrMatrix.length;
  const quiet = getQrQuietZone();
  const qrViewBox = qrSize + quiet * 2;
  const sizeBadge = `~${shareUrl.length} B`;

  if (!open) return null;

  const handleCopy = async () => {
    playButtonTap();
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // clipboard fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleSavePng = () => {
    playSuccessChime();
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 980;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 760, 980);
    bg.addColorStop(0, '#E8F7F2');
    bg.addColorStop(0.55, '#FFFDF8');
    bg.addColorStop(1, '#EFEAFF');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 760, 980);

    // Card surface
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(54, 62, 652, 856, 40);
    ctx.fill();

    // Header text
    ctx.fillStyle = '#FF5A36';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(`PAPERLAB LIVE · ${sample.code}`, 104, 140);
    ctx.fillStyle = '#11131A';
    ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sample.title[lang].slice(0, 26), 104, 198);
    ctx.fillStyle = '#5C6478';
    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${sample.subtitle[lang].slice(0, 36)} · Mode ${grade}`, 104, 238);

    // Scannable QR box with integer pixel modules and 4-module pure white quiet zone
    const totalMods = qrSize + quiet * 2;
    const modulePx = Math.max(4, Math.floor(380 / totalMods));
    const fullPx = modulePx * totalMods;
    const qx = Math.floor((760 - fullPx) / 2);
    const qy = 286;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qx, qy, fullPx, fullPx);
    ctx.strokeStyle = 'rgba(17,19,26,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(qx, qy, fullPx, fullPx);

    ctx.fillStyle = '#11131A';
    for (let r = 0; r < qrSize; r += 1) {
      for (let c = 0; c < qrSize; c += 1) {
        if (qrMatrix[r][c]) {
          ctx.fillRect(qx + (c + quiet) * modulePx, qy + (r + quiet) * modulePx, modulePx, modulePx);
        }
      }
    }

    ctx.fillStyle = '#056648';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${sizeBadge} URL HASH · 0 DATABASE · 60 FPS`, 380, 748);

    ctx.fillStyle = '#4A5164';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Built by AGGADR LABS · Agga Dywika Robbiantama', 380, 845);
    ctx.textAlign = 'left';

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `paperlab-${sample.id}.png`;
    a.click();
    setSavedPng(true);
    window.setTimeout(() => setSavedPng(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#11131A]/35 backdrop-blur-sm p-0 md:p-5">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="glass-sheet anim-pop-spring relative z-10 w-full md:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] p-5 pb-safe">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-black/15 md:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#11131A]">{t.shareTitle}</h2>
            <p className="text-xs text-[#5C6478]">{t.shareSub}</p>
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

        {/* Physical Collectible Card */}
        <div className="rounded-[24px] bg-gradient-to-br from-white via-[#FAF7F0] to-[#ECF9F4] p-3.5 border border-white shadow-[0_14px_34px_rgba(17,19,26,0.12)] mb-4">
          <div className="relative h-32 rounded-2xl overflow-hidden mb-3">
            <img src={sample.thumbImage} alt={sample.title[lang]} className="w-full h-full object-cover" />
            <span className="absolute top-2.5 left-2.5 rounded-full bg-[#E2FAF0]/95 border border-[#10B981]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#056648]">
              {sample.behindTheScene.pythonVerified ? '✓ Python Verified' : '✓ QR Scannable'}
            </span>
            <span className="glass-pill absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold">
              Mode {grade}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-mono-tech text-[10px] font-bold text-[#C93514]">
                PAPERLAB · {sample.code}
              </div>
              <div className="text-base font-extrabold text-[#11131A] leading-tight mt-0.5">
                {sample.title[lang]}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold text-[#056648]">{sizeBadge}</span>
                <span className="rounded-full bg-[#1E78FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#124EB3]">0 DB</span>
                <span className="rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold text-[#9A5504]">60 FPS</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-1 border border-black/10 shadow-sm shrink-0">
              <svg
                data-testid="share-qr-svg"
                viewBox={`0 0 ${qrViewBox} ${qrViewBox}`}
                width="136"
                height="136"
                shapeRendering="crispEdges"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Scannable QR code for experiment link"
              >
                <rect x="0" y="0" width={qrViewBox} height={qrViewBox} fill="#FFFFFF" />
                {qrMatrix.map((row, r) =>
                  row.map((bit, c) =>
                    bit ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c + quiet}
                        y={r + quiet}
                        width="1.02"
                        height="1.02"
                        fill="#11131A"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* URL Hash Preview */}
        <div
          data-testid="share-url-preview"
          className="font-mono-tech text-[11px] text-[#4A5164] bg-white/80 border border-black/8 rounded-full px-3.5 py-2 truncate mb-3"
        >
          {shareUrl}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="obsidian-pill spring-btn h-12 min-h-[48px] rounded-full text-xs font-extrabold"
          >
            {copied ? `✓ ${t.copied}` : t.copyLink}
          </button>
          <button
            type="button"
            onClick={handleSavePng}
            className="glass-pill spring-btn h-12 min-h-[48px] rounded-full text-xs font-extrabold"
          >
            {savedPng ? `✓ ${t.savedPng}` : t.savePng}
          </button>
        </div>
      </div>
    </div>
  );
};
