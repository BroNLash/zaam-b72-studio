/**
 * ZAAM "De Werf" (Blok B1, 4th Floor / Top Floor) — Bouwnummer B72
 * Canonical As-Built Millimeter BIM Schema (1.0 unit = 1.0 meter)
 *
 * Coordinate convention:
 *   Origin (0, 0, 0) = Interior North-West floor corner of Woonkamer / Keuken
 *   +X = East  (right on blueprint)
 *   +Y = Up    (y = 0.000 finished floor -> y = 2.600 ceiling)
 *   +Z = South (down on blueprint toward SSE courtyard balcony)
 *
 * Reconciled from:
 *   - BOT BOUW TYP-B06b, PLA-B-04, GEV-B-01/02, DRS-B-01
 *   - Signed Meerwerk Opdrachtbevestiging + Tekening (26-06-2025)
 *   - Signed Binnendeuren Order (09-04-2025): 2315 mm transom-less steel frames, CONNECTION G4 glass door
 *   - Signed Sanitair & Tegelwerk Orders (24-02-2025 & 14-04-2025): Heldergrijs 45x45 / 30x60 full-height, Square 120 Nebraska Eiken
 *   - Bruynzeel Keuken Tekening (28-03-2025) + Ceiling-High Upgrade Order 15532688 (03-10-2026)
 *   - Hoogland Vloeren Order V26000970 (22-10-2026): Bodiax Tuna 330 Legian 762x152.4 mm XL Herringbone + 90x12 mm RAL 9010 plinths
 */

export const B72_META = {
  project: 'ZAAM — De Werf (Blok B1)',
  city: 'Zaandam, Netherlands',
  latitude: 52.442,
  longitude: 4.814,
  southBalconyAzimuthDeg: 158, // SSE courtyard garden orientation
  westWindowAzimuthDeg: 248,   // WSW golden-hour sunset orientation
  bouwnummer: 'B72',
  type: 'Type B6b',
  floorLevel: 4, // 4e verdieping (top floor of Blok B1, +12.000 m)
  ceilingHeight: 2.600,
  gboAreaM2: 48.1,
  balconyAreaM2: 3.9,
  pvcNetAreaM2: 41.05,
  plinthHeight: 0.090,
  plinthThickness: 0.012,
  plinthAcousticGap: 0.002,
  interiorDoorHeight: 2.315, // Upgraded transom-less ceiling-tall steel frames
  exteriorFrameHex: '#4A2C23', // Blok B1 Mahoniebruin (~RAL 8016)
  exteriorBrickHex: '#B85D3B', // Blok B1 Oranje/rood genuanceerd wf50
};

/**
 * Exact Room Definitions (interior clear bounds in meters)
 */
export const ROOMS = {
  woonkamer_keuken: {
    id: 'woonkamer_keuken',
    label: 'Woonkamer / Keuken',
    blueprintAreaM2: 20.8,
    floorType: 'bodiax_herringbone',
    // Main rectangle 4.600 x 4.650 minus NE hallway step-in (x: 3.480..4.600, z: 0.000..0.500)
    bounds: { xMin: 0.000, xMax: 4.600, zMin: 0.000, zMax: 4.650 },
    excludedAlcove: { xMin: 3.480, xMax: 4.600, zMin: 0.000, zMax: 0.500 },
    spawn: { x: 3.90, y: 1.70, z: 1.45, yawDeg: 135 },
    kitchenSpawn: { x: 1.95, y: 1.70, z: 1.05, yawDeg: 180 },
    livingSpawn: { x: 2.45, y: 1.70, z: 3.55, yawDeg: 180 },
  },
  slaapkamer: {
    id: 'slaapkamer',
    label: 'Slaapkamer',
    blueprintAreaM2: 12.0,
    floorType: 'bodiax_herringbone',
    bounds: { xMin: 4.700, xMax: 7.580, zMin: 0.500, zMax: 4.650 }, // 2.880 x 4.150 = 11.952 m2
    wardrobeNiche: { xMin: 5.660, xMax: 7.560, zMin: 0.500, zMax: 1.120 }, // ~1.90 x 0.60 m North-wall niche
    spawn: { x: 5.35, y: 1.70, z: 1.35, yawDeg: 180 },
  },
  hal: {
    id: 'hal',
    label: 'Entree / Hal',
    blueprintAreaM2: 5.8,
    floorType: 'bodiax_herringbone',
    foyerBounds: { xMin: 3.550, xMax: 4.860, zMin: -2.780, zMax: -0.800 }, // 1.310 x 1.980
    mainBounds: { xMin: 3.550, xMax: 5.850, zMin: -0.800, zMax: 0.400 },   // 2.300 x 1.200
    spawn: { x: 4.20, y: 1.70, z: -2.15, yawDeg: 180 },
  },
  badkamer: {
    id: 'badkamer',
    label: 'Badkamer',
    blueprintAreaM2: 3.4,
    floorType: 'tile_heldergrijs_45',
    wallTileToCeiling: true,
    bounds: { xMin: 2.160, xMax: 3.450, zMin: -2.750, zMax: -0.100 }, // 1.290 x 2.650 = 3.419 m2
    showerZone: { xMin: 2.160, xMax: 3.450, zMin: -2.750, zMax: -1.800 }, // 1.290 x 0.950 recessed 20x20 tile zone
    spawn: { x: 3.00, y: 1.70, z: -1.35, yawDeg: 0 },
  },
  toilet: {
    id: 'toilet',
    label: 'Toilet',
    blueprintAreaM2: 1.1,
    floorType: 'tile_heldergrijs_45',
    wallTileToCeiling: true, // Extra order 41.0003 (14-04-2025): 30x60 Heldergrijs to 2.60m ceiling
    bounds: { xMin: 4.930, xMax: 5.850, zMin: -2.780, zMax: -1.580 }, // 0.920 x 1.200 = 1.104 m2
    spawn: { x: 5.39, y: 1.70, z: -1.78, yawDeg: 0 },
  },
  meterkast: {
    id: 'meterkast',
    label: 'Meterkast (MK-156)',
    blueprintAreaM2: 0.6,
    floorType: 'raw_concrete',
    bounds: { xMin: 4.930, xMax: 5.850, zMin: -1.510, zMax: -0.800 },
  },
  techniekruimte: {
    id: 'techniekruimte',
    label: 'Techniekruimte',
    blueprintAreaM2: 4.0,
    floorType: 'bodiax_herringbone',
    bounds: { xMin: 5.950, xMax: 7.580, zMin: -2.080, zMax: 0.400 }, // 1.630 x 2.480 = 4.042 m2
    spawn: { x: 6.45, y: 1.70, z: -0.35, yawDeg: 0 },
  },
  balkon: {
    id: 'balkon',
    label: 'Balkon (Zuid / Hofzijde)',
    blueprintAreaM2: 3.9,
    floorType: 'prefab_concrete',
    bounds: { xMin: 1.150, xMax: 3.420, zMin: 4.930, zMax: 6.815 }, // 2.270 x 1.885
    spawn: { x: 2.28, y: 1.70, z: 5.95, yawDeg: 0 },
  },
};

/**
 * Signed Doors Specification (Bestelling 09-04-2025, Order 80.20.900)
 * All 5 interior doors: 2315 mm tall white steel rebated frames WITHOUT transoms (Staal, zonder bovenlicht)
 */
export const DOORS = [
  {
    id: 'door_entree',
    label: 'Voordeur (Entree B72)',
    model: 'HPL Grijsbruin (Spion)',
    wallAxis: 'x', // lies along North foyer wall z = -2.780
    x: 4.200,      // center x (width 0.930: 3.735..4.665)
    z: -2.780,
    width: 0.930,
    height: 2.315,
    hingeSide: 'east', // x = 4.665, swings inward (+Z) toward East foyer wall
    swingDir: 1,
    hasTransom: false,
    isGlassDoor: false,
    colorHex: '#5A524C',
    frameColorHex: '#5A524C',
    defaultOpen: false,
  },
  {
    id: 'door_woonkamer',
    label: 'Hal → Woonkamer/Keuken',
    model: 'CONNECTION G4 Glasdeur (EBC White Lion, 4x blank glas)',
    wallAxis: 'x', // lies on z = 0.450 wall (between Hal z=0.400 and Woonkamer alcove z=0.500)
    x: 4.040,      // 3.575..4.505
    z: 0.450,
    width: 0.930,
    height: 2.315,
    hingeSide: 'east', // x = 4.505, swings inward (+Z) into Woonkamer against East wall
    swingDir: 1,
    hasTransom: false,
    isGlassDoor: true,
    glassPanes: 4,
    handleType: 'Bonn rozet RVS (loopslot)',
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: true,
  },
  {
    id: 'door_slaapkamer',
    label: 'Hal → Slaapkamer',
    model: 'EBC Tubespaan (EBC White Lion)',
    wallAxis: 'x', // lies on z = 0.450 wall
    x: 5.215,      // 4.750..5.680
    z: 0.450,
    width: 0.930,
    height: 2.315,
    hingeSide: 'west', // x = 4.750, swings inward (+Z) into Slaapkamer against West partition wall
    swingDir: 1,
    hasTransom: false,
    isGlassDoor: false,
    handleType: 'Bonn rozet RVS (loopslot)',
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: false,
  },
  {
    id: 'door_badkamer',
    label: 'Hal → Badkamer',
    model: 'EBC Tubespaan (EBC White Lion)',
    wallAxis: 'z', // lies on x = 3.500 wall (between Badkamer x=3.450 and Hal x=3.550)
    x: 3.500,
    z: -1.320,     // -1.760..-0.880 (just South of -1.800 shower boundary!)
    width: 0.880,
    height: 2.315,
    hingeSide: 'south', // swings outward (+X) into Hal
    swingDir: 1,
    hasTransom: false,
    isGlassDoor: false,
    handleType: 'Bonn rozet RVS (vrijbezetslot)',
    threshold: 'Hardsteen',
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: false,
  },
  {
    id: 'door_toilet',
    label: 'Hal → Toilet',
    model: 'EBC Tubespaan (EBC White Lion)',
    wallAxis: 'z', // lies on x = 4.895 wall (between Hal foyer x=4.860 and Toilet x=4.930)
    x: 4.895,
    z: -2.020,     // -2.440..-1.600
    width: 0.840,
    height: 2.315,
    hingeSide: 'north', // swings outward (-X) into Hal foyer
    swingDir: -1,
    hasTransom: false,
    isGlassDoor: false,
    handleType: 'Bonn rozet RVS (vrijbezetslot)',
    threshold: 'Hardsteen',
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: false,
  },
  {
    id: 'door_techniek',
    label: 'Hal → Techniekruimte',
    model: 'EBC Tubespaan (EBC White Lion)',
    wallAxis: 'z', // lies on x = 5.900 wall (between Hal x=5.850 and Techniek x=5.950)
    x: 5.900,
    z: -0.250,     // -0.690..0.190
    width: 0.880,
    height: 2.315,
    hingeSide: 'south', // swings outward (-X) into Hal
    swingDir: -1,
    hasTransom: false,
    isGlassDoor: false,
    handleType: 'Bonn rozet RVS (loopslot)',
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: false,
  },
  {
    id: 'door_meterkast',
    label: 'Meterkast (MK-156)',
    model: 'Standaard MK-deur met 2 ventilatieroosters',
    wallAxis: 'x',
    x: 5.390,
    z: -0.800,
    width: 0.780,
    height: 2.115,
    hingeSide: 'west',
    swingDir: 1,
    hasTransom: true, // Opaque white panel above standard meterkast door
    isGlassDoor: false,
    hasVents: true,
    colorHex: '#F4F4F1',
    frameColorHex: '#F6F6F3',
    defaultOpen: false,
  },
  {
    id: 'door_balkon',
    label: 'Balkondeur (Zuidgevel)',
    model: 'Aluminium Mahoniebruin HR++ Glasdeur',
    wallAxis: 'x',
    x: 1.625,      // 1.150..2.100 (left leaf of 2.270m balcony glazing)
    z: 4.790,
    width: 0.950,
    height: 2.380,
    hingeSide: 'west', // swings outward (+Z) onto Balcony
    swingDir: 1,
    hasTransom: false,
    isGlassDoor: true,
    glassPanes: 1,
    colorHex: '#4A2C23',
    frameColorHex: '#4A2C23',
    defaultOpen: false,
  },
];

/**
 * Exterior Glazing & Motorized Solar Screens (20.10.10: 2x Type B on South facade)
 */
export const WINDOWS = [
  {
    id: 'win_keuken_west',
    label: 'Keukenraam Westgevel (BOT BOUW 1147+vl.)',
    wall: 'west',
    x: -0.140,
    zMin: 0.625,
    zMax: 1.475, // 850 mm wide, centered at z = 1.050 inside the 900 mm kitchen aisle
    sillY: 1.147,
    headY: 2.050, // compact square proportion per GEV-B-02
    hasStoneSill: true,
    hasSolarScreen: false,
  },
  {
    id: 'win_woonkamer_zuid',
    label: 'Woonkamer pui Zuidgevel + Balkondeur',
    wall: 'south',
    xMin: 1.150,
    xMax: 3.420, // 2270 mm total assembly (1.150..2.100 door + 2.100..3.420 fixed pane)
    fixedPaneXMin: 2.100,
    fixedPaneXMax: 3.420,
    z: 4.790,
    sillY: 0.020,
    headY: 2.400,
    hasStoneSill: false,
    hasTrickleVent: true,
    hasSolarScreen: true, // Signed Meerwerk 20.10.10 Screen #1
    screenId: 'screen_living',
  },
  {
    id: 'win_slaapkamer_zuid',
    label: 'Slaapkamer panoramaraam Zuidgevel (147+vl.)',
    wall: 'south',
    xMin: 5.060,
    xMax: 7.210, // 2150 mm wide (left 750 mm mullion w/ draai-kiep + right 1400 mm fixed glass)
    mullionX: 5.810,
    transomY: 1.100,
    z: 4.790,
    sillY: 0.147,
    headY: 2.400,
    hasStoneSill: true,
    hasTrickleVent: true,
    hasSolarScreen: true, // Signed Meerwerk 20.10.10 Screen #2
    screenId: 'screen_bedroom',
  },
];

/**
 * Reconciled Bruynzeel Kitchen Specification
 * Order 15532688 (03-10-2026 Ceiling-High Upgrade) + Technical Drawing BLI-270325 (28-03-2025)
 */
export const KITCHEN_SPEC = {
  series: 'Bruynzeel Luxe 780 — Atlas Laser Greeploos / Tip-on',
  frontColorName: 'Kristalgrijs',
  frontHex: '#DCDEDC',
  worktopName: 'Composiet Raven Gepolijst (30 mm VX3 Verstek)',
  worktopHex: '#1C1D1F',
  plinthHeight: 0.100,
  baseCorpusHeight: 0.845,
  worktopThickness: 0.030,
  worktopHeight: 0.975, // 100 + 845 + 30 = 975 mm
  tallCorpusHeight: 2.080,
  opzetkastHeight: 0.390,
  totalTallHeight: 2.570, // 100 + 2080 + 390 = 2570 mm (30 mm shadow reveal below 2600 mm ceiling)
  upperCabinetHeight: 1.040, // mounted from y = 1.530 to y = 2.570 (555 mm backsplash height)
  upperCabinetBottomY: 1.530,
  upperCabinetDepth: 0.340,
  backWallTotalWidth: 3.480, // 34 + 600 + 600 + 600 + 600 + 400 + 30 + 600 + 16 = 3480 mm
  backWallDepth: 0.600,
  aisleClearWidth: 0.900,    // z = 0.600 to z = 1.500 (centered on West window z = 0.625..1.475)
  backWallModules: [
    { pos: 350, type: 'filler', label: 'Passtrook links', width: 0.034, height: 2.570, depth: 0.576 },
    { pos: 400, type: 'tall_oven', label: 'Apparatenkast + Pelgrim OM540ZWA (45cm)', width: 0.600, height: 2.570, depth: 0.576, ovenBottomY: 1.080, ovenHeight: 0.455 },
    { pos: 500, type: 'base_dw', label: 'Vaatwasser Pelgrim GVWC391XL', width: 0.600, height: 0.945, depth: 0.566 },
    { pos: 550, type: 'base_sink', label: 'Spoelkast + Franke MRG 210 Black + Quooker Flex Round Zwart', width: 0.600, height: 0.945, depth: 0.566 },
    { pos: 600, type: 'base_pantry', label: 'Voorraadkast (3 interne laden)', width: 0.600, height: 0.945, depth: 0.566 },
    { pos: 650, type: 'tall_pantry', label: 'Hoge voorraadkast (40cm + opzetkast)', width: 0.400, height: 2.570, depth: 0.576 },
    { pos: 2500, type: 'vertical_grip', label: 'Verticale Greeplijst Type C', width: 0.030, height: 2.570, depth: 0.566 },
    { pos: 700, type: 'tall_fridge', label: 'Hoge kast + Pelgrim PCS51178N Koelvries (178cm)', width: 0.600, height: 2.570, depth: 0.566 },
    { pos: 750, type: 'end_panel', label: 'Zijpaneel Kristalgrijs met zwarte manchet', width: 0.016, height: 2.570, depth: 0.598 },
  ],
  peninsula: {
    zStart: 1.500, // 0.600 back counter + 0.900 aisle
    zEnd: 2.454,   // 0.954 m deep -> leaves 4.650 - 2.454 = 2.196 m South living lounge depth!
    xStart: 0.000,
    xEnd: 2.466,   // 2466 mm long -> leaves 4.600 - 2.466 = 2.134 m wide walkthrough passage!
    length: 2.466,
    depth: 0.954,
    height: 0.975,
    hobCenterFromWest: 0.850, // 50 filler + 400 drawer + half of 800 kookplaatkast = 850 mm
    hobWidth: 0.600,
    hobDepth: 0.520,
    southStorageWidth: 1.250, // 50 filler + 1200 Tip-On shallow storage (0.340 m deep)
    kneeSpaceWidth: 1.200,      // East 4-seat bar section (x = 1.266 .. 2.466)
    spineWidth: 0.352,          // Centered structural & wine-cooler spine (z = 1.801 .. 2.153)
    barOverhangEachSide: 0.301, // Symmetrical ~30 cm knee overhang on BOTH Living (+Z) and Kitchen (-Z) sides
    wineCoolerWidth: 0.300,     // Slim 30 cm undercounter black-glass wine cooler facing East (+X)
    barstoolCount: 4,           // 2 on Living Room side + 2 on Kitchen side
  },
};

/**
 * Signed As-Built Bathroom & Toilet Spec (24-02-2025 & 14-04-2025)
 */
export const WETROOMS_ASBUILT = {
  tileSeries: 'Bot Bouw Design — Beton-Ciré Heldergrijs',
  floorTileSizeM: 0.450,
  showerTileSizeM: 0.200,
  wallTileWidthM: 0.600,  // Horizontal (liggend) 30x60 cm non-staggered blokverband
  wallTileHeightM: 0.300,
  tileAlbedoHex: '#BFC3C6',
  floorGroutHex: '#8E9296', // Grijs
  wallGroutHex: '#AEB2B6',  // Zilvergrijs
  cornerProfile: 'Geschuurd RVS',
  thresholdMaterial: 'Hardsteen',
  bathroom: {
    vanityModel: 'Badkamermeubel Square 120cm (2 kranen)',
    vanityWidth: 1.200,
    vanityDepth: 0.460,
    vanityHeight: 0.560,
    vanityTopY: 0.880,
    vanityFinish: 'Nebraska Eiken',
    vanityWoodHex: '#8B7762',
    tapsModel: '2x Grohe Cosmopolitan (Chroom)',
    mirrorModel: 'Spiegelkast Square 120cm met LED opbouwverlichting',
    mirrorWidth: 1.200,
    mirrorHeight: 0.720,
    mirrorDepth: 0.140,
    mirrorBottomY: 1.180,
    showerModel: 'Hansgrohe Rainshower Crometta 240 incl. thermostaatkraan & handdouche',
    rainheadDiameter: 0.240,
  },
  toilet: {
    wcModel: 'Villeroy & Boch Architectura Design wandcloset + drukknop wit',
    fonteinModel: 'Villeroy & Boch Architectura fontein + Grohe Universal kraan',
    tiledToCeiling: true,
  },
};

/**
 * B Bright "Bed Craft" & Matching "Nachtkast Craft 2 laden" Specification
 * Source: Bed_Craft_bed.pdf (Beter Bed — Art. 1064887 & Art. 1064886, Maat: 140 x 200 cm, Kleur: eiken)
 */
export const BED_CRAFT_SPEC = {
  brand: 'B Bright',
  model: 'Bed Craft',
  articleNumber: '1064887',
  style: 'Industrieel',
  frameMaterial: 'Spaanplaat melamine (wild eiken)',
  legMaterial: 'Metaal, zwart (U-sledepoot)',
  selectedMattressWidthM: 1.400,
  mattressLengthM: 2.000,
  availableWidthsCm: [140, 160, 180],
  frameWidthAddM: 0.090,        // 140 -> 149 cm, 160 -> 169 cm, 180 -> 189 cm
  frameLengthAddM: 0.080,       // 200 -> 208 cm
  outerWidthM: 1.490,           // Buitenmaat breedte bij 140x200
  outerLengthM: 2.080,          // Buitenmaat lengte bij alle maten
  railTopHeightM: 0.480,        // Instaphoogte: 48 cm (Comforthoogte: Ja)
  sledHeightM: 0.200,           // Zwart stalen U-sledepoot hoogte (20 cm)
  railPanelHeightM: 0.280,      // Eiken zijden & hoge voorkant (20..48 cm = 28 cm)
  headboardHeightM: 0.970,      // Hoogte hoofdbord: 97 cm
  headboardThicknessM: 0.040,   // Vlak rustiek eiken hoofdbord (40 mm)
  footboardThicknessM: 0.040,   // Hoge voorkant (40 mm)
  sideRailThicknessM: 0.045,    // (149 - 140) / 2 = 45 mm per zijde
  sledBarWidthM: 0.058,         // 58 mm breed platstalen profiel
  sledBarThicknessM: 0.014,     // 14 mm dik staal
  finishHex: '#B07E4C',
  legHex: '#1A1B1D',
  nightstand: {
    model: 'Nachtkast Craft 2 laden',
    articleNumber: '1064886',
    widthM: 0.400,              // 40 cm breed
    heightM: 0.480,             // 48 cm hoog (exact vlak met 48 cm bedrand!)
    depthM: 0.430,              // 43 cm diep
    sledHeightM: 0.215,         // Zwart metalen U-sledepoten links/rechts
    drawerCount: 2,
  },
};

/**
 * Signed 26-06-2025 Meerwerk Electrical, Data, Home-Theater & Control Landmarks
 */
export const ASBUILT_ELECTRICAL = [
  // Kitchen backsplash & West peninsula sockets (1050+vl)
  { id: 'wcd_keuken_02', room: 'woonkamer_keuken', type: 'double_wcd', x: 0.800, y: 1.050, z: 0.004, normal: [0, 0, 1], label: 'Dubbele WCD aanrecht links (1050+)' },
  { id: 'wcd_keuken_03', room: 'woonkamer_keuken', type: 'double_wcd', x: 2.300, y: 1.050, z: 0.004, normal: [0, 0, 1], label: 'Dubbele WCD aanrecht rechts (1050+)' },
  { id: 'wcd_eiland_west', room: 'woonkamer_keuken', type: 'double_wcd', x: 0.004, y: 1.050, z: 1.750, normal: [1, 0, 0], code: '30.36.10-B', label: 'Verplaatste dubbele WCD schiereiland (1050+)' },

  // Living Room West Wall — Wall-Mounted TV Hub (950 mm from South wall = z 3.700)
  { id: 'tv_duct_top', room: 'woonkamer_keuken', type: 'cable_duct', x: 0.004, y: 0.900, z: 3.700, normal: [1, 0, 0], code: '30.34.40-B (a2)', distFromSouth: 0.950, label: 'TV kabelgoot a2 (900+vl, 95cm uit zuidgevel)' },
  { id: 'tv_duct_bot', room: 'woonkamer_keuken', type: 'cable_duct', x: 0.004, y: 0.300, z: 3.700, normal: [1, 0, 0], code: '30.34.40-B (a1)', distFromSouth: 0.950, label: 'TV kabelgoot a1 + 3x Dubbele WCD + 3x Cat-6 (300+vl)' },
  { id: 'tv_wcd_bank', room: 'woonkamer_keuken', type: 'triple_double_wcd_cat6', x: 0.004, y: 0.300, z: 3.920, normal: [1, 0, 0], code: '30.34.20-B / 30.34.70-B', label: '3x Dubbele WCD + 3x Cat-6 TV-wand' },

  // Living Room East Wall — 180 cm Sofa Rear Surround Speakers (200 mm & 2000 mm from South wall, 1250+vl)
  { id: 'surround_south_top', room: 'woonkamer_keuken', type: 'speaker_duct', x: 4.596, y: 1.250, z: 4.450, normal: [-1, 0, 0], code: '30.34.40-A (b2)', distFromSouth: 0.200, label: 'Surround speaker leiding b2 (1250+vl, 20cm uit zuidgevel)' },
  { id: 'surround_south_wcd', room: 'woonkamer_keuken', type: 'double_wcd', x: 4.596, y: 0.300, z: 4.450, normal: [-1, 0, 0], code: 'b1', distFromSouth: 0.200, label: 'Dubbele WCD b1 onder surround speaker Zuid' },
  { id: 'surround_north_top', room: 'woonkamer_keuken', type: 'speaker_duct', x: 4.596, y: 1.250, z: 2.650, normal: [-1, 0, 0], code: '30.34.40-A (c2)', distFromSouth: 2.000, label: 'Surround speaker leiding c2 (1250+vl, 200cm uit zuidgevel)' },
  { id: 'surround_north_wcd', room: 'woonkamer_keuken', type: 'double_wcd', x: 4.596, y: 0.300, z: 2.650, normal: [-1, 0, 0], code: '30.36.10-A (c1)', distFromSouth: 2.000, label: 'Dubbele WCD c1 onder surround speaker Noord' },

  // Living Room Climate & Intercom Panel (1500+vl)
  { id: 'videofoon', room: 'woonkamer_keuken', type: 'videofoon', x: 4.596, y: 1.500, z: 1.620, normal: [-1, 0, 0], label: 'Videofoon binnenpost (1500+)' },
  { id: 'thermostaat_woon', room: 'woonkamer_keuken', type: 'thermostat', x: 4.596, y: 1.500, z: 1.780, normal: [-1, 0, 0], label: 'Thermostaat Th1 + CO2 opnemer (1500+)' },
  { id: 'switch_woon', room: 'woonkamer_keuken', type: 'switch_double', x: 4.596, y: 1.050, z: 1.620, normal: [-1, 0, 0], label: 'Lichtschakelaars a / b (1050+)' },

  // Bathroom Upgraded Double WCD (30.36.20-A, 1150+vl)
  { id: 'wcd_badkamer', room: 'badkamer', type: 'double_wcd', x: 2.300, y: 1.150, z: -0.104, normal: [0, 0, -1], code: '30.36.20-A', label: 'Dubbele WCD badkamer bij wastafelmeubel (1150+)' },

  // Bedroom East Wall — Bedside Double WCDs spaced 2200 mm apart
  { id: 'bed_wcd_south', room: 'slaapkamer', type: 'double_wcd', x: 7.576, y: 0.300, z: 4.150, normal: [-1, 0, 0], code: '30.34.20-B', distFromSouth: 0.500, label: 'Dubbele WCD bedzijde Zuid (50cm uit gevel)' },
  { id: 'bed_wcd_north', room: 'slaapkamer', type: 'double_wcd', x: 7.576, y: 0.300, z: 1.950, normal: [-1, 0, 0], code: 'standaard', distFromSouth: 2.700, label: 'Dubbele WCD bedzijde Noord (220cm tussenmaat)' },

  // Bedroom West Wall — Media / Desk Hub (2x Double WCD + 2x Cat-6)
  { id: 'slaap_media_hub', room: 'slaapkamer', type: 'double_wcd_cat6', x: 4.704, y: 0.300, z: 3.350, normal: [1, 0, 0], code: '30.32.70 / 30.34.20-A / 30.34.70-A', label: '2x Dubbele WCD + 2x Cat-6 slaapkamer Westwand' },
  { id: 'thermostaat_slaap', room: 'slaapkamer', type: 'thermostat', x: 5.750, y: 1.500, z: 0.504, normal: [0, 0, 1], label: 'Thermostaat Th2 slaapkamer (1500+)' },
];

/**
 * Compute exact net area of any room in m^2
 */
export function computeRoomAreaM2(roomId) {
  const r = ROOMS[roomId];
  if (!r) throw new Error(`Unknown room: ${roomId}`);
  if (roomId === 'hal') {
    const f = (r.foyerBounds.xMax - r.foyerBounds.xMin) * (r.foyerBounds.zMax - r.foyerBounds.zMin);
    const m = (r.mainBounds.xMax - r.mainBounds.xMin) * (r.mainBounds.zMax - r.mainBounds.zMin);
    return Number((f + m).toFixed(3));
  }
  const gross = (r.bounds.xMax - r.bounds.xMin) * (r.bounds.zMax - r.bounds.zMin);
  if (r.excludedAlcove) {
    const ex = (r.excludedAlcove.xMax - r.excludedAlcove.xMin) * (r.excludedAlcove.zMax - r.excludedAlcove.zMin);
    return Number((gross - ex).toFixed(3));
  }
  return Number(gross.toFixed(3));
}

/**
 * Build axis-aligned solid wall collider boxes { minX, maxX, minZ, maxZ, minY, maxY, id, doorId? }
 * Used both by the 3D shell builder and by the sliding capsule collision solver & unit tests.
 */
export function buildStructuralColliders(openDoorIds = new Set(['door_woonkamer'])) {
  const H = B72_META.ceilingHeight;
  const boxes = [];
  const addWall = (id, minX, maxX, minZ, maxZ, maxY = H, minY = 0) => {
    boxes.push({ id, minX, maxX, minZ, maxZ, minY, maxY });
  };

  // 1. Exterior West wall of Woonkamer (x: -0.28..0.00, z: -0.10..4.93)
  addWall('wall_west_ext', -0.280, 0.000, -0.100, 4.930);

  // 2. North wall behind Kitchen left of Badkamer (x: -0.28..2.16, z: -0.28..0.00)
  addWall('wall_north_kitchen_ext', -0.280, 2.160, -0.280, 0.000);

  // 3. West wall of Badkamer (x: 1.91..2.16, z: -2.95..-0.10)
  addWall('wall_badkamer_west', 1.910, 2.160, -2.950, -0.100);

  // 4. North exterior/corridor wall across Badkamer, Hal, Toilet, Techniek (z: -2.98..-2.75)
  // Split around Entree front door (x: 3.735..4.665)
  addWall('wall_north_corridor_L', 1.910, 3.735, -2.980, -2.750);
  addWall('wall_north_corridor_R', 4.665, 7.830, -2.980, -2.780);
  // Techniek North shaft block (x: 5.950..7.580, z: -2.780..-2.080)
  addWall('wall_techniek_shaft', 5.950, 7.580, -2.780, -2.080);

  // 5. East party wall (x: 7.580..7.830, z: -2.980..4.930)
  addWall('wall_east_party', 7.580, 7.830, -2.980, 4.930);

  // 6. South exterior facade wall (z: 4.650..4.930) split around Balcony door (x: 1.150..2.100)
  addWall('wall_south_L', -0.280, 1.150, 4.650, 4.930);
  // Under/fixed South glazing collider (x: 2.100..3.420 fixed window pane blocks walking!)
  addWall('wall_south_fixed_glass_living', 2.100, 3.420, 4.650, 4.930);
  addWall('wall_south_mid_pier', 3.420, 5.060, 4.650, 4.930);
  addWall('wall_south_bedroom_window_wall', 5.060, 7.830, 4.650, 4.930);

  // 7. Balcony concrete parapet / glass balustrade colliders (x: 1.150..3.420, z: 4.930..6.815)
  addWall('balcony_rail_west', 1.100, 1.180, 4.930, 6.850, 1.08);
  addWall('balcony_rail_east', 3.390, 3.470, 4.930, 6.850, 1.08);
  addWall('balcony_rail_south', 1.100, 3.470, 6.790, 6.870, 1.08);

  // 8. Interior wall between Badkamer & Kitchen (x: 2.160..3.550, z: -0.100..0.000)
  addWall('wall_badkamer_south', 2.160, 3.550, -0.100, 0.000);

  // 9. Interior step-down wall of Kitchen alcove (x: 3.480..3.550, z: 0.000..0.500)
  addWall('wall_kitchen_alcove_east', 3.480, 3.550, 0.000, 0.500);

  // 10. Interior wall between Badkamer & Hal (x: 3.450..3.550, z: -2.750..-0.100) split around door_badkamer (-1.760..-0.880)
  addWall('wall_bad_hal_N', 3.450, 3.550, -2.750, -1.760);
  addWall('wall_bad_hal_S', 3.450, 3.550, -0.880, -0.100);

  // 11. Toilet & Meterkast block (x: 4.860..5.950, z: -2.780..-0.800)
  // West wall of Toilet split around door_toilet (z: -2.440..-1.600)
  addWall('wall_toilet_W_N', 4.860, 4.930, -2.780, -2.440);
  addWall('wall_toilet_W_S', 4.860, 4.930, -1.600, -1.510);
  addWall('wall_toilet_MK_div', 4.860, 5.950, -1.580, -1.510);
  // Meterkast solid enclosure (kept closed by default)
  addWall('wall_meterkast_box', 4.860, 5.950, -1.510, -0.800);

  // 12. Interior wall between Hal & Techniekruimte (x: 5.850..5.950, z: -2.780..0.400) split around door_techniek (-0.690..0.190)
  addWall('wall_hal_tech_N', 5.850, 5.950, -2.780, -0.690);
  addWall('wall_hal_tech_S', 5.850, 5.950, 0.190, 0.400);

  // 13. Horizontal hall-to-living/bedroom wall (z: 0.400..0.500, x: 3.480..7.580)
  // Split around door_woonkamer (3.575..4.505) and door_slaapkamer (4.750..5.680)
  addWall('wall_hal_south_L', 3.480, 3.575, 0.400, 0.500);
  addWall('wall_hal_south_mid', 4.505, 4.750, 0.400, 0.500);
  addWall('wall_hal_south_R', 5.680, 7.580, 0.400, 0.500);

  // 14. Partition wall between Woonkamer & Slaapkamer (x: 4.600..4.700, z: 0.500..4.650)
  addWall('wall_woon_slaap_div', 4.600, 4.700, 0.500, 4.650);

  // 15. Closed door leaf colliders (when a door is NOT in openDoorIds, block passage!)
  for (const d of DOORS) {
    if (d.id === 'door_meterkast') continue; // already covered by meterkast box
    if (!openDoorIds.has(d.id)) {
      if (d.wallAxis === 'x') {
        addWall(`closed_${d.id}`, d.x - d.width / 2, d.x + d.width / 2, d.z - 0.05, d.z + 0.05, d.height);
      } else {
        addWall(`closed_${d.id}`, d.x - 0.05, d.x + 0.05, d.z - d.width / 2, d.z + d.width / 2, d.height);
      }
    }
  }

  // 16. Fixed Kitchen & Peninsula Colliders
  addWall('collider_kitchen_backwall', 0.000, KITCHEN_SPEC.backWallTotalWidth, 0.000, KITCHEN_SPEC.backWallDepth, KITCHEN_SPEC.totalTallHeight);
  addWall(
    'collider_kitchen_peninsula',
    KITCHEN_SPEC.peninsula.xStart,
    KITCHEN_SPEC.peninsula.xEnd,
    KITCHEN_SPEC.peninsula.zStart,
    KITCHEN_SPEC.peninsula.zEnd,
    KITCHEN_SPEC.peninsula.height
  );

  // 17. Techniekruimte East-Wall Laundry & Storage Wall Unit (1320 x 680 x 2500 mm)
  addWall('collider_techniek_laundry_unit', 6.900, 7.580, -0.930, 0.390, 2.500);

  return boxes;
}

/**
 * Pure 2D circle-vs-AABB sliding collision step for player movement & unit testing
 */
export function resolveCapsuleSlide2D(x, z, radius, colliders, eyeY = 1.70) {
  let cx = x;
  let cz = z;
  const playerFootY = 0.05;
  const playerHeadY = eyeY + 0.12;

  for (let iter = 0; iter < 3; iter++) {
    for (const b of colliders) {
      if (b.maxY <= playerFootY || b.minY >= playerHeadY) continue;
      const closestX = Math.max(b.minX, Math.min(cx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(cz, b.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-6) {
          const push = radius - dist;
          cx += (dx / dist) * push;
          cz += (dz / dist) * push;
        } else {
          // Center inside AABB: push out along minimum penetration axis
          const penL = Math.abs(cx - b.minX);
          const penR = Math.abs(b.maxX - cx);
          const penN = Math.abs(cz - b.minZ);
          const penS = Math.abs(b.maxZ - cz);
          const m = Math.min(penL, penR, penN, penS);
          if (m === penL) cx = b.minX - radius;
          else if (m === penR) cx = b.maxX + radius;
          else if (m === penN) cz = b.minZ - radius;
          else cz = b.maxZ + radius;
        }
      }
    }
  }
  return { x: cx, z: cz };
}
