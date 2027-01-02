/**
 * ZAAM De Werf — B72 Canonical Concept v2 State, Default-Delta Compression & Zero-Backend URL Sharing
 *
 * Uses modern Web Platform APIs per Modern Web Guidance:
 *   - structuredClone for safe state snapshots
 *   - TextEncoder / TextDecoder for UTF-8 byte serialization
 *   - CompressionStream('deflate-raw') / DecompressionStream('deflate-raw') for compact URL tokens
 *   - URL & URLSearchParams for standards-compliant ?c= and ?bundle= query string encoding
 */

export const CONCEPT_SLOTS = ['A', 'B', 'C'];
export const LOCAL_STORAGE_PREFIX = 'zaam_b72_concept_';

export const WALL_ZONE_ORDER = [
  'wall_kitchen_north',
  'wall_living_west',
  'wall_living_east',
  'wall_living_south',
  'wall_bedroom_east',
  'wall_bedroom_north',
  'wall_bedroom_west',
  'wall_bedroom_south',
  'wall_hal',
  'wall_techniek',
  'ceiling_woonkamer',
  'ceiling_slaapkamer',
  'ceiling_hal',
  'ceiling_badkamer',
  'ceiling_toilet',
  'ceiling_techniek',
];

export const DEFAULT_WALL_COLORS = {
  wall_kitchen_north: '#B5BCB0',
  wall_living_west: '#B5BCB0',
  wall_living_east: '#B5BCB0',
  wall_living_south: '#B5BCB0',
  wall_bedroom_east: '#C8C1B6',
  wall_bedroom_north: '#DFDDD5',
  wall_bedroom_west: '#DFDDD5',
  wall_bedroom_south: '#DFDDD5',
  wall_hal: '#EDEBE4',
  wall_techniek: '#E5E4DF',
  ceiling_woonkamer: '#F6F6F3',
  ceiling_slaapkamer: '#F6F6F3',
  ceiling_hal: '#F6F6F3',
  ceiling_badkamer: '#F6F6F3',
  ceiling_toilet: '#F6F6F3',
  ceiling_techniek: '#F6F6F3',
};

export const DEFAULT_APP_STATE = {
  wallSheen: 0.88,
  kitchenVariant: 'winecooler',
  backsplashMode: 'paint',
  underCabLed: 1.0,
  showerScreenStyle: 'frameless_rvs',
  showerScreenWidth: 0.85,
  sandboxWetroomsUnlocked: false,
  wetTilePreset: 'heldergrijs',
  vanityFinish: 'nebraska_eiken',
  tapFinish: 'chrome',
  radiatorFinish: 'white',
  laundryLayout: 'elevated_side_by_side',
  laundryFinish: 'white_lion',
  solarScreenPct: 0,
};

export const DEFAULT_FURNITURE_STATE = {
  sofaHex: '#DCD5C7',
  sofaAccentHex: '#7F8A78',
  rugHex: '#E4DFD5',
  sofaStyle: 'straight_180',
  tvInches: 65,
  showSurroundSpeakers: true,
  showDiningTable: false,
  showCurtains: true,
  windowDressingType: 'plisse',
  windowDressingHex: '#F3EFE6',
  plissePosition: 'privacy_tdbu',
  plisseOnKitchenWindow: true,
  curtainClosed: false,
  closetHeightCm: 255,
  closetFinish: 'white_lion',
  closetDoorType: 'hinged',
  closetOpen: false,
  bedWidthCm: 140,
  nightstandStyle: 'craft_2laden',
  duvetHex: '#BDB6AA',
  bedThrowHex: '#474543',
  bedAccentPillowHex: '#8C9385',
  showBedroomDesk: true,
  showBalconySet: true,
};

export const DEFAULT_FURNITURE_TRANSFORMS = {
  sofa_180: { x: 4.11, z: 3.55, rotDeg: 0 },
  tv_console: { x: 0.22, z: 3.68, rotDeg: 0 },
  coffee_table: { x: 2.88, z: 3.55, rotDeg: 0 },
  dining_table: { x: 3.55, z: 1.85, rotDeg: 0 },
  bedroom_closet: { x: 6.62, z: 0.805, rotDeg: 0 },
  bedroom_bed: { x: 6.54, z: 3.05, rotDeg: 0 },
  bedroom_desk: { x: 4.96, z: 3.35, rotDeg: 0 },
};

const APP_KEY_MAP = [
  ['wallSheen', 'ws'],
  ['kitchenVariant', 'kv'],
  ['backsplashMode', 'bm'],
  ['underCabLed', 'ul'],
  ['showerScreenStyle', 'ss'],
  ['showerScreenWidth', 'sw'],
  ['sandboxWetroomsUnlocked', 'su'],
  ['wetTilePreset', 'wt'],
  ['vanityFinish', 'vf'],
  ['tapFinish', 'tf'],
  ['radiatorFinish', 'rf'],
  ['laundryLayout', 'll'],
  ['laundryFinish', 'lf'],
  ['solarScreenPct', 'sp'],
];

const FURN_KEY_MAP = [
  ['sofaHex', 'sh'],
  ['sofaAccentHex', 'sa'],
  ['rugHex', 'rh'],
  ['sofaStyle', 'st'],
  ['tvInches', 'tv'],
  ['showSurroundSpeakers', 'sp'],
  ['showDiningTable', 'dt'],
  ['showCurtains', 'sc'],
  ['windowDressingType', 'wt'],
  ['windowDressingHex', 'wh'],
  ['plissePosition', 'pp'],
  ['plisseOnKitchenWindow', 'pk'],
  ['curtainClosed', 'cc'],
  ['closetHeightCm', 'ch'],
  ['closetFinish', 'cf'],
  ['closetDoorType', 'cd'],
  ['closetOpen', 'co'],
  ['bedWidthCm', 'bw'],
  ['nightstandStyle', 'ns'],
  ['duvetHex', 'dh'],
  ['bedThrowHex', 'th'],
  ['bedAccentPillowHex', 'ap'],
  ['showBedroomDesk', 'bd'],
  ['showBalconySet', 'bs'],
];

const TRANSFORM_IDS = [
  'sofa_180',
  'tv_console',
  'coffee_table',
  'dining_table',
  'bedroom_closet',
  'bedroom_bed',
  'bedroom_desk',
];

const HEX_KEYS = new Set([
  'sofaHex',
  'sofaAccentHex',
  'rugHex',
  'windowDressingHex',
  'duvetHex',
  'bedThrowHex',
  'bedAccentPillowHex',
]);

export function sanitizeHex(val, fallback = '#B5BCB0') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const full = clean.split('').map((c) => c + c).join('');
    return `#${full.toUpperCase()}`;
  }
  return fallback;
}

export function createDefaultConcept(name = 'Standaard B72') {
  return {
    v: 2,
    name,
    architectMeta: null,
    wallColors: structuredClone(DEFAULT_WALL_COLORS),
    appState: structuredClone(DEFAULT_APP_STATE),
    furnitureState: structuredClone(DEFAULT_FURNITURE_STATE),
    furnitureTransforms: structuredClone(DEFAULT_FURNITURE_TRANSFORMS),
    timeOfDay: 14.5,
    interiorLightsMode: 'auto',
    openDoors: null,
    cameraPose: null,
  };
}

/**
 * Normalize & validate any full v1/v2 concept object into a safe canonical v2 Concept
 */
export function normalizeConcept(raw, fallbackName = 'Gedeeld B72 Concept') {
  const base = createDefaultConcept(fallbackName);
  if (!raw || typeof raw !== 'object') return base;

  if (typeof raw.name === 'string' && raw.name.trim()) {
    base.name = raw.name.trim().slice(0, 64);
  }
  if (raw.architectMeta && typeof raw.architectMeta === 'object') {
    base.architectMeta = {
      presetId: typeof raw.architectMeta.presetId === 'string' ? raw.architectMeta.presetId.slice(0, 40) : null,
      comboId: Number.isInteger(raw.architectMeta.comboId) ? raw.architectMeta.comboId : null,
      label: typeof raw.architectMeta.label === 'string' ? raw.architectMeta.label.slice(0, 80) : null,
      mode: raw.architectMeta.mode === 'pure' ? 'pure' : 'kalkmat',
    };
  }

  if (raw.wallColors && typeof raw.wallColors === 'object') {
    for (const zone of WALL_ZONE_ORDER) {
      if (zone in raw.wallColors) {
        base.wallColors[zone] = sanitizeHex(raw.wallColors[zone], DEFAULT_WALL_COLORS[zone]);
      }
    }
  }

  if (raw.appState && typeof raw.appState === 'object') {
    for (const [key] of APP_KEY_MAP) {
      if (!(key in raw.appState)) continue;
      const defVal = DEFAULT_APP_STATE[key];
      const v = raw.appState[key];
      if (typeof defVal === 'boolean') base.appState[key] = Boolean(v);
      else if (typeof defVal === 'number') {
        const num = Number(v);
        if (Number.isFinite(num)) base.appState[key] = num;
      } else if (typeof v === 'string') {
        base.appState[key] = v.slice(0, 40);
      }
    }
  }

  if (raw.furnitureState && typeof raw.furnitureState === 'object') {
    for (const [key] of FURN_KEY_MAP) {
      if (!(key in raw.furnitureState)) continue;
      const defVal = DEFAULT_FURNITURE_STATE[key];
      const v = raw.furnitureState[key];
      if (HEX_KEYS.has(key)) {
        base.furnitureState[key] = sanitizeHex(v, defVal);
      } else if (typeof defVal === 'boolean') {
        base.furnitureState[key] = Boolean(v);
      } else if (typeof defVal === 'number') {
        const num = Number(v);
        if (Number.isFinite(num)) base.furnitureState[key] = num;
      } else if (typeof v === 'string') {
        base.furnitureState[key] = v.slice(0, 40);
      }
    }
  }

  if (raw.furnitureTransforms && typeof raw.furnitureTransforms === 'object') {
    for (const id of TRANSFORM_IDS) {
      const tr = raw.furnitureTransforms[id];
      if (!tr || typeof tr !== 'object') continue;
      const def = DEFAULT_FURNITURE_TRANSFORMS[id];
      const x = Number(tr.x);
      const z = Number(tr.z);
      const rotDeg = Number(tr.rotDeg ?? 0);
      base.furnitureTransforms[id] = {
        x: Number.isFinite(x) ? Number(x.toFixed(3)) : def.x,
        z: Number.isFinite(z) ? Number(z.toFixed(3)) : def.z,
        rotDeg: Number.isFinite(rotDeg) ? Number(rotDeg.toFixed(1)) : def.rotDeg,
      };
    }
  }

  if (typeof raw.timeOfDay === 'number' && Number.isFinite(raw.timeOfDay)) {
    base.timeOfDay = Math.min(23.5, Math.max(5.0, Number(raw.timeOfDay.toFixed(2))));
  }
  if (['auto', 'on', 'off'].includes(raw.interiorLightsMode)) {
    base.interiorLightsMode = raw.interiorLightsMode;
  }
  if (Array.isArray(raw.openDoors)) {
    base.openDoors = raw.openDoors.filter((d) => typeof d === 'string' && d.startsWith('door_')).slice(0, 10);
  }
  if (raw.cameraPose && typeof raw.cameraPose === 'object') {
    const { x, y, z, yawDeg, pitchDeg, mode, isCrouching } = raw.cameraPose;
    if (Number.isFinite(Number(x)) && Number.isFinite(Number(z))) {
      base.cameraPose = {
        x: Number(Number(x).toFixed(2)),
        y: Number.isFinite(Number(y)) ? Number(Number(y).toFixed(2)) : 1.70,
        z: Number(Number(z).toFixed(2)),
        yawDeg: Number.isFinite(Number(yawDeg)) ? Number(Number(yawDeg).toFixed(1)) : 35,
        pitchDeg: Number.isFinite(Number(pitchDeg)) ? Number(Number(pitchDeg).toFixed(1)) : -3,
        mode: mode === 'dollhouse' ? 'dollhouse' : 'fps',
        isCrouching: Boolean(isCrouching),
      };
    }
  }

  return base;
}

/**
 * Convert a full Concept v2 into a minimal default-delta JSON structure for tiny URL tokens
 */
export function toCompactDelta(conceptInput, { includeCamera = false } = {}) {
  const c = normalizeConcept(conceptInput);
  const delta = { v: 2 };

  if (c.name && c.name !== 'Standaard B72') {
    delta.n = c.name;
  }
  if (c.architectMeta && (c.architectMeta.presetId || c.architectMeta.comboId)) {
    const lbl = c.architectMeta.label && c.architectMeta.label !== c.name ? c.architectMeta.label : '';
    delta.am = [
      c.architectMeta.presetId || '',
      c.architectMeta.comboId ?? -1,
      lbl,
      c.architectMeta.mode === 'pure' ? 1 : 0,
    ];
  }

  // Wall & ceiling color deltas indexed 0..15 (6-char uppercase hex without '#')
  const wDelta = {};
  let wCount = 0;
  WALL_ZONE_ORDER.forEach((zone, idx) => {
    const cur = sanitizeHex(c.wallColors[zone], DEFAULT_WALL_COLORS[zone]);
    if (cur !== DEFAULT_WALL_COLORS[zone]) {
      wDelta[idx] = cur.slice(1);
      wCount++;
    }
  });
  if (wCount > 0) delta.w = wDelta;

  // App state deltas
  const aDelta = {};
  let aCount = 0;
  for (const [fullKey, shortKey] of APP_KEY_MAP) {
    const cur = c.appState[fullKey];
    const def = DEFAULT_APP_STATE[fullKey];
    if (typeof def === 'number' ? Math.abs(cur - def) > 1e-4 : cur !== def) {
      aDelta[shortKey] = typeof cur === 'boolean' ? (cur ? 1 : 0) : cur;
      aCount++;
    }
  }
  if (aCount > 0) delta.a = aDelta;

  // Furniture state deltas
  const fDelta = {};
  let fCount = 0;
  for (const [fullKey, shortKey] of FURN_KEY_MAP) {
    const cur = c.furnitureState[fullKey];
    const def = DEFAULT_FURNITURE_STATE[fullKey];
    if (typeof def === 'number' ? Math.abs(cur - def) > 1e-4 : cur !== def) {
      if (HEX_KEYS.has(fullKey)) {
        fDelta[shortKey] = sanitizeHex(cur, def).slice(1);
      } else if (typeof cur === 'boolean') {
        fDelta[shortKey] = cur ? 1 : 0;
      } else {
        fDelta[shortKey] = cur;
      }
      fCount++;
    }
  }
  if (fCount > 0) delta.f = fDelta;

  // Furniture nudge/rotation deltas
  const trDelta = {};
  let trCount = 0;
  TRANSFORM_IDS.forEach((id, idx) => {
    const cur = c.furnitureTransforms[id];
    const def = DEFAULT_FURNITURE_TRANSFORMS[id];
    if (!cur || !def) return;
    if (
      Math.abs(cur.x - def.x) > 0.002 ||
      Math.abs(cur.z - def.z) > 0.002 ||
      Math.abs((cur.rotDeg || 0) - def.rotDeg) > 0.2
    ) {
      trDelta[idx] = [Number(cur.x.toFixed(3)), Number(cur.z.toFixed(3)), Number((cur.rotDeg || 0).toFixed(1))];
      trCount++;
    }
  });
  if (trCount > 0) delta.tr = trDelta;

  if (Math.abs(c.timeOfDay - 14.5) > 0.01) {
    delta.t = Number(c.timeOfDay.toFixed(2));
  }
  if (c.interiorLightsMode !== 'auto') {
    delta.lm = c.interiorLightsMode;
  }

  if (includeCamera && c.cameraPose) {
    const p = c.cameraPose;
    delta.cp = [
      p.x,
      p.y,
      p.z,
      p.yawDeg,
      p.pitchDeg,
      p.mode === 'dollhouse' ? 1 : 0,
      p.isCrouching ? 1 : 0,
    ];
    if (Array.isArray(c.openDoors)) {
      delta.od = c.openDoors;
    }
  }

  return delta;
}

/**
 * Expand a compact delta object back into a complete, validated Concept v2
 */
export function fromCompactDelta(delta) {
  if (!delta || typeof delta !== 'object') {
    return createDefaultConcept();
  }
  // Support full uncompressed v1/v2 JSON directly too
  if (delta.wallColors || delta.furnitureState || delta.appState) {
    return normalizeConcept(delta);
  }

  const full = createDefaultConcept(typeof delta.n === 'string' ? delta.n : 'Gedeeld B72 Concept');

  if (Array.isArray(delta.am) && delta.am.length >= 4) {
    full.architectMeta = {
      presetId: delta.am[0] || null,
      comboId: delta.am[1] >= 0 ? Number(delta.am[1]) : null,
      label: delta.am[2] || full.name || null,
      mode: delta.am[3] === 1 ? 'pure' : 'kalkmat',
    };
  }

  if (delta.w && typeof delta.w === 'object') {
    for (const [idxStr, hexNoHash] of Object.entries(delta.w)) {
      const zone = WALL_ZONE_ORDER[Number(idxStr)];
      if (zone) {
        full.wallColors[zone] = sanitizeHex(`#${hexNoHash}`, DEFAULT_WALL_COLORS[zone]);
      }
    }
  }

  if (delta.a && typeof delta.a === 'object') {
    for (const [fullKey, shortKey] of APP_KEY_MAP) {
      if (!(shortKey in delta.a)) continue;
      const rawVal = delta.a[shortKey];
      const def = DEFAULT_APP_STATE[fullKey];
      full.appState[fullKey] = typeof def === 'boolean' ? Boolean(rawVal) : rawVal;
    }
  }

  if (delta.f && typeof delta.f === 'object') {
    for (const [fullKey, shortKey] of FURN_KEY_MAP) {
      if (!(shortKey in delta.f)) continue;
      const rawVal = delta.f[shortKey];
      const def = DEFAULT_FURNITURE_STATE[fullKey];
      if (HEX_KEYS.has(fullKey)) {
        full.furnitureState[fullKey] = sanitizeHex(`#${rawVal}`, def);
      } else if (typeof def === 'boolean') {
        full.furnitureState[fullKey] = Boolean(rawVal);
      } else {
        full.furnitureState[fullKey] = rawVal;
      }
    }
  }

  if (delta.tr && typeof delta.tr === 'object') {
    for (const [idxStr, arr] of Object.entries(delta.tr)) {
      const id = TRANSFORM_IDS[Number(idxStr)];
      if (id && Array.isArray(arr) && arr.length >= 2) {
        full.furnitureTransforms[id] = {
          x: Number(arr[0]),
          z: Number(arr[1]),
          rotDeg: Number(arr[2] ?? 0),
        };
      }
    }
  }

  if (typeof delta.t === 'number') full.timeOfDay = delta.t;
  if (typeof delta.lm === 'string') full.interiorLightsMode = delta.lm;
  if (Array.isArray(delta.od)) full.openDoors = delta.od;
  if (Array.isArray(delta.cp) && delta.cp.length >= 5) {
    full.cameraPose = {
      x: Number(delta.cp[0]),
      y: Number(delta.cp[1]),
      z: Number(delta.cp[2]),
      yawDeg: Number(delta.cp[3]),
      pitchDeg: Number(delta.cp[4]),
      mode: delta.cp[5] === 1 ? 'dollhouse' : 'fps',
      isCrouching: delta.cp[6] === 1,
    };
  }

  return normalizeConcept(full);
}

// ============================================================================
// URL-SAFE BASE64URL + DEFLATE-RAW STREAM CODEC
// ============================================================================

export function bytesToBase64Url(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(b64url) {
  const clean = String(b64url).trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const b64 = clean + pad;
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

async function compressBytes(inputBytes) {
  if (typeof CompressionStream === 'undefined') return null;
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  writer.write(inputBytes);
  writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function decompressBytes(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream unavailable');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressedBytes);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function encodePayloadToToken(payloadObj) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  try {
    const deflated = await compressBytes(jsonBytes);
    if (deflated && deflated.length < jsonBytes.length) {
      return `d.${bytesToBase64Url(deflated)}`;
    }
  } catch (_) {
    // Fall back cleanly to uncompressed Base64url
  }
  return `u.${bytesToBase64Url(jsonBytes)}`;
}

async function decodeTokenToPayload(token) {
  if (typeof token !== 'string' || token.length < 3) {
    throw new Error('Invalid share token');
  }
  let mode = 'u';
  let body = token.trim();
  if (body.startsWith('d.') || body.startsWith('u.')) {
    mode = body[0];
    body = body.slice(2);
  }
  const rawBytes = base64UrlToBytes(body);
  const jsonBytes = mode === 'd' ? await decompressBytes(rawBytes) : rawBytes;
  const text = new TextDecoder('utf-8', { fatal: true }).decode(jsonBytes);
  return JSON.parse(text);
}

/**
 * Encode a single Concept v2 into a compact URL token (`d.<base64url>`)
 */
export async function encodeConceptToken(concept, { includeCamera = false } = {}) {
  const delta = toCompactDelta(concept, { includeCamera });
  return encodePayloadToToken(delta);
}

/**
 * Decode a `?c=` URL token back into a normalized Concept v2
 */
export async function decodeConceptToken(token) {
  const delta = await decodeTokenToPayload(token);
  return fromCompactDelta(delta);
}

/**
 * Encode multiple saved concepts (A / B / C) into a single `?bundle=` comparison URL token
 */
export async function encodeBundleToken(slotsMap, { activeSlot = 'A', includeCamera = false } = {}) {
  const compactSlots = {};
  let count = 0;
  for (const slot of CONCEPT_SLOTS) {
    if (slotsMap?.[slot]) {
      compactSlots[slot] = toCompactDelta(slotsMap[slot], { includeCamera });
      count++;
    }
  }
  if (count === 0) {
    throw new Error('No saved concepts to bundle');
  }
  return encodePayloadToToken({
    v: 2,
    b: 1,
    act: activeSlot,
    s: compactSlots,
  });
}

/**
 * Decode a `?bundle=` token into `{ activeSlot, slots: { A?, B?, C? } }`
 */
export async function decodeBundleToken(token) {
  const payload = await decodeTokenToPayload(token);
  if (!payload || typeof payload !== 'object' || !payload.s || typeof payload.s !== 'object') {
    throw new Error('Invalid bundle payload');
  }
  const slots = {};
  for (const slot of CONCEPT_SLOTS) {
    if (payload.s[slot]) {
      slots[slot] = fromCompactDelta(payload.s[slot]);
    }
  }
  const available = Object.keys(slots);
  if (available.length === 0) {
    throw new Error('Bundle contains no valid concepts');
  }
  const activeSlot = slots[payload.act] ? payload.act : available[0];
  return { activeSlot, slots };
}

/**
 * Build a clean shareable URL preserving origin & pathname while replacing ?c= / ?bundle=
 */
export async function buildShareUrl(baseHref, { mode = 'single', concept = null, slotsMap = null, activeSlot = 'A', includeCamera = false } = {}) {
  const url = new URL(baseHref);
  url.searchParams.delete('c');
  url.searchParams.delete('bundle');
  url.hash = '';

  if (mode === 'bundle') {
    const token = await encodeBundleToken(slotsMap, { activeSlot, includeCamera });
    url.searchParams.set('bundle', token);
    return { url: url.toString(), token, param: 'bundle' };
  }

  const token = await encodeConceptToken(concept, { includeCamera });
  url.searchParams.set('c', token);
  return { url: url.toString(), token, param: 'c' };
}

/**
 * Parse incoming window.location.href for `?bundle=` or `?c=` shared concepts
 */
export async function parseSharedFromUrl(href) {
  try {
    const url = new URL(href);
    const bundleToken = url.searchParams.get('bundle');
    if (bundleToken) {
      const decoded = await decodeBundleToken(bundleToken);
      return {
        type: 'bundle',
        activeSlot: decoded.activeSlot,
        slots: decoded.slots,
        concept: decoded.slots[decoded.activeSlot],
      };
    }
    const singleToken = url.searchParams.get('c');
    if (singleToken) {
      const concept = await decodeConceptToken(singleToken);
      return {
        type: 'single',
        activeSlot: null,
        slots: null,
        concept,
      };
    }
  } catch (err) {
    return { type: 'error', error: err?.message || 'Ongeldige deellink' };
  }
  return null;
}

// ============================================================================
// LOCAL STORAGE SLOT MANAGEMENT (CONCEPTS A / B / C)
// ============================================================================

export function loadLocalConcepts(storage = globalThis.localStorage) {
  const out = { A: null, B: null, C: null };
  if (!storage) return out;
  for (const slot of CONCEPT_SLOTS) {
    try {
      const raw = storage.getItem(`${LOCAL_STORAGE_PREFIX}${slot}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        out[slot] = normalizeConcept(parsed, parsed?.name || `Concept ${slot}`);
      }
    } catch (_) {
      out[slot] = null;
    }
  }
  return out;
}

export function saveLocalConceptSlot(slot, concept, storage = globalThis.localStorage) {
  if (!CONCEPT_SLOTS.includes(slot) || !storage) return null;
  const normalized = normalizeConcept(concept, concept?.name || `Concept ${slot}`);
  normalized.savedAt = new Date().toISOString();
  storage.setItem(`${LOCAL_STORAGE_PREFIX}${slot}`, JSON.stringify(normalized));
  return normalized;
}
