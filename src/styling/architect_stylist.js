/**
 * ZAAM De Werf — B72 Automated Interior Design Architect Engine
 *
 * Bridges Sanzo Wada's "A Dictionary of Color Combinations" (159 swatches, 348 combinations)
 * with residential interior architecture best practices:
 *   1. Perceptual OKLab color mixing (avoiding low-chroma oklch hue instability per Modern Web Guidance)
 *   2. Light Reflectance Value (LRV) & Zaandam orientation rules (158° SSE sun, 248° WSW sunset, windowless Hal >= 65% LRV)
 *   3. 60 – 30 – 10 spatial proportioning (60% calm chalk walls, 30% feature plane/upholstery/plissé, 10% pure Wada textile accents)
 *   4. Fixed B72 material anchors: Bodiax Legian herringbone floor, B Bright Bed Craft wild oak + black steel,
 *      Bruynzeel Kristalgrijs + Composiet Raven kitchen, Blok B1 Mahoniebruin frames, and Heldergrijs wetrooms.
 */

import {
  SANZO_WADA_COLORS,
  SANZO_WADA_COMBINATIONS,
  getWadaCombination,
} from '../data/sanzo_wada_dictionary.js';
import { normalizeConcept, sanitizeHex } from '../state/concept_share.js';

export const B72_FIXED_ANCHORS = {
  bodiaxLegian: { name: 'Bodiax Legian Visgraat Vloer', hex: '#9C8468' },
  bedCraftOak: { name: 'B Bright Bed Craft Wild Eiken', hex: '#B07E4C' },
  bedCraftSteel: { name: 'Zwart Staal & Composiet Raven', hex: '#1C1D1F' },
  bruynzeelKristalgrijs: { name: 'Bruynzeel Kristalgrijs Keuken', hex: '#DCDEDC' },
  mahonieFrame: { name: 'Blok B1 Mahoniebruin Kozijnen', hex: '#4A2C23' },
  plinthRal9010: { name: 'RAL 9010 Plinten & Deuren', hex: '#F4F2EB' },
  heldergrijsTile: { name: 'Beton-Ciré Heldergrijs Tegels', hex: '#BFC4C7' },
  nebraskaVanity: { name: 'Square 120 Nebraska Eiken', hex: '#8B7762' },
};

// ============================================================================
// PERCEPTUAL COLOR SCIENCE: sRGB <-> Linear RGB <-> OKLab & CIE LRV
// ============================================================================

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

export function hexToRgb01(hex) {
  const clean = sanitizeHex(hex, '#808080').slice(1);
  const n = parseInt(clean, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

export function rgb01ToHex({ r, g, b }) {
  const toByte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (
    '#' +
    [toByte(r), toByte(g), toByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Light Reflectance Value (LRV) on architectural 0..100% scale (CIE Y * 100)
 */
export function computeLrv(hex) {
  const { r, g, b } = hexToRgb01(hex);
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);
  return Number(((0.2126 * rl + 0.7152 * gl + 0.0722 * bl) * 100).toFixed(1));
}

/**
 * Bjorn Ottosson sRGB -> OKLab (L in 0..1, a/b ~ -0.4..+0.4, C = chroma)
 */
export function hexToOklab(hex) {
  const { r, g, b } = hexToRgb01(hex);
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  const l = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl;
  const m = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl;
  const s = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const bVal = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
  const C = Math.hypot(a, bVal);
  const h = (Math.atan2(bVal, a) * 180) / Math.PI;
  return { L, a, b: bVal, C, h: (h + 360) % 360 };
}

export function oklabToHex({ L, a, b }) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rl = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gl = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  return rgb01ToHex({
    r: linearToSrgb(rl),
    g: linearToSrgb(gl),
    b: linearToSrgb(bl),
  });
}

export function oklabDistance(hex1, hex2) {
  const c1 = hexToOklab(hex1);
  const c2 = hexToOklab(hex2);
  return Math.hypot(c1.L - c2.L, c1.a - c2.a, c1.b - c2.b);
}

/**
 * Perceptual Cartesian OKLab interpolation (avoids low-chroma polar hue shifts)
 */
export function mixOklab(hexA, hexB, weightB = 0.5) {
  const t = Math.max(0, Math.min(1, weightB));
  const cA = hexToOklab(hexA);
  const cB = hexToOklab(hexB);
  return oklabToHex({
    L: cA.L + (cB.L - cA.L) * t,
    a: cA.a + (cB.a - cA.a) * t,
    b: cA.b + (cB.b - cA.b) * t,
  });
}

// ============================================================================
// ARCHITECTURAL WALL & TEXTILE TRANSLATION (KALKMAT vs PURE WADA)
// ============================================================================

const WARM_CHALK_WHITE = '#F3F0E8';
const LUMINOUS_HAL_CHALK = '#F4F2EC';
const MINERAL_MID_NEUTRAL = '#88857E';

/**
 * Translate a raw Sanzo Wada pigment swatch for a specific spatial surface role
 */
export function translateSwatchForSurface(rawHex, role = 'dominant_60', mode = 'kalkmat') {
  const hex = sanitizeHex(rawHex, '#EAE6DC');
  if (mode === 'pure' && role !== 'ceiling_envelope' && role !== 'rug_ground') {
    if (role === 'hal_core') {
      // Even in pure mode, keep windowless hallway readable (lift slightly only if pitch-dark < 25% LRV)
      return computeLrv(hex) < 25 ? mixOklab(hex, LUMINOUS_HAL_CHALK, 0.65) : hex;
    }
    return hex;
  }

  if (role === 'accent_10') {
    // 10% cushions, throws & art always preserve 100% authentic Sanzo Wada pigment richness!
    return hex;
  }

  if (role === 'ceiling_envelope') {
    return mixOklab('#F6F6F3', hex, 0.14);
  }

  if (role === 'hal_core') {
    // Windowless Hal & Techniekruimte: enforce LRV >= 66% and calm chroma <= 0.032 for light bounce through CONNECTION G4
    let cur = mixOklab(hex, LUMINOUS_HAL_CHALK, 0.62);
    for (let i = 0; i < 6; i++) {
      const ok = hexToOklab(cur);
      if (computeLrv(cur) >= 66 && ok.C <= 0.034) break;
      cur = mixOklab(cur, LUMINOUS_HAL_CHALK, 0.28);
    }
    return cur;
  }

  if (role === 'dominant_60') {
    // 60% Primary room walls: soften high-chroma textile pigments into architectural chalk-matte paint (LRV 54..84%, C <= 0.048)
    let cur = hex;
    let ok = hexToOklab(cur);
    let lrv = computeLrv(cur);
    if (lrv < 54 || ok.C > 0.048) {
      cur = mixOklab(cur, WARM_CHALK_WHITE, 0.45);
    }
    for (let i = 0; i < 7; i++) {
      ok = hexToOklab(cur);
      lrv = computeLrv(cur);
      if (lrv >= 54 && ok.C <= 0.048) break;
      cur = mixOklab(cur, WARM_CHALK_WHITE, 0.26);
    }
    // Prevent washed-out pure white if original swatch had character (keep LRV <= 85%)
    if (computeLrv(cur) > 86 && computeLrv(hex) < 82) {
      cur = mixOklab(cur, hex, 0.18);
    }
    return cur;
  }

  if (role === 'feature_30') {
    // 30% Feature wall (e.g. wall_bedroom_east behind Bed Craft): allow dramatic depth (LRV 15..66%), cap neon chroma C <= 0.082
    let cur = hex;
    for (let i = 0; i < 5; i++) {
      const ok = hexToOklab(cur);
      if (ok.C <= 0.082) break;
      const damper = ok.L < 0.52 ? '#4A4946' : MINERAL_MID_NEUTRAL;
      cur = mixOklab(cur, damper, 0.24);
    }
    // Ensure Bed Craft wild-oak headboard (#B07E4C) stands out clearly against wall_bedroom_east!
    if (oklabDistance(cur, B72_FIXED_ANCHORS.bedCraftOak.hex) < 0.115) {
      const ok = hexToOklab(cur);
      cur = ok.L >= 0.58
        ? mixOklab(cur, WARM_CHALK_WHITE, 0.35)
        : mixOklab(cur, '#363836', 0.38);
    }
    return cur;
  }

  if (role === 'textile_30') {
    // Sofa upholstery & plissé blinds: calm tactile fabric chroma (C <= 0.088)
    let cur = hex;
    for (let i = 0; i < 4; i++) {
      if (hexToOklab(cur).C <= 0.088) break;
      cur = mixOklab(cur, '#BFB9AE', 0.25);
    }
    return cur;
  }

  if (role === 'rug_ground') {
    // Grounding wool rug under living lounge: warm light-to-mid woven neutral carrying the 60%/10% bridge
    let cur = mixOklab(hex, '#EAE4D8', 0.58);
    if (computeLrv(cur) < 42) cur = mixOklab(cur, '#EAE4D8', 0.45);
    return cur;
  }

  return hex;
}

// ============================================================================
// B72 HARMONY SCORER & 60-30-10 ROLE ASSIGNER ACROSS ALL 348 WADA COMBINATIONS
// ============================================================================

const ANCHOR_OK = Object.fromEntries(
  Object.entries(B72_FIXED_ANCHORS).map(([k, v]) => [k, hexToOklab(v.hex)])
);

function minOklabDistToTargets(swatchHex, targetKeys) {
  const s = hexToOklab(swatchHex);
  let best = Infinity;
  for (const k of targetKeys) {
    const t = ANCHOR_OK[k];
    const d = Math.hypot(s.L - t.L, s.a - t.a, s.b - t.b);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Score a Sanzo Wada combination (0..100) for architectural fit with Apartment B72
 * and optional user-locked seed color (`seedHex`)
 */
export function scoreCombinationForB72(comboId, seedHex = null) {
  const combo = getWadaCombination(comboId);
  if (!combo) return { score: 0, reasons: [] };

  const oklabs = combo.swatches.map((s) => ({ ...s, ok: hexToOklab(s.hex), lrv: computeLrv(s.hex) }));

  // 1. Warm wood affinity (Bodiax Legian floor, Bed Craft wild oak, Blok B1 Mahoniebruin)
  const woodDist = Math.min(
    ...combo.swatches.map((s) => minOklabDistToTargets(s.hex, ['bodiaxLegian', 'bedCraftOak', 'nebraskaVanity']))
  );
  const woodScore = Math.max(0, 1 - woodDist / 0.34) * 32;

  // 2. Mineral / neutral architectural bridge (Kristalgrijs kitchen, Heldergrijs tiles, RAL 9010 plinths)
  const mineralDist = Math.min(
    ...combo.swatches.map((s) => minOklabDistToTargets(s.hex, ['bruynzeelKristalgrijs', 'plinthRal9010', 'heldergrijsTile']))
  );
  const mineralScore = Math.max(0, 1 - mineralDist / 0.36) * 28;

  // 3. Value structure (60-30-10 tonal hierarchy: reward clear L spread + presence of at least one calm/light swatch)
  const Ls = oklabs.map((x) => x.ok.L);
  const Cs = oklabs.map((x) => x.ok.C);
  const lSpread = Math.max(...Ls) - Math.min(...Ls);
  const minChroma = Math.min(...Cs);
  const spreadScore = Math.min(1, lSpread / 0.32) * 22;
  const calmGroundScore = Math.max(0, 1 - minChroma / 0.16) * 18;

  let total = woodScore + mineralScore + spreadScore + calmGroundScore;

  // 4. Optional seed-color affinity when user locks an existing wall/sofa/PDF swatch
  let seedDist = null;
  if (seedHex) {
    seedDist = Math.min(
      ...combo.swatches.map((s) => Math.min(oklabDistance(s.hex, seedHex), oklabDistance(s.dmbkHex, seedHex)))
    );
    const seedBonus = Math.max(0, 1 - seedDist / 0.25) * 45;
    total = total * 0.58 + seedBonus;
  }

  const score = Math.max(35, Math.min(99, Math.round(total)));
  const reasons = [];
  if (woodDist < 0.15) reasons.push(' Brug met Bed Craft & Legian eiken');
  if (mineralDist < 0.15) reasons.push(' Past bij Kristalgrijs keuken');
  if (lSpread >= 0.24) reasons.push(' Sterk 60–30–10 lichtcontrast');
  if (seedDist !== null && seedDist < 0.09) reasons.push(' Bevat jouw gekozen ankerkleur');

  return { score, reasons, seedDist };
}

/**
 * Assign 60% Backdrop, 30% Secondary Volume, and 10% Accent roles from a 2-, 3-, or 4-color Wada combination
 */
export function assign60_30_10Roles(comboId, permutation = 0) {
  const combo = getWadaCombination(comboId);
  if (!combo) throw new Error(`Unknown Sanzo Wada combination: ${comboId}`);

  // 1. Enrich swatches with OKLab & wood-separation metrics
  const enriched = combo.swatches.map((sw) => {
    const ok = hexToOklab(sw.hex);
    const backdropSuitability = ok.L - ok.C * 1.35;
    const woodSep = oklabDistance(sw.hex, B72_FIXED_ANCHORS.bedCraftOak.hex);
    // For 30% architectural feature planes, prefer calmer chroma & distinct separation from Bed Craft oak
    const structureSuitability = -ok.C + woodSep * 0.42;
    return { ...sw, ok, lrv: computeLrv(sw.hex), backdropSuitability, structureSuitability };
  });

  // Pick lightest/calmest swatch first for 60%, then sort remaining from calm architectural 30% -> vivid 10% accents
  const byBackdrop = [...enriched].sort((a, b) => b.backdropSuitability - a.backdropSuitability);
  const first60 = byBackdrop[0];
  const rest = byBackdrop.slice(1).sort((a, b) => b.structureSuitability - a.structureSuitability);
  const ordered = [first60, ...rest];

  const n = ordered.length;
  const shift = ((permutation % n) + n) % n;
  const rotated = ordered.map((_, i) => ordered[(i + shift) % n]);

  const primary60 = rotated[0];
  const secondary30 = rotated[1 % n];
  const accent10A = rotated[2 % n];
  const accent10B = n >= 4 ? rotated[3 % n] : rotated[(n - 1) % n];

  return {
    combo,
    primary60,
    secondary30,
    accent10A,
    accent10B,
  };
}

function recommendClosetFinish(secondaryHex, accentHex) {
  const secOk = hexToOklab(secondaryHex);
  const accDistCraft = oklabDistance(accentHex, B72_FIXED_ANCHORS.bedCraftOak.hex);
  const secDistCraft = oklabDistance(secondaryHex, B72_FIXED_ANCHORS.bedCraftOak.hex);
  if (accDistCraft < 0.14 || secDistCraft < 0.15) return 'craft_eiken';
  if (secOk.L < 0.36) return 'craft_eiken';
  if (secOk.b < -0.02) return 'kristalgrijs';
  if (secOk.b > 0.04) return 'natural_oak';
  return 'white_lion';
}

/**
 * Apply any Sanzo Wada combination (1..348) onto a B72 Concept v2 following architectural rules
 */
export function applyWadaCombinationToConcept(
  currentConcept,
  comboId,
  {
    scope = 'all',          // 'all' | 'living' | 'bedroom'
    mode = 'kalkmat',       // 'kalkmat' | 'pure'
    permutation = 0,
    tintCeilings = true,
    presetMeta = null,
  } = {}
) {
  const next = normalizeConcept(structuredClone(currentConcept), currentConcept?.name || 'Sanzo Wada Concept');
  const roles = assign60_30_10Roles(comboId, permutation);

  const wall60 = translateSwatchForSurface(roles.primary60.hex, 'dominant_60', mode);
  const halWall = translateSwatchForSurface(roles.primary60.hex, 'hal_core', mode);
  const featureWall = translateSwatchForSurface(roles.secondary30.hex, 'feature_30', mode);
  const livingSecondaryWall = mode === 'kalkmat'
    ? mixOklab(wall60, featureWall, 0.42)
    : featureWall;

  const ceilTint = tintCeilings
    ? translateSwatchForSurface(roles.primary60.hex, 'ceiling_envelope', 'kalkmat')
    : '#F6F6F3';

  const plisseColor = mode === 'kalkmat'
    ? mixOklab(translateSwatchForSurface(roles.secondary30.hex, 'textile_30', 'kalkmat'), WARM_CHALK_WHITE, 0.48)
    : translateSwatchForSurface(roles.secondary30.hex, 'textile_30', 'pure');

  const sofaBase = mode === 'kalkmat'
    ? mixOklab(translateSwatchForSurface(roles.secondary30.hex, 'textile_30', 'kalkmat'), '#DDD5C7', 0.35)
    : translateSwatchForSurface(roles.secondary30.hex, 'textile_30', 'pure');

  const accentA = translateSwatchForSurface(roles.accent10A.hex, 'accent_10', mode);
  const accentB = translateSwatchForSurface(roles.accent10B.hex, 'accent_10', mode);
  const rugColor = translateSwatchForSurface(roles.primary60.hex, 'rug_ground', mode);
  const duvetColor = mixOklab(roles.primary60.hex, '#D8D2C6', 0.55);

  if (scope === 'all' || scope === 'living') {
    next.wallColors.wall_kitchen_north = wall60;
    next.wallColors.wall_living_south = wall60;
    next.wallColors.wall_living_east = wall60;
    next.wallColors.wall_living_west = livingSecondaryWall;
    next.wallColors.ceiling_woonkamer = ceilTint;

    next.furnitureState.sofaHex = sofaBase;
    next.furnitureState.sofaAccentHex = accentA;
    next.furnitureState.rugHex = rugColor;
    next.furnitureState.windowDressingHex = plisseColor;
  }

  if (scope === 'all') {
    next.wallColors.wall_hal = halWall;
    next.wallColors.wall_techniek = halWall;
    next.wallColors.ceiling_hal = ceilTint;
    next.wallColors.ceiling_techniek = ceilTint;
    next.wallColors.ceiling_badkamer = '#F6F6F3';
    next.wallColors.ceiling_toilet = '#F6F6F3';
  }

  if (scope === 'all' || scope === 'bedroom') {
    const bedPrimary = mode === 'kalkmat'
      ? mixOklab(wall60, WARM_CHALK_WHITE, 0.14)
      : wall60;
    next.wallColors.wall_bedroom_north = bedPrimary;
    next.wallColors.wall_bedroom_west = bedPrimary;
    next.wallColors.wall_bedroom_south = bedPrimary;
    next.wallColors.wall_bedroom_east = featureWall; // Headboard feature plane behind Bed Craft!
    next.wallColors.ceiling_slaapkamer = ceilTint;

    next.furnitureState.duvetHex = duvetColor;
    next.furnitureState.bedAccentPillowHex = accentA;
    next.furnitureState.bedThrowHex = accentB;
    next.furnitureState.closetFinish = presetMeta?.closetFinish || recommendClosetFinish(roles.secondary30.hex, roles.accent10A.hex);
    if (scope === 'all') {
      next.appState.laundryFinish = next.furnitureState.closetFinish === 'craft_eiken'
        ? 'kristalgrijs'
        : next.furnitureState.closetFinish;
    }
    if (scope === 'bedroom') {
      next.furnitureState.windowDressingHex = plisseColor;
    }
  }

  const swatchNames = roles.combo.swatches.map((s) => s.name).join(' · ');
  next.architectMeta = {
    presetId: presetMeta?.id || null,
    comboId: roles.combo.id,
    label: presetMeta?.title || `Wada #${roles.combo.id} (${swatchNames})`,
    mode,
  };
  if (presetMeta?.title) {
    next.name = presetMeta.title;
  } else {
    next.name = `Wada #${roles.combo.id} · ${roles.primary60.name}`;
  }

  return {
    concept: next,
    appliedRoles: {
      comboId: roles.combo.id,
      wall60,
      featureWall,
      halWall,
      sofaBase,
      plisseColor,
      accentA,
      accentB,
      swatches: roles.combo.swatches,
    },
  };
}

// ============================================================================
// 6 CURATED B72 ARCHITECT PRESETS (GROUNDED IN SANZO WADA COMBINATIONS)
// ============================================================================

export const CURATED_B72_STYLES = [
  {
    id: 'craft_industrial',
    title: 'Warm Industrieel Craft',
    subtitle: 'Wada #243 · Afgestemd op Bed Craft wild eiken & zwart staal',
    comboId: 243,
    permutation: 0,
    closetFinish: 'craft_eiken',
    rationale:
      'Ivory Buff op 60% wanden geeft lucht; Olive Green achter Bed Craft laat het 97 cm eiken hoofdbord spreken; Raw Sienna & Slate Color herhalen exact het wild eiken en de zwarte sledepoten.',
  },
  {
    id: 'zaans_erfgoed',
    title: 'Zaans Erfgoed & Salie',
    subtitle: 'Wada #171 · Glaucous Green, Pale Burnt Lake & Oker',
    comboId: 171,
    permutation: 0,
    closetFinish: 'kristalgrijs',
    rationale:
      'Verbindt de Zaanse saliegroene traditie en jouw Kristalgrijs keuken met warme baksteen-terracotta kussens (knipoog naar de gevelsteen van Blok B1).',
  },
  {
    id: 'japandi_ma',
    title: 'Japandi Rust & Ma (間)',
    subtitle: 'Wada #184 · Ivory Buff, Light Grayish Olive & Aarderoze',
    comboId: 184,
    permutation: 0,
    closetFinish: 'natural_oak',
    rationale:
      ' Zachte kalkmatte enveloppe (inclusief 14% meegetint plafond) met vergrijsd olijf op de TV- en hoofdbordwand en verfijnde warm-roze textielaccenten.',
  },
  {
    id: 'mineraal_kust',
    title: 'Licht Mineraal & Kust',
    subtitle: 'Wada #139 · Neutral Gray, Salvia Blue & Deep Indigo',
    comboId: 139,
    permutation: 0,
    closetFinish: 'white_lion',
    rationale:
      'Maximaliseert het 158° ZZO-daglicht en sluit naadloos aan op zowel de Kristalgrijs keuken als de Heldergrijs beton-ciré badkamer.',
  },
  {
    id: 'wabi_sabi_linnen',
    title: 'Wabi-Sabi Zand & Linnen',
    subtitle: 'Wada #292 · Pale Lemon, Ecru, Isabella & Kaneel',
    comboId: 292,
    permutation: 0,
    closetFinish: 'craft_eiken',
    rationale:
      'Tonaal gelaagd zand- en linnenpalet met lage contrasten dat warm oplicht tijdens het gouden avondlicht door het 248° WZW-keukenraam.',
  },
  {
    id: 'hotel_chic_contrast',
    title: 'Hotel Chic Donker Contrast',
    subtitle: 'Wada #229 · Neutral Gray, Deep Slate Olive & Goudgeel',
    comboId: 229,
    permutation: 0,
    closetFinish: 'smoked_walnut',
    rationale:
      ' Diep donker olijfgroen achter Bed Craft voor een intieme hotel-slaapkamer, gebalanceerd door lichte hal-/woonkamerwanden en goud-okeren kussens.',
  },
];

export function applyCuratedB72Preset(currentConcept, presetId, { mode = 'kalkmat', scope = 'all', tintCeilings = true } = {}) {
  const preset = CURATED_B72_STYLES.find((p) => p.id === presetId) || CURATED_B72_STYLES[0];
  return applyWadaCombinationToConcept(currentConcept, preset.comboId, {
    scope,
    mode,
    permutation: preset.permutation,
    tintCeilings,
    presetMeta: preset,
  });
}

/**
 * Filter & rank Sanzo Wada combinations by Collection (1..6), text/HEX search, and optional locked seed color
 */
export function queryWadaCombinations({
  collection = 0, // 0 = all, 1..6 = Swatch Collection 1..6 from A_dictionary_of_colors.pdf
  search = '',
  seedHex = null,
  limit = 36,
} = {}) {
  const q = String(search || '').trim().toLowerCase();
  const qHex = q.replace(/^#/, '');

  const results = [];
  for (const rawCombo of SANZO_WADA_COMBINATIONS) {
    const swatches = rawCombo.colors.map((idx) => SANZO_WADA_COLORS[idx]);

    if (collection >= 1 && collection <= 6) {
      if (!swatches.some((s) => s.collection === collection)) continue;
    }

    if (q) {
      const idMatch = `#${rawCombo.id}` === q || String(rawCombo.id) === q;
      const nameMatch = swatches.some((s) => s.name.toLowerCase().includes(q));
      const hexMatch = qHex.length >= 3 && swatches.some(
        (s) => s.hex.toLowerCase().includes(qHex) || s.dmbkHex.toLowerCase().includes(qHex)
      );
      if (!idMatch && !nameMatch && !hexMatch) continue;
    }

    const scored = scoreCombinationForB72(rawCombo.id, seedHex);
    results.push({
      id: rawCombo.id,
      size: swatches.length,
      swatches,
      score: scored.score,
      reasons: scored.reasons,
      seedDist: scored.seedDist,
    });
  }

  results.sort((a, b) => b.score - a.score || a.id - b.id);
  return {
    totalMatching: results.length,
    items: results.slice(0, limit),
  };
}

// ============================================================================
// LIVE 4-METRIC INTERIOR ARCHITECT AUDIT SCORECARD
// ============================================================================

export function evaluateArchitectAudit(conceptInput, clearances = []) {
  const c = normalizeConcept(conceptInput);
  const w = c.wallColors;

  // 1. Daylight & LRV Check (Woonkamer 158° ZZO / 248° WZW, Slaapkamer, Windowless Hal)
  const livingLrvs = [w.wall_kitchen_north, w.wall_living_west, w.wall_living_east, w.wall_living_south].map(computeLrv);
  const avgLivingLrv = Math.round(livingLrvs.reduce((a, b) => a + b, 0) / livingLrvs.length);
  const halLrv = Math.round(computeLrv(w.wall_hal));
  const bedHeadLrv = Math.round(computeLrv(w.wall_bedroom_east));

  let lrvStatus = 'ok';
  let lrvNote = `Woonkamer ${avgLivingLrv}% · Hal ${halLrv}% · Hoofdbordwand ${bedHeadLrv}%`;
  if (halLrv < 55) {
    lrvStatus = 'warn';
    lrvNote = `Raamloze Hal is donker (LRV ${halLrv}%, advies ≥65% voor licht via glasdeur)`;
  } else if (avgLivingLrv < 38) {
    lrvStatus = 'tip';
    lrvNote = `Woonkamer LRV (${avgLivingLrv}%) is intiem/donker; zet 2700K spots hoger bij bewolking`;
  }

  // 2. 60-30-10 Proportion & Wall Chroma Comfort
  const primaryChromas = [
    w.wall_kitchen_north,
    w.wall_living_east,
    w.wall_living_south,
    w.wall_bedroom_north,
  ].map((hex) => hexToOklab(hex).C);
  const maxWallChroma = Math.max(...primaryChromas);
  const accentChroma = Math.max(
    hexToOklab(c.furnitureState.sofaAccentHex).C,
    hexToOklab(c.furnitureState.bedAccentPillowHex).C,
    hexToOklab(c.furnitureState.bedThrowHex).C
  );

  let chromaStatus = 'ok';
  let chromaNote = `60% wanden rustig (C ${maxWallChroma.toFixed(2)}) · 10% textiel sprekend (C ${accentChroma.toFixed(2)})`;
  if (maxWallChroma > 0.095) {
    chromaStatus = 'warn';
    chromaNote = `Grote wanden zeer verzadigd (C ${maxWallChroma.toFixed(2)}) — gebruik 'Architectuur Kalkmat' tegen kleurreflectie`;
  } else if (maxWallChroma > 0.062) {
    chromaStatus = 'tip';
    chromaNote = `Uitgesproken wandkleur (C ${maxWallChroma.toFixed(2)}) — houd gordijnen en vloerkleed rustig`;
  }

  // 3. Wood & Fixed Material Harmony (Bed Craft wild oak #B07E4C, Legian floor #9C8468, Kristalgrijs #DCDEDC)
  const headboardContrast = oklabDistance(w.wall_bedroom_east, B72_FIXED_ANCHORS.bedCraftOak.hex);
  const kitchenContrast = oklabDistance(w.wall_kitchen_north, B72_FIXED_ANCHORS.bruynzeelKristalgrijs.hex);
  let woodStatus = 'ok';
  let woodNote = `Helder contrast met Bed Craft hoofdbord (ΔE ${headboardContrast.toFixed(2)}) & Kristalgrijs keuken`;
  if (headboardContrast < 0.095) {
    woodStatus = 'warn';
    woodNote = `Hoofdbordwand lijkt sterk op Bed Craft eiken (ΔE ${headboardContrast.toFixed(2)}) — kies meer contrast`;
  } else if (kitchenContrast < 0.035) {
    woodStatus = 'tip';
    woodNote = `Keukenwand vloeit ton-sur-ton samen met Kristalgrijs kasten (subtiel minimalistisch)`;
  }

  // 4. Sightline Flow (CONNECTION G4) & Walkway Ergonomics
  const halLivingDelta = oklabDistance(w.wall_hal, w.wall_living_east);
  const tightClearance = clearances.find((cl) => !cl.ok);
  let flowStatus = 'ok';
  let flowNote = 'Vloeiende zichtlijn door CONNECTION G4 glasdeur & ruime doorlopen (≥700 mm)';
  if (tightClearance) {
    flowStatus = 'tip';
    flowNote = `${tightClearance.label}: ${tightClearance.mm} mm (tip: verschuif of schakel extra meubel uit)`;
  } else if (halLivingDelta > 0.35) {
    flowStatus = 'tip';
    flowNote = 'Sterk kleurcontrast tussen Hal en Woonkamer door de heldere CONNECTION G4 glasdeur';
  }

  const weights = { ok: 25, tip: 20, warn: 12 };
  const overallScore = weights[lrvStatus] + weights[chromaStatus] + weights[woodStatus] + weights[flowStatus];

  return {
    overallScore,
    metrics: [
      { id: 'lrv', title: 'Daglicht & LRV', status: lrvStatus, detail: lrvNote },
      { id: 'chroma', title: '60–30–10 & Chroma', status: chromaStatus, detail: chromaNote },
      { id: 'materials', title: 'Bed Craft & Materialen', status: woodStatus, detail: woodNote },
      { id: 'flow', title: 'Zichtlijn & Ergonomie', status: flowStatus, detail: flowNote },
    ],
  };
}
