import { useCallback, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { Header } from './components/Header';
import { ScanSketchModal } from './components/ScanSketchModal';
import { SimulationStudioCard } from './components/SimulationStudioCard';
import { SketchPaperCard } from './components/SketchPaperCard';
import { SocraticCompanionBar } from './components/SocraticCompanionBar';
import { SAMPLE_SKETCHES } from './data/sampleSketches';
import type { EngineStateUpdate } from './engines/types';
import type {
  PipMood,
  SimulationDomain,
  SimulationStatus,
  TelemetryPill,
} from './types/simulation';

type MobilePane = 'sketch' | 'sim';

export function App() {
  const [activeDomain, setActiveDomain] = useState<SimulationDomain>('circuit');
  const [mobilePane, setMobilePane] = useState<MobilePane>('sim');
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [pipMood, setPipMood] = useState<PipMood>('curious');
  const [telemetry, setTelemetry] = useState<TelemetryPill[]>([
    { label: '9.0V', tone: 'info' },
    { label: 'BYPASS WIRE PRESENT', tone: 'neutral' },
    { label: '0.0W', tone: 'neutral' },
  ]);
  const [activePinId, setActivePinId] = useState<string | null>(
    SAMPLE_SKETCHES.circuit.pins[0]?.id ?? null,
  );
  const [hasRepairedCurrent, setHasRepairedCurrent] = useState(false);
  const [runNonce, setRunNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [isScanOpen, setIsScanOpen] = useState(false);

  const spec = SAMPLE_SKETCHES[activeDomain];
  const primaryPin = spec.pins[0] ?? null;

  const handleSelectDomain = useCallback((domain: SimulationDomain) => {
    soundEngine.playClick();
    const nextSpec = SAMPLE_SKETCHES[domain];
    setActiveDomain(domain);
    setStatus('idle');
    setPipMood('curious');
    setHasRepairedCurrent(false);
    setActivePinId(nextSpec.pins[0]?.id ?? null);
    setRunNonce(0);
    setResetNonce(0);
    setMobilePane('sim');
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setIsMuted(next);
  }, []);

  const handleRun = useCallback(() => {
    soundEngine.playClick();
    setRunNonce((n) => n + 1);
  }, []);

  const handleReset = useCallback(() => {
    soundEngine.playClick();
    setHasRepairedCurrent(false);
    setResetNonce((n) => n + 1);
  }, []);

  const handleEngineStateChange = useCallback((update: EngineStateUpdate) => {
    setStatus(update.status);
    setPipMood(update.pipMood);
    setTelemetry(update.telemetry);
    if (update.status === 'failed' || update.status === 'fixed') {
      const currentPin = SAMPLE_SKETCHES[activeDomain].pins[0];
      if (currentPin) setActivePinId(currentPin.id);
    }
  }, [activeDomain]);

  const handleUserRepair = useCallback(() => {
    setHasRepairedCurrent(true);
    setPipMood('thinking');
  }, []);

  const handleTogglePin = useCallback((pinId: string) => {
    soundEngine.playClick();
    setActivePinId((prev) => (prev === pinId ? null : pinId));
  }, []);

  const handleJumpToPin = useCallback(() => {
    soundEngine.playClick();
    if (primaryPin) {
      setActivePinId(primaryPin.id);
    }
    setMobilePane('sketch');
  }, [primaryPin]);

  const currentPrompt =
    status === 'fixed'
      ? spec.prompts.fixed
      : status === 'failed'
        ? spec.prompts.failed
        : hasRepairedCurrent || pipMood === 'thinking'
          ? spec.prompts.thinking
          : spec.prompts.idle;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        activeDomain={activeDomain}
        isMuted={isMuted}
        onSelectDomain={handleSelectDomain}
        onToggleMute={handleToggleMute}
        onOpenScanModal={() => {
          soundEngine.playClick();
          setIsScanOpen(true);
        }}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-3 pb-28 pt-3 sm:px-5 sm:pb-24 lg:px-6 lg:pt-4">
        {/* Mobile 2-Tab Segmented Toggle + Compact Pin Jump Badge (< 1024px) */}
        <div className="mb-2.5 flex items-center gap-2 lg:hidden">
          <div
            className="grid flex-1 grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#1F242D] bg-[#F5EFE2] p-1"
            role="tablist"
            aria-label="Workspace view toggle"
          >
            <button
              type="button"
              role="tab"
              data-testid="mobile-tab-sketch"
              aria-selected={mobilePane === 'sketch'}
              onClick={() => {
                soundEngine.playClick();
                setMobilePane('sketch');
              }}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 font-display text-sm font-semibold transition-transform active:translate-y-[1px] ${
                mobilePane === 'sketch'
                  ? 'border-2 border-[#1F242D] bg-white text-[#1F242D] shadow-[0_2px_0_#CFC4AE]'
                  : 'border-2 border-transparent text-[#5B6474]'
              }`}
            >
              <span>Paper Sketch</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="mobile-tab-sim"
              aria-selected={mobilePane === 'sim'}
              onClick={() => {
                soundEngine.playClick();
                setMobilePane('sim');
              }}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 font-display text-sm font-semibold transition-transform active:translate-y-[1px] ${
                mobilePane === 'sim'
                  ? 'border-2 border-[#1F242D] bg-[#FFB82E] text-[#1F242D] shadow-[0_2px_0_#D99100]'
                  : 'border-2 border-transparent text-[#5B6474]'
              }`}
            >
              <span>Live Simulation</span>
            </button>
          </div>

          {primaryPin && (
            <button
              type="button"
              data-testid="mobile-pin-jump"
              onClick={handleJumpToPin}
              className={`tactile-btn shrink-0 px-3 text-xs ${
                status === 'fixed' ? 'btn-mint' : 'btn-coral'
              }`}
              aria-label={`Jump to ${primaryPin.label} on paper sketch`}
            >
              {status === 'fixed' ? '✓ Fixed' : primaryPin.label}
            </button>
          )}
        </div>

        {/* Studio Workspace: 50/50 split on desktop, single focused pane on mobile */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-5">
          <div className={mobilePane === 'sketch' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'}>
            <SketchPaperCard
              spec={spec}
              status={status}
              activePinId={activePinId}
              onTogglePin={handleTogglePin}
            />
          </div>

          <div className={mobilePane === 'sim' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'}>
            <SimulationStudioCard
              spec={spec}
              status={status}
              telemetry={telemetry}
              runNonce={runNonce}
              resetNonce={resetNonce}
              onRun={handleRun}
              onReset={handleReset}
              onStateChange={handleEngineStateChange}
              onUserRepair={handleUserRepair}
            />
          </div>
        </div>

        {/* Subtle footer credit */}
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DAC4] pt-2.5 text-[11px] text-[#6B7383]">
          <span>PaperLab Live · Interactive Studio</span>
          <span className="font-mono font-semibold text-[#525B6B]">Built by AGGADR LABS</span>
        </footer>
      </main>

      <SocraticCompanionBar mood={pipMood} promptText={currentPrompt} />

      <ScanSketchModal
        isOpen={isScanOpen}
        onClose={() => setIsScanOpen(false)}
        onSelectSample={handleSelectDomain}
      />
    </div>
  );
}
