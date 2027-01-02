import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ROOMS, buildStructuralColliders, resolveCapsuleSlide2D } from '../bim/b72_asbuilt_schema.js';

/**
 * First-Person Game Walkthrough + Architectural Dollhouse Cutaway + Interactive Raycaster + 3D Laser Tape Measure
 * Supports BOTH PointerLock mouse look AND click-drag / arrow-key look (seamless on desktop, trackpads, and automated browser checks!)
 */
export function setupPlayerAndControls(camera, domElement, scene, shell, furniture, outlinePass, callbacks) {
  const fpControls = new PointerLockControls(camera, domElement);
  const orbitControls = new OrbitControls(camera, domElement);
  orbitControls.enabled = false;
  orbitControls.enableDamping = true;
  orbitControls.dampingFactor = 0.08;
  orbitControls.maxPolarAngle = Math.PI * 0.46;
  orbitControls.minDistance = 2.0;
  orbitControls.maxDistance = 18.0;
  orbitControls.target.set(3.6, 0.8, 1.4);

  const player = {
    mode: 'fps',          // 'fps' | 'dollhouse'
    tool: 'interact',     // 'interact' | 'paint_pick' | 'measure'
    standingEyeY: 1.70,
    crouchEyeY: 1.05,
    isCrouching: false,
    currentEyeY: 1.70,
    radius: 0.23,
    velX: 0,
    velZ: 0,
    yaw: THREE.MathUtils.degToRad(210),
    pitch: -0.05,
    keys: new Set(),
    isDraggingLook: false,
    dragMovedPx: 0,
    lastPointerX: 0,
    lastPointerY: 0,
  };

  // Spawn inside Woonkamer/Keuken doorway looking across the Bruynzeel Wine-Cooler Kitchen & Living Balcony!
  function setCameraPose(x, y, z, yawDeg, pitchDeg = -4) {
    player.yaw = THREE.MathUtils.degToRad(yawDeg);
    player.pitch = THREE.MathUtils.degToRad(pitchDeg);
    player.currentEyeY = y;
    camera.position.set(x, y, z);
    applyEulerToCamera();
  }

  function applyEulerToCamera() {
    const euler = new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  }

  function syncEulerFromCamera() {
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    player.pitch = euler.x;
    player.yaw = euler.y;
  }

  setCameraPose(3.92, player.standingEyeY, 3.85, 35, -3);

  // =========================================================================
  // 3D LASER TAPE-MEASURE VISUALIZER ('M' key or Measure Tool button)
  // =========================================================================
  const measureGroup = new THREE.Group();
  measureGroup.name = 'Laser_Tape_Measure';
  scene.add(measureGroup);
  let measurePtA = null;
  let measurePtB = null;

  const dotGeom = new THREE.SphereGeometry(0.024, 16, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false });
  const dotA = new THREE.Mesh(dotGeom, dotMat);
  const dotB = new THREE.Mesh(dotGeom, dotMat);
  dotA.renderOrder = dotB.renderOrder = 999;
  dotA.visible = dotB.visible = false;
  measureGroup.add(dotA, dotB);

  const lineGeom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, depthTest: false });
  const measureLine = new THREE.Line(lineGeom, lineMat);
  measureLine.renderOrder = 998;
  measureLine.visible = false;
  measureGroup.add(measureLine);

  function clearMeasure() {
    measurePtA = null;
    measurePtB = null;
    dotA.visible = dotB.visible = measureLine.visible = false;
    callbacks?.onMeasureUpdate?.(null);
  }

  function recordMeasurePoint(worldPt) {
    if (!measurePtA || (measurePtA && measurePtB)) {
      measurePtA = worldPt.clone();
      measurePtB = null;
      dotA.position.copy(measurePtA);
      dotA.visible = true;
      dotB.visible = false;
      measureLine.visible = false;
      callbacks?.onMeasureUpdate?.({ stage: 1, ptA: measurePtA });
    } else {
      measurePtB = worldPt.clone();
      dotB.position.copy(measurePtB);
      dotB.visible = true;
      lineGeom.setFromPoints([measurePtA, measurePtB]);
      measureLine.visible = true;
      const distM = measurePtA.distanceTo(measurePtB);
      const horizM = Math.hypot(measurePtB.x - measurePtA.x, measurePtB.z - measurePtA.z);
      callbacks?.onMeasureUpdate?.({
        stage: 2,
        mm: Math.round(distM * 1000),
        horizMm: Math.round(horizM * 1000),
      });
    }
  }

  // =========================================================================
  // RAYCASTING (Center Reticle in PointerLock, Pointer Position otherwise)
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(0, 0);
  let hoveredMesh = null;
  let hoveredHit = null;

  function getInteractivePool() {
    return [
      ...shell.interactives,
      ...(callbacks?.getExtraInteractives?.() || []),
      ...furniture.interactives,
    ];
  }

  function updateRaycast(useCenterReticle = false, clientX = null, clientY = null) {
    if (useCenterReticle || fpControls.isLocked) {
      pointerNDC.set(0, 0);
    } else if (clientX !== null && clientY !== null) {
      const rect = domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    raycaster.setFromCamera(pointerNDC, camera);
    raycaster.far = player.mode === 'dollhouse' ? 32 : 7.5;
    const pool = player.tool === 'measure' ? scene.children : getInteractivePool();
    const hits = raycaster.intersectObjects(pool, true).filter(
      (h) => h.object.visible && h.object.name !== 'Laser_Tape_Measure' && h.object !== dotA && h.object !== dotB
    );

    if (hits.length > 0) {
      hoveredHit = hits[0];
      hoveredMesh = hits[0].object;
      const ud = hoveredMesh.userData || {};
      if (outlinePass && ud.interactiveType && ud.interactiveType !== 'wall') {
        outlinePass.selectedObjects = [hoveredMesh];
      } else if (outlinePass) {
        outlinePass.selectedObjects = [];
      }
      callbacks?.onHoverLabel?.(ud.label || null, ud);
    } else {
      hoveredHit = null;
      hoveredMesh = null;
      if (outlinePass) outlinePass.selectedObjects = [];
      callbacks?.onHoverLabel?.(null, null);
    }
  }

  function triggerPrimaryAction() {
    if (player.tool === 'measure' && hoveredHit) {
      recordMeasurePoint(hoveredHit.point);
      return;
    }
    if (!hoveredMesh || !hoveredMesh.userData) return;
    const ud = hoveredMesh.userData;

    if (ud.interactiveType === 'door' && ud.doorId) {
      const open = shell.toggleDoor(ud.doorId);
      callbacks?.onToast?.(`${open ? 'Geopend' : 'Gesloten'}: ${ud.label.split('—')[0].trim()}`);
    } else if (ud.interactiveType === 'closet') {
      const open = furniture.toggleClosetOpen();
      callbacks?.onToast?.(`Kledingkastdeuren ${open ? 'geopend' : 'gesloten'}`);
    } else if (ud.interactiveType === 'wall' && ud.paintZone) {
      if (callbacks?.onWallClick) {
        callbacks.onWallClick(ud.paintZone, player.tool === 'paint_pick');
      } else {
        callbacks?.onSelectWallZone?.(ud.paintZone);
      }
    } else if (ud.interactiveType === 'furniture' && ud.itemId) {
      callbacks?.onSelectFurnitureItem?.(ud.itemId);
    } else if (ud.label) {
      callbacks?.onToast?.(ud.label);
    }
  }

  // =========================================================================
  // INPUT LISTENERS (Keyboard + Pointer Drag Look + PointerLock)
  // =========================================================================
  function isTypingInInput(e) {
    const tag = e.target?.tagName;
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  }

  const ROOM_HOTKEYS = {
    Digit1: () => teleportToRoom('hal'),
    Digit2: () => teleportToRoom('keuken'),
    Digit3: () => teleportToRoom('woonkamer'),
    Digit4: () => teleportToRoom('balkon'),
    Digit5: () => teleportToRoom('slaapkamer'),
    Digit6: () => teleportToRoom('badkamer'),
    Digit7: () => teleportToRoom('toilet'),
    Digit8: () => teleportToRoom('techniekruimte'),
  };

  window.addEventListener('keydown', (e) => {
    if (isTypingInInput(e)) return;
    player.keys.add(e.code);

    if (ROOM_HOTKEYS[e.code]) {
      e.preventDefault();
      ROOM_HOTKEYS[e.code]();
      return;
    }

    if (e.code === 'KeyC') {
      player.isCrouching = !player.isCrouching;
      callbacks?.onToast?.(player.isCrouching ? 'Zithoogte (1,05 m — bank/eiland zichtlijn)' : `Stahoogte (${player.standingEyeY.toFixed(2)} m)`);
    } else if (e.code === 'KeyO') {
      setViewMode(player.mode === 'fps' ? 'dollhouse' : 'fps');
    } else if (e.code === 'KeyE') {
      updateRaycast(true);
      triggerPrimaryAction();
    } else if (e.code === 'KeyM') {
      setTool(player.tool === 'measure' ? 'interact' : 'measure');
    } else if (e.code === 'KeyR') {
      setTool(player.tool === 'paint_pick' ? 'interact' : 'paint_pick');
    } else if (e.code === 'Tab') {
      e.preventDefault();
      callbacks?.onToggleStudioDrawer?.();
    }
  });

  window.addEventListener('keyup', (e) => {
    player.keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    player.keys.clear();
    player.isDraggingLook = false;
  });

  // Smooth click-drag look in FPS mode (so the user can either drag-look cleanly OR double-click to engage full PointerLock!)
  domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (player.mode === 'dollhouse') {
      player.dragMovedPx = 0;
      player.lastPointerX = e.clientX;
      player.lastPointerY = e.clientY;
      return;
    }
    if (fpControls.isLocked) return;
    player.isDraggingLook = true;
    player.dragMovedPx = 0;
    player.lastPointerX = e.clientX;
    player.lastPointerY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (player.mode === 'dollhouse') {
      if (e.buttons & 1) {
        player.dragMovedPx += Math.hypot(e.clientX - player.lastPointerX, e.clientY - player.lastPointerY);
        player.lastPointerX = e.clientX;
        player.lastPointerY = e.clientY;
      }
      updateRaycast(false, e.clientX, e.clientY);
      return;
    }
    if (player.mode === 'fps' && player.isDraggingLook && !fpControls.isLocked) {
      const dx = e.clientX - player.lastPointerX;
      const dy = e.clientY - player.lastPointerY;
      player.lastPointerX = e.clientX;
      player.lastPointerY = e.clientY;
      player.dragMovedPx += Math.hypot(dx, dy);

      syncEulerFromCamera();
      player.yaw -= dx * 0.0032;
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0028, -Math.PI * 0.46, Math.PI * 0.46);
      applyEulerToCamera();
    }
    if (!fpControls.isLocked) {
      updateRaycast(false, e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (player.mode === 'fps' && fpControls.isLocked && e.target === domElement) {
      updateRaycast(true);
      triggerPrimaryAction();
      return;
    }
    if (player.isDraggingLook) {
      const wasClick = player.dragMovedPx < 6;
      player.isDraggingLook = false;
      if (wasClick && e.target === domElement) {
        updateRaycast(false, e.clientX, e.clientY);
        triggerPrimaryAction();
      }
    } else if (player.mode === 'dollhouse' && e.target === domElement && e.button === 0) {
      if (player.dragMovedPx < 6) {
        updateRaycast(false, e.clientX, e.clientY);
        triggerPrimaryAction();
      }
    }
  });

  domElement.addEventListener('dblclick', () => {
    if (player.mode === 'fps' && !fpControls.isLocked) {
      try {
        fpControls.lock();
      } catch (_) {
        // Ignore if pointer lock is restricted in embedded preview frame
      }
    }
  });

  fpControls.addEventListener('lock', () => callbacks?.onPointerLockChange?.(true));
  fpControls.addEventListener('unlock', () => {
    syncEulerFromCamera();
    callbacks?.onPointerLockChange?.(false);
  });

  // =========================================================================
  // VIEW MODE & ROOM TELEPORTATION
  // =========================================================================
  let savedFpsPose = { pos: new THREE.Vector3(3.92, 1.70, 3.85), yaw: player.yaw, pitch: player.pitch };

  function setViewMode(mode) {
    if (mode === player.mode) return;
    if (mode === 'dollhouse') {
      if (fpControls.isLocked) fpControls.unlock();
      syncEulerFromCamera();
      savedFpsPose = { pos: camera.position.clone(), yaw: player.yaw, pitch: player.pitch };
      player.mode = 'dollhouse';
      shell.ceilingGroup.visible = false; // Automatic architectural ceiling cutaway!
      camera.position.set(3.8, 9.6, 7.6);
      orbitControls.target.set(3.7, 0.7, 1.1);
      orbitControls.enabled = true;
      orbitControls.update();
    } else {
      orbitControls.enabled = false;
      player.mode = 'fps';
      shell.ceilingGroup.visible = true;
      camera.position.copy(savedFpsPose.pos);
      player.yaw = savedFpsPose.yaw;
      player.pitch = savedFpsPose.pitch;
      applyEulerToCamera();
    }
    callbacks?.onViewModeChange?.(player.mode);
  }

  function setTool(toolName) {
    player.tool = toolName;
    if (toolName !== 'measure') clearMeasure();
    callbacks?.onToolChange?.(toolName);
  }

  function teleportToRoom(targetKey) {
    if (player.mode === 'dollhouse') setViewMode('fps');

    // Automatically open the target room's door if teleporting inside a closed room!
    if (targetKey === 'slaapkamer' && !shell.getOpenDoorSet().has('door_slaapkamer')) shell.toggleDoor('door_slaapkamer');
    if (targetKey === 'badkamer' && !shell.getOpenDoorSet().has('door_badkamer')) shell.toggleDoor('door_badkamer');
    if (targetKey === 'toilet' && !shell.getOpenDoorSet().has('door_toilet')) shell.toggleDoor('door_toilet');
    if (targetKey === 'techniekruimte' && !shell.getOpenDoorSet().has('door_techniek')) shell.toggleDoor('door_techniek');
    if (targetKey === 'balkon' && !shell.getOpenDoorSet().has('door_balkon')) shell.toggleDoor('door_balkon');

    const presets = {
      hal: { x: 4.20, z: -2.10, yaw: 180, pitch: -4, name: 'Entree / Hal' },
      keuken: { x: 3.78, z: 2.28, yaw: 75, pitch: -15, name: 'Bruynzeel Keuken (30 cm Wijnkoeler & 4 Barkrukken)' },
      woonkamer: { x: 3.85, z: 3.55, yaw: 90, pitch: -3, name: 'Woonkamer (180 cm Bank → TV)' },
      balkon: { x: 2.28, z: 6.15, yaw: 0, pitch: -2, name: 'Balkon Zuidgevel (Hofzijde)' },
      slaapkamer: { x: 5.25, z: 1.55, yaw: 215, pitch: -5, name: 'Slaapkamer & Kledingkast' },
      badkamer: { x: 2.82, z: -2.30, yaw: 180, pitch: -14, name: 'Badkamer (Square 120 Nebraska Eiken)' },
      toilet: { x: 5.20, z: -1.66, yaw: 340, pitch: -40, name: 'Toiletruimte (Heldergrijs tot plafond)' },
      techniekruimte: { x: 6.12, z: -1.56, yaw: 218, pitch: -14, name: 'Techniek & Wasruimte-kastenwand' },
    };
    const p = presets[targetKey] || presets.woonkamer;
    setCameraPose(p.x, player.isCrouching ? player.crouchEyeY : player.standingEyeY, p.z, p.yaw, p.pitch);
    callbacks?.onRoomChange?.(targetKey, p.name);
  }

  // =========================================================================
  // FRAME UPDATE LOOP (60 FPS Damped Movement + Capsule Sliding Collision)
  // =========================================================================
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function update(dt) {
    if (player.mode === 'dollhouse') {
      orbitControls.update();
      return;
    }

    if (fpControls.isLocked) {
      syncEulerFromCamera();
      updateRaycast(true);
    }

    // Smooth keyboard arrow rotation option when not holding WASD arrows (Q/E or J/L or ArrowLeft/Right when Shift/Alt or pure look)
    const rotSpeed = 1.65 * dt;
    if (player.keys.has('KeyQ')) { player.yaw += rotSpeed; applyEulerToCamera(); }
    // Smooth crouch interpolation
    const targetY = player.isCrouching ? player.crouchEyeY : player.standingEyeY;
    player.currentEyeY += (targetY - player.currentEyeY) * Math.min(1, dt * 10);

    // Horizontal forward / right vectors
    camera.getWorldDirection(forwardVec);
    forwardVec.y = 0;
    if (forwardVec.lengthSq() > 1e-6) forwardVec.normalize();
    rightVec.crossVectors(forwardVec, camera.up).normalize();

    let moveF = 0;
    let moveR = 0;
    if (player.keys.has('KeyW') || player.keys.has('ArrowUp')) moveF += 1;
    if (player.keys.has('KeyS') || player.keys.has('ArrowDown')) moveF -= 1;
    if (player.keys.has('KeyD') || player.keys.has('ArrowRight')) moveR += 1;
    if (player.keys.has('KeyA') || player.keys.has('ArrowLeft')) moveR -= 1;

    const maxSpeed = (player.keys.has('ShiftLeft') || player.keys.has('ShiftRight')) ? 3.3 : 2.05;
    let wishX = forwardVec.x * moveF + rightVec.x * moveR;
    let wishZ = forwardVec.z * moveF + rightVec.z * moveR;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-5) {
      wishX = (wishX / wishLen) * maxSpeed;
      wishZ = (wishZ / wishLen) * maxSpeed;
    }

    const damping = Math.min(1, dt * 12.0);
    player.velX += (wishX - player.velX) * damping;
    player.velZ += (wishZ - player.velZ) * damping;

    if (Math.hypot(player.velX, player.velZ) > 0.002) {
      const nextX = camera.position.x + player.velX * dt;
      const nextZ = camera.position.z + player.velZ * dt;

      const allColliders = [
        ...buildStructuralColliders(shell.getOpenDoorSet()),
        ...furniture.getFurnitureColliders(),
      ];
      const resolved = resolveCapsuleSlide2D(nextX, nextZ, player.radius, allColliders, player.currentEyeY);
      camera.position.x = resolved.x;
      camera.position.z = resolved.z;
    }
    camera.position.y = player.currentEyeY;
  }

  return {
    player,
    fpControls,
    orbitControls,
    setViewMode,
    setTool,
    clearMeasure,
    teleportToRoom,
    setCameraPose,
    setStandingHeight(hMeters) {
      player.standingEyeY = hMeters;
    },
    getPlayerPose() {
      return {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw: player.yaw,
        pitch: player.pitch,
        yawDeg: Number(THREE.MathUtils.radToDeg(player.yaw).toFixed(1)),
        pitchDeg: Number(THREE.MathUtils.radToDeg(player.pitch).toFixed(1)),
        isCrouching: player.isCrouching,
        mode: player.mode,
      };
    },
    update,
  };
}
