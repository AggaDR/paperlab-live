export interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: (chunk: unknown) => void) => void;
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string): void;
  json(payload: Record<string, unknown>): void;
  end?(chunk?: string): void;
}

export class HttpInputError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpInputError';
    this.statusCode = statusCode;
  }
}

export interface ParsedImageData {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  approxBytes: number;
}

const MAX_BODY_BYTES = 3_200_000;
const MAX_BASE64_LEN = 2_800_000; // ~2.0 MB decoded
const MIN_BASE64_LEN = 64;

export function setCorsAndSecurityHeaders(res: ApiResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function handlePreflight(req: ApiRequest, res: ApiResponse): boolean {
  if (req.method === 'OPTIONS') {
    setCorsAndSecurityHeaders(res);
    res.status(204);
    if (typeof res.end === 'function') {
      res.end();
    } else {
      res.json({});
    }
    return true;
  }
  return false;
}

export async function readJsonBody(
  req: ApiRequest,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (req.body.length > maxBytes) {
        throw new HttpInputError(413, 'Payload too large. Please upload a smaller image (<2 MB).');
      }
      try {
        const parsed = JSON.parse(req.body) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        throw new HttpInputError(400, 'Invalid JSON request body.');
      }
      throw new HttpInputError(400, 'JSON body must be an object.');
    }
    if (typeof req.body === 'object' && !Array.isArray(req.body)) {
      const approxLen = JSON.stringify(req.body).length;
      if (approxLen > maxBytes) {
        throw new HttpInputError(413, 'Payload too large. Please upload a smaller image (<2 MB).');
      }
      return req.body as Record<string, unknown>;
    }
    throw new HttpInputError(400, 'Unsupported request body type.');
  }

  if (typeof req.on !== 'function') {
    return {};
  }

  const rawText = await new Promise<string>((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    let settled = false;

    req.on!('data', (chunk: unknown) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      total += buf.length;
      if (total > maxBytes) {
        settled = true;
        reject(new HttpInputError(413, 'Payload too large. Please upload a smaller image (<2 MB).'));
        return;
      }
      chunks.push(buf);
    });

    req.on!('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on!('error', (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(new HttpInputError(400, err instanceof Error ? err.message : 'Failed reading request stream.'));
    });
  });

  if (!rawText.trim()) return {};
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpInputError(400, 'JSON body must be an object.');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof HttpInputError) throw err;
    throw new HttpInputError(400, 'Invalid JSON request body.');
  }
}

export function parseImageDataUrl(dataUrl: unknown): ParsedImageData {
  if (typeof dataUrl !== 'string') {
    throw new HttpInputError(400, 'Missing imageDataUrl string.');
  }
  const trimmed = dataUrl.trim();
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(trimmed);
  if (!match) {
    throw new HttpInputError(400, 'Invalid image format. Accepted MIME types: JPEG, PNG, or WebP data URL.');
  }
  const mimeType = match[1] as ParsedImageData['mimeType'];
  const base64Data = match[2].replace(/\s+/g, '');
  if (base64Data.length < MIN_BASE64_LEN) {
    throw new HttpInputError(400, 'Image payload is too small or corrupted.');
  }
  if (base64Data.length > MAX_BASE64_LEN) {
    throw new HttpInputError(413, 'Image exceeds 2 MB limit after compression. Please retake closer.');
  }
  const approxBytes = Math.floor((base64Data.length * 3) / 4);
  return { mimeType, base64Data, approxBytes };
}

export function getServerGeminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  return key.trim();
}
