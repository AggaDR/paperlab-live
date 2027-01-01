import { analyzeSketchPipeline } from './_lib/geminiPipeline.js';
import {
  ApiRequest,
  ApiResponse,
  handlePreflight,
  HttpInputError,
  parseImageDataUrl,
  readJsonBody,
  setCorsAndSecurityHeaders,
} from './_lib/http.js';
import { GradeMode, LangCode } from './_lib/physicsVerify.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (handlePreflight(req, res)) return;
  setCorsAndSecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      error: 'Method not allowed. Use POST with { imageDataUrl, lang, grade }.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const image = parseImageDataUrl(body.imageDataUrl);
    const lang: LangCode = body.lang === 'EN' ? 'EN' : 'ID';
    const grade: GradeMode =
      body.grade === 'SD' || body.grade === 'SMP' || body.grade === 'SMA' ? body.grade : 'SMP';
    const isCatTest = body.isCatTest === true;

    const result = await analyzeSketchPipeline({ image, lang, grade, isCatTest });
    res.status(200).json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof HttpInputError) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    res.status(500).json({
      ok: false,
      error: 'Unexpected error while analyzing sketch.',
    });
  }
}
