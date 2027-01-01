import { useCallback, useEffect, useRef, useState } from 'react';
import {
  decodeLabHash,
  GradeMode,
  LabParams,
  LangCode,
  SampleScenario,
  sanitizeParams,
  ScreenId,
} from './types/simulation';
import { getSampleById, SAMPLES } from './data/samples';
import { isMuted, playButtonTap, setMuted } from './audio/livingAudio';
import { prepareSketchImage } from './utils/imagePrep';
import { analyzeSketchViaApi } from './services/paperlabApi';
import { HomeScreen } from './screens/HomeScreen';
import { CameraScreen } from './screens/CameraScreen';
import { TransformScreen } from './screens/TransformScreen';
import { LabScreen } from './screens/LabScreen';
import { ErrorScreen } from './screens/ErrorScreen';
import { GalleryModal } from './components/GalleryModal';
import { ShareModal } from './components/ShareModal';
import { BehindSceneDrawer } from './components/BehindSceneDrawer';

export function App() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [grade, setGrade] = useState<GradeMode>('SMP');
  const [lang, setLang] = useState<LangCode>('ID');
  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const [sample, setSample] = useState<SampleScenario>(SAMPLES[0]);
  const [params, setParams] = useState<LabParams>(SAMPLES[0].defaultParams);
  const [undoStack, setUndoStack] = useState<LabParams[]>([]);
  const [running, setRunning] = useState(false);
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const [pendingError, setPendingError] = useState(false);
  const [errorReason, setErrorReason] = useState<string | null>(null);
  const [waitingForApi, setWaitingForApi] = useState(false);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [behindOpen, setBehindOpen] = useState(false);

  const analyzeAbortRef = useRef<AbortController | null>(null);
  const pendingResultRef = useRef<{ isError: boolean; reason: string | null; scenario: SampleScenario | null }>({
    isError: false,
    reason: null,
    scenario: null,
  });

  // Living UI: global idle sleepy yawn (>15s) & pointer gaze for Home Pip
  const [sleepy, setSleepy] = useState(false);
  const [pointerGaze, setPointerGaze] = useState({ x: 0, y: 0 });
  const idleTimerRef = useRef<number>(0);

  // Restore shared simulation from #lab=... URL hash on boot (0 DB!)
  useEffect(() => {
    const decoded = decodeLabHash(window.location.hash);
    if (decoded) {
      let target = getSampleById(decoded.sampleId);
      if (decoded.customEngine) {
        const fallbackBase = getSampleById(
          decoded.customEngine === 'buoyancy'
            ? '04-egg-saltwater'
            : decoded.customEngine === 'optics'
              ? '05-optics-prism'
              : decoded.customMechanicsVariant === 'parabola'
                ? '02-parabola-guess'
                : decoded.customMechanicsVariant === 'pulley'
                  ? '03-pulley-analytic'
                  : '01-ramp-seesaw',
        );
        target = {
          ...fallbackBase,
          id: decoded.sampleId,
          engine: decoded.customEngine,
          mechanicsVariant: decoded.customMechanicsVariant ?? fallbackBase.mechanicsVariant,
          buoyancyVariant: decoded.customBuoyancyVariant ?? fallbackBase.buoyancyVariant,
          title: decoded.customTitle
            ? { ID: decoded.customTitle, EN: decoded.customTitle }
            : fallbackBase.title,
        };
      }
      setSample(target);
      setGrade(decoded.grade);
      setLang(decoded.lang);
      setParams(sanitizeParams(decoded.params, target.defaultParams));
      setScreen('lab');
    }
  }, []);

  // Track idle time (>15s triggers Pip sleepy yawn) and pointer tracking on Home
  useEffect(() => {
    const wake = () => {
      setSleepy(false);
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => setSleepy(true), 15000);
    };
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setPointerGaze({ x: nx, y: ny });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGalleryOpen(false);
        setShareOpen(false);
        setBehindOpen(false);
      }
    };
    wake();
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playButtonTap();
  }, [muted]);

  const handleSelectSample = useCallback((nextSample: SampleScenario) => {
    analyzeAbortRef.current?.abort();
    setGalleryOpen(false);
    setUploadedPhoto(null);
    setPendingError(false);
    setErrorReason(null);
    setWaitingForApi(false);
    pendingResultRef.current = { isError: false, reason: null, scenario: null };
    setSample({
      ...nextSample,
      behindTheScene: {
        ...nextSample.behindTheScene,
        mode: 'sample-preset',
      },
    });
    setParams(nextSample.defaultParams);
    setUndoStack([]);
    setRunning(false);
    setScreen('transform');
  }, []);

  const handleConfirmPhoto = useCallback(
    (photoUrl: string, isCatTest: boolean) => {
      analyzeAbortRef.current?.abort();
      const controller = new AbortController();
      analyzeAbortRef.current = controller;

      setUploadedPhoto(photoUrl);
      setPendingError(isCatTest);
      setErrorReason(null);
      setRunning(false);
      setWaitingForApi(true);
      pendingResultRef.current = { isError: isCatTest, reason: null, scenario: null };
      setScreen('transform');

      void (async () => {
        let compressedUrl = photoUrl;
        if (!photoUrl.startsWith('data:image/')) {
          try {
            const prepared = await prepareSketchImage(photoUrl, { maxDim: 896, quality: 0.82 });
            compressedUrl = prepared.dataUrl;
            if (!controller.signal.aborted) {
              setUploadedPhoto(compressedUrl);
            }
          } catch {
            compressedUrl = photoUrl;
          }
        }

        try {
          const outcome = await analyzeSketchViaApi(compressedUrl, {
            lang,
            grade,
            isCatTest,
            signal: controller.signal,
          });
          if (controller.signal.aborted) return;

          if (outcome.outcome === 'out_of_scope') {
            pendingResultRef.current = {
              isError: true,
              reason: outcome.reason,
              scenario: null,
            };
            setPendingError(true);
            setErrorReason(outcome.reason);
          } else {
            pendingResultRef.current = {
              isError: false,
              reason: null,
              scenario: outcome.scenario,
            };
            setPendingError(false);
            setErrorReason(null);
            setSample(outcome.scenario);
            setParams(outcome.scenario.defaultParams);
            setUndoStack([]);
          }
        } catch {
          // Aborted or failed: let pendingResultRef fall back safely
        } finally {
          if (!controller.signal.aborted) {
            setWaitingForApi(false);
          }
        }
      })();
    },
    [grade, lang],
  );

  const handleTransformComplete = useCallback(() => {
    const res = pendingResultRef.current;
    if (res.isError || pendingError) {
      setPendingError(false);
      setScreen('error');
    } else {
      setScreen('lab');
    }
  }, [pendingError]);

  const handleUpdateParams = useCallback((patch: Partial<LabParams>, recordUndo = false) => {
    setParams((prev) => {
      if (recordUndo) {
        setUndoStack((st) => [...st.slice(-14), prev]);
      }
      return { ...prev, ...patch };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((st) => {
      if (st.length === 0) return st;
      const last = st[st.length - 1];
      setParams(last);
      return st.slice(0, -1);
    });
  }, []);

  const handleReset = useCallback(() => {
    setRunning(false);
    setUndoStack([]);
    setParams(sample.defaultParams);
  }, [sample.defaultParams]);

  const activePaperImage = uploadedPhoto || sample.paperImage;

  return (
    <div className="h-[100dvh] w-full overflow-hidden">
      {screen === 'home' && (
        <HomeScreen
          grade={grade}
          lang={lang}
          muted={muted}
          sleepy={sleepy}
          gaze={pointerGaze}
          onChangeGrade={setGrade}
          onToggleLang={() => setLang((l) => (l === 'ID' ? 'EN' : 'ID'))}
          onToggleMute={handleToggleMute}
          onOpenCamera={() => setScreen('camera')}
          onOpenGallery={() => setGalleryOpen(true)}
          onDropImage={(url) => handleConfirmPhoto(url, false)}
        />
      )}

      {screen === 'camera' && (
        <CameraScreen
          lang={lang}
          onCancel={() => setScreen('home')}
          onConfirmPhoto={handleConfirmPhoto}
        />
      )}

      {screen === 'transform' && (
        <TransformScreen
          lang={lang}
          paperImage={activePaperImage}
          waitingForApi={waitingForApi}
          onCancel={() => {
            analyzeAbortRef.current?.abort();
            setWaitingForApi(false);
            setScreen('camera');
          }}
          onOpenBehindScene={() => setBehindOpen(true)}
          onComplete={handleTransformComplete}
        />
      )}

      {screen === 'lab' && (
        <LabScreen
          sample={sample}
          grade={grade}
          lang={lang}
          muted={muted}
          params={params}
          running={running}
          canUndo={undoStack.length > 0}
          sleepy={sleepy}
          paperImage={activePaperImage}
          onGoHome={() => {
            setRunning(false);
            setScreen('home');
          }}
          onChangeGrade={setGrade}
          onToggleLang={() => setLang((l) => (l === 'ID' ? 'EN' : 'ID'))}
          onToggleMute={handleToggleMute}
          onUpdateParams={handleUpdateParams}
          onToggleRun={() => setRunning((r) => !r)}
          onReset={handleReset}
          onUndo={handleUndo}
          onOpenGallery={() => setGalleryOpen(true)}
          onOpenShare={() => setShareOpen(true)}
          onOpenBehindScene={() => setBehindOpen(true)}
          onScanNew={() => {
            setRunning(false);
            setScreen('camera');
          }}
        />
      )}

      {screen === 'error' && (
        <ErrorScreen
          lang={lang}
          reason={errorReason}
          onRetake={() => setScreen('camera')}
          onOpenGallery={() => setGalleryOpen(true)}
          onPickTopic={(id) => handleSelectSample(getSampleById(id))}
        />
      )}

      <GalleryModal
        open={galleryOpen}
        lang={lang}
        onClose={() => setGalleryOpen(false)}
        onSelectSample={handleSelectSample}
      />

      <ShareModal
        open={shareOpen}
        sample={sample}
        grade={grade}
        lang={lang}
        params={params}
        onClose={() => setShareOpen(false)}
      />

      <BehindSceneDrawer
        open={behindOpen}
        sample={sample}
        paperImage={activePaperImage}
        lang={lang}
        onClose={() => setBehindOpen(false)}
      />
    </div>
  );
}

export default App;
