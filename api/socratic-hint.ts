interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: Record<string, unknown>): void;
}

/**
 * Phase 2 serverless stub for Socratic voice & hint synthesis with Pip.
 * Will accept the current SimulationSpec plus simulation status and return
 * a concise 1-2 sentence Socratic nudge and optional audio stream.
 */
export default function handler(req: ApiRequest, res: ApiResponse): void {
  if (req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      error: 'Method not allowed. Use POST with current simulation telemetry.',
    });
    return;
  }

  res.status(501).json({
    ok: false,
    phase: 'phase-2-stub',
    schemaVersion: '1.0',
    message:
      'Live Gemini Socratic voice hints connect in Phase 2. Built-in Socratic prompts are active in Phase 1.',
  });
}
