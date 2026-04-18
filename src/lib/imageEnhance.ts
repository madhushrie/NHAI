// Client-side image enhancement for night/fog/low-light road images.
// Implements CLAHE-style histogram equalization on the luminance channel
// plus optional contrast & brightness boost. Returns a base64 data URL.

export interface EnhanceOptions {
  equalize?: boolean;     // histogram equalization on luminance
  contrast?: number;      // 1.0 = no change, 1.5 = +50%
  brightness?: number;    // -255..255, 0 = no change
  dehaze?: number;        // 0..1, subtracts low-frequency haze estimate
}

const DEFAULTS: Required<EnhanceOptions> = {
  equalize: true,
  contrast: 1.35,
  brightness: 15,
  dehaze: 0.35,
};

export async function enhanceImage(
  dataUrl: string,
  opts: EnhanceOptions = {}
): Promise<string> {
  const o = { ...DEFAULTS, ...opts };
  const img = await loadImage(dataUrl);

  // Cap size to keep processing fast
  const MAX = 1600;
  const scale = Math.min(1, MAX / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const n = w * h;

  // Convert to YCbCr-ish luminance for equalization
  const Y = new Uint8ClampedArray(n);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    Y[j] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) | 0;
  }

  // Histogram equalization on luminance
  let mapping: Uint8ClampedArray | null = null;
  if (o.equalize) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) hist[Y[i]]++;
    const cdf = new Uint32Array(256);
    cdf[0] = hist[0];
    for (let i = 1; i < 256; i++) cdf[i] = cdf[i - 1] + hist[i];
    let cdfMin = 0;
    for (let i = 0; i < 256; i++) if (cdf[i] !== 0) { cdfMin = cdf[i]; break; }
    mapping = new Uint8ClampedArray(256);
    const denom = Math.max(1, n - cdfMin);
    for (let i = 0; i < 256; i++) {
      mapping[i] = Math.round(((cdf[i] - cdfMin) / denom) * 255);
    }
  }

  // Estimate haze as the global low percentile of brightness (dark channel-ish)
  let hazeOffset = 0;
  if (o.dehaze > 0) {
    // simple estimate: 5th percentile of luminance is the "fog floor"
    const sorted = Array.from(Y).sort((a, b) => a - b);
    const p5 = sorted[Math.floor(n * 0.05)];
    hazeOffset = p5 * o.dehaze;
  }

  const c = o.contrast;
  const b = o.brightness;

  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    let r = data[i], g = data[i + 1], bl = data[i + 2];

    if (mapping) {
      const yOld = Y[j];
      const yNew = mapping[yOld];
      const ratio = yOld === 0 ? 1 : yNew / yOld;
      r = r * ratio;
      g = g * ratio;
      bl = bl * ratio;
    }

    // dehaze: subtract estimated haze floor
    r -= hazeOffset;
    g -= hazeOffset;
    bl -= hazeOffset;

    // contrast around 128 + brightness
    r = (r - 128) * c + 128 + b;
    g = (g - 128) * c + 128 + b;
    bl = (bl - 128) * c + 128 + b;

    data[i]     = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(bl);
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.92);
}

function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
