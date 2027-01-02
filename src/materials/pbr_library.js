import * as THREE from 'three';

/**
 * Curated Wall Paint Swatches (including exact Sage Gray-Green from Brendan's Wine-Cooler Mockup)
 */
export const WALL_SWATCHES = [
  { id: 'sage_mockup', name: 'Mockup Saliegroen', code: 'Flexa / Mockup', hex: '#B5BCB0' },
  { id: 'ral_9010', name: 'Zuiver Wit', code: 'RAL 9010', hex: '#F3F1EA' },
  { id: 'warm_greige', name: 'Warm Greige', code: ' Atelier Greige', hex: '#C8C1B6' },
  { id: 'tranquil_dawn', name: 'Tranquil Dawn', code: 'Flexa 2020', hex: '#C7CFC8' },
  { id: 'sandy_linen', name: 'Zand & Linnen', code: 'Zaanse Klei', hex: '#DDD4C5' },
  { id: 'ral_9016', name: 'Verkeerswit', code: 'RAL 9016', hex: '#F6F7F5' },
  { id: 'soft_taupe', name: 'Zacht Taupe', code: 'Kalk Taupe', hex: '#B2A79B' },
  { id: 'terracotta', name: 'Warm Terracotta', code: 'De Werf Steen', hex: '#B87B64' },
  { id: 'nordic_petrol', name: 'Diep Petrol', code: 'Noordzee Blauw', hex: '#37505C' },
];

/**
 * Curated Window Dressing (Plisségordijnen & Wave Inbetweens) Fabric Colors
 */
export const WINDOW_DRESSING_SWATCHES = [
  { id: 'off_white', name: 'Gebroken Wit', hex: '#F3EFE6' },
  { id: 'sand_linen', name: 'Zand Linnen', hex: '#D8CEBE' },
  { id: 'warm_taupe', name: 'Warm Taupe', hex: '#B5AA9A' },
  { id: 'sage_green', name: 'Saliegroen', hex: '#9AA696' },
  { id: 'pearl_grey', name: 'Parelgrijs', hex: '#CFCFCF' },
  { id: 'anthracite', name: 'Antraciet', hex: '#3E4145' },
];

/**
 * Tile Presets (Locked As-Built Heldergrijs is #1 Default; extras available when Sandbox is unlocked)
 */
export const TILE_PRESETS = {
  heldergrijs: {
    id: 'heldergrijs',
    name: 'Design Heldergrijs Beton-Ciré (Besteld)',
    baseHex: '#BFC4C7',
    cloudHex: '#AEB3B7',
    floorGroutHex: '#878B8F',
    wallGroutHex: '#A4A8AC',
    roughness: 0.48,
    style: 'beton_cire',
  },
  travertine: {
    id: 'travertine',
    name: 'Zand Travertin (60×60 / 30×60)',
    baseHex: '#D8CEBE',
    cloudHex: '#C5B8A3',
    floorGroutHex: '#B7AA96',
    wallGroutHex: '#C8BCA9',
    roughness: 0.52,
    style: 'travertine',
  },
  zellige_sage: {
    id: 'zellige_sage',
    name: ' Handvorm Salie Zellige',
    baseHex: '#8A9A8B',
    cloudHex: '#738575',
    floorGroutHex: '#9FA39E',
    wallGroutHex: '#D8D6CF',
    roughness: 0.24,
    style: 'zellige',
  },
  terrazzo: {
    id: 'terrazzo',
    name: 'Modern Venetiaans Terrazzo',
    baseHex: '#D7D3CB',
    cloudHex: '#C6C1B7',
    floorGroutHex: '#ABA69D',
    wallGroutHex: '#BFBAB0',
    roughness: 0.38,
    style: 'terrazzo',
  },
  charcoal_slate: {
    id: 'charcoal_slate',
    name: 'Antraciet Leisteen Design',
    baseHex: '#46494D',
    cloudHex: '#373A3E',
    floorGroutHex: '#2E3134',
    wallGroutHex: '#3D4044',
    roughness: 0.56,
    style: 'beton_cire',
  },
};

/**
 * Deterministic PRNG so textures look consistent across reloads
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/**
 * Convert a grayscale height canvas into a crisp Tangent-Space Normal Map using a 3x3 Sobel filter
 */
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.0, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255.0;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function configureTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. Bodiax Tuna 330 Legian Visgraat XL Dryback PVC (762 x 152.4 mm = exact 5:1 herringbone)
 * Synthesizes seamless 45-degree rotated herringbone with Embossed-in-Register (EIR) wood grain,
 * per-plank subtle oak tone jitter, V-bevel plank seams, and pore roughness map.
 *
 * Math for seamless 5:1 herringbone in an unrotated UV tile:
 *   In plank grid space (unit = plank width w = 0.1524 m, plank length L = 5*w = 0.762 m):
 *   A stepped herringbone pattern repeats every N = 6 units along both u and v axes (L/w + 1 = 6)!
 *   Rotated by 45 deg, period along X & Z = 6 * w * sqrt(2) = 6 * 0.1524 * 1.41421356 = 1.29316 m!
 *   Verify: rotating (6w, 6w) and (6w, -6w) by 45 deg gives orthogonal tile period P = 6 * sqrt(2) * w = 1.29316 m!
 */
export function createBodiaxHerringboneTextures(size = 1024) {
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = heightC.width = roughC.width = size;
  albedoC.height = heightC.height = roughC.height = size;

  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const hImg = hCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  // Bodiax Tuna 330 Legian natural warm medium-brown oak base RGB
  const baseR = 156, baseG = 132, baseB = 104;
  const N = 5; // 5:1 plank ratio (762 x 152.4 mm)
  const period = N; // Wait: in herringbone, cell (iu, iv) belongs to plank:
  // Standard herringbone assignment on integer grid (iu, iv):
  // Let s = iu + iv. Actually let's check standard exact 5:1 herringbone formula!
  // For N:1 planks on a square unit grid (u, v):
  // Horizontal plank (length N along u, width 1 along v) vs Vertical plank (width 1 along u, length N along v):
  // Diagonal staircase offset: k = floor(u) - floor(v).
  // Modulo 2*N: m = ((floor(u) - floor(v)) % (2*N) + 2*N) % (2*N).
  // If m < N: horizontal plank! Its v-index is iv = floor(v), and its start iu0 = iv + m - m = floor(u) - m!
  // Wait: check if iu = iv + m -> m = iu - iv! For fixed iv, as iu goes iv, iv+1, ..., iv+N-1, m goes 0, 1, ..., N-1 (< N)! That's N consecutive cells along u (a horizontal N x 1 plank)!!
  // And when m >= N (m = N .. 2N-1): vertical plank! Fix iu: as iv goes iu-N, iu-(N+1)... wait: m = (iu - iv) mod 2N goes N, N+1, ..., 2N-1! That's N consecutive cells along v (a vertical 1 x N plank)!!
  // AND check the period of ((iu - iv) mod 2N) under 45-degree rotation!
  // Let x' in [0, 1), y' in [0, 1). Set u = N * (x' + y'), v = N * (x' - y')?
  // Check periodicity at x' -> x' + 1: u -> u + N, v -> v + N, so (u - v) -> (u - v) + 0! Wait: u and v both shift by integer N, AND (iu - iv) shifts by N - N = 0 (mod 2N)!!
  // Wait: what if N is odd (N=5)? At x'+1: u shifts by +5, v shifts by +5 -> (iu - iv) shifts by 0!
  // What about y' -> y' + 1? u shifts by +5, v shifts by -5 -> (iu - iv) shifts by +10 = 2*N = 0 (mod 2N)!!
  // WHOA!! u = 5*(x'+y'), v = 5*(x'-y') is 100% SEAMLESSLY PERIODIC AT BOTH x'+1 AND y'+1 WITH ZERO SEAMS!!
  // Let's check the physical world scale of 1 texture repeat (x' in 0..1, y' in 0..1):
  // Length of vector (dx'=1, dy'=0) in (u,v) space is sqrt(5^2 + 5^2) = 5 * sqrt(2) plank widths = 5 * 1.41421356 * 0.1524 m = 1.07763 m!
  // Every single plank in world space is GUARANTEED to be 762 mm x 152.4 mm at 45 degrees with ZERO tile seam!!

  const plankHash = (pType, pA, pB) => {
    // Wrap plank IDs cleanly modulo 10 for seamless color hashing
    const wA = ((pA % 10) + 10) % 10;
    const wB = ((pB % 10) + 10) % 10;
    let h = (pType * 73856093) ^ (wA * 19349663) ^ (wB * 83492791);
    h = ((h >>> 16) ^ h) * 0x45d9f3b;
    h = ((h >>> 16) ^ h) >>> 0;
    return (h % 1000) / 1000.0;
  };

  for (let py = 0; py < size; py++) {
    const yn = py / size;
    for (let px = 0; px < size; px++) {
      const xn = px / size;
      const u = N * (xn + yn) * 2.0; // *2 so period is 2N=10 along both diagonals -> 10*sqrt(2)*0.1524 = 2.155m world tile!
      const v = N * (xn - yn + 1.0) * 2.0;

      const iu = Math.floor(u);
      const iv = Math.floor(v);
      const fu = u - iu;
      const fv = v - iv;

      const m = (((iu - iv) % (2 * N)) + 2 * N) % (2 * N);
      let pType, idA, idB, along, across;
      if (m < N) {
        // Horizontal plank (length N along u, width 1 along v)
        pType = 0;
        idA = iu - m;
        idB = iv;
        along = (m + fu) / N; // 0..1 along 762mm length
        across = fv;          // 0..1 across 152.4mm width
      } else {
        // Vertical plank (width 1 along u, length N along v)
        pType = 1;
        const mv = m - N; // 0..N-1 as iv decreases
        idA = iu;
        idB = iv + mv;
        along = (mv + (1.0 - fv)) / N;
        across = fu;
      }

      const rnd = plankHash(pType, idA, idB);
      const rnd2 = plankHash(pType + 3, idB, idA);

      // Micro-bevel seam distance from plank border
      const distAcross = Math.min(across, 1.0 - across); // in plank widths (152.4mm)
      const distAlong = Math.min(along, 1.0 - along) * N; // in plank widths
      const edgeDist = Math.min(distAcross, distAlong);
      const bevelWidth = 0.028; // ~4 mm visual V-groove micro-bevel
      const bevel = edgeDist < bevelWidth ? edgeDist / bevelWidth : 1.0;

      // Cathedral + linear oak wood grain (EIR)
      const grainCoord = (across - 0.5 + (rnd2 - 0.5) * 0.35) * 18.0;
      const wave = Math.sin(along * Math.PI * 3.0 + rnd * 6.28) * 1.6;
      const ring = Math.sin(grainCoord + wave) * 0.5 + 0.5;
      const fineFiber = Math.sin(across * 130.0 + Math.sin(along * 22.0) * 2.0 + rnd * 12.0) * 0.5 + 0.5;
      const pore = Math.pow(fineFiber, 4.0);

      // Subtle knot occasionally
      const knotU = 0.25 + rnd2 * 0.5;
      const knotV = 0.3 + rnd * 0.4;
      const kd = Math.hypot((along - knotU) * 3.2, across - knotV);
      const knotDark = kd < 0.14 ? (1.0 - kd / 0.14) * 0.22 : 0.0;

      // Tone variation per plank (±6%) + grain modulation
      const plankShift = (rnd - 0.5) * 20.0;
      const grainShade = (ring - 0.5) * 15.0 - pore * 9.0 - knotDark * 48.0;
      const seamDarken = 0.52 + 0.48 * Math.pow(bevel, 0.55);

      const rVal = clampByte((baseR + plankShift + grainShade) * seamDarken);
      const gVal = clampByte((baseG + plankShift * 0.88 + grainShade * 0.86) * seamDarken);
      const bVal = clampByte((baseB + plankShift * 0.72 + grainShade * 0.72) * seamDarken);

      const idx = (py * size + px) * 4;
      aImg.data[idx] = rVal;
      aImg.data[idx + 1] = gVal;
      aImg.data[idx + 2] = bVal;
      aImg.data[idx + 3] = 255;

      // EIR Heightmap: plank bevel + oak grain relief + wood pores
      const hVal = clampByte(bevel * (185 + ring * 28 - pore * 32 - knotDark * 40));
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hVal;
      hImg.data[idx + 3] = 255;

      // Roughness map: pores & bevel grooves are rougher (0.55-0.75), smooth oak grain is satin (0.36-0.44)
      const roughFloat = 0.38 + pore * 0.14 + (1.0 - bevel) * 0.32 + (1.0 - ring) * 0.05;
      const roughByte = clampByte(roughFloat * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = roughByte;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    worldPeriodM: 2 * N * Math.SQRT2 * 0.1524, // 2.15526 m per UV repeat -> exact 762x152.4 mm planks!
    albedoCanvas: albedoC,
    heightCanvas: heightC,
    roughCanvas: roughC,
  };
}

/**
 * 2. Architectural Tile Texture Generator (Design Heldergrijs Beton-Ciré 45x45, 20x20, 30x60 liggend + Sandbox presets)
 */
export function createTilePBRSet(preset, cols = 4, rows = 4, size = 1024, groutOverrideHex = null) {
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = heightC.width = roughC.width = size;
  albedoC.height = heightC.height = roughC.height = size;

  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  const base = hexToRgb(preset.baseHex);
  const cloud = hexToRgb(preset.cloudHex);
  const grout = hexToRgb(groutOverrideHex || preset.wallGroutHex);
  const rand = mulberry32(cols * 97 + rows * 31 + base.r);

  // Fill grout base
  aCtx.fillStyle = `rgb(${grout.r},${grout.g},${grout.b})`;
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = 'rgb(70,70,70)';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(235,235,235)';
  rCtx.fillRect(0, 0, size, size);

  const cellW = size / cols;
  const cellH = size / rows;
  const groutPx = Math.max(2.5, Math.min(5.0, size / (Math.max(cols, rows) * 65)));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW + groutPx;
      const y0 = r * cellH + groutPx;
      const tw = cellW - groutPx * 2;
      const th = cellH - groutPx * 2;

      const tileShift = (rand() - 0.5) * 8;
      const tr = clampByte(base.r + tileShift);
      const tg = clampByte(base.g + tileShift);
      const tb = clampByte(base.b + tileShift);

      aCtx.fillStyle = `rgb(${tr},${tg},${tb})`;
      aCtx.fillRect(x0, y0, tw, th);

      // Raised tile plateau on heightmap
      const tileH = preset.style === 'zellige' ? 195 + (rand() - 0.5) * 35 : 220;
      hCtx.fillStyle = `rgb(${tileH | 0},${tileH | 0},${tileH | 0})`;
      hCtx.fillRect(x0, y0, tw, th);

      const baseRoughByte = clampByte(preset.roughness * 255);
      rCtx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
      rCtx.fillRect(x0, y0, tw, th);

      // Beton-cire / travertine / terrazzo surface mottling inside each tile
      const blotches = preset.style === 'terrazzo' ? 55 : 22;
      for (let b = 0; b < blotches; b++) {
        const bx = x0 + rand() * tw;
        const by = y0 + rand() * th;
        if (preset.style === 'terrazzo') {
          const rad = 2 + rand() * 8;
          const chipPalette = ['#8A8279', '#EAE6DF', '#5D6266', '#B59B82'];
          aCtx.fillStyle = chipPalette[(rand() * chipPalette.length) | 0];
          aCtx.beginPath();
          aCtx.ellipse(bx, by, rad, rad * (0.5 + rand() * 0.6), rand() * 3.14, 0, Math.PI * 2);
          aCtx.fill();
        } else {
          const rad = Math.max(tw, th) * (0.14 + rand() * 0.28);
          const grad = aCtx.createRadialGradient(bx, by, 1, bx, by, rad);
          const alpha = preset.style === 'zellige' ? 0.22 : 0.16;
          grad.addColorStop(0, `rgba(${cloud.r},${cloud.g},${cloud.b},${alpha})`);
          grad.addColorStop(1, `rgba(${cloud.r},${cloud.g},${cloud.b},0)`);
          aCtx.fillStyle = grad;
          aCtx.fillRect(x0, y0, tw, th);

          // Subtle trowel relief on heightmap
          const hGrad = hCtx.createRadialGradient(bx, by, 1, bx, by, rad * 0.8);
          hGrad.addColorStop(0, preset.style === 'zellige' ? 'rgba(255,255,255,0.12)' : 'rgba(180,180,180,0.08)');
          hGrad.addColorStop(1, 'rgba(220,220,220,0)');
          hCtx.fillStyle = hGrad;
          hCtx.fillRect(x0, y0, tw, th);
        }
      }

      // Soft bevel border inside tile edge
      hCtx.strokeStyle = 'rgb(145,145,145)';
      hCtx.lineWidth = 1.5;
      hCtx.strokeRect(x0 + 0.5, y0 + 0.5, tw - 1, th - 1);
    }
  }

  return { albedoCanvas: albedoC, heightCanvas: heightC, roughCanvas: roughC };
}

/**
 * 3. Wood Veneer Generator (Nebraska Eiken bathroom vanity, Natural Oak, Smoked Walnut)
 */
export function createWoodVeneerTextures(baseHex = '#8B7762', darkHex = '#695745', size = 512) {
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  albedoC.width = heightC.width = size;
  albedoC.height = heightC.height = size;
  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const aImg = aCtx.createImageData(size, size);
  const hImg = hCtx.createImageData(size, size);

  const c1 = hexToRgb(baseHex);
  const c2 = hexToRgb(darkHex);

  for (let y = 0; y < size; y++) {
    const yn = y / size;
    for (let x = 0; x < size; x++) {
      const xn = x / size;
      // Horizontal open-pore Nebraska Oak grain
      const wave = Math.sin(xn * Math.PI * 2.0) * 0.08 + Math.sin(xn * Math.PI * 6.0) * 0.02;
      const band = Math.sin((yn + wave) * Math.PI * 26.0) * 0.5 + 0.5;
      const fine = Math.sin(yn * 280.0 + Math.sin(xn * 18.0) * 3.0) * 0.5 + 0.5;
      const pore = Math.pow(fine, 5.0);
      const t = band * 0.65 + pore * 0.35;

      const idx = (y * size + x) * 4;
      aImg.data[idx] = clampByte(c1.r * (1 - t * 0.55) + c2.r * (t * 0.55));
      aImg.data[idx + 1] = clampByte(c1.g * (1 - t * 0.55) + c2.g * (t * 0.55));
      aImg.data[idx + 2] = clampByte(c1.b * (1 - t * 0.55) + c2.b * (t * 0.55));
      aImg.data[idx + 3] = 255;

      const hv = clampByte(210 - pore * 75 - band * 18);
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  return { albedoCanvas: albedoC, heightCanvas: heightC };
}

/**
 * 3b. B Bright "Bed Craft" & "Nachtkast Craft" Industrial Rustic Wild Oak Melamine Generator
 * Matches Bed_Craft_bed.pdf photos: warm honey-amber wild oak (#B07E4C) with golden sapwood flames,
 * organic dark knots (#3A2313) with swirling grain deflection, hairline check fissures, and horizontal grain orientation.
 */
export function createCraftWildOakTextures(size = 512) {
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = heightC.width = roughC.width = size;
  albedoC.height = heightC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const aImg = aCtx.createImageData(size, size);
  const hImg = hCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const mid = { r: 179, g: 126, b: 74 };   // #B37E4A honey wild oak
  const light = { r: 204, g: 154, b: 100 }; // #CC9A64 warm golden highlight
  const dark = { r: 122, g: 78, b: 43 };    // #7A4E2B deep cathedral grain
  const knotCol = { r: 54, g: 33, b: 19 };  // #362113 rustic dark oak knot

  // Deterministic rustic knots (u along horizontal plank length, v across plank height)
  const knots = [
    { u: 0.19, v: 0.34, rx: 0.048, ry: 0.028, str: 1.0 },
    { u: 0.63, v: 0.68, rx: 0.056, ry: 0.032, str: 0.95 },
    { u: 0.84, v: 0.24, rx: 0.036, ry: 0.022, str: 0.78 },
    { u: 0.42, v: 0.82, rx: 0.032, ry: 0.019, str: 0.70 },
  ];

  for (let y = 0; y < size; y++) {
    const vn = y / size;
    for (let x = 0; x < size; x++) {
      const un = x / size;

      // Subtle plank join lines (3 horizontal wild-oak staves per repeat)
      const stavePos = (vn * 3.0) % 1.0;
      const staveId = Math.floor(vn * 3.0);
      const staveSeam = Math.min(stavePos, 1.0 - stavePos);
      const seamMask = staveSeam < 0.012 ? 0.82 + (staveSeam / 0.012) * 0.18 : 1.0;
      const staveShift = (staveId === 1 ? 7 : staveId === 2 ? -6 : 1);

      // Compute grain deflection & darkening around rustic knots
      let knotMask = 0.0;
      let crackMask = 0.0;
      let deflect = 0.0;
      for (const k of knots) {
        let du = un - k.u;
        if (du > 0.5) du -= 1.0;
        if (du < -0.5) du += 1.0;
        const dv = vn - k.v;
        const ell = Math.hypot(du / k.rx, dv / k.ry);
        if (ell < 3.6) {
          deflect += (dv >= 0 ? 1 : -1) * Math.exp(-ell * 0.85) * 0.055 * k.str;
        }
        if (ell < 1.0) {
          const core = Math.pow(1.0 - ell, 1.35) * k.str;
          knotMask = Math.max(knotMask, core);
        }
        // Hairline horizontal check fissure extending out from knot core
        if (Math.abs(dv) < 0.0045 && Math.abs(du) < k.rx * 2.1) {
          const cFade = (1.0 - Math.abs(du) / (k.rx * 2.1)) * (1.0 - Math.abs(dv) / 0.0045);
          crackMask = Math.max(crackMask, cFade * 0.85 * k.str);
        }
      }

      const vFlow = vn + deflect + Math.sin(un * Math.PI * 2.0 + staveId * 1.7) * 0.025;
      const cat1 = Math.sin(vFlow * Math.PI * 20.0 + Math.sin(un * Math.PI * 4.0) * 1.4) * 0.5 + 0.5;
      const cat2 = Math.sin(vFlow * Math.PI * 46.0 + un * Math.PI * 2.0) * 0.5 + 0.5;
      const fine = Math.sin(vFlow * 310.0 + Math.sin(un * 24.0) * 2.5) * 0.5 + 0.5;
      const pore = Math.pow(fine, 5.5);

      const flame = Math.pow(cat1, 1.5) * 0.65 + cat2 * 0.35;
      let r = mid.r + staveShift;
      let g = mid.g + staveShift * 0.78;
      let b = mid.b + staveShift * 0.55;

      // Blend light sapwood flames & dark cathedral latewood
      if (flame > 0.55) {
        const lt = (flame - 0.55) / 0.45;
        r = r * (1 - lt * 0.55) + light.r * (lt * 0.55);
        g = g * (1 - lt * 0.55) + light.g * (lt * 0.55);
        b = b * (1 - lt * 0.55) + light.b * (lt * 0.55);
      } else {
        const dt = (0.55 - flame) / 0.55;
        r = r * (1 - dt * 0.62) + dark.r * (dt * 0.62);
        g = g * (1 - dt * 0.62) + dark.g * (dt * 0.62);
        b = b * (1 - dt * 0.62) + dark.b * (dt * 0.62);
      }

      // Open oak pores
      r -= pore * 22;
      g -= pore * 17;
      b -= pore * 12;

      // Rustic knots & check fissures
      const kBlend = Math.min(1.0, knotMask * 0.92 + crackMask * 0.78);
      r = (r * (1 - kBlend) + knotCol.r * kBlend) * seamMask;
      g = (g * (1 - kBlend) + knotCol.g * kBlend) * seamMask;
      b = (b * (1 - kBlend) + knotCol.b * kBlend) * seamMask;

      const idx = (y * size + x) * 4;
      aImg.data[idx] = clampByte(r);
      aImg.data[idx + 1] = clampByte(g);
      aImg.data[idx + 2] = clampByte(b);
      aImg.data[idx + 3] = 255;

      const hv = clampByte((206 - pore * 65 - (1 - flame) * 24 - kBlend * 58) * seamMask);
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv;
      hImg.data[idx + 3] = 255;

      // Satin melamine finish (0.44 base, 0.68 in pores/knots)
      const rv = clampByte((0.44 + pore * 0.16 + kBlend * 0.18 + (1 - seamMask) * 0.2) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return { albedoCanvas: albedoC, heightCanvas: heightC, roughCanvas: roughC };
}

/**
 * 4. Fine Micro-Texture Normal Generators (Plaster Wall, Composiet Raven Quartz, Woven Boucle Fabric, Blok B1 Brick)
 */
export function createMicroNoiseHeightCanvas(size = 256, scale = 1.0, seed = 42) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(seed);
  for (let i = 0; i < size * size; i++) {
    const v = clampByte(128 + (rand() - 0.5) * 90 * scale);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function createComposietRavenTextures(size = 512) {
  const albedoC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = roughC.width = size;
  albedoC.height = roughC.height = size;
  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const rand = mulberry32(15532688);

  for (let i = 0; i < size * size; i++) {
    const r = rand();
    let shade = 27 + (rand() - 0.5) * 7; // Deep charcoal Raven base #1B1C1E
    let rough = 36; // ~0.14 polished stone roughness
    if (r > 0.965) {
      shade += 22; // Fine light quartz mineral fleck
      rough = 24;
    } else if (r < 0.05) {
      shade -= 9;  // Dark obsidian fleck
      rough = 48;
    }
    const idx = i * 4;
    aImg.data[idx] = clampByte(shade);
    aImg.data[idx + 1] = clampByte(shade + 1);
    aImg.data[idx + 2] = clampByte(shade + 3);
    aImg.data[idx + 3] = 255;

    rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rough;
    rImg.data[idx + 3] = 255;
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return { albedoCanvas: albedoC, roughCanvas: roughC };
}

export function createFabricHeightCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(888);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 64) * 0.5 + 0.5;
      const weft = Math.sin((y / size) * Math.PI * 64) * 0.5 + 0.5;
      const weave = ((x >> 2) + (y >> 2)) % 2 === 0 ? warp : weft;
      const v = clampByte(110 + weave * 95 + (rand() - 0.5) * 35);
      const idx = (y * size + x) * 4;
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function createBlokB1BrickTextures(size = 512) {
  // Blok B1 Oranje/rood genuanceerd halfsteens wf50 (210x50mm + 12.5mm mortar)
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  albedoC.width = heightC.width = size;
  albedoC.height = heightC.height = size;
  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const rand = mulberry32(7201);

  aCtx.fillStyle = '#9C9488'; // Warm grey-sand slightly recessed mortar
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = 'rgb(65,65,65)';
  hCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 4;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + mortar * 0.5;
      const by = r * rowH + mortar * 0.5;
      const bw = colW - mortar;
      const bh = rowH - mortar;

      const nu = rand();
      const rr = clampByte(168 + (nu - 0.5) * 46);
      const gg = clampByte(84 + (nu - 0.5) * 28);
      const bb = clampByte(54 + (nu - 0.5) * 22);
      aCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      aCtx.fillRect(bx, by, bw, bh);

      const hv = 205 + ((rand() - 0.5) * 30) | 0;
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(bx, by, bw, bh);
    }
  }
  return { albedoCanvas: albedoC, heightCanvas: heightC };
}

/**
 * Central Material Library Class managing live color/tile/sheen swaps without memory leaks
 */
export class B72MaterialLibrary {
  constructor() {
    this.wallMaterials = new Map();
    this._initSharedMaps();
    this._initCoreMaterials();
  }

  _initSharedMaps() {
    // 1. Bodiax Tuna 330 Legian Herringbone XL
    const hb = createBodiaxHerringboneTextures(1024);
    this.herringbonePeriodM = hb.worldPeriodM;
    this.hbAlbedo = configureTexture(hb.albedoCanvas, 1, 1, true);
    this.hbRough = configureTexture(hb.roughCanvas, 1, 1, false);
    this.hbNormal = heightCanvasToNormalTexture(hb.heightCanvas, 2.2, 1, 1);

    // 2. Plaster micro-normal
    const plasterH = createMicroNoiseHeightCanvas(256, 0.7, 101);
    this.plasterNormal = heightCanvasToNormalTexture(plasterH, 0.65, 6, 4);

    // 3. Composiet Raven quartz
    const raven = createComposietRavenTextures(512);
    this.ravenAlbedo = configureTexture(raven.albedoCanvas, 2, 2, true);
    this.ravenRough = configureTexture(raven.roughCanvas, 2, 2, false);
    this.ravenNormal = heightCanvasToNormalTexture(createMicroNoiseHeightCanvas(256, 0.35, 202), 0.35, 4, 4);

    // 4. Nebraska Eiken wood veneer
    const neb = createWoodVeneerTextures('#8B7762', '#645240', 512);
    this.nebraskaAlbedo = configureTexture(neb.albedoCanvas, 1, 1, true);
    this.nebraskaNormal = heightCanvasToNormalTexture(neb.heightCanvas, 1.4, 1, 1);

    const oak = createWoodVeneerTextures('#B89B74', '#8F734E', 512);
    this.naturalOakAlbedo = configureTexture(oak.albedoCanvas, 1, 1, true);
    this.naturalOakNormal = heightCanvasToNormalTexture(oak.heightCanvas, 1.3, 1, 1);

    const walnut = createWoodVeneerTextures('#584334', '#38281D', 512);
    this.walnutAlbedo = configureTexture(walnut.albedoCanvas, 1, 1, true);
    this.walnutNormal = heightCanvasToNormalTexture(walnut.heightCanvas, 1.3, 1, 1);

    // 4b. B Bright "Bed Craft" Industrial Rustic Wild Oak Melamine
    const craftOak = createCraftWildOakTextures(512);
    this.craftOakAlbedo = configureTexture(craftOak.albedoCanvas, 1, 1, true);
    this.craftOakRough = configureTexture(craftOak.roughCanvas, 1, 1, false);
    this.craftOakNormal = heightCanvasToNormalTexture(craftOak.heightCanvas, 1.55, 1, 1);

    // 5. Fabric weave normal
    this.fabricNormal = heightCanvasToNormalTexture(createFabricHeightCanvas(256), 1.3, 8, 8);

    // 6. Blok B1 Oranje-rood brick
    const brick = createBlokB1BrickTextures(512);
    this.brickAlbedo = configureTexture(brick.albedoCanvas, 3, 3, true);
    this.brickNormal = heightCanvasToNormalTexture(brick.heightCanvas, 2.4, 3, 3);
  }

  _initCoreMaterials() {
    // Bodiax Herringbone Floor (UVs scaled directly in meters / worldPeriodM)
    this.bodiaxFloor = new THREE.MeshPhysicalMaterial({
      map: this.hbAlbedo,
      normalMap: this.hbNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: this.hbRough,
      roughness: 1.0,
      metalness: 0.0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.38,
    });

    // Ceiling Spuitpleisterwerk
    this.ceilingPlaster = new THREE.MeshStandardMaterial({
      color: 0xf6f6f3,
      normalMap: this.plasterNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.92,
      metalness: 0.0,
    });

    // RAL 9010 Modern MDF Plinths (90 x 12 mm, semi-matte lacquer)
    this.plinthRal9010 = new THREE.MeshPhysicalMaterial({
      color: 0xf4f2eb,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.32,
    });

    // EBC White Lion Upgraded Doors & Transom-less Steel Frames
    this.doorWhiteLion = new THREE.MeshPhysicalMaterial({
      color: 0xf3f3ef,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.15,
      clearcoatRoughness: 0.35,
    });
    this.steelFrameWhite = new THREE.MeshStandardMaterial({
      color: 0xf5f5f1,
      roughness: 0.34,
      metalness: 0.08,
    });
    this.entranceDoorGrijsbruin = new THREE.MeshStandardMaterial({
      color: 0x59514b,
      roughness: 0.52,
      metalness: 0.04,
    });

    // Blok B1 Mahoniebruin Exterior Frames & Brick
    this.mahonieFrame = new THREE.MeshStandardMaterial({
      color: 0x482c23,
      roughness: 0.42,
      metalness: 0.25,
    });
    this.blokB1Brick = new THREE.MeshStandardMaterial({
      map: this.brickAlbedo,
      normalMap: this.brickNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.86,
      metalness: 0.0,
    });
    this.stoneSill = new THREE.MeshPhysicalMaterial({
      color: 0xe6e4df,
      roughness: 0.32,
      clearcoat: 0.25,
    });
    this.hardsteenThreshold = new THREE.MeshPhysicalMaterial({
      color: 0x35383b,
      roughness: 0.42,
      clearcoat: 0.15,
    });

    // Bruynzeel Kitchen: Kristalgrijs Atlas Laser + Composiet Raven Gepolijst
    this.bruynzeelKristalgrijs = new THREE.MeshPhysicalMaterial({
      color: 0xdcdedc,
      normalMap: this.plasterNormal,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughness: 0.68,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.55,
    });
    this.cabinetShadowGap = new THREE.MeshStandardMaterial({
      color: 0x26282a,
      roughness: 0.9,
    });
    this.composietRaven = new THREE.MeshPhysicalMaterial({
      map: this.ravenAlbedo,
      roughnessMap: this.ravenRough,
      normalMap: this.ravenNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.95, // modulated by roughnessMap (~0.14)
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.11,
      ior: 1.54,
    });

    // Metals & Appliances
    this.rvsBrushed = new THREE.MeshStandardMaterial({
      color: 0xd4d7d9,
      roughness: 0.28,
      metalness: 0.92,
    });
    this.chromePolished = new THREE.MeshPhysicalMaterial({
      color: 0xf2f5f7,
      roughness: 0.07,
      metalness: 1.0,
      clearcoat: 0.4,
    });
    this.matteBlackMetal = new THREE.MeshStandardMaterial({
      color: 0x1a1b1d,
      roughness: 0.42,
      metalness: 0.78,
    });
    this.brushedBrass = new THREE.MeshStandardMaterial({
      color: 0xc8a464,
      roughness: 0.28,
      metalness: 0.90,
    });
    this.blackApplianceGlass = new THREE.MeshPhysicalMaterial({
      color: 0x090a0b,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    });

    // Sanitary Ceramics & Nebraska Eiken Vanity
    this.sanitaryCeramic = new THREE.MeshPhysicalMaterial({
      color: 0xfafaf8,
      roughness: 0.09,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    });
    this.nebraskaEiken = new THREE.MeshPhysicalMaterial({
      map: this.nebraskaAlbedo,
      normalMap: this.nebraskaNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.58,
      clearcoat: 0.08,
    });
    this.naturalOak = new THREE.MeshPhysicalMaterial({
      map: this.naturalOakAlbedo,
      normalMap: this.naturalOakNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.52,
      clearcoat: 0.10,
    });
    this.smokedWalnut = new THREE.MeshPhysicalMaterial({
      map: this.walnutAlbedo,
      normalMap: this.walnutNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.48,
      clearcoat: 0.14,
    });
    this.craftWildOak = new THREE.MeshPhysicalMaterial({
      map: this.craftOakAlbedo,
      roughnessMap: this.craftOakRough,
      normalMap: this.craftOakNormal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughness: 1.0, // modulated by craftOakRough (~0.44-0.68)
      metalness: 0.0,
      clearcoat: 0.10,
      clearcoatRoughness: 0.42,
    });

    // Physical Glass Variants (CONNECTION G4 clear panes, Exterior HR++, Shower Screen, Wine Cooler)
    this.clearArchitecturalGlass = new THREE.MeshPhysicalMaterial({
      color: 0x18211f, // near-black diffuse: glass has no diffuse term, so sunlit panes must not turn milky
      transparent: true,
      opacity: 0.14,
      roughness: 0.04,
      metalness: 0.0,
      ior: 1.52,
      reflectivity: 0.55,
      depthWrite: false,
    });
    this.flutedShowerGlass = new THREE.MeshPhysicalMaterial({
      color: 0xeef5f4,
      transparent: true,
      opacity: 0.42,
      roughness: 0.28,
      normalMap: this.fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.05),
      ior: 1.52,
      depthWrite: false,
    });
    this.wineCoolerGlass = new THREE.MeshPhysicalMaterial({
      color: 0x161412,
      transparent: true,
      opacity: 0.56,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.9,
      depthWrite: false,
    });

    // Exterior Motorized Solar Screen Mesh (20.10.10 Charcoal Fiberglass Zip-Screen)
    this.solarScreenMesh = new THREE.MeshStandardMaterial({
      color: 0x2c2e30,
      transparent: true,
      opacity: 0.76,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });

    // Wet-room tile materials (initialized to Signed As-Built Heldergrijs!)
    this.wetFloorTileMat = new THREE.MeshPhysicalMaterial({ roughness: 0.48, clearcoat: 0.14 });
    this.wetShowerTileMat = new THREE.MeshPhysicalMaterial({ roughness: 0.50, clearcoat: 0.14 });
    this.wetWallTileMat = new THREE.MeshPhysicalMaterial({ roughness: 0.44, clearcoat: 0.18 });
    this.applyWetroomTilePreset('heldergrijs');

    // Kitchen Backsplash dynamic material (defaults to matching Kitchen wall paint)
    this.kitchenBacksplashMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#B5BCB0'),
      normalMap: this.plasterNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.84,
    });
  }

  /**
   * Get or create a named paintable wall or ceiling zone material so individual accent surfaces or global paint updates are instant (0 ms)
   */
  getWallMaterial(zoneId, initialHex = null, initialRoughness = null) {
    if (!this.wallMaterials.has(zoneId)) {
      const isCeiling = zoneId.startsWith('ceiling_');
      const hex = initialHex ?? (isCeiling ? '#F6F6F3' : '#B5BCB0');
      const roughness = initialRoughness ?? (isCeiling ? 0.90 : 0.86);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        normalMap: this.plasterNormal,
        normalScale: new THREE.Vector2(isCeiling ? 0.28 : 0.24, isCeiling ? 0.28 : 0.24),
        roughness,
        metalness: 0.0,
      });
      mat.userData = { zoneId, hex, isCeiling };
      this.wallMaterials.set(zoneId, mat);
    }
    return this.wallMaterials.get(zoneId);
  }

  setWallColor(zoneIdOrAll, hex, roughness = 0.86) {
    const syncBacksplash = () => {
      if (!this._backsplashMode || this._backsplashMode === 'paint' || this._backsplashMode === 'upstand') {
        this.kitchenBacksplashMat.map = null;
        this.kitchenBacksplashMat.normalMap = this.plasterNormal;
        this.kitchenBacksplashMat.color.set(hex);
        this.kitchenBacksplashMat.roughness = roughness;
        this.kitchenBacksplashMat.clearcoat = 0.0;
        this.kitchenBacksplashMat.needsUpdate = true;
      }
    };

    if (zoneIdOrAll === 'all' || zoneIdOrAll === 'all_walls') {
      for (const [zoneId, mat] of this.wallMaterials.entries()) {
        if (zoneId.startsWith('ceiling_')) continue;
        mat.color.set(hex);
        mat.roughness = roughness;
        mat.userData.hex = hex;
      }
      syncBacksplash();
    } else if (zoneIdOrAll === 'all_ceilings') {
      for (const [zoneId, mat] of this.wallMaterials.entries()) {
        if (!zoneId.startsWith('ceiling_')) continue;
        mat.color.set(hex);
        mat.roughness = roughness;
        mat.userData.hex = hex;
      }
    } else if (zoneIdOrAll === 'all_walls_ceilings') {
      for (const mat of this.wallMaterials.values()) {
        mat.color.set(hex);
        mat.roughness = roughness;
        mat.userData.hex = hex;
      }
      syncBacksplash();
    } else {
      const mat = this.getWallMaterial(zoneIdOrAll);
      mat.color.set(hex);
      mat.roughness = roughness;
      mat.userData.hex = hex;
      if (zoneIdOrAll === 'wall_kitchen_north') {
        syncBacksplash();
      }
    }
  }

  setBacksplashStyle(mode) {
    this._backsplashMode = mode;
    const northWallHex = this.getWallMaterial('wall_kitchen_north').userData.hex || '#B5BCB0';
    if (mode === 'paint' || mode === 'upstand') {
      this.kitchenBacksplashMat.map = null;
      this.kitchenBacksplashMat.normalMap = this.plasterNormal;
      this.kitchenBacksplashMat.color.set(northWallHex);
      this.kitchenBacksplashMat.roughness = 0.82;
      this.kitchenBacksplashMat.clearcoat = 0.0;
    } else if (mode === 'raven_slab') {
      this.kitchenBacksplashMat.map = this.ravenAlbedo;
      this.kitchenBacksplashMat.normalMap = this.ravenNormal;
      this.kitchenBacksplashMat.color.set('#ffffff');
      this.kitchenBacksplashMat.roughness = 0.16;
      this.kitchenBacksplashMat.clearcoat = 0.72;
    } else if (mode === 'zellige_tile') {
      const t = createTilePBRSet(TILE_PRESETS.zellige_sage, 8, 4, 512, '#DEDAD2');
      this.kitchenBacksplashMat.map = configureTexture(t.albedoCanvas, 2.2, 1.1, true);
      this.kitchenBacksplashMat.normalMap = heightCanvasToNormalTexture(t.heightCanvas, 1.8, 2.2, 1.1);
      this.kitchenBacksplashMat.color.set('#ffffff');
      this.kitchenBacksplashMat.roughness = 0.22;
      this.kitchenBacksplashMat.clearcoat = 0.65;
    }
    this.kitchenBacksplashMat.needsUpdate = true;
  }

  applyWetroomTilePreset(presetId, customGroutHex = null) {
    const preset = TILE_PRESETS[presetId] || TILE_PRESETS.heldergrijs;

    // 45x45 cm floor tiles (4x4 tiles = 1.80 x 1.80 m repeat)
    const fl = createTilePBRSet(preset, 4, 4, 1024, customGroutHex || preset.floorGroutHex);
    this.wetFloorTileMat.map = configureTexture(fl.albedoCanvas, 1, 1, true);
    this.wetFloorTileMat.normalMap = heightCanvasToNormalTexture(fl.heightCanvas, 1.8, 1, 1);
    this.wetFloorTileMat.normalScale.set(0.65, 0.65);
    this.wetFloorTileMat.roughness = preset.roughness;
    this.wetFloorTileMat.needsUpdate = true;

    // 20x20 cm shower zone tiles (6x6 tiles = 1.20 x 1.20 m repeat)
    const sh = createTilePBRSet(preset, 6, 6, 512, customGroutHex || preset.floorGroutHex);
    this.wetShowerTileMat.map = configureTexture(sh.albedoCanvas, 1, 1, true);
    this.wetShowerTileMat.normalMap = heightCanvasToNormalTexture(sh.heightCanvas, 2.0, 1, 1);
    this.wetShowerTileMat.normalScale.set(0.7, 0.7);
    this.wetShowerTileMat.roughness = Math.min(0.62, preset.roughness + 0.04);
    this.wetShowerTileMat.needsUpdate = true;

    // 30x60 cm horizontal (liggend) wall tiles (3 cols x 6 rows = 1.80 m wide x 1.80 m tall repeat)
    const wl = createTilePBRSet(preset, 3, 6, 1024, customGroutHex || preset.wallGroutHex);
    this.wetWallTileMat.map = configureTexture(wl.albedoCanvas, 1, 1, true);
    this.wetWallTileMat.normalMap = heightCanvasToNormalTexture(wl.heightCanvas, 1.8, 1, 1);
    this.wetWallTileMat.normalScale.set(0.65, 0.65);
    this.wetWallTileMat.roughness = Math.max(0.2, preset.roughness - 0.04);
    this.wetWallTileMat.clearcoat = preset.style === 'zellige' ? 0.65 : 0.18;
    this.wetWallTileMat.needsUpdate = true;
  }

  createUpholsteryMaterial(hex = '#7B776F', roughness = 0.88) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      normalMap: this.fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness,
      metalness: 0.0,
    });
  }
}
