import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { WALL_SWATCHES, TILE_PRESETS, WINDOW_DRESSING_SWATCHES } from '../materials/pbr_library.js';
import { SOFA_SWATCHES, CLOSET_FINISHES } from '../builders/furniture_and_closets.js';
import {
  CONCEPT_SLOTS,
  createDefaultConcept,
  normalizeConcept,
  buildShareUrl,
  parseSharedFromUrl,
  loadLocalConcepts,
  saveLocalConceptSlot,
} from '../state/concept_share.js';
import {
  CURATED_B72_STYLES,
  assign60_30_10Roles,
  applyWadaCombinationToConcept,
  applyCuratedB72Preset,
  queryWadaCombinations,
  evaluateArchitectAudit,
} from '../styling/architect_stylist.js';

/**
 * Sync native <input type="range"> CSS progress fill variable per Modern Web Guidance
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
 * Studio HUD, Accessible Tabs, Automated Sanzo Wada Interior Architect, Shareable Concept URLs,
 * Live Interactive 2D Floorplan Minimap, and PNG/GLB Exporters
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

  let activeConceptSlot = 'A';
  let currentConceptName = 'Concept A · ZAAM B72';
  let currentArchitectMeta = null;
  const savedConcepts = loadLocalConcepts();

  // Automated Interior Architect UI state
  const archUiState = {
    scope: 'all',         // 'all' | 'living' | 'bedroom'
    mode: 'kalkmat',      // 'kalkmat' | 'pure'
    tintCeilings: true,
    activeComboId: 243,   // Default highlighted Wada #243 (Bed Craft industrial match)
    activePresetId: null,
    permutation: 0,
    collection: 0,
    search: '',
    seedHex: null,
    undoSnapshot: null,
  };

  // =========================================================================
  // 1. ACCESSIBLE TABLIST WIRING (Selection follows focus + hidden="until-found")
  // =========================================================================
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function selectTab(targetTab, focusIt = false) {
    if (!targetTab) return;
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
  // 3. TAB — WALL PAINT & BACKSPLASH STUDIO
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
    refreshArchitectAudit();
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

  const sheenBtns = Array.from(document.querySelectorAll('[data-sheen]'));
  sheenBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sheenBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      appState.wallSheen = Number(btn.dataset.sheen);
      applyPaintHex(customWallColorInput.value);
    });
  });

  // =========================================================================
  // 4. TAB — BRUYNZEEL KITCHEN & WINE COOLER STUDIO
  // =========================================================================
  const kitchenVariantBtns = Array.from(document.querySelectorAll('[data-kitchen-variant]'));
  kitchenVariantBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      kitchenVariantBtns.forEach((b) => b.classList.remove('is-active'));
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
  const syncLedSlider = bindRangeSlider(ledSlider, (val) => {
    appState.underCabLed = val / 100;
    ledReadout.textContent = `${val}%`;
    kitchen.setUnderCabinetLedIntensity(appState.underCabLed);
  });

  // =========================================================================
  // 5. TAB — FURNITURE, BED CRAFT, CLOSET, WINDOW DRESSING & LAUNDRY UNIT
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
    refreshArchitectAudit(items);
  }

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
    btn.dataset.hex = sw.hex;
    btn.innerHTML = `<span class="swatch-chip" style="background:${sw.hex}"></span><span class="swatch-name">${sw.name}</span>`;
    btn.addEventListener('click', () => {
      Array.from(sofaSwatchBox.children).forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      furniture.updateConfig({ sofaHex: sw.hex });
      refreshArchitectAudit();
    });
    sofaSwatchBox.appendChild(btn);
  });

  const sofaStyleBtns = Array.from(document.querySelectorAll('[data-sofa-style]'));
  sofaStyleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sofaStyleBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ sofaStyle: btn.dataset.sofaStyle });
    });
  });

  const tvSizeBtns = Array.from(document.querySelectorAll('[data-tv-size]'));
  tvSizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tvSizeBtns.forEach((b) => b.classList.remove('is-active'));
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
  closetFinishSelect.value = furniture.state.closetFinish;
  closetFinishSelect.addEventListener('change', () => {
    furniture.updateConfig({ closetFinish: closetFinishSelect.value });
  });

  const closetHeightBtns = Array.from(document.querySelectorAll('[data-closet-height]'));
  closetHeightBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      closetHeightBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ closetHeightCm: Number(btn.dataset.closetHeight) });
    });
  });

  const closetDoorBtns = Array.from(document.querySelectorAll('[data-closet-doors]'));
  closetDoorBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      closetDoorBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ closetDoorType: btn.dataset.closetDoors });
    });
  });

  document.getElementById('btn-toggle-closet-open').addEventListener('click', () => {
    furniture.toggleClosetOpen();
  });

  // B Bright Bed Craft Size (140 / 160 / 180 cm) & Nightstand Craft 2-laden Controls
  const bedWidthBtns = Array.from(document.querySelectorAll('[data-bed-width]'));
  bedWidthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      bedWidthBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ bedWidthCm: Number(btn.dataset.bedWidth) });
      refreshClearances();
    });
  });

  const nightstandBtns = Array.from(document.querySelectorAll('[data-nightstand-style]'));
  nightstandBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      nightstandBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      furniture.updateConfig({ nightstandStyle: btn.dataset.nightstandStyle });
    });
  });

  const bedDuvetInput = document.getElementById('bed-duvet-hex');
  const bedThrowInput = document.getElementById('bed-throw-hex');
  const bedPillowInput = document.getElementById('bed-pillow-hex');
  const livingRugInput = document.getElementById('living-rug-hex');

  bedDuvetInput.addEventListener('input', () => {
    furniture.updateConfig({ duvetHex: bedDuvetInput.value });
  });
  bedThrowInput.addEventListener('input', () => {
    furniture.updateConfig({ bedThrowHex: bedThrowInput.value });
    refreshArchitectAudit();
  });
  bedPillowInput.addEventListener('input', () => {
    furniture.updateConfig({
      bedAccentPillowHex: bedPillowInput.value,
      sofaAccentHex: bedPillowInput.value,
    });
    refreshArchitectAudit();
  });
  livingRugInput.addEventListener('input', () => {
    furniture.updateConfig({ rugHex: livingRugInput.value });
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
  // 6. TAB — POST-HANDOVER SHOWER SCREEN & AS-BUILT WET-ROOM SANDBOX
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
  const wetTileSelect = document.getElementById('wet-tile-select');
  const wetVanitySelect = document.getElementById('wet-vanity-select');
  const wetTapSelect = document.getElementById('wet-tap-select');

  Object.values(TILE_PRESETS).forEach((tp) => {
    const opt = document.createElement('option');
    opt.value = tp.id;
    opt.textContent = tp.name;
    wetTileSelect.appendChild(opt);
  });

  chkUnlockWet.addEventListener('change', () => {
    appState.sandboxWetroomsUnlocked = chkUnlockWet.checked;
    wetSandboxControls.hidden = !chkUnlockWet.checked;
    if (!chkUnlockWet.checked) {
      appState.wetTilePreset = 'heldergrijs';
      appState.vanityFinish = 'nebraska_eiken';
      appState.tapFinish = 'chrome';
      appState.radiatorFinish = 'white';
      mats.applyWetroomTilePreset('heldergrijs');
      wetrooms.setVanityWoodFinish('nebraska_eiken');
      wetrooms.setTapAndRadiatorFinish('chrome', 'white');
      wetTileSelect.value = 'heldergrijs';
      wetVanitySelect.value = 'nebraska_eiken';
      wetTapSelect.value = 'chrome';
    }
  });

  wetTileSelect.addEventListener('change', () => {
    appState.wetTilePreset = wetTileSelect.value;
    mats.applyWetroomTilePreset(appState.wetTilePreset);
  });

  wetVanitySelect.addEventListener('change', (e) => {
    appState.vanityFinish = e.target.value;
    wetrooms.setVanityWoodFinish(appState.vanityFinish);
  });

  wetTapSelect.addEventListener('change', (e) => {
    appState.tapFinish = e.target.value;
    appState.radiatorFinish = appState.tapFinish === 'matte_black' ? 'matte_black' : 'white';
    wetrooms.setTapAndRadiatorFinish(appState.tapFinish, appState.radiatorFinish);
  });

  // =========================================================================
  // 7. TAB — ZAANDAM DAYLIGHT, MOTORIZED SOUTH SCREENS & GRAPHICS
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
  const syncScreenSlider = bindRangeSlider(screenSlider, (val) => {
    appState.solarScreenPct = val;
    screenReadout.textContent = `${val}%`;
    const frac = val / 100;
    shell.setSolarScreenDrop(frac);
    lighting.setScreenAttenuation(frac);
  });

  const lightsModeBtns = Array.from(document.querySelectorAll('[data-lights-mode]'));
  lightsModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      lightsModeBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      lighting.setInteriorLightsMode(btn.dataset.lightsMode);
    });
  });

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
  // 8. CANONICAL CONCEPT v2 SERIALIZE & 100%-COVERAGE RESTORE
  // =========================================================================
  function serializeConcept({ includeCamera = false, customName = null } = {}) {
    const wallColors = {};
    for (const [zone, mat] of mats.wallMaterials.entries()) {
      wallColors[zone] = mat.userData.hex;
    }

    const pose = controls.getPlayerPose();
    return normalizeConcept({
      v: 2,
      name: customName || currentConceptName || `Concept ${activeConceptSlot}`,
      architectMeta: currentArchitectMeta,
      wallColors,
      appState: {
        wallSheen: appState.wallSheen,
        kitchenVariant: appState.kitchenVariant,
        backsplashMode: appState.backsplashMode,
        underCabLed: appState.underCabLed,
        showerScreenStyle: appState.showerScreenStyle,
        showerScreenWidth: appState.showerScreenWidth,
        sandboxWetroomsUnlocked: appState.sandboxWetroomsUnlocked,
        wetTilePreset: appState.wetTilePreset,
        vanityFinish: appState.vanityFinish,
        tapFinish: appState.tapFinish,
        radiatorFinish: appState.radiatorFinish,
        laundryLayout: appState.laundryLayout,
        laundryFinish: appState.laundryFinish,
        solarScreenPct: appState.solarScreenPct,
      },
      furnitureState: { ...furniture.state },
      furnitureTransforms: furniture.getTransforms(),
      timeOfDay: lighting.getTimeOfDay(),
      interiorLightsMode: lighting.getInteriorLightsMode?.() || 'auto',
      openDoors: includeCamera ? Array.from(shell.getOpenDoorSet()) : null,
      cameraPose: includeCamera
        ? {
            x: pose.x,
            y: pose.y,
            z: pose.z,
            yawDeg: pose.yawDeg,
            pitchDeg: pose.pitchDeg,
            mode: pose.mode,
            isCrouching: pose.isCrouching,
          }
        : null,
    });
  }

  function restoreConcept(rawConcept, { restoreCamera = false } = {}) {
    if (!rawConcept) return;
    const data = normalizeConcept(rawConcept);
    currentConceptName = data.name || currentConceptName;
    currentArchitectMeta = data.architectMeta || null;

    // 1. App state & fixed architectural subsystems
    Object.assign(appState, data.appState);
    sheenBtns.forEach((b) => b.classList.toggle('is-active', Math.abs(Number(b.dataset.sheen) - appState.wallSheen) < 0.02));

    for (const [zone, hex] of Object.entries(data.wallColors)) {
      mats.setWallColor(zone, hex, appState.wallSheen);
    }
    syncWallColorUiToZone(appState.wallTarget);

    // Kitchen
    kitchen.setKitchenVariant(appState.kitchenVariant);
    kitchenVariantBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.kitchenVariant === appState.kitchenVariant));
    kitchen.setBacksplashMode(appState.backsplashMode);
    backsplashSelect.value = appState.backsplashMode;
    const ledPct = Math.round((appState.underCabLed ?? 1) * 100);
    ledSlider.value = String(ledPct);
    syncLedSlider();
    ledReadout.textContent = `${ledPct}%`;
    kitchen.setUnderCabinetLedIntensity(appState.underCabLed ?? 1);

    // Wetrooms & Laundry unit
    showerStyleSelect.value = appState.showerScreenStyle;
    showerWidthSelect.value = Number(appState.showerScreenWidth).toFixed(2);
    wetrooms.setShowerScreen(appState.showerScreenStyle, appState.showerScreenWidth);

    chkUnlockWet.checked = Boolean(appState.sandboxWetroomsUnlocked);
    wetSandboxControls.hidden = !appState.sandboxWetroomsUnlocked;
    const effTile = appState.sandboxWetroomsUnlocked ? appState.wetTilePreset : 'heldergrijs';
    const effVanity = appState.sandboxWetroomsUnlocked ? appState.vanityFinish : 'nebraska_eiken';
    const effTap = appState.sandboxWetroomsUnlocked ? appState.tapFinish : 'chrome';
    const effRad = appState.sandboxWetroomsUnlocked ? appState.radiatorFinish : 'white';
    wetTileSelect.value = effTile;
    wetVanitySelect.value = effVanity;
    wetTapSelect.value = effTap;
    mats.applyWetroomTilePreset(effTile);
    wetrooms.setVanityWoodFinish(effVanity);
    wetrooms.setTapAndRadiatorFinish(effTap, effRad);

    wetrooms.setLaundryUnit(appState.laundryLayout, appState.laundryFinish);
    laundryFinishSelect.value = appState.laundryFinish;
    laundryLayoutBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.laundryLayout === appState.laundryLayout));

    // Solar screens, daylight & interior lights
    screenSlider.value = String(appState.solarScreenPct || 0);
    syncScreenSlider();
    screenReadout.textContent = `${appState.solarScreenPct || 0}%`;
    shell.setSolarScreenDrop((appState.solarScreenPct || 0) / 100);
    lighting.setScreenAttenuation((appState.solarScreenPct || 0) / 100);

    timeSlider.value = String(data.timeOfDay);
    syncTimeSlider();
    timeReadout.textContent = formatTime(data.timeOfDay);
    lighting.setTimeOfDay(data.timeOfDay);

    lighting.setInteriorLightsMode(data.interiorLightsMode || 'auto');
    lightsModeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.lightsMode === (data.interiorLightsMode || 'auto')));

    // 2. Furniture, Bed Craft, textiles & nudged coordinates
    const fs = data.furnitureState;
    furniture.updateConfig(fs);
    furniture.setTransforms(data.furnitureTransforms);

    // Sync all Furniture & Bed Craft UI controls
    winTypeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.windowType === fs.windowDressingType));
    plissePosBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.plissePos === fs.plissePosition));
    winColorInput.value = fs.windowDressingHex;
    Array.from(winSwatchBox.children).forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hex.toLowerCase() === fs.windowDressingHex.toLowerCase());
    });

    Array.from(sofaSwatchBox.children).forEach((el) => {
      el.classList.toggle('is-selected', (el.dataset.hex || '').toLowerCase() === fs.sofaHex.toLowerCase());
    });
    sofaStyleBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.sofaStyle === fs.sofaStyle));
    tvSizeBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.tvSize) === Number(fs.tvInches)));

    closetFinishSelect.value = fs.closetFinish;
    closetHeightBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.closetHeight) === Number(fs.closetHeightCm)));
    closetDoorBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.closetDoors === fs.closetDoorType));

    bedWidthBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.bedWidth) === Number(fs.bedWidthCm)));
    nightstandBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.nightstandStyle === fs.nightstandStyle));
    bedDuvetInput.value = fs.duvetHex;
    bedThrowInput.value = fs.bedThrowHex;
    bedPillowInput.value = fs.bedAccentPillowHex;
    livingRugInput.value = fs.rugHex;

    const setChk = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };
    setChk('chk-dining-table', fs.showDiningTable);
    setChk('chk-surround-spk', fs.showSurroundSpeakers);
    setChk('chk-bedroom-desk', fs.showBedroomDesk);
    setChk('chk-plisse-kitchen', fs.plisseOnKitchenWindow);
    setChk('chk-curtains-closed', fs.curtainClosed);

    // 3. Optional camera pose & open doors from shared URL
    if (restoreCamera) {
      if (Array.isArray(data.openDoors)) {
        const openSet = new Set(data.openDoors);
        for (const [doorId, entry] of shell.animatedDoors.entries()) {
          entry.isOpen = openSet.has(doorId);
          entry.targetAngle = entry.isOpen ? entry.openAngle : 0;
          entry.currentAngle = entry.targetAngle;
          entry.pivot.rotation.y = entry.currentAngle;
        }
      }
      if (data.cameraPose) {
        const cp = data.cameraPose;
        if (cp.mode === 'dollhouse') {
          controls.setViewMode('dollhouse');
        } else {
          controls.setViewMode('fps');
          controls.player.isCrouching = Boolean(cp.isCrouching);
          controls.setCameraPose(cp.x, cp.y, cp.z, cp.yawDeg, cp.pitchDeg);
        }
      }
    }

    if (data.architectMeta?.comboId) {
      archUiState.activeComboId = data.architectMeta.comboId;
      archUiState.activePresetId = data.architectMeta.presetId || null;
      highlightSelectedArchitectCards();
    }

    refreshClearances();
    drawMinimap();
  }

  // =========================================================================
  // 9. AUTOMATED INTERIOR DESIGN ARCHITECT (SANZO WADA 159 COLORS / 348 COMBOS)
  // =========================================================================
  const auditScoreBadge = document.getElementById('architect-score-badge');
  const auditListEl = document.getElementById('architect-audit-list');
  const archScopeSelect = document.getElementById('arch-scope-select');
  const archModeBtns = Array.from(document.querySelectorAll('[data-arch-mode]'));
  const chkArchCeilings = document.getElementById('chk-arch-ceilings');
  const btnArchPermute = document.getElementById('btn-arch-permute');
  const btnArchUndo = document.getElementById('btn-arch-undo');
  const curatedListEl = document.getElementById('curated-styles-list');
  const wadaCollBtns = Array.from(document.querySelectorAll('[data-wada-coll]'));
  const wadaSearchInput = document.getElementById('wada-search-input');
  const wadaMatchCountEl = document.getElementById('wada-match-count');
  const wadaCombosListEl = document.getElementById('wada-combos-list');
  const btnSeedWall = document.getElementById('btn-wada-seed-wall');
  const btnSeedSofa = document.getElementById('btn-wada-seed-sofa');
  const btnSeedClear = document.getElementById('btn-wada-seed-clear');

  function refreshArchitectAudit(precomputedClearances = null) {
    if (!auditListEl || !auditScoreBadge) return;
    const clearances = precomputedClearances || furniture.evaluateClearances();
    const wallColors = {};
    for (const [zone, mat] of mats.wallMaterials.entries()) {
      wallColors[zone] = mat.userData.hex;
    }
    const audit = evaluateArchitectAudit(
      { wallColors, appState, furnitureState: furniture.state },
      clearances
    );

    auditScoreBadge.textContent = `Score: ${audit.overallScore}/100`;
    auditScoreBadge.className = audit.overallScore >= 85 ? 'badge-ok' : audit.overallScore >= 70 ? 'badge-tip' : 'badge-warn';

    const nodes = audit.metrics.map((m) => {
      const row = document.createElement('div');
      row.className = 'audit-item';
      const symbol = m.status === 'ok' ? '✓' : m.status === 'tip' ? '✦' : '⚠';
      const badgeCls = m.status === 'ok' ? 'badge-ok' : m.status === 'tip' ? 'badge-tip' : 'badge-warn';
      const head = document.createElement('div');
      head.className = 'audit-item-head';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = m.title;
      const statusSpan = document.createElement('span');
      statusSpan.className = badgeCls;
      statusSpan.textContent = `${symbol} ${m.status === 'ok' ? 'Optimaal' : m.status === 'tip' ? 'Advies' : 'Let op'}`;
      head.append(titleSpan, statusSpan);

      const detail = document.createElement('div');
      detail.className = 'audit-item-detail';
      detail.textContent = m.detail;
      row.append(head, detail);
      return row;
    });
    auditListEl.replaceChildren(...nodes);
  }

  function buildProportionBar(comboId, permutation = 0) {
    const roles = assign60_30_10Roles(comboId, permutation);
    const bar = document.createElement('div');
    bar.className = 'proportion-bar';
    const segs = roles.combo.size >= 4
      ? [
          [roles.primary60.hex, '58%', `60% Basis: ${roles.primary60.name}`],
          [roles.secondary30.hex, '26%', `30% Accentwand/Stof: ${roles.secondary30.name}`],
          [roles.accent10A.hex, '8%', `10% Accent A: ${roles.accent10A.name}`],
          [roles.accent10B.hex, '8%', `10% Accent B: ${roles.accent10B.name}`],
        ]
      : [
          [roles.primary60.hex, '60%', `60% Basis: ${roles.primary60.name}`],
          [roles.secondary30.hex, '30%', `30% Accentwand/Stof: ${roles.secondary30.name}`],
          [roles.accent10A.hex, '10%', `10% Textielaccent: ${roles.accent10A.name}`],
        ];
    for (const [hex, widthPct, tip] of segs) {
      const s = document.createElement('span');
      s.className = 'proportion-seg';
      s.style.width = widthPct;
      s.style.background = hex;
      s.title = `${tip} (${hex})`;
      bar.appendChild(s);
    }
    return bar;
  }

  function recordUndoSnapshot() {
    archUiState.undoSnapshot = serializeConcept({ includeCamera: false });
    btnArchUndo.disabled = false;
  }

  function highlightSelectedArchitectCards() {
    Array.from(curatedListEl.children).forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.presetId === archUiState.activePresetId);
    });
    Array.from(wadaCombosListEl.children).forEach((card) => {
      card.classList.toggle('is-selected', Number(card.dataset.comboId) === archUiState.activeComboId && !archUiState.activePresetId);
    });
  }

  function applyArchitectCombo(comboId, preset = null, keepPermutation = false) {
    recordUndoSnapshot();
    archUiState.activeComboId = Number(comboId);
    archUiState.activePresetId = preset ? preset.id : null;
    if (!keepPermutation) {
      archUiState.permutation = preset ? preset.permutation : 0;
    }

    const base = serializeConcept({ includeCamera: false });
    const res = preset && !keepPermutation
      ? applyCuratedB72Preset(base, preset.id, {
          mode: archUiState.mode,
          scope: archUiState.scope,
          tintCeilings: archUiState.tintCeilings,
        })
      : applyWadaCombinationToConcept(base, archUiState.activeComboId, {
          scope: archUiState.scope,
          mode: archUiState.mode,
          permutation: archUiState.permutation,
          tintCeilings: archUiState.tintCeilings,
          presetMeta: preset,
        });

    restoreConcept(res.concept, { restoreCamera: false });
    highlightSelectedArchitectCards();
    showToast(` Toegepast: ${res.concept.name} (${archUiState.mode === 'kalkmat' ? 'Architectuur Kalkmat' : 'Puur Sanzo Wada'})`);
  }

  function renderCuratedPresets() {
    const cards = CURATED_B72_STYLES.map((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'style-card';
      btn.dataset.presetId = preset.id;

      const top = document.createElement('div');
      top.className = 'style-card-top';
      const title = document.createElement('span');
      title.className = 'style-card-title';
      title.textContent = preset.title;
      const tag = document.createElement('span');
      tag.className = 'section-hint';
      tag.textContent = `#${preset.comboId}`;
      top.append(title, tag);

      const bar = buildProportionBar(preset.comboId, preset.permutation);
      const sub = document.createElement('div');
      sub.className = 'style-card-sub';
      sub.textContent = preset.rationale;

      btn.append(top, bar, sub);
      btn.addEventListener('click', () => applyArchitectCombo(preset.comboId, preset, false));
      return btn;
    });
    curatedListEl.replaceChildren(...cards);
  }

  function renderWadaCombinationsList() {
    const res = queryWadaCombinations({
      collection: archUiState.collection,
      search: archUiState.search,
      seedHex: archUiState.seedHex,
      limit: 42,
    });
    wadaMatchCountEl.textContent = `${res.totalMatching} combo's`;

    const cards = res.items.map((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wada-combo-card';
      btn.dataset.comboId = String(item.id);

      const top = document.createElement('div');
      top.className = 'style-card-top';
      const title = document.createElement('span');
      title.className = 'style-card-title';
      title.textContent = `Sanzo Wada #${item.id}`;
      const scoreSpan = document.createElement('span');
      scoreSpan.className = 'badge-ok';
      scoreSpan.textContent = `${item.score}% B72 match`;
      top.append(title, scoreSpan);

      const bar = buildProportionBar(item.id, 0);
      const names = document.createElement('div');
      names.className = 'style-card-sub';
      const reasonSuffix = item.reasons.length ? ` — ${item.reasons[0].trim()}` : '';
      names.textContent = `${item.swatches.map((s) => `${s.name} (C${s.collection})`).join(' · ')}${reasonSuffix}`;

      btn.append(top, bar, names);
      btn.addEventListener('click', () => applyArchitectCombo(item.id, null, false));
      return btn;
    });

    if (cards.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'micro-spec';
      empty.textContent = 'Geen Sanzo Wada combinatie gevonden voor deze zoekterm.';
      wadaCombosListEl.replaceChildren(empty);
    } else {
      wadaCombosListEl.replaceChildren(...cards);
    }
    highlightSelectedArchitectCards();
  }

  archScopeSelect.addEventListener('change', () => {
    archUiState.scope = archScopeSelect.value;
  });

  archModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      archModeBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      archUiState.mode = btn.dataset.archMode;
      const activePreset = CURATED_B72_STYLES.find((p) => p.id === archUiState.activePresetId) || null;
      if (currentArchitectMeta?.comboId) {
        applyArchitectCombo(currentArchitectMeta.comboId, activePreset, true);
      }
    });
  });

  chkArchCeilings.addEventListener('change', () => {
    archUiState.tintCeilings = chkArchCeilings.checked;
  });

  btnArchPermute.addEventListener('click', () => {
    archUiState.permutation = (archUiState.permutation + 1) % 4;
    const activePreset = CURATED_B72_STYLES.find((p) => p.id === archUiState.activePresetId) || null;
    applyArchitectCombo(archUiState.activeComboId, activePreset, true);
  });

  btnArchUndo.addEventListener('click', () => {
    if (!archUiState.undoSnapshot) return;
    restoreConcept(archUiState.undoSnapshot, { restoreCamera: false });
    archUiState.undoSnapshot = null;
    btnArchUndo.disabled = true;
    showToast('Vorige interieurstijl hersteld');
  });

  wadaCollBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wadaCollBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      archUiState.collection = Number(btn.dataset.wadaColl);
      renderWadaCombinationsList();
    });
  });

  wadaSearchInput.addEventListener('input', () => {
    archUiState.search = wadaSearchInput.value;
    renderWadaCombinationsList();
  });

  const setWadaSeed = (hex, label) => {
    archUiState.seedHex = hex;
    btnSeedClear.hidden = !hex;
    renderWadaCombinationsList();
    if (hex) showToast(`Sanzo Wada gesorteerd op harmonie met ${label} (${hex})`);
  };

  btnSeedWall.addEventListener('click', () => {
    btnSeedWall.classList.add('is-active');
    btnSeedSofa.classList.remove('is-active');
    setWadaSeed(customWallColorInput.value, 'huidige muurkleur');
  });
  btnSeedSofa.addEventListener('click', () => {
    btnSeedSofa.classList.add('is-active');
    btnSeedWall.classList.remove('is-active');
    setWadaSeed(furniture.state.sofaHex, 'bankkleur');
  });
  btnSeedClear.addEventListener('click', () => {
    btnSeedWall.classList.remove('is-active');
    btnSeedSofa.classList.remove('is-active');
    setWadaSeed(null, '');
  });

  renderCuratedPresets();
  renderWadaCombinationsList();
  refreshClearances();

  // =========================================================================
  // 10. CONCEPT A / B / C SLOTS + ACCESSIBLE SHARE DIALOG & URL HYDRATION
  // =========================================================================
  const conceptSlotBtns = Array.from(document.querySelectorAll('[data-concept-slot]'));
  const btnSaveConcept = document.getElementById('btn-save-concept');
  const shareDialog = document.getElementById('share-dialog');
  const shareNameInput = document.getElementById('share-concept-name');
  const shareSlotTag = document.getElementById('share-active-slot-tag');
  const shareUrlOutput = document.getElementById('share-url-output');
  const shareUrlLenEl = document.getElementById('share-url-length');
  const btnCopyShareUrl = document.getElementById('btn-copy-share-url');
  const copyLiveStatus = document.getElementById('copy-live-status');
  const chkShareCamera = document.getElementById('chk-share-camera');
  const shareModeRadios = Array.from(document.querySelectorAll('input[name="share-mode"]'));
  const btnNativeShare = document.getElementById('btn-native-share');
  const btnDownloadJson = document.getElementById('btn-download-concept-json');
  const btnImportJson = document.getElementById('btn-import-concept-json');
  const inputImportJson = document.getElementById('input-import-concept-json');
  const btnResetDefault = document.getElementById('btn-reset-default-concept');

  const sharedBanner = document.getElementById('shared-concept-banner');
  const sharedTitleEl = document.getElementById('shared-concept-title');
  const sharedBundleSwitcher = document.getElementById('shared-bundle-switcher');
  const btnSaveSharedLocal = document.getElementById('btn-save-shared-local');
  const btnDismissShared = document.getElementById('btn-dismiss-shared-banner');

  function refreshConceptSlotUi() {
    for (const btn of conceptSlotBtns) {
      const slot = btn.dataset.conceptSlot;
      const saved = savedConcepts[slot];
      btn.classList.toggle('is-active', slot === activeConceptSlot);
      const dot = btn.querySelector('.slot-dot');
      if (dot) dot.classList.toggle('is-saved', Boolean(saved));
      btn.title = saved
        ? `Concept ${slot}: "${saved.name}" — Klik om te laden (of kies Opslaan om bij te werken)`
        : `Concept ${slot} (leeg) — Klik om huidig ontwerp hier op te slaan`;
    }
  }
  refreshConceptSlotUi();

  function saveToSlot(slot, customName = null) {
    activeConceptSlot = slot;
    const nameToUse = customName || (currentConceptName && !currentConceptName.startsWith('Concept ')
      ? currentConceptName
      : `Concept ${slot} · ZAAM B72`);
    const snap = serializeConcept({ includeCamera: true, customName: nameToUse });
    const stored = saveLocalConceptSlot(slot, snap);
    savedConcepts[slot] = stored;
    currentConceptName = stored.name;
    refreshConceptSlotUi();
    return stored;
  }

  conceptSlotBtns.forEach((btn) => {
    const slot = btn.dataset.conceptSlot;
    btn.addEventListener('click', (e) => {
      activeConceptSlot = slot;
      if (e.shiftKey || !savedConcepts[slot]) {
        const stored = saveToSlot(slot);
        showToast(`Opgeslagen onder Concept ${slot}: "${stored.name}"`);
      } else {
        restoreConcept(savedConcepts[slot], { restoreCamera: false });
        refreshConceptSlotUi();
        showToast(`Geladen: Concept ${slot} ("${savedConcepts[slot].name}")`);
      }
    });
  });

  btnSaveConcept.addEventListener('click', () => {
    const stored = saveToSlot(activeConceptSlot);
    showToast(`Concept ${activeConceptSlot} bijgewerkt ("${stored.name}")`);
  });

  // Share Dialog wiring (Modern Web Guidance native <dialog> + showModal() + copy-button live status)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    btnNativeShare.hidden = false;
  }

  // Fallback backdrop click dismissal where HTMLDialogElement.closedBy is not yet implemented
  if (typeof shareDialog.closedBy === 'undefined') {
    shareDialog.addEventListener('click', (e) => {
      if (e.target === shareDialog) shareDialog.close();
    });
  }
  document.getElementById('btn-close-share-dialog').addEventListener('click', () => shareDialog.close());

  function getSelectedShareMode() {
    const checked = shareModeRadios.find((r) => r.checked);
    return checked ? checked.value : 'single';
  }

  async function regenerateShareLink() {
    const includeCamera = chkShareCamera.checked;
    const typedName = shareNameInput.value.trim() || `Concept ${activeConceptSlot} · ZAAM B72`;
    currentConceptName = typedName;
    const activeSnap = serializeConcept({ includeCamera, customName: typedName });

    let mode = getSelectedShareMode();
    const slotsForBundle = {
      ...savedConcepts,
      [activeConceptSlot]: activeSnap,
    };

    const res = await buildShareUrl(window.location.href, {
      mode,
      concept: activeSnap,
      slotsMap: slotsForBundle,
      activeSlot: activeConceptSlot,
      includeCamera,
    });
    shareUrlOutput.value = res.url;
    shareUrlLenEl.textContent = `${res.url.length} tekens`;
    return { url: res.url, concept: activeSnap };
  }

  async function openShareDialog() {
    if (controls.fpControls?.isLocked) {
      controls.fpControls.unlock();
    }
    shareSlotTag.textContent = `Actief: Concept ${activeConceptSlot}`;
    shareNameInput.value = currentConceptName || savedConcepts[activeConceptSlot]?.name || `Brendan's B72 · Concept ${activeConceptSlot}`;
    copyLiveStatus.classList.remove('is-visible');
    copyLiveStatus.textContent = '';
    await regenerateShareLink();
    if (!shareDialog.open) {
      shareDialog.showModal();
    }
  }

  document.getElementById('btn-open-share-top').addEventListener('click', openShareDialog);
  document.getElementById('btn-open-share-footer').addEventListener('click', openShareDialog);
  shareNameInput.addEventListener('input', () => { regenerateShareLink(); });
  chkShareCamera.addEventListener('change', () => { regenerateShareLink(); });
  shareModeRadios.forEach((r) => r.addEventListener('change', () => { regenerateShareLink(); }));

  let copyStatusTimer = null;
  function announceCopyStatus(message) {
    copyLiveStatus.textContent = message;
    copyLiveStatus.classList.add('is-visible');
    if (copyStatusTimer) clearTimeout(copyStatusTimer);
    copyStatusTimer = setTimeout(() => {
      copyLiveStatus.classList.remove('is-visible');
    }, 2200);
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fall through to selection copy fallback
      }
    }
    try {
      shareUrlOutput.focus();
      shareUrlOutput.select();
      return document.execCommand('copy');
    } catch (_) {
      return false;
    }
  }

  btnCopyShareUrl.addEventListener('click', async () => {
    const { url, concept } = await regenerateShareLink();
    // Auto-save current concept in active local slot & sync browser address bar so bookmarking/refreshing matches too!
    savedConcepts[activeConceptSlot] = saveLocalConceptSlot(activeConceptSlot, concept);
    refreshConceptSlotUi();
    try {
      window.history.replaceState(null, '', url);
    } catch (_) {}

    const ok = await copyTextSafe(url);
    announceCopyStatus(ok ? 'Link gekopieerd!' : 'Selecteer & kopieer URL');
  });

  btnNativeShare.addEventListener('click', async () => {
    const { url, concept } = await regenerateShareLink();
    savedConcepts[activeConceptSlot] = saveLocalConceptSlot(activeConceptSlot, concept);
    refreshConceptSlotUi();
    try {
      await navigator.share({
        title: `ZAAM De Werf B72 — ${concept.name}`,
        text: `Bekijk mijn 3D interieurconcept "${concept.name}" voor appartement B72:`,
        url,
      });
    } catch (_) {}
  });

  btnDownloadJson.addEventListener('click', () => {
    const snap = serializeConcept({
      includeCamera: true,
      customName: shareNameInput.value.trim() || currentConceptName,
    });
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    const safeSlug = snap.name.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 40);
    a.download = `ZAAM_B72_${safeSlug}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    showToast('Concept .JSON bestand gedownload');
  });

  btnImportJson.addEventListener('click', () => inputImportJson.click());
  inputImportJson.addEventListener('change', async () => {
    const file = inputImportJson.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt);
      restoreConcept(parsed, { restoreCamera: true });
      shareNameInput.value = currentConceptName;
      await regenerateShareLink();
      showToast(`Geïmporteerd: "${currentConceptName}"`);
    } catch (_) {
      showToast('Kon .JSON bestand niet lezen');
    }
    inputImportJson.value = '';
  });

  btnResetDefault.addEventListener('click', async () => {
    const def = createDefaultConcept('Standaard B72 (As-Built)');
    restoreConcept(def, { restoreCamera: false });
    furniture.resetTransforms();
    refreshClearances();
    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('c');
      cleanUrl.searchParams.delete('bundle');
      window.history.replaceState(null, '', cleanUrl.toString());
    } catch (_) {}
    if (shareDialog.open) await regenerateShareLink();
    showToast('B72 teruggezet naar standaard as-built instellingen');
  });

  // Hydrate shared concept automatically when a friend opens ?c=... or ?bundle=...
  let activeSharedPayload = null;
  async function hydrateFromIncomingUrl() {
    const parsed = await parseSharedFromUrl(window.location.href);
    if (!parsed) return;
    if (parsed.type === 'error') {
      showToast('Gedeelde concept-link kon niet worden gelezen — standaard B72 geladen', 4200);
      return;
    }

    activeSharedPayload = parsed;
    restoreConcept(parsed.concept, { restoreCamera: true });
    sharedTitleEl.textContent = parsed.concept.name;
    sharedBanner.hidden = false;

    if (parsed.type === 'bundle' && parsed.slots) {
      const slotKeys = CONCEPT_SLOTS.filter((s) => Boolean(parsed.slots[s]));
      if (slotKeys.length > 1) {
        sharedBundleSwitcher.hidden = false;
        const btns = slotKeys.map((slotKey) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `pill-btn${slotKey === parsed.activeSlot ? ' is-active' : ''}`;
          b.textContent = `${slotKey}: ${parsed.slots[slotKey].name.slice(0, 18)}`;
          b.addEventListener('click', () => {
            Array.from(sharedBundleSwitcher.children).forEach((el) => el.classList.remove('is-active'));
            b.classList.add('is-active');
            parsed.activeSlot = slotKey;
            restoreConcept(parsed.slots[slotKey], { restoreCamera: true });
            sharedTitleEl.textContent = parsed.slots[slotKey].name;
          });
          return b;
        });
        sharedBundleSwitcher.replaceChildren(...btns);
      }
    }
    showToast(`Gedeeld concept geladen: "${parsed.concept.name}"`, 3600);
  }

  btnSaveSharedLocal.addEventListener('click', () => {
    if (activeSharedPayload?.type === 'bundle' && activeSharedPayload.slots) {
      for (const s of CONCEPT_SLOTS) {
        if (activeSharedPayload.slots[s]) {
          savedConcepts[s] = saveLocalConceptSlot(s, activeSharedPayload.slots[s]);
        }
      }
      refreshConceptSlotUi();
      showToast('Alle gedeelde concepten opgeslagen in jouw Concept A/B/C slots!');
    } else {
      const stored = saveToSlot(activeConceptSlot, currentConceptName);
      showToast(`Opgeslagen in jouw studio onder Concept ${activeConceptSlot} ("${stored.name}")`);
    }
  });

  btnDismissShared.addEventListener('click', () => {
    sharedBanner.hidden = true;
  });

  hydrateFromIncomingUrl();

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
  // 11. LIVE INTERACTIVE 2D B72 FLOORPLAN MINIMAP (with Player FOV Cone!)
  // =========================================================================
  const mapCanvas = document.getElementById('minimap-canvas');
  const mapCtx = mapCanvas.getContext('2d');
  const coordsEl = document.getElementById('minimap-coords');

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
    if (appState.kitchenVariant === 'winecooler') {
      mapCtx.fillStyle = 'rgba(212, 175, 114, 0.72)';
      for (const [sx, sz] of [[1.56, 1.535], [2.06, 1.535], [1.56, 2.419], [2.06, 2.419]]) {
        const sp = mapToPx(sx, sz);
        mapCtx.beginPath();
        mapCtx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
        mapCtx.fill();
      }
    }
    // Furniture footprints (incl. exact 149 x 208 cm Bed Craft)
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
  // 12. HOVER BANNER, TOASTS & CALLBACK HOOKS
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
    serializeConcept,
    restoreConcept,
    openShareDialog,
    applyArchitectPreset(presetId) {
      const preset = CURATED_B72_STYLES.find((p) => p.id === presetId);
      if (preset) applyArchitectCombo(preset.comboId, preset, false);
    },
    applyWadaCombo(comboId) {
      applyArchitectCombo(comboId, null, false);
    },
    async getShareUrl(opts = {}) {
      const snap = serializeConcept({ includeCamera: Boolean(opts.includeCamera), customName: opts.name || currentConceptName });
      const res = await buildShareUrl(window.location.href, {
        mode: opts.mode || 'single',
        concept: snap,
        slotsMap: { ...savedConcepts, [activeConceptSlot]: snap },
        activeSlot: activeConceptSlot,
        includeCamera: Boolean(opts.includeCamera),
      });
      return res.url;
    },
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
      showToast(`Geselecteerd meubel: ${itemId} (verplaatsbaar onder tab Meubels & Bed)`);
    },
  };
}
