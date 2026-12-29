import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { B72_META, ROOMS } from '../bim/b72_asbuilt_schema.js';

function createBox(minX, maxX, minY, maxY, minZ, maxZ, mat, castShadow = true) {
  const geom = new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function createTiledPlane(x0, z0, x1, z1, y0, y1, mat, periodX, periodY, normalSign = 1) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const h = y1 - y0;
  const geom = new THREE.PlaneGeometry(len, h);
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (len / periodX), uv.getY(i) * (h / periodY));
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  const angle = Math.atan2(z1 - z0, x1 - x0);
  mesh.rotation.y = -angle + (normalSign < 0 ? Math.PI : 0);
  mesh.receiveShadow = true;
  return mesh;
}

function createTiledFloor(xMin, xMax, zMin, zMax, y, mat, tileRepeatPeriodM) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const geom = new THREE.PlaneGeometry(w, d);
  geom.rotateX(-Math.PI / 2);
  geom.translate((xMin + xMax) * 0.5, y, (zMin + zMax) * 0.5);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - xMin) / tileRepeatPeriodM, (pos.getZ(i) - zMin) / tileRepeatPeriodM);
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Build As-Built Bathroom (1.29 x 2.65 m), Toilet (0.92 x 1.20 m), and Techniekruimte (1.63 x 2.48 m)
 * - Signed Design Heldergrijs 45x45 floor tiles (20x20 shower) & 30x60 horizontal wall tiles to full 2.60 m ceiling in BOTH rooms
 * - Badkamermeubel Square 120cm (2 kranen) in Nebraska Eiken + 2x Grohe Cosmopolitan high-arc chrome taps
 * - Spiegelkast Square 120cm with real Three.js planar Reflector + top LED bar
 * - Hansgrohe Rainshower Crometta 240 + configurable Post-Handover Fixed Walk-In Glass Shower Screen
 * - Villeroy & Boch Architectura Design rimless WC + Architectura fontein + Grohe Universal tap
 * - Techniekruimte: Eteck Afleverset, red expansion vessel, 7-loop manifold, MV unit, WM & WD laundry setup
 */
export function buildAsBuiltWetRooms(mats) {
  const root = new THREE.Group();
  root.name = 'B72_AsBuilt_WetRooms';
  const interactives = [];

  const H = B72_META.ceilingHeight;
  const doorH = B72_META.interiorDoorHeight;

  // =========================================================================
  // 1. BADKAMER (x: 2.160 .. 3.450 [1.290 m], z: -2.750 .. -0.100 [2.650 m])
  // =========================================================================
  const B = ROOMS.badkamer.bounds;
  const S = ROOMS.badkamer.showerZone; // z: -2.750 .. -1.800 (0.950 m deep)

  // Floor: 45x45 cm Heldergrijs main floor (4x4 texture = 1.80 m period) + recessed (-10 mm) 20x20 cm shower floor (6x6 = 1.20 m period)
  root.add(createTiledFloor(B.xMin, B.xMax, S.zMax, B.zMax, 0.001, mats.wetFloorTileMat, 1.80));
  root.add(createTiledFloor(S.xMin, S.xMax, S.zMin, S.zMax, -0.008, mats.wetShowerTileMat, 1.20));
  // Hardsteen shower threshold strip at z = -1.800 + brushed RVS square floor drain
  root.add(createBox(B.xMin, B.xMax, -0.010, 0.008, S.zMax - 0.025, S.zMax + 0.025, mats.hardsteenThreshold, false));
  root.add(createBox(2.38, 2.53, -0.007, -0.005, -2.52, -2.37, mats.rvsBrushed, false));

  // Full-height 2.60 m 30x60 cm horizontal (liggend) Heldergrijs tiled walls (3x6 texture = 1.80 x 1.80 m period)
  root.add(createTiledPlane(B.xMin, B.zMin + 0.003, B.xMax, B.zMin + 0.003, -0.01, H, mats.wetWallTileMat, 1.80, 1.80, 1));  // North shower wall
  root.add(createTiledPlane(B.xMin, B.zMax - 0.003, B.xMax, B.zMax - 0.003, 0, H, mats.wetWallTileMat, 1.80, 1.80, -1));     // South vanity wall
  root.add(createTiledPlane(B.xMin + 0.003, B.zMin, B.xMin + 0.003, B.zMax, -0.01, H, mats.wetWallTileMat, 1.80, 1.80, 1));  // West radiator wall
  // East wall split around door_badkamer (z: -1.760 .. -0.880) + brushed RVS corner trims
  root.add(createTiledPlane(B.xMax - 0.003, B.zMin, B.xMax - 0.003, -1.760, -0.01, H, mats.wetWallTileMat, 1.80, 1.80, -1));
  root.add(createTiledPlane(B.xMax - 0.003, -1.760, B.xMax - 0.003, -0.880, doorH, H, mats.wetWallTileMat, 1.80, 1.80, -1));
  root.add(createTiledPlane(B.xMax - 0.003, -0.880, B.xMax - 0.003, B.zMax, 0, H, mats.wetWallTileMat, 1.80, 1.80, -1));

  // Signed Badkamermeubel Square 120 cm (2 kranen) in Nebraska Eiken on South wall (centered at x = 2.805, z = -0.100 .. -0.560)
  const vCX = (B.xMin + B.xMax) * 0.5; // 2.805 (1.200 m vanity spans 2.205 .. 3.405 across the 1.290 m wall!)
  const vanityGroup = new THREE.Group();
  let currentVanityMat = mats.nebraskaEiken;
  let currentTapMat = mats.chromePolished;
  const tapMeshes = [];
  const vanityWoodMeshes = [];

  // Carcass & 2 handleless Nebraska Eiken drawers (y = 0.34 .. 0.85, top ceramic slab y = 0.85 .. 0.885)
  const vCarcass = createBox(vCX - 0.600, vCX + 0.600, 0.350, 0.850, B.zMax - 0.450, B.zMax - 0.004, mats.cabinetShadowGap);
  vanityGroup.add(vCarcass);
  for (const [dy0, dy1, lbl] of [[0.354, 0.592, 'Onderlade'], [0.606, 0.846, 'Bovenlade']]) {
    const drw = new THREE.Mesh(new RoundedBoxGeometry(1.196, dy1 - dy0, 0.022, 2, 0.002), currentVanityMat);
    drw.position.set(vCX, (dy0 + dy1) * 0.5, B.zMax - 0.460);
    drw.castShadow = true;
    drw.receiveShadow = true;
    drw.userData = { interactiveType: 'info', label: `Badkamermeubel Square 120 cm — Nebraska Eiken (${lbl})` };
    vanityGroup.add(drw);
    vanityWoodMeshes.push(drw);
    interactives.push(drw);
  }
  const sideL = createBox(vCX - 0.600, vCX - 0.582, 0.350, 0.850, B.zMax - 0.455, B.zMax - 0.004, currentVanityMat);
  const sideR = createBox(vCX + 0.582, vCX + 0.600, 0.350, 0.850, B.zMax - 0.455, B.zMax - 0.004, currentVanityMat);
  vanityGroup.add(sideL, sideR);
  vanityWoodMeshes.push(sideL, sideR);

  // Double integrated white ceramic washbasin top (blad met twee wasbakken)
  vanityGroup.add(createBox(vCX - 0.604, vCX + 0.604, 0.850, 0.885, B.zMax - 0.472, B.zMax - 0.003, mats.sanitaryCeramic));
  // Recessed dual sink wells + 2x Grohe Cosmopolitan high-arc curved chrome taps!
  for (const offset of [-0.300, 0.300]) {
    const bx = vCX + offset;
    const drainPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 18), currentTapMat);
    drainPlug.position.set(bx, 0.885, B.zMax - 0.255);
    vanityGroup.add(drainPlug);
    tapMeshes.push(drainPlug);

    // Grohe Cosmopolitan high-arc curved gooseneck basin tap (facing -Z into bathroom)
    const tg = new THREE.Group();
    tg.position.set(bx, 0.885, B.zMax - 0.085);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.115, 18), currentTapMat);
    body.position.y = 0.057;
    tg.add(body);
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.068, 10), currentTapMat);
    lever.position.set(0.036, 0.055, 0);
    lever.rotation.z = -0.35;
    tg.add(lever);
    const spoutArch = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.0095, 12, 24, Math.PI), currentTapMat);
    spoutArch.rotation.y = -Math.PI / 2;
    spoutArch.position.set(0, 0.115, -0.065);
    tg.add(spoutArch);
    tg.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.userData = { interactiveType: 'info', label: 'Grohe Cosmopolitan Wastafelkraan (2 stuks op Square 120 meubel)' };
        tapMeshes.push(c);
        interactives.push(c);
      }
    });
    vanityGroup.add(tg);
  }
  root.add(vanityGroup);

  // Signed Spiegelkast Square 120 cm (1.200 x 0.720 x 0.140 m) with REAL planar Three.js Reflector + Top LED Bar!
  const mirrorBox = createBox(vCX - 0.600, vCX + 0.600, 1.220, 1.940, B.zMax - 0.135, B.zMax - 0.004, mats.steelFrameWhite);
  root.add(mirrorBox);
  const mirrorGeom = new THREE.PlaneGeometry(1.192, 0.712);
  const mirrorReflector = new Reflector(mirrorGeom, {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0xdce0e2,
  });
  mirrorReflector.position.set(vCX, 1.580, B.zMax - 0.137);
  mirrorReflector.rotation.y = Math.PI; // Faces -Z into Bathroom!
  root.add(mirrorReflector);

  // Integrated horizontal LED light bar at top of Spiegelkast Square 120 cm
  const mirrorLedMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, emissive: 0xffe8c2, emissiveIntensity: 2.0 });
  const mirrorLedBar = createBox(vCX - 0.520, vCX + 0.520, 1.940, 1.962, B.zMax - 0.185, B.zMax - 0.120, mirrorLedMat, false);
  root.add(mirrorLedBar);
  const mirrorLight = new THREE.PointLight(0xfff0d8, 0.85, 3.0, 2.0);
  mirrorLight.position.set(vCX, 1.92, B.zMax - 0.30);
  root.add(mirrorLight);

  // Signed Hansgrohe Rainshower Crometta 240 on North shower wall (x = 2.805, z = B.zMin = -2.750)
  const showerGroup = new THREE.Group();
  showerGroup.position.set(vCX, 0, B.zMin + 0.005);
  // Thermostatic mixer bar at y = 1.05 m
  const mixerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.275, 18), currentTapMat);
  mixerBar.rotation.z = Math.PI / 2;
  mixerBar.position.set(0, 1.05, 0.065);
  showerGroup.add(mixerBar);
  for (const sx of [-0.075, 0.075]) {
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 18), currentTapMat);
    esc.rotation.x = Math.PI / 2;
    esc.position.set(sx, 1.05, 0.008);
    showerGroup.add(esc);
  }
  // Vertical riser rail up to y = 2.18 m + horizontal projection arm
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.13, 14), currentTapMat);
  riser.position.set(0, 1.615, 0.055);
  showerGroup.add(riser);
  const topArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 14), currentTapMat);
  topArm.rotation.x = Math.PI / 2;
  topArm.position.set(0, 2.18, 0.235);
  showerGroup.add(topArm);
  // Crometta 240 overhead Ø240 mm rainshower disc
  const rainDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.120, 0.120, 0.012, 32), currentTapMat);
  rainDisc.position.set(0, 2.165, 0.405);
  showerGroup.add(rainDisc);
  // Handshower on slider bracket
  const handShower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.016, 0.16, 16), currentTapMat);
  handShower.position.set(0.065, 1.48, 0.085);
  handShower.rotation.x = 0.35;
  showerGroup.add(handShower);
  showerGroup.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.userData = { interactiveType: 'info', label: 'Hansgrohe Rainshower Crometta 240 incl. thermostaatkraan & handdouche' };
      tapMeshes.push(c);
      interactives.push(c);
    }
  });
  root.add(showerGroup);

  // Configurable Post-Handover Fixed Walk-In Glass Shower Screen (vast douchescherm at z = -1.800, anchored to West wall x = 2.160)
  const showerScreenGroup = new THREE.Group();
  root.add(showerScreenGroup);
  function rebuildShowerScreen(style = 'frameless_rvs', widthM = 0.85) {
    while (showerScreenGroup.children.length) showerScreenGroup.remove(showerScreenGroup.children[0]);
    if (style === 'none') return;

    const glassMat = style === 'fluted_rvs' ? mats.flutedShowerGlass : mats.clearArchitecturalGlass;
    const profileMat = style === 'black_loft' ? mats.matteBlackMetal : mats.rvsBrushed;
    const x0 = B.xMin + 0.005;
    const x1 = x0 + widthM;
    const scrH = 2.050;
    const zPos = S.zMax; // -1.800

    // Wall U-channel + top stabilizer bar
    showerScreenGroup.add(createBox(x0, x0 + 0.022, 0.008, scrH, zPos - 0.014, zPos + 0.014, profileMat));
    showerScreenGroup.add(createBox(x1 - 0.012, x1 + 0.012, scrH - 0.015, scrH + 0.005, B.zMin + 0.01, zPos, profileMat));

    if (style === 'black_loft') {
      // Industrial black Loft / Crittallperimeter & 3 horizontal mullions
      showerScreenGroup.add(createBox(x1 - 0.020, x1, 0.008, scrH, zPos - 0.012, zPos + 0.012, profileMat));
      for (const my of [0.015, 0.68, 1.36, scrH - 0.012]) {
        showerScreenGroup.add(createBox(x0, x1, my, my + 0.018, zPos - 0.011, zPos + 0.011, profileMat));
      }
    }

    const pane = createBox(x0 + 0.020, x1, 0.008, scrH, zPos - 0.005, zPos + 0.005, glassMat, false);
    pane.userData = { interactiveType: 'info', label: `Vast douchescherm (${Math.round(widthM * 100)}×205 cm — na oplevering)` };
    showerScreenGroup.add(pane);
  }
  rebuildShowerScreen('frameless_rvs', 0.85);

  // Electric Designer Towel Radiator (ER) on West wall (x = 2.165, z = -1.25)
  const radiatorGroup = new THREE.Group();
  let radiatorMat = mats.plinthRal9010;
  const radMeshes = [];
  for (const rz of [-1.52, -1.04]) {
    const col = createBox(B.xMin + 0.035, B.xMin + 0.068, 0.55, 1.82, rz - 0.018, rz + 0.018, radiatorMat);
    radiatorGroup.add(col);
    radMeshes.push(col);
  }
  for (let ry = 0.62; ry <= 1.78; ry += 0.095) {
    if (Math.abs(ry - 1.19) < 0.04 || Math.abs(ry - 1.57) < 0.04) continue; // towel gaps!
    const rung = createBox(B.xMin + 0.062, B.xMin + 0.082, ry, ry + 0.022, -1.55, -1.01, radiatorMat);
    radiatorGroup.add(rung);
    radMeshes.push(rung);
  }
  radiatorGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData = { interactiveType: 'info', label: 'Elektrische design handdoekradiator (ER, 22°C badkamer)' };
      interactives.push(c);
    }
  });
  root.add(radiatorGroup);

  // =========================================================================
  // 2. TOILET (x: 4.930 .. 5.850 [0.920 m], z: -2.780 .. -1.580 [1.200 m])
  //    Order 41.0003: Design 30x60 Heldergrijs tiled ALL THE WAY TO 2.60 m CEILING!
  // =========================================================================
  const T = ROOMS.toilet.bounds;
  root.add(createTiledFloor(T.xMin, T.xMax, T.zMin, T.zMax, 0.001, mats.wetFloorTileMat, 1.80));

  // Concealed cistern boxing (inbouwreservoir) on North wall (z: -2.780 .. -2.600, y: 0 .. 1.180)
  const cistZ = T.zMin + 0.180; // -2.600
  root.add(createBox(T.xMin, T.xMax, 0, 1.180, T.zMin, cistZ, mats.wetWallTileMat));
  // Brushed RVS corner profile trim along top shelf of concealed cistern!
  root.add(createBox(T.xMin, T.xMax, 1.176, 1.184, cistZ - 0.008, cistZ + 0.004, mats.rvsBrushed, false));
  // Full-height 2.60 m 30x60 Heldergrijs wall tiles on all 4 toilet walls
  root.add(createTiledPlane(T.xMin, cistZ + 0.002, T.xMax, cistZ + 0.002, 0, 1.180, mats.wetWallTileMat, 1.80, 1.80, 1));
  root.add(createTiledPlane(T.xMin, T.zMin + 0.003, T.xMax, T.zMin + 0.003, 1.180, H, mats.wetWallTileMat, 1.80, 1.80, 1));
  root.add(createTiledPlane(T.xMin, T.zMax - 0.003, T.xMax, T.zMax - 0.003, 0, H, mats.wetWallTileMat, 1.80, 1.80, -1));
  root.add(createTiledPlane(T.xMax - 0.003, T.zMin, T.xMax - 0.003, T.zMax, 0, H, mats.wetWallTileMat, 1.80, 1.80, -1));
  // West toilet wall split around door_toilet (-2.440 .. -1.600)
  root.add(createTiledPlane(T.xMin + 0.003, T.zMin, T.xMin + 0.003, -2.440, 0, H, mats.wetWallTileMat, 1.80, 1.80, 1));
  root.add(createTiledPlane(T.xMin + 0.003, -2.440, T.xMin + 0.003, -1.600, doorH, H, mats.wetWallTileMat, 1.80, 1.80, 1));

  // Signed Villeroy & Boch Architectura Design Rimless Wall-Hung WC + White Dual-Flush Plate
  const wcX = (T.xMin + T.xMax) * 0.5; // 5.390
  const wcGroup = new THREE.Group();
  wcGroup.position.set(wcX, 0, cistZ);
  const bowl = new THREE.Mesh(new RoundedBoxGeometry(0.370, 0.320, 0.530, 4, 0.085), mats.sanitaryCeramic);
  bowl.position.set(0, 0.275, 0.265);
  bowl.castShadow = true;
  wcGroup.add(bowl);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.372, 0.032, 0.525, 3, 0.015), mats.sanitaryCeramic);
  lid.position.set(0, 0.435, 0.265);
  wcGroup.add(lid);
  // White dual-flush plate (Drukknop wit) at y = 1.00 m
  wcGroup.add(createBox(-0.120, 0.120, 0.920, 1.080, 0.001, 0.012, mats.plinthRal9010, false));
  const btn1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 22), mats.sanitaryCeramic);
  btn1.rotation.x = Math.PI / 2;
  btn1.position.set(-0.032, 1.00, 0.009);
  wcGroup.add(btn1);
  const btn2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 20), mats.sanitaryCeramic);
  btn2.rotation.x = Math.PI / 2;
  btn2.position.set(0.038, 0.992, 0.009);
  wcGroup.add(btn2);
  wcGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData = { interactiveType: 'info', label: 'Villeroy & Boch Architectura Design wandcloset + witte drukplaat' };
      interactives.push(c);
    }
  });
  root.add(wcGroup);

  // Signed Villeroy & Boch Architectura Fontein + Grohe Universal Curved Chrome Cold Tap on East Wall (near door!)
  const fontGroup = new THREE.Group();
  fontGroup.position.set(T.xMax - 0.004, 0.860, -1.820);
  const fBasin = new THREE.Mesh(new RoundedBoxGeometry(0.225, 0.115, 0.360, 2, 0.016), mats.sanitaryCeramic);
  fBasin.position.set(-0.112, 0, 0);
  fBasin.castShadow = true;
  fontGroup.add(fBasin);
  // Chrome space-saving trap below fontein
  const siphon = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), currentTapMat);
  siphon.position.set(-0.112, -0.12, 0);
  fontGroup.add(siphon);
  tapMeshes.push(siphon);
  // Grohe Universal curved gooseneck cold tap
  const uStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.075, 14), currentTapMat);
  uStem.position.set(-0.055, 0.095, 0.11);
  fontGroup.add(uStem);
  const uArch = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 10, 20, Math.PI), currentTapMat);
  uArch.position.set(-0.097, 0.132, 0.11);
  fontGroup.add(uArch);
  tapMeshes.push(uStem, uArch);
  fontGroup.traverse((c) => {
    if (c.isMesh) {
      c.userData = { interactiveType: 'info', label: 'Villeroy & Boch Architectura fontein + Grohe Universal fonteinkraan' };
      interactives.push(c);
    }
  });
  root.add(fontGroup);

  // =========================================================================
  // 3. TECHNIEKRUIMTE (x: 5.950 .. 7.580 [1.630 m], z: -2.080 .. 0.400 [2.480 m])
  //    Modeled directly after ETECK-Informatiekaart-ZAAM_voorlopig.pdf photo!
  // =========================================================================
  const TR = ROOMS.techniekruimte.bounds;
  // Eteck Black EPP-Insulated Afleverset + Red Expansion Vessel + 7-Loop Blue/Red Underfloor Manifold on North wall
  const eteckMat = new THREE.MeshStandardMaterial({ color: 0x222426, roughness: 0.78 });
  const redVesselMat = new THREE.MeshPhysicalMaterial({ color: 0xb92222, roughness: 0.28, clearcoat: 0.5 });
  const bluePipeMat = new THREE.MeshStandardMaterial({ color: 0x1d5fa8, roughness: 0.4 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87344, roughness: 0.35, metalness: 0.85 });

  const eteckBox = createBox(6.65, 7.28, 1.38, 1.98, TR.zMin + 0.01, TR.zMin + 0.28, eteckMat);
  eteckBox.userData = { interactiveType: 'info', label: 'Eteck WKO Warmte/Koeling Afleverset + GJ Warmtemeters' };
  root.add(eteckBox);
  interactives.push(eteckBox);

  const expVessel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 20), redVesselMat);
  expVessel.position.set(6.72, 0.74, TR.zMin + 0.17);
  root.add(expVessel);

  // Underfloor heating manifold bar + 7 blue PEX loops entering floor!
  root.add(createBox(6.88, 7.36, 0.52, 0.56, TR.zMin + 0.08, TR.zMin + 0.13, mats.rvsBrushed));
  root.add(createBox(6.88, 7.36, 0.38, 0.42, TR.zMin + 0.08, TR.zMin + 0.13, mats.rvsBrushed));
  for (let i = 0; i < 7; i++) {
    const px = 6.91 + i * 0.068;
    const loop = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.52, 8), bluePipeMat);
    loop.position.set(px, 0.26, TR.zMin + 0.105);
    root.add(loop);
  }
  for (const cx of [6.80, 6.95, 7.12]) {
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.84, 10), copperMat);
    cp.position.set(cx, 0.96, TR.zMin + 0.08);
    root.add(cp);
  }

  // MV Mechanical Ventilation Unit on East wall (z = -1.05, y = 1.55)
  const mvBox = createBox(TR.xMax - 0.36, TR.xMax - 0.01, 1.42, 1.88, -1.28, -0.82, mats.steelFrameWhite);
  mvBox.userData = { interactiveType: 'info', label: 'CO2-gestuurde Mechanische Ventilatiebox (MV)' };
  root.add(mvBox);
  interactives.push(mvBox);

  // Stacked Washing Machine (WM) & Tumble Dryer (WD) Tower in SE corner (x: 6.88..7.52, z: -0.32..0.34)
  const applianceBody = mats.steelFrameWhite;
  const drumRing = mats.matteBlackMetal;
  for (const [y0, lbl] of [[0.00, 'Wasmachine (WM)'], [0.87, 'Warmtepompdroger (WD)']]) {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.60, 0.85, 0.62, 2, 0.012), applianceBody);
    box.position.set(TR.xMax - 0.34, y0 + 0.425, TR.zMax - 0.35);
    box.castShadow = true;
    box.userData = { interactiveType: 'info', label: `${lbl} — Aangesloten op aparte groep (1050+)` };
    root.add(box);
    interactives.push(box);

    const porthole = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 12, 24), drumRing);
    porthole.rotation.y = Math.PI / 2;
    porthole.position.set(TR.xMax - 0.645, y0 + 0.40, TR.zMax - 0.35);
    root.add(porthole);
  }

  return {
    root,
    interactives,
    mirrorLight,
    mirrorReflector,
    setShowerScreen(style, widthM) {
      rebuildShowerScreen(style, widthM);
    },
    setVanityWoodFinish(finishId) {
      const map = {
        nebraska_eiken: mats.nebraskaEiken,
        natural_oak: mats.naturalOak,
        smoked_walnut: mats.smokedWalnut,
        matte_white: mats.doorWhiteLion,
        matte_anthracite: mats.matteBlackMetal,
      };
      currentVanityMat = map[finishId] || mats.nebraskaEiken;
      for (const m of vanityWoodMeshes) m.material = currentVanityMat;
    },
    setTapAndRadiatorFinish(tapFinishId, radFinishId) {
      const tapMap = {
        chrome: mats.chromePolished,
        matte_black: mats.matteBlackMetal,
        brushed_brass: mats.brushedBrass,
        rvs: mats.rvsBrushed,
      };
      currentTapMat = tapMap[tapFinishId] || mats.chromePolished;
      for (const m of tapMeshes) m.material = currentTapMat;

      const radMap = {
        white: mats.plinthRal9010,
        matte_black: mats.matteBlackMetal,
        brushed_brass: mats.brushedBrass,
        rvs: mats.rvsBrushed,
      };
      radiatorMat = radMap[radFinishId] || mats.plinthRal9010;
      for (const m of radMeshes) m.material = radiatorMat;
    },
  };
}
