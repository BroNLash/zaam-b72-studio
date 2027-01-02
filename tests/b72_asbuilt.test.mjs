import test from 'node:test';
import assert from 'node:assert/strict';
import {
  B72_META,
  ROOMS,
  DOORS,
  WINDOWS,
  KITCHEN_SPEC,
  WETROOMS_ASBUILT,
  BED_CRAFT_SPEC,
  ASBUILT_ELECTRICAL,
  computeRoomAreaM2,
  buildStructuralColliders,
  resolveCapsuleSlide2D,
} from '../src/bim/b72_asbuilt_schema.js';

test('Apartment B72 room dimensions and areas match BOT BOUW TYP-B06b contract blueprint', () => {
  assert.equal(B72_META.ceilingHeight, 2.600);
  assert.equal(B72_META.interiorDoorHeight, 2.315);

  const woonArea = computeRoomAreaM2('woonkamer_keuken');
  assert.ok(Math.abs(woonArea - 20.8) <= 0.1, `Expected ~20.8 m2, got ${woonArea}`);

  const slaapArea = computeRoomAreaM2('slaapkamer');
  assert.ok(Math.abs(slaapArea - 12.0) <= 0.1, `Expected ~12.0 m2, got ${slaapArea}`);

  const badArea = computeRoomAreaM2('badkamer');
  assert.ok(Math.abs(badArea - 3.4) <= 0.05, `Expected ~3.4 m2, got ${badArea}`);

  const toiletArea = computeRoomAreaM2('toilet');
  assert.ok(Math.abs(toiletArea - 1.1) <= 0.05, `Expected ~1.1 m2, got ${toiletArea}`);

  const techArea = computeRoomAreaM2('techniekruimte');
  assert.ok(Math.abs(techArea - 4.0) <= 0.06, `Expected ~4.0 m2, got ${techArea}`);

  // Northern Foyer (1310) + wall (70) + Toilet (920) = 2300 mm Hal width
  const foyerW = ROOMS.hal.foyerBounds.xMax - ROOMS.hal.foyerBounds.xMin;
  const toiletW = ROOMS.toilet.bounds.xMax - ROOMS.toilet.bounds.xMin;
  const halW = ROOMS.hal.mainBounds.xMax - ROOMS.hal.mainBounds.xMin;
  assert.ok(Math.abs(foyerW - 1.310) < 1e-6);
  assert.ok(Math.abs(toiletW - 0.920) < 1e-6);
  assert.ok(Math.abs(halW - 2.300) < 1e-6);
});

test('Bruynzeel kitchen back-wall (3480 mm) + glass door zone (1120 mm) = 4600 mm room width', () => {
  const sumBackWall = KITCHEN_SPEC.backWallModules.reduce((acc, m) => acc + m.width, 0);
  assert.equal(Number(sumBackWall.toFixed(3)), 3.480);
  assert.equal(KITCHEN_SPEC.totalTallHeight, 2.570);
  assert.equal(KITCHEN_SPEC.worktopHeight, 0.975);

  const doorZoneWidth = Number((ROOMS.woonkamer_keuken.bounds.xMax - sumBackWall).toFixed(3));
  assert.equal(doorZoneWidth, 1.120);

  // Peninsula & West window aisle verification
  assert.equal(KITCHEN_SPEC.aisleClearWidth, 0.900);
  assert.equal(KITCHEN_SPEC.peninsula.length, 2.466);
  assert.equal(KITCHEN_SPEC.peninsula.depth, 0.954);
  const southLoungeDepth = Number((ROOMS.woonkamer_keuken.bounds.zMax - KITCHEN_SPEC.peninsula.zEnd).toFixed(3));
  assert.equal(southLoungeDepth, 2.196);

  // BOT BOUW square West kitchen window sits centered inside the 900 mm aisle at 1147+vl.
  const westWin = WINDOWS.find((w) => w.id === 'win_keuken_west');
  assert.equal(westWin.sillY, 1.147);
  assert.ok(westWin.zMin >= KITCHEN_SPEC.backWallDepth && westWin.zMax <= KITCHEN_SPEC.peninsula.zStart);
});

test('Signed 2025-04-09 doors, 2025-02-24/04-14 wet rooms, and 2025-06-26 meerwerk outlets match orders', () => {
  const interiorDoors = DOORS.filter((d) =>
    ['door_woonkamer', 'door_slaapkamer', 'door_badkamer', 'door_toilet', 'door_techniek'].includes(d.id)
  );
  assert.equal(interiorDoors.length, 5);
  for (const d of interiorDoors) {
    assert.equal(d.height, 2.315, `${d.id} must be 2315 mm transom-less`);
    assert.equal(d.hasTransom, false, `${d.id} must have no bovenlicht transom`);
  }
  const woonDoor = DOORS.find((d) => d.id === 'door_woonkamer');
  assert.equal(woonDoor.isGlassDoor, true);
  assert.equal(woonDoor.glassPanes, 4);

  // Both Bathroom and Toilet tiled to full 2.60m ceiling in Heldergrijs + 120 cm Nebraska Eiken vanity
  assert.equal(ROOMS.badkamer.wallTileToCeiling, true);
  assert.equal(ROOMS.toilet.wallTileToCeiling, true);
  assert.equal(WETROOMS_ASBUILT.bathroom.vanityWidth, 1.200);
  assert.equal(WETROOMS_ASBUILT.bathroom.vanityFinish, 'Nebraska Eiken');

  // 2x Type B Motorized South Solar Screens (Living + Bedroom, NOT Kitchen)
  const screens = WINDOWS.filter((w) => w.hasSolarScreen);
  assert.equal(screens.length, 2);

  // Custom TV duct (950 mm from South wall) & 180 cm sofa surround ducts (200 mm & 2000 mm from South wall)
  const tvDuct = ASBUILT_ELECTRICAL.find((e) => e.id === 'tv_duct_top');
  assert.equal(tvDuct.distFromSouth, 0.950);
  assert.equal(tvDuct.y, 0.900);

  const spkS = ASBUILT_ELECTRICAL.find((e) => e.id === 'surround_south_top');
  const spkN = ASBUILT_ELECTRICAL.find((e) => e.id === 'surround_north_top');
  assert.equal(spkS.distFromSouth, 0.200);
  assert.equal(spkN.distFromSouth, 2.000);
  assert.equal(Number((spkS.z - spkN.z).toFixed(3)), 1.800);

  // Bedroom East-wall bedside double outlets spaced 2200 mm apart
  const bedS = ASBUILT_ELECTRICAL.find((e) => e.id === 'bed_wcd_south');
  const bedN = ASBUILT_ELECTRICAL.find((e) => e.id === 'bed_wcd_north');
  assert.equal(Number((bedS.z - bedN.z).toFixed(3)), 2.200);
});

test('Capsule collision blocks solid walls/peninsula and passes cleanly through open doorways', () => {
  const radius = 0.24;
  // Closed doors block passage through bedroom doorway (x=5.215, z=0.450)
  const closedColliders = buildStructuralColliders(new Set(['door_woonkamer']));
  const blockedTry = resolveCapsuleSlide2D(5.215, 0.450, radius, closedColliders);
  assert.ok(Math.abs(blockedTry.z - 0.450) >= radius - 0.01, 'Closed bedroom door must block player capsule');

  // Opening bedroom door allows passage straight through center of doorway
  const openColliders = buildStructuralColliders(new Set(['door_woonkamer', 'door_slaapkamer']));
  const openTry = resolveCapsuleSlide2D(5.215, 0.450, radius, openColliders);
  assert.ok(Math.abs(openTry.x - 5.215) < 0.02 && Math.abs(openTry.z - 0.450) < 0.01, 'Open doorway must allow clean passage');

  // Peninsula blocks walking through z=1.95, x=1.20
  const penTry = resolveCapsuleSlide2D(1.20, 1.55, radius, openColliders);
  assert.ok(penTry.z <= KITCHEN_SPEC.peninsula.zStart - radius + 1e-4, 'Peninsula must stop player from clipping into countertop');

  // Reconciled slim 300 mm wine cooler & 4 barstools (2 living side + 2 kitchen side)
  assert.equal(KITCHEN_SPEC.peninsula.wineCoolerWidth, 0.300);
  assert.equal(KITCHEN_SPEC.peninsula.barstoolCount, 4);

  // Techniekruimte East-wall laundry unit collider exists while door_techniek entry stays wide open
  const techOpenColliders = buildStructuralColliders(new Set(['door_techniek']));
  const laundryCol = techOpenColliders.find((c) => c.id === 'collider_techniek_laundry_unit');
  assert.ok(laundryCol, 'Techniekruimte laundry wall unit collider must exist');
  const techDoorPass = resolveCapsuleSlide2D(5.90, -0.25, radius, techOpenColliders);
  assert.ok(Math.abs(techDoorPass.x - 5.90) < 0.02 && Math.abs(techDoorPass.z - (-0.25)) < 0.02, 'Open door_techniek must allow clean passage');
  const techInside = resolveCapsuleSlide2D(6.35, -0.25, radius, techOpenColliders);
  assert.ok(Math.abs(techInside.x - 6.35) < 0.02 && Math.abs(techInside.z - (-0.25)) < 0.02, 'Standing floor in front of laundry unit must be clear');
});

test('B Bright Bed Craft (140x200) and 2x Nachtkast Craft 2 laden match Bed_Craft_bed.pdf and align over 2200 mm outlets', () => {
  assert.equal(BED_CRAFT_SPEC.brand, 'B Bright');
  assert.equal(BED_CRAFT_SPEC.model, 'Bed Craft');
  assert.equal(BED_CRAFT_SPEC.articleNumber, '1064887');
  assert.equal(BED_CRAFT_SPEC.selectedMattressWidthM, 1.400);
  assert.equal(BED_CRAFT_SPEC.outerWidthM, 1.490);
  assert.equal(BED_CRAFT_SPEC.outerLengthM, 2.080);
  assert.equal(BED_CRAFT_SPEC.railTopHeightM, 0.480);
  assert.equal(BED_CRAFT_SPEC.headboardHeightM, 0.970);
  assert.equal(BED_CRAFT_SPEC.sledHeightM, 0.200);

  assert.equal(BED_CRAFT_SPEC.nightstand.widthM, 0.400);
  assert.equal(BED_CRAFT_SPEC.nightstand.heightM, 0.480);
  assert.equal(BED_CRAFT_SPEC.nightstand.depthM, 0.430);

  // Verify bedside outlet alignment & 1200 mm North wardrobe walkway
  const bedN = ASBUILT_ELECTRICAL.find((e) => e.id === 'bed_wcd_north');
  const bedS = ASBUILT_ELECTRICAL.find((e) => e.id === 'bed_wcd_south');
  const bedCenterZ = (bedN.z + bedS.z) * 0.5;
  assert.equal(Number(bedCenterZ.toFixed(3)), 3.050);

  const bedNorthEdgeZ = bedCenterZ - BED_CRAFT_SPEC.outerWidthM * 0.5; // 2.305
  const closetSouthEdgeZ = 1.105;
  const closetToBedMm = Math.round((bedNorthEdgeZ - closetSouthEdgeZ) * 1000);
  assert.equal(closetToBedMm, 1200);

  // Each 40 cm Craft nightstand placed 30 mm outside the 149 cm bed frame directly straddles z = 1.950 & z = 4.150 WCDs
  const nsOffset = BED_CRAFT_SPEC.outerWidthM * 0.5 + 0.030 + BED_CRAFT_SPEC.nightstand.widthM * 0.5;
  const northNsMinZ = bedCenterZ - nsOffset - BED_CRAFT_SPEC.nightstand.widthM * 0.5;
  const northNsMaxZ = bedCenterZ - nsOffset + BED_CRAFT_SPEC.nightstand.widthM * 0.5;
  const southNsMinZ = bedCenterZ + nsOffset - BED_CRAFT_SPEC.nightstand.widthM * 0.5;
  const southNsMaxZ = bedCenterZ + nsOffset + BED_CRAFT_SPEC.nightstand.widthM * 0.5;
  assert.ok(bedN.z >= northNsMinZ && bedN.z <= northNsMaxZ, 'North Craft nightstand must straddle bed_wcd_north');
  assert.ok(bedS.z >= southNsMinZ && bedS.z <= southNsMaxZ, 'South Craft nightstand must straddle bed_wcd_south');
});

