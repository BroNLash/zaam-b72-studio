import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KITCHEN_SPEC } from '../bim/b72_asbuilt_schema.js';

function createBeveledFront(w, h, d, mat, radius = 0.002) {
  const geom = new RoundedBoxGeometry(w, h, d, 2, radius);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createBox(minX, maxX, minY, maxY, minZ, maxZ, mat, castShadow = true) {
  const geom = new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Build Reconciled Bruynzeel Luxe 780 Atlas Laser Kitchen (Order 15532688 Ceiling-High + Envisioned Wine Cooler)
 * - 3480 mm x 2570 mm Back Wall (Kristalgrijs fronts w/ 2 mm physical dark shadow-gap reveals + Composiet Raven 30 mm)
 * - Pelgrim OM540ZWA combi-oven, Franke MRG 210 Black sink, Quooker Flex Round Zwart, 3x 2700K under-cabinet LED spots
 * - 2466 x 954 x 975 mm Peninsula w/ Pelgrim IKR6064 downdraft induction hob
 * - Live A/B toggle between Envisioned Wine-Cooler + Dual Pop-Up Socket + 2 Matte-Black Barstools vs Original Bruynzeel
 */
export function buildBruynzeelKitchen(mats) {
  const root = new THREE.Group();
  root.name = 'Bruynzeel_Luxe780_Kitchen';

  const interactives = [];
  const underCabinetLights = [];
  const wineCoolerGroup = new THREE.Group();
  wineCoolerGroup.name = 'Envisioned_WineCooler_Upgrade';
  const originalEndGroup = new THREE.Group();
  originalEndGroup.name = 'Original_Bruynzeel_EndPanel';
  originalEndGroup.visible = false;

  const K = KITCHEN_SPEC;
  const gap = 0.0025; // Physical 2.5 mm shadow-gap reveal between handleless doors!
  const frontT = 0.019;

  // =========================================================================
  // 1. BACK WALL (x = 0.000 .. 3.480, z = 0.000 .. 0.600, height = 2.570 m)
  // =========================================================================
  // Recessed 100 mm plinth in Kristalgrijs
  root.add(createBox(0.000, K.backWallTotalWidth - 0.016, 0.000, K.plinthHeight, 0.000, 0.515, mats.bruynzeelKristalgrijs));
  // Dark shadow carcass backing behind 2 mm door gaps so every handleless seam pops cleanly!
  // Inset 3 mm from every exposed Kristalgrijs side cheek / end panel (x = 0.634, 2.434, 3.464) so the
  // carcass never shares a coplanar face with a cheek (that caused z-fighting "zebra" stripes).
  root.add(createBox(0.000, 0.631, K.plinthHeight, K.totalTallHeight - 0.003, 0.000, 0.558, mats.cabinetShadowGap));
  root.add(createBox(0.637, 2.431, K.plinthHeight, K.plinthHeight + K.baseCorpusHeight, 0.000, 0.558, mats.cabinetShadowGap));
  root.add(createBox(2.437, 3.461, K.plinthHeight, K.totalTallHeight - 0.003, 0.000, 0.558, mats.cabinetShadowGap));

  // Helper to place a beveled front panel facing +Z at zFace
  const addFrontZ = (x0, x1, y0, y1, zFace, label, mat = mats.bruynzeelKristalgrijs) => {
    const fw = (x1 - x0) - gap * 2;
    const fh = (y1 - y0) - gap * 2;
    const m = createBeveledFront(fw, fh, frontT, mat, 0.0018);
    m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, zFace - frontT * 0.5);
    m.userData = { interactiveType: 'info', label };
    root.add(m);
    interactives.push(m);
    return m;
  };

  // Pos 350 + 4450: Left filler strip (34 mm wide x 2570 mm tall)
  addFrontZ(0.000, 0.034, K.plinthHeight, 2.180, 0.580, 'Bruynzeel Passtrook Kristalgrijs');
  addFrontZ(0.000, 0.034, 2.180, K.totalTallHeight, 0.580, 'Bruynzeel Opzet-passtrook');

  // Pos 400 + 4300: Tall Appliance Column (x = 0.034 .. 0.634) + Pelgrim OM540ZWA 45 cm Black-Glass Combi-Oven
  addFrontZ(0.034, 0.634, K.plinthHeight, 0.945, 0.580, 'Apparatenkast onderdeur (Kristalgrijs)');
  // Pelgrim OM540ZWA 45 cm Combi-Oven (y = 0.945 .. 1.400)
  const ovenGlass = createBeveledFront(0.594, 0.450, 0.022, mats.blackApplianceGlass, 0.002);
  ovenGlass.position.set(0.334, 1.172, 0.572);
  ovenGlass.userData = { interactiveType: 'info', label: 'Pelgrim OM540ZWA — 45 cm Oven met magnetronfunctie (50L, Zwart glas)' };
  root.add(ovenGlass);
  interactives.push(ovenGlass);
  // Subtle oven handle bar & digital clock display
  root.add(createBox(0.085, 0.583, 1.335, 1.348, 0.583, 0.602, mats.matteBlackMetal));
  const clockMat = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x88ccff, emissiveIntensity: 0.7 });
  root.add(createBox(0.312, 0.356, 1.362, 1.376, 0.583, 0.586, clockMat, false));
  // Upper door + 390 mm Tip-On Opzetkast
  addFrontZ(0.034, 0.634, 1.400, 2.180, 0.580, 'Apparatenkast bovendeur (Tip-On)');
  addFrontZ(0.034, 0.634, 2.180, K.totalTallHeight, 0.580, 'Opzetkast 390 mm tot plafond (Kristalgrijs)');
  // Right exposed side cheek of tall oven column above the 975 mm sink niche!
  root.add(createBox(0.616, 0.634, 0.945, K.totalTallHeight, 0.000, 0.580, mats.bruynzeelKristalgrijs));

  // Center 1800 mm Recessed Sink Zone (x = 0.634 .. 2.434)
  // Greeploos horizontal J-profile aluminum/Kristalgrijs channel below worktop (y = 0.912 .. 0.945)
  root.add(createBox(0.634, 2.434, 0.912, 0.945, 0.540, 0.562, mats.bruynzeelKristalgrijs));
  addFrontZ(0.634, 1.234, K.plinthHeight, 0.912, 0.580, 'Pelgrim GVWC391XL ConnectLife XL Vaatwasser (60 cm)');
  addFrontZ(1.234, 1.834, K.plinthHeight, 0.912, 0.580, 'Gootsteenkast 60 cm + Quooker PRO3 3L Reservoir');
  addFrontZ(1.834, 2.434, K.plinthHeight, 0.912, 0.580, 'Voorraadkast 60 cm met 3 T-box Antaro glasladen');

  // Dynamic Kitchen Backsplash Panel (x = 0.634 .. 2.434, y = 0.975 .. 1.530)
  const backsplashMesh = createBox(0.634, 2.434, 0.975, 1.530, 0.002, 0.016, mats.kitchenBacksplashMat, false);
  backsplashMesh.userData = { interactiveType: 'wall', paintZone: 'wall_kitchen_north', label: 'Keuken achterwand / spatwand' };
  root.add(backsplashMesh);
  interactives.push(backsplashMesh);

  // Pos 2000: Composiet Raven Gepolijst 30 mm Worktop (1800 x 600 x 30 mm) with cutout around Franke Black sink!
  const sinkCX = 1.534; // 900 mm from left of 1800 mm worktop (0.634 + 0.900 = 1.534)
  const sW = 0.520, sD = 0.400;
  // Build 4 Raven stone strips framing the recessed black sink bowl!
  root.add(createBox(0.634, sinkCX - sW * 0.5, 0.945, 0.975, 0.000, 0.600, mats.composietRaven));
  root.add(createBox(sinkCX + sW * 0.5, 2.434, 0.945, 0.975, 0.000, 0.600, mats.composietRaven));
  root.add(createBox(sinkCX - sW * 0.5, sinkCX + sW * 0.5, 0.945, 0.975, 0.000, 0.110, mats.composietRaven));
  root.add(createBox(sinkCX - sW * 0.5, sinkCX + sW * 0.5, 0.945, 0.975, 0.110 + sD, 0.600, mats.composietRaven));

  // Pos 3850: Franke Maris MRG 210/110-52 BE Black Edition Fragranite Sink Bowl
  const fragraniteMat = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.55, metalness: 0.05 });
  root.add(createBox(sinkCX - sW * 0.5 - 0.012, sinkCX + sW * 0.5 + 0.012, 0.760, 0.775, 0.100, 0.520, fragraniteMat));
  root.add(createBox(sinkCX - sW * 0.5 - 0.012, sinkCX - sW * 0.5, 0.775, 0.976, 0.100, 0.520, fragraniteMat));
  root.add(createBox(sinkCX + sW * 0.5, sinkCX + sW * 0.5 + 0.012, 0.775, 0.976, 0.100, 0.520, fragraniteMat));
  root.add(createBox(sinkCX - sW * 0.5, sinkCX + sW * 0.5, 0.775, 0.976, 0.100, 0.112, fragraniteMat));
  root.add(createBox(sinkCX - sW * 0.5, sinkCX + sW * 0.5, 0.775, 0.976, 0.508, 0.520, fragraniteMat));
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 20), mats.matteBlackMetal);
  drain.position.set(sinkCX, 0.778, 0.280);
  root.add(drain);

  // Pos 1701: Quooker Flex Round Zwart (FXRBLK) Matte-Black Boiling-Water Gooseneck Tap
  const tapGroup = new THREE.Group();
  tapGroup.position.set(sinkCX, 0.975, 0.068);
  const tapBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 20), mats.matteBlackMetal);
  tapBase.position.y = 0.08;
  tapGroup.add(tapBase);
  // Textured Quooker boiling-water safety push-turn ring
  const qRing = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.022, 20), mats.rvsBrushed);
  qRing.position.y = 0.115;
  tapGroup.add(qRing);
  // Side mixer lever
  const tapLever = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.085, 10), mats.matteBlackMetal);
  tapLever.position.set(0.042, 0.075, 0);
  tapLever.rotation.z = -0.35;
  tapGroup.add(tapLever);
  // 180-degree round gooseneck arch
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.011, 14, 28, Math.PI), mats.matteBlackMetal);
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.16, 0.092);
  tapGroup.add(arch);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.045, 16), mats.matteBlackMetal);
  nozzle.position.set(0, 0.138, 0.184);
  tapGroup.add(nozzle);
  tapGroup.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.userData = { interactiveType: 'info', label: 'Quooker Flex Round Zwart (FXRBLK) + PRO3 3L Kokendwater-reservoir' };
      interactives.push(c);
    }
  });
  root.add(tapGroup);

  // Pos 800, 850, 900: 3x 600 x 1040 x 340 mm Ceiling-High Upper Wall Cabinets (y = 1.530 .. 2.570)
  root.add(createBox(0.634, 2.434, 1.530, K.totalTallHeight, 0.000, 0.322, mats.cabinetShadowGap));
  // RVS bottom grip profile (Kleur greepprofiel: RVS)
  root.add(createBox(0.634, 2.434, 1.528, 1.536, 0.305, 0.338, mats.rvsBrushed));
  for (let i = 0; i < 3; i++) {
    const ux0 = 0.634 + i * 0.600;
    const ux1 = ux0 + 0.600;
    addFrontZ(ux0, ux1, 1.530, K.totalTallHeight, 0.340, `Bovenkast 60×104 cm (Kristalgrijs, RVS greeplijst) #${i + 1}`);

    // Pos 1601: 9LED24V01RZ — Black Round 2.5W 24V Recessed LED Spot under each upper cabinet!
    const sx = (ux0 + ux1) * 0.5;
    const sz = 0.195;
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.006, 20), mats.matteBlackMetal);
    bezel.position.set(sx, 1.528, sz);
    root.add(bezel);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffc978, emissiveIntensity: 2.2 });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.007, 18), lensMat);
    lens.position.set(sx, 1.527, sz);
    root.add(lens);

    const spot = new THREE.PointLight(0xffcf8c, 0.55, 1.85, 2.0);
    spot.position.set(sx, 1.48, sz);
    root.add(spot);
    underCabinetLights.push({ light: spot, lensMat });
  }

  // Pos 650 + 4350 (400 mm Tall Pull-Out Pantry) + Pos 2500 (30 mm Vertical Grip C-Channel) + Pos 700 + 4400 (600 mm Fridge-Freezer) + Pos 750 (16 mm End Panel w/ Black Manchet)
  root.add(createBox(2.434, 2.452, 0.945, K.totalTallHeight, 0.000, 0.580, mats.bruynzeelKristalgrijs)); // Left cheek of tall pantry
  addFrontZ(2.434, 2.834, K.plinthHeight, 0.945, 0.580, 'Hoge apothekers-/voorraadkast 40 cm (onder)');
  addFrontZ(2.434, 2.834, 0.945, 2.180, 0.580, 'Hoge voorraadkast 40 cm (4x T-box binnenladen)');
  addFrontZ(2.434, 2.834, 2.180, K.totalTallHeight, 0.580, 'Opzetkast 40×39 cm tot plafond');

  // Verticale Greeplijst Type C (2470 mm high recessed Kristalgrijs finger channel between pantry & fridge!)
  root.add(createBox(2.834, 2.864, K.plinthHeight, K.totalTallHeight, 0.535, 0.555, mats.bruynzeelKristalgrijs));

  // Pos 700 + 4400: Pelgrim PCS51178N 178 cm No-Frost Fridge/Freezer Column (x = 2.864 .. 3.464)
  addFrontZ(2.864, 3.464, K.plinthHeight, 0.840, 0.580, 'Pelgrim PCS51178N No-Frost Vriezer (onderdeur)');
  addFrontZ(2.864, 3.464, 0.840, 2.180, 0.580, 'Pelgrim PCS51178N No-Frost Koelkast (178 cm nis)');
  addFrontZ(2.864, 3.464, 2.180, K.totalTallHeight, 0.580, 'Opzetkast 60×39 cm boven koelkast');

  // Pos 750: 16 mm Kristalgrijs End Panel (2564 x 598 mm) with Black Moisture Seal Profile (Manchet: Zwart)!
  root.add(createBox(3.464, 3.480, 0.000, 0.008, 0.000, 0.598, mats.matteBlackMetal)); // Black Manchet!
  root.add(createBox(3.464, 3.480, 0.008, K.totalTallHeight, 0.000, 0.598, mats.bruynzeelKristalgrijs));

  // =========================================================================
  // 2. COOKING PENINSULA / SCHIEREILAND (x = 0.000 .. 2.466, z = 1.500 .. 2.454, h = 0.975 m)
  // =========================================================================
  const P = K.peninsula;
  // Pos 2050: 30 mm Polished Composiet Raven Peninsula Worktop (2466 x 954 x 30 mm, VX3 Verstek)
  const topSlab = createBeveledFront(P.length, 0.030, P.depth, mats.composietRaven, 0.002);
  topSlab.position.set(P.xStart + P.length * 0.5, 0.960, P.zStart + P.depth * 0.5);
  topSlab.userData = { interactiveType: 'info', label: 'Werkblad Composiet Raven Gepolijst (2466 × 954 × 30 mm, VX3 Verstek)' };
  root.add(topSlab);
  interactives.push(topSlab);

  // West half cabinet block (x = 0.000 .. 1.266: North side 566 mm deep drawers + South side 340 mm deep LTOA1234R0 Tip-On cabinets)
  root.add(createBox(0.000, 1.250, 0.000, 0.100, P.zStart + 0.045, P.zEnd - 0.045, mats.bruynzeelKristalgrijs)); // Plinth
  root.add(createBox(0.003, 1.247, 0.100, 0.945, P.zStart + 0.020, P.zEnd - 0.020, mats.cabinetShadowGap));
  // Center divider panel at x = 1.250..1.266 supporting double-sided breakfast bar overhang!
  root.add(createBox(1.250, 1.266, 0.000, 0.945, P.zStart + 0.004, P.zEnd - 0.004, mats.bruynzeelKristalgrijs));

  // North (Kitchen aisle) drawer fronts facing -Z (at z = P.zStart = 1.500): 50 mm filler + 400 mm 2-drawer + 800 mm 2-drawer hob unit
  const addIslandNorthFront = (x0, x1, y0, y1, label) => {
    const m = createBeveledFront((x1 - x0) - gap * 2, (y1 - y0) - gap * 2, frontT, mats.bruynzeelKristalgrijs, 0.0018);
    m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, P.zStart + frontT * 0.5);
    m.userData = { interactiveType: 'info', label };
    root.add(m);
    interactives.push(m);
  };
  root.add(createBox(0.000, 1.250, 0.912, 0.945, P.zStart + 0.02, P.zStart + 0.045, mats.bruynzeelKristalgrijs)); // J-profile
  addIslandNorthFront(0.000, 0.050, 0.100, 0.912, 'Passtrook eiland');
  addIslandNorthFront(0.050, 0.450, 0.100, 0.505, 'Onderkast 40 cm — Onderkorf + T-box glas');
  addIslandNorthFront(0.050, 0.450, 0.505, 0.912, 'Onderkast 40 cm — Bovenkorf + binnenbesteklade');
  addIslandNorthFront(0.450, 1.250, 0.100, 0.505, 'Kookplaatkast 80 cm — Voorraadlade');
  addIslandNorthFront(0.450, 1.250, 0.505, 0.912, 'Kookplaatkast 80 cm — Werkbladafzuiging unit');

  // South (Living Room) Tip-On 2-door cabinet (LTOA1234R0: 50 mm filler + 2x 600 mm doors facing +Z at z = P.zEnd = 2.454)
  const addIslandSouthFront = (x0, x1, y0, y1, label) => {
    const m = createBeveledFront((x1 - x0) - gap * 2, (y1 - y0) - gap * 2, frontT, mats.bruynzeelKristalgrijs, 0.0018);
    m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, P.zEnd - frontT * 0.5);
    m.userData = { interactiveType: 'info', label };
    root.add(m);
    interactives.push(m);
  };
  addIslandSouthFront(0.000, 0.050, 0.100, 0.945, 'Passtrook woonkamerzijde');
  addIslandSouthFront(0.050, 0.650, 0.100, 0.945, 'Eiland-opbergkast 120×34 cm (Tip-On deur links)');
  addIslandSouthFront(0.650, 1.250, 0.100, 0.945, 'Eiland-opbergkast 120×34 cm (Tip-On deur rechts)');

  // Pos 1900: Pelgrim IKR6064 60 cm Black-Glass 4-Zone Induction Hob with Integrated Downdraft Extractor
  const hobX = 0.850;
  const hobZ = P.zStart + 0.300;
  const hobGlass = createBeveledFront(0.600, 0.006, 0.520, mats.blackApplianceGlass, 0.0015);
  hobGlass.position.set(hobX, 0.977, hobZ);
  hobGlass.userData = { interactiveType: 'info', label: 'Pelgrim IKR6064 — Inductiekookplaat 60 cm met werkbladafzuiging (458 m³/u, A+++)' };
  root.add(hobGlass);
  interactives.push(hobGlass);
  // Central downdraft intake grille
  root.add(createBox(hobX - 0.055, hobX + 0.055, 0.978, 0.982, hobZ - 0.175, hobZ + 0.175, mats.matteBlackMetal));
  // Subtle induction zone rings
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x34383d });
  for (const [rx, rz] of [[-0.17, -0.12], [-0.17, 0.12], [0.17, -0.12], [0.17, 0.12]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.068, 0.072, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(hobX + rx, 0.9805, hobZ + rz);
    root.add(ring);
  }

  // =========================================================================
  // 3A. ENVISIONED UPGRADE: SLIM 300 mm CENTERED WINE COOLER, POP-UP SOCKET & 4 BARSTOOLS (2 LIVING + 2 KITCHEN)
  // =========================================================================
  const zMid = (P.zStart + P.zEnd) * 0.5; // 1.977 m
  const spZ0 = zMid - 0.176; // 1.801 m (352 mm centered spine -> ~301 mm knee overhang on BOTH sides!)
  const spZ1 = zMid + 0.176; // 2.153 m
  const wcZ0 = zMid - 0.150; // 1.827 m (exact 300 mm slim undercounter wine cooler width)
  const wcZ1 = zMid + 0.150; // 2.127 m
  const wcFrontX = 2.400;    // Leaves crisp 66 mm Composiet Raven overhang to P.xEnd = 2.466 m

  // Rear spine support enclosing back of wine cooler (x = 1.266 .. 1.825)
  wineCoolerGroup.add(createBox(1.266, 1.825, 0.000, 0.008, spZ0 + 0.004, spZ1 - 0.004, mats.matteBlackMetal)); // Black Manchet
  wineCoolerGroup.add(createBox(1.266, 1.825, 0.008, 0.100, spZ0 + 0.025, spZ1 - 0.025, mats.bruynzeelKristalgrijs)); // Recessed plinth
  wineCoolerGroup.add(createBox(1.266, 1.825, 0.008, 0.945, spZ0, spZ0 + 0.026, mats.bruynzeelKristalgrijs)); // North cheek
  wineCoolerGroup.add(createBox(1.266, 1.825, 0.008, 0.945, spZ1 - 0.026, spZ1, mats.bruynzeelKristalgrijs)); // South cheek
  wineCoolerGroup.add(createBox(1.269, 1.825, 0.100, 0.945, spZ0 + 0.028, spZ1 - 0.028, mats.bruynzeelKristalgrijs)); // Solid spine core

  // Flanking 26 mm Kristalgrijs side cheeks framing the slim 300 mm Wine Cooler (x = 1.825 .. 2.400)
  wineCoolerGroup.add(createBox(1.825, wcFrontX, 0.000, 0.008, spZ0, wcZ0, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(1.825, wcFrontX, 0.000, 0.008, wcZ1, spZ1, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(1.825, wcFrontX, 0.008, 0.945, spZ0, wcZ0, mats.bruynzeelKristalgrijs)); // North cheek
  wineCoolerGroup.add(createBox(1.825, wcFrontX, 0.008, 0.945, wcZ1, spZ1, mats.bruynzeelKristalgrijs)); // South cheek
  // Top strip between wine cooler door and underside of worktop
  wineCoolerGroup.add(createBox(1.825, wcFrontX, 0.935, 0.945, wcZ0, wcZ1, mats.matteBlackMetal));

  // Dark ventilated plinth grille under wine cooler
  wineCoolerGroup.add(createBox(2.382, 2.398, 0.006, 0.096, wcZ0 + 0.010, wcZ1 - 0.010, mats.matteBlackMetal));
  // Interior dark wine-cooler cavity built as 5 open-front liner panels (leaving East front open behind glass door!)
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.72, emissive: 0x2a1808, emissiveIntensity: 0.35 });
  wineCoolerGroup.add(createBox(1.840, 1.856, 0.105, 0.928, wcZ0 + 0.014, wcZ1 - 0.014, cavityMat)); // Back wall
  wineCoolerGroup.add(createBox(1.856, 2.375, 0.105, 0.118, wcZ0 + 0.014, wcZ1 - 0.014, cavityMat)); // Bottom liner
  wineCoolerGroup.add(createBox(1.856, 2.375, 0.915, 0.928, wcZ0 + 0.014, wcZ1 - 0.014, cavityMat)); // Top liner
  wineCoolerGroup.add(createBox(1.856, 2.375, 0.118, 0.915, wcZ0 + 0.010, wcZ0 + 0.021, cavityMat)); // North inner liner
  wineCoolerGroup.add(createBox(1.856, 2.375, 0.118, 0.915, wcZ1 - 0.021, wcZ1 - 0.010, cavityMat)); // South inner liner
  // Warm 2700K interior LED strip + PointLight inside wine cooler
  const wcLedMat = new THREE.MeshStandardMaterial({ color: 0xffdfaa, emissive: 0xffaa44, emissiveIntensity: 2.5 });
  wineCoolerGroup.add(createBox(wcFrontX - 0.068, wcFrontX - 0.048, 0.895, 0.908, wcZ0 + 0.045, wcZ1 - 0.045, wcLedMat, false));
  const wcLight = new THREE.PointLight(0xffb458, 0.75, 1.15, 2.0);
  wcLight.position.set(wcFrontX - 0.14, 0.58, zMid);
  wineCoolerGroup.add(wcLight);

  // 5 Natural Oak wooden bottle racks + 2 wine bottles side-by-side per shelf!
  const bottleGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x162615, roughness: 0.12, clearcoat: 0.9 });
  const foilRed = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.35, metalness: 0.5 });
  const foilGold = new THREE.MeshStandardMaterial({ color: 0xc5a049, roughness: 0.3, metalness: 0.8 });
  const shelfYs = [0.19, 0.33, 0.47, 0.63, 0.77];
  for (let s = 0; s < shelfYs.length; s++) {
    const sy = shelfYs[s];
    // Oak front slat & shelf
    wineCoolerGroup.add(createBox(1.88, wcFrontX - 0.040, sy, sy + 0.018, wcZ0 + 0.022, wcZ1 - 0.022, mats.naturalOak));
    // Digital dual-zone blue temperature bar in middle divider
    if (s === 2) {
      const dispMat = new THREE.MeshStandardMaterial({ color: 0x88ddff, emissive: 0x33aaff, emissiveIntensity: 1.2 });
      wineCoolerGroup.add(createBox(wcFrontX - 0.038, wcFrontX - 0.032, sy + 0.065, sy + 0.085, zMid - 0.028, zMid + 0.028, dispMat, false));
    }
    // 2 wine bottles lying horizontally per shelf (necks pointing outward toward East glass door!)
    for (const [bIdx, bz] of [[0, zMid - 0.056], [1, zMid + 0.056]]) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.21, 14), bottleGlassMat);
      body.rotation.z = Math.PI / 2;
      body.position.set(wcFrontX - 0.21, sy + 0.052, bz);
      wineCoolerGroup.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.075, 12), (s + bIdx) % 2 === 0 ? foilGold : foilRed);
      neck.rotation.z = Math.PI / 2;
      neck.position.set(wcFrontX - 0.085, sy + 0.052, bz);
      wineCoolerGroup.add(neck);
    }
  }

  // Black anodized 36 mm door frame + tinted glass window facing East (+X) + sleek vertical handle bar
  const fBar = 0.036;
  wineCoolerGroup.add(createBox(2.376, 2.398, 0.100, 0.938, wcZ0 + 0.004, wcZ0 + 0.004 + fBar, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(2.376, 2.398, 0.100, 0.938, wcZ1 - 0.004 - fBar, wcZ1 - 0.004, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(2.376, 2.398, 0.100, 0.100 + fBar, wcZ0 + 0.004, wcZ1 - 0.004, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(2.376, 2.398, 0.938 - fBar, 0.938, wcZ0 + 0.004, wcZ1 - 0.004, mats.matteBlackMetal));
  const wcGlassDoor = createBox(2.382, 2.390, 0.100 + fBar, 0.938 - fBar, wcZ0 + 0.004 + fBar, wcZ1 - 0.004 - fBar, mats.wineCoolerGlass, false);
  wcGlassDoor.userData = { interactiveType: 'info', label: 'Smalle Inbouw Wijnkoeler 30 cm (Dual-Zone, Zwart glas, 5 Eiken leggers & LED)' };
  wineCoolerGroup.add(wcGlassDoor);
  interactives.push(wcGlassDoor);
  // Sleek vertical matte-black door handle bar on North edge of glass door
  wineCoolerGroup.add(createBox(2.402, 2.414, 0.560, 0.880, wcZ0 + 0.018, wcZ0 + 0.030, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(2.395, 2.404, 0.585, 0.597, wcZ0 + 0.019, wcZ0 + 0.029, mats.matteBlackMetal));
  wineCoolerGroup.add(createBox(2.395, 2.404, 0.845, 0.857, wcZ0 + 0.019, wcZ0 + 0.029, mats.matteBlackMetal));

  // Circular Dual Flush Pop-Up / Twist Countertop Power Socket centered on peninsula spine
  const popSocket = new THREE.Group();
  popSocket.position.set(1.30, 0.976, zMid);
  const bezelDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.060, 0.005, 28), mats.rvsBrushed);
  popSocket.add(bezelDisc);
  for (const sx of [-0.024, 0.024]) {
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.007, 18), mats.matteBlackMetal);
    well.position.set(sx, 0.001, 0);
    popSocket.add(well);
  }
  bezelDisc.userData = { interactiveType: 'info', label: 'Bachmann Twist Dubbele Inbouw-WCD in Composiet Raven eilandblad' };
  interactives.push(bezelDisc);
  wineCoolerGroup.add(popSocket);

  // 4 Sculpted Matte-Black Modern Barstools: 2 on Living Room (South) side + 2 on Kitchen (North) side!
  const buildBarstool = (bx, bz, rotY = 0, sideLabel = 'woonkamerzijde') => {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, bz);
    sg.rotation.y = rotY;
    // Molded curved saddle seat at y = 0.67 m
    const seat = createBeveledFront(0.39, 0.045, 0.35, mats.matteBlackMetal, 0.014);
    seat.position.set(0, 0.665, 0);
    sg.add(seat);
    const backLip = createBeveledFront(0.37, 0.095, 0.035, mats.matteBlackMetal, 0.012);
    backLip.position.set(0, 0.715, 0.155);
    backLip.rotation.x = -0.22;
    sg.add(backLip);

    // 4 splayed tapered black steel legs + footrest bars
    const legOffsets = [[-0.15, -0.13], [0.15, -0.13], [-0.15, 0.13], [0.15, 0.13]];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.665, 10), mats.matteBlackMetal);
      leg.position.set(lx * 1.12, 0.33, lz * 1.12);
      leg.rotation.z = lx > 0 ? 0.06 : -0.06;
      leg.rotation.x = lz > 0 ? -0.06 : 0.06;
      leg.castShadow = true;
      sg.add(leg);
    }
    // Footrest perimeter
    sg.add(createBox(-0.17, 0.17, 0.22, 0.235, -0.16, -0.145, mats.matteBlackMetal));
    sg.add(createBox(-0.17, 0.17, 0.22, 0.235, 0.145, 0.16, mats.matteBlackMetal));
    sg.add(createBox(-0.175, -0.16, 0.22, 0.235, -0.15, 0.15, mats.matteBlackMetal));
    sg.add(createBox(0.16, 0.175, 0.22, 0.235, -0.15, 0.15, mats.matteBlackMetal));

    sg.traverse((c) => {
      if (c.isMesh) {
        c.userData = { interactiveType: 'info', label: `Barkruk Matzwart (${sideLabel}, 67 cm zithoogte t.b.v. 97,5 cm kookeiland)` };
        interactives.push(c);
      }
    });
    return sg;
  };
  // 2 Barstools on Living Room side (South, facing North -Z)
  wineCoolerGroup.add(buildBarstool(1.560, P.zEnd - 0.035, 0, 'woonkamerzijde'));
  wineCoolerGroup.add(buildBarstool(2.060, P.zEnd - 0.035, 0, 'woonkamerzijde'));
  // 2 Barstools on Kitchen side (North, facing South +Z)
  wineCoolerGroup.add(buildBarstool(1.560, P.zStart + 0.035, Math.PI, 'keukenzijde'));
  wineCoolerGroup.add(buildBarstool(2.060, P.zStart + 0.035, Math.PI, 'keukenzijde'));
  root.add(wineCoolerGroup);

  // =========================================================================
  // 3B. ORIGINAL BRUYNZEEL A/B VARIANT (Centered 372 mm Kristalgrijs Spine — Pos 3650/3700/3750/3800)
  // =========================================================================
  const origZ0 = zMid - 0.186; // 1.791 m
  const origZ1 = zMid + 0.186; // 2.163 m
  originalEndGroup.add(createBox(1.266, 2.166, 0.000, 0.008, origZ0, origZ1, mats.matteBlackMetal));
  originalEndGroup.add(createBox(1.266, 2.166, 0.008, 0.100, origZ0 + 0.025, origZ1 - 0.025, mats.bruynzeelKristalgrijs));
  originalEndGroup.add(createBox(1.266, 2.166, 0.100, 0.945, origZ0 + 0.020, origZ1 - 0.020, mats.cabinetShadowGap));
  originalEndGroup.add(createBox(1.266, 2.166, 0.008, 0.945, origZ0, origZ0 + 0.016, mats.bruynzeelKristalgrijs)); // Pos 3750 (900 mm side)
  originalEndGroup.add(createBox(1.266, 2.166, 0.008, 0.945, origZ1 - 0.016, origZ1, mats.bruynzeelKristalgrijs)); // Pos 3800 (900 mm side)
  originalEndGroup.add(createBox(2.166, 2.182, 0.000, 0.008, origZ0, origZ1, mats.matteBlackMetal)); // Black Manchet
  originalEndGroup.add(createBox(2.166, 2.182, 0.008, 0.945, origZ0, origZ1, mats.bruynzeelKristalgrijs)); // Pos 3700 (372 mm end panel)
  root.add(originalEndGroup);

  // Optional 50 mm Composiet Raven Upstand along backsplash (toggled via backsplash mode 'upstand')
  const ravenUpstand = createBox(0.634, 2.434, 0.975, 1.035, 0.002, 0.022, mats.composietRaven);
  ravenUpstand.visible = false;
  root.add(ravenUpstand);

  return {
    root,
    interactives,
    underCabinetLights,
    setKitchenVariant(variant) {
      const isWine = variant === 'winecooler';
      wineCoolerGroup.visible = isWine;
      originalEndGroup.visible = !isWine;
    },
    setBacksplashMode(mode) {
      mats.setBacksplashStyle(mode);
      ravenUpstand.visible = mode === 'upstand';
    },
    setUnderCabinetLedIntensity(val) {
      for (const item of underCabinetLights) {
        item.light.intensity = val * 0.65;
        item.lensMat.emissiveIntensity = val > 0.02 ? 0.5 + val * 2.0 : 0.0;
      }
    },
  };
}
