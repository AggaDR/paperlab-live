import {
  EngineKind,
  GradeMode,
  LabParams,
  LangCode,
  MechanicsVariant,
  SampleScenario,
  sanitizeParams,
} from '../types/simulation';
import { getSampleById } from '../data/samples';

export type AnalyzeOutcome =
  | { outcome: 'scenario'; scenario: SampleScenario }
  | { outcome: 'out_of_scope'; reason: string };

interface ApiAnalyzeResponse {
  ok?: boolean;
  status?: 'ok' | 'out_of_scope';
  liveGemini?: boolean;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  gateModel?: string;
  gateLatencyMs?: number;
  modelUsed?: string;
  pythonCode?: string;
  pythonStdout?: string;
  pythonVerified?: boolean;
  reason?: string;
  scenario?: Omit<SampleScenario, 'paperImage' | 'thumbImage'> & {
    paperImage?: string;
    thumbImage?: string;
  };
}

interface ApiHintResponse {
  ok?: boolean;
  hint?: string;
  liveGemini?: boolean;
  modelUsed?: string;
}

function getThumbForEngine(engine: EngineKind, mv?: MechanicsVariant): string {
  if (engine === 'buoyancy') return './art/thumb-egg.webp';
  if (engine === 'optics') return './art/thumb-optics.webp';
  if (mv === 'parabola') return './art/thumb-arc.webp';
  if (mv === 'pulley') return './art/thumb-pulley.webp';
  return './art/thumb-ramp.webp';
}

function resolveApiUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  // On root origins (Vercel / localhost dev) call /api/... directly
  return path.startsWith('/') ? path : `/${path}`;
}

export async function analyzeSketchViaApi(
  imageDataUrl: string,
  opts: {
    lang: LangCode;
    grade: GradeMode;
    isCatTest?: boolean;
    signal?: AbortSignal;
  },
): Promise<AnalyzeOutcome> {
  try {
    const res = await fetch(resolveApiUrl('/api/analyze-sketch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl,
        lang: opts.lang,
        grade: opts.grade,
        isCatTest: Boolean(opts.isCatTest),
      }),
      signal: opts.signal,
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`API unavailable (HTTP ${res.status})`);
    }

    const data = (await res.json()) as ApiAnalyzeResponse;
    if (!data.ok) {
      throw new Error('Server returned ok=false');
    }

    if (data.status === 'out_of_scope') {
      return {
        outcome: 'out_of_scope',
        reason:
          data.reason ||
          (opts.lang === 'ID'
            ? 'Gambar belum termasuk 3 topik eksperimen PaperLab.'
            : 'This photo sits outside the 3 core PaperLab topics.'),
      };
    }

    if (data.status === 'ok' && data.scenario) {
      const s = data.scenario;
      const baseSample = getSampleById(
        s.engine === 'buoyancy'
          ? '04-egg-saltwater'
          : s.engine === 'optics'
            ? '05-optics-prism'
            : s.mechanicsVariant === 'parabola'
              ? '02-parabola-guess'
              : s.mechanicsVariant === 'pulley'
                ? '03-pulley-analytic'
                : '01-ramp-seesaw',
      );
      const safeParams = sanitizeParams(s.defaultParams, baseSample.defaultParams);
      const mode =
        data.liveGemini && !data.fallbackUsed
          ? 'live-gemini'
          : data.liveGemini
            ? 'live-gemini'
            : 'fallback-local';

      const scenario: SampleScenario = {
        ...baseSample,
        ...s,
        defaultParams: safeParams,
        paperImage: imageDataUrl,
        thumbImage: s.thumbImage || getThumbForEngine(s.engine, s.mechanicsVariant),
        behindTheScene: {
          mode,
          gateModel: data.gateModel || s.behindTheScene.gateModel || 'gemini-decision-2',
          gateLatency:
            typeof data.gateLatencyMs === 'number'
              ? `${(data.gateLatencyMs / 1000).toFixed(2)}s`
              : s.behindTheScene.gateLatency,
          primaryModel: data.modelUsed || s.behindTheScene.primaryModel,
          fallbackModel: s.behindTheScene.fallbackModel || 'gemini-4-hydrogen / gemini-3.5-flash-lite',
          pythonSnippet: data.pythonCode || s.behindTheScene.pythonSnippet,
          pythonStdout: data.pythonStdout || s.behindTheScene.pythonStdout,
          pythonVerified: Boolean(data.pythonVerified),
          fallbackUsed: Boolean(data.fallbackUsed),
          fallbackReason: data.fallbackReason || s.behindTheScene.fallbackReason,
          verifiedDelta: s.behindTheScene.verifiedDelta,
        },
      };
      return { outcome: 'scenario', scenario };
    }

    throw new Error('Unexpected response structure');
  } catch (err) {
    if (opts.signal?.aborted) {
      throw err;
    }
    if (opts.isCatTest) {
      return {
        outcome: 'out_of_scope',
        reason:
          opts.lang === 'ID'
            ? 'Mode demo statis: gambar kucing berada di luar 3 topik eksperimen.'
            : 'Static preview mode: the cat doodle is outside the 3 core topics.',
      };
    }

    const baseSample = getSampleById('04-egg-saltwater');
    return {
      outcome: 'scenario',
      scenario: {
        ...baseSample,
        id: 'scan-static-buoyancy',
        code: 'DEMO',
        paperImage: imageDataUrl,
        behindTheScene: {
          ...baseSample.behindTheScene,
          mode: 'static-demo',
          gateModel: 'static-preview (no /api host)',
          gateLatency: '0.02s',
          primaryModel: 'local-demo-preset',
          pythonVerified: false,
          fallbackUsed: true,
          fallbackReason:
            opts.lang === 'ID'
              ? 'Host statis tanpa serverless /api; aktifkan deployment Vercel dengan kunci API server untuk analisis live.'
              : 'Static host without /api serverless; deploy on Vercel with a server API key for live Gemini analysis.',
        },
      },
    };
  }
}

export async function fetchSocraticHintViaApi(input: {
  sample: SampleScenario;
  grade: GradeMode;
  lang: LangCode;
  params: LabParams;
  outcome: string;
}): Promise<{ hint: string; liveGemini: boolean; modelUsed: string }> {
  const localFallback = input.sample.hints[input.grade][input.lang];
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7500);

  try {
    const res = await fetch(resolveApiUrl('/api/socratic-hint'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        engine: input.sample.engine,
        mechanicsVariant: input.sample.mechanicsVariant,
        grade: input.grade,
        lang: input.lang,
        params: input.params,
        outcome: input.outcome,
      }),
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`Hint HTTP ${res.status}`);
    }
    const data = (await res.json()) as ApiHintResponse;
    if (data.ok && typeof data.hint === 'string' && data.hint.trim()) {
      return {
        hint: data.hint.trim(),
        liveGemini: Boolean(data.liveGemini),
        modelUsed: data.modelUsed || 'gemini-3.5-flash-lite',
      };
    }
    throw new Error('Empty hint payload');
  } catch {
    return {
      hint: localFallback,
      liveGemini: false,
      modelUsed: 'local-hint-fallback',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
