import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------------------------------------------------------------------------
// Configuration & Layout
// ---------------------------------------------------------------------------
const MODELS_BASE = `${import.meta.env.BASE_URL}models/`;

const ORBITS = {
  moon: { radius: 265, angle: 0.45 },
  forge: { radius: 355, angle: 2.45 },
  experiences: { radius: 455, angle: -1.15 },
  interests: { radius: 560, angle: -2.55 },
};

// Moon pad top sits at Y = 16.026 in Three.js (+Y up)
const MOON_PAD_Y = 16.026;

// Approximate file sizes (bytes) used as fallback if Content-Length is omitted
const MODEL_MANIFEST = [
  { key: 'gargantua', file: 'gargantua_black_hole.glb', estBytes: 1_677_721 },
  { key: 'moon', file: 'planet_moon_home.glb', estBytes: 1_258_291 },
  { key: 'forge', file: 'planet_forge.glb', estBytes: 6_710_886 },
  { key: 'experiences', file: 'planet_experiences.glb', estBytes: 3_250_585 },
  { key: 'interests', file: 'planet_interests.glb', estBytes: 4_404_019 },
  { key: 'rocket', file: 'rocket_tintin_v3.glb', estBytes: 322_560 },
  { key: 'satellite', file: 'satellite.glb', estBytes: 129_024 },
];

const SYSTEM_VIEW = {
  pos: new THREE.Vector3(40, 260, 740),
  target: new THREE.Vector3(0, 0, 0),
};

// ---------------------------------------------------------------------------
// DOM Refs
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const loaderEl = document.getElementById('loader');
const progressBarEl = document.getElementById('progress-bar');
const loaderStatusEl = document.getElementById('loader-status');
const loaderPctEl = document.getElementById('loader-pct');
const loaderErrorEl = document.getElementById('loader-error');
const focusButtons = Array.from(document.querySelectorAll('#focus-bar button'));

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera & Controls
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060d);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 5000);
camera.position.copy(SYSTEM_VIEW.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 2200;
controls.target.copy(SYSTEM_VIEW.target);

// Cancel any smooth focus transition as soon as the user interacts
let cameraTransition = null;
controls.addEventListener('start', () => {
  cameraTransition = null;
});

// ---------------------------------------------------------------------------
// Environment Map & Lighting (prevents metallic glTF surfaces from going black)
// ---------------------------------------------------------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.55;
pmrem.dispose();

const hemiLight = new THREE.HemisphereLight(0xb8d0ff, 0x1e2235, 0.45);
scene.add(hemiLight);

// Warm light radiating evenly out from Gargantua's accretion disk (decay = 0 across 560m)
const coreLight = new THREE.PointLight(0xffcc88, 1.35, 0, 0);
coreLight.position.set(0, 0, 0);
scene.add(coreLight);

// Key + cool rim directional lights so every side of every planet is readable
const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.0);
keyLight.position.set(320, 420, 520);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7ca7ff, 0.5);
rimLight.position.set(-480, -140, -400);
scene.add(rimLight);

// ---------------------------------------------------------------------------
// Starfield & Orbital Track Rings
// ---------------------------------------------------------------------------
function createStarfield(count = 3200, minR = 1300, maxR = 2600) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xd7e7ff),
    new THREE.Color(0xffe9c7),
    new THREE.Color(0xc7d6ff),
  ];

  for (let i = 0; i < count; i++) {
    const r = minR + Math.random() * (maxR - minR);
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const sqrtOneMinusU2 = Math.sqrt(1 - u * u);

    positions[i * 3] = r * sqrtOneMinusU2 * Math.cos(phi);
    positions[i * 3 + 1] = r * u;
    positions[i * 3 + 2] = r * sqrtOneMinusU2 * Math.sin(phi);

    const col = palette[Math.floor(Math.random() * palette.length)];
    const brightness = 0.55 + Math.random() * 0.45;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 3.2,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  scene.add(new THREE.Points(geo, mat));
}

function createOrbitRing(radius, opacity = 0.22) {
  const segments = 160;
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x8cb4f5,
    transparent: true,
    opacity,
  });
  scene.add(new THREE.LineLoop(geo, mat));
}

function polarToVec(radius, angleRad) {
  return new THREE.Vector3(Math.cos(angleRad) * radius, 0, Math.sin(angleRad) * radius);
}

createStarfield();
Object.values(ORBITS).forEach(({ radius }) => createOrbitRing(radius));

// ---------------------------------------------------------------------------
// Helpers for Diagnostics & Safe Grounding
// ---------------------------------------------------------------------------
function logModelInfo(label, root) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const names = [];
  root.traverse((obj) => {
    if (obj.name) names.push(obj.name);
  });
  console.groupCollapsed(`[GLB] ${label} — size: ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)}`);
  console.log('Bounding box min:', box.min, 'max:', box.max);
  console.log('Named nodes:', names);
  console.groupEnd();
  return { box, size };
}

function computeBoxExcluding(root, excludeName) {
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    let curr = obj;
    while (curr) {
      if (curr.name === excludeName) return;
      curr = curr.parent;
    }
    box.expandByObject(obj);
  });
  return box;
}

// ---------------------------------------------------------------------------
// Progress-Tracked GLTF Loading
// ---------------------------------------------------------------------------
const totalEstBytes = MODEL_MANIFEST.reduce((sum, item) => sum + item.estBytes, 0);
const progressMap = new Map(
  MODEL_MANIFEST.map((item) => [item.key, { loaded: 0, total: item.estBytes, done: false }])
);
const failedFiles = [];

function updateLoaderUI(statusText) {
  let loadedSum = 0;
  let totalSum = 0;
  for (const entry of progressMap.values()) {
    totalSum += entry.total;
    loadedSum += entry.done ? entry.total : Math.min(entry.loaded, entry.total);
  }
  const ratio = totalSum > 0 ? Math.min(loadedSum / totalSum, 1) : 0;
  const pct = Math.round(ratio * 100);
  progressBarEl.style.width = `${pct}%`;
  loaderPctEl.textContent = `${pct}%`;
  if (statusText) loaderStatusEl.textContent = statusText;
}

const gltfLoader = new GLTFLoader();

function loadModel(item) {
  const url = `${MODELS_BASE}${item.file}`;
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const entry = progressMap.get(item.key);
        entry.done = true;
        entry.loaded = entry.total;
        updateLoaderUI(`Loaded ${item.file}`);
        resolve(gltf);
      },
      (xhr) => {
        const entry = progressMap.get(item.key);
        if (xhr.lengthComputable && xhr.total > 0) {
          entry.total = xhr.total;
          entry.loaded = xhr.loaded;
        } else {
          entry.loaded = Math.min(xhr.loaded, entry.total * 0.95);
        }
        updateLoaderUI(`Loading ${item.file}…`);
      },
      (error) => {
        console.error(`Failed to load ${url}:`, error);
        failedFiles.push(item.file);
        reject(error);
      }
    );
  });
}

// ---------------------------------------------------------------------------
// Scene References Updated in Animation Loop
// ---------------------------------------------------------------------------
const refs = {
  haloBillboard: null,
  moonGroup: new THREE.Group(),
  forgeGroup: new THREE.Group(),
  experiencesGroup: new THREE.Group(),
  interestsGroup: new THREE.Group(),
  experiencesPlanet: null,
  experiencesClouds: null,
  forgeRing: null,
  shuttleLane: null,
  interestsSpinners: [],
  engineFlame: null,
  rocketBaseFlameScale: new THREE.Vector3(1, 1, 1),
  moonSat: null,
  forgeSat: null,
  gargantua: null,
};

refs.moonGroup.position.copy(polarToVec(ORBITS.moon.radius, ORBITS.moon.angle));
refs.forgeGroup.position.copy(polarToVec(ORBITS.forge.radius, ORBITS.forge.angle));
refs.experiencesGroup.position.copy(polarToVec(ORBITS.experiences.radius, ORBITS.experiences.angle));
refs.interestsGroup.position.copy(polarToVec(ORBITS.interests.radius, ORBITS.interests.angle));

scene.add(refs.moonGroup, refs.forgeGroup, refs.experiencesGroup, refs.interestsGroup);

// ---------------------------------------------------------------------------
// Load & Assemble All 7 Models
// ---------------------------------------------------------------------------
async function initScene() {
  updateLoaderUI(`Loading ${totalEstBytes ? (totalEstBytes / 1e6).toFixed(1) + ' MB' : 'models'}…`);

  const results = await Promise.allSettled(MODEL_MANIFEST.map(loadModel));
  const loaded = {};
  MODEL_MANIFEST.forEach((item, idx) => {
    if (results[idx].status === 'fulfilled') {
      loaded[item.key] = results[idx].value;
    }
  });

  if (failedFiles.length > 0) {
    loaderErrorEl.hidden = false;
    loaderErrorEl.textContent = `Could not load: ${failedFiles.join(', ')}. Check public/models/ and the browser Console.`;
  }

  // 1. Gargantua Black Hole at center (0, 0, 0)
  if (loaded.gargantua) {
    const gargantua = loaded.gargantua.scene;
    logModelInfo('gargantua_black_hole.glb', gargantua);

    const eventHorizon = gargantua.getObjectByName('EventHorizonCore');
    if (eventHorizon && eventHorizon.isMesh) {
      // Force unlit pure black so environment reflections never tint the void
      eventHorizon.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
    }

    refs.haloBillboard = gargantua.getObjectByName('HaloBillboard') || null;
    refs.gargantua = gargantua;
    scene.add(gargantua);
  }

  // 2. Home / Moon Planet
  if (loaded.moon) {
    const moon = loaded.moon.scene;
    logModelInfo('planet_moon_home.glb', moon);
    refs.moonGroup.add(moon);
  }

  // 3. Tintin Rocket perched on Moon North-Pole Landing Pad
  if (loaded.rocket) {
    const rocket = loaded.rocket.scene;
    logModelInfo('rocket_tintin_v3.glb', rocket);

    const flame = rocket.getObjectByName('EngineFlame') || null;
    if (flame) {
      refs.engineFlame = flame;
      refs.rocketBaseFlameScale.copy(flame.scale);
    }

    // Seat fin tips flush onto MOON_PAD_Y, ignoring EngineFlame extending below nozzle
    const bodyBox = computeBoxExcluding(rocket, 'EngineFlame');
    const minY = bodyBox.isEmpty() ? 0 : bodyBox.min.y;
    rocket.position.set(0, MOON_PAD_Y - minY, 0);
    refs.moonGroup.add(rocket);
  }

  // 4. Projects / Forge World
  if (loaded.forge) {
    const forge = loaded.forge.scene;
    logModelInfo('planet_forge.glb', forge);
    refs.forgeRing = forge.getObjectByName('ForgeRing') || null;
    refs.shuttleLane = forge.getObjectByName('ShuttleLane') || null;
    refs.forgeGroup.add(forge);
  }

  // 5. Experiences + Paris 2024 Planet
  if (loaded.experiences) {
    const exp = loaded.experiences.scene;
    logModelInfo('planet_experiences.glb', exp);
    exp.rotation.z = THREE.MathUtils.degToRad(14);
    refs.experiencesPlanet = exp;
    refs.experiencesClouds = exp.getObjectByName('FloatingClouds') || null;
    refs.experiencesGroup.add(exp);
  }

  // 6. Interests Planet (auto-scale up if exported at PLANET_R = 6.0)
  if (loaded.interests) {
    const interests = loaded.interests.scene;
    logModelInfo('planet_interests.glb (raw)', interests);

    const core = interests.getObjectByName('Planet_Core') || interests;
    const coreSize = new THREE.Box3().setFromObject(core).getSize(new THREE.Vector3());
    const approxRadius = Math.max(coreSize.x, coreSize.y, coreSize.z) * 0.5;
    if (approxRadius > 0 && approxRadius < 10) {
      const factor = 18 / approxRadius;
      interests.scale.setScalar(factor);
      console.info(
        `[Interests] Core radius ${approxRadius.toFixed(2)}m < 10m → scaled by ${factor.toFixed(2)}x to ~18m`
      );
    }

    const spinnerDefs = [
      { name: 'Orbit_Moons_Spin', speed: 0.22 },
      { name: 'Orbit_Dragon_Spin', speed: 0.38 },
      { name: 'Orbit_Clouds_Spin', speed: 0.07 },
      { name: 'Avatar_Koi_Pivot', speed: 0.9 },
    ];
    for (const def of spinnerDefs) {
      const obj = interests.getObjectByName(def.name);
      if (obj) refs.interestsSpinners.push({ obj, speed: def.speed });
    }

    refs.interestsGroup.add(interests);
  }

  // 7. Reusable Satellite cloned for Moon & Forge World
  if (loaded.satellite) {
    const satTemplate = loaded.satellite.scene;
    logModelInfo('satellite.glb', satTemplate);

    refs.moonSat = satTemplate.clone(true);
    refs.forgeSat = satTemplate.clone(true);
    scene.add(refs.moonSat, refs.forgeSat);
  }

  // Hide loader smoothly when all models succeed
  if (failedFiles.length === 0) {
    updateLoaderUI('All 7 models ready');
    setTimeout(() => loaderEl.classList.add('hidden'), 280);
  }
}

// ---------------------------------------------------------------------------
// 1-Click Focus Bar Logic
// ---------------------------------------------------------------------------
function getFocusView(key) {
  switch (key) {
    case 'gargantua':
      return { pos: new THREE.Vector3(0, 75, 290), target: new THREE.Vector3(0, 0, 0) };
    case 'moon': {
      const t = refs.moonGroup.position.clone().add(new THREE.Vector3(0, 6, 0));
      return { pos: t.clone().add(new THREE.Vector3(38, 22, 52)), target: t };
    }
    case 'forge': {
      const t = refs.forgeGroup.position.clone();
      return { pos: t.clone().add(new THREE.Vector3(-48, 26, 62)), target: t };
    }
    case 'experiences': {
      const t = refs.experiencesGroup.position.clone();
      return { pos: t.clone().add(new THREE.Vector3(52, 28, 66)), target: t };
    }
    case 'interests': {
      const t = refs.interestsGroup.position.clone();
      return { pos: t.clone().add(new THREE.Vector3(-56, 30, 68)), target: t };
    }
    case 'satellite': {
      if (refs.moonSat) {
        const t = refs.moonSat.position.clone();
        return { pos: t.clone().add(new THREE.Vector3(10, 5, 14)), target: t };
      }
      return SYSTEM_VIEW;
    }
    case 'system':
    default:
      return { pos: SYSTEM_VIEW.pos.clone(), target: SYSTEM_VIEW.target.clone() };
  }
}

function setActiveFocusButton(key) {
  focusButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.focus === key);
  });
}

function focusOn(key) {
  const view = getFocusView(key);
  cameraTransition = {
    endPos: view.pos,
    endTarget: view.target,
  };
  setActiveFocusButton(key);
}

focusButtons.forEach((btn) => {
  btn.addEventListener('click', () => focusOn(btn.dataset.focus));
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    focusOn('system');
  }
});

// ---------------------------------------------------------------------------
// Resize Handling
// ---------------------------------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
let lastTime = performance.now();
const startTime = lastTime;

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - lastTime) / 1000, 0.05);
  const elapsed = (now - startTime) / 1000;
  lastTime = now;

  // Keep Gargantua's gravitationally lensed halo upright and facing camera
  if (refs.haloBillboard) {
    refs.haloBillboard.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  }

  // Forge World segmented ring & neon shuttle lane
  if (refs.forgeRing) refs.forgeRing.rotateY(dt * 0.14);
  if (refs.shuttleLane) refs.shuttleLane.rotateY(-dt * 0.36);

  // Experiences planet gentle axial spin & drifting clouds
  if (refs.experiencesPlanet) refs.experiencesPlanet.rotation.y += dt * 0.08;
  if (refs.experiencesClouds) refs.experiencesClouds.rotation.y += dt * 0.04;

  // Interests planet orbiting moons, dragon, clouds & koi fish
  for (const spinner of refs.interestsSpinners) {
    spinner.obj.rotation.y += dt * spinner.speed;
  }

  // Idle thruster simmer on the parked Tintin rocket
  if (refs.engineFlame) {
    const pulse = 0.32 + Math.sin(elapsed * 14) * 0.06;
    refs.engineFlame.scale.set(
      refs.rocketBaseFlameScale.x * 0.85,
      refs.rocketBaseFlameScale.y * pulse,
      refs.rocketBaseFlameScale.z * 0.85
    );
  }

  // Orbit cloned satellites and keep their dishes aimed at each planet
  if (refs.moonSat) {
    const a = elapsed * 0.35;
    refs.moonSat.position.set(
      refs.moonGroup.position.x + Math.cos(a) * 23,
      refs.moonGroup.position.y + Math.sin(a * 0.6) * 4,
      refs.moonGroup.position.z + Math.sin(a) * 23
    );
    refs.moonSat.lookAt(refs.moonGroup.position);
  }

  if (refs.forgeSat) {
    const a = elapsed * 0.25 + 1.8;
    refs.forgeSat.position.set(
      refs.forgeGroup.position.x + Math.cos(a) * 32,
      refs.forgeGroup.position.y + Math.sin(a * 0.7) * 5,
      refs.forgeGroup.position.z + Math.sin(a) * 32
    );
    refs.forgeSat.lookAt(refs.forgeGroup.position);
  }

  // Smooth camera transition from Focus Bar buttons
  if (cameraTransition) {
    const alpha = 1 - Math.exp(-5 * dt);
    camera.position.lerp(cameraTransition.endPos, alpha);
    controls.target.lerp(cameraTransition.endTarget, alpha);
    if (
      camera.position.distanceTo(cameraTransition.endPos) < 0.25 &&
      controls.target.distanceTo(cameraTransition.endTarget) < 0.25
    ) {
      cameraTransition = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
initScene();
