import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { BLOOM_CONFIG, CAMERA_CONFIG, STARFIELD_CONFIG, PLANET_BRIGHTNESS } from './config.js';
import { detectInitialLang, saveLang, TRANSLATIONS } from './i18n.js';
import { loadLinksData } from './content/loader.js';
import { loadSpaceAssets, applyPlanetBrightness } from './scene/planets.js';
import { createRocketController } from './scene/rocket.js';
import { createDrawer } from './ui/drawer.js';
import { createHud } from './ui/hud.js';

let lang = detectInitialLang();
let isPilotMode = false;
let focusedId = 'system';
let linksData = null;

// Renderer & Scene
const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060d);

// Environment map ONLY illuminates metallic rocket/satellites (planet materials use envMapIntensity=0.02)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Single central light at Gargantua -> strict single-sided day/night planet illumination
const gargLight = new THREE.PointLight(0xffe1b0, 3.2, 0, 0);
gargLight.position.set(0, 0, 0);
scene.add(gargLight);

// Camera & Controls
const camera = new THREE.PerspectiveCamera(
  CAMERA_CONFIG.fov,
  window.innerWidth / window.innerHeight,
  CAMERA_CONFIG.near,
  CAMERA_CONFIG.far
);
camera.position.set(...CAMERA_CONFIG.systemPos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 8;
controls.maxDistance = 1600;
controls.target.set(...CAMERA_CONFIG.systemTarget);

// Postprocessing (subtle bloom for photon ring, neons, beacons)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  BLOOM_CONFIG.strength,
  BLOOM_CONFIG.radius,
  BLOOM_CONFIG.threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Starfield
(function buildStarfield() {
  const { count, minRadius, maxRadius } = STARFIELD_CONFIG;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = minRadius + Math.random() * (maxRadius - minRadius);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    c.setHSL(0.58 + (Math.random() - 0.5) * 0.14, 0.3, 0.72 + Math.random() * 0.28);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(
    new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 2.2, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })
    )
  );
})();

// UI references initialized once assets load
let assets = null;
let rocket = null;
let cameraTransition = null; // { targetPos, targetLook, progress }

const drawer = createDrawer({
  getLang: () => lang,
  onToggleState: (open) => hud.setDrawerExpanded(open),
});

const hud = createHud({
  onFocus: (id) => handleFocus(id, true),
  onToggleMode: () => togglePilotMode(),
  onLand: () => {
    if (!rocket) return;
    rocket.returnToMoon();
    isPilotMode = false;
    controls.enabled = true;
    handleFocus('moon', false);
    hud.updateModeUI(lang, isPilotMode, rocket.state);
  },
  onToggleVertical: () => {
    if (!rocket) return;
    rocket.toggleVerticalMode();
    hud.updateModeUI(lang, isPilotMode, rocket.state);
  },
  onToggleOrbit: () => {
    if (!rocket) return;
    rocket.toggleOrbit();
    hud.updateModeUI(lang, isPilotMode, rocket.state);
  },
  onLangChange: (nextLang) => {
    if (nextLang === lang) return;
    lang = nextLang;
    saveLang(lang);
    hud.applyLanguage(lang);
    if (linksData) hud.renderGlobalLinks(linksData, lang);
    if (rocket) hud.updateModeUI(lang, isPilotMode, rocket.state);
    drawer.refresh();
  },
  onToggleDrawer: () => drawer.toggle(),
  onTouchKey: (dir, active) => rocket?.setTouchInput(dir, active),
});

hud.applyLanguage(lang);

// Camera collision guard — mathematically prevents camera from entering ANY planet or Gargantua
function enforceCameraClearance() {
  if (!assets) return;
  const _pPos = new THREE.Vector3();

  for (const p of assets.planetList) {
    p.getWorldPosition(_pPos);
    const minR = p.radius + p.camSafeMargin;
    const rel = camera.position.clone().sub(_pPos);
    const dist = rel.length();
    if (dist < minR) {
      if (dist < 1e-4) rel.set(0, 1, 0);
      rel.setLength(minR);
      camera.position.copy(_pPos).add(rel);
    }
  }

  const gDist = camera.position.length();
  if (gDist < assets.gargantua.camSafeRadius) {
    const out = gDist < 1e-4 ? new THREE.Vector3(0, 0, 1) : camera.position.clone().normalize();
    camera.position.copy(out.multiplyScalar(assets.gargantua.camSafeRadius));
  }
}

// Compute sunlit 3/4 approach offset for planets or outward offset for satellites
function computeFocusGoal(id) {
  if (!assets) return null;

  if (id === 'system') {
    return {
      pos: new THREE.Vector3(...CAMERA_CONFIG.systemPos),
      look: new THREE.Vector3(...CAMERA_CONFIG.systemTarget),
    };
  }
  if (id === 'gargantua') {
    return {
      pos: new THREE.Vector3(-42, 46, CAMERA_CONFIG.focusDistance || assets.gargantua.focusDistance),
      look: new THREE.Vector3(0, 0, 0),
    };
  }
  if (id === 'rocket' && rocket) {
    const look = new THREE.Vector3();
    rocket.group.getWorldPosition(look);
    const sunDir = look.clone().negate().normalize();
    const side = new THREE.Vector3(-sunDir.z, 0, sunDir.x).normalize();
    return {
      pos: look.clone().addScaledVector(sunDir, 15).addScaledVector(side, 12).add(new THREE.Vector3(0, 8, 0)),
      look,
    };
  }
  if (assets.satellites[id]) {
    const sat = assets.satellites[id];
    const satPos = new THREE.Vector3();
    const hostPos = new THREE.Vector3();
    sat.getWorldPosition(satPos);
    sat.host.getWorldPosition(hostPos);

    // Stay strictly on the OUTWARD side of the satellite so planet sits cleanly behind it
    const outward = satPos.clone().sub(hostPos).normalize();
    const tangent = new THREE.Vector3(-outward.z, 0, outward.x).normalize();
    const d = sat.focusDistance;
    const pos = satPos
      .clone()
      .addScaledVector(outward, d * 0.85)
      .addScaledVector(tangent, d * 0.55)
      .add(new THREE.Vector3(0, d * 0.35, 0));
    return { pos, look: satPos };
  }
  if (assets.planets[id]) {
    const p = assets.planets[id];
    const look = new THREE.Vector3();
    p.getWorldPosition(look);
    const toSun = look.clone().negate().normalize(); // Gargantua is at (0,0,0)
    const side = new THREE.Vector3(-toSun.z, 0, toSun.x).normalize();
    const d = p.focusDistance;
    const pos = look
      .clone()
      .addScaledVector(toSun, d * 0.82)
      .addScaledVector(side, d * 0.52)
      .add(new THREE.Vector3(0, d * 0.28, 0));
    return { pos, look };
  }
  return null;
}

function handleFocus(id, syncDrawer = false) {
  if (!assets) return;
  if (isPilotMode && id !== 'rocket') {
    isPilotMode = false;
    controls.enabled = true;
  }

  // Clicking the active Links button again closes the drawer cleanly
  if (syncDrawer && assets.satellites[id] && focusedId === id && drawer.isOpen() && drawer.getCurrentLinksKey() === id) {
    drawer.close();
    return;
  }

  focusedId = id;
  hud.updateFocusActive(id);
  const goal = computeFocusGoal(id);
  if (goal) {
    cameraTransition = { active: true };
  }
  if (rocket) hud.updateModeUI(lang, isPilotMode, rocket.state);

  if (syncDrawer) {
    if (assets.satellites[id]) {
      drawer.openLinks(id);
    } else if (assets.planets[id] || id === 'gargantua') {
      drawer.openSection(id);
    }
  }
}

function togglePilotMode() {
  if (!rocket) return;
  isPilotMode = !isPilotMode;
  if (isPilotMode) {
    cameraTransition = null;
    controls.enabled = false;
    if (rocket.state.mode === 'landed') rocket.enterFlight();
    focusedId = 'rocket';
    hud.updateFocusActive('rocket');
  } else {
    controls.enabled = true;
    handleFocus('rocket', false);
  }
  hud.updateModeUI(lang, isPilotMode, rocket.state);
}

// Raycast clicking on 3D planets & satellites
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  if (!assets || isPilotMode) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(assets.pickables, false);
  if (hits.length && hits[0].object.userData.focusId) {
    handleFocus(hits[0].object.userData.focusId, true);
  }
});

// Cancel auto-transition only when user manually drags
controls.addEventListener('start', () => {
  cameraTransition = null;
});

// Keyboard shortcuts (e.code handles both QWERTY and French AZERTY cleanly)
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  // Escape closes the drawer and switches back to System view
  // (keeps the rocket orbiting if it already is)
  if (e.code === 'Escape') {
    e.preventDefault();
    if (drawer.isOpen()) {
      drawer.close();
    }
    handleFocus('system', false);
    return;
  }

  // Case-insensitive I toggles the Info/Links drawer (ignore Cmd/Ctrl+I dev shortcuts)
  if ((e.code === 'KeyI' || e.key.toLowerCase() === 'i') && !e.metaKey && !e.ctrlKey && !e.altKey) {
    drawer.toggle();
    e.preventDefault();
    return;
  }

  if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) {
    handleFocus('system', false);
    return;
  }

  if (e.code === 'KeyV' && isPilotMode && rocket) {
    rocket.toggleVerticalMode();
    hud.updateModeUI(lang, isPilotMode, rocket.state);
    return;
  }

  if (e.code === 'KeyO' && isPilotMode && rocket) {
    rocket.toggleOrbit();
    hud.updateModeUI(lang, isPilotMode, rocket.state);
    return;
  }

  if (e.code === 'KeyL' && isPilotMode && rocket) {
    rocket.returnToMoon();
    isPilotMode = false;
    controls.enabled = true;
    handleFocus('moon', false);
    hud.updateModeUI(lang, isPilotMode, rocket.state);
    return;
  }

  // Pressing W or Space in orbit mode jumps straight into flight (unless scrolling inside drawer)
  if (!isPilotMode && (e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'ArrowUp' || e.code === 'Space') && !e.target?.closest?.('#info-drawer')) {
    if (!e.metaKey && !e.ctrlKey) {
      togglePilotMode();
      e.preventDefault();
    }
  }

  rocket?.keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  rocket?.keys.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Boot: load links.json + all 7 GLB models
async function boot() {
  const totalFiles = 7;
  let doneCount = 0;

  linksData = await loadLinksData();
  hud.renderGlobalLinks(linksData, lang);

  assets = await loadSpaceAssets(scene, {
    onFileStart: (file) => {
      const t = TRANSLATIONS[lang];
      hud.setLoadingProgress((doneCount / totalFiles) * 95, t.loaderLoadingFile(file));
    },
    onFileDone: (file) => {
      doneCount += 1;
      const t = TRANSLATIONS[lang];
      hud.setLoadingProgress((doneCount / totalFiles) * 95, t.loaderLoadedFile(file));
    },
    onError: (files) => {
      const t = TRANSLATIONS[lang];
      hud.showLoaderError(t.loaderError(files));
    },
  });

  // Apply brightness multiplier to all planets before first render
  for (const planet of assets.planetList) {
    applyPlanetBrightness(planet.model, PLANET_BRIGHTNESS);
  }


  rocket = createRocketController({
    scene,
    rocketModel: assets.rocketModel,
    rocketFlame: assets.rocketFlame,
    moonPlanet: assets.planets.moon,
    planetList: assets.planetList,
    gargantua: assets.gargantua,
  });

  hud.setLoadingProgress(100, TRANSLATIONS[lang].loaderReady);
  hud.updateModeUI(lang, isPilotMode, rocket.state);
  setTimeout(() => hud.hideLoader(), 320);

  startLoop();
}

const clock = new THREE.Clock();
const _prevTargetWorld = new THREE.Vector3();
const _prevHostWorld = new THREE.Vector3();
const _currTargetWorld = new THREE.Vector3();
const _currHostWorld = new THREE.Vector3();
const _rocketWorld = new THREE.Vector3();
const _qOrbit = new THREE.Quaternion();

function startLoop() {
  let lastMode = rocket.state.mode;
  let lastOrbitKey = null;

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // 1. Capture pre-step world positions for smooth co-orbiting camera tracking
    const satFocus = assets.satellites[focusedId] || null;
    const planetFocus = assets.planets[focusedId] || null;
    const trackingRocket = focusedId === 'rocket' && !isPilotMode;

    if (satFocus) {
      satFocus.getWorldPosition(_prevTargetWorld);
      satFocus.host.getWorldPosition(_prevHostWorld);
    } else if (planetFocus) {
      planetFocus.getWorldPosition(_prevTargetWorld);
      _prevHostWorld.set(0, 0, 0);
    } else if (trackingRocket) {
      rocket.group.getWorldPosition(_prevTargetWorld);
    }

    // 2. Step scene orbits & rocket physics
    assets.update(delta, elapsed, camera);
    rocket.update(delta, elapsed, isPilotMode);

    if (rocket.state.mode !== lastMode) {
      lastMode = rocket.state.mode;
      hud.updateModeUI(lang, isPilotMode, rocket.state);
    }

    const orbitKey =
      rocket.state.mode === 'orbiting' ? rocket.state.orbitPlanet?.id || null : null;

    if (orbitKey && orbitKey !== lastOrbitKey && orbitKey !== 'gargantua') {
      if (!drawer.isOpen()) {
        drawer.openSection(orbitKey);
      }
    }
    lastOrbitKey = orbitKey;

    // 3. Camera logic
    if (isPilotMode) {
      const forward = rocket.getForwardVector();
      const desiredCam = rocket.group.position
        .clone()
        .addScaledVector(forward, -CAMERA_CONFIG.chaseDist)
        .add(new THREE.Vector3(0, CAMERA_CONFIG.chaseHeight, 0));
      camera.position.lerp(desiredCam, Math.min(1, delta * 5.2));
      controls.target.lerp(rocket.group.position, Math.min(1, delta * 7.5));
      camera.lookAt(controls.target);
    } else if (cameraTransition?.active) {
      const goal = computeFocusGoal(focusedId);
      if (goal) {
        const k = Math.min(1, delta * CAMERA_CONFIG.lerpSpeed);
        camera.position.lerp(goal.pos, k);
        controls.target.lerp(goal.look, k);
        enforceCameraClearance();
        if (camera.position.distanceTo(goal.pos) < 0.8 && controls.target.distanceTo(goal.look) < 0.5) {
          cameraTransition = null;
        }
      }
      controls.update();
      enforceCameraClearance();
    } else {
      // Ride along seamlessly with orbiting satellites & planets
      if (satFocus) {
        satFocus.getWorldPosition(_currTargetWorld);
        satFocus.host.getWorldPosition(_currHostWorld);

        const prevRad = _prevTargetWorld.clone().sub(_prevHostWorld).normalize();
        const currRad = _currTargetWorld.clone().sub(_currHostWorld).normalize();
        _qOrbit.setFromUnitVectors(prevRad, currRad);

        // Rotate camera offset around satellite so camera stays on outward side of planet!
        const camRelSat = camera.position.clone().sub(_prevTargetWorld);
        camRelSat.applyQuaternion(_qOrbit);
        camera.position.copy(_currTargetWorld).add(camRelSat);
        controls.target.copy(_currTargetWorld);
      } else if (planetFocus) {
        planetFocus.getWorldPosition(_currTargetWorld);
        const prevRad = _prevTargetWorld.clone().normalize();
        const currRad = _currTargetWorld.clone().normalize();
        _qOrbit.setFromUnitVectors(prevRad, currRad);

        const camRel = camera.position.clone().sub(_prevTargetWorld);
        camRel.applyQuaternion(_qOrbit);
        camera.position.copy(_currTargetWorld).add(camRel);
        controls.target.copy(_currTargetWorld);
      } else if (trackingRocket) {
        rocket.group.getWorldPosition(_currTargetWorld);
        const dPos = _currTargetWorld.clone().sub(_prevTargetWorld);
        camera.position.add(dPos);
        controls.target.copy(_currTargetWorld);
      }

      controls.update();
      // Hard clamp prevents camera from EVER entering a planet core or ForgeRing
      enforceCameraClearance();
    }

    // 4. HUD & radar updates
    rocket.group.getWorldPosition(_rocketWorld);
    const nearest = rocket.getNearestPlanet();
    const isBoosting = rocket.keys.has('ShiftLeft') || rocket.keys.has('ShiftRight');
    hud.updateTelemetry(lang, rocket.state, isBoosting, nearest);
    hud.updateOrbitPrompt(lang, isPilotMode, rocket.state, nearest);
    hud.drawMinimap(assets.planetList, assets.satelliteList, _rocketWorld, rocket.state.yaw);

    composer.render();
  }

  animate();
}

boot();
