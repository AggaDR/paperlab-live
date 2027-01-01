export type ScreenId = 'home' | 'camera' | 'transform' | 'lab' | 'error';
export type GradeMode = 'SD' | 'SMP' | 'SMA';
export type LangCode = 'ID' | 'EN';
export type EngineKind = 'mechanics' | 'buoyancy' | 'optics';
export type MechanicsVariant = 'ramp-seesaw' | 'parabola' | 'pulley';
export type BuoyancyVariant = 'egg-salt' | 'blocks';
export type PipPose =
  | 'idle'
  | 'scanning'
  | 'curious'
  | 'shocked'
  | 'thinking'
  | 'celebrating'
  | 'confused';

export interface LabParams {
  // Mechanics
  rampAngle: number;      // degrees 15..50
  launchAngle: number;    // degrees 15..75
  launchSpeed: number;    // m/s 8..20
  guessAngle: number;     // student's dashed guess curve
  leftMass: number;       // kg 1..10
  rightMass: number;      // kg 1..10
  // Buoyancy
  salinity: number;       // g/cm^3 added to 1.00 (0.00 .. 0.25)
  objectDensity: number;  // g/cm^3 for blocks mode (0.35 .. 2.40)
  waterObjMode: BuoyancyVariant;
  // Optics
  mirrorAngle: number;    // degrees 20..65
  prismAngle: number;     // degrees 15..70
  showNormal: boolean;
}

export interface SampleScenario {
  id: string;
  code: string;
  engine: EngineKind;
  mechanicsVariant?: MechanicsVariant;
  buoyancyVariant?: BuoyancyVariant;
  paperImage: string;
  thumbImage: string;
  sleeveGradient: string;
  accentHex: string;
  title: { ID: string; EN: string };
  subtitle: { ID: string; EN: string };
  mission: Record<GradeMode, { ID: string; EN: string }>;
  hints: Record<GradeMode, { ID: string; EN: string }>;
  defaultParams: LabParams;
  behindTheScene: {
    gateLatency: string;
    primaryModel: string;
    fallbackModel: string;
    pythonSnippet: string;
    verifiedDelta: string;
  };
}

export interface SharedLabPayload {
  sampleId: string;
  grade: GradeMode;
  lang: LangCode;
  params: LabParams;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
}

export function sanitizeParams(raw: Partial<LabParams>, fallback: LabParams): LabParams {
  return {
    rampAngle: clamp(Number(raw.rampAngle ?? fallback.rampAngle), 15, 50),
    launchAngle: clamp(Number(raw.launchAngle ?? fallback.launchAngle), 15, 75),
    launchSpeed: clamp(Number(raw.launchSpeed ?? fallback.launchSpeed), 8, 20),
    guessAngle: clamp(Number(raw.guessAngle ?? fallback.guessAngle), 15, 70),
    leftMass: clamp(Math.round(Number(raw.leftMass ?? fallback.leftMass)), 1, 10),
    rightMass: clamp(Math.round(Number(raw.rightMass ?? fallback.rightMass)), 1, 10),
    salinity: clamp(Number(raw.salinity ?? fallback.salinity), 0, 0.28),
    objectDensity: clamp(Number(raw.objectDensity ?? fallback.objectDensity), 0.35, 2.4),
    waterObjMode: raw.waterObjMode === 'blocks' ? 'blocks' : 'egg-salt',
    mirrorAngle: clamp(Number(raw.mirrorAngle ?? fallback.mirrorAngle), 18, 68),
    prismAngle: clamp(Number(raw.prismAngle ?? fallback.prismAngle), 15, 70),
    showNormal: typeof raw.showNormal === 'boolean' ? raw.showNormal : fallback.showNormal,
  };
}

export function encodeLabHash(payload: SharedLabPayload): string {
  try {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `#lab=${b64}`;
  } catch {
    return '#lab=default';
  }
}

export function decodeLabHash(hash: string): SharedLabPayload | null {
  try {
    if (!hash.startsWith('#lab=')) return null;
    const raw = hash.slice(5).replace(/-/g, '+').replace(/_/g, '/');
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SharedLabPayload>;
    if (!parsed || typeof parsed.sampleId !== 'string' || !parsed.params) return null;
    const grade: GradeMode =
      parsed.grade === 'SD' || parsed.grade === 'SMP' || parsed.grade === 'SMA'
        ? parsed.grade
        : 'SMP';
    const lang: LangCode = parsed.lang === 'EN' ? 'EN' : 'ID';
    return { sampleId: parsed.sampleId, grade, lang, params: parsed.params };
  } catch {
    return null;
  }
}
