import {
  ApiRequest,
  ApiResponse,
  getServerGeminiApiKey,
  handlePreflight,
  setCorsAndSecurityHeaders,
} from './_lib/http.js';

export default function handler(req: ApiRequest, res: ApiResponse): void {
  if (handlePreflight(req, res)) return;
  setCorsAndSecurityHeaders(res);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed. Use GET.' });
    return;
  }

  res.status(200).json({
    ok: true,
    service: 'paperlab-live-api',
    phase: 3,
    geminiConfigured: Boolean(getServerGeminiApiKey()),
    models: {
      gate: 'gemini-decision-2',
      primary: 'gemini-helium',
      fallbacks: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
      hint: 'gemini-3.5-flash-lite',
    },
  });
}
