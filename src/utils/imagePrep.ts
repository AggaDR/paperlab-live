export interface PreparedSketchImage {
  dataUrl: string;
  width: number;
  height: number;
  sizeKB: number;
  brightness: number; // 0..255
  sharpness: number;  // Laplacian variance
  isDark: boolean;
  isBlurry: boolean;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode sketch image.'));
    img.src = src;
  });
}

function fileToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid file data URL.'));
    };
    reader.onerror = () => reject(new Error('Failed reading image file.'));
    reader.readAsDataURL(blob);
  });
}

function measureQuality(source: HTMLImageElement | HTMLVideoElement): {
  brightness: number;
  sharpness: number;
} {
  const sampleW = 160;
  const sampleH = 120;
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { brightness: 160, sharpness: 60 };

  ctx.drawImage(source, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
  const gray = new Float32Array(sampleW * sampleH);
  let lumSum = 0;

  for (let i = 0; i < sampleW * sampleH; i += 1) {
    const idx = i * 4;
    const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    gray[i] = lum;
    lumSum += lum;
  }

  const brightness = lumSum / (sampleW * sampleH);

  // Discrete 4-neighbor Laplacian variance for sharpness
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < sampleH - 1; y += 1) {
    const row = y * sampleW;
    for (let x = 1; x < sampleW - 1; x += 1) {
      const i = row + x;
      const lap = gray[i - 1] + gray[i + 1] + gray[i - sampleW] + gray[i + sampleW] - 4 * gray[i];
      lapSum += lap;
      lapSqSum += lap * lap;
      count += 1;
    }
  }
  const meanLap = count > 0 ? lapSum / count : 0;
  const sharpness = count > 0 ? Math.max(0, lapSqSum / count - meanLap * meanLap) : 60;

  return {
    brightness: Math.round(brightness),
    sharpness: Math.round(sharpness),
  };
}

export async function prepareSketchImage(
  source: File | Blob | string,
  opts?: { maxDim?: number; quality?: number },
): Promise<PreparedSketchImage> {
  const maxDim = Math.min(896, Math.max(320, opts?.maxDim ?? 896));
  const quality = opts?.quality ?? 0.82;

  const srcUrl = typeof source === 'string' ? source : await fileToDataUrl(source);
  const img = await loadHtmlImage(srcUrl);

  const natW = Math.max(1, img.naturalWidth || img.width || 640);
  const natH = Math.max(1, img.naturalHeight || img.height || 480);
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const width = Math.max(1, Math.round(natW * scale));
  const height = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: srcUrl,
      width: natW,
      height: natH,
      sizeKB: Math.round((srcUrl.length * 0.75) / 1024),
      brightness: 160,
      sharpness: 60,
      isDark: false,
      isBlurry: false,
    };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const q = measureQuality(img);

  return {
    dataUrl,
    width,
    height,
    sizeKB: Math.max(1, Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75) / 1024)),
    brightness: q.brightness,
    sharpness: q.sharpness,
    isDark: q.brightness < 68,
    isBlurry: q.sharpness < 18,
  };
}

export function prepareVideoFrame(
  video: HTMLVideoElement,
  maxDim: number = 896,
  quality: number = 0.82,
): PreparedSketchImage | null {
  const natW = video.videoWidth;
  const natH = video.videoHeight;
  if (!natW || !natH) return null;

  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const width = Math.max(1, Math.round(natW * scale));
  const height = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const q = measureQuality(video);

  return {
    dataUrl,
    width,
    height,
    sizeKB: Math.max(1, Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75) / 1024)),
    brightness: q.brightness,
    sharpness: q.sharpness,
    isDark: q.brightness < 68,
    isBlurry: q.sharpness < 18,
  };
}
