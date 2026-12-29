import * as THREE from 'three';
import { B72MaterialLibrary } from './materials/pbr_library.js';
import { buildShellAndDoors } from './builders/shell_and_doors.js';
import { buildBruynzeelKitchen } from './builders/kitchen_bruynzeel.js';
import { buildAsBuiltWetRooms } from './builders/wetrooms_asbuilt.js';
import { buildFurnitureAndClosets } from './builders/furniture_and_closets.js';
import { setupLightingAndPostFX } from './engine/lighting_postfx.js';
import { setupPlayerAndControls } from './controls/fps_and_dollhouse.js';
import { setupStudioHUD } from './ui/studio_hud.js';

function bootstrap() {
  const container = document.getElementById('viewport-container');

  // 1. WebGL2 Physical Renderer with ACES Filmic Tone Mapping & Soft PCF Shadows
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true, // Enables crisp 1-click PNG snapshots
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // r188: PCFSoftShadowMap removed (PCF is now soft-filtered)
  container.appendChild(renderer.domElement);

  // 2. Scene & Human-Perspective Camera (65 deg architectural FOV, zero wide-angle distortion)
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.06, 120);

  // 3. Procedural PBR Material Library + Exact As-Built B72 Builders
  const mats = new B72MaterialLibrary();
  const shell = buildShellAndDoors(mats);
  const kitchen = buildBruynzeelKitchen(mats);
  const wetrooms = buildAsBuiltWetRooms(mats);
  const furniture = buildFurnitureAndClosets(mats, shell);

  scene.add(shell.root, kitchen.root, wetrooms.root, furniture.root);

  // 4. Astronomical Zaandam Daylight, Window Sky Portals & Post-Processing Pipeline
  const lighting = setupLightingAndPostFX(renderer, scene, camera);

  // Demand-driven render scheduler: renders smoothly at 60 FPS during movement/animations/UI tweaks,
  // and idles cleanly at 0% GPU/CPU when stationary so UI controls and screenshots respond instantaneously!
  let dirtyFrames = 8;
  function requestRender(frames = 4) {
    dirtyFrames = Math.max(dirtyFrames, frames);
  }

  // 5. First-Person Walkthrough, Dollhouse Cutaway & Studio HUD Wiring
  let hud = null;
  const controls = setupPlayerAndControls(
    camera,
    renderer.domElement,
    scene,
    shell,
    furniture,
    lighting.outlinePass,
    {
      getExtraInteractives: () => [...kitchen.interactives, ...wetrooms.interactives],
      onHoverLabel: (lbl) => {
        hud?.onHoverLabel(lbl);
        requestRender(2);
      },
      onToast: (msg) => {
        hud?.showToast(msg);
        requestRender(12);
      },
      onViewModeChange: (m) => {
        hud?.onViewModeChange(m);
        requestRender(12);
      },
      onToolChange: (t) => {
        hud?.onToolChange(t);
        requestRender(4);
      },
      onMeasureUpdate: (info) => {
        hud?.onMeasureUpdate(info);
        requestRender(6);
      },
      onSelectWallZone: (z) => {
        hud?.onSelectWallZone(z);
        requestRender(4);
      },
      onWallClick: (z, paintImmediately) => {
        hud?.onWallClick(z, paintImmediately);
        requestRender(6);
      },
      onSelectFurnitureItem: (id) => {
        hud?.onSelectFurnitureItem(id);
        requestRender(4);
      },
      onRoomChange: (key, name) => {
        hud?.highlightActiveRoom(key);
        hud?.showToast(name, 1800);
        requestRender(12);
      },
      onToggleStudioDrawer: () => hud?.toggleDrawer(),
    }
  );

  hud = setupStudioHUD({
    scene,
    renderer,
    mats,
    shell,
    kitchen,
    wetrooms,
    furniture,
    lighting,
    controls,
  });

  // Trigger render automatically on any UI interaction, keyboard movement, wheel zoom, or pointer drag
  for (const evt of ['keydown', 'keyup', 'input', 'change', 'click', 'wheel']) {
    window.addEventListener(evt, () => requestRender(10), { passive: true });
  }
  window.addEventListener('pointermove', (e) => {
    if (controls.player.isDraggingLook || controls.fpControls.isLocked || (controls.player.mode === 'dollhouse' && e.buttons !== 0)) {
      requestRender(4);
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    lighting.resize(w, h);
    requestRender(6);
  });

  window.__B72_STUDIO__ = {
    scene,
    camera,
    renderer,
    mats,
    shell,
    kitchen,
    wetrooms,
    furniture,
    lighting,
    controls,
    hud,
    requestRender,
  };

  // 6. Smart Demand-Driven 60 FPS Loop with Bathroom Mirror Zone-Culling & Minimap Diffing
  let lastTime = performance.now();
  let lastPoseHash = '';

  function hasActiveAnimation() {
    if (controls.player.keys.size > 0) return true;
    if (Math.hypot(controls.player.velX, controls.player.velZ) > 0.004) return true;
    if (Math.abs((controls.player.isCrouching ? controls.player.crouchEyeY : controls.player.standingEyeY) - controls.player.currentEyeY) > 0.003) return true;
    for (const d of shell.animatedDoors.values()) {
      if (Math.abs(d.targetAngle - d.currentAngle) > 0.002) return true;
    }
    return false;
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const active = hasActiveAnimation();
    if (!active && dirtyFrames <= 0) return;

    controls.update(dt);
    shell.updateAnimations(dt);

    // Only pay for planar bathroom mirror 2nd-pass render when camera can actually see into the Bathroom!
    if (wetrooms.mirrorReflector) {
      wetrooms.mirrorReflector.visible = camera.position.z < 0.45 && camera.position.x < 4.9;
    }

    const pose = controls.getPlayerPose();
    const poseHash = `${pose.x.toFixed(2)}_${pose.z.toFixed(2)}_${pose.yaw.toFixed(2)}_${dirtyFrames}`;
    if (poseHash !== lastPoseHash) {
      lastPoseHash = poseHash;
      hud.drawMinimap();
    }

    lighting.render();
    if (!active && dirtyFrames > 0) dirtyFrames--;
  }

  hud.drawMinimap();
  lighting.render();
  requestAnimationFrame(animate);
}

bootstrap();
