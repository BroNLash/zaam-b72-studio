import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ROOMS } from '../bim/b72_asbuilt_schema.js';
import { WALL_SWATCHES, TILE_PRESETS, WINDOW_DRESSING_SWATCHES } from '../materials/pbr_library.js';
import { SOFA_SWATCHES, CLOSET_FINISHES } from '../builders/furniture_and_closets.js';

/**
 * Sync native <input type="range"> CSS progress fill variable per modern-web-guidance
 */
function bindRangeSlider(slider, onInput) {
  const sync = () => {
    const min = Number(slider.min || 0);
    const max = Number(slider.max || 100);
    const val = Number(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--slider-progress', `${pct.toFixed(1)}%`);
  };
  sync();
  slider.addEventListener('input', () => {
    sync();
    onInput(Number(slider.value));
  });
  return sync;
}

/**
 * Studio HUD, Accessible Tabs, Live Interactive 2D Floorplan Minimap, Concept A/B/C Presets & PNG/GLB Exporters
 */
export function setupStudioHUD({ scene, renderer, mats, shell, kitchen, wetrooms, furniture, lighting, controls }) {
  const appState = {
    wallTarget: 'all_walls',
    wallSheen: 0.88,
    kitchenVariant: 'winecooler',
    backsplashMode: 'paint',
    underCabLed: 1.0,
    showerScreenStyle: 'frameless_rvs',
    showerScreenWidth: 0.85,
    sandboxWetroomsUnlocked: false,
    wetTilePreset: 'heldergrijs',
    vanityFinish: 'nebraska_eiken',
    tapFinish: 'chrome',
    radiatorFinish: 'white',
    laundryLayout: 'elevated_side_by_side',
    laundryFinish: 'white_lion',
    solarScreenPct: 0,
    selectedFurnitureId: 'sofa_180',
  };

  // =========================================================================
  // 1. ACCESSIBLE TABLIST WIRING (Selection follows focus + hidden="until-found")
  // =========================================================================
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function selectTab(targetTab, focusIt = false) {
    for (const tab of tabs) {
      const isSel = tab === targetTab;
      tab.setAttribute('aria-selected', isSel ? 'true' : 'false');
      tab.tabIndex = isSel ? 0 : -1;
      if (isSel && focusIt) tab.focus();
    }
    for (const panel of panels) {
      const match = panel.getAttribute('aria-labelledby') === targetTab.id;
      if (match) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    }
    targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        selectTab(tabs[nextIdx], true);
      }
    });
  });

  panels.forEach((panel) => {
    panel.addEventListener('beforematch', () => {
      const tab = document.getElementById(panel.getAttribute('aria-labelledby'));
      if (tab) selectTab(tab, false);
    });
  });

  // =========================================================================
  // 2. TOP BAR ROOM TELEPORT, VIEW MODE, LASER MEASURE & DRAWER TOGGLE
  // =========================================================================
  const roomBtns = Array.from(document.querySelectorAll('[data-teleport]'));
  roomBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      controls.teleportToRoom(btn.dataset.teleport);
    });
  });

  function highlightActiveRoom(roomKey) {
    roomBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.teleport === roomKey));
  }

  const btnModeToggle = document.getElementById('btn-view-mode');
  btnModeToggle.addEventListener('click', () => {
    const next = controls.player.mode === 'fps' ? 'dollhouse' : 'fps';
    controls.setViewMode(next);
  });

  const btnMeasure = document.getElementById('btn-tool-measure');
  btnMeasure.addEventListener('click', () => {
    controls.setTool(controls.player.tool === 'measure' ? 'interact' : 'measure');
  });

  const btnDrawer = document.getElementById('btn-toggle-drawer');
  const drawerEl = document.getElementById('studio-drawer');
  function toggleDrawer(forceOpen = null) {
    const collapse = forceOpen !== null ? !forceOpen : !drawerEl.classList.contains('is-collapsed');
    drawerEl.classList.toggle('is-collapsed', collapse);
    btnDrawer.classList.toggle('is-active', !collapse);
    btnDrawer.setAttribute('aria-expanded', (!collapse).toString());
  }
  btnDrawer.addEventListener('click', () => toggleDrawer());

  // =========================================================================
  // 3. TAB 1 — WALL PAINT & BACKSPLASH STUDIO
  // =========================================================================
  const wallTargetSelect = document.getElementById('wall-target-select');
  const wallSwatchContainer = document.getElementById('wall-swatches');
  const customWallColorInput = document.getElementById('wall-custom-hex');
  const btnPaintBrush = document.getElementById('btn-paint-brush');

  function syncWallColorUiToZone(zoneId) {
    let hex = customWallColorInput.value;
    if (zoneId === 'all' || zoneId === 'all_walls' || zoneId === 'all_walls_ceilings') {
      hex = mats.getWallMaterial('wall_living_west').userData.hex || '#B5BCB0';
    } else if (zoneId === 'all_ceilings') {
      hex = mats.getWallMaterial('ceiling_woonkamer').userData.hex || '#F6F6F3';
    } else {
      hex = mats.getWallMaterial(zoneId).userData.hex || hex;
    }
    customWallColorInput.value = hex;
    Array.from(wallSwatchContainer.children).forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hex.toLowerCase() === hex.toLowerCase());
    });
  }

  wallTargetSelect.addEventListener('change', () => {
    appState.wallTarget = wallTargetSelect.value;
    syncWallColorUiToZone(appState.wallTarget);
  });

  function syncPaintBrushButton(tool) {
    const on = tool === 'paint_pick';
    btnPaintBrush.classList.toggle('is-active', on);
    btnPaintBrush.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnPaintBrush.textContent = on ? 'Schilderkwast-modus [R]: Aan' : 'Schilderkwast-modus [R]: Uit';
  }
  btnPaintBrush.addEventListener('click', () => {
    controls.setTool(controls.player.tool === 'paint_pick' ? 'interact' : 'paint_pick');
  });

  function applyPaintHex(hex, targetOverride = null) {
    const target = targetOverride ?? appState.wallTarget;
    customWallColorInput.value = hex;
    mats.setWallColor(target, hex, appState.wallSheen);
    Array.from(wallSwatchContainer.children).forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hex.toLowerCase() === hex.toLowerCase());
    });
  }

  WALL_SWATCHES.forEach((sw, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${i === 0 ? ' is-selected' : ''}`;
    btn.dataset.hex = sw.hex;
    btn.title = `${sw.name} (${sw.code})`;
    btn.innerHTML = `<span class="swatch-chip" style="background:${sw.hex}"></span><span class="swatch-name">${sw.name}</span>`;
    btn.addEventListener('click', () => applyPaintHex(sw.hex));
    wallSwatchContainer.appendChild(btn);
  });

  customWallColorInput.addEventListener('input', () => applyPaintHex(customWallColorInput.value));

  document.querySelectorAll('[data-sheen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sheen]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      appState.wallSheen = Number(btn.dataset.sheen);
      applyPaintHex(customWallColorInput.value);
    });
  });

  // =========================================================================
  // 4. TAB 2 — BRUYNZEEL KITCHEN & WINE COOLER STUDIO
  // =========================================================================
  document.querySelectorAll('[data-kitchen-variant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-kitchen-variant]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      appState.kitchenVariant = btn.dataset.kitchenVariant;
      kitchen.setKitchenVariant(appState.kitchenVariant);
    });
  });

  const backsplashSelect = document.getElementById('kitchen-backsplash-select');
  backsplashSelect.addEventListener('change', () => {
    appState.backsplashMode = backsplashSelect.value;
    kitchen.setBacksplashMode(appState.backsplashMode);
  });

  const ledSlider = document.getElementById('kitchen-led-slider');
  const ledReadout = document.getElementById('kitchen-led-readout');
  bindRangeSlider(ledSlider, (val) => {
    appState.underCabLed = val / 100;
    ledReadout.textContent = `${val}%`;
    kitchen.setUnderCabinetLedIntensity(appState.underCabLed);
  });

  // =========================================================================
  // 5. TAB 3 — CLOSET, WINDOW DRESSING, LAUNDRY UNIT, SOFA, TV & CLEARANCE PLANNER
  // =========================================================================
  const clearanceBox = document.getElementById('clearance-readout');
  function refreshClearances() {
    const items = furniture.evaluateClearances();
    clearanceBox.innerHTML = items.map((it) => `
      <div class="clearance-item">
        <span>${it.label}</span>
        <span class="${it.ok ? 'badge-ok' : 'badge-warn'}">${it.mm} mm ${it.ok ? '✓' : '⚠ <700'}</span>
      </div>
    `).join('');
  }
  refreshClearances();

  // Window Dressing (Plisségordijnen & Wave Inbetweens)
  const winTypeBtns = Array.from(document.querySelectorAll('[data-window-type]'));
  const plissePosBtns = Array.from(document.querySelectorAll('[data-plisse-pos]'));
  const winSwatchBox = document.getElementById('window-dressing-swatches');
  const winColorInput = document.getElementById('window-dressing-hex');

  function applyWindowDressingHex(hex) {
    winColorInput.value = hex;
    furniture.updateConfig({ windowDressingHex: hex });
    Array.from(winSwatchBox.children).forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hex.toLowerCase() === hex.toLowerCase());
    });
  }

  WINDOW_DRESSING_SWATCHES.forEach((sw, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${i === 0 ? ' is-selected' : ''}`;
    btn.dataset.hex = sw.hex;
    btn.title = sw.name;
    btn.innerHTML = `<span class="swatch-chip" style="background:${sw.hex}"></span><span class="swatch-name">${sw.name}</span>`;
    btn.addEventListener('click', () => applyWindowDressingHex(sw.hex));
    winSwatchBox.appendChild(btn);
  });
  winColorInput.addEventListener('input', () => applyWindowDressingHex(winColorInput.value));

  winTypeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      winTypeBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const t = btn.dataset.windowType;
      furniture.updateConfig({ windowDressingType: t, showCurtains: t !== 'none' });
    });
  });

  plissePosBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      plissePosBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ plissePosition: btn.dataset.plissePos });
    });
  });

  // Techniekruimte Laundry & Storage Wall Unit
  const laundryLayoutBtns = Array.from(document.querySelectorAll('[data-laundry-layout]'));
  const laundryFinishSelect = document.getElementById('laundry-finish-select');
  CLOSET_FINISHES.forEach((cf) => {
    const opt = document.createElement('option');
    opt.value = cf.id;
    opt.textContent = cf.name;
    laundryFinishSelect.appendChild(opt);
  });
  laundryFinishSelect.value = appState.laundryFinish;
  laundryFinishSelect.addEventListener('change', () => {
    appState.laundryFinish = laundryFinishSelect.value;
    wetrooms.setLaundryUnit(appState.laundryLayout, appState.laundryFinish);
  });
  laundryLayoutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      laundryLayoutBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      appState.laundryLayout = btn.dataset.laundryLayout;
      wetrooms.setLaundryUnit(appState.laundryLayout, appState.laundryFinish);
    });
  });

  // Sofa Upholstery Swatches
  const sofaSwatchBox = document.getElementById('sofa-swatches');
  SOFA_SWATCHES.forEach((sw, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `swatch-btn${i === 0 ? ' is-selected' : ''}`;
    btn.innerHTML = `<span class="swatch-chip" style="background:${sw.hex}"></span><span class="swatch-name">${sw.name}</span>`;
    btn.addEventListener('click', () => {
      Array.from(sofaSwatchBox.children).forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      furniture.updateConfig({ sofaHex: sw.hex });
    });
    sofaSwatchBox.appendChild(btn);
  });

  document.querySelectorAll('[data-sofa-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sofa-style]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ sofaStyle: btn.dataset.sofaStyle });
    });
  });

  document.querySelectorAll('[data-tv-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tv-size]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ tvInches: Number(btn.dataset.tvSize) });
      refreshClearances();
    });
  });

  // Bedroom Closet Controls
  const closetFinishSelect = document.getElementById('closet-finish-select');
  CLOSET_FINISHES.forEach((cf) => {
    const opt = document.createElement('option');
    opt.value = cf.id;
    opt.textContent = cf.name;
    closetFinishSelect.appendChild(opt);
  });
  closetFinishSelect.addEventListener('change', () => {
    furniture.updateConfig({ closetFinish: closetFinishSelect.value });
  });

  document.querySelectorAll('[data-closet-height]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-closet-height]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ closetHeightCm: Number(btn.dataset.closetHeight) });
    });
  });

  document.querySelectorAll('[data-closet-doors]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-closet-doors]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ closetDoorType: btn.dataset.closetDoors });
    });
  });

  document.getElementById('btn-toggle-closet-open').addEventListener('click', () => {
    furniture.toggleClosetOpen();
  });

  document.querySelectorAll('[data-bed-width]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-bed-width]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ bedWidthCm: Number(btn.dataset.bedWidth) });
      refreshClearances();
    });
  });

  // Optional Furniture & Window Dressing Checkboxes
  const bindToggleCheckbox = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      furniture.updateConfig({ [key]: el.checked });
      refreshClearances();
    });
  };
  bindToggleCheckbox('chk-dining-table', 'showDiningTable');
  bindToggleCheckbox('chk-surround-spk', 'showSurroundSpeakers');
  bindToggleCheckbox('chk-bedroom-desk', 'showBedroomDesk');
  bindToggleCheckbox('chk-plisse-kitchen', 'plisseOnKitchenWindow');
  bindToggleCheckbox('chk-curtains-closed', 'curtainClosed');

  // Nudge & 15-deg Rotate Pad for Selected Furniture
  const furnTargetSelect = document.getElementById('furn-nudge-target');
  furnTargetSelect.addEventListener('change', () => {
    appState.selectedFurnitureId = furnTargetSelect.value;
  });
  document.querySelectorAll('[data-nudge]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.nudge;
      const step = 0.10; // 10 cm precision nudge
      if (act === 'n') furniture.nudgeItem(appState.selectedFurnitureId, 0, -step);
      else if (act === 's') furniture.nudgeItem(appState.selectedFurnitureId, 0, step);
      else if (act === 'w') furniture.nudgeItem(appState.selectedFurnitureId, -step, 0);
      else if (act === 'e') furniture.nudgeItem(appState.selectedFurnitureId, step, 0);
      else if (act === 'rotL') furniture.nudgeItem(appState.selectedFurnitureId, 0, 0, 15);
      else if (act === 'rotR') furniture.nudgeItem(appState.selectedFurnitureId, 0, 0, -15);
      refreshClearances();
    });
  });

  // =========================================================================
  // 6. TAB 4 — POST-HANDOVER SHOWER SCREEN & AS-BUILT WET-ROOM SANDBOX
  // =========================================================================
  const showerStyleSelect = document.getElementById('shower-screen-style');
  const showerWidthSelect = document.getElementById('shower-screen-width');
  const applyShower = () => {
    appState.showerScreenStyle = showerStyleSelect.value;
    appState.showerScreenWidth = Number(showerWidthSelect.value);
    wetrooms.setShowerScreen(appState.showerScreenStyle, appState.showerScreenWidth);
  };
  showerStyleSelect.addEventListener('change', applyShower);
  showerWidthSelect.addEventListener('change', applyShower);

  const chkUnlockWet = document.getElementById('chk-unlock-wetroom-sandbox');
  const wetSandboxControls = document.getElementById('wetroom-sandbox-controls');
  chkUnlockWet.addEventListener('change', () => {
    appState.sandboxWetroomsUnlocked = chkUnlockWet.checked;
    wetSandboxControls.hidden = !chkUnlockWet.checked;
    if (!chkUnlockWet.checked) {
      // Snap back cleanly to Brendan's exact signed as-built order!
      mats.applyWetroomTilePreset('heldergrijs');
      wetrooms.setVanityWoodFinish('nebraska_eiken');
      wetrooms.setTapAndRadiatorFinish('chrome', 'white');
      document.getElementById('wet-tile-select').value = 'heldergrijs';
      document.getElementById('wet-vanity-select').value = 'nebraska_eiken';
      document.getElementById('wet-tap-select').value = 'chrome';
    }
  });

  const wetTileSelect = document.getElementById('wet-tile-select');
  Object.values(TILE_PRESETS).forEach((tp) => {
    const opt = document.createElement('option');
    opt.value = tp.id;
    opt.textContent = tp.name;
    wetTileSelect.appendChild(opt);
  });
  wetTileSelect.addEventListener('change', () => {
    appState.wetTilePreset = wetTileSelect.value;
    mats.applyWetroomTilePreset(appState.wetTilePreset);
  });

  document.getElementById('wet-vanity-select').addEventListener('change', (e) => {
    appState.vanityFinish = e.target.value;
    wetrooms.setVanityWoodFinish(appState.vanityFinish);
  });

  document.getElementById('wet-tap-select').addEventListener('change', (e) => {
    appState.tapFinish = e.target.value;
    wetrooms.setTapAndRadiatorFinish(appState.tapFinish, appState.tapFinish === 'matte_black' ? 'matte_black' : 'white');
  });

  // =========================================================================
  // 7. TAB 5 — ZAANDAM DAYLIGHT, MOTORIZED SOUTH SCREENS & GRAPHICS
  // =========================================================================
  const timeSlider = document.getElementById('time-slider');
  const timeReadout = document.getElementById('time-readout');
  const formatTime = (hrs) => {
    const h = Math.floor(hrs);
    const m = Math.round((hrs - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  const syncTimeSlider = bindRangeSlider(timeSlider, (val) => {
    timeReadout.textContent = formatTime(val);
    lighting.setTimeOfDay(val);
  });

  document.querySelectorAll('[data-time-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = Number(btn.dataset.timePreset);
      timeSlider.value = String(t);
      syncTimeSlider();
      timeReadout.textContent = formatTime(t);
      lighting.setTimeOfDay(t);
    });
  });

  const screenSlider = document.getElementById('solar-screen-slider');
  const screenReadout = document.getElementById('solar-screen-readout');
  bindRangeSlider(screenSlider, (val) => {
    appState.solarScreenPct = val;
    screenReadout.textContent = `${val}%`;
    const frac = val / 100;
    shell.setSolarScreenDrop(frac);
    lighting.setScreenAttenuation(frac);
  });

  document.querySelectorAll('[data-lights-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-lights-mode]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      lighting.setInteriorLightsMode(btn.dataset.lightsMode);
    });
  });

  // Reflect auto-detected quality (software GL starts in 'balanced') instead of the static HTML default
  const initialQuality = lighting.getQuality?.();
  if (initialQuality) {
    document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('is-active', b.dataset.quality === initialQuality));
  }
  document.querySelectorAll('[data-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-quality]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      lighting.setQuality(btn.dataset.quality);
    });
  });

  const eyeSlider = document.getElementById('eye-height-slider');
  const eyeReadout = document.getElementById('eye-height-readout');
  bindRangeSlider(eyeSlider, (cm) => {
    eyeReadout.textContent = `${cm} cm`;
    controls.setStandingHeight(cm / 100);
  });

  // =========================================================================
  // 8. CONCEPT A / B / C PRESET SLOTS + PNG PHOTO + .GLB 3D SCENE EXPORT
  // =========================================================================
  function serializeConcept() {
    const wallColors = {};
    for (const [zone, mat] of mats.wallMaterials.entries()) {
      wallColors[zone] = mat.userData.hex;
    }
    return {
      appState: { ...appState },
      wallColors,
      furnitureState: { ...furniture.state },
      timeOfDay: lighting.getTimeOfDay(),
    };
  }

  function restoreConcept(data) {
    if (!data) return;
    if (data.wallColors) {
      for (const [zone, hex] of Object.entries(data.wallColors)) {
        mats.setWallColor(zone, hex, data.appState?.wallSheen || 0.86);
      }
    }
    if (data.appState) {
      Object.assign(appState, data.appState);
      kitchen.setKitchenVariant(appState.kitchenVariant);
      kitchen.setBacksplashMode(appState.backsplashMode);
      wetrooms.setShowerScreen(appState.showerScreenStyle, appState.showerScreenWidth);
      wetrooms.setLaundryUnit(appState.laundryLayout || 'elevated_side_by_side', appState.laundryFinish || 'white_lion');
      laundryFinishSelect.value = appState.laundryFinish || 'white_lion';
      laundryLayoutBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.laundryLayout === (appState.laundryLayout || 'elevated_side_by_side')));
      shell.setSolarScreenDrop((appState.solarScreenPct || 0) / 100);
      lighting.setScreenAttenuation((appState.solarScreenPct || 0) / 100);
    }
    if (data.furnitureState) {
      furniture.updateConfig(data.furnitureState);
      const wt = data.furnitureState.windowDressingType || 'plisse';
      winTypeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.windowType === wt));
      const pp = data.furnitureState.plissePosition || 'privacy_tdbu';
      plissePosBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.plissePos === pp));
      if (data.furnitureState.windowDressingHex) {
        winColorInput.value = data.furnitureState.windowDressingHex;
        Array.from(winSwatchBox.children).forEach((el) => {
          el.classList.toggle('is-selected', el.dataset.hex.toLowerCase() === data.furnitureState.windowDressingHex.toLowerCase());
        });
      }
      const kChk = document.getElementById('chk-plisse-kitchen');
      if (kChk && 'plisseOnKitchenWindow' in data.furnitureState) kChk.checked = Boolean(data.furnitureState.plisseOnKitchenWindow);
      const cChk = document.getElementById('chk-curtains-closed');
      if (cChk && 'curtainClosed' in data.furnitureState) cChk.checked = Boolean(data.furnitureState.curtainClosed);
      refreshClearances();
    }
    syncWallColorUiToZone(appState.wallTarget);
    if (typeof data.timeOfDay === 'number') {
      timeSlider.value = String(data.timeOfDay);
      syncTimeSlider();
      timeReadout.textContent = formatTime(data.timeOfDay);
      lighting.setTimeOfDay(data.timeOfDay);
    }
  }

  document.querySelectorAll('[data-concept-slot]').forEach((btn) => {
    const slot = btn.dataset.conceptSlot;
    btn.addEventListener('click', (e) => {
      const key = `zaam_b72_concept_${slot}`;
      if (e.shiftKey) {
        localStorage.setItem(key, JSON.stringify(serializeConcept()));
        showToast(`Concept ${slot} opgeslagen!`);
      } else {
        const raw = localStorage.getItem(key);
        if (raw) {
          restoreConcept(JSON.parse(raw));
          showToast(`Concept ${slot} geladen`);
        } else {
          localStorage.setItem(key, JSON.stringify(serializeConcept()));
          showToast(`Huidig ontwerp opgeslagen onder Concept ${slot} (Shift+klik om te overschrijven)`);
        }
      }
    });
  });

  // High-res PNG Capture
  document.getElementById('btn-export-png').addEventListener('click', () => {
    lighting.render();
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ZAAM_B72_Snapshot_${Date.now()}.png`;
    a.click();
    showToast('PNG screenshot gedownload');
  });

  // Standard .GLB 3D File Export (GLTFExporter)
  document.getElementById('btn-export-glb').addEventListener('click', () => {
    showToast('3D model (.glb) wordt geëxporteerd...');
    const exporter = new GLTFExporter();
    exporter.parse(
      [shell.root, kitchen.root, wetrooms.root, furniture.root],
      (result) => {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ZAAM_De_Werf_Appartement_B72.glb';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast('ZAAM_De_Werf_Appartement_B72.glb gereed!');
      },
      (err) => {
        console.error('GLB Export failed:', err);
        showToast('Export fout — controleer console');
      },
      { binary: true }
    );
  });

  // =========================================================================
  // 9. LIVE INTERACTIVE 2D B72 FLOORPLAN MINIMAP (with Player FOV Cone!)
  // =========================================================================
  const mapCanvas = document.getElementById('minimap-canvas');
  const mapCtx = mapCanvas.getContext('2d');
  const coordsEl = document.getElementById('minimap-coords');

  // Map transform: world X in [-0.4 .. 8.0] (8.4 m), world Z in [-3.1 .. 7.0] (10.1 m) -> 180 x 170 px
  const mapToPx = (wx, wz) => ({
    x: 12 + ((wx + 0.3) / 8.2) * 156,
    y: 8 + ((wz + 3.0) / 10.0) * 154,
  });
  const pxToWorld = (px, py) => ({
    x: ((px - 12) / 156) * 8.2 - 0.3,
    z: ((py - 8) / 154) * 10.0 - 3.0,
  });

  mapCanvas.addEventListener('click', (e) => {
    const rect = mapCanvas.getBoundingClientRect();
    const scaleX = mapCanvas.width / rect.width;
    const scaleY = mapCanvas.height / rect.height;
    const w = pxToWorld((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    if (w.z > 4.7) controls.teleportToRoom('balkon');
    else if (w.x > 4.65 && w.z > 0.45) controls.teleportToRoom('slaapkamer');
    else if (w.x > 5.85 && w.z <= 0.45) controls.teleportToRoom('techniekruimte');
    else if (w.x > 4.88 && w.z < -1.5) controls.teleportToRoom('toilet');
    else if (w.x < 3.5 && w.z < -0.05) controls.teleportToRoom('badkamer');
    else if (w.z < 0.45 && w.x >= 3.5) controls.teleportToRoom('hal');
    else if (w.z < 2.5) controls.teleportToRoom('keuken');
    else controls.teleportToRoom('woonkamer');
  });

  function drawMinimap() {
    const w = mapCanvas.width;
    const h = mapCanvas.height;
    mapCtx.clearRect(0, 0, w, h);
    mapCtx.fillStyle = 'rgba(12, 14, 16, 0.75)';
    mapCtx.fillRect(0, 0, w, h);

    const drawRect = (x0, z0, x1, z1, fill, stroke = 'rgba(255,255,255,0.38)') => {
      const p0 = mapToPx(x0, z0);
      const p1 = mapToPx(x1, z1);
      mapCtx.fillStyle = fill;
      mapCtx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      if (stroke) {
        mapCtx.strokeStyle = stroke;
        mapCtx.lineWidth = 1;
        mapCtx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      }
    };

    // Dry Herringbone rooms
    drawRect(0.0, 0.0, 3.48, 4.65, 'rgba(162, 137, 108, 0.34)');
    drawRect(3.48, 0.50, 4.60, 4.65, 'rgba(162, 137, 108, 0.34)');
    drawRect(4.70, 0.50, 7.58, 4.65, 'rgba(162, 137, 108, 0.28)');
    drawRect(3.55, -2.78, 4.86, -0.80, 'rgba(162, 137, 108, 0.25)');
    drawRect(3.55, -0.80, 5.85, 0.40, 'rgba(162, 137, 108, 0.25)');
    drawRect(5.95, -2.08, 7.58, 0.40, 'rgba(130, 125, 118, 0.24)');
    // Tiled Heldergrijs Wet Rooms
    drawRect(2.16, -2.75, 3.45, -0.10, 'rgba(175, 188, 196, 0.32)');
    drawRect(4.93, -2.78, 5.85, -1.58, 'rgba(175, 188, 196, 0.32)');
    // Balcony
    drawRect(1.15, 4.93, 3.42, 6.815, 'rgba(110, 145, 98, 0.28)');
    // Kitchen Backwall & Peninsula highlight
    drawRect(0.0, 0.0, 3.48, 0.60, 'rgba(220, 222, 220, 0.55)', null);
    drawRect(0.0, 1.50, 2.466, 2.454, 'rgba(42, 44, 48, 0.85)', 'rgba(212,175,114,0.6)');
    // Techniekruimte Laundry & Storage Wall Unit
    drawRect(6.90, -0.93, 7.58, 0.39, 'rgba(240, 238, 232, 0.42)', 'rgba(212,175,114,0.65)');
    // 4 Barstool footprints (when wine-cooler variant is active)
    if (appState.kitchenVariant === 'winecooler') {
      mapCtx.fillStyle = 'rgba(212, 175, 114, 0.72)';
      for (const [sx, sz] of [[1.56, 1.535], [2.06, 1.535], [1.56, 2.419], [2.06, 2.419]]) {
        const sp = mapToPx(sx, sz);
        mapCtx.beginPath();
        mapCtx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
        mapCtx.fill();
      }
    }
    // Furniture footprints
    for (const item of furniture.movableItems.values()) {
      if (!item.group.visible) continue;
      const p = item.group.position;
      drawRect(p.x - item.halfW, p.z - item.halfD, p.x + item.halfW, p.z + item.halfD, 'rgba(212, 175, 114, 0.26)', 'rgba(212, 175, 114, 0.55)');
    }

    // Room micro-labels
    mapCtx.fillStyle = 'rgba(244, 242, 236, 0.65)';
    mapCtx.font = '9px sans-serif';
    const lbl = (txt, wx, wz) => {
      const p = mapToPx(wx, wz);
      mapCtx.fillText(txt, p.x, p.y);
    };
    lbl('Keuken', 0.5, 1.2);
    lbl('Woon', 1.4, 3.7);
    lbl('Slaap', 5.4, 3.2);
    lbl('Hal', 3.9, -0.2);
    lbl('Bad', 2.35, -1.3);
    lbl('Balkon', 1.65, 6.0);

    // Player Dot & Viewing FOV Cone
    const pose = controls.getPlayerPose();
    coordsEl.textContent = `${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}m`;
    const pp = mapToPx(pose.x, pose.z);
    // Camera looks along -Z in local space; yaw around Y gives world dir (-sin(yaw), -cos(yaw))
    const dirAngle = Math.atan2(-Math.cos(pose.yaw), -Math.sin(pose.yaw));

    mapCtx.fillStyle = 'rgba(212, 175, 114, 0.28)';
    mapCtx.beginPath();
    mapCtx.moveTo(pp.x, pp.y);
    mapCtx.arc(pp.x, pp.y, 24, dirAngle - 0.52, dirAngle + 0.52);
    mapCtx.closePath();
    mapCtx.fill();

    mapCtx.fillStyle = '#E5C388';
    mapCtx.beginPath();
    mapCtx.arc(pp.x, pp.y, 4.0, 0, Math.PI * 2);
    mapCtx.fill();
  }

  // =========================================================================
  // 10. HOVER BANNER, TOASTS & CALLBACK HOOKS
  // =========================================================================
  const hoverEl = document.getElementById('hover-banner');
  let toastTimer = null;

  function showToast(msg, durationMs = 2800) {
    hoverEl.textContent = msg;
    hoverEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      hoverEl.hidden = true;
    }, durationMs);
  }

  function friendlyZoneLabel(zoneId) {
    const opt = Array.from(wallTargetSelect.options).find((o) => o.value === zoneId);
    return opt ? opt.textContent : zoneId.replace(/^(wall|ceiling)_/, '').replace(/_/g, ' ');
  }

  return {
    drawMinimap,
    toggleDrawer,
    showToast,
    highlightActiveRoom,
    onHoverLabel(label) {
      if (toastTimer) return;
      if (label) {
        hoverEl.textContent = label;
        hoverEl.hidden = false;
      } else {
        hoverEl.hidden = true;
      }
    },
    onViewModeChange(mode) {
      btnModeToggle.textContent = mode === 'dollhouse' ? '1e Persoon [O]' : 'Bovenaanzicht [O]';
      btnModeToggle.classList.toggle('is-active', mode === 'dollhouse');
      document.getElementById('fps-crosshair').style.display = mode === 'dollhouse' ? 'none' : 'block';
    },
    onToolChange(tool) {
      btnMeasure.classList.toggle('is-active', tool === 'measure');
      syncPaintBrushButton(tool);
      if (tool === 'measure') {
        showToast('Laser Meetlint actief [M]: Klik op 2 punten in de kamer om afstand in mm te meten', 3600);
      } else if (tool === 'paint_pick') {
        showToast('Schilderkwast actief [R]: Klik op een wand of plafond om die direct te schilderen', 3400);
      }
    },
    onMeasureUpdate(info) {
      if (!info) return;
      if (info.stage === 1) {
        showToast('Meetpunt A geplaatst — klik nu op Meetpunt B...', 4000);
      } else if (info.stage === 2) {
        showToast(`Gemeten afstand: ${info.mm} mm (${(info.mm / 1000).toFixed(2)} m) | Horizontaal: ${info.horizMm} mm`, 6000);
      }
    },
    onSelectWallZone(zoneId) {
      wallTargetSelect.value = zoneId;
      appState.wallTarget = zoneId;
      syncWallColorUiToZone(zoneId);
      toggleDrawer(true);
      selectTab(document.getElementById('tab-walls'), false);
      showToast(`Geselecteerd: ${friendlyZoneLabel(zoneId)}`);
    },
    onWallClick(zoneId, paintImmediately) {
      wallTargetSelect.value = zoneId;
      appState.wallTarget = zoneId;
      if (paintImmediately) {
        const hex = customWallColorInput.value;
        applyPaintHex(hex, zoneId);
        showToast(`Geschilderd (${hex}): ${friendlyZoneLabel(zoneId)}`);
      } else {
        syncWallColorUiToZone(zoneId);
        toggleDrawer(true);
        selectTab(document.getElementById('tab-walls'), false);
        showToast(`Geselecteerd: ${friendlyZoneLabel(zoneId)} — kies een kleur of activeer Schilderkwast [R]`);
      }
    },
    onSelectFurnitureItem(itemId) {
      furnTargetSelect.value = itemId;
      appState.selectedFurnitureId = itemId;
      showToast(`Geselecteerd meubel: ${itemId} (verplaatsbaar onder tab Meubels, Kast & Raam)`);
    },
  };
}
