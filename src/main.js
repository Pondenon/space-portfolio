import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  LANG_STORAGE_KEY,
  detectInitialLang,
  LINKS,
  TRANSLATIONS,
  DOSSIERS,
} from './data/content.js';
import { spaceAudio } from './audio.js';

// ---------------------------------------------------------------------------
// Config & Distinct Keplerian Circular Orbital Speeds
// (omega scales ~ r^-1.5 so inner planets visibly outrun outer planets)
// ---------------------------------------------------------------------------
const MODELS_BASE = `${import.meta.env.BASE_URL}models/`;

const PLANETS = {
  moon: {
    orbitR: 265,
    angle: 0.42,
    orbitSpeed: 0.068,       // Fastest circular orbit (~92s / rev, ~18.0 m/s)
    radarColor: '#d9dde6',
    radarLetter: 'M',
    coreR: 16,
    tiltDeg: 32,
    spinSpeed: 0.30,         // Axial spin (+Y local = CCW from above)
    precessionSpeed: 0.09,
    rocketOrbitR: 25.5,
    rocketOrbitSpeed: 0.72,  // Rocket auto-orbit (CW from above = opposite spin)
    approachR: 68,
    focusDist: 62,
  },
  projects: {
    orbitR: 355,
    angle: 2.38,
    orbitSpeed: 0.044,       // (~143s / rev, ~15.6 m/s)
    radarColor: '#38e8ff',
    radarLetter: 'P',
    coreR: 20,
    tiltDeg: 58,
    spinSpeed: 0.28,
    precessionSpeed: 0.11,
    rocketOrbitR: 35.5,
    rocketOrbitSpeed: 0.56,
    approachR: 82,
    focusDist: 86,
  },
  experiences: {
    orbitR: 455,
    angle: -1.08,
    orbitSpeed: 0.030,       // (~209s / rev, ~13.7 m/s)
    radarColor: '#f5b951',
    radarLetter: 'E',
    coreR: 24,
    tiltDeg: 55,
    spinSpeed: 0.32,
    precessionSpeed: 0.10,
    rocketOrbitR: 36.0,
    rocketOrbitSpeed: 0.54,
    approachR: 82,
    focusDist: 88,
  },
  interests: {
    orbitR: 560,
    angle: -2.48,
    orbitSpeed: 0.022,       // Slowest circular orbit (~286s / rev, ~12.3 m/s)
    radarColor: '#69f0a4',
    radarLetter: 'I',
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

const MOON_PAD_Y = 16.026;

const SAT_CONFIG = {
  moon: { targetSpan: 11.5, orbitRadius: 35.5, speed: 0.26, phase: 0.6, bobAmp: 4.5 },
  projects: { targetSpan: 13.5, orbitRadius: 46.5, speed: 0.20, phase: 2.1, bobAmp: 5.5 },
};

const GARGANTUA_MIN_R = 186;
const SYSTEM_MAX_R = 900;
const RADAR_MAX_R = 620;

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

const linkCvEl = document.getElementById('link-cv');
const linkCvLabelEl = document.getElementById('link-cv-label');
const linkGithubEl = document.getElementById('link-github');
const linkLinkedinEl = document.getElementById('link-linkedin');
const linkEmailBtn = document.getElementById('link-email');

const audioBtn = document.getElementById('audio-btn');
const audioIconMuted = document.getElementById('audio-icon-muted');
const audioIconOn = document.getElementById('audio-icon-on');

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
const dossierPromptBtn = document.getElementById('dossier-prompt-btn');
const dossierPromptTextEl = document.getElementById('dossier-prompt-text');
const hudWarningEl = document.getElementById('hud-warning');

const radarCanvas = document.getElementById('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');
const radarTitleEl = document.getElementById('radar-title');

const dossierPanelEl = document.getElementById('dossier-panel');
const dossierKickerEl = document.getElementById('dossier-kicker');
const dossierTitleEl = document.getElementById('dossier-title');
const dossierSubtitleEl = document.getElementById('dossier-subtitle');
const dossierCloseBtn = document.getElementById('dossier-close');
const dossierBodyEl = document.getElementById('dossier-body');

const toastEl = document.getElementById('toast');
const toastTextEl = document.getElementById('toast-text');
const toastLinkEl = document.getElementById('toast-link');

const langEnBtn = document.getElementById('lang-en');
const langFrBtn = document.getElementById('lang-fr');
const focusButtons = Array.from(document.querySelectorAll('#focus-bar button'));

// Wire static top-bar recruiter links
linkCvEl.href = LINKS.cv;
linkGithubEl.href = LINKS.github;
if (LINKS.linkedin) {
  linkLinkedinEl.href = LINKS.linkedin;
} else {
  linkLinkedinEl.href = '#';
  linkLinkedinEl.removeAttribute('target');
}

// ---------------------------------------------------------------------------
// Toast Helper
// ---------------------------------------------------------------------------
let toastTimer = null;
function showToast(text, linkLabel = null, linkHref = null) {
  toastTextEl.textContent = text;
  if (linkLabel && linkHref) {
    toastLinkEl.textContent = linkLabel;
    toastLinkEl.href = linkHref;
    toastLinkEl.hidden = false;
  } else {
    toastLinkEl.hidden = true;
  }
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3400);
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(LINKS.email);
  } catch {
    // Fallback if clipboard blocked
  }
  showToast(t().toasts.emailCopied(LINKS.email), t().toasts.openMail, `mailto:${LINKS.email}`);
  spaceAudio.playChime(659.25, 0.1, 0.12);
}

linkEmailBtn.addEventListener('click', () => {
  copyEmail();
  linkEmailBtn.blur();
});

linkLinkedinEl.addEventListener('click', (e) => {
  if (!LINKS.linkedin) {
    e.preventDefault();
    showToast(t().toasts.linkedinPending);
    linkLinkedinEl.blur();
  }
});

// Audio Toggle (strictly muted by default)
audioBtn.addEventListener('click', () => {
  const muted = spaceAudio.toggleMute();
  audioBtn.classList.toggle('audio-active', !muted);
  audioBtn.setAttribute('aria-pressed', String(!muted));
  audioIconMuted.hidden = !muted;
  audioIconOn.hidden = muted;
  audioBtn.title = muted ? t().audioMutedTitle : t().audioOnTitle;
  audioBtn.blur();
});

// ---------------------------------------------------------------------------
// Bilingual State (EN / FR)
// ---------------------------------------------------------------------------
let currentLang = detectInitialLang();
let lastLoaderStatusFn = (d) => d.loaderPreparing;
let activeDossierKey = null;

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
  if (failedFiles.length > 0) loaderErrorEl.textContent = dict.loaderError(failedFiles);

  linkCvLabelEl.textContent = dict.pills.cv;
  linkCvEl.title = dict.pills.cvTitle;
  linkGithubEl.title = dict.pills.githubTitle;
  linkLinkedinEl.title = dict.pills.linkedinTitle;
  linkEmailBtn.title = dict.pills.emailTitle;
  radarTitleEl.textContent = dict.radarTitle;
  audioBtn.title = spaceAudio.muted ? dict.audioMutedTitle : dict.audioOnTitle;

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

  if (activeDossierKey) renderDossier(activeDossierKey);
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
// Phase 3 Dossiers & Satellite Transmission Cards
// ---------------------------------------------------------------------------
function openDossier(key) {
  if (!DOSSIERS[key]) {
    closeDossier();
    return;
  }
  activeDossierKey = key;
  renderDossier(key);
  dossierPanelEl.hidden = false;
  updateOrbitPromptUI();
}

function closeDossier() {
  activeDossierKey = null;
  dossierPanelEl.hidden = true;
  updateOrbitPromptUI();
}

dossierCloseBtn.addEventListener('click', () => {
  closeDossier();
  dossierCloseBtn.blur();
});

function renderDossier(key) {
  const data = DOSSIERS[key];
  if (!data) return;
  const L = currentLang;

  dossierKickerEl.textContent = data.kicker[L];
  dossierTitleEl.textContent = data.title[L];
  dossierSubtitleEl.textContent = data.subtitle[L];

  const parts = [];

  if (data.intro) {
    parts.push(`<p class="dossier-intro">${data.intro[L]}</p>`);
  }

  if (data.ctaPrimary || data.ctaSecondary) {
    parts.push('<div class="dossier-actions">');
    if (data.ctaPrimary) {
      parts.push(
        `<a class="dossier-btn primary" href="${data.ctaPrimary.href}" target="_blank" rel="noopener noreferrer"${
          data.ctaPrimary.download ? ' download' : ''
        }>${data.ctaPrimary.label[L]}</a>`
      );
    }
    if (data.ctaSecondary) {
      parts.push(
        `<button type="button" class="dossier-btn cool" data-jump="${data.ctaSecondary.focus}">${data.ctaSecondary.label[L]} →</button>`
      );
    }
    parts.push('</div>');
  }

  if (key === 'moon') {
    parts.push(`<p class="dossier-section-title">${data.educationTitle[L]}</p>`);
    data.education.forEach((ed) => {
      parts.push(`
        <div class="dossier-card">
          <div class="card-top">
            <span class="card-title">${ed.school}</span>
          </div>
          <span class="card-meta">${ed.term[L]}</span>
          <ul class="card-list">
            ${ed.items[L].map((item) => `<li>${item}</li>`).join('')}
          </ul>
        </div>
      `);
    });
  } else if (key === 'projects') {
    data.projects.forEach((p) => {
      parts.push(`
        <div class="dossier-card${p.featured ? ' featured' : ''}">
          <div class="card-top">
            <span class="card-title">${p.name}</span>
            <span class="card-meta">${p.period[L]}</span>
          </div>
          <p class="card-desc">${p.desc[L]}</p>
          <div class="tag-row">${p.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}</div>
          <div class="card-link-row">
            <a class="inline-link" href="${p.repo}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          </div>
        </div>
      `);
    });
  } else if (key === 'experiences') {
    data.items.forEach((ex) => {
      parts.push(`
        <div class="dossier-card">
          <div class="card-top">
            <span class="card-title">${ex.org}</span>
          </div>
          <span class="card-meta">${ex.role[L]} · ${ex.meta[L]}</span>
          <span class="card-landmark">${ex.landmark[L]}</span>
          <p class="card-desc">${ex.desc[L]}</p>
        </div>
      `);
    });
  } else if (key === 'interests') {
    data.items.forEach((it) => {
      parts.push(`
        <div class="dossier-card">
          <div class="card-top">
            <span class="card-title">${it.title[L]}</span>
          </div>
          <span class="card-meta">${it.tag[L]}</span>
          <p class="card-desc">${it.desc[L]}</p>
        </div>
      `);
    });
  } else if (key === 'moonLinks' || key === 'projectsLinks') {
    data.items.forEach((item) => {
      if (item.copyValue) {
        parts.push(`
          <button type="button" class="sat-link-card" data-copy-email="${item.copyValue}">
            <span class="sat-badge">${item.badge}</span>
            <span class="sat-text">
              <div class="sat-label">${item.label[L]}</div>
              <div class="sat-desc">${item.desc[L]}</div>
            </span>
            <span aria-hidden="true">⧉</span>
          </button>
        `);
      } else if (item.isPendingLinkedin) {
        parts.push(`
          <button type="button" class="sat-link-card" data-pending-linkedin="1">
            <span class="sat-badge">${item.badge}</span>
            <span class="sat-text">
              <div class="sat-label">${item.label[L]}</div>
              <div class="sat-desc">${item.desc[L]}</div>
            </span>
            <span aria-hidden="true">…</span>
          </button>
        `);
      } else {
        parts.push(`
          <a class="sat-link-card" href="${item.href}" target="_blank" rel="noopener noreferrer"${
            item.download ? ' download' : ''
          }>
            <span class="sat-badge">${item.badge}</span>
            <span class="sat-text">
              <div class="sat-label">${item.label[L]}</div>
              <div class="sat-desc">${item.desc[L]}</div>
            </span>
            <span aria-hidden="true">↗</span>
          </a>
        `);
      }
    });
  } else if (key === 'gargantua') {
    parts.push(`<p class="dossier-section-title">${data.telemetryTitle[L]}</p>`);
    const rows = Object.entries(PLANETS)
      .map(([pk, cfg]) => {
        const linear = (cfg.orbitSpeed * cfg.orbitR).toFixed(1);
        const period = Math.round((Math.PI * 2) / cfg.orbitSpeed);
        return `
          <tr>
            <td><strong style="color:${cfg.radarColor}">${t().nav[pk]}</strong></td>
            <td>${cfg.orbitR} m</td>
            <td>${cfg.orbitSpeed.toFixed(3)} rad/s</td>
            <td>${linear} m/s</td>
            <td>${period}s</td>
          </tr>
        `;
      })
      .join('');
    parts.push(`
      <div class="dossier-card">
        <table class="telem-table">
          <thead>
            <tr>
              <th>Body</th>
              <th>R</th>
              <th>ω</th>
              <th>v</th>
              <th>T</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `);
  }

  dossierBodyEl.innerHTML = parts.join('');
}

dossierBodyEl.addEventListener('click', (e) => {
  const jumpBtn = e.target.closest('[data-jump]');
  if (jumpBtn) {
    focusOn(jumpBtn.getAttribute('data-jump'));
    return;
  }
  const copyBtn = e.target.closest('[data-copy-email]');
  if (copyBtn) {
    copyEmail();
    return;
  }
  const pendingBtn = e.target.closest('[data-pending-linkedin]');
  if (pendingBtn) {
    showToast(t().toasts.linkedinPending);
  }
});

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera & Softened Bloom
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
// Strict Single-Source Lighting (Gargantua ONLY — zero bleed on night side)
// ---------------------------------------------------------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.5;
pmrem.dispose();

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
    if (trailAges[i] < 1) trailAges[i] = Math.min(1, trailAges[i] + dt * 1.6);
    const life = 1 - trailAges[i];
    trailColors[i * 3] = life * 1.0;
    trailColors[i * 3 + 1] = life * life * 0.62;
    trailColors[i * 3 + 2] = life * life * life * 0.2;
  }
  trailGeo.attributes.position.needsUpdate = true;
  trailGeo.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Helpers & Planet Rigs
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

function killPlanetBacksideFill(root) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if ('envMapIntensity' in mat) mat.envMapIntensity = 0.02;
    });
  });
}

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
  diskGroup: null,
  debrisStream: null,
  haloBillboard: null,
  experiencesClouds: null,
  forgeRing: null,
  shuttleLane: null,
  shazamWaves: null,
  shazamBaseScale: new THREE.Vector3(1, 1, 1),
  lavaCoreMat: null,
  lavaBaseEmissive: 1.0,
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

  // 1. Gargantua (toned-down luminosity + animated disk/debris/halo)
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

    refs.diskGroup = g.getObjectByName('AccretionDiskGroup') || null;
    refs.debrisStream = g.getObjectByName('DebrisStream') || null;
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
    const waves = forge.getObjectByName('ShazamSoundWaves') || null;
    if (waves) {
      refs.shazamWaves = waves;
      refs.shazamBaseScale.copy(waves.scale);
    }
    const lava = forge.getObjectByName('LavaCore') || null;
    if (lava && lava.material && 'emissiveIntensity' in lava.material) {
      refs.lavaCoreMat = lava.material;
      refs.lavaBaseEmissive = lava.material.emissiveIntensity || 1.0;
    }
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

  // 6. Interests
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

  // 7. Two bigger satellites (Moon Links + Projects Links)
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

  mountRocketOnMoonPad();

  if (failedFiles.length === 0) {
    updateLoaderUI((d) => d.loaderReady);
    setTimeout(() => loaderEl.classList.add('hidden'), 260);
  }
}

// ---------------------------------------------------------------------------
// Flight, Up/Down 3D Mode & Auto-Orbit State
// ---------------------------------------------------------------------------
let appMode = 'orbit';
let rocketStatus = 'parked';
let flightAxisMode = 'cruise';
let flightBlend = 0;
let thrustLevel = 0;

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
  const promptTarget = activeOrbitKey || nearbyPlanetKey;
  if (rocketStatus === 'orbiting' && activeOrbitKey) {
    orbitPromptEl.hidden = false;
    orbitPromptBtn.classList.add('active-orbit');
    orbitPromptTextEl.textContent = dict.btnLeaveOrbit;
    dossierPromptBtn.hidden = false;
    dossierPromptTextEl.textContent =
      activeDossierKey === promptTarget ? dict.btnCloseInfo : dict.btnOpenInfo;
  } else if (appMode === 'pilot' && rocketStatus === 'flying' && nearbyPlanetKey) {
    orbitPromptEl.hidden = false;
    orbitPromptBtn.classList.remove('active-orbit');
    orbitPromptTextEl.textContent = dict.btnOrbitPlanet(dict.nav[nearbyPlanetKey]);
    dossierPromptBtn.hidden = false;
    dossierPromptTextEl.textContent =
      activeDossierKey === promptTarget ? dict.btnCloseInfo : dict.btnOpenInfo;
  } else {
    orbitPromptEl.hidden = true;
  }
}

function launchFromMoonPad() {
  scene.attach(refs.rocketRig);
  const padNormal = new THREE.Vector3(0, 1, 0)
    .applyQuaternion(refs.rocketRig.quaternion)
    .normalize();

  refs.rocketRig.position.addScaledVector(padNormal, 3.0);
  flight.yaw = Math.atan2(-padNormal.x, -padNormal.z);
  flight.speed = 32;
  flight.verticalVel = padNormal.y * 20;
  rocketStatus = 'flying';
  spaceAudio.playChime(392, 0.16, 0.14);
}

function enterPilotMode() {
  cameraTransition = null;
  followedBody = null;
  appMode = 'pilot';
  controls.enabled = false;
  closeDossier();

  if (rocketStatus === 'parked') launchFromMoonPad();

  setActiveFocusButton('rocket');
  syncModeHUD();
}

function exitPilotMode(keepFollowingRocket = true) {
  appMode = 'orbit';
  controls.enabled = true;
  if (keepFollowingRocket) focusOn('rocket', false);
  syncModeHUD();
}

function landRocketOnMoon() {
  mountRocketOnMoonPad();
  appMode = 'orbit';
  controls.enabled = true;
  focusOn('rocket', false);
  syncModeHUD();
  spaceAudio.playChime(329.63, 0.2, 0.12);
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
  spaceAudio.playOrbitLock();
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
  spaceAudio.playChime(440, 0.12, 0.12);
  syncModeHUD();
}

function toggleFlightAxisMode() {
  flightAxisMode = flightAxisMode === 'cruise' ? 'vertical' : 'cruise';
  syncModeHUD();
}

function toggleNearbyDossier() {
  const key = activeOrbitKey || nearbyPlanetKey;
  if (!key) return;
  if (activeDossierKey === key) closeDossier();
  else openDossier(key);
}

// HUD Listeners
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

dossierPromptBtn.addEventListener('click', () => {
  toggleNearbyDossier();
  dossierPromptBtn.blur();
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
// Sunlit 3/4 Focus Framing + Automatic Phase 3 Dossiers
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
      return { body: refs.rocketRig, camOffset: computeSunlitOffset(wp, 26, 0.36) };
    }
    case 'moon':
      return {
        body: planetRigs.moon.group,
        camOffset: computeSunlitOffset(planetRigs.moon.group.position, PLANETS.moon.focusDist),
      };
    case 'moonLinks':
      return {
        body: refs.moonSat || planetRigs.moon.group,
        camOffset: computeSunlitOffset((refs.moonSat || planetRigs.moon.group).position, 28, 0.32),
      };
    case 'projects':
      return {
        body: planetRigs.projects.group,
        camOffset: computeSunlitOffset(planetRigs.projects.group.position, PLANETS.projects.focusDist),
      };
    case 'projectsLinks':
      return {
        body: refs.projectsSat || planetRigs.projects.group,
        camOffset: computeSunlitOffset((refs.projectsSat || planetRigs.projects.group).position, 32, 0.32),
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

function focusOn(key, shouldOpenDossier = true) {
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
  spaceAudio.playChime(523.25, 0.1, 0.1);

  if (shouldOpenDossier && DOSSIERS[key]) openDossier(key);
  else if (key === 'system' || key === 'rocket') closeDossier();
}

focusButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    focusOn(btn.dataset.focus);
    btn.blur();
  });
});

// Direct 3D Clicking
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

// Keyboard Controls (browser shortcuts like Cmd+R stay untouched)
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const code = e.code;

  if (code === 'Escape') {
    closeDossier();
    return;
  }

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
  } else if (code === 'KeyI' && (activeOrbitKey || nearbyPlanetKey)) {
    toggleNearbyDossier();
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
// Live Clickable 2D Radar Minimap
// ---------------------------------------------------------------------------
let radarBlips = [];

function drawRadar(rocketWorldPos) {
  const size = radarCanvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const maxPx = size / 2 - 12;
  const scale = maxPx / RADAR_MAX_R;

  radarCtx.clearRect(0, 0, size, size);

  // Subtle crosshairs
  radarCtx.strokeStyle = 'rgba(148, 179, 255, 0.14)';
  radarCtx.lineWidth = 1;
  radarCtx.beginPath();
  radarCtx.moveTo(cx, 8);
  radarCtx.lineTo(cx, size - 8);
  radarCtx.moveTo(8, cy);
  radarCtx.lineTo(size - 8, cy);
  radarCtx.stroke();

  // Orbital rings
  Object.values(PLANETS).forEach((cfg) => {
    radarCtx.strokeStyle = 'rgba(148, 179, 255, 0.2)';
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, cfg.orbitR * scale, 0, Math.PI * 2);
    radarCtx.stroke();
  });

  // Gargantua center glow
  const grad = radarCtx.createRadialGradient(cx, cy, 1, cx, cy, 12);
  grad.addColorStop(0, '#000000');
  grad.addColorStop(0.35, '#ffbe66');
  grad.addColorStop(1, 'rgba(255, 160, 50, 0)');
  radarCtx.fillStyle = grad;
  radarCtx.beginPath();
  radarCtx.arc(cx, cy, 12, 0, Math.PI * 2);
  radarCtx.fill();

  const blips = [{ key: 'gargantua', x: cx, y: cy, r: 10 }];

  // Planets moving live at distinct circular orbital speeds
  radarCtx.font = '700 8px -apple-system, BlinkMacSystemFont, sans-serif';
  radarCtx.textAlign = 'center';
  radarCtx.textBaseline = 'middle';

  for (const [key, cfg] of Object.entries(PLANETS)) {
    const pos = planetRigs[key].group.position;
    const px = cx + pos.x * scale;
    const py = cy + pos.z * scale;
    const isNear = nearbyPlanetKey === key || activeOrbitKey === key;

    if (isNear) {
      radarCtx.strokeStyle = '#55d6ff';
      radarCtx.lineWidth = 1.4;
      radarCtx.beginPath();
      radarCtx.arc(px, py, 8.5, 0, Math.PI * 2);
      radarCtx.stroke();
    }

    radarCtx.fillStyle = cfg.radarColor;
    radarCtx.beginPath();
    radarCtx.arc(px, py, 4.6, 0, Math.PI * 2);
    radarCtx.fill();

    radarCtx.fillStyle = '#040812';
    radarCtx.fillText(cfg.radarLetter, px, py + 0.5);

    blips.push({ key, x: px, y: py, r: 11 });
  }

  // Rocket dot / chevron
  const rx = THREE.MathUtils.clamp(cx + rocketWorldPos.x * scale, 10, size - 10);
  const ry = THREE.MathUtils.clamp(cy + rocketWorldPos.z * scale, 10, size - 10);
  radarCtx.fillStyle = rocketStatus === 'orbiting' ? '#55d6ff' : '#ff5e4d';
  radarCtx.beginPath();
  radarCtx.arc(rx, ry, 3.2, 0, Math.PI * 2);
  radarCtx.fill();
  radarCtx.strokeStyle = '#ffffff';
  radarCtx.lineWidth = 1;
  radarCtx.stroke();

  radarBlips = blips;
}

radarCanvas.addEventListener('pointermove', (e) => {
  const rect = radarCanvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * radarCanvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * radarCanvas.height;
  const hit = radarBlips.find((b) => Math.hypot(mx - b.x, my - b.y) <= b.r);
  radarCanvas.style.cursor = hit ? 'pointer' : 'default';
});

radarCanvas.addEventListener('click', (e) => {
  const rect = radarCanvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * radarCanvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * radarCanvas.height;
  const hit = radarBlips.find((b) => Math.hypot(mx - b.x, my - b.y) <= b.r);
  if (hit) focusOn(hit.key);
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
// Proximity Sensor
// ---------------------------------------------------------------------------
function updateProximity(rocketWP) {
  if (rocketStatus === 'parked') {
    if (nearbyPlanetKey !== null) {
      nearbyPlanetKey = null;
      updateOrbitPromptUI();
    }
    proximityPillEl.hidden = true;
    return;
  }

  let closestPlanet = null;
  let closestPlanetDist = Infinity;

  for (const [key, cfg] of Object.entries(PLANETS)) {
    const d = rocketWP.distanceTo(planetRigs[key].group.position);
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
    const d = rocketWP.distanceTo(sc.pos);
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

  // 1. Distinct Circular Orbital Revolution + Tilted Axial Spin + Precession
  for (const [key, cfg] of Object.entries(PLANETS)) {
    const rig = planetRigs[key];
    rig.angle += cfg.orbitSpeed * dt;
    polarToVec(cfg.orbitR, rig.angle, rig.group.position);

    rig.spinPivot.rotation.y += cfg.spinSpeed * dt;
    rig.precessionPivot.rotation.y += cfg.precessionSpeed * dt;
  }

  // Secondary landmark & Gargantua animations
  if (refs.diskGroup) refs.diskGroup.rotation.y += dt * 0.28;
  if (refs.debrisStream) refs.debrisStream.rotation.y += dt * 0.05;
  if (refs.forgeRing) refs.forgeRing.rotateY(dt * 0.24);
  if (refs.shuttleLane) refs.shuttleLane.rotateY(-dt * 0.45);
  if (refs.shazamWaves) {
    const pulse = 1.0 + 0.08 * Math.sin(elapsed * 3.8);
    refs.shazamWaves.scale.copy(refs.shazamBaseScale).multiplyScalar(pulse);
  }
  if (refs.lavaCoreMat) {
    refs.lavaCoreMat.emissiveIntensity =
      refs.lavaBaseEmissive * (0.9 + 0.16 * Math.sin(elapsed * 1.4));
  }
  if (refs.experiencesClouds) refs.experiencesClouds.rotation.y += dt * 0.05;
  for (const s of refs.interestsSpinners) s.obj.rotation.y += dt * s.speed;
  spaceDust.rotation.y += dt * 0.005;

  // 2. Orbit the 2 Satellites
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

  // 3. Rocket Behavior (Parked | Free 3D Flight | Opposite-Direction Auto-Orbit)
  let boosting = false;
  let targetThrust = 0;

  if (rocketStatus === 'parked') {
    flightBlend = 0;
    targetThrust = 0;
  } else if (rocketStatus === 'orbiting' && activeOrbitKey) {
    flightBlend = THREE.MathUtils.lerp(flightBlend, 1, 1 - Math.exp(-5 * dt));

    const rig = planetRigs[activeOrbitKey];
    const cfg = PLANETS[activeOrbitKey];

    // CW around local +Y = strictly opposite CCW planet spin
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

    tempZ.copy(worldTan).negate();
    tempY.copy(tempTiltUp).projectOnPlane(tempZ).normalize();
    if (tempY.lengthSq() < 0.001) tempY.set(0, 1, 0);
    tempX.crossVectors(tempY, tempZ).normalize();
    tempBasisMat.makeBasis(tempX, tempY, tempZ);
    tempTargetQuat.setFromRotationMatrix(tempBasisMat);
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
      tempCamTarget.copy(refs.rocketRig.position).lerp(rig.group.position, 0.48);

      const alpha = 1 - Math.exp(-5 * dt);
      camera.position.lerp(tempCamPos, alpha);
      controls.target.lerp(tempCamTarget, alpha);
      camera.lookAt(controls.target);
    }
  } else {
    flightBlend = THREE.MathUtils.lerp(flightBlend, 1, 1 - Math.exp(-4.5 * dt));

    let fwdInput = 0;
    let turnInput = 0;
    let climbInput = 0;

    if (appMode === 'pilot') {
      if (keys.has('KeyA') || keys.has('ArrowLeft')) turnInput += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) turnInput -= 1;

      if (flightAxisMode === 'vertical') {
        if (keys.has('KeyW') || keys.has('ArrowUp')) climbInput += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) climbInput -= 1;
      } else {
        if (keys.has('KeyW') || keys.has('ArrowUp')) fwdInput += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) fwdInput -= 1;
      }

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

    tempForward.set(0, 0, -1).applyAxisAngle(UP, flight.yaw);
    refs.rocketRig.position.addScaledVector(tempForward, flight.speed * dt);
    refs.rocketRig.position.y += flight.verticalVel * dt;

    const maxPitch = flightAxisMode === 'vertical' ? 1.25 : 0.65;
    const desiredPitch =
      climbInput !== 0
        ? climbInput * maxPitch
        : THREE.MathUtils.clamp(flight.verticalVel / 95, -maxPitch, maxPitch);

    flight.bankAngle = THREE.MathUtils.lerp(flight.bankAngle, turnInput * 0.36, 1 - Math.exp(-7 * dt));
    flight.pitchAngle = THREE.MathUtils.lerp(flight.pitchAngle, desiredPitch, 1 - Math.exp(-6.5 * dt));
    refs.rocketRig.rotation.order = 'YXZ';
    refs.rocketRig.rotation.set(flight.pitchAngle, flight.yaw, flight.bankAngle);

    // Engine flame completely off when not actively thrusting
    targetThrust =
      fwdInput !== 0 || climbInput !== 0
        ? boosting
          ? 1.55
          : fwdInput < 0
            ? 0.45
            : 1.0
        : 0;

    for (const [key, cfg] of Object.entries(PLANETS)) {
      const pPos = planetRigs[key].group.position;
      const minDist = cfg.coreR + 10;
      const dist = refs.rocketRig.position.distanceTo(pPos);
      if (dist < minDist && dist > 0.001) {
        tempVec.copy(refs.rocketRig.position).sub(pPos).normalize();
        refs.rocketRig.position.copy(pPos).addScaledVector(tempVec, minDist);
      }
    }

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

  refs.rocketTilt.rotation.x = -Math.PI * 0.5 * flightBlend;
  refs.rocketTilt.position.set(0, 0, refs.rocketHalfLen * flightBlend);

  thrustLevel = THREE.MathUtils.lerp(thrustLevel, targetThrust, 1 - Math.exp(-10 * dt));
  spaceAudio.updateEngine(thrustLevel);

  if (refs.engineFlame) {
    if (thrustLevel < 0.03) {
      refs.engineFlame.visible = false;
      refs.engineFlame.scale.set(0, 0, 0);
      if (refs.flameLight) refs.flameLight.intensity = 0;
    } else {
      refs.engineFlame.visible = true;
      const flicker = 0.9 + Math.sin(elapsed * 28) * 0.1;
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

  // Get rocket world position once for proximity + live radar
  refs.rocketRig.getWorldPosition(tempRocketWP);
  updateProximity(tempRocketWP);
  drawRadar(tempRocketWP);

  // 4. Orbit View Camera Tracking
  if (appMode === 'orbit') {
    if (Math.abs(camera.fov - 45) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, 45, 1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }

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

  // Keep Gargantua's lensed halo facing camera in local space
  if (refs.haloBillboard && refs.gargantua) {
    const localCam = refs.gargantua.worldToLocal(tempVec.copy(camera.position));
    refs.haloBillboard.rotation.y = Math.atan2(localCam.x, localCam.z);
  }

  composer.render();
}

applyLanguage(currentLang);
requestAnimationFrame(animate);
initScene();
