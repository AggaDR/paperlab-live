import { useEffect, useRef, useState } from 'react';
import { SAMPLE_LIST } from '../data/sampleSketches';
import type { SimulationDomain } from '../types/simulation';

interface ScanSketchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSample: (domain: SimulationDomain) => void;
}

export function ScanSketchModal({ isOpen, onClose, onSelectSample }: ScanSketchModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F242D]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-modal-title"
      data-testid="scan-sketch-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sketch-card relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-md border border-[#1F242D] bg-[#FFF3D6] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#9E6700]">
              Phase 2 Vision Ready
            </span>
            <h2
              id="scan-modal-title"
              className="mt-1.5 font-display text-2xl font-bold text-[#1F242D]"
            >
              Scan a Paper Sketch
            </h2>
            <p className="mt-1 text-sm text-[#525B6B]">
              Snap or upload a notebook drawing. Live Gemini Vision parsing connects in Phase 2 via{' '}
              <code className="rounded bg-[#F5EFE2] px-1.5 py-0.5 font-mono text-xs text-[#1F242D]">
                /api/analyze-sketch
              </code>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close scan sketch modal"
            data-testid="close-scan-modal-btn"
            className="tactile-btn btn-paper h-11 w-11 shrink-0 px-0 text-lg"
          >
            ✕
          </button>
        </div>

        {/* Upload / Camera Dropzone */}
        <div
          className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1F242D] bg-[#FFFDF7] p-5 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files[0]);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {previewUrl ? (
            <div className="flex w-full flex-col items-center gap-3">
              <img
                src={previewUrl}
                alt="Uploaded student sketch preview"
                className="max-h-44 rounded-xl border-2 border-[#1F242D] object-contain"
              />
              <div className="flex flex-col items-center gap-1">
                <span className="font-mono text-xs font-bold text-[#158A54]">
                  Ready for Phase 2: {fileName}
                </span>
                <p className="text-xs text-[#525B6B]">
                  Pick one of the validated sample sketches below to run right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="tactile-btn btn-paper px-3.5 text-xs"
              >
                Choose Another Photo
              </button>
            </div>
          ) : (
            <>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#1F242D] bg-[#FFE4A3] text-2xl">
                📷
              </div>
              <p className="font-display text-base font-bold text-[#1F242D]">
                Drop a notebook photo or use camera
              </p>
              <p className="mt-0.5 text-xs text-[#646D7D]">
                PNG, JPG, or WebP from your phone or desk scanner
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="tactile-btn btn-sky mt-3 px-4 text-sm"
              >
                Select Photo
              </button>
            </>
          )}
        </div>

        {/* Instant Quick-Load Sample Buttons */}
        <div className="mt-5">
          <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#646D7D]">
            Or load an instant interactive sketch
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {SAMPLE_LIST.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  onSelectSample(sample.domain);
                  onClose();
                }}
                className="tactile-btn btn-amber flex-col gap-0.5 py-2.5 text-center"
              >
                <span className="text-lg" aria-hidden="true">
                  {sample.emoji}
                </span>
                <span className="text-xs font-bold leading-tight">{sample.code}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
