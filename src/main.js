import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LANG_STORAGE_KEY, detectInitialLang, TRANSLATIONS } from './i18n.js';

// ---------------------------------------------------------------------------
// Config & Orbital Parameters
// ---------------------------------------------------------------------------
const MODELS_BASE = `${import.meta.env.BASE_URL}models/`;

const ORBITS = {
  moon: { radius: 265, angle: 0.42, speed: 0.022, coreRadius: 16 },
  projects: { radius: 355, angle: 2.38, speed: 0.015, coreRadius: 20 },
  experiences: { radius: 455, angle: -1.08, speed: 0.011, coreRadius: 24 },
  interests: { radius: 560, angle: -2.48, speed: 0.0085, coreRadius: 18 },
};

// Moon north-pole pad top sits at Y = 16.026 (+Y up)
const MOON_PAD_Y = 16.026;

// Satellite target spans (bigger relative to planets) and clear orbit radii
const SAT_CONFIG = {
  moon: { targetSpan: 11.5, orbitRadius: 30, speed: 0.34, phase: 0.6, bobAmp: 4.5 },
  projects: { targetSpan: 13.5, orbitRadius: 39, speed: 0.24, phase: 2.1, bobAmp: 5.5 },
};

// Gargantua safe boundary & solar system outer tether
const GARGANTUA_MIN_R = 186;
const SYSTEM_MAX_R = 880;

const MODEL_MANIFEST = [
  { key: 'gargantua', file: 'gargantua_black_hole.glb', estBytes: 1_677_721 },
  { key: 'moon', file: 'planet_moon_home.glb', estBytes: 1_258_291 },
  { key: 'projects', file: 'planet_forge.glb', estBytes: 6_710_886 },
  { key: 'experiences', file: 'planet_experiences.glb', estBytes: 3_250_585 },
  { key: 'interests', file: 'planet_interests.glb', estBytes: 4_404_019 },
  { key: 'rocket', file: 'rocket_tintin_v3.glb', estBytes: 322_560 },
  { key: 'satellite', file: 'satellite.glb', estBytes: 129_024 },
];

const SYSTEM_VIEW = {
  pos: new THREE.Vector3(40, 265, 760),
  target: new THREE.Vector3(0, 0, 0),
};

const Y_AXIS = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------------------
// DOM Refs
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const loaderEl = document.getElementById('loader');
const loaderKickerEl = document.getElementById('loader-kicker');
const loaderHeadingEl = document.getElementById('loader-heading');
const progressBarEl = document.getElementById('progress-bar');
const loaderStatusEl = document.getElementById('loader-status');
const loaderPctEl = document.getElementById('loader-pct');
const loaderErrorEl = document.getElementById('loader-error');

const hudModeLabelEl = document.getElementById('hud-mode-label');
const hudModeBtn = document.getElementById('hud-mode-btn');
const hudModeBtnText = document.getElementById('hud-mode-btn-text');
const hudLandBtn = document.getElementById('hud-land-btn');
const hudLandBtnText = document.getElementById('hud-land-btn-text');
const hudHintEl = document.getElementById('hud-hint');
const proximityPillEl = document.getElementById('proximity-pill');

const flightHudEl = document.getElementById('flight-hud');
const lblSpeedEl = document.getElementById('lbl-speed');
const valSpeedEl = document.getElementById('val-speed');
const lblAltEl = document.getElementById('lbl-alt');
const valAltEl = document.getElementById('val-alt');
const boostChipEl = document.getElementById('boost-chip');
const hudWarningEl = document.getElementById('hud-warning');

const langEnBtn = document.getElementById('lang-en');
const langFrBtn = document.getElementById('lang-fr');
const focusButtons = Array.from(document.querySelectorAll('#focus-bar button'));

// ---------------------------------------------------------------------------
// Bilingual State (EN / FR)
// ---------------------------------------------------------------------------
let currentLang = detectInitialLang();
let lastLoaderStatusFn = (t) => t.loaderPreparing;

function t() {
  return TRANSLATIONS[currentLang];
}

function applyLanguage(lang) {
  currentLang = lang === 'fr' ? 'fr' : 'en';
  try {
    localStorage.setItem(LANG_STORAGE_KEY, currentLang);
  } catch {
    // Ignore storage issues
  }

  const dict = t();
  document.documentElement.lang = currentLang;
  document.title = dict.pageTitle;

  langEnBtn.classList.toggle('active', currentLang === 'en');
  langEnBtn.setAttribute('aria-pressed', String(currentLang === 'en'));
  langFrBtn.classList.toggle('active', currentLang === 'fr');
  langFrBtn.setAttribute('aria-pressed', String(currentLang === 'fr'));

  loaderKickerEl.textContent = dict.loaderKicker;
  loaderHeadingEl.textContent = dict.loaderHeading;
  loaderStatusEl.textContent = lastLoaderStatusFn(dict);
  if (failedFiles.length > 0) {
    loaderErrorEl.textContent = dict.loaderError(failedFiles);
  }

  lblSpeedEl.textContent = dict.speedLabel;
  lblAltEl.textContent = dict.altLabel;
  boostChipEl.textContent = dict.boostLabel;
  hudLandBtnText.textContent = dict.btnLand;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict.nav[key]) el.textContent = dict.nav[key];
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (dict.navTitles[key]) {
      el.setAttribute('title', dict.navTitles[key]);
      el.setAttribute('aria-label', dict.navTitles[key]);
    }
  });

  syncModeHUD();
}

langEnBtn.addEventListener('click', () => {
  applyLanguage('en');
  langEnBtn.blur();
});
langFrBtn.addEventListener('click', () => {
  applyLanguage('fr');
  langFrBtn.blur();
});

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera, Post-Processing (Subtle Bloom) & Controls
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03050b);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 5500);
camera.position.copy(SYSTEM_VIEW.pos);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.38, // subtle glow strength (never washes out the Moon)
  0.42, // soft radius
  0.9   // threshold — only bright emissives & photon ring bloom
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 2400;
controls.target.copy(SYSTEM_VIEW.target);

// ---------------------------------------------------------------------------
// Environment Map & Lighting
// ---------------------------------------------------------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.55;
pmrem.dispose();

scene.add(new THREE.HemisphereLight(0xb8d0ff, 0x1d2236, 0.44));

const coreLight = new THREE.PointLight(0xffcb88, 1.38, 0, 0);
coreLight.position.set(0, 0, 0);
scene.add(coreLight);

const keyLight = new THREE.DirectionalLight(0xfff4e4, 0.95);
keyLight.position.set(320, 420, 520);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7ca7ff, 0.48);
rimLight.position.set(-480, -140, -400);
scene.add(rimLight);

// ---------------------------------------------------------------------------
// Procedural Starfield, Drifting Space Dust & Fresnel Atmospheres
// ---------------------------------------------------------------------------
function makeSoftDotTexture() {
  const size = 32;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

const softDotTex = makeSoftDotTexture();

function createStarfield(count = 3600, minR = 1350, maxR = 2800) {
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
    const s = Math.sqrt(1 - u * u);
    positions[i * 3] = r * s * Math.cos(phi);
    positions[i * 3 + 1] = r * u;
    positions[i * 3 + 2] = r * s * Math.sin(phi);

    const col = palette[Math.floor(Math.random() * palette.length)];
    const b = 0.55 + Math.random() * 0.45;
    colors[i * 3] = col.r * b;
    colors[i * 3 + 1] = col.g * b;
    colors[i * 3 + 2] = col.b * b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 4.5,
    map: softDotTex,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  scene.add(new THREE.Points(geo, mat));
}

function createSpaceDust(count = 420) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 190 + Math.random() * 620;
    const phi = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(phi) * r;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 260;
    positions[i * 3 + 2] = Math.sin(phi) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xaad4ff,
    size: 2.2,
    map: softDotTex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  return pts;
}

function createOrbitRing(radius, color = 0x8cb4f5, opacity = 0.2, parent = scene, dashed = false) {
  const segments = 160;
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  if (dashed) {
    const mat = new THREE.LineDashedMaterial({
      color,
      transparent: true,
      opacity,
      dashSize: 4,
      gapSize: 3,
    });
    const line = new THREE.LineLoop(geo, mat);
    line.computeLineDistances();
    parent.add(line);
    return line;
  }
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.LineLoop(geo, mat);
  parent.add(line);
  return line;
}

function createFresnelAtmosphere(radius, hexColor, intensity = 0.45, power = 3.2) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vPosWorld;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPosWorld = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormalWorld;
      varying vec3 vPosWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vPosWorld);
        float rim = pow(max(0.0, 1.0 - max(0.0, dot(vNormalWorld, viewDir))), uPower);
        gl_FragColor = vec4(uColor * rim * uIntensity, rim * uIntensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), mat);
}

createStarfield();
const spaceDust = createSpaceDust();
Object.values(ORBITS).forEach(({ radius }) => createOrbitRing(radius));

// ---------------------------------------------------------------------------
// Engine Trail Ring Buffer (amber/orange thruster puffs in flight)
// ---------------------------------------------------------------------------
const TRAIL_COUNT = 90;
const trailPositions = new Float32Array(TRAIL_COUNT * 3);
const trailAges = new Float32Array(TRAIL_COUNT);
trailAges.fill(1);
let trailCursor = 0;

const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
const trailColors = new Float32Array(TRAIL_COUNT * 3);
trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

const trailMat = new THREE.PointsMaterial({
  size: 5.5,
  map: softDotTex,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const trailPoints = new THREE.Points(trailGeo, trailMat);
trailPoints.frustumCulled = false;
scene.add(trailPoints);

function spawnTrailPuff(worldPos, boosting) {
  const idx = trailCursor;
  trailCursor = (trailCursor + 1) % TRAIL_COUNT;
  trailPositions[idx * 3] = worldPos.x + (Math.random() - 0.5) * 0.9;
  trailPositions[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.9;
  trailPositions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.9;
  trailAges[idx] = boosting ? 0.0 : 0.25;
}

function updateTrail(dt) {
  for (let i = 0; i < TRAIL_COUNT; i++) {
    if (trailAges[i] < 1) {
      trailAges[i] = Math.min(1, trailAges[i] + dt * 1.45);
    }
    const life = 1 - trailAges[i];
    trailColors[i * 3] = life * 1.0;
    trailColors[i * 3 + 1] = life * life * 0.62;
    trailColors[i * 3 + 2] = life * life * life * 0.2;
  }
  trailGeo.attributes.position.needsUpdate = true;
  trailGeo.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------
function polarToVec(radius, angleRad, out = new THREE.Vector3()) {
  return out.set(Math.cos(angleRad) * radius, 0, Math.sin(angleRad) * radius);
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

function tagPickable(root, focusKey) {
  root.traverse((obj) => {
    obj.userData.focusKey = focusKey;
  });
}

// ---------------------------------------------------------------------------
// GLTF Loader with Byte-Weighted Progress
// ---------------------------------------------------------------------------
const progressMap = new Map(
  MODEL_MANIFEST.map((item) => [item.key, { loaded: 0, total: item.estBytes, done: false }])
);
const failedFiles = [];

function updateLoaderUI(statusFn) {
  lastLoaderStatusFn = statusFn;
  let loadedSum = 0;
  let totalSum = 0;
  for (const entry of progressMap.values()) {
    totalSum += entry.total;
    loadedSum += entry.done ? entry.total : Math.min(entry.loaded, entry.total);
  }
  const pct = totalSum > 0 ? Math.round(Math.min(loadedSum / totalSum, 1) * 100) : 0;
  progressBarEl.style.width = `${pct}%`;
  loaderPctEl.textContent = `${pct}%`;
  loaderStatusEl.textContent = statusFn(t());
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
        updateLoaderUI((d) => d.loaderLoadedFile(item.file));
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
        updateLoaderUI((d) => d.loaderLoadingFile(item.file));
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
// Scene Groups & Animated State
// ---------------------------------------------------------------------------
const refs = {
  gargantua: null,
  haloBillboard: null,
  moonGroup: new THREE.Group(),
  projectsGroup: new THREE.Group(),
  experiencesGroup: new THREE.Group(),
  interestsGroup: new THREE.Group(),
  experiencesPlanet: null,
  experiencesClouds: null,
  forgeRing: null,
  shuttleLane: null,
  interestsSpinners: [],
  moonSat: null,
  projectsSat: null,
  moonSatArrays: [],
  projectsSatArrays: [],
  // Rocket rig hierarchy: rocketRig (world pos + yaw/roll/pitch) -> rocketTilt (parked upright vs flying nose-first) -> rocketMesh
  rocketRig: new THREE.Group(),
  rocketTilt: new THREE.Group(),
  rocketMesh: null,
  engineFlame: null,
  rocketBaseFlameScale: new THREE.Vector3(1, 1, 1),
  flameLight: null,
  rocketHalfLen: 4.5,
};

refs.rocketRig.add(refs.rocketTilt);
scene.add(
  refs.moonGroup,
  refs.projectsGroup,
  refs.experiencesGroup,
  refs.interestsGroup,
  refs.rocketRig
);

// Dashed satellite orbit tracks so the 2 bigger satellites stand out immediately
createOrbitRing(SAT_CONFIG.moon.orbitRadius, 0x55d6ff, 0.32, refs.moonGroup, true);
createOrbitRing(SAT_CONFIG.projects.orbitRadius, 0x55d6ff, 0.32, refs.projectsGroup, true);

// Subtle planet atmospheres (additive Fresnel rim)
refs.moonGroup.add(createFresnelAtmosphere(17.1, 0xaec8ff, 0.28, 3.6));
refs.projectsGroup.add(createFresnelAtmosphere(21.4, 0x38e8ff, 0.42, 3.2));
refs.experiencesGroup.add(createFresnelAtmosphere(25.6, 0x5ec6ff, 0.36, 3.4));
refs.interestsGroup.add(createFresnelAtmosphere(19.4, 0x7eff9e, 0.34, 3.4));

const orbitAngles = {
  moon: ORBITS.moon.angle,
  projects: ORBITS.projects.angle,
  experiences: ORBITS.experiences.angle,
  interests: ORBITS.interests.angle,
};

const pickables = [];

// Initial planet positions
polarToVec(ORBITS.moon.radius, orbitAngles.moon, refs.moonGroup.position);
polarToVec(ORBITS.projects.radius, orbitAngles.projects, refs.projectsGroup.position);
polarToVec(ORBITS.experiences.radius, orbitAngles.experiences, refs.experiencesGroup.position);
polarToVec(ORBITS.interests.radius, orbitAngles.interests, refs.interestsGroup.position);

// ---------------------------------------------------------------------------
// Load & Assemble All 7 Assets
// ---------------------------------------------------------------------------
async function initScene() {
  updateLoaderUI((d) => d.loaderPreparing);

  const results = await Promise.allSettled(MODEL_MANIFEST.map(loadModel));
  const loaded = {};
  MODEL_MANIFEST.forEach((item, idx) => {
    if (results[idx].status === 'fulfilled') loaded[item.key] = results[idx].value;
  });

  if (failedFiles.length > 0) {
    loaderErrorEl.hidden = false;
    loaderErrorEl.textContent = t().loaderError(failedFiles);
  }

  // 1. Gargantua Black Hole at (0, 0, 0)
  if (loaded.gargantua) {
    const g = loaded.gargantua.scene;
    const eh = g.getObjectByName('EventHorizonCore');
    if (eh && eh.isMesh) {
      eh.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
    }
    refs.haloBillboard = g.getObjectByName('HaloBillboard') || null;
    refs.gargantua = g;
    tagPickable(g, 'gargantua');
    pickables.push(g);
    scene.add(g);
  }

  // 2. Moon (Home & Education)
  if (loaded.moon) {
    const moon = loaded.moon.scene;
    tagPickable(moon, 'moon');
    pickables.push(moon);
    refs.moonGroup.add(moon);
  }

  // 3. Tintin Rocket (starts upright on Moon north-pole pad)
  if (loaded.rocket) {
    const rocket = loaded.rocket.scene;
    const flame = rocket.getObjectByName('EngineFlame') || null;
    if (flame) {
      refs.engineFlame = flame;
      refs.rocketBaseFlameScale.copy(flame.scale);
    }

    const bodyBox = computeBoxExcluding(rocket, 'EngineFlame');
    const minY = bodyBox.isEmpty() ? 0 : bodyBox.min.y;
    const sizeY = bodyBox.isEmpty() ? 9 : bodyBox.getSize(new THREE.Vector3()).y;
    refs.rocketHalfLen = sizeY * 0.5;
    rocket.position.set(0, -minY, 0);

    refs.flameLight = new THREE.PointLight(0xff8c2b, 0.8, 35, 1.8);
    refs.flameLight.position.set(0, -0.5, 0);
    rocket.add(refs.flameLight);

    refs.rocketMesh = rocket;
    tagPickable(rocket, 'rocket');
    pickables.push(rocket);
    refs.rocketTilt.add(rocket);
  }

  // 4. Projects (Forge World)
  if (loaded.projects) {
    const forge = loaded.projects.scene;
    refs.forgeRing = forge.getObjectByName('ForgeRing') || null;
    refs.shuttleLane = forge.getObjectByName('ShuttleLane') || null;
    tagPickable(forge, 'projects');
    pickables.push(forge);
    refs.projectsGroup.add(forge);
  }

  // 5. Experiences & Paris 2024
  if (loaded.experiences) {
    const exp = loaded.experiences.scene;
    exp.rotation.z = THREE.MathUtils.degToRad(14);
    refs.experiencesPlanet = exp;
    refs.experiencesClouds = exp.getObjectByName('FloatingClouds') || null;
    tagPickable(exp, 'experiences');
    pickables.push(exp);
    refs.experiencesGroup.add(exp);
  }

  // 6. Interests (auto-scale up if exported smaller than ~10 m radius)
  if (loaded.interests) {
    const interests = loaded.interests.scene;
    const core = interests.getObjectByName('Planet_Core') || interests;
    const coreSize = new THREE.Box3().setFromObject(core).getSize(new THREE.Vector3());
    const approxR = Math.max(coreSize.x, coreSize.y, coreSize.z) * 0.5;
    if (approxR > 0 && approxR < 10) {
      interests.scale.setScalar(ORBITS.interests.coreRadius / approxR);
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
    tagPickable(interests, 'interests');
    pickables.push(interests);
    refs.interestsGroup.add(interests);
  }

  // 7. Exactly 2 Satellites (Moon Links + Projects Links), scaled up relative to planets
  if (loaded.satellite) {
    const satTemplate = loaded.satellite.scene;
    const rawSize = new THREE.Box3().setFromObject(satTemplate).getSize(new THREE.Vector3());
    const rawMax = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;

    refs.moonSat = satTemplate.clone(true);
    refs.moonSat.scale.setScalar(SAT_CONFIG.moon.targetSpan / rawMax);
    tagPickable(refs.moonSat, 'moonLinks');
    pickables.push(refs.moonSat);
    scene.add(refs.moonSat);

    refs.projectsSat = satTemplate.clone(true);
    refs.projectsSat.scale.setScalar(SAT_CONFIG.projects.targetSpan / rawMax);
    tagPickable(refs.projectsSat, 'projectsLinks');
    pickables.push(refs.projectsSat);
    scene.add(refs.projectsSat);

    for (const side of ['SolarArray_Left', 'SolarArray_Right']) {
      const mArr = refs.moonSat.getObjectByName(side);
      const pArr = refs.projectsSat.getObjectByName(side);
      if (mArr) refs.moonSatArrays.push(mArr);
      if (pArr) refs.projectsSatArrays.push(pArr);
    }
  }

  // Seat parked rocket immediately on Moon pad
  refs.rocketRig.position.set(
    refs.moonGroup.position.x,
    refs.moonGroup.position.y + MOON_PAD_Y,
    refs.moonGroup.position.z
  );

  if (failedFiles.length === 0) {
    updateLoaderUI((d) => d.loaderReady);
    setTimeout(() => loaderEl.classList.add('hidden'), 260);
  }
}

// ---------------------------------------------------------------------------
// Flight Mode & Controls State
// ---------------------------------------------------------------------------
let appMode = 'orbit'; // 'orbit' | 'pilot'
let rocketStatus = 'parked'; // 'parked' | 'flying'
let flightBlend = 0; // 0 = upright on pad, 1 = nose-first along -Z in space

const flight = {
  yaw: 0,
  speed: 0,
  verticalVel: 0,
  bankAngle: 0,
  pitchAngle: 0,
  trailTimer: 0,
};

const keys = new Set();

function syncModeHUD() {
  const dict = t();
  const isPilot = appMode === 'pilot';
  document.body.classList.toggle('pilot-mode', isPilot);
  hudModeLabelEl.textContent = isPilot ? dict.badgePilot : dict.badgeOrbit;
  hudModeBtnText.textContent = isPilot ? dict.btnOrbit : dict.btnPilot;
  hudHintEl.textContent = isPilot ? dict.hintPilot : dict.hintOrbit;
  flightHudEl.hidden = !isPilot;
  hudLandBtn.hidden = rocketStatus === 'parked';
  if (!isPilot) hudWarningEl.hidden = true;
}

function enterPilotMode() {
  cameraTransition = null;
  followedBody = null;
  appMode = 'pilot';
  controls.enabled = false;

  if (rocketStatus === 'parked') {
    rocketStatus = 'flying';
    // Launch straight off the Moon pad facing outward along a clear tangent
    refs.rocketRig.position.set(
      refs.moonGroup.position.x,
      refs.moonGroup.position.y + MOON_PAD_Y + 2.5,
      refs.moonGroup.position.z
    );
    const outAngle = orbitAngles.moon + Math.PI * 0.5;
    flight.yaw = Math.atan2(-Math.cos(outAngle), -Math.sin(outAngle));
    flight.speed = 32;
    flight.verticalVel = 16;
  }

  setActiveFocusButton('rocket');
  syncModeHUD();
}

function exitPilotMode(keepFollowingRocket = true) {
  appMode = 'orbit';
  controls.enabled = true;
  if (keepFollowingRocket) {
    focusOn('rocket');
  }
  syncModeHUD();
}

function landRocketOnMoon() {
  rocketStatus = 'parked';
  flight.speed = 0;
  flight.verticalVel = 0;
  flight.bankAngle = 0;
  flight.pitchAngle = 0;
  appMode = 'orbit';
  controls.enabled = true;
  refs.rocketRig.position.set(
    refs.moonGroup.position.x,
    refs.moonGroup.position.y + MOON_PAD_Y,
    refs.moonGroup.position.z
  );
  focusOn('rocket');
  syncModeHUD();
}

hudModeBtn.addEventListener('click', () => {
  if (appMode === 'pilot') exitPilotMode(true);
  else enterPilotMode();
  hudModeBtn.blur();
});

hudLandBtn.addEventListener('click', () => {
  landRocketOnMoon();
  hudLandBtn.blur();
});

// ---------------------------------------------------------------------------
// Focus Navigation & Dynamic Moving-Body Tracking
// ---------------------------------------------------------------------------
let followedBody = null;
const lastFollowedPos = new THREE.Vector3();
let hasLastFollowed = false;
let cameraTransition = null;

controls.addEventListener('start', () => {
  cameraTransition = null;
});

function getFocusConfig(key) {
  switch (key) {
    case 'rocket': {
      const centerY = rocketStatus === 'parked' ? refs.rocketHalfLen : 0;
      return {
        body: refs.rocketRig,
        targetOffset: new THREE.Vector3(0, centerY, 0),
        camOffset: new THREE.Vector3(14, centerY + 6, 18),
      };
    }
    case 'moon':
      return {
        body: refs.moonGroup,
        targetOffset: new THREE.Vector3(0, 3, 0),
        camOffset: new THREE.Vector3(38, 18, 52),
      };
    case 'moonLinks':
      return {
        body: refs.moonSat || refs.moonGroup,
        targetOffset: new THREE.Vector3(0, 0, 0),
        camOffset: new THREE.Vector3(18, 7, 22),
      };
    case 'projects':
      return {
        body: refs.projectsGroup,
        targetOffset: new THREE.Vector3(0, 0, 0),
        camOffset: new THREE.Vector3(-52, 24, 68),
      };
    case 'projectsLinks':
      return {
        body: refs.projectsSat || refs.projectsGroup,
        targetOffset: new THREE.Vector3(0, 0, 0),
        camOffset: new THREE.Vector3(20, 8, 25),
      };
    case 'experiences':
      return {
        body: refs.experiencesGroup,
        targetOffset: new THREE.Vector3(0, 0, 0),
        camOffset: new THREE.Vector3(54, 24, 68),
      };
    case 'interests':
      return {
        body: refs.interestsGroup,
        targetOffset: new THREE.Vector3(0, 0, 0),
        camOffset: new THREE.Vector3(-48, 24, 62),
      };
    case 'gargantua':
      return {
        body: null,
        targetPos: new THREE.Vector3(0, 0, 0),
        camPos: new THREE.Vector3(0, 62, 285),
      };
    case 'system':
    default:
      return {
        body: null,
        targetPos: SYSTEM_VIEW.target.clone(),
        camPos: SYSTEM_VIEW.pos.clone(),
      };
  }
}

function setActiveFocusButton(key) {
  focusButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.focus === key);
  });
}

function focusOn(key) {
  if (appMode === 'pilot') {
    appMode = 'orbit';
    controls.enabled = true;
    syncModeHUD();
  }

  const cfg = getFocusConfig(key);
  followedBody = cfg.body;
  hasLastFollowed = false;

  if (cfg.body) {
    const bp = new THREE.Vector3();
    cfg.body.getWorldPosition(bp);
    lastFollowedPos.copy(bp);
    hasLastFollowed = true;
    const endTarget = bp.clone().add(cfg.targetOffset);
    cameraTransition = {
      endTarget,
      endPos: endTarget.clone().add(cfg.camOffset),
    };
  } else {
    cameraTransition = {
      endTarget: cfg.targetPos.clone(),
      endPos: cfg.camPos.clone(),
    };
  }

  setActiveFocusButton(key);
}

focusButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    focusOn(btn.dataset.focus);
    btn.blur();
  });
});

// Direct 3D Clicking (ignores drag gestures)
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downX = 0;
let downY = 0;

canvas.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});

canvas.addEventListener('pointerup', (e) => {
  if (appMode === 'pilot') return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hits = raycaster.intersectObjects(pickables, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj) {
      if (obj.userData && obj.userData.focusKey) {
        focusOn(obj.userData.focusKey);
        return;
      }
      obj = obj.parent;
    }
  }
});

// Keyboard Handling (WASD / ZQSD-friendly + Arrows + Space/Shift/R/L)
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  keys.add(code);

  if (code === 'KeyR') {
    focusOn('system');
  } else if (code === 'KeyL' && rocketStatus === 'flying') {
    landRocketOnMoon();
  } else if (
    appMode === 'orbit' &&
    (code === 'Space' || code === 'KeyW' || code === 'ArrowUp')
  ) {
    enterPilotMode();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => keys.clear());

// ---------------------------------------------------------------------------
// Resize Handling
// ---------------------------------------------------------------------------
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// ---------------------------------------------------------------------------
// Proximity Sensor (Phase 3 Dossier Hook)
// ---------------------------------------------------------------------------
function updateProximityBanner() {
  if (appMode !== 'pilot' && rocketStatus !== 'flying') {
    proximityPillEl.hidden = true;
    return;
  }

  const rp = refs.rocketRig.position;
  const checks = [
    { key: 'moon', pos: refs.moonGroup.position, r: 58 },
    { key: 'moonLinks', pos: refs.moonSat?.position, r: 28 },
    { key: 'projects', pos: refs.projectsGroup.position, r: 68 },
    { key: 'projectsLinks', pos: refs.projectsSat?.position, r: 32 },
    { key: 'experiences', pos: refs.experiencesGroup.position, r: 68 },
    { key: 'interests', pos: refs.interestsGroup.position, r: 58 },
    { key: 'gargantua', pos: new THREE.Vector3(0, 0, 0), r: 230 },
  ];

  let nearest = null;
  let bestDist = Infinity;
  for (const c of checks) {
    if (!c.pos) continue;
    const d = rp.distanceTo(c.pos);
    if (d < c.r && d < bestDist) {
      bestDist = d;
      nearest = c.key;
    }
  }

  if (nearest) {
    const dict = t();
    const label =
      nearest === 'moonLinks'
        ? `${dict.nav.moon} · ${dict.nav.moonLinks}`
        : nearest === 'projectsLinks'
          ? `${dict.nav.projects} · ${dict.nav.projectsLinks}`
          : dict.nav[nearest];
    proximityPillEl.textContent = `${dict.approachPrefix}: ${label}`;
    proximityPillEl.hidden = false;
  } else {
    proximityPillEl.hidden = true;
  }
}

// ---------------------------------------------------------------------------
// Main Animation Loop
// ---------------------------------------------------------------------------
const tempVec = new THREE.Vector3();
const tempForward = new THREE.Vector3();
const tempCamTarget = new THREE.Vector3();
const tempCamPos = new THREE.Vector3();
const tempDelta = new THREE.Vector3();
const tempNozzle = new THREE.Vector3();

let lastTime = performance.now();
const startTime = lastTime;

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - lastTime) / 1000, 0.05);
  const elapsed = (now - startTime) / 1000;
  lastTime = now;

  // 1. Slow graceful planetary orbits
  orbitAngles.moon += ORBITS.moon.speed * dt;
  orbitAngles.projects += ORBITS.projects.speed * dt;
  orbitAngles.experiences += ORBITS.experiences.speed * dt;
  orbitAngles.interests += ORBITS.interests.speed * dt;

  polarToVec(ORBITS.moon.radius, orbitAngles.moon, refs.moonGroup.position);
  polarToVec(ORBITS.projects.radius, orbitAngles.projects, refs.projectsGroup.position);
  polarToVec(ORBITS.experiences.radius, orbitAngles.experiences, refs.experiencesGroup.position);
  polarToVec(ORBITS.interests.radius, orbitAngles.interests, refs.interestsGroup.position);

  // Subtle ambient rotation on planets & landmarks
  if (refs.forgeRing) refs.forgeRing.rotateY(dt * 0.14);
  if (refs.shuttleLane) refs.shuttleLane.rotateY(-dt * 0.36);
  if (refs.experiencesPlanet) refs.experiencesPlanet.rotation.y += dt * 0.07;
  if (refs.experiencesClouds) refs.experiencesClouds.rotation.y += dt * 0.04;
  for (const s of refs.interestsSpinners) s.obj.rotation.y += dt * s.speed;

  // Gentle space dust drift
  spaceDust.rotation.y += dt * 0.006;

  // 2. Orbit the 2 scaled-up satellites around Moon & Projects
  if (refs.moonSat) {
    const a = elapsed * SAT_CONFIG.moon.speed + SAT_CONFIG.moon.phase;
    refs.moonSat.position.set(
      refs.moonGroup.position.x + Math.cos(a) * SAT_CONFIG.moon.orbitRadius,
      refs.moonGroup.position.y + Math.sin(a * 0.7) * SAT_CONFIG.moon.bobAmp,
      refs.moonGroup.position.z + Math.sin(a) * SAT_CONFIG.moon.orbitRadius
    );
    refs.moonSat.lookAt(refs.moonGroup.position);
    refs.moonSatArrays.forEach((arr, i) => {
      arr.rotation.x = Math.sin(elapsed * 0.6 + i) * 0.18;
    });
  }

  if (refs.projectsSat) {
    const a = elapsed * SAT_CONFIG.projects.speed + SAT_CONFIG.projects.phase;
    refs.projectsSat.position.set(
      refs.projectsGroup.position.x + Math.cos(a) * SAT_CONFIG.projects.orbitRadius,
      refs.projectsGroup.position.y + Math.sin(a * 0.65) * SAT_CONFIG.projects.bobAmp,
      refs.projectsGroup.position.z + Math.sin(a) * SAT_CONFIG.projects.orbitRadius
    );
    refs.projectsSat.lookAt(refs.projectsGroup.position);
    refs.projectsSatArrays.forEach((arr, i) => {
      arr.rotation.x = Math.sin(elapsed * 0.5 + i + 1) * 0.18;
    });
  }

  // 3. Rocket Physics (Parked on Moon vs Flying in Space)
  let boosting = false;
  let thrustIntensity = 0;

  if (rocketStatus === 'parked') {
    flightBlend = THREE.MathUtils.lerp(flightBlend, 0, 1 - Math.exp(-6 * dt));
    refs.rocketRig.position.set(
      refs.moonGroup.position.x,
      refs.moonGroup.position.y + MOON_PAD_Y,
      refs.moonGroup.position.z
    );
    refs.rocketRig.rotation.set(0, 0, 0);
  } else {
    flightBlend = THREE.MathUtils.lerp(flightBlend, 1, 1 - Math.exp(-4.5 * dt));

    let fwdInput = 0;
    let turnInput = 0;
    let climbInput = 0;

    if (appMode === 'pilot') {
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwdInput += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwdInput -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) turnInput += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) turnInput -= 1;
      if (keys.has('KeyE')) climbInput += 1;
      if (keys.has('KeyQ')) climbInput -= 1;
      boosting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && fwdInput >= 0;
    }

    const turnRate = 1.65;
    flight.yaw += turnInput * turnRate * dt;

    const maxSpeed = boosting ? 155 : 92;
    const accel = boosting ? 140 : 78;

    if (fwdInput !== 0) {
      flight.speed += fwdInput * accel * dt;
      flight.speed = THREE.MathUtils.clamp(flight.speed, -32, maxSpeed);
      thrustIntensity = fwdInput > 0 ? (boosting ? 1.85 : 1.0) : 0.3;
    } else {
      flight.speed *= Math.exp(-1.7 * dt);
      thrustIntensity = boosting ? 1.1 : 0.25;
    }

    if (climbInput !== 0) {
      flight.verticalVel = THREE.MathUtils.lerp(flight.verticalVel, climbInput * 56, 1 - Math.exp(-4 * dt));
    } else {
      flight.verticalVel *= Math.exp(-3.2 * dt);
    }

    // Move along forward direction (-Z rotated by yaw)
    tempForward.set(0, 0, -1).applyAxisAngle(Y_AXIS, flight.yaw);
    refs.rocketRig.position.addScaledVector(tempForward, flight.speed * dt);
    refs.rocketRig.position.y += flight.verticalVel * dt;

    // Visual banking & climb pitch
    flight.bankAngle = THREE.MathUtils.lerp(flight.bankAngle, turnInput * 0.38, 1 - Math.exp(-7 * dt));
    flight.pitchAngle = THREE.MathUtils.lerp(
      flight.pitchAngle,
      THREE.MathUtils.clamp(flight.verticalVel / 140, -0.35, 0.35),
      1 - Math.exp(-7 * dt)
    );
    refs.rocketRig.rotation.order = 'YXZ';
    refs.rocketRig.rotation.set(flight.pitchAngle, flight.yaw, flight.bankAngle);

    // Gentle hover bob when hovering in Orbit View
    if (appMode === 'orbit' && Math.abs(flight.speed) < 2) {
      refs.rocketRig.position.y += Math.sin(elapsed * 2.2) * 0.04;
    }

    // Planet collision avoidance (slide smoothly outside each core)
    const colliders = [
      { pos: refs.moonGroup.position, r: ORBITS.moon.coreRadius + 10 },
      { pos: refs.projectsGroup.position, r: ORBITS.projects.coreRadius + 13 },
      { pos: refs.experiencesGroup.position, r: ORBITS.experiences.coreRadius + 11 },
      { pos: refs.interestsGroup.position, r: ORBITS.interests.coreRadius + 11 },
    ];
    for (const c of colliders) {
      const dist = refs.rocketRig.position.distanceTo(c.pos);
      if (dist < c.r && dist > 0.001) {
        tempVec.copy(refs.rocketRig.position).sub(c.pos).normalize();
        refs.rocketRig.position.copy(c.pos).addScaledVector(tempVec, c.r);
      }
    }

    // Gargantua inner gravity deflection & outer tether warnings
    const rFromCenter = refs.rocketRig.position.length();
    let warningMsg = '';
    if (rFromCenter < GARGANTUA_MIN_R && rFromCenter > 0.001) {
      tempVec.copy(refs.rocketRig.position).normalize();
      refs.rocketRig.position.copy(tempVec).multiplyScalar(GARGANTUA_MIN_R);
      warningMsg = t().horizonWarning;
    } else if (rFromCenter > SYSTEM_MAX_R) {
      tempVec.copy(refs.rocketRig.position).normalize();
      refs.rocketRig.position.copy(tempVec).multiplyScalar(SYSTEM_MAX_R);
      warningMsg = t().outerWarning;
    }

    if (appMode === 'pilot') {
      if (warningMsg) {
        hudWarningEl.textContent = warningMsg;
        hudWarningEl.hidden = false;
      } else {
        hudWarningEl.hidden = true;
      }
      valSpeedEl.textContent = `${Math.round(Math.hypot(flight.speed, flight.verticalVel))}`;
      valAltEl.textContent = `${Math.round(rFromCenter)} m`;
      boostChipEl.hidden = !boosting;
    }

    // Emit warm thruster trail puffs behind the nozzle
    if (thrustIntensity > 0.35 || Math.abs(flight.speed) > 12) {
      flight.trailTimer += dt;
      if (flight.trailTimer > (boosting ? 0.015 : 0.032)) {
        flight.trailTimer = 0;
        tempNozzle.copy(refs.rocketRig.position).addScaledVector(tempForward, -refs.rocketHalfLen * 1.15);
        spawnTrailPuff(tempNozzle, boosting);
      }
    }
  }

  // Smoothly tilt rocket from upright (+Y parked on pad) to nose-first (-Z flying)
  refs.rocketTilt.rotation.x = -Math.PI * 0.5 * flightBlend;
  refs.rocketTilt.position.set(0, 0, refs.rocketHalfLen * flightBlend);

  // Dynamic EngineFlame scale & warm nozzle glow
  if (refs.engineFlame) {
    const basePulse =
      rocketStatus === 'parked'
        ? 0.28 + Math.sin(elapsed * 14) * 0.05
        : Math.max(0.45, thrustIntensity) * (0.92 + Math.sin(elapsed * 28) * 0.16);
    refs.engineFlame.scale.set(
      refs.rocketBaseFlameScale.x * (boosting ? 1.18 : 0.9),
      refs.rocketBaseFlameScale.y * basePulse,
      refs.rocketBaseFlameScale.z * (boosting ? 1.18 : 0.9)
    );
    if (refs.flameLight) {
      refs.flameLight.intensity = rocketStatus === 'parked' ? 0.55 : boosting ? 4.2 : 2.1;
    }
  }

  updateTrail(dt);
  updateProximityBanner();

  // 4. Camera Logic (Pilot Chase vs Dynamic Orbit Tracking)
  if (appMode === 'pilot') {
    const desiredFov = boosting ? 54 : 46;
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }

    tempCamTarget.copy(refs.rocketRig.position).addScaledVector(tempForward, 10);
    tempCamPos
      .copy(refs.rocketRig.position)
      .addScaledVector(tempForward, boosting ? -34 : -27)
      .add(new THREE.Vector3(0, 9.5, 0));

    const camAlpha = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(tempCamPos, camAlpha);
    controls.target.lerp(tempCamTarget, camAlpha);
    camera.lookAt(controls.target);
  } else {
    if (Math.abs(camera.fov - 45) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, 45, 1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }

    // Shift camera & OrbitControls target along with moving followed body
    if (followedBody) {
      followedBody.getWorldPosition(tempVec);
      if (hasLastFollowed) {
        tempDelta.copy(tempVec).sub(lastFollowedPos);
        camera.position.add(tempDelta);
        controls.target.add(tempDelta);
        if (cameraTransition) {
          cameraTransition.endPos.add(tempDelta);
          cameraTransition.endTarget.add(tempDelta);
        }
      }
      lastFollowedPos.copy(tempVec);
      hasLastFollowed = true;
    }

    if (cameraTransition) {
      const alpha = 1 - Math.exp(-5 * dt);
      camera.position.lerp(cameraTransition.endPos, alpha);
      controls.target.lerp(cameraTransition.endTarget, alpha);
      if (
        camera.position.distanceTo(cameraTransition.endPos) < 0.3 &&
        controls.target.distanceTo(cameraTransition.endTarget) < 0.3
      ) {
        cameraTransition = null;
      }
    }

    controls.update();
  }

  // Keep Gargantua's gravitationally lensed halo upright and facing camera
  if (refs.haloBillboard) {
    refs.haloBillboard.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  }

  composer.render();
}

// Apply initial language before first frame
applyLanguage(currentLang);
requestAnimationFrame(animate);
initScene();
