import { safeExternalUrl } from '../config.js';
import { TRANSLATIONS } from '../i18n.js';
import { UNITS_CONFIG } from '../config.js';

function miniIcon(icon) {
  switch (icon) {
    case 'github':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.05c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.82.58A12 12 0 0 0 12 .5z"/></svg>`;
    case 'linkedin':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm7 0h3.8v1.64h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.6c0-1.34-.02-3.06-1.87-3.06-1.87 0-2.15 1.46-2.15 2.96V21h-4V9z"/></svg>`;
    case 'email':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`;
    case 'cv':
    default:
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  }
}

export function createHud({
  onFocus,
  onQuickLink = null,
  onToggleMode,
  onLand,
  onToggleVertical,
  onToggleOrbit,
  onLangChange,
  onToggleDrawer,
  onTouchKey,
}) {
  const loader = document.getElementById('loader');
  const loaderKicker = document.getElementById('loader-kicker');
  const loaderHeading = document.getElementById('loader-heading');
  const loaderStatus = document.getElementById('loader-status');
  const loaderPct = document.getElementById('loader-pct');
  const progressBar = document.getElementById('progress-bar');
  const loaderError = document.getElementById('loader-error');

  const modeDot = document.getElementById('mode-dot');
  const modeLabel = document.getElementById('hud-mode-label');
  const proximityPill = document.getElementById('proximity-pill');
  const globalLinksEl = document.getElementById('global-links');
  const infoBtn = document.getElementById('hud-info-btn');
  const modeBtn = document.getElementById('hud-mode-btn');
  const modeBtnText = document.getElementById('hud-mode-btn-text');
  const verticalBtn = document.getElementById('hud-vertical-btn');
  const verticalBtnText = document.getElementById('hud-vertical-btn-text');
  const landBtn = document.getElementById('hud-land-btn');
  const landBtnText = document.getElementById('hud-land-btn-text');
  const langEnBtn = document.getElementById('lang-en');
  const langFrBtn = document.getElementById('lang-fr');
  const hintEl = document.getElementById('hud-hint');

  const flightHud = document.getElementById('flight-hud');
  const lblSpeed = document.getElementById('lbl-speed');
  const lblAlt = document.getElementById('lbl-alt');
  const lblY = document.getElementById('lbl-y');
  const valSpeed = document.getElementById('val-speed');
  const valAlt = document.getElementById('val-alt');
  const valY = document.getElementById('val-y');
  const boostChip = document.getElementById('boost-chip');
  const warningEl = document.getElementById('hud-warning');
  const orbitPrompt = document.getElementById('orbit-prompt');
  const orbitPromptText = document.getElementById('orbit-prompt-text');
  const touchPad = document.getElementById('touch-pad');

  const focusButtons = Array.from(document.querySelectorAll('#focus-bar [data-focus]'));
  const minimapCanvas = document.getElementById('minimap-canvas');
  const mapCtx = minimapCanvas.getContext('2d');

  const classicBtn = document.getElementById('hud-classic-btn');

  // Wire events
  focusButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onFocus(btn.dataset.focus);
    });
  });

  modeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleMode();
  });
  verticalBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleVertical();
  });
  landBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onLand();
  });
  orbitPrompt.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleOrbit();
  });
  infoBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleDrawer();
  });
  langEnBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onLangChange('en');
  });
  langFrBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onLangChange('fr');
  });

  const touchButtons = touchPad
    ? Array.from(touchPad.querySelectorAll('[data-touch]'))
    : [];
  const touchResetters = [];

  function releaseAllTouch() {
    touchResetters.forEach((reset) => reset());
  }

  touchButtons.forEach((btn) => {
    const dir = btn.dataset.touch;
    const activePointers = new Set();

    const sync = () => {
      const pressed = activePointers.size > 0;
      btn.classList.toggle('is-pressed', pressed);
      onTouchKey?.(dir, pressed);
    };

    const reset = () => {
      activePointers.clear();
      btn.classList.remove('is-pressed');
      onTouchKey?.(dir, false);
    };
    touchResetters.push(reset);

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        btn.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't available
      }
      activePointers.add(e.pointerId);
      sync();
    });

    const release = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      e.preventDefault();
      e.stopPropagation();
      activePointers.delete(e.pointerId);
      sync();
    };

    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  window.addEventListener('blur', releaseAllTouch);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllTouch();
  });

  function syncDeviceClasses() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ua = navigator.userAgent || '';
    const isIpadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isMobileUA = /iPad|iPhone|iPod|Android|Mobile|Tablet/i.test(ua);
    const isPrimaryTouch = window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;

    const isTouch = Boolean(isMobileUA || isIpadOS || isPrimaryTouch);
    const isPhone = isTouch && Math.min(w, h) <= 500;
    const isTablet = isTouch && !isPhone;

    document.body.classList.toggle('is-touch', isTouch);
    document.body.classList.toggle('is-phone', isPhone);
    document.body.classList.toggle('is-tablet', isTablet);
  }

  syncDeviceClasses();
  window.addEventListener('resize', syncDeviceClasses);
  window.addEventListener('orientationchange', syncDeviceClasses);


  function applyLanguage(lang) {
    const t = TRANSLATIONS[lang];
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
    loaderKicker.textContent = t.loaderKicker;
    loaderHeading.textContent = t.loaderHeading;
    infoBtn.title = t.btnInfoTitle;
    lblSpeed.textContent = t.speedLabel;
    lblAlt.textContent = t.altLabel;
    lblY.textContent = t.yLabel;
    boostChip.textContent = t.boostLabel;
    landBtnText.textContent = t.btnLand;

    langEnBtn.classList.toggle('active', lang === 'en');
    langEnBtn.setAttribute('aria-pressed', String(lang === 'en'));
    langFrBtn.classList.toggle('active', lang === 'fr');
    langFrBtn.setAttribute('aria-pressed', String(lang === 'fr'));

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      if (t.nav[key]) node.textContent = t.nav[key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach((node) => {
      const key = node.dataset.i18nTitle;
      if (t.navTitles[key]) node.title = t.navTitles[key];
    });

    if (classicBtn) {
        classicBtn.textContent = t.classicView;
        classicBtn.title = t.classicViewTitle;
    }
  }

  function renderGlobalLinks(linksData, lang) {
    globalLinksEl.innerHTML = '';
    const items = linksData?.global || [];
    items.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'hud-pill-link';
      a.dataset.linkId = item.id || '';

      const rawUrl = item.url || '#';
      const isMail = /^mailto:/i.test(rawUrl);
      a.href = safeExternalUrl(rawUrl);

      if (item.download) {
        const filename = item.downloadName || rawUrl.split('/').pop() || '';
        a.setAttribute('download', filename);
      }
      if (!isMail && !item.download) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }

      const label =
        typeof item.label === 'string'
          ? item.label
          : item.label?.[lang] || item.label?.en || item.id;
      const tooltip =
        typeof item.tooltip === 'string'
          ? item.tooltip
          : item.tooltip?.[lang] || item.tooltip?.en || label;

      a.title = tooltip;
      a.setAttribute('aria-label', tooltip);
      a.innerHTML = miniIcon(item.icon);
      const span = document.createElement('span');
      span.textContent = label;
      a.appendChild(span);

      a.addEventListener('click', (e) => {
        e.stopPropagation();
        // 1. Open Moon Info / Links first (synchronously)
        if (typeof onQuickLink === 'function') {
          onQuickLink(item);
        } else if (typeof onFocus === 'function') {
          onFocus(item.openSection || 'moonLinks');
        }
        // 2. Do NOT call e.preventDefault() — the browser immediately executes
        //    the action (download CV PDF, open GitHub/LinkedIn, or mailto:)
        //    within the same user gesture so popup blockers won't block it.
      });

      globalLinksEl.appendChild(a);
    });
  }

  function updateModeUI(lang, isPilot, rocketState) {
    const t = TRANSLATIONS[lang];
    modeDot.classList.toggle('pilot', isPilot);

    if (isPilot && rocketState.mode === 'orbiting' && rocketState.orbitPlanet) {
      const pName = t.nav[rocketState.orbitPlanet.id] || rocketState.orbitPlanet.id;
      modeLabel.textContent = t.badgeRocketOrbit(pName);
      hintEl.textContent = t.hintRocketOrbit;
    } else if (isPilot) {
      modeLabel.textContent = t.badgePilot;
      hintEl.textContent = rocketState.verticalMode ? t.hintPilotVertical : t.hintPilot;
    } else {
      modeLabel.textContent = t.badgeOrbit;
      hintEl.textContent = t.hintOrbit;
    }

    modeBtnText.textContent = isPilot ? t.btnOrbit : t.btnPilot;
    verticalBtn.hidden = !isPilot;
    verticalBtn.classList.toggle('active', rocketState.verticalMode);
    verticalBtnText.textContent = rocketState.verticalMode ? t.btnUpDown : t.btnCruise;
    landBtn.hidden = !isPilot || rocketState.mode === 'landed';
    flightHud.hidden = !isPilot;
    if (touchPad) touchPad.hidden = !isPilot;
        document.body.classList.toggle('is-pilot', Boolean(isPilot));
        if (!isPilot) releaseAllTouch();

  }

  function updateTelemetry(lang, rocketState, isBoosting, nearestPlanet) {
    const t = TRANSLATIONS[lang];
    valSpeed.textContent = `${rocketState.speedDisplay} ${UNITS_CONFIG.speedUnit}`;
    const distValue = rocketState.verticalMode ? rocketState.altitudeY : rocketState.distFromCenter;
    valAlt.textContent = `${distValue} ${UNITS_CONFIG.distanceUnit}`;
    valY.textContent = `${rocketState.altitudeY} ${UNITS_CONFIG.distanceUnit}`;
    boostChip.hidden = !isBoosting;

    if (rocketState.warningKey) {
      warningEl.hidden = false;
      warningEl.textContent = t[rocketState.warningKey];
    } else {
      warningEl.hidden = true;
    }

    if (nearestPlanet && rocketState.mode !== 'landed') {
      const name = t.nav[nearestPlanet.id] || nearestPlanet.id;
      proximityPill.hidden = false;
      proximityPill.textContent = `${t.approachPrefix} ${name}`;
    } else {
      proximityPill.hidden = true;
    }
  }

  function updateOrbitPrompt(lang, isPilot, rocketState, nearestPlanet) {
    const t = TRANSLATIONS[lang];
    if (!isPilot) {
      orbitPrompt.hidden = true;
      return;
    }
    if (rocketState.mode === 'orbiting' && rocketState.orbitPlanet) {
      const name = t.nav[rocketState.orbitPlanet.id] || rocketState.orbitPlanet.id;
      orbitPrompt.hidden = false;
      orbitPrompt.classList.add('active');
      orbitPromptText.textContent = t.leaveOrbitPrompt(name);
      return;
    }
    if (rocketState.mode === 'flying' && nearestPlanet) {
      const name = t.nav[nearestPlanet.id] || nearestPlanet.id;
      orbitPrompt.hidden = false;
      orbitPrompt.classList.remove('active');
      orbitPromptText.textContent = t.orbitPrompt(name);
      return;
    }
    orbitPrompt.hidden = true;
  }

  function updateFocusActive(id) {
    focusButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.focus === id);
    });
  }

  function setDrawerExpanded(isOpen) {
    infoBtn.setAttribute('aria-expanded', String(isOpen));
    infoBtn.classList.toggle('active', isOpen);
  }

  function drawMinimap(planetList, satelliteList, rocketWorldPos, rocketYaw) {
    if (document.body.classList.contains('is-phone')) return;
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = (w * 0.44) / 600;

    mapCtx.clearRect(0, 0, w, h);

    // Subtle backdrop rings
    mapCtx.fillStyle = 'rgba(7, 11, 22, 0.55)';
    mapCtx.beginPath();
    mapCtx.arc(cx, cy, w * 0.47, 0, Math.PI * 2);
    mapCtx.fill();

    for (const p of planetList) {
      mapCtx.strokeStyle = 'rgba(148, 179, 255, 0.2)';
      mapCtx.lineWidth = 1;
      mapCtx.beginPath();
      mapCtx.arc(cx, cy, p.orbitRadius * scale, 0, Math.PI * 2);
      mapCtx.stroke();
    }

    // Gargantua center glow
    mapCtx.fillStyle = '#f5b951';
    mapCtx.beginPath();
    mapCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.fillStyle = '#05070e';
    mapCtx.beginPath();
    mapCtx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    mapCtx.fill();

    // Planets
    const pColors = {
      moon: '#cfd8f0',
      projects: '#28e8ff',
      experiences: '#ffcb80',
      interests: '#6ef7b2',
    };
    for (const p of planetList) {
      const px = cx + p.rig.position.x * scale;
      const py = cy + p.rig.position.z * scale;
      mapCtx.fillStyle = pColors[p.id] || '#fff';
      mapCtx.beginPath();
      mapCtx.arc(px, py, 3.2, 0, Math.PI * 2);
      mapCtx.fill();
    }

    // Satellites
    for (const s of satelliteList) {
      const pos = s.pivot.getWorldPosition(rocketWorldPos.clone().set(0, 0, 0));
      const sx = cx + pos.x * scale;
      const sy = cy + pos.z * scale;
      mapCtx.fillStyle = '#ffffff';
      mapCtx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
    }

    // Rocket triangle
    const rx = cx + rocketWorldPos.x * scale;
    const ry = cy + rocketWorldPos.z * scale;
    mapCtx.save();
    mapCtx.translate(rx, ry);
    mapCtx.rotate(-rocketYaw + Math.PI);
    mapCtx.fillStyle = '#ff4b4b';
    mapCtx.beginPath();
    mapCtx.moveTo(0, -4.5);
    mapCtx.lineTo(3.2, 3.8);
    mapCtx.lineTo(-3.2, 3.8);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.restore();
  }

  function setLoadingProgress(pct, statusText) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    progressBar.style.width = `${clamped}%`;
    loaderPct.textContent = `${clamped}%`;
    if (statusText) loaderStatus.textContent = statusText;
  }

  function showLoaderError(msg) {
    loaderError.hidden = false;
    loaderError.textContent = msg;
  }

  function hideLoader() {
    loader.classList.add('hidden');
  }

  return {
    applyLanguage,
    renderGlobalLinks,
    updateModeUI,
    updateTelemetry,
    updateOrbitPrompt,
    updateFocusActive,
    setDrawerExpanded,
    drawMinimap,
    setLoadingProgress,
    showLoaderError,
    hideLoader,
  };
}
