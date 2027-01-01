interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: Record<string, unknown>): void;
}

/**
 * Phase 2 serverless stub for Gemini Vision sketch parsing.
 * Will accept a base64 sketch image, invoke Gemini with structured JSON output,
 * and validate the result with `validateSimulationSpec` before returning it.
 */
export default function handler(req: ApiRequest, res: ApiResponse): void {
  if (req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      error: 'Method not allowed. Use POST with a sketch image payload.',
    });
    return;
  }

  res.status(501).json({
    ok: false,
    phase: 'phase-2-stub',
    schemaVersion: '1.0',
    message:
      'Live Gemini Vision sketch scanning connects in Phase 2. Use one of the built-in interactive sketches in Phase 1.',
  });
}
