import type { PipMood, SimulationStatus, TelemetryPill } from '../types/simulation';

export interface EngineStateUpdate {
  status: SimulationStatus;
  pipMood: PipMood;
  telemetry: TelemetryPill[];
}

export interface CommonEngineProps {
  runNonce: number;
  resetNonce: number;
  onStateChange: (update: EngineStateUpdate) => void;
  onUserRepair: (hintMessage?: string) => void;
}
