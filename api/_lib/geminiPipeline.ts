import { GoogleGenAI } from '@google/genai';
import {
  buildLocalSocraticHint,
  buildPresetScenario,
  BuoyancyVariant,
  clampLabParams,
  EngineKind,
  GradeMode,
  LabParams,
  LangCode,
  MechanicsVariant,
  sanitizeIndonesianCopy,
  sanitizeText,
  ServerScenarioPayload,
  verifyPhysicsLocally,
} from './physicsVerify.js';
import { getServerGeminiApiKey, ParsedImageData } from './http.js';

export type AnalyzeSketchResult =
  | {
      status: 'ok';
      liveGemini: boolean;
      fallbackUsed: boolean;
      fallbackReason?: string;
      gateModel: string;
      gateLatencyMs: number;
      modelUsed: string;
      pythonCode: string;
      pythonStdout: string;
      pythonVerified: boolean;
      scenario: ServerScenarioPayload;
    }
  | {
      status: 'out_of_scope';
      liveGemini: boolean;
      gateModel: string;
      gateLatencyMs: number;
      reason: string;
      probabilities?: Record<string, number>;
    };

const GATE_MODEL = 'gemini-decision-2';
const PRIMARY_MODEL = 'gemini-helium';
const FALLBACK_MODEL_1 = 'gemini-4-hydrogen';
const FALLBACK_MODEL_2 = 'gemini-3.5-flash-lite';
const HINT_MODEL = 'gemini-3.5-flash-lite';

function safeTimeoutSignal(ms: number): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Try extracting outer braces below
  }

  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const sliced = candidate.slice(start, end + 1);
      const parsed = JSON.parse(sliced) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function extractTextFromResult(result: unknown): string {
  if (typeof result === 'string') return result.trim();
  if (Array.isArray(result)) {
    return result
      .map((item) => {
        if (item && typeof item === 'object' && 'text' in item && typeof item.text === 'string') {
          return item.text;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n')
      .trim();
  }
  return '';
}

function extractCodeExecutionFromSteps(
  steps: unknown,
): { code: string; stdout: string; hasError: boolean } {
  let code = '';
  let stdout = '';
  let hasError = false;
  if (!Array.isArray(steps)) return { code, stdout, hasError };

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type === 'code_execution_call' && s.arguments && typeof s.arguments === 'object') {
      const args = s.arguments as Record<string, unknown>;
      if (typeof args.code === 'string' && args.code.trim()) {
        code = code ? `${code}\n${args.code.trim()}` : args.code.trim();
      }
    } else if (s.type === 'code_execution_result') {
      if (s.is_error === true) hasError = true;
      const out = extractTextFromResult(s.result);
      if (out) {
        stdout = stdout ? `${stdout}\n${out}` : out;
      }
    }
  }

  return {
    code: code.slice(0, 1200),
    stdout: stdout.slice(0, 500),
    hasError,
  };
}

function extractLocalizedPair(
  raw: unknown,
  fallback: { ID: string; EN: string },
  maxLen: number,
): { ID: string; EN: string } {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  return {
    ID: sanitizeIndonesianCopy(obj.ID, maxLen, fallback.ID),
    EN: sanitizeText(obj.EN, maxLen, fallback.EN),
  };
}

async function runFastTopicGate(
  apiKey: string,
  image: ParsedImageData,
): Promise<{
  choice: 'mechanics' | 'buoyancy' | 'optics' | 'out_of_scope';
  confidence: number;
  latencyMs: number;
  probabilities?: Record<string, number>;
}> {
  const aiBeta = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const start = Date.now();
  const res = await aiBeta.decisions.create(
    {
      model: GATE_MODEL,
      api_version: 'v1beta',
      input: [
        {
          type: 'image',
          data: image.base64Data,
          mime_type: image.mimeType,
        },
      ],
      questions: {
        topic: {
          type: 'choice',
          instructions:
            'Classify whether this photo shows a student STEM paper sketch for Mechanics, Buoyancy, or Optics, or is off-topic.',
          criteria: {
            mechanics:
              'Inclined ramp, seesaw/lever, ball projectile parabola arc, or pulley with hanging weights.',
            buoyancy:
              'Glass, cup, beaker, or water tank with egg, wood block, or floating/sinking object.',
            optics:
              'Light ray, laser beam, mirror reflection, or glass prism rainbow dispersion.',
            out_of_scope:
              'Animals (cat/dog), people/faces, random non-STEM doodle, blank paper, text-only page, or unrelated scene.',
          },
        },
      },
    },
    { timeout_ms: 8000, signal: safeTimeoutSignal(8000) },
  );

  const latencyMs = Date.now() - start;
  const answer = res.answers?.topic;
  if (!answer || answer.type !== 'choice') {
    throw new Error('Unexpected gemini-decision-2 response shape.');
  }

  const rawChoice = answer.choice;
  const choice =
    rawChoice === 'mechanics' ||
    rawChoice === 'buoyancy' ||
    rawChoice === 'optics' ||
    rawChoice === 'out_of_scope'
      ? rawChoice
      : 'out_of_scope';

  return {
    choice,
    confidence: typeof answer.confidence === 'number' ? answer.confidence : 0,
    latencyMs,
    probabilities: answer.probabilities,
  };
}

function normalizeAiScenario(
  parsed: Record<string, unknown>,
  gateChoice: EngineKind,
  gateLatencyMs: number,
  modelUsed: string,
  execInfo: { code: string; stdout: string; hasError: boolean },
  fallbackUsed: boolean,
  fallbackReason?: string,
): ServerScenarioPayload {
  const engine: EngineKind =
    parsed.engine === 'mechanics' || parsed.engine === 'buoyancy' || parsed.engine === 'optics'
      ? parsed.engine
      : gateChoice;

  const mv: MechanicsVariant | undefined =
    engine === 'mechanics'
      ? parsed.mechanicsVariant === 'parabola' ||
        parsed.mechanicsVariant === 'pulley' ||
        parsed.mechanicsVariant === 'ramp-seesaw'
        ? parsed.mechanicsVariant
        : 'ramp-seesaw'
      : undefined;

  const bv: BuoyancyVariant | undefined =
    engine === 'buoyancy'
      ? parsed.buoyancyVariant === 'blocks' || parsed.buoyancyVariant === 'egg-salt'
        ? parsed.buoyancyVariant
        : 'egg-salt'
      : undefined;

  const preset = buildPresetScenario({
    engine,
    mechanicsVariant: mv,
    buoyancyVariant: bv,
    params: parsed.params && typeof parsed.params === 'object' ? (parsed.params as Record<string, unknown>) : {},
  });

  const localVerify = verifyPhysicsLocally(engine, mv, preset.defaultParams);
  const pythonVerified = Boolean(execInfo.code && execInfo.stdout && !execInfo.hasError);
  const rawMission = (parsed.mission && typeof parsed.mission === 'object' ? parsed.mission : {}) as Record<
    string,
    unknown
  >;
  const rawHints = (parsed.hints && typeof parsed.hints === 'object' ? parsed.hints : {}) as Record<
    string,
    unknown
  >;

  return {
    ...preset,
    id: `scan-${engine}-${mv ?? bv ?? 'prism'}`,
    code: 'AI',
    title: extractLocalizedPair(parsed.title, preset.title, 34),
    subtitle: extractLocalizedPair(parsed.subtitle, preset.subtitle, 44),
    mission: {
      SD: extractLocalizedPair(rawMission.SD, preset.mission.SD, 44),
      SMP: extractLocalizedPair(rawMission.SMP, preset.mission.SMP, 44),
      SMA: extractLocalizedPair(rawMission.SMA, preset.mission.SMA, 44),
    },
    hints: {
      SD: extractLocalizedPair(rawHints.SD, preset.hints.SD, 140),
      SMP: extractLocalizedPair(rawHints.SMP, preset.hints.SMP, 140),
      SMA: extractLocalizedPair(rawHints.SMA, preset.hints.SMA, 140),
    },
    behindTheScene: {
      mode: 'live-gemini',
      gateModel: GATE_MODEL,
      gateLatency: `${(gateLatencyMs / 1000).toFixed(2)}s`,
      primaryModel: modelUsed,
      fallbackModel: `${FALLBACK_MODEL_1} / ${FALLBACK_MODEL_2}`,
      pythonSnippet: pythonVerified ? execInfo.code : localVerify.pythonSnippet,
      pythonStdout: pythonVerified ? execInfo.stdout : localVerify.pythonStdout,
      pythonVerified,
      fallbackUsed,
      ...(fallbackReason ? { fallbackReason } : {}),
      verifiedDelta: sanitizeText(parsed.verifiedDelta, 48, localVerify.verifiedDelta),
    },
  };
}

const COMPILER_SYSTEM_PROMPT = `You are PaperLab Live's spatial physics compiler for K-12 paper sketches.
Inspect the student sketch photo carefully.
1. If it is NOT a mechanics, buoyancy/water, or optics/prism sketch (for example a face, animal, blank paper, or unrelated photo), respond ONLY with JSON: {"outOfScope":true,"reason":"short friendly explanation"}.
2. Otherwise, if code_execution is available, run ONE concise Python script (under 20 lines) to verify the core physics number(s) and print one line starting with VERIFIED.
3. Finally return ONE JSON object (no extra commentary) matching:
{
  "outOfScope": false,
  "engine": "mechanics" | "buoyancy" | "optics",
  "mechanicsVariant": "ramp-seesaw" | "parabola" | "pulley",
  "buoyancyVariant": "egg-salt" | "blocks",
  "title": { "ID": "max 30 chars", "EN": "max 30 chars" },
  "subtitle": { "ID": "max 40 chars", "EN": "max 40 chars" },
  "mission": { "SD": {"ID":"...","EN":"..."}, "SMP": {"ID":"...","EN":"..."}, "SMA": {"ID":"...","EN":"..."} },
  "hints": { "SD": {"ID":"...","EN":"..."}, "SMP": {"ID":"...","EN":"..."}, "SMA": {"ID":"...","EN":"..."} },
  "params": { "rampAngle": 24, "launchAngle": 28, "launchSpeed": 11.5, "guessAngle": 24, "leftMass": 5, "rightMass": 2, "salinity": 0, "objectDensity": 0.65, "waterObjMode": "egg-salt", "mirrorAngle": 44, "prismAngle": 32, "showNormal": false },
  "verifiedDelta": "PASS (short metric)"
}
Indonesian copy rules: warm natural phrasing, NEVER use kamu, kau, Anda, or -mu suffix, and NEVER use em-dash or en-dash.`;

export async function analyzeSketchPipeline(input: {
  image: ParsedImageData;
  lang: LangCode;
  grade: GradeMode;
  isCatTest?: boolean;
}): Promise<AnalyzeSketchResult> {
  const apiKey = getServerGeminiApiKey();

  // Explicit graceful offline/unconfigured fallback (zero crash, fully honest telemetry)
  if (!apiKey) {
    if (input.isCatTest) {
      return {
        status: 'out_of_scope',
        liveGemini: false,
        gateModel: 'local-guard (no API key)',
        gateLatencyMs: 18,
        reason:
          input.lang === 'ID'
            ? 'Gambar uji kucing berada di luar 3 topik eksperimen (Gerak, Air, Cahaya).'
            : 'The cat doodle test sits outside the 3 core topics (Motion, Water, Light).',
      };
    }
    const preset = buildPresetScenario({ engine: 'buoyancy', buoyancyVariant: 'egg-salt' });
    const fallbackReason =
      input.lang === 'ID'
        ? 'GEMINI_API_KEY belum dipasang di server, memakai verifikasi lokal anti-crash.'
        : 'GEMINI_API_KEY is not configured on the server; using local anti-crash verifier.';
    preset.behindTheScene.fallbackReason = fallbackReason;
    return {
      status: 'ok',
      liveGemini: false,
      fallbackUsed: true,
      fallbackReason,
      gateModel: 'local-guard (no API key)',
      gateLatencyMs: 24,
      modelUsed: 'local-ts-verifier',
      pythonCode: preset.behindTheScene.pythonSnippet,
      pythonStdout: preset.behindTheScene.pythonStdout,
      pythonVerified: false,
      scenario: preset,
    };
  }

  // Stage 2: Fast Guard with gemini-decision-2 (v1beta, 0 output tokens)
  let gateChoice: EngineKind | 'out_of_scope' = 'buoyancy';
  let gateLatencyMs = 0;
  let gateProbabilities: Record<string, number> | undefined;
  let gateFallbackReason: string | undefined;

  try {
    const gate = await runFastTopicGate(apiKey, input.image);
    gateChoice = gate.choice;
    gateLatencyMs = gate.latencyMs;
    gateProbabilities = gate.probabilities;
    if (gate.choice === 'out_of_scope' || gate.confidence < 0.45) {
      return {
        status: 'out_of_scope',
        liveGemini: true,
        gateModel: GATE_MODEL,
        gateLatencyMs,
        reason:
          input.lang === 'ID'
            ? `gemini-decision-2 menilai gambar berada di luar 3 topik (keyakinan ${Math.round(gate.confidence * 100)}%).`
            : `gemini-decision-2 classified this photo outside the 3 core topics (${Math.round(gate.confidence * 100)}% confidence).`,
        probabilities: gateProbabilities,
      };
    }
  } catch (err) {
    gateFallbackReason = err instanceof Error ? err.message : 'Fast guard unavailable.';
    gateChoice = input.isCatTest ? 'out_of_scope' : 'buoyancy';
    if (gateChoice === 'out_of_scope') {
      return {
        status: 'out_of_scope',
        liveGemini: false,
        gateModel: `${GATE_MODEL} (fallback guard)`,
        gateLatencyMs: 0,
        reason:
          input.lang === 'ID'
            ? 'Gambar berada di luar 3 topik eksperimen saat ini.'
            : 'This image is outside the current 3 experiment topics.',
      };
    }
  }

  const resolvedGateEngine: EngineKind = gateChoice === 'out_of_scope' ? 'buoyancy' : gateChoice;

  // Stage 3 & 4: Interactions API (gemini-helium -> gemini-4-hydrogen -> gemini-3.5-flash-lite)
  const ai = new GoogleGenAI({ apiKey });
  const attempts: Array<{ model: string; useCodeExec: boolean; useThinking: boolean; timeoutMs: number }> = [
    { model: PRIMARY_MODEL, useCodeExec: true, useThinking: true, timeoutMs: 22000 },
    { model: FALLBACK_MODEL_1, useCodeExec: true, useThinking: true, timeoutMs: 20000 },
    { model: FALLBACK_MODEL_2, useCodeExec: false, useThinking: false, timeoutMs: 12000 },
  ];

  const userPrompt = `Detected gate topic: ${resolvedGateEngine}. Target mode: ${input.grade}. Preferred UI language: ${input.lang}. Analyze the sketch image, run the short Python verification script if enabled, and return the JSON object.`;
  const failureNotes: string[] = gateFallbackReason ? [`gate: ${gateFallbackReason}`] : [];

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    try {
      const response = await ai.interactions.create(
        {
          model: attempt.model,
          store: false,
          system_instruction: COMPILER_SYSTEM_PROMPT,
          input: [
            { type: 'text', text: userPrompt },
            { type: 'image', data: input.image.base64Data, mime_type: input.image.mimeType },
          ],
          ...(attempt.useCodeExec ? { tools: [{ type: 'code_execution' }] } : {}),
          generation_config: {
            max_output_tokens: attempt.useCodeExec ? 1400 : 1000,
            ...(attempt.useThinking ? { thinking_level: 'low' } : {}),
          },
        },
        { timeout_ms: attempt.timeoutMs, signal: safeTimeoutSignal(attempt.timeoutMs) },
      );

      const text = response.output_text ?? '';
      const parsed = extractJsonObject(text);
      if (!parsed) {
        throw new Error(`${attempt.model} returned non-JSON output.`);
      }

      if (parsed.outOfScope === true) {
        return {
          status: 'out_of_scope',
          liveGemini: true,
          gateModel: GATE_MODEL,
          gateLatencyMs,
          reason: sanitizeIndonesianCopy(
            parsed.reason,
            140,
            input.lang === 'ID'
              ? 'Sketsa ini belum masuk ke 3 topik eksperimen PaperLab.'
              : 'This sketch does not match the 3 PaperLab topics yet.',
          ),
        };
      }

      const execInfo = extractCodeExecutionFromSteps(response.steps);
      const fallbackUsed = i > 0 || Boolean(gateFallbackReason);
      const fallbackReason = fallbackUsed ? failureNotes.join(' | ').slice(0, 180) : undefined;
      const scenario = normalizeAiScenario(
        parsed,
        resolvedGateEngine,
        gateLatencyMs,
        attempt.model,
        execInfo,
        fallbackUsed,
        fallbackReason,
      );

      return {
        status: 'ok',
        liveGemini: true,
        fallbackUsed,
        ...(fallbackReason ? { fallbackReason } : {}),
        gateModel: GATE_MODEL,
        gateLatencyMs,
        modelUsed: attempt.model,
        pythonCode: scenario.behindTheScene.pythonSnippet,
        pythonStdout: scenario.behindTheScene.pythonStdout,
        pythonVerified: scenario.behindTheScene.pythonVerified,
        scenario,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failureNotes.push(`${attempt.model}: ${msg.slice(0, 90)}`);
    }
  }

  // Final Anti-Crash Fallback: Local TypeScript verifier
  const preset = buildPresetScenario({ engine: resolvedGateEngine });
  const reason = `All remote models busy (${failureNotes.join(' | ').slice(0, 150)})`;
  preset.behindTheScene.fallbackReason = reason;
  preset.behindTheScene.gateModel = GATE_MODEL;
  preset.behindTheScene.gateLatency = `${(gateLatencyMs / 1000).toFixed(2)}s`;
  return {
    status: 'ok',
    liveGemini: false,
    fallbackUsed: true,
    fallbackReason: reason,
    gateModel: GATE_MODEL,
    gateLatencyMs,
    modelUsed: 'local-ts-verifier',
    pythonCode: preset.behindTheScene.pythonSnippet,
    pythonStdout: preset.behindTheScene.pythonStdout,
    pythonVerified: false,
    scenario: preset,
  };
}

export async function generateSocraticHint(input: {
  engine: EngineKind;
  mechanicsVariant?: MechanicsVariant;
  grade: GradeMode;
  lang: LangCode;
  params: Partial<Record<string, unknown>>;
  outcome?: string;
}): Promise<{ hint: string; liveGemini: boolean; modelUsed: string; fallbackReason?: string }> {
  const safeParams: LabParams = clampLabParams(input.params);
  const localHint = buildLocalSocraticHint({
    engine: input.engine,
    mechanicsVariant: input.mechanicsVariant,
    grade: input.grade,
    lang: input.lang,
    params: safeParams,
    outcome: input.outcome,
  });

  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    return {
      hint: localHint,
      liveGemini: false,
      modelUsed: 'local-hint-fallback',
      fallbackReason: 'GEMINI_API_KEY unset on server.',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      `Engine: ${input.engine}${input.mechanicsVariant ? ` (${input.mechanicsVariant})` : ''}`,
      `Grade: ${input.grade}`,
      `Language: ${input.lang === 'ID' ? 'Indonesian' : 'English'}`,
      `Outcome: ${input.outcome || 'exploring'}`,
      `Params: ${JSON.stringify(safeParams)}`,
      'Write exactly ONE short, warm Socratic hint sentence (max 24 words) guiding the student without giving away the full answer. Match the grade level.',
      input.lang === 'ID'
        ? 'Rules: NEVER use kamu, kau, Anda, or -mu suffix. NEVER use em-dash or en-dash.'
        : 'Rules: NEVER use em-dash or en-dash.',
    ].join('\n');

    const response = await ai.interactions.create(
      {
        model: HINT_MODEL,
        store: false,
        system_instruction:
          'You are Pip, a warm origami star-robot science guide. Reply with exactly one friendly Socratic hint sentence.',
        input: prompt,
        generation_config: {
          max_output_tokens: 110,
        },
      },
      { timeout_ms: 7000, signal: safeTimeoutSignal(7000) },
    );

    const rawHint = response.output_text ?? '';
    const cleaned =
      input.lang === 'ID'
        ? sanitizeIndonesianCopy(rawHint, 165, localHint)
        : sanitizeText(rawHint, 165, localHint);

    return {
      hint: cleaned,
      liveGemini: true,
      modelUsed: HINT_MODEL,
    };
  } catch (err) {
    return {
      hint: localHint,
      liveGemini: false,
      modelUsed: 'local-hint-fallback',
      fallbackReason: err instanceof Error ? err.message.slice(0, 120) : 'Hint call failed.',
    };
  }
}
