import { generateSocraticHint } from './_lib/geminiPipeline.js';
import {
  ApiRequest,
  ApiResponse,
  handlePreflight,
  HttpInputError,
  readJsonBody,
  setCorsAndSecurityHeaders,
} from './_lib/http.js';
import { EngineKind, GradeMode, LangCode, MechanicsVariant } from './_lib/physicsVerify.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (handlePreflight(req, res)) return;
  setCorsAndSecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      error: 'Method not allowed. Use POST with { engine, grade, lang, params }.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req, 64_000);
    const rawEngine = body.engine;
    if (rawEngine !== 'mechanics' && rawEngine !== 'buoyancy' && rawEngine !== 'optics') {
      res.status(400).json({
        ok: false,
        error: 'Invalid engine. Expected mechanics, buoyancy, or optics.',
      });
      return;
    }
    const engine: EngineKind = rawEngine;
    const mechanicsVariant: MechanicsVariant | undefined =
      body.mechanicsVariant === 'parabola' ||
      body.mechanicsVariant === 'pulley' ||
      body.mechanicsVariant === 'ramp-seesaw'
        ? body.mechanicsVariant
        : undefined;
    const grade: GradeMode =
      body.grade === 'SD' || body.grade === 'SMP' || body.grade === 'SMA' ? body.grade : 'SMP';
    const lang: LangCode = body.lang === 'EN' ? 'EN' : 'ID';
    const params =
      body.params && typeof body.params === 'object' && !Array.isArray(body.params)
        ? (body.params as Record<string, unknown>)
        : {};
    const outcome = typeof body.outcome === 'string' ? body.outcome.slice(0, 24) : undefined;

    const result = await generateSocraticHint({
      engine,
      mechanicsVariant,
      grade,
      lang,
      params,
      outcome,
    });

    res.status(200).json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof HttpInputError) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    res.status(500).json({
      ok: false,
      error: 'Unexpected error while generating hint.',
    });
  }
}
