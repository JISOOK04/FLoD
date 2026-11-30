/**
 * Browser-side Image Color Extraction & Mock Color Harmony Engine (Section 4.5)
 * Processes user-selected images strictly inside the browser via HTML5 Canvas.
 */

export function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return { r: 133, g: 185, b: 250 };
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h, s, l) {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

function colorDistance(a, b) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function extractPaletteFromImageData(imageData, maxColors = 6) {
  const { data } = imageData;
  const buckets = new Map();
  let totalValidPixels = 0;

  // Quantize RGB space into 24-unit cells and compute true average per cell
  const step = 24;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 128) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = `${Math.floor(r / step)}_${Math.floor(g / step)}_${Math.floor(b / step)}`;

    let entry = buckets.get(key);
    if (!entry) {
      entry = { count: 0, rSum: 0, gSum: 0, bSum: 0 };
      buckets.set(key, entry);
    }
    entry.count += 1;
    entry.rSum += r;
    entry.gSum += g;
    entry.bSum += b;
    totalValidPixels += 1;
  }

  if (totalValidPixels === 0) {
    return [
      { hex: '#85B9FA', r: 133, g: 185, b: 250, ratio: 100 },
    ];
  }

  const sortedClusters = Array.from(buckets.values())
    .map((b) => {
      const r = Math.round(b.rSum / b.count);
      const g = Math.round(b.gSum / b.count);
      const bl = Math.round(b.bSum / b.count);
      return {
        r,
        g,
        b: bl,
        hex: rgbToHex(r, g, bl),
        count: b.count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const selected = [];
  const minDistance = 48;

  for (const candidate of sortedClusters) {
    if (selected.length >= maxColors) break;
    const tooClose = selected.some((existing) => colorDistance(existing, candidate) < minDistance);
    if (!tooClose) {
      selected.push(candidate);
    }
  }

  // Fill remaining slots if image has very few distinct hues
  if (selected.length < Math.min(maxColors, sortedClusters.length)) {
    for (const candidate of sortedClusters) {
      if (selected.length >= maxColors) break;
      if (!selected.some((existing) => existing.hex === candidate.hex)) {
        selected.push(candidate);
      }
    }
  }

  const selectedTotal = selected.reduce((acc, item) => acc + item.count, 0) || 1;
  return selected.map((item) => ({
    hex: item.hex,
    r: item.r,
    g: item.g,
    b: item.b,
    hsl: rgbToHsl(item.r, item.g, item.b),
    ratio: Math.max(1, Math.round((item.count / selectedTotal) * 100)),
  }));
}

export function extractColorsFromImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const maxSide = 160;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const width = Math.max(1, Math.round((img.naturalWidth || 100) * scale));
        const height = Math.max(1, Math.round((img.naturalHeight || 100) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('브라우저 캔버스 컨텍스트를 초기화할 수 없습니다.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const palette = extractPaletteFromImageData(imageData, 6);

        resolve({
          previewUrl: objectUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          dominant: palette[0],
          palette,
          harmonies: generateColorHarmonies(palette[0].hex),
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('이미지 파일을 읽을 수 없습니다. 손상되지 않은 JPG, PNG, WebP 파일을 선택해주세요.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Generates a browser-local sample artwork on canvas for instant 1-click testing
 */
export function extractColorsFromSampleArtwork() {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const grad = ctx.createLinearGradient(0, 0, 480, 320);
  grad.addColorStop(0, '#4FE2D7');
  grad.addColorStop(0.55, '#85B9FA');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 480, 320);

  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(360, 96, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.arc(140, 220, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(190, 130, 120, 90);

  const imageData = ctx.getImageData(0, 0, 480, 320);
  const palette = extractPaletteFromImageData(imageData, 6);
  return {
    previewUrl: canvas.toDataURL('image/png'),
    width: 480,
    height: 320,
    isGeneratedSample: true,
    dominant: palette[0],
    palette,
    harmonies: generateColorHarmonies(palette[0].hex),
  };
}

/**
 * Rule-based Mock Color Harmony Recommendations (Section 4.5)
 */
export function generateColorHarmonies(baseHex) {
  const { r, g, b } = hexToRgb(baseHex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const safeS = Math.max(38, Math.min(82, s));
  const safeL = Math.max(35, Math.min(68, l));

  return [
    {
      title: '유사 무드 배색 (Analogous Flow)',
      description: '대표 색상과 인접한 색상환 각도로 자연스럽고 안정적인 브랜드 톤을 구성합니다.',
      colors: [
        { name: 'Base Tone', hex: baseHex },
        { name: 'Warm Shift', hex: hslToHex(h - 28, safeS, safeL) },
        { name: 'Cool Shift', hex: hslToHex(h + 28, safeS, safeL) },
        { name: 'Soft Surface', hex: hslToHex(h, Math.max(20, safeS - 30), 94) },
      ],
    },
    {
      title: '대비 강조 배색 (Complementary Accent)',
      description: '핵심 CTA 버튼이나 포스터 타이포그래피에 시선을 집중시키는 보색 기반 배색입니다.',
      colors: [
        { name: 'Primary', hex: baseHex },
        { name: 'Complement Accent', hex: hslToHex(h + 180, safeS, safeL) },
        { name: 'Deep Ink', hex: hslToHex(h + 180, 28, 16) },
        { name: 'Clean Canvas', hex: hslToHex(h, 18, 97) },
      ],
    },
    {
      title: 'FLoD 시그니처 매칭 (Brand Harmony)',
      description: '추출된 대표 컬러를 FLoD의 Sky Blue · Mint 아이덴티티와 조화시킨 워크스페이스 팔레트입니다.',
      colors: [
        { name: 'Extracted Key', hex: baseHex },
        { name: 'FLoD Mint', hex: '#4FE2D7' },
        { name: 'FLoD Sky Blue', hex: '#85B9FA' },
        { name: 'Studio Black', hex: '#000000' },
      ],
    },
  ];
}

