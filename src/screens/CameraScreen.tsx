import React, { useEffect, useRef, useState } from 'react';
import { LangCode } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { playButtonTap, playGoldenScan } from '../audio/livingAudio';
import {
  PreparedSketchImage,
  prepareSketchImage,
  prepareVideoFrame,
} from '../utils/imagePrep';

interface CameraScreenProps {
  lang: LangCode;
  initialPhoto?: string | null;
  onCancel: () => void;
  onConfirmPhoto: (photoDataUrl: string, isCatTest: boolean) => void;
}

export const CameraScreen: React.FC<CameraScreenProps> = ({
  lang,
  initialPhoto = null,
  onCancel,
  onConfirmPhoto,
}) => {
  const t = COPY[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [liveCamera, setLiveCamera] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [autoCrop, setAutoCrop] = useState(true);
  const [simDark, setSimDark] = useState(false);
  const [catTest, setCatTest] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>(
    initialPhoto || './art/sample-ramp-paper.webp',
  );
  const [captured, setCaptured] = useState(Boolean(initialPhoto));
  const [quality, setQuality] = useState<PreparedSketchImage | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    if (initialPhoto) return;
    let stream: MediaStream | null = null;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            void videoRef.current.play().catch(() => undefined);
          }
          setLiveCamera(true);
        })
        .catch(() => {
          setLiveCamera(false);
        });
    }
    return () => {
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [initialPhoto]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    playButtonTap();
    setPreparing(true);
    try {
      const prepared = await prepareSketchImage(file, { maxDim: 896, quality: 0.82 });
      setPreviewUrl(prepared.dataUrl);
      setQuality(prepared);
      setCaptured(true);
      setCatTest(false);
      setSimDark(false);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
          setCaptured(true);
          setCatTest(false);
          setSimDark(false);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setPreparing(false);
    }
  };

  const handleShutter = async () => {
    playButtonTap();
    setPreparing(true);
    try {
      if (liveCamera && videoRef.current) {
        const frame = prepareVideoFrame(videoRef.current, 896, 0.82);
        if (frame) {
          setPreviewUrl(frame.dataUrl);
          setQuality(frame);
        }
      } else {
        const prepared = await prepareSketchImage(
          catTest ? './art/error-cat-doodle.webp' : previewUrl,
          { maxDim: 896, quality: 0.82 },
        );
        setPreviewUrl(prepared.dataUrl);
        setQuality(prepared);
      }
    } catch {
      // keep existing preview
    } finally {
      setPreparing(false);
      setCaptured(true);
    }
  };

  const warnDark = simDark || Boolean(quality?.isDark);
  const warnBlur = !warnDark && Boolean(quality?.isBlurry);
  const bracketColor = warnDark || warnBlur ? '#F59E0B' : '#10B981';

  const statusText = preparing
    ? lang === 'ID'
      ? 'Memeriksa terang & ketajaman...'
      : 'Checking lighting & sharpness...'
    : warnDark
      ? `☀ ${t.camDark}`
      : warnBlur
        ? `◎ ${t.camBlurry}`
        : quality
          ? `✓ ${t.camReady} · ${quality.width}×${quality.height} (${quality.sizeKB} KB)`
          : `✓ ${t.camReady}`;

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#141720]">
      {/* Camera Video or Crisp Sunlit Desk Preview */}
      {liveCamera && !captured ? (
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: simDark ? 'brightness(0.55)' : flashOn ? 'brightness(1.18)' : 'none' }}
        />
      ) : (
        <img
          src={catTest ? './art/error-cat-doodle.webp' : previewUrl}
          alt="Paper preview"
          className="absolute inset-0 h-full w-full object-cover transition-all duration-300"
          style={{
            filter: simDark ? 'brightness(0.55) contrast(0.95)' : flashOn ? 'brightness(1.14)' : 'none',
            background: catTest ? '#FFEDE5' : undefined,
            objectFit: catTest ? 'contain' : 'cover',
          }}
        />
      )}

      {/* Subtle Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(17,19,26,0.42) 100%)',
        }}
      />

      {/* Glowing Auto-Detect Corner Brackets */}
      {autoCrop && (
        <div className="pointer-events-none absolute inset-x-6 sm:inset-x-24 inset-y-24 sm:inset-y-28 z-10">
          <div
            className="absolute top-0 left-0 h-10 w-10 rounded-tl-2xl border-t-4 border-l-4 transition-colors"
            style={{ borderColor: bracketColor, filter: `drop-shadow(0 0 10px ${bracketColor})` }}
          />
          <div
            className="absolute top-0 right-0 h-10 w-10 rounded-tr-2xl border-t-4 border-r-4 transition-colors"
            style={{ borderColor: bracketColor, filter: `drop-shadow(0 0 10px ${bracketColor})` }}
          />
          <div
            className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-2xl border-b-4 border-l-4 transition-colors"
            style={{ borderColor: bracketColor, filter: `drop-shadow(0 0 10px ${bracketColor})` }}
          />
          <div
            className="absolute bottom-0 right-0 h-10 w-10 rounded-br-2xl border-b-4 border-r-4 transition-colors"
            style={{ borderColor: bracketColor, filter: `drop-shadow(0 0 10px ${bracketColor})` }}
          />
        </div>
      )}

      {/* Top Glass Controls + Quality Check Pill */}
      <div className="relative z-20 flex flex-col items-center gap-2.5 px-3 sm:px-5 pt-safe">
        <div className="flex w-full max-w-4xl items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onCancel();
            }}
            className="glass-pill spring-btn inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold"
          >
            ✕ {t.close}
          </button>

          <button
            type="button"
            onClick={() => {
              playButtonTap();
              setAutoCrop((v) => !v);
            }}
            className="glass-pill spring-btn inline-flex h-11 min-h-[44px] items-center rounded-full px-3.5 text-[11px] font-bold"
          >
            {autoCrop ? t.autoCropOn : t.autoCropOff}
          </button>
        </div>

        {/* Single Floating Quality Status Pill */}
        <div
          data-testid="camera-quality-pill"
          className={`anim-pop-spring rounded-full px-4 py-1.5 text-xs font-extrabold shadow-lg backdrop-blur-md border text-center ${
            warnDark || warnBlur
              ? 'bg-[#FFF6DB]/92 border-[#F59E0B]/50 text-[#9A5504]'
              : 'bg-[#E2FAF0]/92 border-[#10B981]/50 text-[#056648]'
          }`}
        >
          {statusText}
        </div>
      </div>

      {/* Center Hidden File Input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />

      {/* Bottom Camera Action Dock */}
      <div className="relative z-20 mt-auto flex flex-col items-center gap-2.5 px-4 pb-safe mb-2">
        {/* Quick Phase-2 Tester Chips */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              setSimDark((v) => !v);
            }}
            className="glass-pill spring-btn h-9 rounded-full px-3 text-[11px] font-bold"
          >
            {simDark ? t.camSimulateLight : t.camSimulateDark}
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              setCatTest((v) => !v);
              setCaptured(true);
            }}
            className={`spring-btn h-9 rounded-full px-3 text-[11px] font-bold border ${
              catTest
                ? 'bg-[#FF5A36] text-white border-[#FF5A36]'
                : 'glass-pill text-[#C93514]'
            }`}
          >
            {t.camTestCat}
          </button>
        </div>

        {!captured ? (
          <div className="flex w-full max-w-sm items-center justify-around rounded-full bg-[#11131A]/55 backdrop-blur-xl border border-white/25 px-4 py-2.5">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                fileRef.current?.click();
              }}
              className="spring-btn h-11 min-w-[58px] rounded-full text-xs font-bold text-white"
            >
              {t.gallery}
            </button>
            <button
              type="button"
              onClick={handleShutter}
              aria-label="Capture photo"
              className="spring-btn flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-white p-1"
            >
              <span className="h-full w-full rounded-full bg-white" />
            </button>
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                setFlashOn((v) => !v);
              }}
              className={`spring-btn h-11 min-w-[58px] rounded-full text-xs font-bold ${
                flashOn ? 'text-[#FBBF24]' : 'text-white'
              }`}
            >
              {t.flash}
            </button>
          </div>
        ) : (
          <div className="glass-dock anim-pop-spring flex items-center gap-2 rounded-full p-2">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                setCaptured(false);
                setCatTest(false);
                setQuality(null);
                setPreviewUrl('./art/sample-ramp-paper.webp');
              }}
              className="glass-pill spring-btn h-12 min-h-[48px] rounded-full px-4 text-xs font-extrabold shadow-none"
            >
              {t.retake}
            </button>
            <button
              type="button"
              disabled={preparing}
              onClick={async () => {
                playGoldenScan();
                const targetUrl = catTest ? './art/error-cat-doodle.webp' : previewUrl;
                if (targetUrl.startsWith('data:image/')) {
                  onConfirmPhoto(targetUrl, catTest);
                  return;
                }
                setPreparing(true);
                try {
                  const prepared = await prepareSketchImage(targetUrl, { maxDim: 896, quality: 0.82 });
                  onConfirmPhoto(prepared.dataUrl, catTest);
                } catch {
                  onConfirmPhoto(targetUrl, catTest);
                } finally {
                  setPreparing(false);
                }
              }}
              className="obsidian-pill spring-btn h-12 min-h-[48px] rounded-full px-5 text-xs sm:text-sm font-extrabold disabled:opacity-60"
            >
              ✦ {t.bringToLife}
            </button>
          </div>
        )}

        {!liveCamera && !captured && (
          <div className="rounded-full bg-black/45 px-3 py-1 text-[10px] font-medium text-white/90">
            {t.camFallbackNote}
          </div>
        )}
      </div>
    </div>
  );
};
