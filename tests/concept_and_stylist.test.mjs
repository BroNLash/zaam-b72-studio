import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultConcept,
  encodeConceptToken,
  decodeConceptToken,
  buildShareUrl,
  parseSharedFromUrl,
} from '../src/state/concept_share.js';
import {
  SANZO_WADA_COLORS,
  SANZO_WADA_COMBINATIONS,
  getWadaCombination,
} from '../src/data/sanzo_wada_dictionary.js';
import {
  B72_FIXED_ANCHORS,
  computeLrv,
  hexToOklab,
  oklabToHex,
  oklabDistance,
  applyWadaCombinationToConcept,
  applyCuratedB72Preset,
  queryWadaCombinations,
  evaluateArchitectAudit,
} from '../src/styling/architect_stylist.js';

test('Sanzo Wada dictionary contains all 159 colors across Collections 1-6 and all 348 combinations', () => {
  assert.equal(SANZO_WADA_COLORS.length, 159);
  assert.equal(SANZO_WADA_COMBINATIONS.length, 348);

  const collections = new Set(SANZO_WADA_COLORS.map((c) => c.collection));
  assert.deepEqual([...collections].sort(), [1, 2, 3, 4, 5, 6]);

  // Verify Combo #243 (Ivory Buff, Olive Green, Raw Sienna, Slate Color)
  const c243 = getWadaCombination(243);
  assert.equal(c243.size, 4);
  const names = c243.swatches.map((s) => s.name);
  assert.ok(names.includes('Ivory Buff'));
  assert.ok(names.includes('Olive Green'));
  assert.ok(names.includes('Raw Sienna'));
  assert.ok(names.includes('Slate Color'));
});

test('OKLab round-trip conversion and Kalkmat architectural wall translation enforce B72 LRV & chroma rules', () => {
  for (const hex of ['#B07E4C', '#B5BCB0', '#34454C', '#F3EFE6', '#802626']) {
    const rt = oklabToHex(hexToOklab(hex));
    assert.ok(oklabDistance(hex, rt) < 0.006, `OKLab round-trip drifted for ${hex} -> ${rt}`);
  }

  // Test applying a high-chroma Wada combination in Kalkmat mode vs Pure mode
  const base = createDefaultConcept();
  const { concept: kalkConcept } = applyWadaCombinationToConcept(base, 171, {
    scope: 'all',
    mode: 'kalkmat',
    tintCeilings: true,
  });

  // Windowless Hal must maintain LRV >= 65% in Kalkmat mode
  const halLrv = computeLrv(kalkConcept.wallColors.wall_hal);
  assert.ok(halLrv >= 65, `Expected Hal LRV >= 65%, got ${halLrv}%`);

  // Primary 60% living walls must stay calm (LRV >= 52% and OKLab chroma <= 0.052)
  const livNorth = kalkConcept.wallColors.wall_kitchen_north;
  assert.ok(computeLrv(livNorth) >= 52, `Expected primary wall LRV >= 52%, got ${computeLrv(livNorth)}%`);
  assert.ok(hexToOklab(livNorth).C <= 0.052, `Expected primary wall chroma <= 0.052, got ${hexToOklab(livNorth).C}`);

  // Bedroom headboard wall must keep clear contrast against Bed Craft wild oak (#B07E4C)
  const headDelta = oklabDistance(kalkConcept.wallColors.wall_bedroom_east, B72_FIXED_ANCHORS.bedCraftOak.hex);
  assert.ok(headDelta >= 0.11, `Expected Bed Craft headboard contrast >= 0.11, got ${headDelta}`);

  // Role permutation produces distinct primary wall & accent assignments
  const { concept: perm1 } = applyWadaCombinationToConcept(base, 243, { scope: 'all', mode: 'kalkmat', permutation: 0 });
  const { concept: perm2 } = applyWadaCombinationToConcept(base, 243, { scope: 'all', mode: 'kalkmat', permutation: 1 });
  assert.notEqual(perm1.wallColors.wall_bedroom_east, perm2.wallColors.wall_bedroom_east);
});

test('All 6 curated B72 presets, Wada search/seed filter, and Live Architect Audit produce valid high-scoring designs', () => {
  const base = createDefaultConcept();
  for (const presetId of ['craft_industrial', 'zaans_erfgoed', 'japandi_ma', 'mineraal_kust', 'wabi_sabi_linnen', 'hotel_chic_contrast']) {
    const { concept } = applyCuratedB72Preset(base, presetId, { mode: 'kalkmat', scope: 'all' });
    const audit = evaluateArchitectAudit(concept, [{ label: 'Doorloop Kledingkast ↔ Bed Craft', mm: 1200, ok: true }]);
    assert.ok(audit.overallScore >= 85, `Preset ${presetId} scored ${audit.overallScore}, expected >= 85`);
  }

  // Search by dmbkHex or Wada name or Collection filter
  const coll1 = queryWadaCombinations({ collection: 1, limit: 400 });
  assert.ok(coll1.totalMatching > 40 && coll1.totalMatching < 348);

  const bySeed = queryWadaCombinations({ seedHex: '#B07E4C', limit: 5 });
  assert.equal(bySeed.items.length, 5);
  assert.ok(bySeed.items[0].score >= bySeed.items[4].score);
});

test('Shareable concept URL (?c= and ?bundle=) round-trips custom walls, Bed Craft, nudged furniture, and camera pose losslessly', async () => {
  const base = createDefaultConcept("Brendan's Craft & Salie");
  const { concept: styled } = applyCuratedB72Preset(base, 'craft_industrial');
  const presetOnlyToken = await encodeConceptToken(styled, { includeCamera: false });
  assert.ok(presetOnlyToken.length < 340, `Expected compact preset URL token (<340 chars), got ${presetOnlyToken.length}`);

  styled.name = "Brendan's Craft & Salie";
  styled.wallColors.ceiling_woonkamer = '#EAE5D9';
  styled.appState.underCabLed = 0.75;
  styled.appState.laundryLayout = 'tower_plus_closet';
  styled.appState.laundryFinish = 'craft_eiken';
  styled.furnitureState.bedWidthCm = 140;
  styled.furnitureState.nightstandStyle = 'craft_2laden';
  styled.furnitureState.windowDressingType = 'combi';
  styled.furnitureState.windowDressingHex = '#9AA696';
  styled.furnitureTransforms.sofa_180 = { x: 4.01, z: 3.45, rotDeg: 15 };
  styled.furnitureTransforms.bedroom_bed = { x: 6.54, z: 3.15, rotDeg: 0 };
  styled.timeOfDay = 19.25;
  styled.interiorLightsMode = 'on';
  styled.openDoors = ['door_woonkamer', 'door_slaapkamer'];
  styled.cameraPose = { x: 5.25, y: 1.70, z: 1.55, yawDeg: 215, pitchDeg: -5, mode: 'fps', isCrouching: false };

  const token = await encodeConceptToken(styled, { includeCamera: true });
  assert.ok(token.startsWith('d.') || token.startsWith('u.'));
  assert.ok(token.length <= 500, `Expected compact full-override URL token (<=500 chars), got ${token.length}`);

  const singleShare = await buildShareUrl('https://bronlash.github.io/zaam-b72-studio/', {
    mode: 'single',
    concept: styled,
    includeCamera: true,
  });

  const parsedSingle = await parseSharedFromUrl(singleShare.url);
  assert.equal(parsedSingle.type, 'single');
  assert.equal(parsedSingle.concept.name, "Brendan's Craft & Salie");
  assert.equal(parsedSingle.concept.wallColors.ceiling_woonkamer, '#EAE5D9');
  assert.equal(parsedSingle.concept.wallColors.wall_bedroom_east, styled.wallColors.wall_bedroom_east);
  assert.equal(parsedSingle.concept.appState.laundryFinish, 'craft_eiken');
  assert.equal(parsedSingle.concept.appState.underCabLed, 0.75);
  assert.equal(parsedSingle.concept.furnitureState.bedWidthCm, 140);
  assert.equal(parsedSingle.concept.furnitureState.nightstandStyle, 'craft_2laden');
  assert.deepEqual(parsedSingle.concept.furnitureTransforms.sofa_180, { x: 4.01, z: 3.45, rotDeg: 15 });
  assert.deepEqual(parsedSingle.concept.cameraPose, styled.cameraPose);
  assert.deepEqual(parsedSingle.concept.openDoors, ['door_woonkamer', 'door_slaapkamer']);

  // Multi-concept A/B/C comparison bundle URL
  const { concept: optionB } = applyCuratedB72Preset(createDefaultConcept('Optie B: Kust'), 'mineraal_kust');
  const bundleShare = await buildShareUrl('https://bronlash.github.io/zaam-b72-studio/', {
    mode: 'bundle',
    slotsMap: { A: styled, B: optionB, C: null },
    activeSlot: 'B',
    includeCamera: true,
  });

  const parsedBundle = await parseSharedFromUrl(bundleShare.url);
  assert.equal(parsedBundle.type, 'bundle');
  assert.equal(parsedBundle.activeSlot, 'B');
  assert.equal(parsedBundle.slots.A.name, "Brendan's Craft & Salie");
  assert.equal(parsedBundle.slots.B.name, 'Licht Mineraal & Kust');

  // Corrupt token must never throw unhandled exceptions
  const corrupt = await parseSharedFromUrl('https://bronlash.github.io/zaam-b72-studio/?c=d.NOT_VALID_DATA!!!');
  assert.equal(corrupt.type, 'error');
});
