import { CircuitEngine } from '../engines/CircuitEngine';
import { ProjectileEngine } from '../engines/ProjectileEngine';
import { PulleyEngine } from '../engines/PulleyEngine';
import type { EngineStateUpdate } from '../engines/types';
import type { SimulationSpec, SimulationStatus, TelemetryPill } from '../types/simulation';

interface SimulationStudioCardProps {
  spec: SimulationSpec;
  status: SimulationStatus;
  telemetry: TelemetryPill[];
  runNonce: number;
  resetNonce: number;
  onRun: () => void;
  onReset: () => void;
  onStateChange: (update: EngineStateUpdate) => void;
  onUserRepair: () => void;
}

function pillToneClasses(tone: TelemetryPill['tone']): string {
  switch (tone) {
    case 'alert':
      return 'bg-[#FFE8E6] border-[#D1382E] text-[#B82A21]';
    case 'success':
      return 'bg-[#E8FAF1] border-[#158A54] text-[#0F6E42]';
    case 'info':
      return 'bg-[#EAF4FF] border-[#176EC2] text-[#115596]';
    default:
      return 'bg-[#F5EFE2] border-[#1F242D] text-[#3F4756]';
  }
}

export function SimulationStudioCard({
  spec,
  status,
  telemetry,
  runNonce,
  resetNonce,
  onRun,
  onReset,
  onStateChange,
  onUserRepair,
}: SimulationStudioCardProps) {
  return (
    <section
      className="sketch-card flex flex-col overflow-hidden"
      data-sim-status={status}
      aria-label="Run My Sketch — Live 2D Simulation"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#1F242D] bg-[#FFFFFF] px-3.5 py-2.5 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="inline-flex h-3 w-3 shrink-0 rounded-full border border-[#1F242D] bg-[#22B573]"
            aria-hidden="true"
          />
          <h2 className="truncate font-display text-sm font-bold text-[#1F242D] sm:text-lg">
            Run My Sketch — Live 2D Simulation
          </h2>
        </div>

        <span className="hidden shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-[#646D7D] sm:inline">
          60 FPS Engine
        </span>
      </div>

      {/* Telemetry Pills Strip */}
      <div
        data-testid="telemetry-bar"
        className="flex flex-wrap items-center gap-2 border-b border-[#EAE0CC] bg-[#FAF6ED] px-4 py-2.5"
        aria-live="polite"
      >
        {telemetry.map((pill, idx) => (
          <span
            key={`${pill.label}-${idx}`}
            className={`inline-flex items-center rounded-lg border-[1.8px] px-2.5 py-1 font-mono text-[11px] font-bold tracking-tight sm:text-xs ${pillToneClasses(
              pill.tone,
            )}`}
          >
            {pill.label}
          </span>
        ))}
      </div>

      {/* Interactive Simulation Canvas & Controls */}
      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        {spec.domain === 'circuit' && (
          <CircuitEngine
            key={spec.id}
            initialParams={spec.params}
            runNonce={runNonce}
            resetNonce={resetNonce}
            onStateChange={onStateChange}
            onUserRepair={onUserRepair}
          />
        )}

        {spec.domain === 'pulley' && (
          <PulleyEngine
            key={spec.id}
            initialParams={spec.params}
            runNonce={runNonce}
            resetNonce={resetNonce}
            onStateChange={onStateChange}
            onUserRepair={onUserRepair}
          />
        )}

        {spec.domain === 'projectile' && (
          <ProjectileEngine
            key={spec.id}
            initialParams={spec.params}
            runNonce={runNonce}
            resetNonce={resetNonce}
            onStateChange={onStateChange}
            onUserRepair={onUserRepair}
          />
        )}

        {/* Primary Action Row */}
        <div className="mt-auto flex items-center gap-2.5 pt-1">
          <button
            type="button"
            data-testid="run-sketch-btn"
            onClick={onRun}
            className="tactile-btn btn-mint flex-1 py-3 text-base sm:text-lg"
          >
            <span aria-hidden="true">▶</span>
            <span>Run My Sketch</span>
          </button>

          <button
            type="button"
            data-testid="reset-sketch-btn"
            onClick={onReset}
            className="tactile-btn btn-paper px-4 py-3 text-sm sm:text-base"
            aria-label="Reset simulation"
          >
            <span aria-hidden="true">↺</span>
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  );
}
