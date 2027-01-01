import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  GradeMode,
  LabParams,
  LangCode,
  PipPose,
  SampleScenario,
} from '../types/simulation';
import { COPY } from '../i18n/copy';
import { TopGlassBar } from '../components/TopGlassBar';
import { PipRig } from '../components/PipRig';
import {
  LiveSimSnapshot,
  SimCanvasHandle,
  SimulationCanvas,
} from '../components/SimulationCanvas';
import {
  playButtonTap,
  playGlassClink,
  playPipOops,
  playSuccessChime,
  playWaterSplash,
} from '../audio/livingAudio';
import { fetchSocraticHintViaApi } from '../services/paperlabApi';

interface LabScreenProps {
  sample: SampleScenario;
  grade: GradeMode;
  lang: LangCode;
  muted: boolean;
  params: LabParams;
  running: boolean;
  canUndo: boolean;
  sleepy: boolean;
  paperImage: string;
  onGoHome: () => void;
  onChangeGrade: (g: GradeMode) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onUpdateParams: (patch: Partial<LabParams>, recordUndo?: boolean) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onUndo: () => void;
  onOpenGallery: () => void;
  onOpenShare: () => void;
  onOpenBehindScene: () => void;
  onScanNew: () => void;
}

type SliderTarget = 'ramp' | 'launcher' | 'mass' | 'water' | 'optics' | null;

export const LabScreen: React.FC<LabScreenProps> = ({
  sample,
  grade,
  lang,
  muted,
  params,
  running,
  canUndo,
  sleepy,
  paperImage,
  onGoHome,
  onChangeGrade,
  onToggleLang,
  onToggleMute,
  onUpdateParams,
  onToggleRun,
  onReset,
  onUndo,
  onOpenGallery,
  onOpenShare,
  onOpenBehindScene,
  onScanNew,
}) => {
  const t = COPY[lang];
  const simRef = useRef<SimCanvasHandle>(null);
  const hintReqIdRef = useRef(0);
  const [compareActive, setCompareActive] = useState(false);
  const [activeSlider, setActiveSlider] = useState<SliderTarget>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [liveHint, setLiveHint] = useState<string | null>(null);
  const [hintLiveGemini, setHintLiveGemini] = useState(false);
  const [pipPose, setPipPose] = useState<PipPose>('curious');
  const [pipBubble, setPipBubble] = useState<string | null>(null);
  const [snap, setSnap] = useState<LiveSimSnapshot>({
    equationText: '',
    rainbowVisible: false,
    eggFloating: false,
    rhoWater: 1.0,
    outcome: 'idle',
    focusNorm: { x: 0, y: 0 },
  });

  // Reset contextual slider & hint on sample change
  useEffect(() => {
    hintReqIdRef.current += 1;
    setActiveSlider(null);
    setHintOpen(false);
    setHintLoading(false);
    setLiveHint(null);
    setHintLiveGemini(false);
    setPipPose('curious');
    setPipBubble(null);
  }, [sample.id]);

  const requestHint = useCallback(async () => {
    const reqId = hintReqIdRef.current + 1;
    hintReqIdRef.current = reqId;
    setHintLoading(true);
    setPipPose('thinking');
    setHintLiveGemini(false);
    const res = await fetchSocraticHintViaApi({
      sample,
      grade,
      lang,
      params,
      outcome: snap.outcome,
    });
    if (hintReqIdRef.current !== reqId) return;
    setHintLoading(false);
    setLiveHint(res.hint);
    setHintLiveGemini(res.liveGemini);
    setPipBubble(res.hint);
  }, [sample, grade, lang, params, snap.outcome]);

  // Refresh open hint cleanly when grade or lang switches
  useEffect(() => {
    if (!hintOpen) return;
    void requestHint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, lang]);

  // Rainbow starry reaction for Pip
  useEffect(() => {
    if (sample.engine === 'optics' && snap.rainbowVisible && pipPose === 'curious') {
      setPipBubble(t.pipRainbow);
      const id = window.setTimeout(() => setPipBubble(null), 2200);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [sample.engine, snap.rainbowVisible, pipPose, t.pipRainbow]);

  const handleObjectTap = useCallback(
    (hitboxId: string) => {
      playButtonTap();
      if (hitboxId === 'ramp' || hitboxId === 'seesaw') setActiveSlider('ramp');
      else if (hitboxId === 'launcher') setActiveSlider('launcher');
      else if (hitboxId === 'leftMass' || hitboxId === 'rightMass') setActiveSlider('mass');
      else if (hitboxId === 'egg' || hitboxId === 'water' || hitboxId === 'wood') {
        playWaterSplash();
        setActiveSlider('water');
      } else if (hitboxId === 'mirror' || hitboxId === 'prism') {
        playGlassClink();
        setActiveSlider('optics');
      }
    },
    [],
  );

  const handleSimEvent = useCallback(
    (evt: 'hit' | 'miss' | 'egg-float' | 'optics-hit') => {
      if (evt === 'hit' || evt === 'egg-float' || evt === 'optics-hit') {
        playSuccessChime();
        setPipPose('celebrating');
        setPipBubble(t.pipSuccess);
      } else {
        playPipOops();
        setPipPose('shocked');
        setPipBubble(t.pipOops);
      }
    },
    [t.pipOops, t.pipSuccess],
  );

  const handleAddSalt = () => {
    playWaterSplash();
    simRef.current?.spawnSaltSplash();
    const next = Math.min(0.24, Number((params.salinity + 0.04).toFixed(2)));
    onUpdateParams({ salinity: next }, true);
  };

  const handleReset = () => {
    playButtonTap();
    hintReqIdRef.current += 1;
    simRef.current?.reset();
    setPipPose('curious');
    setPipBubble(null);
    setHintOpen(false);
    setHintLoading(false);
    setLiveHint(null);
    setHintLiveGemini(false);
    onReset();
  };

  const handleHint = () => {
    playButtonTap();
    if (hintOpen) {
      hintReqIdRef.current += 1;
      setHintOpen(false);
      setHintLoading(false);
      setLiveHint(null);
      setHintLiveGemini(false);
      setPipPose('curious');
      setPipBubble(null);
      return;
    }
    setHintOpen(true);
    void requestHint();
  };

  const stageBg =
    sample.engine === 'buoyancy'
      ? 'linear-gradient(178deg, #D8F1FF 0%, #EDF8FF 52%, #F9FCFF 100%)'
      : sample.engine === 'optics'
        ? 'linear-gradient(178deg, #E6DFFF 0%, #F2EEFF 52%, #FBF9FF 100%)'
        : 'linear-gradient(178deg, #FFF7EA 0%, #F5FBF6 52%, #E6F7F0 100%)';

  const densityLabel = (1 + params.salinity).toFixed(2);
  const bubbleText = hintOpen
    ? hintLoading
      ? t.hintLoading
      : liveHint || sample.hints[grade][lang]
    : pipBubble;

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden anim-bloom"
      style={{ background: stageBg }}
    >
      <TopGlassBar
        variant="lab"
        grade={grade}
        lang={lang}
        muted={muted}
        onGoHome={onGoHome}
        onChangeGrade={onChangeGrade}
        onToggleLang={onToggleLang}
        onToggleMute={onToggleMute}
        onHoldCompareChange={setCompareActive}
        onOpenBehindScene={onOpenBehindScene}
        onOpenShare={onOpenShare}
        onScanNew={onScanNew}
      />

      {/* Full-Stage Diorama Canvas (>=74% viewport height on mobile!) */}
      <main className="relative flex-1 min-h-0 w-full">
        <SimulationCanvas
          ref={simRef}
          sample={sample}
          grade={grade}
          params={params}
          running={running}
          compareActive={compareActive}
          compareImage={paperImage}
          onObjectTap={handleObjectTap}
          onSnapshot={setSnap}
          onEvent={handleSimEvent}
        />

        {/* Top Object-Anchored Mission / Verified Pills */}
        <div className="pointer-events-none absolute top-2 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onOpenGallery();
              }}
              className="ai-pin spring-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold text-[#11131A]"
            >
              <span className="font-mono-tech text-[#FF5A36]">{sample.code}</span>
              <span>{sample.title[lang]}</span>
            </button>

            <span className="ai-pin rounded-full px-2.5 py-1 text-[11px] font-bold text-[#9A5504]">
              {sample.mission[grade][lang]}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {grade === 'SMA' && (
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenBehindScene();
                }}
                className="spring-btn inline-flex items-center gap-1 rounded-full bg-[#E2FAF0]/95 border border-[#10B981]/45 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-[#056648] shadow-sm"
              >
                ✓ {t.verifiedPython}
              </button>
            )}
            {grade === 'SMP' && (
              <span className="ai-pin font-mono-tech rounded-full px-2.5 py-1 text-[10px] font-bold text-[#124EB3]">
                {snap.equationText || sample.subtitle[lang]}
              </span>
            )}
          </div>
        </div>

        {/* SMA Dark Translucent Equation Pill */}
        {grade === 'SMA' && snap.equationText && (
          <div className="pointer-events-none absolute top-14 right-3 z-20 hidden sm:block">
            <div className="rounded-xl bg-[#11131A]/82 backdrop-blur-md px-3.5 py-2 font-mono-tech text-[11px] text-[#A7F3D0] shadow-lg">
              {snap.equationText}
            </div>
          </div>
        )}

        {/* Bottom Unified Non-Overlapping Control Stack (Pip + Hint, Contextual Slider/Pills, Liquid Dock) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3 pb-3 pb-safe">
          {/* Desktop PipRig anchored cleanly bottom-left, Mobile PipRig integrated cleanly above pills */}
          <div className="pointer-events-none flex w-full items-end justify-start sm:fixed sm:bottom-5 sm:left-5 sm:w-auto sm:z-30 gap-2">
            <div className="pointer-events-auto shrink-0">
              <PipRig
                pose={pipPose}
                size={76}
                gaze={snap.focusNorm}
                sleepy={sleepy && !running}
                starryEyes={sample.engine === 'optics' && snap.rainbowVisible}
                blushBoost={snap.outcome === 'hit' || snap.eggFloating}
                onTap={() => {
                  setPipBubble(t.pipGiggle);
                  window.setTimeout(() => setPipBubble(null), 1600);
                }}
                ariaLabel={t.tapPipHint}
              />
            </div>
            {bubbleText && (
              <div
                data-testid="pip-bubble"
                className="glass-sheet anim-pop-spring pointer-events-auto mb-2 max-w-[240px] sm:max-w-[260px] rounded-2xl px-3 py-2 text-[11px] sm:text-xs font-semibold leading-snug text-[#1E2432]"
              >
                <div>{bubbleText}</div>
                {hintOpen && !hintLoading && hintLiveGemini && (
                  <div className="mt-1 font-mono-tech text-[9px] font-bold text-[#056648]">
                    ✦ gemini-3.5-flash-lite
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tap-to-Pop Contextual Floating Slider */}
          {activeSlider && (
            <div className="glass-sheet anim-pop-spring pointer-events-auto w-full max-w-md rounded-2xl px-4 py-2.5 flex flex-col gap-2">
              {activeSlider === 'ramp' && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-extrabold whitespace-nowrap">
                    {lang === 'ID' ? 'Sudut Lereng' : 'Ramp Angle'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={50}
                    step={1}
                    value={params.rampAngle}
                    onChange={(e) => onUpdateParams({ rampAngle: Number(e.target.value) }, false)}
                    className="studio-slider"
                    aria-label="Ramp angle"
                  />
                  <span className="font-mono-tech text-xs font-extrabold text-[#C93514] min-w-[34px] text-right">
                    {params.rampAngle}°
                  </span>
                </div>
              )}

              {activeSlider === 'launcher' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Sudut' : 'Angle'}</span>
                    <input
                      type="range"
                      min={15}
                      max={75}
                      step={1}
                      value={params.launchAngle}
                      onChange={(e) => onUpdateParams({ launchAngle: Number(e.target.value) }, false)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold text-[#C93514] w-9 text-right">
                      {params.launchAngle}°
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Cepat' : 'Speed'}</span>
                    <input
                      type="range"
                      min={8}
                      max={20}
                      step={0.5}
                      value={params.launchSpeed}
                      onChange={(e) => onUpdateParams({ launchSpeed: Number(e.target.value) }, false)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold text-[#124EB3] w-14 text-right">
                      {params.launchSpeed} m/s
                    </span>
                  </div>
                </div>
              )}

              {activeSlider === 'mass' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Kiri' : 'Left'}</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={params.leftMass}
                      onChange={(e) => onUpdateParams({ leftMass: Number(e.target.value) }, true)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold w-10 text-right">{params.leftMass} kg</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Kanan' : 'Right'}</span>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={params.rightMass}
                      onChange={(e) => onUpdateParams({ rightMass: Number(e.target.value) }, true)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold w-10 text-right">{params.rightMass} kg</span>
                  </div>
                </div>
              )}

              {activeSlider === 'water' && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-extrabold whitespace-nowrap">
                    {params.waterObjMode === 'egg-salt'
                      ? lang === 'ID'
                        ? 'Kadar Garam'
                        : 'Salt Level'
                      : lang === 'ID'
                        ? 'Massa Jenis'
                        : 'Density'}
                  </span>
                  <input
                    type="range"
                    min={params.waterObjMode === 'egg-salt' ? 0 : 0.35}
                    max={params.waterObjMode === 'egg-salt' ? 0.24 : 2.2}
                    step={0.01}
                    value={params.waterObjMode === 'egg-salt' ? params.salinity : params.objectDensity}
                    onChange={(e) =>
                      params.waterObjMode === 'egg-salt'
                        ? onUpdateParams({ salinity: Number(e.target.value) }, false)
                        : onUpdateParams({ objectDensity: Number(e.target.value) }, false)
                    }
                    className="studio-slider"
                  />
                  <span className="font-mono-tech text-xs font-extrabold text-[#124EB3] whitespace-nowrap">
                    {params.waterObjMode === 'egg-salt'
                      ? `${densityLabel} g/cm³`
                      : `${params.objectDensity.toFixed(2)}`}
                  </span>
                </div>
              )}

              {activeSlider === 'optics' && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Cermin' : 'Mirror'}</span>
                    <input
                      type="range"
                      min={20}
                      max={62}
                      step={1}
                      value={params.mirrorAngle}
                      onChange={(e) => onUpdateParams({ mirrorAngle: Number(e.target.value) }, false)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold text-[#5627B5] w-9 text-right">
                      {params.mirrorAngle}°
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold w-16">{lang === 'ID' ? 'Prisma' : 'Prism'}</span>
                    <input
                      type="range"
                      min={15}
                      max={65}
                      step={1}
                      value={params.prismAngle}
                      onChange={(e) => onUpdateParams({ prismAngle: Number(e.target.value) }, false)}
                      className="studio-slider"
                    />
                    <span className="font-mono-tech text-xs font-extrabold text-[#5627B5] w-9 text-right">
                      {params.prismAngle}°
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Contextual Engine Pill Row */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            {sample.engine === 'buoyancy' && (
              <>
                <button
                  type="button"
                  onClick={handleAddSalt}
                  className="obsidian-pill spring-btn h-11 min-h-[44px] rounded-full px-4 text-xs font-extrabold"
                >
                  {t.addSalt}
                </button>
                <span className="glass-pill font-mono-tech h-11 min-h-[44px] inline-flex items-center rounded-full px-3 text-[11px] font-bold text-[#124EB3]">
                  ρ = {densityLabel} · {snap.eggFloating ? (lang === 'ID' ? 'Mengapung!' : 'Floating!') : (lang === 'ID' ? 'Di dasar' : 'Sunk')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    onUpdateParams(
                      { waterObjMode: params.waterObjMode === 'egg-salt' ? 'blocks' : 'egg-salt' },
                      true,
                    );
                  }}
                  className="glass-pill spring-btn h-11 min-h-[44px] rounded-full px-3 text-[11px] font-bold"
                >
                  {t.switchWaterDemo}
                </button>
              </>
            )}

            {sample.engine === 'optics' && (
              <>
                <button
                  type="button"
                  onClick={() => handleObjectTap('prism')}
                  className="obsidian-pill spring-btn h-11 min-h-[44px] rounded-full px-4 text-xs font-extrabold"
                >
                  {lang === 'ID' ? 'Putar Prisma' : 'Rotate Prism'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playGlassClink();
                    onUpdateParams({ showNormal: !params.showNormal }, true);
                  }}
                  className={`spring-btn h-11 min-h-[44px] rounded-full px-3.5 text-xs font-bold border ${
                    params.showNormal ? 'bg-[#7C3AED] text-white border-[#7C3AED]' : 'glass-pill text-[#5627B5]'
                  }`}
                >
                  {t.toggleNormal}
                </button>
              </>
            )}

            {sample.engine === 'mechanics' && !activeSlider && (
              <button
                type="button"
                onClick={() =>
                  handleObjectTap(
                    sample.mechanicsVariant === 'parabola'
                      ? 'launcher'
                      : sample.mechanicsVariant === 'pulley'
                        ? 'leftMass'
                        : 'ramp',
                  )
                }
                className="glass-pill spring-btn h-10 rounded-full px-3.5 text-[11px] font-bold text-[#464D5E]"
              >
                {t.tapObjectPrompt}
              </button>
            )}
          </div>

          {/* Oriel-Inspired Floating Liquid Glass Bottom Dock */}
          <div className="pointer-events-auto glass-dock flex items-center gap-2 sm:gap-3 rounded-full px-2.5 py-2">
            <button
              type="button"
              onClick={handleReset}
              className="glass-pill spring-btn h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shadow-none"
              aria-label={t.reset}
              title={t.reset}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onUndo();
              }}
              disabled={!canUndo}
              className={`glass-pill spring-btn h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shadow-none ${
                canUndo ? '' : 'opacity-40 cursor-not-allowed'
              }`}
              aria-label={t.undo}
              title={t.undo}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 14L4 9l5-5" />
                <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onToggleRun();
              }}
              className="obsidian-pill spring-btn h-13 w-13 min-h-[52px] min-w-[52px] rounded-full flex items-center justify-center"
              aria-label={running ? t.pause : t.run}
              title={running ? t.pause : t.run}
            >
              {running ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1.2" />
                  <rect x="14" y="4" width="4" height="16" rx="1.2" />
                </svg>
              ) : (
                <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="7 4 21 12 7 20 7 4" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={handleHint}
              className={`spring-btn h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center ${
                hintOpen ? 'bg-[#F59E0B] text-white shadow-md' : 'glass-pill text-[#9A5504] shadow-none'
              }`}
              aria-label={t.hint}
              title={t.hint}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18h6" />
                <path d="M10 22h4" />
                <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z" />
              </svg>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
