import './classic.css';
import './ppp.css';
import { detectInitialLang, LANG_STORAGE_KEY } from '../i18n.js';
import { loadSectionMarkdown } from '../content/loader.js';

const BASE_URL = import.meta.env.BASE_URL || '/';

const UI = {
  en: {
    pageTitle: 'Jeremy Venencie — PPP Career Project',
    kicker: 'PERSONAL & PROFESSIONAL PROJECT · S7',
    title: 'PPP — Career Project',
    backClassic: 'Classic',
    back3d: '3D View',
    footerCopy: '© 2026 Jeremy Venencie — Built with Vite',
    footerClassic: 'Classic View',
    footer3d: '3D Space Portfolio',
    printBtn: 'Print / Save PDF',
    openExternal: 'Open',
    openPdf: 'Open PDF',
    download: 'Download',
    comingSoon: 'Coming soon',
    previewLabel: 'Inline preview',
    togglePreviewShow: 'Show preview',
    togglePreviewHide: 'Hide preview',
    readInterview: 'Read interview',
    hideInterview: 'Hide interview',
    closeInterview: 'Close',
    interviewLoading: 'Loading interview…',
    interviewMissing: (path) => `Interview file not found: public/${path}`,
    loadError: 'Could not load public/content/ppp.json. Check file path and JSON syntax.',
    nav: {
      education: 'Education',
      projects: 'Projects',
      experiences: 'Experiences',
      mobility: 'Mobility',
      contact: 'Contact',
    },
  },
  fr: {
    pageTitle: 'Jeremy Venencie — Projet PPP',
    kicker: 'PROJET PERSONNEL ET PROFESSIONNEL · S7',
    title: 'PPP — Projet Professionnel',
    backClassic: 'Classique',
    back3d: 'Vue 3D',
    footerCopy: '© 2026 Jeremy Venencie — Propulsé par Vite',
    footerClassic: 'Vue Classique',
    footer3d: 'Portfolio 3D',
    printBtn: 'Imprimer / Enregistrer PDF',
    openExternal: 'Ouvrir',
    openPdf: 'Ouvrir le PDF',
    download: 'Télécharger',
    comingSoon: 'Bientôt disponible',
    previewLabel: 'Aperçu intégré',
    togglePreviewShow: 'Afficher l’aperçu',
    togglePreviewHide: 'Masquer l’aperçu',
    readInterview: 'Lire l’entretien',
    hideInterview: 'Masquer l’entretien',
    closeInterview: 'Fermer',
    interviewLoading: 'Chargement de l’entretien…',
    interviewMissing: (path) => `Fichier d’entretien introuvable : public/${path}`,
    loadError: 'Impossible de charger public/content/ppp.json. Vérifiez le chemin et la syntaxe JSON.',
    nav: {
      education: 'Formation',
      projects: 'Projets',
      experiences: 'Expériences',
      mobility: 'Mobilité',
      contact: 'Contact',
    },
  },
};

const ICONS = {
  pdf: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>`,
  cv: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="10" cy="13" r="1.5"/><path d="M7.5 18c.5-1.5 1.5-2 2.5-2s2 .5 2.5 2"/></svg>`,
  doc: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8"/></svg>`,
  interview: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  badge: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="5"/><path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5"/></svg>`,
  video: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
  globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  linkedin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5A2.48 2.48 0 1 1 5 8.46a2.48 2.48 0 0 1-.02-4.96zM3 9.75h4v11.5H3V9.75zm6.5 0h3.83v1.57h.05c.53-1.01 1.84-2.07 3.79-2.07 4.05 0 4.8 2.67 4.8 6.13v5.87h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4V9.75z"/></svg>`,
  link: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>`,
};

let currentLang = detectInitialLang();
let cachedPppData = null;
let renderToken = 0;
const openInterviewBySection = {};

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function pickText(val, lang) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return val[lang] || val.en || val.fr || '';
}

function resolveAsset(rawPath) {
  const raw = String(rawPath || '').trim();
  if (!raw || /^javascript:/i.test(raw)) return '';
  if (/^(https?:|mailto:|#)/i.test(raw)) return raw;
  if (raw.startsWith('./classic.html')) return raw;
  if (raw.startsWith(BASE_URL) || raw.startsWith('/')) return raw;
  return `${BASE_URL}${raw.replace(/^\.?\//, '')}`;
}

function resolveLocalizedUrl(urlField, lang) {
  if (!urlField) return '';
  if (typeof urlField === 'string') return resolveAsset(urlField);
  return resolveAsset(urlField[lang] || '');
}

function extractYouTubeId(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  let candidate = '';
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.includes('youtu.be')) {
      candidate = parsed.pathname.slice(1);
    } else if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        candidate = parsed.pathname.replace('/embed/', '');
      } else {
        candidate = parsed.searchParams.get('v') || '';
      }
    }
  } catch {
    return '';
  }
  return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : '';
}

function saveLanguage(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore private browsing storage errors
  }
}

function renderItemCard(item, lang, t, sectionId, idx) {
  const icon = ICONS[item.type] || ICONS.link;
  const title = pickText(item.title, lang);
  const desc = pickText(item.description, lang);
  const meta = pickText(item.meta, lang);

  // Inline dropdown interview selector card
  if (item.markdown) {
    const isActive = openInterviewBySection[sectionId] === idx;
    const panelId = `ppp-interview-panel-${sectionId}`;
    return `
      <button
        type="button"
        class="card ppp-item ppp-interview-trigger ${isActive ? 'is-active' : ''}"
        data-section="${escapeHtml(sectionId)}"
        data-index="${idx}"
        aria-expanded="${String(isActive)}"
        aria-controls="${escapeHtml(panelId)}"
      >
        <div class="ppp-item-top">
          <span class="ppp-item-icon">${icon}</span>
          ${meta ? `<span class="ppp-meta-pill">${escapeHtml(meta)}</span>` : ''}
        </div>
        <h3>${escapeHtml(title)}</h3>
        ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}
        <span class="ppp-actions">
          <span class="link-chip ${isActive ? 'is-primary' : ''} ppp-interview-cta">
            <span class="ppp-interview-cta-label">${escapeHtml(isActive ? t.hideInterview : t.readInterview)}</span>
            <span class="ppp-interview-caret" aria-hidden="true">▾</span>
          </span>
        </span>
      </button>
    `;
  }

  const href = resolveAsset(pickText(item.url, lang));
  const isAvailable = Boolean(href);
  const isInternal = href.startsWith('./classic.html') || href.startsWith('#');
  const isPdf = /\.pdf($|\?)/i.test(href);
  const ytId = item.embed ? extractYouTubeId(href) : '';

  if (!isAvailable) {
    return `
      <div class="card ppp-item is-pending" aria-disabled="true">
        <div class="ppp-item-top">
          <span class="ppp-item-icon">${icon}</span>
          ${meta ? `<span class="ppp-meta-pill">${escapeHtml(meta)}</span>` : ''}
          <span class="ppp-status-pending">${escapeHtml(t.comingSoon)}</span>
        </div>
        <h3>${escapeHtml(title)}</h3>
        ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}
      </div>
    `;
  }

  const dlName = isPdf && !/^https?:/i.test(href) ? href.split('/').pop().split('?')[0] : '';
  const openAttrs = isInternal ? '' : 'target="_blank" rel="noopener noreferrer"';
  const showPdfPreview = Boolean(item.preview && isPdf);
  const previewId = `preview-${sectionId}-${idx}`;

  return `
    <div class="card ppp-item">
      <div class="ppp-item-top">
        <span class="ppp-item-icon">${icon}</span>
        ${meta ? `<span class="ppp-meta-pill">${escapeHtml(meta)}</span>` : ''}
      </div>
      <h3>${escapeHtml(title)}</h3>
      ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}

      <div class="ppp-actions">
        <a href="${escapeHtml(href)}" ${openAttrs} class="link-chip is-primary">
          <span>${escapeHtml(isPdf ? t.openPdf : t.openExternal)} ${isInternal ? '→' : '↗'}</span>
        </a>
        ${
          item.download && isPdf
            ? `<a href="${escapeHtml(href)}" download="${escapeHtml(dlName)}" class="link-chip">
                 <span>${escapeHtml(t.download)} ↓</span>
               </a>`
            : ''
        }
        ${
          showPdfPreview
            ? `<button type="button" class="link-chip ppp-preview-toggle" data-target="${escapeHtml(previewId)}" aria-expanded="false">
                 <span>${escapeHtml(t.togglePreviewShow)}</span>
               </button>`
            : ''
        }
      </div>

      ${
        showPdfPreview
          ? `<div class="ppp-embed-wrap" id="${escapeHtml(previewId)}" hidden>
               <iframe
                 src="${escapeHtml(href)}#view=FitH"
                 title="${escapeHtml(title)} — ${escapeHtml(t.previewLabel)}"
                 loading="lazy"
               ></iframe>
             </div>`
          : ''
      }

      ${
        ytId
          ? `<div class="ppp-embed-wrap ppp-video-wrap">
               <iframe
                 src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}"
                 title="${escapeHtml(title)}"
                 loading="lazy"
                 allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                 allowfullscreen
               ></iframe>
             </div>`
          : ''
      }
    </div>
  `;
}

function syncInterviewTriggers(sectionsRoot, sectionId, activeIdx, t) {
  sectionsRoot
    .querySelectorAll(`.ppp-interview-trigger[data-section="${CSS.escape(sectionId)}"]`)
    .forEach((btn) => {
      const idx = Number(btn.dataset.index);
      const isActive = activeIdx === idx;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-expanded', String(isActive));

      const cta = btn.querySelector('.ppp-interview-cta');
      if (cta) cta.classList.toggle('is-primary', isActive);

      const labelEl = btn.querySelector('.ppp-interview-cta-label');
      if (labelEl) labelEl.textContent = isActive ? t.hideInterview : t.readInterview;
    });
}

function closeInterviewPanel(sectionsRoot, sectionId, t) {
  openInterviewBySection[sectionId] = null;
  syncInterviewTriggers(sectionsRoot, sectionId, null, t);
  const panelEl = document.getElementById(`ppp-interview-panel-${sectionId}`);
  if (panelEl) {
    panelEl.hidden = true;
    panelEl.innerHTML = '';
  }
}

async function openInterviewPanel(sectionsRoot, sectionId, item, idx, lang, t, token, shouldScroll) {
  const panelEl = document.getElementById(`ppp-interview-panel-${sectionId}`);
  if (!panelEl || !item?.markdown) return;

  openInterviewBySection[sectionId] = idx;
  syncInterviewTriggers(sectionsRoot, sectionId, idx, t);

  const title = pickText(item.title, lang);
  const meta = pickText(item.meta, lang);

  panelEl.hidden = false;
  panelEl.innerHTML = `
    <div class="ppp-interview-panel-head">
      <div>
        <h3>${escapeHtml(title)}</h3>
        ${meta ? `<p class="ppp-interview-panel-meta">${escapeHtml(meta)}</p>` : ''}
      </div>
      <button type="button" class="link-chip ppp-interview-close" aria-label="${escapeHtml(t.closeInterview)}">
        <span>${escapeHtml(t.closeInterview)} ×</span>
      </button>
    </div>
    <div class="md-body ppp-interview-body">
      <p class="ppp-interview-loading">${escapeHtml(t.interviewLoading)}</p>
    </div>
  `;

  panelEl.querySelector('.ppp-interview-close')?.addEventListener('click', () => {
    closeInterviewPanel(sectionsRoot, sectionId, t);
  });

  if (shouldScroll) {
    panelEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const res = await loadSectionMarkdown(lang, item.markdown);

  // Guard against stale responses after rapid card clicks or EN/FR switches
  if (token !== renderToken || openInterviewBySection[sectionId] !== idx) return;

  const bodyEl = panelEl.querySelector('.ppp-interview-body');
  if (!bodyEl) return;

  if (res.ok && res.html.trim()) {
    bodyEl.innerHTML = res.html;
  } else {
    bodyEl.innerHTML = `<p class="muted-note">${escapeHtml(t.interviewMissing(res.relPath))}</p>`;
  }
}

async function loadAndInjectMarkdown(lang, sections, subtitleEl, token) {
  const introPromise = loadSectionMarkdown(lang, 'ppp/intro');
  const sectionPromises = sections.map((sec) => {
    const mdId = sec.markdown || `ppp/${sec.id}`;
    return loadSectionMarkdown(lang, mdId).then((res) => ({ id: sec.id, res }));
  });

  const [introRes, sectionResults] = await Promise.all([
    introPromise,
    Promise.all(sectionPromises),
  ]);

  if (token !== renderToken) return;

  let introEl = document.getElementById('ppp-intro-md');
  if (introRes.ok && introRes.html.trim()) {
    if (!introEl) {
      introEl = document.createElement('div');
      introEl.id = 'ppp-intro-md';
      introEl.className = 'md-body ppp-md-intro';
      subtitleEl.after(introEl);
    }
    introEl.innerHTML = introRes.html;
    introEl.hidden = false;
    subtitleEl.hidden = true;
  } else {
    if (introEl) {
      introEl.innerHTML = '';
      introEl.hidden = true;
    }
    subtitleEl.hidden = false;
  }

  sectionResults.forEach(({ id, res }) => {
    const mdEl = document.getElementById(`ppp-md-${id}`);
    if (!mdEl) return;
    if (res.ok && res.html.trim()) {
      mdEl.innerHTML = res.html;
      mdEl.hidden = false;
    } else {
      mdEl.innerHTML = '';
      mdEl.hidden = true;
    }
  });
}

function render(lang) {
  const token = ++renderToken;
  const t = UI[lang];
  document.documentElement.lang = lang;
  document.title = t.pageTitle;

  document.getElementById('ppp-kicker').textContent = t.kicker;
  document.getElementById('ppp-title').textContent = t.title;
  document.getElementById('label-back-classic').textContent = t.backClassic;
  document.getElementById('label-back-3d').textContent = t.back3d;
  document.getElementById('ppp-footer-copy').textContent = t.footerCopy;
  document.getElementById('ppp-footer-classic').textContent = t.footerClassic;
  document.getElementById('ppp-footer-3d').textContent = t.footer3d;
  document.getElementById('print-btn').textContent = t.printBtn;

  document.querySelectorAll('[data-nav]').forEach((a) => {
    const key = a.getAttribute('data-nav');
    if (t.nav[key]) a.textContent = t.nav[key];
  });

  const btnEn = document.getElementById('ppp-lang-en');
  const btnFr = document.getElementById('ppp-lang-fr');
  if (btnEn && btnFr) {
    btnEn.classList.toggle('active', lang === 'en');
    btnFr.classList.toggle('active', lang === 'fr');
    btnEn.setAttribute('aria-pressed', String(lang === 'en'));
    btnFr.setAttribute('aria-pressed', String(lang === 'fr'));
  }

  const sectionsRoot = document.getElementById('ppp-sections');
  const jumpEl = document.getElementById('ppp-jump-links');
  const subtitleEl = document.getElementById('ppp-subtitle');

  if (!cachedPppData) {
    sectionsRoot.innerHTML = `<p class="muted-note">${escapeHtml(t.loadError)}</p>`;
    return;
  }

  subtitleEl.textContent = pickText(cachedPppData.subtitle, lang);
  const existingIntro = document.getElementById('ppp-intro-md');
  if (!existingIntro || existingIntro.hidden) {
    subtitleEl.hidden = false;
  }

  const highlights = Array.isArray(cachedPppData.highlights) ? cachedPppData.highlights : [];
  const existingHighlights = document.getElementById('ppp-highlights');
  if (existingHighlights) existingHighlights.remove();

  if (highlights.length) {
    const dl = document.createElement('dl');
    dl.id = 'ppp-highlights';
    dl.className = 'ppp-highlights';
    dl.innerHTML = highlights
      .map(
        (h) => `
          <div class="ppp-highlight-card">
            <dt>${escapeHtml(pickText(h.label, lang))}</dt>
            <dd>${escapeHtml(pickText(h.value, lang))}</dd>
          </div>
        `
      )
      .join('');
    jumpEl.before(dl);
  }

  const sections = Array.isArray(cachedPppData.sections) ? cachedPppData.sections : [];
  jumpEl.innerHTML = sections
    .map(
      (sec) => `<a href="#${escapeHtml(sec.id)}" class="link-chip">${escapeHtml(pickText(sec.title, lang))}</a>`
    )
    .join('');

  sectionsRoot.innerHTML = sections
    .map((sec) => {
      const items = Array.isArray(sec.items) ? sec.items : [];
      const singleWide = items.length === 1;
      const hasInlineInterviews = items.some((it) => Boolean(it.markdown));
      return `
        <section id="${escapeHtml(sec.id)}" class="section-block ppp-section">
          <div class="section-head">
            <p class="section-kicker">${escapeHtml(pickText(sec.kicker, lang))}</p>
            <h2>${escapeHtml(pickText(sec.title, lang))}</h2>
            ${sec.description ? `<p class="ppp-section-desc">${escapeHtml(pickText(sec.description, lang))}</p>` : ''}
          </div>
          <div class="md-body ppp-md" id="ppp-md-${escapeHtml(sec.id)}" hidden></div>
          <div class="ppp-grid ${singleWide ? 'is-single' : ''}">
            ${items.map((item, idx) => renderItemCard(item, lang, t, sec.id, idx)).join('')}
          </div>
          ${
            hasInlineInterviews
              ? `<div class="ppp-interview-panel" id="ppp-interview-panel-${escapeHtml(sec.id)}" hidden></div>`
              : ''
          }
        </section>
      `;
    })
    .join('');

  // Wire PDF inline preview toggles
  sectionsRoot.querySelectorAll('.ppp-preview-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = document.getElementById(btn.dataset.target);
      if (!wrap) return;
      const willOpen = wrap.hidden;
      wrap.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      btn.querySelector('span').textContent = willOpen ? t.togglePreviewHide : t.togglePreviewShow;
    });
  });

  // Wire dropdown interview switcher cards
  sectionsRoot.querySelectorAll('.ppp-interview-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const secId = btn.dataset.section;
      const idx = Number(btn.dataset.index);
      const sec = sections.find((s) => s.id === secId);
      const item = sec?.items?.[idx];
      if (!item?.markdown) return;

      if (openInterviewBySection[secId] === idx) {
        closeInterviewPanel(sectionsRoot, secId, t);
      } else {
        openInterviewPanel(sectionsRoot, secId, item, idx, lang, t, token, true);
      }
    });
  });

  // Restore any open interview after an EN/FR language toggle
  sections.forEach((sec) => {
    const activeIdx = openInterviewBySection[sec.id];
    const items = Array.isArray(sec.items) ? sec.items : [];
    if (Number.isInteger(activeIdx) && items[activeIdx]?.markdown) {
      openInterviewPanel(sectionsRoot, sec.id, items[activeIdx], activeIdx, lang, t, token, false);
    }
  });

  loadAndInjectMarkdown(lang, sections, subtitleEl, token);
}

function applyLanguage(lang) {
  currentLang = lang === 'fr' ? 'fr' : 'en';
  saveLanguage(currentLang);
  render(currentLang);
}

document.getElementById('ppp-lang-en')?.addEventListener('click', () => applyLanguage('en'));
document.getElementById('ppp-lang-fr')?.addEventListener('click', () => applyLanguage('fr'));
document.getElementById('print-btn')?.addEventListener('click', () => window.print());

const navToggle = document.getElementById('nav-toggle');
const siteNav = document.getElementById('site-nav');
if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const open = siteNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

async function boot() {
  try {
    const res = await fetch(resolveAsset('content/ppp.json'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedPppData = await res.json();
  } catch {
    cachedPppData = null;
  }
  render(currentLang);
}

boot();
