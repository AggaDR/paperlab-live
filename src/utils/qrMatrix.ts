import { encode } from 'uqr';

const DEFAULT_QR_TEXT = 'https://aggadr.github.io/paperlab-live/';

/**
 * Generates a real ISO/IEC 18004 Reed-Solomon QR matrix using uqr (ECC level M).
 * Returns a square boolean[][] grid without quiet-zone border (use getQrQuietZone()).
 */
export function buildQrMatrix(text: string): boolean[][] {
  const safeText = text && text.trim().length > 0 ? text.trim() : DEFAULT_QR_TEXT;
  return encode(safeText, { ecc: 'M', border: 0 }).data;
}

export function getQrQuietZone(): number {
  return 4;
}
