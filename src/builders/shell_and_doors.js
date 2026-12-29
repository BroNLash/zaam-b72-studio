import * as THREE from 'three';
import { B72_META, ROOMS, DOORS, WINDOWS, ASBUILT_ELECTRICAL } from '../bim/b72_asbuilt_schema.js';

/**
 * Create a box or plane with world-scaled meter UVs so herringbone & brick textures never stretch!
 */
export function createWorldUVFloorPatch(xMin, xMax, zMin, zMax, y, material, uvPeriodM) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const geom = new THREE.PlaneGeometry(w, d);
  geom.rotateX(-Math.PI / 2);
  geom.translate((xMin + xMax) * 0.5, y, (zMin + zMax) * 0.5);

  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    uv.setXY(i, wx / uvPeriodM, wz / uvPeriodM);
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
}

const WALL_ZONE_LABELS = {
  wall_kitchen_north: 'Keuken achterwand (Noord)',
  wall_living_west: 'Woonkamer / Keuken Westwand (TV & raam)',
  wall_living_east: 'Woonkamer Bankwand (Oost)',
  wall_living_south: 'Woonkamer Balkonwand (Zuid)',
  wall_bedroom_north: 'Slaapkamer Kastwand (Noord)',
  wall_bedroom_east: 'Slaapkamer Hoofdbordwand (Oost)',
  wall_bedroom_west: 'Slaapkamer Mediawand (West)',
  wall_bedroom_south: 'Slaapkamer Raamwand (Zuid)',
  wall_hal: 'Entree / Hal wanden',
  wall_techniek: 'Techniek / Wasruimte wanden',
  ceiling_woonkamer: 'Plafond Woonkamer / Keuken',
  ceiling_slaapkamer: 'Plafond Slaapkamer',
  ceiling_hal: 'Plafond Entree / Hal',
  ceiling_badkamer: 'Plafond Badkamer (wanden betegeld)',
  ceiling_toilet: 'Plafond Toilet (wanden betegeld)',
  ceiling_techniek: 'Plafond Techniek / Wasruimte',
};

/**
 * Build an interior paintable wall face with optional rectangular cutouts (windows/doors)
 */
function createPaintableWallSegment(x0, z0, x1, z1, y0, y1, material, paintZone, normalSign = 1) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const h = y1 - y0;
  if (len < 0.005 || h < 0.005) return null;

  const geom = new THREE.PlaneGeometry(len, h);
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (len / 1.5), uv.getY(i) * (h / 1.5));
  }
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  // Default PlaneGeometry faces +Z:
  //   X-running walls (|dx| >= |dz|): +Z when normalSign >= 0, -Z when normalSign < 0
  //   Z-running walls (|dz| >  |dx|): +X when normalSign >= 0 (+PI/2), -X when normalSign < 0 (-PI/2)
  if (Math.abs(dx) >= Math.abs(dz)) {
    mesh.rotation.y = normalSign >= 0 ? 0 : Math.PI;
  } else {
    mesh.rotation.y = normalSign >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  }
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.userData = {
    interactiveType: 'wall',
    paintZone,
    label: WALL_ZONE_LABELS[paintZone] || `Wand (${paintZone.replace('wall_', '').replace(/_/g, ' ')})`,
  };
  return mesh;
}

function createSolidBox(minX, maxX, minY, maxY, minZ, maxZ, material, castShadow = true) {
  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;
  if (w <= 0.001 || h <= 0.001 || d <= 0.001) return null;
  const geom = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Build Apartment B72 Architectural Shell, Exterior Blok B1 Facade, Windows, Motorized Solar Screens,
 * 2315 mm Transom-less Doors (incl. CONNECTION G4 4-pane glass door), Plinths, V-Naden Ceiling,
 * As-Built 2025-06-26 Electrical/Media Landmarks, and Exterior Zaandam Courtyard Diorama.
 */
export function buildShellAndDoors(mats) {
  const root = new THREE.Group();
  root.name = 'B72_Architectural_Shell';

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'B72_Ceiling_Cutaway';
  root.add(ceilingGroup);

  const interactives = [];
  const animatedDoors = new Map();
  const solarScreens = {};
  let balconyDoorLeafGroup = null;

  const H = B72_META.ceilingHeight;
  const doorH = B72_META.interiorDoorHeight;
  const hbPeriod = mats.herringbonePeriodM;

  // =========================================================================
  // 1. CONTINUOUS SEAMLESS BODIAX HERRINGBONE XL FLOORS (41.05 m2)
  // =========================================================================
  const floorGroup = new THREE.Group();
  floorGroup.name = 'Bodiax_Herringbone_Floors';
  // Woonkamer / Keuken (split cleanly around the 500 mm NE hallway alcove)
  floorGroup.add(createWorldUVFloorPatch(0.000, 3.480, 0.000, 4.650, 0.0, mats.bodiaxFloor, hbPeriod));
  floorGroup.add(createWorldUVFloorPatch(3.480, 4.600, 0.500, 4.650, 0.0, mats.bodiaxFloor, hbPeriod));
  // Slaapkamer
  floorGroup.add(createWorldUVFloorPatch(4.700, 7.580, 0.500, 4.650, 0.0, mats.bodiaxFloor, hbPeriod));
  // Hal (foyer + main lower hall + doorway thresholds to dry rooms)
  floorGroup.add(createWorldUVFloorPatch(3.550, 4.860, -2.780, -0.800, 0.0, mats.bodiaxFloor, hbPeriod));
  floorGroup.add(createWorldUVFloorPatch(3.550, 5.850, -0.800, 0.500, 0.0, mats.bodiaxFloor, hbPeriod));
  // Techniekruimte (+ doorway)
  floorGroup.add(createWorldUVFloorPatch(5.850, 7.580, -2.080, 0.400, 0.0, mats.bodiaxFloor, hbPeriod));
  // Meterkast raw concrete slab
  const mkSlab = createSolidBox(4.930, 5.850, -0.02, 0.001, -1.510, -0.800, new THREE.MeshStandardMaterial({ color: 0x929492, roughness: 0.92 }), false);
  if (mkSlab) floorGroup.add(mkSlab);
  root.add(floorGroup);

  // Sub-floor structural slab (prevents light leak from beneath)
  root.add(createSolidBox(-0.30, 7.85, -0.32, -0.002, -3.00, 4.95, new THREE.MeshStandardMaterial({ color: 0x45474a, roughness: 0.95 }), false));

  // =========================================================================
  // 2. STRUCTURAL WALL CORES & EXTERIOR BLOK B1 ORANJE/ROOD BRICK FACADE
  // =========================================================================
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xe6e5e0, roughness: 0.9 });
  const addCore = (x0, x1, y0, y1, z0, z1, mat = coreMat) => {
    const b = createSolidBox(x0, x1, y0, y1, z0, z1, mat);
    if (b) root.add(b);
    return b;
  };

  // West exterior wall (x: -0.28..0.00): split outer brick leaf (-0.28..-0.165) from inner structural leaf (-0.165..0.00)
  // with cutout for square 1147+vl. kitchen window (z: 0.625..1.475, y: 1.147..2.050)
  addCore(-0.280, -0.165, 0, H, -0.280, 0.625, mats.blokB1Brick);
  addCore(-0.165, 0.000, 0, H, -0.280, 0.625, coreMat);
  addCore(-0.280, -0.165, 0, 1.147, 0.625, 1.475, mats.blokB1Brick);
  addCore(-0.165, 0.000, 0, 1.147, 0.625, 1.475, coreMat);
  addCore(-0.280, -0.165, 2.050, H, 0.625, 1.475, mats.blokB1Brick);
  addCore(-0.165, 0.000, 2.050, H, 0.625, 1.475, coreMat);
  addCore(-0.280, -0.165, 0, H, 1.475, 4.930, mats.blokB1Brick);
  addCore(-0.165, 0.000, 0, H, 1.475, 4.785, coreMat);
  // Roof parapet soldier-course brick band above B72 (top floor of Blok B1!)
  addCore(-0.300, 0.020, H, H + 0.42, -0.300, 4.950, mats.blokB1Brick);
  addCore(-0.300, 7.850, H, H + 0.42, 4.630, 4.950, mats.blokB1Brick);

  // South exterior courtyard facade (z: 4.650..4.930): split outer brick leaf (4.785..4.930) from inner core leaf (4.650..4.785)
  // around Living pui (1.150..3.420) & Bedroom window (5.060..7.210)
  addCore(-0.165, 1.150, 0, H, 4.785, 4.930, mats.blokB1Brick);
  addCore(0.000, 1.150, 0, H, 4.650, 4.785, coreMat);
  addCore(1.150, 3.420, 2.400, H, 4.785, 4.930, mats.blokB1Brick);
  addCore(1.150, 3.420, 2.400, H, 4.650, 4.785, coreMat);
  addCore(3.420, 5.060, 0, H, 4.785, 4.930, mats.blokB1Brick);
  addCore(3.420, 5.060, 0, H, 4.650, 4.785, coreMat);
  addCore(5.060, 7.210, 0, 0.147, 4.785, 4.930, mats.blokB1Brick);
  addCore(5.060, 7.210, 0, 0.147, 4.650, 4.785, coreMat);
  addCore(5.060, 7.210, 2.400, H, 4.785, 4.930, mats.blokB1Brick);
  addCore(5.060, 7.210, 2.400, H, 4.650, 4.785, coreMat);
  addCore(7.210, 7.830, 0, H, 4.785, 4.930, mats.blokB1Brick);
  addCore(7.210, 7.580, 0, H, 4.650, 4.785, coreMat);

  // North & East structural perimeter walls
  addCore(-0.280, 2.160, 0, H, -0.280, 0.000); // Behind kitchen left
  addCore(1.910, 2.160, 0, H, -2.980, 0.000);  // West of Badkamer
  addCore(1.910, 3.735, 0, H, -2.980, -2.750); // North of Badkamer + left of front door
  addCore(3.735, 4.665, doorH, H, -2.980, -2.780); // Above front door
  addCore(4.665, 7.830, 0, H, -2.980, -2.780); // North of Toilet & shaft
  addCore(5.950, 7.580, 0, H, -2.780, -2.080); // Techniek North structural shaft
  addCore(7.580, 7.830, 0, H, -2.980, 4.785);  // Continuous East party wall (butts cleanly into South brick veneer)

  // Interior partition wall cores (visible in Dollhouse top-down cutaway!)
  addCore(2.160, 3.550, 0, H, -0.100, 0.000); // Badkamer South / Kitchen North
  addCore(3.480, 3.550, 0, H, 0.000, 0.500);  // 500 mm Kitchen alcove step-down
  // Badkamer <-> Hal (x: 3.450..3.550, doorway z: -1.760..-0.880)
  addCore(3.450, 3.550, 0, H, -2.750, -1.760);
  addCore(3.450, 3.550, doorH, H, -1.760, -0.880);
  addCore(3.450, 3.550, 0, H, -0.880, -0.100);
  // Toilet & MK-156 walls
  addCore(4.860, 4.930, 0, H, -2.780, -2.440);
  addCore(4.860, 4.930, doorH, H, -2.440, -1.600);
  addCore(4.860, 4.930, 0, H, -1.600, -0.800);
  addCore(4.860, 5.850, 0, H, -1.580, -1.510);
  addCore(4.860, 5.000, 0, H, -0.860, -0.800);
  addCore(5.780, 5.850, 0, H, -0.860, -0.800);
  addCore(5.000, 5.780, 2.115, H, -0.860, -0.800);
  // Hal <-> Techniek (x: 5.850..5.950, doorway z: -0.690..0.190)
  addCore(5.850, 5.950, 0, H, -2.780, -0.690);
  addCore(5.850, 5.950, doorH, H, -0.690, 0.190);
  addCore(5.850, 5.950, 0, H, 0.190, 0.400);
  // Hal South <-> Woonkamer & Slaapkamer (z: 0.400..0.500; doors 3.575..4.505 & 4.750..5.680)
  addCore(3.480, 3.575, 0, H, 0.400, 0.500);
  addCore(3.575, 4.505, doorH, H, 0.400, 0.500);
  addCore(4.505, 4.750, 0, H, 0.400, 0.500);
  addCore(4.750, 5.680, doorH, H, 0.400, 0.500);
  addCore(5.680, 7.580, 0, H, 0.400, 0.500);
  // Woonkamer <-> Slaapkamer partition wall (x: 4.600..4.700, z: 0.500..4.650)
  addCore(4.600, 4.700, 0, H, 0.500, 4.650);

  // =========================================================================
  // 3. INDIVIDUALLY PAINTABLE INTERIOR WALL FACES (0.003 m proud of core)
  // =========================================================================
  const addPaintWall = (x0, z0, x1, z1, y0, y1, zone, sign = 1) => {
    const m = createPaintableWallSegment(x0, z0, x1, z1, y0, y1, mats.getWallMaterial(zone), zone, sign);
    if (m) {
      root.add(m);
      interactives.push(m);
    }
  };

  // Woonkamer / Keuken walls
  addPaintWall(0.000, 0.003, 3.480, 0.003, 0, H, 'wall_kitchen_north', 1);
  addPaintWall(3.477, 0.000, 3.477, 0.500, 0, H, 'wall_kitchen_north', -1);
  addPaintWall(3.480, 0.503, 3.575, 0.503, 0, H, 'wall_kitchen_north', 1);
  addPaintWall(3.575, 0.503, 4.505, 0.503, doorH, H, 'wall_kitchen_north', 1);
  addPaintWall(4.505, 0.503, 4.600, 0.503, 0, H, 'wall_kitchen_north', 1);

  // West wall of Woonkamer (TV wall + around 1147+vl. square window)
  addPaintWall(0.003, 0.000, 0.003, 0.625, 0, H, 'wall_living_west', 1);
  addPaintWall(0.003, 0.625, 0.003, 1.475, 0, 1.147, 'wall_living_west', 1);
  addPaintWall(0.003, 0.625, 0.003, 1.475, 2.050, H, 'wall_living_west', 1);
  addPaintWall(0.003, 1.475, 0.003, 4.650, 0, H, 'wall_living_west', 1);

  // South wall of Woonkamer
  addPaintWall(0.000, 4.647, 1.150, 4.647, 0, H, 'wall_living_south', -1);
  addPaintWall(1.150, 4.647, 3.420, 4.647, 2.400, H, 'wall_living_south', -1);
  addPaintWall(3.420, 4.647, 4.600, 4.647, 0, H, 'wall_living_south', -1);

  // East wall of Woonkamer (180 cm Sofa & Surround wall)
  addPaintWall(4.597, 0.500, 4.597, 4.650, 0, H, 'wall_living_east', -1);

  // Slaapkamer walls
  addPaintWall(4.700, 0.503, 4.750, 0.503, 0, H, 'wall_bedroom_north', 1);
  addPaintWall(4.750, 0.503, 5.680, 0.503, doorH, H, 'wall_bedroom_north', 1);
  addPaintWall(5.680, 0.503, 7.580, 0.503, 0, H, 'wall_bedroom_north', 1);
  addPaintWall(7.577, 0.500, 7.577, 4.650, 0, H, 'wall_bedroom_east', -1); // Bed headboard wall
  addPaintWall(4.703, 0.500, 4.703, 4.650, 0, H, 'wall_bedroom_west', 1);  // Media wall
  addPaintWall(4.700, 4.647, 5.060, 4.647, 0, H, 'wall_bedroom_south', -1);
  addPaintWall(5.060, 4.647, 7.210, 4.647, 0, 0.147, 'wall_bedroom_south', -1);
  addPaintWall(5.060, 4.647, 7.210, 4.647, 2.400, H, 'wall_bedroom_south', -1);
  addPaintWall(7.210, 4.647, 7.580, 4.647, 0, H, 'wall_bedroom_south', -1);

  // Hal walls
  const halZone = 'wall_hal';
  // Ensure Hal initializes in crisp light warm off-white RAL 9010 by default while living room has mockup sage!
  mats.getWallMaterial(halZone, '#EDEBE4');
  mats.getWallMaterial('wall_bedroom_north', '#DFDDD5');
  mats.getWallMaterial('wall_bedroom_east', '#C8C1B6');
  mats.getWallMaterial('wall_bedroom_west', '#DFDDD5');
  mats.getWallMaterial('wall_bedroom_south', '#DFDDD5');
  mats.getWallMaterial('wall_techniek', '#E5E4DF');

  addPaintWall(3.553, -2.780, 3.553, -1.760, 0, H, halZone, 1);
  addPaintWall(3.553, -1.760, 3.553, -0.880, doorH, H, halZone, 1);
  addPaintWall(3.553, -0.880, 3.553, 0.400, 0, H, halZone, 1);
  addPaintWall(3.550, -2.777, 3.735, -2.777, 0, H, halZone, 1);
  addPaintWall(3.735, -2.777, 4.665, -2.777, doorH, H, halZone, 1);
  addPaintWall(4.665, -2.777, 4.860, -2.777, 0, H, halZone, 1);
  addPaintWall(4.857, -2.780, 4.857, -2.440, 0, H, halZone, -1);
  addPaintWall(4.857, -2.440, 4.857, -1.600, doorH, H, halZone, -1);
  addPaintWall(4.857, -1.600, 4.857, -0.800, 0, H, halZone, -1);
  addPaintWall(4.860, -0.797, 5.000, -0.797, 0, H, halZone, 1);
  addPaintWall(5.000, -0.797, 5.780, -0.797, 2.115, H, halZone, 1);
  addPaintWall(5.780, -0.797, 5.850, -0.797, 0, H, halZone, 1);
  addPaintWall(5.847, -0.800, 5.847, -0.690, 0, H, halZone, -1);
  addPaintWall(5.847, -0.690, 5.847, 0.190, doorH, H, halZone, -1);
  addPaintWall(5.847, 0.190, 5.847, 0.400, 0, H, halZone, -1);
  addPaintWall(3.550, 0.397, 3.575, 0.397, 0, H, halZone, -1);
  addPaintWall(3.575, 0.397, 4.505, 0.397, doorH, H, halZone, -1);
  addPaintWall(4.505, 0.397, 4.750, 0.397, 0, H, halZone, -1);
  addPaintWall(4.750, 0.397, 5.680, 0.397, doorH, H, halZone, -1);
  addPaintWall(5.680, 0.397, 5.850, 0.397, 0, H, halZone, -1);

  // Techniekruimte interior faces
  addPaintWall(5.950, -2.077, 7.580, -2.077, 0, H, 'wall_techniek', 1);
  addPaintWall(7.577, -2.080, 7.577, 0.400, 0, H, 'wall_techniek', -1);
  addPaintWall(5.950, 0.397, 7.580, 0.397, 0, H, 'wall_techniek', -1);
  addPaintWall(5.953, -2.080, 5.953, -0.690, 0, H, 'wall_techniek', 1);
  addPaintWall(5.953, -0.690, 5.953, 0.190, doorH, H, 'wall_techniek', 1);
  addPaintWall(5.953, 0.190, 5.953, 0.400, 0, H, 'wall_techniek', 1);

  // =========================================================================
  // 4. WINDOW REVEALS (DAGKANTEN), MAHONIEBRUIN FRAMES, SILLS & SOLAR SCREENS
  // =========================================================================
  const addRevealBox = (x0, x1, y0, y1, z0, z1, zone) => {
    const b = createSolidBox(x0, x1, y0, y1, z0, z1, mats.getWallMaterial(zone), false);
    if (b) {
      b.userData = {
        interactiveType: 'wall',
        paintZone: zone,
        label: WALL_ZONE_LABELS[zone] || `Dagkant (${zone})`,
      };
      root.add(b);
      interactives.push(b);
    }
    return b;
  };

  // 4A. West Kitchen Square Window (z: 0.625..1.475, y: 1.147..2.050, x: -0.28..0.00)
  addRevealBox(-0.145, 0.003, 1.143, 1.150, 0.622, 1.478, 'wall_living_west');
  addRevealBox(-0.145, 0.003, 2.047, 2.054, 0.622, 1.478, 'wall_living_west');
  addRevealBox(-0.145, 0.003, 1.147, 2.050, 0.621, 0.628, 'wall_living_west');
  addRevealBox(-0.145, 0.003, 1.147, 2.050, 1.472, 1.479, 'wall_living_west');
  // Kunststeen vensterbank (sill projecting 35 mm into kitchen aisle)
  root.add(createSolidBox(-0.14, 0.035, 1.127, 1.149, 0.595, 1.505, mats.stoneSill));
  // Mahoniebruin aluminum outer frame + HR++ glass
  const addFrameRect = (x0, x1, y0, y1, z0, z1, bar = 0.055) => {
    root.add(createSolidBox(x0, x1, y0, y0 + bar, z0, z1, mats.mahonieFrame));
    root.add(createSolidBox(x0, x1, y1 - bar, y1, z0, z1, mats.mahonieFrame));
    if (Math.abs(x1 - x0) < Math.abs(z1 - z0)) {
      root.add(createSolidBox(x0, x1, y0 + bar, y1 - bar, z0, z0 + bar, mats.mahonieFrame));
      root.add(createSolidBox(x0, x1, y0 + bar, y1 - bar, z1 - bar, z1, mats.mahonieFrame));
    } else {
      root.add(createSolidBox(x0, x0 + bar, y0 + bar, y1 - bar, z0, z1, mats.mahonieFrame));
      root.add(createSolidBox(x1 - bar, x1, y0 + bar, y1 - bar, z0, z1, mats.mahonieFrame));
    }
  };
  addFrameRect(-0.21, -0.14, 1.147, 2.050, 0.625, 1.475, 0.055);
  const westGlass = createSolidBox(-0.18, -0.17, 1.202, 1.995, 0.680, 1.420, mats.clearArchitecturalGlass, false);
  root.add(westGlass);

  // 4B. Living Room South Glazing Assembly (x: 1.150..3.420, y: 0.0..2.400, z: 4.65..4.93)
  // Paintable interior reveals
  addRevealBox(1.145, 1.153, 0, 2.400, 4.647, 4.765, 'wall_living_south');
  addRevealBox(3.417, 3.425, 0, 2.400, 4.647, 4.765, 'wall_living_south');
  addRevealBox(1.145, 3.425, 2.397, 2.405, 4.647, 4.765, 'wall_living_south');
  // Outer Mahoniebruin frame + center mullion at x = 2.100 (left leaf is animated door_balkon, right leaf is fixed glass)
  addFrameRect(1.150, 3.420, 0.00, 2.400, 4.760, 4.830, 0.055);
  root.add(createSolidBox(2.072, 2.128, 0.055, 2.345, 4.760, 4.830, mats.mahonieFrame));
  // Top trickle vent (ventilatierooster v.r.) on fixed pane
  root.add(createSolidBox(2.128, 3.365, 2.280, 2.345, 4.755, 4.835, mats.mahonieFrame));
  root.add(createSolidBox(2.128, 3.365, 0.055, 2.280, 4.790, 4.802, mats.clearArchitecturalGlass, false));

  // 4C. Bedroom South Panorama Window (x: 5.060..7.210, y: 0.147..2.400)
  addRevealBox(5.055, 5.063, 0.147, 2.400, 4.647, 4.765, 'wall_bedroom_south');
  addRevealBox(7.207, 7.215, 0.147, 2.400, 4.647, 4.765, 'wall_bedroom_south');
  addRevealBox(5.055, 7.215, 2.397, 2.405, 4.647, 4.765, 'wall_bedroom_south');
  // Low kunststeen vensterbank at y = 0.147 m!
  root.add(createSolidBox(5.030, 7.240, 0.127, 0.149, 4.615, 4.790, mats.stoneSill));
  addFrameRect(5.060, 7.210, 0.147, 2.400, 4.760, 4.830, 0.055);
  // Left mullion at x = 5.810 + transom at y = 1.100 for tilt-and-turn (draai-kiep) sash
  root.add(createSolidBox(5.782, 5.838, 0.202, 2.345, 4.760, 4.830, mats.mahonieFrame));
  root.add(createSolidBox(5.115, 5.782, 1.075, 1.125, 4.760, 4.830, mats.mahonieFrame));
  addFrameRect(5.115, 5.782, 1.125, 2.345, 4.750, 4.815, 0.038); // Draai-kiep inner sash
  // Trickle vent on right panorama pane
  root.add(createSolidBox(5.838, 7.155, 2.280, 2.345, 4.755, 4.835, mats.mahonieFrame));
  root.add(createSolidBox(5.115, 7.155, 0.202, 2.280, 4.790, 4.802, mats.clearArchitecturalGlass, false));

  // 4D. Signed Exterior Motorized Solar Screens (20.10.10: 2x Type B on South windows)
  const buildSolarScreen = (id, x0, x1, topY, botY, zPos) => {
    const grp = new THREE.Group();
    const w = x1 - x0;
    const maxDrop = topY - botY;
    // Headbox cassette
    grp.add(createSolidBox(x0 - 0.02, x1 + 0.02, topY - 0.08, topY + 0.02, zPos - 0.04, zPos + 0.05, mats.mahonieFrame));
    // Side zip-guide rails
    grp.add(createSolidBox(x0 - 0.02, x0 + 0.015, botY, topY - 0.08, zPos - 0.015, zPos + 0.015, mats.mahonieFrame));
    grp.add(createSolidBox(x1 - 0.015, x1 + 0.02, botY, topY - 0.08, zPos - 0.015, zPos + 0.015, mats.mahonieFrame));

    const clothGeom = new THREE.PlaneGeometry(w, maxDrop);
    clothGeom.translate(0, -maxDrop * 0.5, 0);
    const cloth = new THREE.Mesh(clothGeom, mats.solarScreenMesh);
    cloth.position.set((x0 + x1) * 0.5, topY - 0.08, zPos);
    cloth.scale.y = 0.01; // Initially retracted (0%)
    cloth.visible = false;
    grp.add(cloth);

    const bar = createSolidBox(x0, x1, -0.03, 0.0, zPos - 0.015, zPos + 0.02, mats.mahonieFrame);
    bar.position.y = topY - 0.08;
    grp.add(bar);

    root.add(grp);
    solarScreens[id] = { cloth, bar, topAnchorY: topY - 0.08, maxDrop: maxDrop - 0.08 };
  };
  buildSolarScreen('screen_living', 1.155, 3.415, 2.400, 0.040, 4.915);
  buildSolarScreen('screen_bedroom', 5.065, 7.205, 2.400, 0.155, 4.915);

  // =========================================================================
  // 5. FLOATING 90 x 12 mm RAL 9010 MDF SKIRTING BOARDS (PLINTEN, 31.20 m1)
  // =========================================================================
  const pH = B72_META.plinthHeight;    // 0.090 m
  const pT = B72_META.plinthThickness; // 0.012 m
  const pY0 = B72_META.plinthAcousticGap; // 0.002 m acoustic floating gap above PVC floor
  const addPlinthX = (x0, x1, zWall, dirZ) => {
    const b = createSolidBox(x0, x1, pY0, pY0 + pH, dirZ > 0 ? zWall : zWall - pT, dirZ > 0 ? zWall + pT : zWall, mats.plinthRal9010, false);
    if (b) root.add(b);
  };
  const addPlinthZ = (z0, z1, xWall, dirX) => {
    const b = createSolidBox(dirX > 0 ? xWall : xWall - pT, dirX > 0 ? xWall + pT : xWall, pY0, pY0 + pH, z0, z1, mats.plinthRal9010, false);
    if (b) root.add(b);
  };

  // Woonkamer plinths (omitted behind 0..3.48 kitchen backwall & 1.50..2.454 peninsula contact!)
  addPlinthZ(0.600, 1.500, 0.000, 1);
  addPlinthZ(2.454, 4.650, 0.000, 1);
  addPlinthX(0.000, 1.150, 4.650, -1);
  addPlinthX(3.420, 4.600, 4.650, -1);
  addPlinthZ(0.500, 4.650, 4.600, -1);
  addPlinthX(3.480, 3.575, 0.500, 1);
  addPlinthX(4.505, 4.600, 0.500, 1);

  // Slaapkamer plinths
  addPlinthX(4.700, 4.750, 0.500, 1);
  addPlinthX(5.680, 7.580, 0.500, 1);
  addPlinthZ(0.500, 4.650, 7.580, -1);
  addPlinthZ(0.500, 4.650, 4.700, 1);
  addPlinthX(4.700, 5.060, 4.650, -1);
  addPlinthX(5.060, 7.210, 4.650, -1); // fits cleanly under 147+vl. bedroom window!
  addPlinthX(7.210, 7.580, 4.650, -1);

  // Hal plinths
  addPlinthZ(-2.750, -1.760, 3.550, 1);
  addPlinthZ(-0.880, 0.400, 3.550, 1);
  addPlinthZ(-2.780, -2.440, 4.860, -1);
  addPlinthZ(-1.600, -0.800, 4.860, -1);
  addPlinthX(4.860, 5.000, -0.800, 1);
  addPlinthX(5.780, 5.850, -0.800, 1);
  addPlinthZ(-0.800, -0.690, 5.850, -1);
  addPlinthZ(0.190, 0.400, 5.850, -1);
  addPlinthX(4.505, 4.750, 0.400, -1);
  addPlinthX(5.680, 5.850, 0.400, -1);

  // =========================================================================
  // 6. UPGRADED 2315 mm TRANSOM-LESS STEEL FRAMES, DOORS & BONN ROZET RVS
  // =========================================================================
  for (const d of DOORS) {
    const doorAssembly = new THREE.Group();
    const frameMat = d.id === 'door_balkon' ? mats.mahonieFrame
      : d.id === 'door_entree' ? mats.entranceDoorGrijsbruin
      : mats.steelFrameWhite;
    const leafMat = d.id === 'door_balkon' ? mats.mahonieFrame
      : d.id === 'door_entree' ? mats.entranceDoorGrijsbruin
      : mats.doorWhiteLion;

    const fThick = 0.045;
    const fDepth = d.id === 'door_balkon' ? 0.070 : 0.115;

    if (d.wallAxis === 'x') {
      // Frame jambs & lintel (NO bovenlicht transom on upgraded 2315 mm doors!)
      doorAssembly.add(createSolidBox(d.x - d.width * 0.5 - fThick, d.x - d.width * 0.5, 0, d.height + fThick, d.z - fDepth * 0.5, d.z + fDepth * 0.5, frameMat));
      doorAssembly.add(createSolidBox(d.x + d.width * 0.5, d.x + d.width * 0.5 + fThick, 0, d.height + fThick, d.z - fDepth * 0.5, d.z + fDepth * 0.5, frameMat));
      doorAssembly.add(createSolidBox(d.x - d.width * 0.5 - fThick, d.x + d.width * 0.5 + fThick, d.height, d.height + fThick, d.z - fDepth * 0.5, d.z + fDepth * 0.5, frameMat));
      if (d.id === 'door_entree') {
        doorAssembly.add(createSolidBox(d.x - d.width * 0.5, d.x + d.width * 0.5, 0, 0.02, d.z - 0.07, d.z + 0.07, mats.hardsteenThreshold, false));
      }
    } else {
      doorAssembly.add(createSolidBox(d.x - fDepth * 0.5, d.x + fDepth * 0.5, 0, d.height + fThick, d.z - d.width * 0.5 - fThick, d.z - d.width * 0.5, frameMat));
      doorAssembly.add(createSolidBox(d.x - fDepth * 0.5, d.x + fDepth * 0.5, 0, d.height + fThick, d.z + d.width * 0.5, d.z + d.width * 0.5 + fThick, frameMat));
      doorAssembly.add(createSolidBox(d.x - fDepth * 0.5, d.x + fDepth * 0.5, d.height, d.height + fThick, d.z - d.width * 0.5 - fThick, d.z + d.width * 0.5 + fThick, frameMat));
      if (d.threshold === 'Hardsteen') {
        doorAssembly.add(createSolidBox(d.x - 0.065, d.x + 0.065, 0, 0.018, d.z - d.width * 0.5, d.z + d.width * 0.5, mats.hardsteenThreshold, false));
      }
    }

    // Pivot group at hinge coordinate
    const pivot = new THREE.Group();
    const leafT = 0.040;
    let leafSign = 1;

    if (d.wallAxis === 'x') {
      const hingeX = d.hingeSide === 'east' ? d.x + d.width * 0.5 : d.x - d.width * 0.5;
      leafSign = d.hingeSide === 'east' ? -1 : 1;
      pivot.position.set(hingeX, 0, d.z);
    } else {
      const hingeZ = d.hingeSide === 'south' ? d.z + d.width * 0.5 : d.z - d.width * 0.5;
      leafSign = d.hingeSide === 'south' ? -1 : 1;
      pivot.position.set(d.x, 0, hingeZ);
    }

    // Build door leaf inside local group oriented along +U (width) and +Y (height)
    const leafGroup = new THREE.Group();
    if (d.id === 'door_balkon') {
      balconyDoorLeafGroup = leafGroup;
    }
    if (d.wallAxis === 'z') {
      leafGroup.rotation.y = -Math.PI / 2; // local +X maps to +Z!
    }

    const u0 = leafSign > 0 ? 0 : -d.width;
    const u1 = leafSign > 0 ? d.width : 0;

    if (d.isGlassDoor && d.glassPanes === 4) {
      // Signed CONNECTION G4 Glasdeur (EBC White Lion stiles/rails + 4 large horizontal clear glass panes!)
      const stile = 0.115;
      const topRail = 0.115;
      const botRail = 0.180;
      const midBar = 0.036;
      leafGroup.add(createSolidBox(u0, u0 + stile, 0.004, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u1 - stile, u1, 0.004, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u0 + stile, u1 - stile, 0.004, botRail, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u0 + stile, u1 - stile, d.height - topRail, d.height, -leafT * 0.5, leafT * 0.5, leafMat));

      const clearH = d.height - topRail - botRail;
      const panePitch = clearH / 4;
      for (let i = 1; i <= 3; i++) {
        const barY = botRail + panePitch * i;
        leafGroup.add(createSolidBox(u0 + stile, u1 - stile, barY - midBar * 0.5, barY + midBar * 0.5, -leafT * 0.45, leafT * 0.45, leafMat));
      }
      // Clear glass insert sheet
      leafGroup.add(createSolidBox(u0 + stile, u1 - stile, botRail, d.height - topRail, -0.005, 0.005, mats.clearArchitecturalGlass, false));
    } else if (d.isGlassDoor && d.glassPanes === 1) {
      // Balcony Mahoniebruin HR++ full-height glazed door
      const st = 0.085;
      leafGroup.add(createSolidBox(u0, u0 + st, 0.01, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u1 - st, u1, 0.01, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u0 + st, u1 - st, 0.01, 0.11, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u0 + st, u1 - st, d.height - 0.09, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      leafGroup.add(createSolidBox(u0 + st, u1 - st, 0.11, d.height - 0.09, -0.006, 0.006, mats.clearArchitecturalGlass, false));
    } else {
      // Solid EBC Tubespaan White Lion / Entrance HPL / Meterkast door
      leafGroup.add(createSolidBox(u0, u1, 0.004, d.height, -leafT * 0.5, leafT * 0.5, leafMat));
      if (d.hasVents) {
        for (const vy of [0.28, 1.84]) {
          leafGroup.add(createSolidBox((u0 + u1) * 0.5 - 0.16, (u0 + u1) * 0.5 + 0.16, vy - 0.04, vy + 0.04, -0.025, 0.025, mats.rvsBrushed, false));
        }
      }
      if (d.id === 'door_entree') {
        // Peephole (spion) at 1.52 m
        const spion = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 16), mats.rvsBrushed);
        spion.rotation.x = Math.PI / 2;
        spion.position.set((u0 + u1) * 0.5, 1.52, 0);
        leafGroup.add(spion);
      }
    }

    // Bonn rozet RVS round stainless-steel door handles (both sides of door at y = 1.05 m)
    const handleU = leafSign > 0 ? d.width - 0.065 : -d.width + 0.065;
    const leverDir = leafSign > 0 ? -1 : 1;
    for (const sideZ of [-1, 1]) {
      const rozet = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 20), mats.rvsBrushed);
      rozet.rotation.x = Math.PI / 2;
      rozet.position.set(handleU, 1.05, sideZ * (leafT * 0.5 + 0.004));
      leafGroup.add(rozet);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.042, 12), mats.rvsBrushed);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(handleU, 1.05, sideZ * (leafT * 0.5 + 0.024));
      leafGroup.add(neck);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.125, 12), mats.rvsBrushed);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(handleU + leverDir * 0.055, 1.05, sideZ * (leafT * 0.5 + 0.044));
      leafGroup.add(grip);

      // Vrijbezetslot privacy thumbturn rosette on Toilet & Badkamer
      if (d.handleType && d.handleType.includes('vrijbezetslot')) {
        const lockRoz = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 18), mats.rvsBrushed);
        lockRoz.rotation.x = Math.PI / 2;
        lockRoz.position.set(handleU, 0.96, sideZ * (leafT * 0.5 + 0.004));
        leafGroup.add(lockRoz);
      }
    }

    // Tag all meshes in leafGroup as interactive door
    leafGroup.traverse((child) => {
      if (child.isMesh) {
        child.userData = {
          interactiveType: 'door',
          doorId: d.id,
          label: `${d.label} (${d.model}) — Klik of [E] om te openen/sluiten`,
        };
        interactives.push(child);
      }
    });

    pivot.add(leafGroup);
    doorAssembly.add(pivot);
    root.add(doorAssembly);

    // Compute open angle so door swings cleanly into target room
    let openAngle = 0;
    if (d.wallAxis === 'x') {
      // Hinge East (leafSign = -1): rotating around Y by +PI/2 swings local -X to +Z!
      openAngle = (leafSign < 0 ? 1 : -1) * d.swingDir * (Math.PI * 0.48);
    } else {
      // leafGroup is rotated -PI/2 around Y (so local +U points +Z).
      // Hinge South (leafSign = -1, leaf extends -Z): rotating pivot by +PI/2 swings -Z toward -X; by -PI/2 swings -Z toward +X!
      openAngle = (leafSign < 0 ? -1 : 1) * d.swingDir * (Math.PI * 0.48);
    }

    const isOpen = Boolean(d.defaultOpen);
    pivot.rotation.y = isOpen ? openAngle : 0;
    animatedDoors.set(d.id, {
      spec: d,
      pivot,
      isOpen,
      currentAngle: pivot.rotation.y,
      targetAngle: isOpen ? openAngle : 0,
      openAngle,
    });
  }

  // =========================================================================
  // 7. CEILING WITH PHYSICAL 4 mm V-NADEN SLAB GROOVES & MV VALVES
  // =========================================================================
  // Main apartment structural roof slab (cutaway toggleable in Dollhouse view). Raised 3 mm above H so it
  // blocks 100% of sunlight leak without coplanar interference against the paintable ceiling planes below.
  ceilingGroup.add(createSolidBox(-0.10, 7.65, H + 0.003, H + 0.18, -2.85, 4.75, coreMat, true));

  // Individually paintable downward-facing (-Y) ceiling planes for every room (incl. untiled Bathroom & Toilet ceilings)
  const addPaintCeiling = (xMin, xMax, zMin, zMax, zoneId) => {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const geom = new THREE.PlaneGeometry(w, d);
    geom.rotateX(Math.PI / 2); // Faces straight down (-Y) toward the room
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (w / 1.5), uv.getY(i) * (d / 1.5));
    }
    const mesh = new THREE.Mesh(geom, mats.getWallMaterial(zoneId, '#F6F6F3', 0.90));
    mesh.position.set((xMin + xMax) * 0.5, H - 0.001, (zMin + zMax) * 0.5);
    mesh.receiveShadow = true;
    mesh.userData = {
      interactiveType: 'wall',
      paintZone: zoneId,
      label: WALL_ZONE_LABELS[zoneId] || `Plafond (${zoneId})`,
    };
    ceilingGroup.add(mesh);
    interactives.push(mesh);
    return mesh;
  };
  addPaintCeiling(0.000, 3.480, 0.000, 4.650, 'ceiling_woonkamer');
  addPaintCeiling(3.480, 4.600, 0.500, 4.650, 'ceiling_woonkamer');
  addPaintCeiling(4.600, 7.580, 0.500, 4.650, 'ceiling_slaapkamer');
  addPaintCeiling(3.450, 4.930, -2.780, -0.800, 'ceiling_hal');
  addPaintCeiling(3.450, 5.950, -0.800, 0.500, 'ceiling_hal');
  addPaintCeiling(2.160, 3.450, -2.750, 0.000, 'ceiling_badkamer');
  addPaintCeiling(4.930, 5.850, -2.780, -1.510, 'ceiling_toilet');
  addPaintCeiling(5.950, 7.580, -2.080, 0.500, 'ceiling_techniek');

  // Breedplaat V-naden seams running North-South at x = 1.20, 3.60, 6.00 (subtle translucent shadow strips
  // so grooves naturally tint over ANY chosen ceiling paint color!)
  const vSeamMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.15, depthWrite: false });
  for (const vx of [1.20, 3.60, 6.00]) {
    const seamGeom = new THREE.PlaneGeometry(0.008, 7.40);
    seamGeom.rotateX(Math.PI / 2);
    const seamMesh = new THREE.Mesh(seamGeom, vSeamMat);
    seamMesh.position.set(vx, H - 0.002, 0.95);
    ceilingGroup.add(seamMesh);
  }
  // White powder-coated MV mechanical ventilation ceiling discs + Hal smoke detector
  const mvPositions = [
    { x: 2.85, z: 0.85 },  // Kitchen extract
    { x: 2.80, z: -2.10 }, // Bathroom extract
    { x: 5.39, z: -2.15 }, // Toilet extract
    { x: 6.80, z: -1.10 }, // Techniek extract
  ];
  for (const mv of mvPositions) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.018, 24), mats.plinthRal9010);
    disc.position.set(mv.x, H - 0.009, mv.z);
    ceilingGroup.add(disc);
  }
  // Smoke detector R in Hal
  const smoke = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.028, 20), mats.plinthRal9010);
  smoke.position.set(4.35, H - 0.014, -1.85);
  ceilingGroup.add(smoke);

  // =========================================================================
  // 8. AS-BUILT 2025-06-26 ELECTRICAL, CAT-6, TV & SURROUND SPEAKER OUTLETS
  // =========================================================================
  const outletMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f6f2, roughness: 0.32, clearcoat: 0.2 });
  const darkPortMat = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.6 });
  const screenScreenMat = new THREE.MeshStandardMaterial({ color: 0x16222c, emissive: 0x143348, emissiveIntensity: 0.45, roughness: 0.2 });

  for (const el of ASBUILT_ELECTRICAL) {
    const g = new THREE.Group();
    g.position.set(el.x, el.y, el.z);
    // Orient local +Z along el.normal
    if (el.normal[0] === 1) g.rotation.y = Math.PI / 2;
    else if (el.normal[0] === -1) g.rotation.y = -Math.PI / 2;
    else if (el.normal[2] === -1) g.rotation.y = Math.PI;

    let w = 0.082, h = 0.082;
    if (el.type === 'double_wcd') w = 0.152;
    else if (el.type === 'double_wcd_cat6') w = 0.295;
    else if (el.type === 'triple_double_wcd_cat6') w = 0.480;
    else if (el.type === 'videofoon') { w = 0.145; h = 0.175; }
    else if (el.type === 'thermostat') { w = 0.086; h = 0.086; }

    const plate = createSolidBox(-w * 0.5, w * 0.5, -h * 0.5, h * 0.5, 0, 0.011, outletMat, false);
    g.add(plate);

    if (el.type === 'videofoon') {
      g.add(createSolidBox(-0.055, 0.055, -0.01, 0.068, 0.010, 0.013, screenScreenMat, false));
    } else if (el.type === 'thermostat') {
      g.add(createSolidBox(-0.028, 0.028, -0.022, 0.022, 0.010, 0.013, screenScreenMat, false));
    } else if (el.type === 'cable_duct' || el.type === 'speaker_duct') {
      const brush = createSolidBox(-0.024, 0.024, -0.018, 0.018, 0.009, 0.014, darkPortMat, false);
      g.add(brush);
    } else {
      // Socket wells
      const count = Math.max(1, Math.round(w / 0.075));
      for (let i = 0; i < count; i++) {
        const cx = -w * 0.5 + (w / count) * (i + 0.5);
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.013, 16), darkPortMat);
        well.rotation.x = Math.PI / 2;
        well.position.set(cx, 0, 0.006);
        g.add(well);
      }
    }

    g.traverse((c) => {
      if (c.isMesh) {
        c.userData = { interactiveType: 'info', label: el.label };
        interactives.push(c);
      }
    });
    root.add(g);
  }

  // =========================================================================
  // 9. SOUTH BALCONY (2270 x 1885 mm) & ZAANDAM COURTYARD GARDEN DIORAMA
  // =========================================================================
  const bal = ROOMS.balkon.bounds;
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9b9d9a, roughness: 0.85 });
  // Balcony concrete slab with anti-slip surface & drip edge
  root.add(createSolidBox(bal.xMin - 0.04, bal.xMax + 0.04, -0.22, -0.015, bal.zMin, bal.zMax + 0.04, concreteMat));
  // Mahoniebruin aluminum balustrade posts, top handrail (y = 1.05 m), and clear safety glass panels!
  const railY = 1.050;
  const postCoords = [
    [bal.xMin, bal.zMin + 0.03],
    [bal.xMin, bal.zMax],
    [(bal.xMin + bal.xMax) * 0.5, bal.zMax],
    [bal.xMax, bal.zMax],
    [bal.xMax, bal.zMin + 0.03],
  ];
  for (const [px, pz] of postCoords) {
    root.add(createSolidBox(px - 0.022, px + 0.022, -0.015, railY, pz - 0.022, pz + 0.022, mats.mahonieFrame));
  }
  // Top & bottom aluminum rails
  root.add(createSolidBox(bal.xMin - 0.025, bal.xMin + 0.025, railY - 0.04, railY, bal.zMin, bal.zMax + 0.025, mats.mahonieFrame));
  root.add(createSolidBox(bal.xMax - 0.025, bal.xMax + 0.025, railY - 0.04, railY, bal.zMin, bal.zMax + 0.025, mats.mahonieFrame));
  root.add(createSolidBox(bal.xMin - 0.025, bal.xMax + 0.025, railY - 0.04, railY, bal.zMax - 0.025, bal.zMax + 0.025, mats.mahonieFrame));
  // Clear safety glass balustrade sheets
  root.add(createSolidBox(bal.xMin - 0.005, bal.xMin + 0.005, 0.06, railY - 0.05, bal.zMin + 0.05, bal.zMax - 0.03, mats.clearArchitecturalGlass, false));
  root.add(createSolidBox(bal.xMax - 0.005, bal.xMax + 0.005, 0.06, railY - 0.05, bal.zMin + 0.05, bal.zMax - 0.03, mats.clearArchitecturalGlass, false));
  root.add(createSolidBox(bal.xMin + 0.03, bal.xMax - 0.03, 0.06, railY - 0.05, bal.zMax - 0.005, bal.zMax + 0.005, mats.clearArchitecturalGlass, false));

  // Exterior balcony wall sconce 'c' at 2200+
  const sconce = createSolidBox(0.88, 0.98, 2.12, 2.28, 4.93, 5.02, mats.matteBlackMetal);
  root.add(sconce);

  // Exterior ZAAM Courtyard & Zaandam Neighborhood Context (4th-floor perspective at +12.0 m above courtyard!)
  const envGroup = new THREE.Group();
  envGroup.name = 'ZAAM_Exterior_Courtyard_Context';
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x5c7a49, roughness: 0.95 });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc5beb2, roughness: 0.9 });
  const canopyMat1 = new THREE.MeshStandardMaterial({ color: 0x4f733d, roughness: 0.88 });
  const canopyMat2 = new THREE.MeshStandardMaterial({ color: 0x678a4e, roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.92 });
  const neighborBrick1 = new THREE.MeshStandardMaterial({ color: 0xc8b59e, roughness: 0.88 }); // De Zagerij / Blok B3 cream-sand
  const neighborBrick2 = new THREE.MeshStandardMaterial({ color: 0x7c7e80, roughness: 0.88 }); // Blok B2 grey

  // Courtyard daktuin ground at y = -10.5 m (since B72 is at +12.0 m and daktuin is at +1.5 m!)
  envGroup.add(createSolidBox(-45, 55, -10.7, -10.5, -35, 65, grassMat, false));
  envGroup.add(createSolidBox(-15, 35, -10.48, -10.45, 10, 16, pathMat, false));
  // Blok B1 lower floors directly beneath B72 so looking down over balcony glass shows real brick facade!
  envGroup.add(createSolidBox(-0.28, 7.83, -10.5, -0.30, -2.98, 4.93, mats.blokB1Brick, false));
  // Neighboring Blok B2 continuation to the East
  envGroup.add(createSolidBox(7.83, 24.0, -10.5, 2.85, -2.98, 5.20, neighborBrick2, false));
  // Across the courtyard South (De Zagerij & Stadshof buildings ~26 m away, preserving open Zaandam sky!)
  envGroup.add(createSolidBox(-14, 10, -10.5, 1.5, 28, 38, neighborBrick1, false));
  envGroup.add(createSolidBox(13, 34, -10.5, 3.8, 30, 41, neighborBrick1, false));
  // West park / Mauritsstraat trees & low silhouettes
  const treeCoords = [
    [-8.5, 8.0, 9.5], [-12.0, 2.0, 10.5], [-7.5, -5.0, 8.8],
    [2.5, 17.5, 10.2], [9.5, 19.5, 11.0], [17.0, 16.0, 9.6], [-4.0, 20.0, 9.8],
  ];
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, th] = treeCoords[i];
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, th, 8), trunkMat);
    trunk.position.set(tx, -10.5 + th * 0.5, tz);
    envGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + (i % 3) * 0.6, 1), i % 2 === 0 ? canopyMat1 : canopyMat2);
    crown.position.set(tx, -10.5 + th + 1.1, tz);
    envGroup.add(crown);
  }
  root.add(envGroup);

  return {
    root,
    ceilingGroup,
    interactives,
    animatedDoors,
    solarScreens,
    balconyDoorLeafGroup,
    toggleDoor(doorId) {
      const entry = animatedDoors.get(doorId);
      if (!entry) return false;
      entry.isOpen = !entry.isOpen;
      entry.targetAngle = entry.isOpen ? entry.openAngle : 0;
      return entry.isOpen;
    },
    getOpenDoorSet() {
      const s = new Set();
      for (const [id, entry] of animatedDoors.entries()) {
        if (entry.isOpen) s.add(id);
      }
      return s;
    },
    setSolarScreenDrop(fraction) {
      const f = Math.max(0, Math.min(1, fraction));
      for (const sc of Object.values(solarScreens)) {
        sc.cloth.visible = f > 0.01;
        sc.cloth.scale.y = Math.max(0.01, f);
        sc.bar.position.y = sc.topAnchorY - sc.maxDrop * f;
      }
    },
    updateAnimations(dt) {
      const speed = Math.min(1, dt * 8.5);
      for (const entry of animatedDoors.values()) {
        if (Math.abs(entry.targetAngle - entry.currentAngle) > 0.001) {
          entry.currentAngle += (entry.targetAngle - entry.currentAngle) * speed;
          entry.pivot.rotation.y = entry.currentAngle;
        }
      }
    },
  };
}
