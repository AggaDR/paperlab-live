import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jsQR from 'jsqr';
import { SAMPLES } from '../src/data/samples.ts';
import { encodeLabHash, decodeLabHash, sanitizeParams } from '../src/types/simulation.ts';
import { buildQrMatrix, getQrQuietZone } from '../src/utils/qrMatrix.ts';
import healthHandler from '../api/health.ts';
import analyzeHandler from '../api/analyze-sketch.ts';
import hintHandler from '../api/socratic-hint.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function mockRes() {
  let code = 200;
  const headers = {};
  let jsonBody = null;
  return {
    get statusCode() { return code; },
    get headers() { return headers; },
    get body() { return jsonBody; },
    status(c) { code = c; return this; },
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    json(p) { jsonBody = p; },
    end() {},
  };
}

function rasterizeAndDecodeQr(url) {
  const matrix = buildQrMatrix(url);
  const quiet = getQrQuietZone();
  const scale = 6;
  const mods = matrix.length + quiet * 2;
  const side = mods * scale;
  const rgba = new Uint8ClampedArray(side * side * 4);
  rgba.fill(255);

  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix.length; c += 1) {
      if (!matrix[r][c]) continue;
      for (let dy = 0; dy < scale; dy += 1) {
        for (let dx = 0; dx < scale; dx += 1) {
          const px = (c + quiet) * scale + dx;
          const py = (r + quiet) * scale + dy;
          const idx = (py * side + px) * 4;
          rgba[idx] = 17;
          rgba[idx + 1] = 19;
          rgba[idx + 2] = 26;
          rgba[idx + 3] = 255;
        }
      }
    }
  }

  const decoded = jsQR(rgba, side, side);
  assert.ok(decoded && decoded.data, `jsQR failed to decode URL (len=${url.length})`);
  return decoded.data;
}

function assertCleanIndonesian(text, label) {
  assert.ok(!/\u2014|\u2013/.test(text), `Forbidden em/en-dash in ${label}: ${text}`);
  assert.ok(!/\b(kamu|kau|anda)\b/i.test(text), `Forbidden pronoun in ${label}: ${text}`);
}

async function run() {
  console.log('1) Testing QR Code Reed-Solomon encode/decode (jsQR)...');
  for (const s of SAMPLES) {
    const hash = encodeLabHash({
      sampleId: s.id,
      grade: 'SMA',
      lang: 'ID',
      params: s.defaultParams,
    });
    const fullUrl = `https://aggadr.github.io/paperlab-live/${hash}`;
    const roundTrip = rasterizeAndDecodeQr(fullUrl);
    assert.equal(roundTrip, fullUrl, `QR mismatch for ${s.id}`);
    const decoded = decodeLabHash(new URL(roundTrip).hash);
    assert.ok(decoded, `Failed decodeLabHash for ${s.id}`);
    assert.equal(decoded.sampleId, s.id);
    assert.equal(decoded.grade, 'SMA');
    const restored = sanitizeParams(decoded.params, s.defaultParams);
    assert.equal(restored.waterObjMode, s.defaultParams.waterObjMode);
    console.log(`  [OK] QR ${s.id}: ${fullUrl.length} chars decoded exact`);
  }

  // Test custom scanned scenario QR + backward-compatible legacy Fase 2 hash
  const customHash = encodeLabHash({
    sampleId: 'scan-buoyancy-egg-salt',
    grade: 'SMP',
    lang: 'EN',
    params: { ...SAMPLES[3].defaultParams, salinity: 0.16 },
    customEngine: 'buoyancy',
    customBuoyancyVariant: 'egg-salt',
    customTitle: 'Egg Float Test',
  });
  const customUrl = `https://aggadr.github.io/paperlab-live/${customHash}`;
  const customDecodedUrl = rasterizeAndDecodeQr(customUrl);
  assert.equal(customDecodedUrl, customUrl);
  const customDecoded = decodeLabHash(new URL(customDecodedUrl).hash);
  assert.equal(customDecoded?.customEngine, 'buoyancy');
  assert.equal(customDecoded?.params.salinity, 0.16);
  console.log(`  [OK] QR custom scan: ${customUrl.length} chars decoded exact`);

  // Legacy Fase 2 payload compatibility
  const legacyObj = {
    sampleId: '04-egg-saltwater',
    grade: 'SD',
    lang: 'ID',
    params: SAMPLES[3].defaultParams,
  };
  const legacyB64 = Buffer.from(JSON.stringify(legacyObj))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const legacyDecoded = decodeLabHash(`#lab=${legacyB64}`);
  assert.equal(legacyDecoded?.sampleId, '04-egg-saltwater');
  assert.equal(legacyDecoded?.grade, 'SD');
  console.log('  [OK] Legacy Fase 2 hash backward compatibility');

  console.log('\n2) Testing API handlers (/api/health, /api/analyze-sketch, /api/socratic-hint)...');
  const hRes = mockRes();
  healthHandler({ method: 'GET' }, hRes);
  assert.equal(hRes.statusCode, 200);
  assert.equal(hRes.body.ok, true);
  assert.equal(hRes.body.models.gate, 'gemini-decision-2');
  assert.equal(hRes.body.models.primary, 'gemini-helium');
  console.log(`  [OK] GET /api/health -> 200 (geminiConfigured=${hRes.body.geminiConfigured})`);

  // Method guard (405)
  const mRes = mockRes();
  await analyzeHandler({ method: 'GET' }, mRes);
  assert.equal(mRes.statusCode, 405);
  console.log('  [OK] GET /api/analyze-sketch -> 405');

  // Bad MIME (400)
  const badMimeRes = mockRes();
  await analyzeHandler({ method: 'POST', body: { imageDataUrl: 'data:text/plain;base64,SGVsbG8=' } }, badMimeRes);
  assert.equal(badMimeRes.statusCode, 400);
  console.log('  [OK] POST bad MIME -> 400');

  // Oversized base64 (413)
  const hugeRes = mockRes();
  await analyzeHandler(
    { method: 'POST', body: { imageDataUrl: `data:image/jpeg;base64,${'A'.repeat(2_900_000)}` } },
    hugeRes,
  );
  assert.equal(hugeRes.statusCode, 413);
  console.log('  [OK] POST oversized base64 -> 413');

  // Real sketch WebP -> 200 structured scenario
  const eggBuf = fs.readFileSync(path.join(ROOT, 'public/art/sample-egg-paper.webp'));
  const eggUrl = `data:image/webp;base64,${eggBuf.toString('base64')}`;
  const sketchRes = mockRes();
  await analyzeHandler({ method: 'POST', body: { imageDataUrl: eggUrl, lang: 'ID', grade: 'SMP' } }, sketchRes);
  assert.equal(sketchRes.statusCode, 200);
  assert.equal(sketchRes.body.ok, true);
  assert.equal(sketchRes.body.status, 'ok');
  assert.ok(sketchRes.body.scenario?.engine);
  assert.ok(sketchRes.body.pythonStdout);
  console.log(`  [OK] POST real sketch -> 200 (${sketchRes.body.modelUsed}, stdout="${sketchRes.body.pythonStdout}")`);

  // Cat doodle test -> out_of_scope
  const catBuf = fs.readFileSync(path.join(ROOT, 'public/art/error-cat-doodle.webp'));
  const catUrl = `data:image/webp;base64,${catBuf.toString('base64')}`;
  const catRes = mockRes();
  await analyzeHandler(
    { method: 'POST', body: { imageDataUrl: catUrl, lang: 'ID', grade: 'SD', isCatTest: true } },
    catRes,
  );
  assert.equal(catRes.statusCode, 200);
  assert.equal(catRes.body.status, 'out_of_scope');
  console.log('  [OK] POST cat doodle -> 200 out_of_scope');

  // Hints across SD/SMP/SMA x ID/EN
  for (const grade of ['SD', 'SMP', 'SMA']) {
    for (const lang of ['ID', 'EN']) {
      for (const s of SAMPLES) {
        const hintRes = mockRes();
        await hintHandler(
          {
            method: 'POST',
            body: {
              engine: s.engine,
              mechanicsVariant: s.mechanicsVariant,
              grade,
              lang,
              params: s.defaultParams,
              outcome: 'miss',
            },
          },
          hintRes,
        );
        assert.equal(hintRes.statusCode, 200);
        assert.ok(typeof hintRes.body.hint === 'string' && hintRes.body.hint.length > 10);
        if (lang === 'ID') {
          assertCleanIndonesian(hintRes.body.hint, `${s.id}/${grade}/${lang}`);
        } else {
          assert.ok(!/\u2014|\u2013/.test(hintRes.body.hint));
        }
      }
    }
  }
  console.log('  [OK] POST /api/socratic-hint passed all 30 grade/lang/sample combinations (0 forbidden pronouns/dashes)');
  console.log('\nALL PHASE 3 UNIT CHECKS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
