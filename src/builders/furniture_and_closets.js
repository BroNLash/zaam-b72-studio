import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BED_CRAFT_SPEC } from '../bim/b72_asbuilt_schema.js';

function rBox(w, h, d, mat, rad = 0.015, cast = true) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

function sBox(minX, maxX, minY, maxY, minZ, maxZ, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ), mat);
  m.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export const SOFA_SWATCHES = [
  { id: 'boucle_cream', name: 'Warm Bouclé Crème', hex: '#DCD5C7' },
  { id: 'oatmeal_linen', name: 'Haver Linnen', hex: '#C2B7A4' },
  { id: 'olive_sage', name: 'Olijf & Salie', hex: '#6B7763' },
  { id: 'cognac', name: 'Cognac Leer-look', hex: '#965D3C' },
  { id: 'charcoal_wool', name: 'Antraciet Wol', hex: '#43464B' },
  { id: 'terracotta_velvet', name: 'Terracotta Velours', hex: '#A35C48' },
];

export const CLOSET_FINISHES = [
  { id: 'white_lion', name: 'Mat Wit (EBC White Lion)', hex: '#F3F3EF' },
  { id: 'craft_eiken', name: 'Craft Rustiek Eiken + Zwart profiel (Bed match)', type: 'craft_oak' },
  { id: 'kristalgrijs', name: 'Kristalgrijs (Bruynzeel match)', hex: '#DCDEDC' },
  { id: 'natural_oak', name: 'Naturel Eiken Fineer', type: 'oak' },
  { id: 'nebraska_eiken', name: 'Nebraska Eiken (Badkamer match)', type: 'nebraska' },
  { id: 'smoked_walnut', name: 'Gerookt Notenhout', type: 'walnut' },
];

/**
 * Build Apartment B72 Interactive Closet, Living/Bedroom Furniture, Curtains, Surround Speakers & Clearance Checker
 * Pre-seeded to Brendan's exact 2025-06-26 as-built electrical, surround-sound & B Bright Bed Craft (140x200) layout!
 */
export function buildFurnitureAndClosets(mats, shell = null) {
  const root = new THREE.Group();
  root.name = 'B72_Furniture_And_Closets';

  const interactives = [];
  const movableItems = new Map();

  // State for dynamic configurator controls & automated interior architect styling
  const state = {
    sofaHex: '#DCD5C7',
    sofaAccentHex: '#7F8A78',
    rugHex: '#E4DFD5',
    sofaStyle: 'straight_180', // 'straight_180' | 'chaise_180'
    tvInches: 65,              // 55 | 65 | 75
    showSurroundSpeakers: true,
    showDiningTable: false,
    showCurtains: true,
    windowDressingType: 'plisse',   // 'plisse' | 'wave_sheer' | 'combi' | 'none'
    windowDressingHex: '#F3EFE6',   // Active plissé / curtain fabric color
    plissePosition: 'privacy_tdbu', // 'privacy_tdbu' | 'half' | 'closed'
    plisseOnKitchenWindow: true,    // Fit plissé blind inside West kitchen square window
    curtainClosed: false,
    closetHeightCm: 255,       // 236 (standard PAX) | 255 (ceiling-fitted maatwerk)
    closetFinish: 'white_lion',
    closetDoorType: 'hinged',  // 'hinged' | 'sliding_mirror'
    closetOpen: false,
    bedWidthCm: 140,           // 140 (selected Bed Craft!) | 160 | 180
    nightstandStyle: 'craft_2laden', // 'craft_2laden' | 'floating_oak' | 'none'
    duvetHex: '#BDB6AA',
    bedThrowHex: '#474543',
    bedAccentPillowHex: '#8C9385',
    showBedroomDesk: true,
    showBalconySet: true,
  };

  // =========================================================================
  // 1. LIVING ROOM: 180 cm SOFA BETWEEN 1250+vl SURROUND SPEAKERS (z = 2.65..4.45)
  // =========================================================================
  const sofaMat = mats.createUpholsteryMaterial(state.sofaHex, 0.88);
  const cushionAccentMat = mats.createUpholsteryMaterial(state.sofaAccentHex, 0.85);
  const sofaGroup = new THREE.Group();
  // East wall inner face is x = 4.600; sofa depth 0.92 m -> center at x = 4.11, z = 3.550 (exact midpoint of 2.650 & 4.450!)
  sofaGroup.position.set(4.11, 0, 3.550);
  root.add(sofaGroup);

  function rebuildSofa() {
    while (sofaGroup.children.length) sofaGroup.remove(sofaGroup.children[0]);
    sofaMat.color.set(state.sofaHex);
    cushionAccentMat.color.set(state.sofaAccentHex || '#7F8A78');
    const L = 1.800; // Brendan's exact 180 cm sofa length!
    const D = 0.920;

    // Matte black slim legs
    for (const [lx, lz] of [[-0.36, -0.82], [0.36, -0.82], [-0.36, 0.82], [0.36, 0.82]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.13, 10), mats.matteBlackMetal);
      leg.position.set(lx, 0.065, lz);
      sofaGroup.add(leg);
    }
    // Base deck (facing -X toward West TV wall!)
    const base = rBox(D, 0.16, L, sofaMat, 0.03);
    base.position.set(0, 0.20, 0);
    sofaGroup.add(base);
    // Backrest along +X (East wall side)
    const back = rBox(0.20, 0.48, L, sofaMat, 0.045);
    back.position.set(D * 0.5 - 0.10, 0.50, 0);
    sofaGroup.add(back);
    // Left & Right sculpted armrests
    for (const sz of [-1, 1]) {
      const arm = rBox(D - 0.04, 0.34, 0.16, sofaMat, 0.04);
      arm.position.set(-0.01, 0.43, sz * (L * 0.5 - 0.08));
      sofaGroup.add(arm);
    }
    // 2 plush 74 cm seat cushions + 2 back cushions + 2 accent throw pillows
    for (const sz of [-0.37, 0.37]) {
      const isChaise = state.sofaStyle === 'chaise_180' && sz > 0;
      const seatD = isChaise ? D + 0.52 : D - 0.22;
      const seatX = isChaise ? -0.35 : -0.09;
      if (isChaise) {
        const chBase = rBox(0.54, 0.16, 0.74, sofaMat, 0.03);
        chBase.position.set(-D * 0.5 - 0.25, 0.20, sz);
        sofaGroup.add(chBase);
      }
      const seat = rBox(seatD, 0.14, 0.73, sofaMat, 0.038);
      seat.position.set(seatX, 0.34, sz);
      sofaGroup.add(seat);

      const bCush = rBox(0.16, 0.36, 0.72, sofaMat, 0.05);
      bCush.position.set(D * 0.5 - 0.24, 0.56, sz);
      bCush.rotation.z = 0.10;
      sofaGroup.add(bCush);
    }
    const throwP = rBox(0.11, 0.32, 0.34, cushionAccentMat, 0.05);
    throwP.position.set(0.10, 0.52, -0.56);
    throwP.rotation.y = 0.28;
    sofaGroup.add(throwP);

    const throwP2 = rBox(0.10, 0.28, 0.31, cushionAccentMat, 0.045);
    throwP2.position.set(0.11, 0.50, 0.55);
    throwP2.rotation.y = -0.24;
    sofaGroup.add(throwP2);

    sofaGroup.traverse((c) => {
      if (c.isMesh) {
        c.userData = {
          interactiveType: 'furniture',
          itemId: 'sofa_180',
          label: 'Bank 180 cm (exact tussen 1250+vl surround-aansluitingen op 20 cm & 200 cm)',
        };
      }
    });
  }
  rebuildSofa();
  movableItems.set('sofa_180', {
    id: 'sofa_180',
    label: 'Bank (180 cm)',
    group: sofaGroup,
    halfW: 0.46,
    halfD: 0.90,
    maxY: 0.78,
    room: 'woonkamer_keuken',
  });

  // Wall-mounted Rear Surround Speakers at exact 2025-06-26 coordinates (z = 2.650 & z = 4.450, y = 1.250 m on East wall!)
  const surroundGroup = new THREE.Group();
  for (const [sz, tag] of [[2.650, 'Noord (200 cm)'], [4.450, 'Zuid (20 cm)']]) {
    const spk = rBox(0.13, 0.21, 0.12, mats.matteBlackMetal, 0.018);
    spk.position.set(4.525, 1.250, sz);
    spk.rotation.y = sz < 3.5 ? -0.25 : 0.25; // angled slightly inward toward 180 cm sofa!
    spk.userData = { interactiveType: 'info', label: `Surround speaker ${tag} op 1250+vl loze leiding` };
    surroundGroup.add(spk);
    interactives.push(spk);
  }
  root.add(surroundGroup);

  // =========================================================================
  // 2. LIVING ROOM WEST WALL: WALL-MOUNTED OLED TV (z = 3.700 = 950 mm from South!) + MEDIA CONSOLE
  // =========================================================================
  const tvHubGroup = new THREE.Group();
  tvHubGroup.position.set(0.22, 0, 3.68); // Centered directly over the 950 mm (z=3.70) HDMI wall duct!
  root.add(tvHubGroup);

  function rebuildTvAndConsole() {
    while (tvHubGroup.children.length) tvHubGroup.remove(tvHubGroup.children[0]);
    // Floating / low Natural Oak Media Console (1.80 m long x 0.40 m deep x 0.36 m high, y = 0.16..0.46)
    const consoleBody = rBox(0.40, 0.30, 1.82, mats.naturalOak, 0.008);
    consoleBody.position.set(0.0, 0.31, 0);
    tvHubGroup.add(consoleBody);
    // Soundbar resting on console below TV
    const soundbar = rBox(0.09, 0.055, 0.98, mats.matteBlackMetal, 0.012);
    soundbar.position.set(-0.04, 0.49, 0.02);
    tvHubGroup.add(soundbar);

    // Wall-mounted OLED TV (55" = 1.23x0.71m, 65" = 1.45x0.83m, 75" = 1.67x0.96m) centered on 900+vl HDMI duct!
    const dims = state.tvInches === 55 ? [1.23, 0.71] : state.tvInches === 75 ? [1.67, 0.96] : [1.45, 0.83];
    const bezel = rBox(0.028, dims[1], dims[0], mats.matteBlackMetal, 0.004);
    bezel.position.set(-0.19, 1.12, 0.02);
    tvHubGroup.add(bezel);

    const screenMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d131a,
      emissive: 0x162432,
      emissiveIntensity: 0.25,
      roughness: 0.07,
      clearcoat: 0.95,
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(dims[0] - 0.025, dims[1] - 0.025), screenMat);
    scr.rotation.y = Math.PI / 2;
    scr.position.set(-0.174, 1.12, 0.02);
    tvHubGroup.add(scr);

    tvHubGroup.traverse((c) => {
      if (c.isMesh) {
        c.userData = {
          interactiveType: 'furniture',
          itemId: 'tv_console',
          label: `${state.tvInches}" OLED TV + Zwevend Eiken TV-meubel (op 95 cm / 900+vl HDMI-kabelgoot)`,
        };
      }
    });
  }
  rebuildTvAndConsole();
  movableItems.set('tv_console', {
    id: 'tv_console',
    label: 'TV & Meubel',
    group: tvHubGroup,
    halfW: 0.22,
    halfD: 0.91,
    maxY: 0.50,
    room: 'woonkamer_keuken',
  });

  // =========================================================================
  // 3. RUG, COFFEE TABLE, OPTIONAL DINING TABLE & BALCONY BISTRO SET
  // =========================================================================
  // Textured Warm Wool Area Rug under living lounge
  const rugMat = mats.createUpholsteryMaterial(state.rugHex, 0.95);
  const rug = rBox(2.35, 0.014, 2.25, rugMat, 0.005, false);
  rug.position.set(2.85, 0.007, 3.55);
  root.add(rug);

  // Organic Round Oak Coffee Table (x = 2.88, z = 3.55)
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(2.88, 0, 3.55);
  const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.028, 32), mats.naturalOak);
  cTop.position.y = 0.36;
  cTop.castShadow = true;
  cTop.receiveShadow = true;
  coffeeGroup.add(cTop);
  const cPed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.35, 24), mats.naturalOak);
  cPed.position.y = 0.175;
  cPed.castShadow = true;
  coffeeGroup.add(cPed);
  coffeeGroup.traverse((c) => {
    if (c.isMesh) c.userData = { interactiveType: 'furniture', itemId: 'coffee_table', label: 'Salontafel Eiken Ø84 cm' };
  });
  root.add(coffeeGroup);
  movableItems.set('coffee_table', {
    id: 'coffee_table',
    label: 'Salontafel Ø84',
    group: coffeeGroup,
    halfW: 0.42,
    halfD: 0.42,
    maxY: 0.38,
    room: 'woonkamer_keuken',
  });

  // Optional Compact Round Dining Table (Ø95 cm + 2 chairs) so Brendan can test if a table also fits beside the island!
  const diningGroup = new THREE.Group();
  diningGroup.position.set(3.55, 0, 1.85);
  diningGroup.visible = state.showDiningTable;
  const dTop = new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.028, 32), mats.naturalOak);
  dTop.position.y = 0.75;
  dTop.castShadow = true;
  diningGroup.add(dTop);
  const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.74, 24), mats.matteBlackMetal);
  dLeg.position.y = 0.37;
  diningGroup.add(dLeg);
  for (const cz of [-0.56, 0.56]) {
    const chSeat = rBox(0.44, 0.045, 0.42, cushionAccentMat, 0.015);
    chSeat.position.set(0, 0.45, cz);
    diningGroup.add(chSeat);
    const chBack = rBox(0.42, 0.34, 0.04, cushionAccentMat, 0.015);
    chBack.position.set(0, 0.64, cz + (cz > 0 ? 0.19 : -0.19));
    diningGroup.add(chBack);
    for (const [lx, lz] of [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.45, 8), mats.matteBlackMetal);
      l.position.set(lx, 0.225, cz + lz);
      diningGroup.add(l);
    }
  }
  diningGroup.traverse((c) => {
    if (c.isMesh) c.userData = { interactiveType: 'furniture', itemId: 'dining_table', label: 'Compacte ronde eettafel Ø95 cm + 2 stoelen' };
  });
  root.add(diningGroup);
  movableItems.set('dining_table', {
    id: 'dining_table',
    label: 'Ronde Eettafel Ø95',
    group: diningGroup,
    halfW: 0.48,
    halfD: 0.68,
    maxY: 0.78,
    room: 'woonkamer_keuken',
  });

  // Balcony Outdoor Bistro Lounge Set (x = 2.55, z = 6.05)
  const balconySetGroup = new THREE.Group();
  const bTable = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.02, 24), mats.matteBlackMetal);
  bTable.position.set(2.35, 0.56, 6.10);
  balconySetGroup.add(bTable);
  const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.18, 0.56, 16), mats.matteBlackMetal);
  bPed.position.set(2.35, 0.28, 6.10);
  balconySetGroup.add(bPed);
  for (const [cx, rotY] of [[1.68, 0.45], [2.98, -0.45]]) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, 6.12);
    ch.rotation.y = rotY;
    const st = rBox(0.52, 0.06, 0.50, cushionAccentMat, 0.02);
    st.position.y = 0.38;
    ch.add(st);
    const bk = rBox(0.50, 0.38, 0.06, cushionAccentMat, 0.02);
    bk.position.set(0, 0.58, 0.22);
    bk.rotation.x = -0.22;
    ch.add(bk);
    for (const [lx, lz] of [[-0.22, -0.20], [0.22, -0.20], [-0.22, 0.20], [0.22, 0.20]]) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.38, 8), mats.matteBlackMetal);
      lg.position.set(lx, 0.19, lz);
      ch.add(lg);
    }
    balconySetGroup.add(ch);
  }
  root.add(balconySetGroup);

  // =========================================================================
  // 4. BEDROOM: CONFIGURABLE NORTH-WALL WARDROBE CLOSET (~190 x 60 x 236/255 cm)
  // =========================================================================
  const closetGroup = new THREE.Group();
  // Niche on Bedroom North wall: x = 5.68 .. 7.56 (1.88 m wide), z = 0.505 .. 1.105 (0.60 m deep)
  closetGroup.position.set(6.62, 0, 0.805);
  root.add(closetGroup);

  function getClosetMaterial() {
    switch (state.closetFinish) {
      case 'craft_eiken': return mats.craftWildOak;
      case 'kristalgrijs': return mats.bruynzeelKristalgrijs;
      case 'natural_oak': return mats.naturalOak;
      case 'nebraska_eiken': return mats.nebraskaEiken;
      case 'smoked_walnut': return mats.smokedWalnut;
      default: return mats.doorWhiteLion;
    }
  }

  function rebuildCloset() {
    while (closetGroup.children.length) closetGroup.remove(closetGroup.children[0]);
    const W = 1.880;
    const D = 0.600;
    const cH = state.closetHeightCm / 100; // 2.36 or 2.55 m
    const cMat = getClosetMaterial();
    const isCraft = state.closetFinish === 'craft_eiken';
    const interiorMat = isCraft ? mats.craftWildOak : mats.naturalOak;

    // Carcass shell (top, bottom, sides, back, center divider) so opening doors shows rich PAX interior!
    closetGroup.add(sBox(-W * 0.5, W * 0.5, 0, 0.07, -D * 0.5, D * 0.5 - 0.02, isCraft ? mats.matteBlackMetal : cMat)); // Plinth
    closetGroup.add(sBox(-W * 0.5, -W * 0.5 + 0.018, 0.07, cH, -D * 0.5, D * 0.5 - 0.02, cMat));
    closetGroup.add(sBox(W * 0.5 - 0.018, W * 0.5, 0.07, cH, -D * 0.5, D * 0.5 - 0.02, cMat));
    closetGroup.add(sBox(-W * 0.5, W * 0.5, cH - 0.018, cH, -D * 0.5, D * 0.5 - 0.02, cMat));
    closetGroup.add(sBox(-W * 0.5 + 0.018, W * 0.5 - 0.018, 0.07, cH - 0.018, -D * 0.5, -D * 0.5 + 0.012, interiorMat));
    closetGroup.add(sBox(-0.009, 0.009, 0.07, cH - 0.018, -D * 0.5, D * 0.5 - 0.03, interiorMat));

    // Left bay: hanging coat rail + 4 hung jackets/shirts + top shelf
    closetGroup.add(sBox(-W * 0.5 + 0.018, -0.009, 1.92, 1.938, -D * 0.5, D * 0.5 - 0.04, interiorMat));
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, W * 0.5 - 0.03, 12), mats.rvsBrushed);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-W * 0.25, 1.82, 0);
    closetGroup.add(rail);
    const shirtColors = ['#D8D5CE', '#5E6E78', '#8D9687', '#383C42'];
    for (let i = 0; i < 4; i++) {
      const garment = rBox(0.09, 0.78, 0.42, mats.createUpholsteryMaterial(shirtColors[i]), 0.02);
      garment.position.set(-0.74 + i * 0.17, 1.38, 0);
      closetGroup.add(garment);
    }

    // Right bay: 5 shelves + 2 bottom drawers + warm interior closet LED when open!
    for (const sy of [0.42, 0.78, 1.14, 1.50, 1.92]) {
      closetGroup.add(sBox(0.009, W * 0.5 - 0.018, sy, sy + 0.018, -D * 0.5, D * 0.5 - 0.04, interiorMat));
    }
    if (state.closetOpen) {
      const clLight = new THREE.PointLight(0xffe2b0, 0.65, 2.2, 2.0);
      clLight.position.set(0, cH - 0.12, 0.15);
      closetGroup.add(clLight);
    }

    // Closet Doors (4 Hinged Doors OR 2 Sliding + Mirror Doors)
    const mirrorSurfaceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6ecee,
      metalness: 0.96,
      roughness: 0.04,
      clearcoat: 1.0,
    });

    if (state.closetDoorType === 'sliding_mirror') {
      const leafW = W * 0.5 + 0.01;
      const slideOffset = state.closetOpen ? leafW * 0.78 : 0;
      const doorH = cH - 0.075;
      const leftCenterY = 0.07 + doorH * 0.5;
      const leftX = -W * 0.25 + slideOffset;
      const leftDoor = rBox(leafW, doorH, 0.022, cMat, 0.002);
      leftDoor.position.set(leftX, leftCenterY, D * 0.5 - 0.012);
      closetGroup.add(leftDoor);

      const rightDoor = rBox(leafW, doorH, 0.022, mirrorSurfaceMat, 0.002);
      rightDoor.position.set(W * 0.25, leftCenterY, D * 0.5 + 0.012);
      closetGroup.add(rightDoor);

      if (isCraft) {
        // B Bright Schuifdeurkast Craft matte-black vertical edge profiles
        for (const sx of [-1, 1]) {
          closetGroup.add(sBox(leftX + sx * (leafW * 0.5 - 0.008), leftX + sx * leafW * 0.5, 0.07, cH - 0.005, D * 0.5 - 0.024, D * 0.5 + 0.002, mats.matteBlackMetal));
          closetGroup.add(sBox(W * 0.25 + sx * (leafW * 0.5 - 0.008), W * 0.25 + sx * leafW * 0.5, 0.07, cH - 0.005, D * 0.5, D * 0.5 + 0.025, mats.matteBlackMetal));
        }
      }
    } else {
      // 4 Hinged Doors (47 cm each) with long sleek vertical matte-black pulls (+ black edge trim for Kast Craft)
      const doorW = W / 4;
      const leafH = cH - 0.074;
      for (let i = 0; i < 4; i++) {
        const hingeLeft = i % 2 === 0;
        const hx = -W * 0.5 + i * doorW + (hingeLeft ? 0.002 : doorW - 0.002);
        const piv = new THREE.Group();
        piv.position.set(hx, 0.07, D * 0.5 - 0.01);
        if (state.closetOpen) {
          piv.rotation.y = hingeLeft ? -Math.PI * 0.52 : Math.PI * 0.52;
        }
        const leaf = rBox(doorW - 0.004, leafH, 0.020, cMat, 0.002);
        const cx = hingeLeft ? doorW * 0.5 : -doorW * 0.5;
        leaf.position.set(cx, leafH * 0.5, 0);
        piv.add(leaf);

        if (isCraft) {
          const edgeX = hingeLeft ? doorW - 0.008 : -doorW + 0.008;
          piv.add(sBox(edgeX - 0.006, edgeX + 0.006, 0, leafH, -0.011, 0.012, mats.matteBlackMetal));
        }

        const pull = sBox(-0.006, 0.006, 0.72, 1.32, 0.012, 0.028, mats.matteBlackMetal);
        pull.position.x = hingeLeft ? doorW - 0.038 : -doorW + 0.038;
        piv.add(pull);
        closetGroup.add(piv);
      }
    }

    closetGroup.traverse((c) => {
      if (c.isMesh) {
        c.userData = {
          interactiveType: 'closet',
          label: `Kledingkast 188×60×${state.closetHeightCm} cm — Klik of [E] om deuren te openen/sluiten`,
        };
      }
    });
  }
  rebuildCloset();
  movableItems.set('bedroom_closet', {
    id: 'bedroom_closet',
    label: 'Kledingkast (188×60 cm)',
    group: closetGroup,
    halfW: 0.94,
    halfD: 0.30,
    maxY: 2.55,
    room: 'slaapkamer',
  });

  // =========================================================================
  // 5. BEDROOM: B BRIGHT "BED CRAFT" (140x200 SELECTED, 149x208x97 cm OUTER)
  //    + 2x "NACHTKAST CRAFT 2 LADEN" (40x48x43 cm) OVER 2200 mm EAST WCDs!
  // =========================================================================
  const bedGroup = new THREE.Group();
  // Headboard back (+1.040 m) flush against East party wall x = 7.580 -> center x = 6.540, z = 3.050
  bedGroup.position.set(6.540, 0, 3.050);
  root.add(bedGroup);

  const fittedSheetMat = mats.createUpholsteryMaterial('#49494C', 0.90);
  const duvetMat = mats.createUpholsteryMaterial(state.duvetHex, 0.90);
  const bedThrowMat = mats.createUpholsteryMaterial(state.bedThrowHex, 0.88);
  const bedThrowFringeMat = mats.createUpholsteryMaterial('#C7C0B3', 0.92);
  const bedAccentPillowMat = mats.createUpholsteryMaterial(state.bedAccentPillowHex, 0.86);
  const bedPatternPillowMat = mats.createUpholsteryMaterial('#2B2A2C', 0.85);

  movableItems.set('bedroom_bed', {
    id: 'bedroom_bed',
    label: 'B Bright Bed Craft + Nachtkastjes',
    group: bedGroup,
    halfW: BED_CRAFT_SPEC.outerLengthM * 0.5, // 1.040 m
    halfD: BED_CRAFT_SPEC.outerWidthM * 0.5,  // 0.745 m at 140 cm
    maxY: BED_CRAFT_SPEC.headboardHeightM,    // 0.970 m
    room: 'slaapkamer',
  });

  function buildCraftNightstand(nsCenterX, nsCenterZ) {
    const ns = BED_CRAFT_SPEC.nightstand;
    const g = new THREE.Group();
    g.position.set(nsCenterX, 0, nsCenterZ);

    const D = ns.depthM;      // 0.430 m along X
    const H = ns.heightM;     // 0.480 m along Y (exact match to 48 cm Bed Craft rail top!)
    const W = ns.widthM;      // 0.400 m along Z
    const sledH = ns.sledHeightM; // 0.215 m steel U-sled leg height
    const barW = 0.036;       // 36 mm wide flat steel bar
    const barT = 0.011;       // 11 mm steel thickness
    const pT = 0.016;         // 16 mm wild-oak melamine carcass panels

    // 1. Two Side-Oriented Matte-Black Flat-Steel U-Sleds (left & right sides running front-to-back along X!)
    for (const sz of [-1, 1]) {
      const zOut = sz * (W * 0.5 - 0.004);
      const zIn = zOut - sz * barW;
      const zMin = Math.min(zOut, zIn);
      const zMax = Math.max(zOut, zIn);
      const xFront = -D * 0.5 + 0.010;
      const xBack = D * 0.5 - 0.010;
      // Bottom floor runner bar along X
      g.add(sBox(xFront, xBack, 0.000, barT, zMin, zMax, mats.matteBlackMetal));
      // Front vertical flat bar
      g.add(sBox(xFront, xFront + barT, barT, sledH + 0.004, zMin, zMax, mats.matteBlackMetal));
      // Rear vertical flat bar
      g.add(sBox(xBack - barT, xBack, barT, sledH + 0.004, zMin, zMax, mats.matteBlackMetal));
    }

    // 2. Rustic Wild-Oak Carcass (y = 0.215 .. 0.480 m, top flush with Bed Craft rail!)
    // Bottom plate, top plate, left/right side cheeks, and dark inner drawer shadow cavity
    g.add(sBox(-D * 0.5, D * 0.5, sledH, sledH + pT, -W * 0.5, W * 0.5, mats.craftWildOak));
    g.add(sBox(-D * 0.5, D * 0.5, H - pT, H, -W * 0.5, W * 0.5, mats.craftWildOak));
    g.add(sBox(-D * 0.5 + 0.002, D * 0.5, sledH + pT, H - pT, -W * 0.5, -W * 0.5 + pT, mats.craftWildOak));
    g.add(sBox(-D * 0.5 + 0.002, D * 0.5, sledH + pT, H - pT, W * 0.5 - pT, W * 0.5, mats.craftWildOak));
    g.add(sBox(-D * 0.5 + 0.018, D * 0.5 - 0.004, sledH + pT, H - pT, -W * 0.5 + pT, W * 0.5 - pT, mats.cabinetShadowGap));

    // 3. Two Equal Wild-Oak Drawer Fronts + Matte-Black Horizontal Bar Pulls (facing -X into bedroom!)
    const cavY0 = sledH + pT + 0.003;
    const cavY1 = H - pT - 0.003;
    const cavMid = (cavY0 + cavY1) * 0.5;
    const drwW = W - pT * 2 - 0.005;
    const drwRanges = [
      [cavY0, cavMid - 0.002],
      [cavMid + 0.002, cavY1],
    ];
    for (const [dy0, dy1] of drwRanges) {
      const dh = dy1 - dy0;
      const front = rBox(0.018, dh, drwW, mats.craftWildOak, 0.002);
      front.position.set(-D * 0.5 + 0.011, (dy0 + dy1) * 0.5, 0);
      g.add(front);

      // Sleek 155 mm matte-black flat horizontal drawer handle
      const pullY = (dy0 + dy1) * 0.5 + 0.006;
      g.add(sBox(-D * 0.5 - 0.014, -D * 0.5 - 0.005, pullY - 0.0045, pullY + 0.0045, -0.078, 0.078, mats.matteBlackMetal));
      for (const pz of [-0.062, 0.062]) {
        g.add(sBox(-D * 0.5 - 0.005, -D * 0.5 + 0.003, pullY - 0.004, pullY + 0.004, pz - 0.005, pz + 0.005, mats.matteBlackMetal));
      }
    }

    // 4. Warm Industrial Bedside Lamp resting on the 48 cm Craft Nightstand top
    const lampX = 0.03;
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.018, 20), mats.matteBlackMetal);
    lampBase.position.set(lampX, H + 0.009, 0);
    g.add(lampBase);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 12), mats.matteBlackMetal);
    lampStem.position.set(lampX, H + 0.095, 0);
    g.add(lampStem);
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xf7f0e4,
      emissive: 0xffca80,
      emissiveIntensity: 0.42,
      roughness: 0.82,
    });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.112, 0.145, 22), shadeMat);
    shade.position.set(lampX, H + 0.21, 0);
    shade.castShadow = true;
    g.add(shade);

    return g;
  }

  function rebuildBed() {
    while (bedGroup.children.length) bedGroup.remove(bedGroup.children[0]);
    const bW = (state.bedWidthCm || 140) / 100;           // 1.40 m selected (or 1.60 / 1.80 comparison)
    const outerW = bW + BED_CRAFT_SPEC.frameWidthAddM;    // 1.490 m outer width at 140x200!
    const outerL = BED_CRAFT_SPEC.outerLengthM;           // 2.080 m outer length (-1.040 .. +1.040)
    const railBotY = BED_CRAFT_SPEC.sledHeightM;          // 0.200 m
    const railTopY = BED_CRAFT_SPEC.railTopHeightM;       // 0.480 m (Instaphoogte: 48 cm)
    const headTopY = BED_CRAFT_SPEC.headboardHeightM;     // 0.970 m (Hoogte hoofdbord: 97 cm)
    const headT = BED_CRAFT_SPEC.headboardThicknessM;     // 0.040 m
    const footT = BED_CRAFT_SPEC.footboardThicknessM;     // 0.040 m
    const sideT = BED_CRAFT_SPEC.sideRailThicknessM;      // 0.045 m

    duvetMat.color.set(state.duvetHex || '#BDB6AA');
    bedThrowMat.color.set(state.bedThrowHex || '#474543');
    bedAccentPillowMat.color.set(state.bedAccentPillowHex || '#8C9385');

    // 1. FRONT MATTE-BLACK FLAT-STEEL U-SLED LEG (Sledepoot: 58x14 mm flat bar, 20 cm high)
    const sledBarW = BED_CRAFT_SPEC.sledBarWidthM;        // 0.058 m along X
    const sledBarT = BED_CRAFT_SPEC.sledBarThicknessM;    // 0.014 m steel thickness
    const sledX0 = -outerL * 0.5 + 0.032;                 // Inset 32 mm behind oak footboard face
    const sledX1 = sledX0 + sledBarW;
    const sledHalfZ = outerW * 0.5 - 0.068;               // Inset 68 mm from outer side edges

    // Continuous bottom floor runner across width + left & right vertical uprights
    bedGroup.add(sBox(sledX0, sledX1, 0.000, sledBarT, -sledHalfZ, sledHalfZ, mats.matteBlackMetal));
    bedGroup.add(sBox(sledX0, sledX1, sledBarT, railBotY + 0.008, -sledHalfZ, -sledHalfZ + sledBarT, mats.matteBlackMetal));
    bedGroup.add(sBox(sledX0, sledX1, sledBarT, railBotY + 0.008, sledHalfZ - sledBarT, sledHalfZ, mats.matteBlackMetal));

    // Rear wall support legs under headboard junction + recessed longitudinal center support beam (middenbalk)
    const rearX1 = outerL * 0.5 - 0.025;
    const rearX0 = rearX1 - sledBarW;
    bedGroup.add(sBox(rearX0, rearX1, 0.000, railBotY + 0.008, -sledHalfZ, -sledHalfZ + 0.028, mats.matteBlackMetal));
    bedGroup.add(sBox(rearX0, rearX1, 0.000, railBotY + 0.008, sledHalfZ - 0.028, sledHalfZ, mats.matteBlackMetal));
    bedGroup.add(sBox(sledX1, rearX0, 0.182, 0.212, -0.020, 0.020, mats.matteBlackMetal));
    bedGroup.add(sBox(-0.020, 0.020, 0.000, 0.185, -0.020, 0.020, mats.matteBlackMetal));

    // 2. RUSTIC WILD-OAK FRAME: HIGH SOLID FOOTBOARD, SIDE RAILS (y = 20..48 cm) & 97 cm HEADBOARD
    // High solid footboard ("mooie hoge voorkant")
    const footboard = rBox(footT, railTopY - railBotY, outerW, mats.craftWildOak, 0.0025);
    footboard.position.set(-outerL * 0.5 + footT * 0.5, (railBotY + railTopY) * 0.5, 0);
    bedGroup.add(footboard);

    // Left & Right 200 cm oak side rails (y = 0.200 .. 0.480 m)
    const sideLen = outerL - footT - headT + 0.004;
    const sideCenterX = (-outerL * 0.5 + footT + outerL * 0.5 - headT) * 0.5;
    for (const sz of [-1, 1]) {
      const rail = rBox(sideLen, railTopY - railBotY, sideT, mats.craftWildOak, 0.0025);
      rail.position.set(sideCenterX, (railBotY + railTopY) * 0.5, sz * (outerW * 0.5 - sideT * 0.5));
      bedGroup.add(rail);
    }

    // Flat-top rustic wild-oak headboard slab (y = 0.200 .. 0.970 m, flush against East wall at +outerL*0.5)
    const headboard = rBox(headT, headTopY - railBotY, outerW, mats.craftWildOak, 0.0025);
    headboard.position.set(outerL * 0.5 - headT * 0.5, (railBotY + headTopY) * 0.5, 0);
    bedGroup.add(headboard);

    // Recessed dark slatted base liner inside frame
    bedGroup.add(sBox(-outerL * 0.5 + footT, outerL * 0.5 - headT, 0.290, 0.312, -bW * 0.5, bW * 0.5, mats.cabinetShadowGap, false));

    // 3. RECESSED CHARCOAL MATTRESS + WASHED LINEN DUVET + LAYERED PILLOWS + FRINGED THROW BLANKET
    // Charcoal fitted-sheet mattress sitting inside oak rails (protrudes ~7.4 cm above 48 cm rail to y = 55.4 cm)
    const mattress = rBox(1.992, 0.234, bW - 0.006, fittedSheetMat, 0.032);
    mattress.position.set(sideCenterX, 0.437, 0);
    bedGroup.add(mattress);

    // Washed linen duvet draping down to 48 cm oak rail (exposing charcoal fitted sheet at head end under pillows!)
    const duvetW = bW + 0.052;
    const duvet = rBox(1.48, 0.132, duvetW, duvetMat, 0.044);
    duvet.position.set(-0.265, 0.541, 0); // spans x = -1.005 .. +0.475, y = 0.475 .. 0.607
    bedGroup.add(duvet);

    const duvetFold = rBox(0.24, 0.036, duvetW + 0.010, duvetMat, 0.018);
    duvetFold.position.set(0.38, 0.612, 0);
    bedGroup.add(duvetFold);

    // Two main sleeping pillows against wild-oak headboard
    const mainPilW = bW <= 1.45 ? 0.58 : 0.65;
    for (const pz of [-bW * 0.24, bW * 0.24]) {
      const pil = rBox(0.35, 0.135, mainPilW, duvetMat, 0.048);
      pil.position.set(0.77, 0.625, pz);
      pil.rotation.z = -0.24;
      bedGroup.add(pil);
    }

    // Layered accent cushions (matches Bed Craft styling photo & responds to Interior Architect 10% accent!)
    const accentPil = rBox(0.22, 0.125, 0.52, bedAccentPillowMat, 0.042);
    accentPil.position.set(0.58, 0.622, -0.10);
    accentPil.rotation.z = -0.18;
    accentPil.rotation.y = 0.06;
    bedGroup.add(accentPil);

    const patternPil = rBox(0.20, 0.135, 0.42, bedPatternPillowMat, 0.038);
    patternPil.position.set(0.66, 0.638, bW * 0.21);
    patternPil.rotation.z = -0.22;
    patternPil.rotation.y = -0.10;
    bedGroup.add(patternPil);

    // Continuous L-draped knit throw blanket wrapping smoothly over the South-West foot corner + fringe hem
    const throwW = Math.min(bW * 0.44, 0.62);
    const throwCenterZ = bW * 0.22;
    const throwFootX = -outerL * 0.5 - 0.012; // -1.052 (just outside -1.040 oak footboard face)
    const throwStartX = -0.56;
    const throwSpanX = throwStartX - throwFootX; // ~0.492 m continuous top Runner

    const throwTop = rBox(throwSpanX, 0.026, throwW, bedThrowMat, 0.012);
    throwTop.position.set((throwStartX + throwFootX) * 0.5, 0.610, throwCenterZ);
    bedGroup.add(throwTop);

    // Rounded corner bend where throw folds over the footboard edge
    const throwCorner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.020, throwW - 0.008, 14),
      bedThrowMat
    );
    throwCorner.rotation.x = Math.PI / 2;
    throwCorner.position.set(throwFootX + 0.008, 0.602, throwCenterZ);
    throwCorner.castShadow = true;
    bedGroup.add(throwCorner);

    // Continuous vertical waterfall drape down front of 48 cm oak footboard (stops at y = 0.255 so 20 cm black U-sled is clear!)
    const throwDropTopY = 0.604;
    const throwDropBotY = 0.255;
    const throwFront = rBox(0.024, throwDropTopY - throwDropBotY, throwW, bedThrowMat, 0.011);
    throwFront.position.set(throwFootX, (throwDropTopY + throwDropBotY) * 0.5, throwCenterZ);
    bedGroup.add(throwFront);

    const fringeCount = 11;
    const fringeSpan = throwW * 0.88;
    for (let fi = 0; fi < fringeCount; fi++) {
      const fz = throwCenterZ - fringeSpan * 0.5 + (fi / (fringeCount - 1)) * fringeSpan;
      const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0028, 0.068, 6), bedThrowFringeMat);
      tassel.position.set(throwFootX - 0.003, throwDropBotY - 0.030, fz);
      tassel.rotation.x = fi % 2 === 0 ? 0.05 : -0.04;
      bedGroup.add(tassel);
    }

    // 4. MATCHING NIGHTSTANDS OVER EAST-WALL 2200 mm BEDSIDE OUTLETS (z = 1.950 & z = 4.150)
    if (state.nightstandStyle === 'craft_2laden') {
      const ns = BED_CRAFT_SPEC.nightstand;
      const nsCenterX = outerL * 0.5 - 0.012 - ns.depthM * 0.5; // +0.813 m
      const nsOffsetZ = outerW * 0.5 + 0.030 + ns.widthM * 0.5; // 0.975 m at 140 cm -> z = 2.075 & 4.025!
      for (const side of [-1, 1]) {
        bedGroup.add(buildCraftNightstand(nsCenterX, side * nsOffsetZ));
      }
    } else if (state.nightstandStyle === 'floating_oak') {
      const nsCenterX = outerL * 0.5 - 0.21;
      const nsOffsetZ = outerW * 0.5 + 0.25;
      for (const side of [-1, 1]) {
        const nz = side * nsOffsetZ;
        const nsBox = rBox(0.38, 0.18, 0.42, mats.naturalOak, 0.01);
        nsBox.position.set(nsCenterX, 0.39, nz);
        bedGroup.add(nsBox);

        const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 16), mats.brushedBrass);
        lampBase.position.set(nsCenterX, 0.55, nz);
        bedGroup.add(lampBase);
        const shadeMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e6, emissive: 0xffcf88, emissiveIntensity: 0.45, roughness: 0.8 });
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 20), shadeMat);
        shade.position.set(nsCenterX, 0.69, nz);
        bedGroup.add(shade);
      }
    }

    // Update dynamic collider dimensions whenever bed width changes
    const bedItem = movableItems.get('bedroom_bed');
    if (bedItem) {
      bedItem.halfW = outerL * 0.5;
      bedItem.halfD = outerW * 0.5;
      bedItem.maxY = headTopY;
    }

    const nsLabel = state.nightstandStyle === 'craft_2laden'
      ? ' + 2× Nachtkast Craft 2 laden (40×48×43 cm)'
      : state.nightstandStyle === 'floating_oak'
        ? ' + 2× Zwevend nachtkastje'
        : '';

    bedGroup.traverse((c) => {
      if (c.isMesh) {
        c.userData = {
          interactiveType: 'furniture',
          itemId: 'bedroom_bed',
          label: `B Bright Bed Craft ${state.bedWidthCm}×200 cm (buitenmaat ${Math.round(outerW * 100)}×208×97 cm, wild eiken & zwart staal)${nsLabel}`,
        };
      }
    });
  }
  rebuildBed();

  // Optional West-Wall Compact Desk / Dresser at the 2x Cat-6 Media Hub (x = 4.98, z = 3.35)
  const deskGroup = new THREE.Group();
  deskGroup.position.set(4.96, 0, 3.35);
  const deskTop = rBox(0.46, 0.03, 1.15, mats.naturalOak, 0.006);
  deskTop.position.y = 0.75;
  deskGroup.add(deskTop);
  for (const dz of [-0.52, 0.52]) {
    deskGroup.add(sBox(-0.21, 0.21, 0, 0.74, dz - 0.015, dz + 0.015, mats.matteBlackMetal));
  }
  deskGroup.traverse((c) => {
    if (c.isMesh) c.userData = { interactiveType: 'furniture', itemId: 'bedroom_desk', label: 'Slaapkamer bureau / kaptafel bij 2x Cat-6 aansluiting' };
  });
  root.add(deskGroup);
  movableItems.set('bedroom_desk', {
    id: 'bedroom_desk',
    label: 'Slaapkamer Bureau/Dressoir',
    group: deskGroup,
    halfW: 0.24,
    halfD: 0.58,
    maxY: 0.76,
    room: 'slaapkamer',
  });

  // =========================================================================
  // 6. WINDOW DRESSING: PLISSÉGORDIJNEN (TDBU) & WAVE INBETWEEN CURTAINS
  // =========================================================================
  const curtainGroup = new THREE.Group();
  curtainGroup.name = 'B72_Window_Dressing';
  root.add(curtainGroup);

  const balconyDoorPlisseGroup = new THREE.Group();
  balconyDoorPlisseGroup.name = 'Balcony_Door_Plisse';
  if (shell?.balconyDoorLeafGroup) {
    shell.balconyDoorLeafGroup.add(balconyDoorPlisseGroup);
  }

  function hexLuminance(hex) {
    const clean = (hex || '#F3EFE6').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function clearGroup(grp) {
    while (grp.children.length) grp.remove(grp.children[0]);
  }

  function buildPlissePanel({ width, fullTopY, fullBotY, mode, railMat, plisseMat, cordMat, label = 'Plisségordijn Top-Down / Bottom-Up' }) {
    const grp = new THREE.Group();
    const spanH = fullTopY - fullBotY;
    let bandBotY = fullBotY + 0.01;
    let bandTopY = fullTopY - 0.01;
    if (mode === 'privacy_tdbu') {
      bandBotY = fullBotY + 0.04;
      bandTopY = fullBotY + spanH * 0.68; // Bottom 68% covered, top 32% open to Zaandam sky
    } else if (mode === 'half') {
      bandBotY = fullBotY + spanH * 0.50;
      bandTopY = fullTopY - 0.01;
    }

    const activeH = Math.max(0.06, bandTopY - bandBotY);
    // Two vertical tension cords spanning full frame height
    const cordX = width * 0.5 - Math.min(0.08, width * 0.14);
    for (const cx of [-cordX, cordX]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, spanH, 6), cordMat);
      cord.position.set(cx, (fullBotY + fullTopY) * 0.5, 0);
      grp.add(cord);
    }

    // 3D accordion zig-zag pleated fabric mesh (non-indexed so every 26 mm fold catches crisp directional shading!)
    const pitch = 0.026;
    const folds = Math.max(4, Math.round(activeH / pitch));
    const depth = 0.008; // +/- 8 mm -> 16 mm total pleat depth
    const baseGeom = new THREE.PlaneGeometry(width, activeH, 1, folds);
    const geom = baseGeom.toNonIndexed();
    baseGeom.dispose();
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const yLocal = pos.getY(i);
      const rowIdx = Math.round(((yLocal + activeH * 0.5) / activeH) * folds);
      pos.setZ(i, rowIdx % 2 === 0 ? depth : -depth);
    }
    geom.computeVertexNormals();
    const fabricMesh = new THREE.Mesh(geom, plisseMat);
    fabricMesh.position.set(0, (bandBotY + bandTopY) * 0.5, 0);
    fabricMesh.castShadow = true;
    fabricMesh.receiveShadow = true;
    fabricMesh.userData = { interactiveType: 'info', label };
    grp.add(fabricMesh);

    // Slim 18 mm aluminum top & bottom clamping rails
    const railH = 0.018;
    const railD = 0.020;
    for (const ry of [bandTopY, bandBotY]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.004, railH, railD), railMat);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      rail.userData = { interactiveType: 'info', label };
      grp.add(rail);
    }

    return grp;
  }

  function rebuildWindowDressing() {
    clearGroup(curtainGroup);
    clearGroup(balconyDoorPlisseGroup);

    const type = state.showCurtains === false ? 'none' : (state.windowDressingType || 'plisse');
    if (type === 'none') return;

    const hex = state.windowDressingHex || '#F3EFE6';
    const lum = hexLuminance(hex);
    const isDark = lum < 0.35;

    const plisseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      emissive: new THREE.Color(hex),
      emissiveIntensity: isDark ? 0.0 : 0.04,
      roughness: 0.80,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const sheerMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      transparent: true,
      opacity: isDark ? 0.78 : 0.60,
      roughness: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const railMat = isDark ? mats.matteBlackMetal : mats.plinthRal9010;
    const cordMat = new THREE.MeshBasicMaterial({ color: isDark ? 0x2c2e30 : 0xd6d2c8 });

    // A. PLISSÉGORDIJNEN (Pleated Blinds) inside window frames & balcony door!
    if (type === 'plisse' || type === 'combi') {
      const posMode = state.plissePosition || 'privacy_tdbu';

      // 1. Living Room Balcony Door (attached to leafGroup so it swings open WITH door_balkon!)
      if (shell?.balconyDoorLeafGroup) {
        const doorBlind = buildPlissePanel({
          width: 0.780,
          fullBotY: 0.11,
          fullTopY: 2.29,
          mode: posMode,
          railMat,
          plisseMat,
          cordMat,
          label: 'Plisségordijn Balkondeur (Top-Down / Bottom-Up)',
        });
        doorBlind.position.set(0.475, 0, -0.029); // Interior (-Z) face of door glass
        balconyDoorPlisseGroup.add(doorBlind);
      } else {
        const fallbackBlind = buildPlissePanel({
          width: 0.780,
          fullBotY: 0.11,
          fullTopY: 2.29,
          mode: posMode,
          railMat,
          plisseMat,
          cordMat,
          label: 'Plisségordijn Balkondeur (Top-Down / Bottom-Up)',
        });
        fallbackBlind.position.set(1.625, 0, 4.745);
        curtainGroup.add(fallbackBlind);
      }

      // 2. Living Room Fixed South Pane (x = 2.132 .. 3.362, z = 4.745)
      const livingFixedBlind = buildPlissePanel({
        width: 1.230,
        fullBotY: 0.06,
        fullTopY: 2.275,
        mode: posMode,
        railMat,
        plisseMat,
        cordMat,
        label: 'Plisségordijn Woonkamer Zuid (Top-Down / Bottom-Up)',
      });
      livingFixedBlind.position.set((2.132 + 3.362) * 0.5, 0, 4.745);
      curtainGroup.add(livingFixedBlind);

      // 3. Bedroom South Window (Left tilt-turn sash + Right panorama pane)
      const bedLeftBlind = buildPlissePanel({
        width: 0.656,
        fullBotY: 0.21,
        fullTopY: 2.33,
        mode: posMode,
        railMat,
        plisseMat,
        cordMat,
        label: 'Plisségordijn Slaapkamer draai-kiep',
      });
      bedLeftBlind.position.set((5.120 + 5.776) * 0.5, 0, 4.736);
      curtainGroup.add(bedLeftBlind);

      const bedRightBlind = buildPlissePanel({
        width: 1.305,
        fullBotY: 0.21,
        fullTopY: 2.275,
        mode: posMode,
        railMat,
        plisseMat,
        cordMat,
        label: 'Plisségordijn Slaapkamer panoramaraam',
      });
      bedRightBlind.position.set((5.845 + 7.150) * 0.5, 0, 4.745);
      curtainGroup.add(bedRightBlind);

      // 4. Kitchen West Square Window (when toggled on)
      if (state.plisseOnKitchenWindow) {
        const kitBlind = buildPlissePanel({
          width: 0.736,
          fullBotY: 1.205,
          fullTopY: 1.992,
          mode: posMode,
          railMat,
          plisseMat,
          cordMat,
          label: 'Plisségordijn Keukenraam West (1147+vl.)',
        });
        kitBlind.rotation.y = Math.PI / 2;
        kitBlind.position.set(-0.125, 0, (0.682 + 1.418) * 0.5);
        curtainGroup.add(kitBlind);
      }
    }

    // B. FLOOR-TO-CEILING WAVE INBETWEEN CURTAINS (South windows)
    if (type === 'wave_sheer' || type === 'combi') {
      const buildWavePanel = (xStart, xEnd, zPos) => {
        curtainGroup.add(sBox(xStart - 0.12, xEnd + 0.12, 2.585, 2.598, zPos - 0.02, zPos + 0.02, mats.plinthRal9010, false));
        const closed = type === 'combi' ? Boolean(state.curtainClosed) : Boolean(state.curtainClosed);
        const spans = closed
          ? [[xStart - 0.08, (xStart + xEnd) * 0.5], [(xStart + xEnd) * 0.5, xEnd + 0.08]]
          : [[xStart - 0.15, xStart + 0.26], [xEnd - 0.26, xEnd + 0.15]];

        for (const [xa, xb] of spans) {
          const w = xb - xa;
          const segs = 28;
          const geom = new THREE.PlaneGeometry(w, 2.57, segs, 1);
          const pos = geom.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const u = (pos.getX(i) + w * 0.5) / w;
            pos.setZ(i, Math.sin(u * Math.PI * 9.0) * 0.042);
          }
          geom.computeVertexNormals();
          const mesh = new THREE.Mesh(geom, sheerMat);
          mesh.position.set((xa + xb) * 0.5, 1.29, zPos);
          mesh.userData = { interactiveType: 'info', label: 'Wave inbetween gordijn (op maat plafondhoog)' };
          curtainGroup.add(mesh);
        }
      };
      buildWavePanel(1.15, 3.42, 4.56); // Living Room South
      buildWavePanel(5.06, 7.21, 4.56); // Bedroom South
    }
  }
  rebuildWindowDressing();

  // Refresh interactives array
  function collectInteractives() {
    interactives.length = 0;
    root.traverse((c) => {
      if (c.isMesh && c.visible && c.userData && c.userData.interactiveType) {
        interactives.push(c);
      }
    });
    return interactives;
  }
  collectInteractives();

  /**
   * Compute dynamic collision boxes + real-time architectural walkway clearances (< 700 mm warning check!)
   */
  function getFurnitureColliders() {
    const boxes = [];
    for (const item of movableItems.values()) {
      if (!item.group.visible) continue;
      const p = item.group.position;
      const rot = Math.abs(Math.sin(item.group.rotation.y)) > 0.7;
      const hw = rot ? item.halfD : item.halfW;
      const hd = rot ? item.halfW : item.halfD;
      boxes.push({
        id: `furn_${item.id}`,
        minX: p.x - hw,
        maxX: p.x + hw,
        minZ: p.z - hd,
        maxZ: p.z + hd,
        minY: 0,
        maxY: item.maxY,
      });
    }
    return boxes;
  }

  // Record default furniture transforms so nudged/rotated layouts can be delta-encoded & restored cleanly
  const defaultTransforms = new Map();
  for (const [id, item] of movableItems.entries()) {
    defaultTransforms.set(id, {
      x: Number(item.group.position.x.toFixed(3)),
      z: Number(item.group.position.z.toFixed(3)),
      rotDeg: Number(THREE.MathUtils.radToDeg(item.group.rotation.y).toFixed(1)),
    });
  }

  function evaluateClearances() {
    const reports = [];
    // 1. Bedroom walkway between North-wall Closet (z = 1.105) and North side of Bed Craft (outerW = bW + 9 cm)
    const bW = (state.bedWidthCm || 140) / 100;
    const outerW = bW + BED_CRAFT_SPEC.frameWidthAddM;
    const bedNorthEdge = bedGroup.position.z - outerW * 0.5;
    const closetSouthEdge = closetGroup.position.z + 0.30;
    const closetToBedMm = Math.round((bedNorthEdge - closetSouthEdge) * 1000);
    reports.push({
      label: 'Doorloop Kledingkast ↔ Bed Craft',
      mm: closetToBedMm,
      ok: closetToBedMm >= 700,
    });

    // 2. Bedroom foot-of-bed walkway to West wall / Desk (outerL = 2.080 m -> halfL = 1.040 m)
    const bedFootX = bedGroup.position.x - BED_CRAFT_SPEC.outerLengthM * 0.5;
    const westObstX = deskGroup.visible ? deskGroup.position.x + 0.23 : 4.700;
    const footClearMm = Math.round((bedFootX - westObstX) * 1000);
    reports.push({
      label: deskGroup.visible ? 'Voeteneind Bed Craft ↔ Bureau' : 'Voeteneind Bed Craft ↔ Westwand',
      mm: footClearMm,
      ok: footClearMm >= 650,
    });

    // 3. Living Room TV viewing distance (180 cm Sofa eye position <-> West OLED TV screen)
    const viewingMm = Math.round((sofaGroup.position.x + 0.15 - (tvHubGroup.position.x - 0.17)) * 1000);
    reports.push({
      label: `Kijkafstand Bank ↔ ${state.tvInches}" OLED TV`,
      mm: viewingMm,
      ok: viewingMm >= 2400,
    });

    // 4. Kitchen Peninsula <-> Dining Table / Sofa passage
    if (diningGroup.visible) {
      const islandToDiningMm = Math.round((diningGroup.position.x - 0.48 - 2.466) * 1000);
      reports.push({
        label: 'Doorloop Wijnkoeler-eiland ↔ Eettafel',
        mm: islandToDiningMm,
        ok: islandToDiningMm >= 650,
      });
    } else {
      reports.push({
        label: 'Vrije doorloop langs Wijnkoeler-eiland',
        mm: Math.round((4.600 - 2.466) * 1000),
        ok: true,
      });
    }

    return reports;
  }

  return {
    root,
    state,
    interactives,
    movableItems,
    getFurnitureColliders,
    evaluateClearances,
    getDefaultTransforms() {
      return Object.fromEntries(defaultTransforms.entries());
    },
    getTransforms() {
      const out = {};
      for (const [id, item] of movableItems.entries()) {
        out[id] = {
          x: Number(item.group.position.x.toFixed(3)),
          z: Number(item.group.position.z.toFixed(3)),
          rotDeg: Number(THREE.MathUtils.radToDeg(item.group.rotation.y).toFixed(1)),
        };
      }
      return out;
    },
    setTransforms(transformMap = {}) {
      for (const [id, item] of movableItems.entries()) {
        const def = defaultTransforms.get(id);
        const src = transformMap?.[id] || def;
        if (!src) continue;
        if (typeof src.x === 'number' && Number.isFinite(src.x)) item.group.position.x = src.x;
        if (typeof src.z === 'number' && Number.isFinite(src.z)) item.group.position.z = src.z;
        if (typeof src.rotDeg === 'number' && Number.isFinite(src.rotDeg)) {
          item.group.rotation.y = THREE.MathUtils.degToRad(src.rotDeg);
        }
      }
    },
    resetTransforms() {
      for (const [id, item] of movableItems.entries()) {
        const def = defaultTransforms.get(id);
        if (!def) continue;
        item.group.position.x = def.x;
        item.group.position.z = def.z;
        item.group.rotation.y = THREE.MathUtils.degToRad(def.rotDeg);
      }
    },
    toggleClosetOpen() {
      state.closetOpen = !state.closetOpen;
      rebuildCloset();
      collectInteractives();
      return state.closetOpen;
    },
    updateConfig(patch) {
      Object.assign(state, patch);
      if ('rugHex' in patch && state.rugHex) {
        rugMat.color.set(state.rugHex);
      }
      if ('sofaHex' in patch || 'sofaAccentHex' in patch || 'sofaStyle' in patch) rebuildSofa();
      if ('tvInches' in patch) rebuildTvAndConsole();
      if ('showSurroundSpeakers' in patch) surroundGroup.visible = Boolean(state.showSurroundSpeakers);
      if ('showDiningTable' in patch) diningGroup.visible = Boolean(state.showDiningTable);
      if ('showBedroomDesk' in patch) deskGroup.visible = Boolean(state.showBedroomDesk);
      if ('showBalconySet' in patch) balconySetGroup.visible = Boolean(state.showBalconySet);
      if (
        'showCurtains' in patch ||
        'curtainClosed' in patch ||
        'windowDressingType' in patch ||
        'windowDressingHex' in patch ||
        'plissePosition' in patch ||
        'plisseOnKitchenWindow' in patch
      ) {
        rebuildWindowDressing();
      }
      if ('closetHeightCm' in patch || 'closetFinish' in patch || 'closetDoorType' in patch || 'closetOpen' in patch) rebuildCloset();
      if (
        'bedWidthCm' in patch ||
        'nightstandStyle' in patch ||
        'duvetHex' in patch ||
        'bedThrowHex' in patch ||
        'bedAccentPillowHex' in patch
      ) {
        rebuildBed();
      }
      collectInteractives();
    },
    nudgeItem(itemId, dx, dz, dRotDeg = 0) {
      const item = movableItems.get(itemId);
      if (!item) return;
      item.group.position.x += dx;
      item.group.position.z += dz;
      if (dRotDeg) item.group.rotation.y += THREE.MathUtils.degToRad(dRotDeg);
    },
  };
}
