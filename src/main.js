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

// tiltDeg + precessionSpeed ensure north/south poles & every biome roll into view & sunlight
const PLANETS = {
  moon: {
    orbitR: 265,
    angle: 0.42,
    orbitSpeed: 0.018,
    coreR: 16,
    tiltDeg: 32,
    spinSpeed: 0.30,         // Faster axial spin (+Y local = CCW from above)
    precessionSpeed: 0.09,
    rocketOrbitR: 25.5,      // Rocket auto-orbit radius (clears dish/outpost & sat)
    rocketOrbitSpeed: 0.72,  // Angular speed (CW from above = opposite planet spin)
    approachR: 68,
    focusDist: 62,
  },
  projects: {
    orbitR: 355,
    angle: 2.38,
    orbitSpeed: 0.013,
    coreR: 20,
    tiltDeg: 58,
    spinSpeed: 0.28,
    precessionSpeed: 0.11,
    rocketOrbitR: 35.5,      // Outside ForgeRing (~28.8m) & inside projects satellite (46m)
    rocketOrbitSpeed: 0.56,
    approachR: 82,
    focusDist: 86,
  },
  experiences: {
    orbitR: 455,
    angle: -1.08,
    orbitSpeed: 0.010,
    coreR: 24,
    tiltDeg: 55,
    spinSpeed: 0.32,
    precessionSpeed: 0.10,
    rocketOrbitR: 36.0,      // Clears clouds (~29.1m) & Eiffel Tower
    rocketOrbitSpeed: 0.54,
    approachR: 82,
    focusDist: 88,
  },
  interests: {
    orbitR: 560,
    angle: -2.48,
    orbitSpeed: 0.0078,
    coreR: 18,
    tiltDeg: 62,
    spinSpeed: 0.30,
    precessionSpeed: 0.12,
    rocketOrbitR: 30.5,
    rocketOrbitSpeed: 0.62,
    approachR: 72,
    focusDist: 72,
  },
};

const MOON_PAD_Y = 16.026; // Exact top surface of Moon north-pole pad

// Exactly 2 bigger satellites, cleanly outside the rocket's auto-orbit track
const SAT_CONFIG = {
  moon: { targetSpan: 11.5, orbitRadius: 35.5, speed: 0.26, phase: 0.6, bobAmp: 4.5 },
  projects: { targetSpan: 13.5, orbitRadius: 46.5, speed: 0.20, phase: 2.1, bobAmp: 5.5 },
};

const GARGANTUA_MIN_R = 186;
const SYSTEM_MAX_R = 900;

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

const UP = new THREE.Vector3(0, 1, 0);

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
const lblElevEl = document.getElementById('lbl-elev');
const valElevEl = document.getElementById('val-elev');
const lblAltEl = document.getElementById('lbl-alt');
const valAltEl = document.getElementById('val-alt');
const boostChipEl = document.getElementById('boost-chip');
const flightAxisBtn = document.getElementById('flight-axis-btn');
const flightAxisLabelEl = document.getElementById('flight-axis-label');
const btnClimb = document.getElementById('btn-climb');
const btnDive = document.getElementById('btn-dive');

const orbitPromptEl = document.getElementById('orbit-prompt');
const orbitPromptBtn = document.getElementById('orbit-prompt-btn');
const orbitPromptTextEl = document.getElementById('orbit-prompt-text');
const hudWarningEl = document.getElementById('hud-warning');

const langEnBtn = document.getElementById('lang-en');
const langFrBtn = document.getElementById('lang-fr');
const focusButtons = Array.from(document.querySelectorAll('#focus-bar button'));

// ---------------------------------------------------------------------------
// Bilingual State (EN / FR)
// ---------------------------------------------------------------------------
let currentLang = detectInitialLang();
let lastLoaderStatusFn = (d) => d.loaderPreparing;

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
  lblElevEl.textContent = dict.elevLabel;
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
// Renderer, Scene, Camera & Toned-Down Bloom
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
renderer.toneMappingExposure = 0.96;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040a);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 5500);
camera.position.copy(SYSTEM_VIEW.pos);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));

// Softened bloom so Gargantua glows elegantly instead of washing out the frame
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.36,
  0.96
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
// Strict Single-Source Lighting (Gargantua ONLY — zero bleed on night side!)
// ---------------------------------------------------------------------------
// Environment map kept solely for metallic glint on the rocket & 2 satellites;
// every planet mesh explicitly overrides envMapIntensity = 0.02 below.
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.5;
pmrem.dispose();

// Sole light illuminating planets — pure day side facing Gargantua, dark night side away
const coreLight = new THREE.PointLight(0xffcb88, 2.75, 0, 0);
coreLight.position.set(0, 0, 0);
scene.add(coreLight);

// ---------------------------------------------------------------------------
// Starfield, Space Dust, Orbit Rings & Light-Gated Fresnel Atmospheres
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
    opacity: 0.9,
    depthWrite: false,
  });
  scene.add(new THREE.Points(geo, mat));
}

function createSpaceDust(count = 440) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 190 + Math.random() * 640;
    const phi = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(phi) * r;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 320;
    positions[i * 3 + 2] = Math.sin(phi) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xaad4ff,
    size: 2.2,
    map: softDotTex,
    transparent: true,
    opacity: 0.34,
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

// Atmosphere rim fades cleanly to zero on the dark side facing away from Gargantua
function createFresnelAtmosphere(radius, hexColor, intensity = 0.42, power = 3.2) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uIntensity: { value: intensity },
      uPower: { value: power },
      uLightPos: { value: new THREE.Vector3(0, 0, 0) },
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
      uniform vec3 uLightPos;
      varying vec3 vNormalWorld;
      varying vec3 vPosWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vPosWorld);
        vec3 lightDir = normalize(uLightPos - vPosWorld);
        float daySide = smoothstep(-0.14, 0.48, dot(vNormalWorld, lightDir));
        float rim = pow(max(0.0, 1.0 - max(0.0, dot(vNormalWorld, viewDir))), uPower);
        float alpha = rim * uIntensity * daySide;
        gl_FragColor = vec4(uColor * alpha, alpha);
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
Object.values(PLANETS).forEach(({ orbitR }) => createOrbitRing(orbitR));

// ---------------------------------------------------------------------------
// Thruster Trail Particles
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
  opacity: 0.88,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const trailPoints = new THREE.Points(trailGeo, trailMat);
trailPoints.frustumCulled = false;
scene.add(trailPoints);

function spawnTrailPuff(worldPos, boosting) {
  const idx = trailCursor;
  trailCursor = (trailCursor + 1) % TRAIL_COUNT;
  trailPositions[idx * 3] = worldPos.x + (Math.random() - 0.5) * 0.8;
  trailPositions[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.8;
  trailPositions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.8;
  trailAges[idx] = boosting ? 0.0 : 0.25;
}

function updateTrail(dt) {
  for (let i = 0; i < TRAIL_COUNT; i++) {
    if (trailAges[i] < 1) {
      trailAges[i] = Math.min(1, trailAges[i] + dt * 1.6);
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
// Helpers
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

// Eliminate environment-map spill so unlit planet hemispheres stay genuinely dark
function killPlanetBacksideFill(root) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if ('envMapIntensity' in mat) {
        mat.envMapIntensity = 0.02;
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Build Planet Hierarchy:
//   group (orbit position) -> precessionPivot (slow Y precession)
//                          -> tiltFrame (axial tilt obliquity)
//                          -> spinPivot (fast local +Y axial spin)
//                          -> gltf.scene
// ---------------------------------------------------------------------------
function makePlanetRig(cfg, atmoRadius, atmoColor, atmoIntensity) {
  const group = new THREE.Group();
  const precessionPivot = new THREE.Group();
  const tiltFrame = new THREE.Group();
  const spinPivot = new THREE.Group();

  tiltFrame.rotation.z = THREE.MathUtils.degToRad(cfg.tiltDeg);
  precessionPivot.add(tiltFrame);
  tiltFrame.add(spinPivot);
  group.add(precessionPivot);

  group.add(createFresnelAtmosphere(atmoRadius, atmoColor, atmoIntensity, 3.2));
  polarToVec(cfg.orbitR, cfg.angle, group.position);
  scene.add(group);

  return { group, precessionPivot, tiltFrame, spinPivot, angle: cfg.angle };
}

const planetRigs = {
  moon: makePlanetRig(PLANETS.moon, 17.1, 0xaec8ff, 0.30),
  projects: makePlanetRig(PLANETS.projects, 21.4, 0x38e8ff, 0.44),
  experiences: makePlanetRig(PLANETS.experiences, 25.6, 0x5ec6ff, 0.38),
  interests: makePlanetRig(PLANETS.interests, 19.4, 0x7eff9e, 0.36),
};

// Dashed orbital tracks for the 2 bigger satellites
createOrbitRing(SAT_CONFIG.moon.orbitRadius, 0x55d6ff, 0.30, planetRigs.moon.group, true);
createOrbitRing(SAT_CONFIG.projects.orbitRadius, 0x55d6ff, 0.30, planetRigs.projects.group, true);

// ---------------------------------------------------------------------------
// Loader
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
// Scene Refs
// ---------------------------------------------------------------------------
const refs = {
  gargantua: null,
  haloBillboard: null,
  experiencesClouds: null,
  forgeRing: null,
  shuttleLane: null,
  interestsSpinners: [],
  moonSat: null,
  projectsSat: null,
  moonSatArrays: [],
  projectsSatArrays: [],
  rocketRig: new THREE.Group(),
  rocketTilt: new THREE.Group(),
  rocketMesh: null,
  engineFlame: null,
  rocketBaseFlameScale: new THREE.Vector3(1, 1, 1),
  flameLight: null,
  rocketHalfLen: 4.5,
};

refs.rocketRig.add(refs.rocketTilt);
const pickables = [];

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

  // 1. Gargantua (toned-down luminosity + clean alpha depthWrite)
  if (loaded.gargantua) {
    const g = loaded.gargantua.scene;
    g.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (obj.name === 'EventHorizonCore') {
        obj.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
        return;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        const nm = (mat.name || obj.name || '').toLowerCase();
        if (nm.includes('photonring')) {
          if ('emissiveIntensity' in mat) mat.emissiveIntensity *= 0.56;
        } else if (nm.includes('diskinner')) {
          if ('emissiveIntensity' in mat) mat.emissiveIntensity *= 0.45;
        } else if (nm.includes('photonglow') || nm.includes('corona') || nm.includes('halo')) {
          if ('emissiveIntensity' in mat) mat.emissiveIntensity *= 0.50;
          mat.depthWrite = false;
        } else if (nm.includes('disk')) {
          if ('emissiveIntensity' in mat) mat.emissiveIntensity *= 0.50;
        } else if (nm.includes('ember')) {
          if ('emissiveIntensity' in mat) mat.emissiveIntensity *= 0.62;
        }
        if ('color' in mat && !nm.includes('rock')) {
          mat.color.multiplyScalar(0.76);
        }
      });
    });

    refs.haloBillboard = g.getObjectByName('HaloBillboard') || null;
    refs.gargantua = g;
    tagPickable(g, 'gargantua');
    pickables.push(g);
    scene.add(g);
  }

  // 2. Moon (Home & Education)
  if (loaded.moon) {
    const moon = loaded.moon.scene;
    killPlanetBacksideFill(moon);
    tagPickable(moon, 'moon');
    pickables.push(moon);
    planetRigs.moon.spinPivot.add(moon);
  }

  // 3. Tintin Rocket (starts parked on Moon north-pole pad, flame OFF)
  if (loaded.rocket) {
    const rocket = loaded.rocket.scene;
    const flame = rocket.getObjectByName('EngineFlame') || null;
    if (flame) {
      refs.engineFlame = flame;
      refs.rocketBaseFlameScale.copy(flame.scale);
      flame.visible = false;
      flame.scale.set(0, 0, 0);
    }

    const bodyBox = computeBoxExcluding(rocket, 'EngineFlame');
    const minY = bodyBox.isEmpty() ? 0 : bodyBox.min.y;
    const sizeY = bodyBox.isEmpty() ? 9 : bodyBox.getSize(new THREE.Vector3()).y;
    refs.rocketHalfLen = sizeY * 0.5;
    rocket.position.set(0, -minY, 0);

    refs.flameLight = new THREE.PointLight(0xff8c2b, 0, 32, 1.8);
    refs.flameLight.position.set(0, -0.6, 0);
    rocket.add(refs.flameLight);

    refs.rocketMesh = rocket;
    tagPickable(rocket, 'rocket');
    pickables.push(rocket);
    refs.rocketTilt.add(rocket);
  }

  // 4. Projects (Forge World)
  if (loaded.projects) {
    const forge = loaded.projects.scene;
    killPlanetBacksideFill(forge);
    refs.forgeRing = forge.getObjectByName('ForgeRing') || null;
    refs.shuttleLane = forge.getObjectByName('ShuttleLane') || null;
    tagPickable(forge, 'projects');
    pickables.push(forge);
    planetRigs.projects.spinPivot.add(forge);
  }

  // 5. Experiences & Paris 2024
  if (loaded.experiences) {
    const exp = loaded.experiences.scene;
    killPlanetBacksideFill(exp);
    refs.experiencesClouds = exp.getObjectByName('FloatingClouds') || null;
    tagPickable(exp, 'experiences');
    pickables.push(exp);
    planetRigs.experiences.spinPivot.add(exp);
  }

  // 6. Interests (auto-scale up if exported at small radius)
  if (loaded.interests) {
    const interests = loaded.interests.scene;
    const core = interests.getObjectByName('Planet_Core') || interests;
    const coreSize = new THREE.Box3().setFromObject(core).getSize(new THREE.Vector3());
    const approxR = Math.max(coreSize.x, coreSize.y, coreSize.z) * 0.5;
    if (approxR > 0 && approxR < 10) {
      interests.scale.setScalar(PLANETS.interests.coreR / approxR);
    }
    killPlanetBacksideFill(interests);

    const spinnerDefs = [
      { name: 'Orbit_Moons_Spin', speed: 0.22 },
      { name: 'Orbit_Dragon_Spin', speed: 0.38 },
      { name: 'Orbit_Clouds_Spin', speed: 0.08 },
      { name: 'Avatar_Koi_Pivot', speed: 0.9 },
    ];
    for (const def of spinnerDefs) {
      const obj = interests.getObjectByName(def.name);
      if (obj) refs.interestsSpinners.push({ obj, speed: def.speed });
    }
    tagPickable(interests, 'interests');
    pickables.push(interests);
    planetRigs.interests.spinPivot.add(interests);
  }

  // 7. Exactly 2 bigger satellites (Moon Links + Projects Links)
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

  // Mount parked rocket straight onto Moon's spinning launchpad
  mountRocketOnMoonPad();

  if (failedFiles.length === 0) {
    updateLoaderUI((d) => d.loaderReady);
    setTimeout(() => loaderEl.classList.add('hidden'), 260);
  }
}

// ---------------------------------------------------------------------------
// Flight, Up/Down 3D Mode & Auto-Orbit State
// ---------------------------------------------------------------------------
let appMode = 'orbit';       // 'orbit' | 'pilot'
let rocketStatus = 'parked'; // 'parked' | 'flying' | 'orbiting'
let flightAxisMode = 'cruise'; // 'cruise' | 'vertical'
let flightBlend = 0;         // 0 = upright on pad, 1 = nose-first along -Z
let thrustLevel = 0;         // 0 = completely off (flame hidden)

let activeOrbitKey = null;
let autoOrbitAngle = 0;
let autoOrbitR = 0;
let autoOrbitY = 0;
let nearbyPlanetKey = null;

const flight = {
  yaw: 0,
  speed: 0,
  verticalVel: 0,
  bankAngle: 0,
  pitchAngle: 0,
  trailTimer: 0,
};

const keys = new Set();
let uiClimbHeld = false;
let uiDiveHeld = false;

function mountRocketOnMoonPad() {
  rocketStatus = 'parked';
  activeOrbitKey = null;
  thrustLevel = 0;
  flightBlend = 0;
  flight.speed = 0;
  flight.verticalVel = 0;
  flight.bankAngle = 0;
  flight.pitchAngle = 0;

  planetRigs.moon.spinPivot.add(refs.rocketRig);
  refs.rocketRig.position.set(0, MOON_PAD_Y, 0);
  refs.rocketRig.rotation.set(0, 0, 0);
  refs.rocketTilt.rotation.set(0, 0, 0);
  refs.rocketTilt.position.set(0, 0, 0);

  if (refs.engineFlame) {
    refs.engineFlame.visible = false;
    refs.engineFlame.scale.set(0, 0, 0);
  }
  if (refs.flameLight) refs.flameLight.intensity = 0;
}

function syncModeHUD() {
  const dict = t();
  const isPilot = appMode === 'pilot';
  const isAutoOrbit = rocketStatus === 'orbiting';

  document.body.classList.toggle('pilot-mode', isPilot && !isAutoOrbit);
  document.body.classList.toggle('auto-orbit-mode', isAutoOrbit);

  if (isAutoOrbit && activeOrbitKey) {
    hudModeLabelEl.textContent = dict.badgeOrbiting(dict.nav[activeOrbitKey]);
    hudHintEl.textContent = dict.hintOrbiting;
  } else if (isPilot) {
    hudModeLabelEl.textContent = dict.badgePilot;
    hudHintEl.textContent = flightAxisMode === 'vertical' ? dict.hintVertical : dict.hintCruise;
  } else {
    hudModeLabelEl.textContent = dict.badgeOrbit;
    hudHintEl.textContent = dict.hintOrbit;
  }

  hudModeBtnText.textContent = isPilot ? dict.btnOrbit : dict.btnPilot;
  flightHudEl.hidden = !isPilot || isAutoOrbit;
  hudLandBtn.hidden = rocketStatus === 'parked';

  flightAxisLabelEl.textContent =
    flightAxisMode === 'vertical' ? dict.btnModeVertical : dict.btnModeCruise;
  flightAxisBtn.classList.toggle('vertical-active', flightAxisMode === 'vertical');

  if (!isPilot) hudWarningEl.hidden = true;
  updateOrbitPromptUI();
}

function updateOrbitPromptUI() {
  const dict = t();
  if (rocketStatus === 'orbiting' && activeOrbitKey) {
    orbitPromptEl.hidden = false;
    orbitPromptBtn.classList.add('active-orbit');
    orbitPromptTextEl.textContent = dict.btnLeaveOrbit;
  } else if (appMode === 'pilot' && rocketStatus === 'flying' && nearbyPlanetKey) {
    orbitPromptEl.hidden = false;
    orbitPromptBtn.classList.remove('active-orbit');
    orbitPromptTextEl.textContent = dict.btnOrbitPlanet(dict.nav[nearbyPlanetKey]);
  } else {
    orbitPromptEl.hidden = true;
  }
}

function launchFromMoonPad() {
  // Preserve exact world position & orientation while detaching from tilted spinning Moon
  scene.attach(refs.rocketRig);
  const padNormal = new THREE.Vector3(0, 1, 0)
    .applyQuaternion(refs.rocketRig.quaternion)
    .normalize();

  refs.rocketRig.position.addScaledVector(padNormal, 3.0);
  flight.yaw = Math.atan2(-padNormal.x, -padNormal.z);
  flight.speed = 32;
  flight.verticalVel = padNormal.y * 20;
  rocketStatus = 'flying';
}

function enterPilotMode() {
  cameraTransition = null;
  followedBody = null;
  appMode = 'pilot';
  controls.enabled = false;

  if (rocketStatus === 'parked') {
    launchFromMoonPad();
  }

  setActiveFocusButton('rocket');
  syncModeHUD();
}

function exitPilotMode(keepFollowingRocket = true) {
  appMode = 'orbit';
  controls.enabled = true;
  if (keepFollowingRocket) focusOn('rocket');
  syncModeHUD();
}

function landRocketOnMoon() {
  mountRocketOnMoonPad();
  appMode = 'orbit';
  controls.enabled = true;
  focusOn('rocket');
  syncModeHUD();
}

function startOrbitingPlanet(planetKey) {
  const rig = planetRigs[planetKey];
  const cfg = PLANETS[planetKey];
  if (!rig || !cfg) return;

  if (rocketStatus === 'parked') launchFromMoonPad();
  else if (refs.rocketRig.parent !== scene) scene.attach(refs.rocketRig);

  const localPos = rig.tiltFrame.worldToLocal(refs.rocketRig.position.clone());
  autoOrbitAngle = Math.atan2(localPos.z, localPos.x);
  autoOrbitR = Math.max(cfg.coreR + 6, Math.hypot(localPos.x, localPos.z));
  autoOrbitY = localPos.y;

  activeOrbitKey = planetKey;
  rocketStatus = 'orbiting';
  flight.speed = 0;
  flight.verticalVel = 0;
  appMode = 'pilot';
  controls.enabled = false;
  syncModeHUD();
}

function leavePlanetOrbit() {
  if (rocketStatus !== 'orbiting' || !activeOrbitKey) return;
  const rig = planetRigs[activeOrbitKey];
  const worldQuat = new THREE.Quaternion();
  rig.tiltFrame.getWorldQuaternion(worldQuat);

  const localTangent = new THREE.Vector3(
    -Math.sin(autoOrbitAngle),
    0,
    Math.cos(autoOrbitAngle)
  ).normalize();
  const worldTangent = localTangent.applyQuaternion(worldQuat).normalize();

  flight.yaw = Math.atan2(-worldTangent.x, -worldTangent.z);
  flight.speed = 54;
  flight.verticalVel = worldTangent.y * 22;

  activeOrbitKey = null;
  rocketStatus = 'flying';
  appMode = 'pilot';
  controls.enabled = false;
  syncModeHUD();
}

function toggleFlightAxisMode() {
  flightAxisMode = flightAxisMode === 'cruise' ? 'vertical' : 'cruise';
  syncModeHUD();
}

// HUD Button Listeners
hudModeBtn.addEventListener('click', () => {
  if (appMode === 'pilot') exitPilotMode(true);
  else enterPilotMode();
  hudModeBtn.blur();
});

hudLandBtn.addEventListener('click', () => {
  landRocketOnMoon();
  hudLandBtn.blur();
});

flightAxisBtn.addEventListener('click', () => {
  toggleFlightAxisMode();
  flightAxisBtn.blur();
});

orbitPromptBtn.addEventListener('click', () => {
  if (rocketStatus === 'orbiting') leavePlanetOrbit();
  else if (nearbyPlanetKey) startOrbitingPlanet(nearbyPlanetKey);
  orbitPromptBtn.blur();
});

function bindHoldButton(btn, onChange) {
  const down = (e) => {
    e.preventDefault();
    onChange(true);
    btn.classList.add('pressed');
  };
  const up = () => {
    onChange(false);
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', down);
  window.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
}

bindHoldButton(btnClimb, (state) => { uiClimbHeld = state; });
bindHoldButton(btnDive, (state) => { uiDiveHeld = state; });

// ---------------------------------------------------------------------------
// Sunlit 3/4 Focus Framing (always views the lit side facing Gargantua)
// ---------------------------------------------------------------------------
let followedBody = null;
const lastFollowedPos = new THREE.Vector3();
let hasLastFollowed = false;
let cameraTransition = null;

controls.addEventListener('start', () => {
  cameraTransition = null;
});

function computeSunlitOffset(worldPos, dist, elevRatio = 0.34) {
  const toSun = worldPos.clone().negate();
  toSun.y = 0;
  if (toSun.lengthSq() < 0.001) toSun.set(0, 0, 1);
  toSun.normalize();
  const side = new THREE.Vector3(-toSun.z, 0, toSun.x);
  return toSun
    .multiplyScalar(dist * 0.78)
    .addScaledVector(side, dist * 0.56)
    .add(new THREE.Vector3(0, dist * elevRatio, 0));
}

function getFocusConfig(key) {
  switch (key) {
    case 'rocket': {
      const wp = new THREE.Vector3();
      refs.rocketRig.getWorldPosition(wp);
      return {
        body: refs.rocketRig,
        camOffset: computeSunlitOffset(wp, 26, 0.36),
      };
    }
    case 'moon':
      return {
        body: planetRigs.moon.group,
        camOffset: computeSunlitOffset(planetRigs.moon.group.position, PLANETS.moon.focusDist),
      };
    case 'moonLinks':
      return {
        body: refs.moonSat || planetRigs.moon.group,
        camOffset: computeSunlitOffset(
          (refs.moonSat || planetRigs.moon.group).position,
          28,
          0.32
        ),
      };
    case 'projects':
      return {
        body: planetRigs.projects.group,
        camOffset: computeSunlitOffset(planetRigs.projects.group.position, PLANETS.projects.focusDist),
      };
    case 'projectsLinks':
      return {
        body: refs.projectsSat || planetRigs.projects.group,
        camOffset: computeSunlitOffset(
          (refs.projectsSat || planetRigs.projects.group).position,
          32,
          0.32
        ),
      };
    case 'experiences':
      return {
        body: planetRigs.experiences.group,
        camOffset: computeSunlitOffset(planetRigs.experiences.group.position, PLANETS.experiences.focusDist),
      };
    case 'interests':
      return {
        body: planetRigs.interests.group,
        camOffset: computeSunlitOffset(planetRigs.interests.group.position, PLANETS.interests.focusDist),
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
    cameraTransition = {
      endTarget: bp.clone(),
      endPos: bp.clone().add(cfg.camOffset),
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

// Keyboard Controls (uses physical e.code so QWERTY & AZERTY both feel natural)
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown'].includes(code)
  ) {
    e.preventDefault();
  }
  keys.add(code);

  if (code === 'KeyR') {
    focusOn('system');
  } else if (code === 'KeyV' && appMode === 'pilot' && rocketStatus === 'flying') {
    toggleFlightAxisMode();
  } else if (code === 'KeyO') {
    if (rocketStatus === 'orbiting') leavePlanetOrbit();
    else if (appMode === 'pilot' && rocketStatus === 'flying' && nearbyPlanetKey) {
      startOrbitingPlanet(nearbyPlanetKey);
    }
  } else if (code === 'KeyL' && rocketStatus !== 'parked') {
    landRocketOnMoon();
  } else if (
    rocketStatus === 'orbiting' &&
    (code === 'KeyW' || code === 'KeyS' || code === 'ArrowUp' || code === 'ArrowDown')
  ) {
    leavePlanetOrbit();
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

window.addEventListener('blur', () => {
  keys.clear();
  uiClimbHeld = false;
  uiDiveHeld = false;
});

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
// Proximity Sensor (triggers Approach Pill + Pop-Up Orbit Button)
// ---------------------------------------------------------------------------
function updateProximity() {
  if (rocketStatus === 'parked') {
    if (nearbyPlanetKey !== null) {
      nearbyPlanetKey = null;
      updateOrbitPromptUI();
    }
    proximityPillEl.hidden = true;
    return;
  }

  const rp = new THREE.Vector3();
  refs.rocketRig.getWorldPosition(rp);

  let closestPlanet = null;
  let closestPlanetDist = Infinity;

  for (const [key, cfg] of Object.entries(PLANETS)) {
    const d = rp.distanceTo(planetRigs[key].group.position);
    if (d < cfg.approachR && d < closestPlanetDist) {
      closestPlanetDist = d;
      closestPlanet = key;
    }
  }

  if (closestPlanet !== nearbyPlanetKey) {
    nearbyPlanetKey = closestPlanet;
    updateOrbitPromptUI();
  }

  const satChecks = [
    { key: 'moonLinks', pos: refs.moonSat?.position, r: 28 },
    { key: 'projectsLinks', pos: refs.projectsSat?.position, r: 32 },
  ];
  let nearestLabelKey = closestPlanet;
  let bestDist = closestPlanetDist;

  for (const sc of satChecks) {
    if (!sc.pos) continue;
    const d = rp.distanceTo(sc.pos);
    if (d < sc.r && d < bestDist) {
      bestDist = d;
      nearestLabelKey = sc.key;
    }
  }

  if (rocketStatus === 'orbiting' && activeOrbitKey) {
    proximityPillEl.hidden = true;
  } else if (nearestLabelKey) {
    const dict = t();
    const label =
      nearestLabelKey === 'moonLinks'
        ? `${dict.nav.moon} · ${dict.nav.moonLinks}`
        : nearestLabelKey === 'projectsLinks'
          ? `${dict.nav.projects} · ${dict.nav.projectsLinks}`
          : dict.nav[nearestLabelKey];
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
const tempWorldQuat = new THREE.Quaternion();
const tempTargetQuat = new THREE.Quaternion();
const tempBankQuat = new THREE.Quaternion();
const tempBasisMat = new THREE.Matrix4();
const tempTiltUp = new THREE.Vector3();
const tempX = new THREE.Vector3();
const tempY = new THREE.Vector3();
const tempZ = new THREE.Vector3();
const tempRadialOut = new THREE.Vector3();
const tempRocketWP = new THREE.Vector3();

let lastTime = performance.now();
const startTime = lastTime;

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - lastTime) / 1000, 0.05);
  const elapsed = (now - startTime) / 1000;
  lastTime = now;

  // 1. Orbital Revolution + Faster Tilted Axial Spin + Gentle Precession
  for (const [key, cfg] of Object.entries(PLANETS)) {
    const rig = planetRigs[key];
    rig.angle += cfg.orbitSpeed * dt;
    polarToVec(cfg.orbitR, rig.angle, rig.group.position);

    // Planet spins counter-clockwise around its tilted local +Y axis
    rig.spinPivot.rotation.y += cfg.spinSpeed * dt;
    // Precesses the tilted axis around world Y so poles & all biomes face the side and sun
    rig.precessionPivot.rotation.y += cfg.precessionSpeed * dt;
  }

  // Secondary landmark animations
  if (refs.forgeRing) refs.forgeRing.rotateY(dt * 0.24);
  if (refs.shuttleLane) refs.shuttleLane.rotateY(-dt * 0.45);
  if (refs.experiencesClouds) refs.experiencesClouds.rotation.y += dt * 0.05;
  for (const s of refs.interestsSpinners) s.obj.rotation.y += dt * s.speed;
  spaceDust.rotation.y += dt * 0.005;

  // 2. Orbit the 2 bigger satellites
  if (refs.moonSat) {
    const a = elapsed * SAT_CONFIG.moon.speed + SAT_CONFIG.moon.phase;
    const mp = planetRigs.moon.group.position;
    refs.moonSat.position.set(
      mp.x + Math.cos(a) * SAT_CONFIG.moon.orbitRadius,
      mp.y + Math.sin(a * 0.7) * SAT_CONFIG.moon.bobAmp,
      mp.z + Math.sin(a) * SAT_CONFIG.moon.orbitRadius
    );
    refs.moonSat.lookAt(mp);
    refs.moonSatArrays.forEach((arr, i) => {
      arr.rotation.x = Math.sin(elapsed * 0.6 + i) * 0.18;
    });
  }

  if (refs.projectsSat) {
    const a = elapsed * SAT_CONFIG.projects.speed + SAT_CONFIG.projects.phase;
    const pp = planetRigs.projects.group.position;
    refs.projectsSat.position.set(
      pp.x + Math.cos(a) * SAT_CONFIG.projects.orbitRadius,
      pp.y + Math.sin(a * 0.65) * SAT_CONFIG.projects.bobAmp,
      pp.z + Math.sin(a) * SAT_CONFIG.projects.orbitRadius
    );
    refs.projectsSat.lookAt(pp);
    refs.projectsSatArrays.forEach((arr, i) => {
      arr.rotation.x = Math.sin(elapsed * 0.5 + i + 1) * 0.18;
    });
  }

  // 3. Rocket Behavior (Parked | Free 3D Flight | Auto-Orbit Opposite Planet Spin)
  let boosting = false;
  let targetThrust = 0;

  if (rocketStatus === 'parked') {
    flightBlend = 0;
    targetThrust = 0;
    // Rocket is mounted as child of planetRigs.moon.spinPivot — rides tilt & spin automatically
  } else if (rocketStatus === 'orbiting' && activeOrbitKey) {
    flightBlend = THREE.MathUtils.lerp(flightBlend, 1, 1 - Math.exp(-5 * dt));

    const rig = planetRigs[activeOrbitKey];
    const cfg = PLANETS[activeOrbitKey];

    // Increasing angle in (cos a, 0, sin a) runs CLOCKWISE from local +Y = strictly opposite
    // to spinPivot.rotation.y += +spinSpeed * dt (counter-clockwise from local +Y)
    autoOrbitAngle += cfg.rocketOrbitSpeed * dt;
    autoOrbitR = THREE.MathUtils.lerp(autoOrbitR, cfg.rocketOrbitR, 1 - Math.exp(-2.8 * dt));
    autoOrbitY = THREE.MathUtils.lerp(autoOrbitY, 0, 1 - Math.exp(-2.8 * dt));

    const localPos = tempVec.set(
      Math.cos(autoOrbitAngle) * autoOrbitR,
      autoOrbitY,
      Math.sin(autoOrbitAngle) * autoOrbitR
    );
    const localTan = tempForward.set(
      -Math.sin(autoOrbitAngle),
      0,
      Math.cos(autoOrbitAngle)
    ).normalize();

    rig.tiltFrame.updateMatrixWorld(true);
    rig.tiltFrame.getWorldQuaternion(tempWorldQuat);

    refs.rocketRig.position.copy(localPos).applyMatrix4(rig.tiltFrame.matrixWorld);
    const worldTan = localTan.applyQuaternion(tempWorldQuat).normalize();
    tempTiltUp.copy(UP).applyQuaternion(tempWorldQuat).normalize();

    // Build right-handed basis where -Z (rocket nose) points along worldTan
    tempZ.copy(worldTan).negate();
    tempY.copy(tempTiltUp).projectOnPlane(tempZ).normalize();
    if (tempY.lengthSq() < 0.001) tempY.set(0, 1, 0);
    tempX.crossVectors(tempY, tempZ).normalize();
    tempBasisMat.makeBasis(tempX, tempY, tempZ);
    tempTargetQuat.setFromRotationMatrix(tempBasisMat);
    // Subtle inward banking while cruising in orbit
    tempBankQuat.setFromAxisAngle(worldTan, 0.28);
    tempTargetQuat.premultiply(tempBankQuat);
    refs.rocketRig.quaternion.slerp(tempTargetQuat, 1 - Math.exp(-6 * dt));

    targetThrust = 0.42;

    flight.trailTimer += dt;
    if (flight.trailTimer > 0.05) {
      flight.trailTimer = 0;
      tempNozzle.copy(refs.rocketRig.position).addScaledVector(worldTan, -refs.rocketHalfLen * 1.15);
      spawnTrailPuff(tempNozzle, false);
    }

    if (appMode === 'pilot') {
      const desiredFov = 46;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-4 * dt));
        camera.updateProjectionMatrix();
      }
      tempRadialOut.copy(refs.rocketRig.position).sub(rig.group.position).normalize();
      tempCamPos
        .copy(refs.rocketRig.position)
        .addScaledVector(worldTan, -24)
        .addScaledVector(tempRadialOut, 16)
        .addScaledVector(tempTiltUp, 8);
      tempCamTarget
        .copy(refs.rocketRig.position)
        .lerp(rig.group.position, 0.48);

      const alpha = 1 - Math.exp(-5 * dt);
      camera.position.lerp(tempCamPos, alpha);
      controls.target.lerp(tempCamTarget, alpha);
      camera.lookAt(controls.target);
    }
  } else {
    // Free 3D flight ('flying')
    flightBlend = THREE.MathUtils.lerp(flightBlend, 1, 1 - Math.exp(-4.5 * dt));

    let fwdInput = 0;
    let turnInput = 0;
    let climbInput = 0;

    if (appMode === 'pilot') {
      if (keys.has('KeyA') || keys.has('ArrowLeft')) turnInput += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) turnInput -= 1;

      if (flightAxisMode === 'vertical') {
        // Dedicated 3D Up / Down Mode: W/S & ↑/↓ climb/dive vertically
        if (keys.has('KeyW') || keys.has('ArrowUp')) climbInput += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) climbInput -= 1;
      } else {
        // Cruise Mode: W/S thrust forward/back
        if (keys.has('KeyW') || keys.has('ArrowUp')) fwdInput += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) fwdInput -= 1;
      }

      // Always-available vertical keys (safe on QWERTY & French AZERTY) + hold buttons
      if (keys.has('Space') || keys.has('KeyE') || keys.has('PageUp') || uiClimbHeld) climbInput += 1;
      if (keys.has('KeyC') || keys.has('PageDown') || uiDiveHeld) climbInput -= 1;
      climbInput = THREE.MathUtils.clamp(climbInput, -1, 1);

      boosting =
        (keys.has('ShiftLeft') || keys.has('ShiftRight')) &&
        (fwdInput > 0 || climbInput !== 0);
    }

    const turnRate = 1.65;
    flight.yaw += turnInput * turnRate * dt;

    const maxSpeed = boosting ? 158 : 96;
    const accel = boosting ? 145 : 82;

    if (fwdInput !== 0) {
      flight.speed += fwdInput * accel * dt;
      flight.speed = THREE.MathUtils.clamp(flight.speed, -34, maxSpeed);
    } else {
      flight.speed *= Math.exp(-1.9 * dt);
      if (Math.abs(flight.speed) < 0.25) flight.speed = 0;
    }

    const maxVert = boosting ? 110 : 68;
    if (climbInput !== 0) {
      flight.verticalVel = THREE.MathUtils.lerp(
        flight.verticalVel,
        climbInput * maxVert,
        1 - Math.exp(-4.5 * dt)
      );
    } else {
      flight.verticalVel *= Math.exp(-3.4 * dt);
      if (Math.abs(flight.verticalVel) < 0.25) flight.verticalVel = 0;
    }

    // Move along forward vector (-Z rotated by yaw) + vertical Y axis
    tempForward.set(0, 0, -1).applyAxisAngle(UP, flight.yaw);
    refs.rocketRig.position.addScaledVector(tempForward, flight.speed * dt);
    refs.rocketRig.position.y += flight.verticalVel * dt;

    // Expressive 3D pitch (steeper in Up/Down Mode) + roll banking
    const maxPitch = flightAxisMode === 'vertical' ? 1.25 : 0.65;
    const desiredPitch =
      climbInput !== 0
        ? climbInput * maxPitch
        : THREE.MathUtils.clamp(flight.verticalVel / 95, -maxPitch, maxPitch);

    flight.bankAngle = THREE.MathUtils.lerp(flight.bankAngle, turnInput * 0.36, 1 - Math.exp(-7 * dt));
    flight.pitchAngle = THREE.MathUtils.lerp(flight.pitchAngle, desiredPitch, 1 - Math.exp(-6.5 * dt));
    refs.rocketRig.rotation.order = 'YXZ';
    refs.rocketRig.rotation.set(flight.pitchAngle, flight.yaw, flight.bankAngle);

    // Flame cuts completely to 0 when stationary / not actively thrusting
    const isActivelyThrusting = fwdInput !== 0 || climbInput !== 0;
    if (isActivelyThrusting) {
      targetThrust = boosting ? 1.55 : fwdInput < 0 ? 0.45 : 1.0;
    } else {
      targetThrust = 0;
    }

    // Collision avoidance against planets
    for (const [key, cfg] of Object.entries(PLANETS)) {
      const pPos = planetRigs[key].group.position;
      const minDist = cfg.coreR + 10;
      const dist = refs.rocketRig.position.distanceTo(pPos);
      if (dist < minDist && dist > 0.001) {
        tempVec.copy(refs.rocketRig.position).sub(pPos).normalize();
        refs.rocketRig.position.copy(pPos).addScaledVector(tempVec, minDist);
      }
    }

    // 3D spherical safety bounds around Gargantua and outer system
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
      const yVal = Math.round(refs.rocketRig.position.y);
      valElevEl.textContent = `${yVal > 0 ? '+' : ''}${yVal} m`;
      valAltEl.textContent = `${Math.round(rFromCenter)} m`;
      boostChipEl.hidden = !boosting;

      // Chase camera follows rocket through full 3D climbs & dives
      const desiredFov = boosting ? 54 : 46;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-5 * dt));
        camera.updateProjectionMatrix();
      }
      tempCamTarget.copy(refs.rocketRig.position).addScaledVector(tempForward, 10);
      tempCamPos
        .copy(refs.rocketRig.position)
        .addScaledVector(tempForward, boosting ? -34 : -27)
        .add(new THREE.Vector3(0, 9.5 - flight.pitchAngle * 6.0, 0));

      const camAlpha = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(tempCamPos, camAlpha);
      controls.target.lerp(tempCamTarget, camAlpha);
      camera.lookAt(controls.target);
    }

    // Emit trail puffs ONLY while thruster is actively firing
    if (targetThrust > 0.15) {
      flight.trailTimer += dt;
      if (flight.trailTimer > (boosting ? 0.016 : 0.032)) {
        flight.trailTimer = 0;
        tempForward.set(0, 0, -1).applyEuler(refs.rocketRig.rotation);
        tempNozzle.copy(refs.rocketRig.position).addScaledVector(tempForward, -refs.rocketHalfLen * 1.15);
        spawnTrailPuff(tempNozzle, boosting);
      }
    }
  }

  // Smooth tilt from upright (+Y on pad) to nose-first (-Z in space)
  refs.rocketTilt.rotation.x = -Math.PI * 0.5 * flightBlend;
  refs.rocketTilt.position.set(0, 0, refs.rocketHalfLen * flightBlend);

  // EngineFlame cutoff: completely hidden & zero light when not moving / not thrusting
  thrustLevel = THREE.MathUtils.lerp(thrustLevel, targetThrust, 1 - Math.exp(-10 * dt));
  if (refs.engineFlame) {
    if (thrustLevel < 0.03) {
      refs.engineFlame.visible = false;
      refs.engineFlame.scale.set(0, 0, 0);
      if (refs.flameLight) refs.flameLight.intensity = 0;
    } else {
      refs.engineFlame.visible = true;
      const flicker = 0.90 + Math.sin(elapsed * 28) * 0.10;
      const wScale = 0.85 + thrustLevel * 0.18;
      refs.engineFlame.scale.set(
        refs.rocketBaseFlameScale.x * wScale,
        refs.rocketBaseFlameScale.y * thrustLevel * flicker,
        refs.rocketBaseFlameScale.z * wScale
      );
      if (refs.flameLight) {
        refs.flameLight.intensity = boosting ? 3.8 : Math.min(2.6, thrustLevel * 2.1);
      }
    }
  }

  updateTrail(dt);
  updateProximity();

  // 4. Orbit View Camera Tracking (moves smoothly along with spinning/orbiting bodies)
  if (appMode === 'orbit') {
    if (Math.abs(camera.fov - 45) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, 45, 1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }

    if (followedBody) {
      followedBody.getWorldPosition(tempRocketWP);
      if (hasLastFollowed) {
        tempDelta.copy(tempRocketWP).sub(lastFollowedPos);
        camera.position.add(tempDelta);
        controls.target.add(tempDelta);
        if (cameraTransition) {
          cameraTransition.endPos.add(tempDelta);
          cameraTransition.endTarget.add(tempDelta);
        }
      }
      lastFollowedPos.copy(tempRocketWP);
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

  // Keep Gargantua's lensed halo upright & facing camera
  if (refs.haloBillboard) {
    refs.haloBillboard.rotation.y = Math.atan2(camera.position.x, camera.position.z);
  }

  composer.render();
}

applyLanguage(currentLang);
requestAnimationFrame(animate);
initScene();
