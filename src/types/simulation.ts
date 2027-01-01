export type SimulationDomain = 'circuit' | 'pulley' | 'projectile';

export type SimulationStatus = 'idle' | 'running' | 'failed' | 'fixed';

export type PipMood = 'curious' | 'shocked' | 'thinking' | 'celebrating';

export type TelemetryTone = 'neutral' | 'alert' | 'success' | 'info';

export interface TelemetryPill {
  label: string;
  value?: string;
  tone: TelemetryTone;
}

export interface MisconceptionPin {
  id: string;
  label: string;
  title: string;
  explanation: string;
  xPercent: number;
  yPercent: number;
  severity: 'error' | 'warning';
}

export interface SocraticPrompts {
  idle: string;
  failed: string;
  thinking: string;
  fixed: string;
}

export interface CircuitParams {
  voltageV: number;
  bulbResistanceOhm: number;
  hasBypassShort: boolean;
  switchClosed: boolean;
}

export interface PulleyParams {
  leftMassKg: number;
  rightMassKg: number;
  gravityMs2: number;
  toleranceKg: number;
}

export interface ProjectileParams {
  angleDeg: number;
  speedMs: number;
  gravityMs2: number;
  targetX: number;
  targetRadius: number;
}

interface BaseSimulationSpec {
  schemaVersion: '1.0';
  id: string;
  code: string;
  title: string;
  tabLabel: string;
  emoji: string;
  summary: string;
  studentNote: string;
  pins: MisconceptionPin[];
  prompts: SocraticPrompts;
}

export interface CircuitSimulationSpec extends BaseSimulationSpec {
  domain: 'circuit';
  params: CircuitParams;
}

export interface PulleySimulationSpec extends BaseSimulationSpec {
  domain: 'pulley';
  params: PulleyParams;
}

export interface ProjectileSimulationSpec extends BaseSimulationSpec {
  domain: 'projectile';
  params: ProjectileParams;
}

export type SimulationSpec =
  | CircuitSimulationSpec
  | PulleySimulationSpec
  | ProjectileSimulationSpec;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function validatePin(raw: unknown, index: number, errors: string[]): MisconceptionPin | null {
  const prefix = `pins[${index}]`;
  if (!isRecord(raw)) {
    errors.push(`${prefix} must be an object`);
    return null;
  }

  if (!isNonEmptyString(raw.id)) errors.push(`${prefix}.id must be a non-empty string`);
  if (!isNonEmptyString(raw.label)) errors.push(`${prefix}.label must be a non-empty string`);
  if (!isNonEmptyString(raw.title)) errors.push(`${prefix}.title must be a non-empty string`);
  if (!isNonEmptyString(raw.explanation)) {
    errors.push(`${prefix}.explanation must be a non-empty string`);
  }
  if (!isFiniteInRange(raw.xPercent, 0, 100)) {
    errors.push(`${prefix}.xPercent must be a number between 0 and 100`);
  }
  if (!isFiniteInRange(raw.yPercent, 0, 100)) {
    errors.push(`${prefix}.yPercent must be a number between 0 and 100`);
  }
  if (raw.severity !== 'error' && raw.severity !== 'warning') {
    errors.push(`${prefix}.severity must be "error" or "warning"`);
  }

  if (
    !isNonEmptyString(raw.id) ||
    !isNonEmptyString(raw.label) ||
    !isNonEmptyString(raw.title) ||
    !isNonEmptyString(raw.explanation) ||
    !isFiniteInRange(raw.xPercent, 0, 100) ||
    !isFiniteInRange(raw.yPercent, 0, 100) ||
    (raw.severity !== 'error' && raw.severity !== 'warning')
  ) {
    return null;
  }

  return {
    id: raw.id,
    label: raw.label,
    title: raw.title,
    explanation: raw.explanation,
    xPercent: raw.xPercent,
    yPercent: raw.yPercent,
    severity: raw.severity,
  };
}

function validatePrompts(raw: unknown, errors: string[]): SocraticPrompts | null {
  if (!isRecord(raw)) {
    errors.push('prompts must be an object');
    return null;
  }

  const keys: Array<keyof SocraticPrompts> = ['idle', 'failed', 'thinking', 'fixed'];
  for (const key of keys) {
    if (!isNonEmptyString(raw[key])) {
      errors.push(`prompts.${key} must be a non-empty string`);
    }
  }

  if (
    !isNonEmptyString(raw.idle) ||
    !isNonEmptyString(raw.failed) ||
    !isNonEmptyString(raw.thinking) ||
    !isNonEmptyString(raw.fixed)
  ) {
    return null;
  }

  return {
    idle: raw.idle,
    failed: raw.failed,
    thinking: raw.thinking,
    fixed: raw.fixed,
  };
}

/**
 * Strictly validates an untrusted payload (for example, Phase 2 Gemini Vision JSON output)
 * against the PaperLab Live simulation schema without throwing.
 */
export function validateSimulationSpec(input: unknown): ValidationResult<SimulationSpec> {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return { ok: false, errors: ['SimulationSpec must be a non-null JSON object'] };
  }

  if (input.schemaVersion !== '1.0') {
    errors.push('schemaVersion must be "1.0"');
  }
  if (!isNonEmptyString(input.id)) errors.push('id must be a non-empty string');
  if (!isNonEmptyString(input.code)) errors.push('code must be a non-empty string');
  if (!isNonEmptyString(input.title)) errors.push('title must be a non-empty string');
  if (!isNonEmptyString(input.tabLabel)) errors.push('tabLabel must be a non-empty string');
  if (!isNonEmptyString(input.emoji)) errors.push('emoji must be a non-empty string');
  if (!isNonEmptyString(input.summary)) errors.push('summary must be a non-empty string');
  if (!isNonEmptyString(input.studentNote)) errors.push('studentNote must be a non-empty string');

  const validatedPins: MisconceptionPin[] = [];
  if (!Array.isArray(input.pins)) {
    errors.push('pins must be an array');
  } else {
    input.pins.forEach((pin, idx) => {
      const validPin = validatePin(pin, idx, errors);
      if (validPin) validatedPins.push(validPin);
    });
  }

  const prompts = validatePrompts(input.prompts, errors);

  const domain = input.domain;
  if (domain !== 'circuit' && domain !== 'pulley' && domain !== 'projectile') {
    errors.push('domain must be "circuit", "pulley", or "projectile"');
    return { ok: false, errors };
  }

  if (!isRecord(input.params)) {
    errors.push('params must be an object');
    return { ok: false, errors };
  }

  const rawParams = input.params;

  if (domain === 'circuit') {
    if (!isFiniteInRange(rawParams.voltageV, 1, 24)) {
      errors.push('params.voltageV must be between 1 and 24');
    }
    if (!isFiniteInRange(rawParams.bulbResistanceOhm, 1, 1000)) {
      errors.push('params.bulbResistanceOhm must be between 1 and 1000');
    }
    if (!isBoolean(rawParams.hasBypassShort)) {
      errors.push('params.hasBypassShort must be a boolean');
    }
    if (!isBoolean(rawParams.switchClosed)) {
      errors.push('params.switchClosed must be a boolean');
    }
  } else if (domain === 'pulley') {
    if (!isFiniteInRange(rawParams.leftMassKg, 0.5, 50)) {
      errors.push('params.leftMassKg must be between 0.5 and 50');
    }
    if (!isFiniteInRange(rawParams.rightMassKg, 0.5, 50)) {
      errors.push('params.rightMassKg must be between 0.5 and 50');
    }
    if (!isFiniteInRange(rawParams.gravityMs2, 1, 25)) {
      errors.push('params.gravityMs2 must be between 1 and 25');
    }
    if (!isFiniteInRange(rawParams.toleranceKg, 0, 1)) {
      errors.push('params.toleranceKg must be between 0 and 1');
    }
  } else if (domain === 'projectile') {
    if (!isFiniteInRange(rawParams.angleDeg, 15, 75)) {
      errors.push('params.angleDeg must be between 15 and 75');
    }
    if (!isFiniteInRange(rawParams.speedMs, 5, 40)) {
      errors.push('params.speedMs must be between 5 and 40');
    }
    if (!isFiniteInRange(rawParams.gravityMs2, 1, 25)) {
      errors.push('params.gravityMs2 must be between 1 and 25');
    }
    if (!isFiniteInRange(rawParams.targetX, 5, 40)) {
      errors.push('params.targetX must be between 5 and 40');
    }
    if (!isFiniteInRange(rawParams.targetRadius, 0.4, 5)) {
      errors.push('params.targetRadius must be between 0.4 and 5');
    }
  }

  if (errors.length > 0 || !prompts) {
    return { ok: false, errors };
  }

  const base: BaseSimulationSpec = {
    schemaVersion: '1.0',
    id: input.id as string,
    code: input.code as string,
    title: input.title as string,
    tabLabel: input.tabLabel as string,
    emoji: input.emoji as string,
    summary: input.summary as string,
    studentNote: input.studentNote as string,
    pins: validatedPins,
    prompts,
  };

  if (domain === 'circuit') {
    return {
      ok: true,
      value: {
        ...base,
        domain: 'circuit',
        params: {
          voltageV: rawParams.voltageV as number,
          bulbResistanceOhm: rawParams.bulbResistanceOhm as number,
          hasBypassShort: rawParams.hasBypassShort as boolean,
          switchClosed: rawParams.switchClosed as boolean,
        },
      },
    };
  }

  if (domain === 'pulley') {
    return {
      ok: true,
      value: {
        ...base,
        domain: 'pulley',
        params: {
          leftMassKg: rawParams.leftMassKg as number,
          rightMassKg: rawParams.rightMassKg as number,
          gravityMs2: rawParams.gravityMs2 as number,
          toleranceKg: rawParams.toleranceKg as number,
        },
      },
    };
  }

  return {
    ok: true,
    value: {
      ...base,
      domain: 'projectile',
      params: {
        angleDeg: rawParams.angleDeg as number,
        speedMs: rawParams.speedMs as number,
        gravityMs2: rawParams.gravityMs2 as number,
        targetX: rawParams.targetX as number,
        targetRadius: rawParams.targetRadius as number,
      },
    },
  };
}

/**
 * Safely parses a JSON string and validates it into a SimulationSpec.
 * Never throws on malformed JSON or invalid AI output.
 */
export function parseSimulationSpecJSON(raw: string): ValidationResult<SimulationSpec> {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, errors: ['Input JSON string is empty'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return { ok: false, errors: [`Failed to parse JSON: ${message}`] };
  }

  return validateSimulationSpec(parsed);
}
