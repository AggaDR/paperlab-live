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
    mode?: 'live-gemini' | 'fallback-local' | 'sample-preset' | 'static-demo';
    gateModel?: string;
    gateLatency: string;
    primaryModel: string;
    fallbackModel: string;
    pythonSnippet: string;
    pythonStdout?: string;
    pythonVerified?: boolean;
    fallbackUsed?: boolean;
    fallbackReason?: string;
    verifiedDelta: string;
  };
}

export interface SharedLabPayload {
  sampleId: string;
  grade: GradeMode;
  lang: LangCode;
  params: LabParams;
  customEngine?: EngineKind;
  customMechanicsVariant?: MechanicsVariant;
  customBuoyancyVariant?: BuoyancyVariant;
  customTitle?: string;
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

const r2 = (n: number): number => Math.round(n * 100) / 100;

interface CompactLabHash {
  s: string;
  g: GradeMode;
  l: LangCode;
  p: Record<string, number | boolean | string>;
  e?: EngineKind;
  mv?: MechanicsVariant;
  bv?: BuoyancyVariant;
  t?: string;
}

function inferEngineFromSampleId(
  sampleId: string,
  customEngine?: EngineKind,
): { engine: EngineKind; mv?: MechanicsVariant } {
  if (customEngine) return { engine: customEngine };
  if (sampleId.startsWith('04-') || sampleId.includes('egg') || sampleId.includes('buoy')) {
    return { engine: 'buoyancy' };
  }
  if (sampleId.startsWith('05-') || sampleId.includes('optics') || sampleId.includes('prism')) {
    return { engine: 'optics' };
  }
  if (sampleId.startsWith('02-') || sampleId.includes('parabola')) {
    return { engine: 'mechanics', mv: 'parabola' };
  }
  if (sampleId.startsWith('03-') || sampleId.includes('pulley')) {
    return { engine: 'mechanics', mv: 'pulley' };
  }
  return { engine: 'mechanics', mv: 'ramp-seesaw' };
}

export function encodeLabHash(payload: SharedLabPayload): string {
  try {
    const inferred = inferEngineFromSampleId(payload.sampleId, payload.customEngine);
    const mv = payload.customMechanicsVariant ?? inferred.mv;
    const p: Record<string, number | boolean | string> = {};

    if (inferred.engine === 'buoyancy') {
      p.sa = r2(payload.params.salinity);
      p.od = r2(payload.params.objectDensity);
      p.wm = payload.params.waterObjMode === 'blocks' ? 'b' : 'e';
    } else if (inferred.engine === 'optics') {
      p.ma = Math.round(payload.params.mirrorAngle);
      p.pa = Math.round(payload.params.prismAngle);
      p.sn = payload.params.showNormal ? 1 : 0;
    } else if (mv === 'parabola') {
      p.la = Math.round(payload.params.launchAngle);
      p.ls = r2(payload.params.launchSpeed);
      p.ga = Math.round(payload.params.guessAngle);
    } else if (mv === 'pulley') {
      p.lm = Math.round(payload.params.leftMass);
      p.rm = Math.round(payload.params.rightMass);
    } else {
      p.ra = Math.round(payload.params.rampAngle);
      p.ga = Math.round(payload.params.guessAngle);
    }

    const compact: CompactLabHash = {
      s: payload.sampleId,
      g: payload.grade,
      l: payload.lang,
      p,
    };

    if (payload.customEngine) compact.e = payload.customEngine;
    if (payload.customMechanicsVariant) compact.mv = payload.customMechanicsVariant;
    if (payload.customBuoyancyVariant) compact.bv = payload.customBuoyancyVariant;
    if (payload.customTitle) compact.t = payload.customTitle.slice(0, 42);

    const json = JSON.stringify(compact);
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
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    // Compact Fase 3 format: { s, g, l, p, e?, mv?, bv?, t? }
    if (typeof parsed.s === 'string' && parsed.p && typeof parsed.p === 'object') {
      const cp = parsed.p as Record<string, unknown>;
      const grade: GradeMode =
        parsed.g === 'SD' || parsed.g === 'SMP' || parsed.g === 'SMA' ? parsed.g : 'SMP';
      const lang: LangCode = parsed.l === 'EN' ? 'EN' : 'ID';
      const params: Partial<LabParams> = {};
      if (typeof cp.ra === 'number') params.rampAngle = cp.ra;
      if (typeof cp.la === 'number') params.launchAngle = cp.la;
      if (typeof cp.ls === 'number') params.launchSpeed = cp.ls;
      if (typeof cp.ga === 'number') params.guessAngle = cp.ga;
      if (typeof cp.lm === 'number') params.leftMass = cp.lm;
      if (typeof cp.rm === 'number') params.rightMass = cp.rm;
      if (typeof cp.sa === 'number') params.salinity = cp.sa;
      if (typeof cp.od === 'number') params.objectDensity = cp.od;
      if (cp.wm === 'b' || cp.wm === 'blocks') params.waterObjMode = 'blocks';
      else if (cp.wm === 'e' || cp.wm === 'egg-salt') params.waterObjMode = 'egg-salt';
      if (typeof cp.ma === 'number') params.mirrorAngle = cp.ma;
      if (typeof cp.pa === 'number') params.prismAngle = cp.pa;
      if (cp.sn === 1 || cp.sn === true) params.showNormal = true;
      else if (cp.sn === 0 || cp.sn === false) params.showNormal = false;

      const customEngine: EngineKind | undefined =
        parsed.e === 'mechanics' || parsed.e === 'buoyancy' || parsed.e === 'optics'
          ? parsed.e
          : undefined;
      const customMechanicsVariant: MechanicsVariant | undefined =
        parsed.mv === 'ramp-seesaw' || parsed.mv === 'parabola' || parsed.mv === 'pulley'
          ? parsed.mv
          : undefined;
      const customBuoyancyVariant: BuoyancyVariant | undefined =
        parsed.bv === 'egg-salt' || parsed.bv === 'blocks' ? parsed.bv : undefined;
      const customTitle = typeof parsed.t === 'string' ? parsed.t.slice(0, 42) : undefined;

      return {
        sampleId: parsed.s,
        grade,
        lang,
        params: params as LabParams,
        customEngine,
        customMechanicsVariant,
        customBuoyancyVariant,
        customTitle,
      };
    }

    // Legacy Fase 2 format: { sampleId, grade, lang, params }
    if (typeof parsed.sampleId === 'string' && parsed.params && typeof parsed.params === 'object') {
      const grade: GradeMode =
        parsed.grade === 'SD' || parsed.grade === 'SMP' || parsed.grade === 'SMA'
          ? parsed.grade
          : 'SMP';
      const lang: LangCode = parsed.lang === 'EN' ? 'EN' : 'ID';
      return {
        sampleId: parsed.sampleId,
        grade,
        lang,
        params: parsed.params as LabParams,
      };
    }

    return null;
  } catch {
    return null;
  }
}
