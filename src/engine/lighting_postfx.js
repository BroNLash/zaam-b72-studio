import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { B72_META } from '../bim/b72_asbuilt_schema.js';

/**
 * Subtle Architectural Micro-Contrast & Lens Vignette ShaderPass (preserves linear/sRGB output cleanly)
 */
const ArchVizGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.16 },
    uContrast: { value: 1.03 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uContrast;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette;
      vec3 col = (texel.rgb - 0.5) * uContrast + 0.5;
      gl_FragColor = vec4(max(col * vig, 0.0), texel.a);
    }
  `,
};

/**
 * Generate a realistic equirectangular architectural sky + Zaandam brick/courtyard bounce environment map for PMREM!
 */
function buildProceduralEnvTexture(skyTopHex, skyHorizonHex, groundBounceHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, skyTopHex);
  grad.addColorStop(0.48, skyHorizonHex);
  grad.addColorStop(0.52, '#C8C0B4');
  grad.addColorStop(1.0, groundBounceHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Zaandam (52.44° N) Solar Daylight Transport, Window RectAreaLight Sky Portals,
 * Room Ceiling 2700K LED Circuits, Solar-Screen Attenuation & Post-Processing Composer
 */
export function setupLightingAndPostFX(renderer, scene, camera) {
  RectAreaLightUniformsLib.init();

  const lightGroup = new THREE.Group();
  lightGroup.name = 'B72_Lighting_Rig';
  scene.add(lightGroup);

  // 1. Astronomical Directional Sun Light (oriented to B72's 158° SSE balcony = +Z, 248° WSW kitchen = -X!)
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 7.5;
  sunLight.shadow.camera.bottom = -7.5;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.018;
  sunLight.target.position.set(3.4, 0.8, 2.0);
  lightGroup.add(sunLight, sunLight.target);

  // Soft Hemisphere Sky/Herringbone Floor Bounce Light
  const hemiLight = new THREE.HemisphereLight(0xdce9f7, 0x9c866e, 0.55);
  hemiLight.position.set(3.5, 4.0, 1.5);
  lightGroup.add(hemiLight);

  // 2. Window Sky-Portal RectAreaLights (flooding realistic soft diffused daylight through B72's 3 windows!)
  // Portal 1: West Kitchen Square Window (x = 0.02, y = 1.60, z = 1.05, facing +X into kitchen aisle)
  const portalWest = new THREE.RectAreaLight(0xeef5ff, 3.2, 0.85, 0.90);
  portalWest.position.set(0.03, 1.60, 1.05);
  portalWest.lookAt(2.50, 1.40, 1.05);
  lightGroup.add(portalWest);

  // Portal 2: Living Room South Balcony Glazing (x = 2.28, y = 1.22, z = 4.62, facing -Z into living room)
  const portalLivingSouth = new THREE.RectAreaLight(0xf5f8ff, 3.4, 2.25, 2.35);
  portalLivingSouth.position.set(2.28, 1.22, 4.62);
  portalLivingSouth.lookAt(2.28, 1.15, 1.00);
  lightGroup.add(portalLivingSouth);

  // Portal 3: Bedroom South Panorama Window (x = 6.13, y = 1.28, z = 4.62, facing -Z into bedroom)
  const portalBedroomSouth = new THREE.RectAreaLight(0xf5f8ff, 3.1, 2.15, 2.25);
  portalBedroomSouth.position.set(6.13, 1.28, 4.62);
  portalBedroomSouth.lookAt(6.13, 1.15, 1.00);
  lightGroup.add(portalBedroomSouth);

  // 3. Interior 2700K Ceiling Luminaires & Fixtures (Centraaldozen a, b, d, Hal, Slaapkamer, Toilet, Techniek, Balkon c)
  const H = B72_META.ceilingHeight;
  const fixtureConfigs = [
    { id: 'ceil_hal', x: 4.20, y: H - 0.04, z: -0.95, maxInt: 1.35, dist: 5.0, style: 'flush' },
    { id: 'ceil_kitchen', x: 1.75, y: H - 0.04, z: 1.05, maxInt: 1.25, dist: 5.2, style: 'track' },
    { id: 'ceil_living', x: 2.85, y: H - 0.42, z: 3.55, maxInt: 1.65, dist: 6.2, style: 'pendant' },
    { id: 'ceil_bedroom', x: 6.15, y: H - 0.36, z: 2.75, maxInt: 1.35, dist: 5.8, style: 'pendant' },
    { id: 'ceil_bathroom', x: 2.80, y: H - 0.04, z: -1.45, maxInt: 1.30, dist: 4.2, style: 'flush', alwaysSome: true },
    { id: 'ceil_toilet', x: 5.39, y: H - 0.04, z: -2.10, maxInt: 1.05, dist: 3.2, style: 'flush', alwaysSome: true },
    { id: 'ceil_techniek', x: 6.75, y: H - 0.04, z: -0.85, maxInt: 1.10, dist: 4.0, style: 'flush', alwaysSome: true },
    { id: 'wall_balcony', x: 0.93, y: 2.15, z: 5.05, maxInt: 0.95, dist: 4.5, style: 'none' },
  ];

  const fixtureMatBody = new THREE.MeshStandardMaterial({ color: 0x232528, roughness: 0.4, metalness: 0.7 });
  const roomLights = [];

  for (const fc of fixtureConfigs) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff6e5,
      emissive: 0xffcb80,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    if (fc.style === 'flush') {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.032, 24), fixtureMatBody);
      housing.position.set(fc.x, H - 0.016, fc.z);
      lightGroup.add(housing);
      const diff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.035, 24), bulbMat);
      diff.position.set(fc.x, H - 0.018, fc.z);
      lightGroup.add(diff);
    } else if (fc.style === 'track') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.025, 0.035), fixtureMatBody);
      bar.position.set(fc.x, H - 0.014, fc.z);
      lightGroup.add(bar);
      for (const ox of [-0.38, 0, 0.38]) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 14), fixtureMatBody);
        sp.position.set(fc.x + ox, H - 0.055, fc.z);
        lightGroup.add(sp);
        const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.008, 14), bulbMat);
        ln.position.set(fc.x + ox, H - 0.092, fc.z);
        lightGroup.add(ln);
      }
    } else if (fc.style === 'pendant') {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, H - fc.y, 8), fixtureMatBody);
      cord.position.set(fc.x, (H + fc.y) * 0.5, fc.z);
      lightGroup.add(cord);
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 28, 1, true), bulbMat);
      tier1.material.side = THREE.DoubleSide;
      tier1.position.set(fc.x, fc.y + 0.04, fc.z);
      lightGroup.add(tier1);
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.09, 28), bulbMat);
      tier2.position.set(fc.x, fc.y - 0.02, fc.z);
      lightGroup.add(tier2);
    }

    const pt = new THREE.PointLight(0xffd79e, fc.maxInt * 0.35, fc.dist, 1.85);
    pt.position.set(fc.x, fc.y - 0.05, fc.z);
    lightGroup.add(pt);
    roomLights.push({ cfg: fc, light: pt, bulbMat });
  }

  // 4. PMREM Environment Map Generator
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envDay = pmrem.fromEquirectangular(buildProceduralEnvTexture('#5C8EC4', '#D7E6F4', '#9A856D')).texture;
  const envSunset = pmrem.fromEquirectangular(buildProceduralEnvTexture('#3D537D', '#F2A365', '#876B52')).texture;
  const envNight = pmrem.fromEquirectangular(buildProceduralEnvTexture('#0F1726', '#1D293D', '#3D342B')).texture;
  scene.environment = envDay;
  scene.environmentIntensity = 0.55;
  scene.background = new THREE.Color('#CBE0F5');

  // 5. Post-Processing Pipeline (EffectComposer: Render -> Outline -> UnrealBloom -> ArchVizGrade -> SMAA -> Output)
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const outlinePass = new OutlinePass(new THREE.Vector2(size.x, size.y), scene, camera);
  outlinePass.edgeStrength = 2.6;
  outlinePass.edgeGlow = 0.15;
  outlinePass.edgeThickness = 1.1;
  outlinePass.visibleEdgeColor.set('#F5D799');
  outlinePass.hiddenEdgeColor.set('#4A3F2B');
  composer.addPass(outlinePass);

  // Threshold sits in linear HDR space (pre tone-mapping): only true highlights (luminaires, sun specular,
  // sky through glazing) bloom — sunlit white walls and Kristalgrijs fronts must stay crisp, not hazy.
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.10, 0.32, 1.65);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(ArchVizGradeShader);
  composer.addPass(gradePass);

  const smaaPass = new SMAAPass();
  composer.addPass(smaaPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let timeHours = 14.5;
  let screenDropFraction = 0.0;
  let interiorLightsOverride = 'auto'; // 'auto' | 'on' | 'off'

  // Detect software WebGL (SwiftShader / llvmpipe) so headless & integrated devices never starve the UI thread
  let isSoftwareGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software/i.test(rendererStr)) {
      isSoftwareGL = true;
    }
  } catch (_) {}

  let qualityMode = isSoftwareGL ? 'balanced' : 'ultra';
  if (isSoftwareGL) {
    smaaPass.enabled = false;
    outlinePass.enabled = false;
    sunLight.shadow.mapSize.set(1024, 1024);
    renderer.setPixelRatio(1.0);
    composer.setPixelRatio(1.0);
  }

  function applySunAndLighting() {
    // Solar arc for Zaandam (52.44 N, summer/equinox representative arc so 07:30..20:30 gives useful design light!)
    // In B72 coordinates: +Z = 158° SSE (Balcony), -X = 248° WSW (Kitchen square window)
    const dayNorm = (timeHours - 13.5) / 7.5; // -1 at 06:00, 0 at 13:30 solar noon, +1 at 21:00
    const elevRad = Math.max(-0.25, Math.cos(dayNorm * Math.PI * 0.54) * 0.92);
    // True compass azimuth in degrees: 90 (morning East) -> 180 (noon South) -> 270 (evening West)
    const sunAzimuthDeg = 175 + dayNorm * 105;
    // Relative to B72 South Balcony (+Z = 158°): delta = sunAzimuthDeg - 158°
    // delta = 0° -> +Z (South Balcony); delta = +90° (248° WSW) -> -X (West Kitchen Window)!
    const relRad = THREE.MathUtils.degToRad(sunAzimuthDeg - B72_META.southBalconyAzimuthDeg);

    const dist = 18.0;
    const horiz = Math.cos(Math.max(0.06, elevRad)) * dist;
    const sx = 2.8 - Math.sin(relRad) * horiz;
    const sz = 2.2 + Math.cos(relRad) * horiz;
    const sy = Math.max(0.8, Math.sin(Math.max(0.05, elevRad)) * dist);
    sunLight.position.set(sx, sy, sz);

    const daylightFactor = THREE.MathUtils.clamp((elevRad + 0.05) / 0.65, 0, 1);
    const goldenFactor = daylightFactor > 0 ? Math.pow(1.0 - Math.min(1, Math.max(0, elevRad) / 0.55), 1.8) : 0;

    // Interpolate Sky, Sun Color & PMREM
    const noonSun = new THREE.Color('#FFF8EC');
    const goldSun = new THREE.Color('#FF9E52');
    sunLight.color.copy(noonSun).lerp(goldSun, goldenFactor);

    // Attenuate South sun & South window portals when the 2x South exterior solar screens are lowered!
    const southSunWeight = Math.max(0, Math.cos(relRad));
    const screenSunBlock = 1.0 - screenDropFraction * 0.78 * southSunWeight;
    const screenPortalBlock = 1.0 - screenDropFraction * 0.72;

    sunLight.intensity = daylightFactor * (3.1 - goldenFactor * 0.7) * screenSunBlock;
    hemiLight.intensity = 0.16 + daylightFactor * 0.52;

    // West portal bursts with warm golden light during late afternoon / WSW sunset!
    const westFacingSun = Math.max(0, Math.sin(relRad));
    portalWest.color.copy(new THREE.Color('#EBF3FF')).lerp(new THREE.Color('#FFB877'), goldenFactor * 0.85);
    portalWest.intensity = daylightFactor * (2.4 + westFacingSun * 2.4);

    portalLivingSouth.color.copy(new THREE.Color('#F2F7FF')).lerp(new THREE.Color('#FFD1A3'), goldenFactor * 0.65);
    portalLivingSouth.intensity = daylightFactor * (2.6 + southSunWeight * 1.4) * screenPortalBlock;
    portalBedroomSouth.color.copy(portalLivingSouth.color);
    portalBedroomSouth.intensity = daylightFactor * (2.4 + southSunWeight * 1.3) * screenPortalBlock;

    if (daylightFactor < 0.18) {
      scene.environment = envNight;
      scene.environmentIntensity = 0.25;
      scene.background.set('#101826');
    } else if (goldenFactor > 0.45) {
      scene.environment = envSunset;
      scene.environmentIntensity = 0.52;
      scene.background.set('#E5A97C');
    } else {
      scene.environment = envDay;
      scene.environmentIntensity = 0.60;
      scene.background.set('#C5DCF2');
    }

    // Interior 2700K artificial light level
    const autoLevel = THREE.MathUtils.clamp(1.12 - daylightFactor * 0.95, 0.15, 1.0);
    const roomLevel = interiorLightsOverride === 'on' ? 1.0
      : interiorLightsOverride === 'off' ? 0.0
      : autoLevel;

    for (const rl of roomLights) {
      const lvl = rl.cfg.alwaysSome && interiorLightsOverride === 'auto'
        ? Math.max(0.58, roomLevel)
        : roomLevel;
      rl.light.intensity = rl.cfg.maxInt * lvl;
      rl.bulbMat.emissiveIntensity = lvl > 0.03 ? 0.35 + lvl * 1.8 : 0.0;
    }
  }

  applySunAndLighting();

  return {
    composer,
    outlinePass,
    sunLight,
    setTimeOfDay(hours) {
      timeHours = Number(hours);
      applySunAndLighting();
    },
    getTimeOfDay() {
      return timeHours;
    },
    setScreenAttenuation(dropFraction) {
      screenDropFraction = dropFraction;
      applySunAndLighting();
    },
    setInteriorLightsMode(mode) {
      interiorLightsOverride = mode;
      applySunAndLighting();
    },
    getInteriorLightsMode() {
      return interiorLightsOverride;
    },
    setQuality(mode) {
      qualityMode = mode;
      if (mode === 'performance') {
        bloomPass.enabled = false;
        smaaPass.enabled = false;
        sunLight.castShadow = false;
        renderer.setPixelRatio(1.0);
      } else if (mode === 'balanced') {
        bloomPass.enabled = true;
        smaaPass.enabled = false;
        sunLight.castShadow = true;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      } else {
        bloomPass.enabled = true;
        smaaPass.enabled = true;
        sunLight.castShadow = true;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
      }
      composer.setPixelRatio(renderer.getPixelRatio());
    },
    getQuality() {
      return qualityMode;
    },
    resize(w, h) {
      composer.setSize(w, h);
      outlinePass.resolution.set(w, h);
      bloomPass.resolution.set(w, h);
    },
    render() {
      if (qualityMode === 'performance') {
        renderer.render(scene, camera);
      } else {
        composer.render();
      }
    },
  };
}
