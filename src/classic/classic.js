import './classic.css';
import { detectInitialLang, LANG_STORAGE_KEY } from '../i18n.js';
import { loadLinksData, loadSectionMarkdown } from '../content/loader.js';
import { CLASSIC_STRINGS } from './strings.js';

const BASE_URL = import.meta.env.BASE_URL || '/';

const ICONS = {
  cv: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>`,
  github: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5z"/></svg>`,
  linkedin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5A2.48 2.48 0 1 1 5 8.46a2.48 2.48 0 0 1-.02-4.96zM3 9.75h4v11.5H3V9.75zm6.5 0h3.83v1.57h.05c.53-1.01 1.84-2.07 3.79-2.07 4.05 0 4.8 2.67 4.8 6.13v5.87h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4V9.75z"/></svg>`,
  email: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`,
  link: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>`,
  youtube: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
};

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveAsset(path) {
  const raw = String(path || '').trim();
  if (!raw) return '#';
  if (/^javascript:/i.test(raw)) return '#';
  if (/^(https?:|mailto:|data:)/i.test(raw)) return raw;
  if (raw.startsWith(BASE_URL) || raw.startsWith('/')) return raw;
  return `${BASE_URL}${raw.replace(/^\.?\//, '')}`;
}

function saveLanguage(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore private-browsing storage errors
  }
}

function pickLocalized(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || value.fr || '';
}

function linkAttrs(item) {
  const rawUrl = String(item?.url || '').trim();
  const href = resolveAsset(rawUrl);
  const isMail = /^mailto:/i.test(rawUrl);
  const isLocalPdf = !/^https?:/i.test(rawUrl) && /\.pdf($|\?)/i.test(rawUrl);
  const fallbackName = isLocalPdf ? rawUrl.split('/').pop().split('?')[0] : '';

  if (item?.download || isLocalPdf) {
    const dlName = item?.downloadName || fallbackName || '';
    return {
      href,
      extra: dlName ? `download="${escapeHtml(dlName)}"` : 'download',
      isDownload: true,
    };
  }
  if (isMail) {
    return { href, extra: '', isDownload: false };
  }
  return { href, extra: 'target="_blank" rel="noopener noreferrer"', isDownload: false };
}

let currentLang = detectInitialLang();
let cachedLinksData = null;

// Setup profile portrait with clean monogram fallback if image file is absent
const profileImg = document.getElementById('profile-img');
const avatarFallback = document.getElementById('avatar-fallback');
if (profileImg && avatarFallback) {
  profileImg.src = resolveAsset('images/profile_picture_hike.jpg');
  profileImg.addEventListener('error', () => {
    profileImg.hidden = true;
    avatarFallback.hidden = false;
  });
}

function renderStaticStrings(lang) {
  const t = CLASSIC_STRINGS[lang];
  document.documentElement.lang = lang;
  document.title = t.pageTitle;

  document.querySelectorAll('[data-str]').forEach((el) => {
    const key = el.getAttribute('data-str');
    if (typeof t[key] === 'string') {
      el.textContent = t[key];
    }
  });

  const btnEn = document.getElementById('classic-lang-en');
  const btnFr = document.getElementById('classic-lang-fr');
  if (btnEn && btnFr) {
    btnEn.classList.toggle('active', lang === 'en');
    btnFr.classList.toggle('active', lang === 'fr');
    btnEn.setAttribute('aria-pressed', String(lang === 'en'));
    btnFr.setAttribute('aria-pressed', String(lang === 'fr'));
  }

  const quickFactsEl = document.getElementById('quick-facts');
  if (quickFactsEl) {
    quickFactsEl.innerHTML = t.quickFacts
      .map(
        (fact) => `
          <div class="fact-row">
            <dt>${escapeHtml(fact.label)}</dt>
            <dd>${escapeHtml(fact.value)}</dd>
          </div>
        `
      )
      .join('');
  }

  const skillsEl = document.getElementById('skills-tags');
  if (skillsEl) {
    skillsEl.innerHTML = t.skills
      .map((skill) => `<span class="tag">${escapeHtml(skill)}</span>`)
      .join('');
  }

  const spokenEl = document.getElementById('spoken-languages');
  if (spokenEl) {
    spokenEl.innerHTML = t.spokenLanguages
      .map((entry) => `<li>${escapeHtml(entry)}</li>`)
      .join('');
  }

  const mobCardsEl = document.getElementById('mobility-cards');
  if (mobCardsEl) {
    mobCardsEl.innerHTML = t.mobilityTargets
      .map(
        (uni) => `
          <article class="card uni-card">
            <p class="uni-region">${escapeHtml(uni.region)}</p>
            <h3>${escapeHtml(uni.name)}</h3>
            <p class="uni-detail">${escapeHtml(uni.detail)}</p>
          </article>
        `
      )
      .join('');
  }
}

function renderLinksSections(linksData, lang) {
  const t = CLASSIC_STRINGS[lang];
  const heroLinksEl = document.getElementById('hero-links');
  const projectCardsEl = document.getElementById('project-cards');
  const contactCardsEl = document.getElementById('contact-cards');
  const qrWrapEl = document.getElementById('contact-qr-wrap');
  const contactLayoutEl = document.getElementById('contact-layout');
  const videosWrapEl = document.getElementById('contact-videos'); // <-- add this line

  if (!linksData) {
    if (contactCardsEl) {
      contactCardsEl.innerHTML = `<p class="muted-note">${escapeHtml(t.missingLinks)}</p>`;
    }
    return;
  }

  // Hero quick chips from linksData.global
  if (heroLinksEl) {
    const items = Array.isArray(linksData.global) ? linksData.global : [];
    heroLinksEl.innerHTML = items
      .map((item) => {
        const { href, extra } = linkAttrs(item);
        const icon = ICONS[item.icon] || ICONS.link;
        const label = pickLocalized(item.label, lang);
        const title = pickLocalized(item.tooltip, lang) || label;
        const isPrimary = item.id === 'cv-en' || item.id === 'cv-fr';
        return `
          <a
            href="${escapeHtml(href)}"
            ${extra}
            class="link-chip ${isPrimary ? 'is-primary' : ''}"
            title="${escapeHtml(title)}"
          >
            ${icon}
            <span>${escapeHtml(label)}</span>
          </a>
        `;
      })
      .join('');
  }

  // Project GitHub repo cards from linksData.satellites.projectsLinks
  if (projectCardsEl) {
    const repoItems = linksData.satellites?.projectsLinks?.items || [];
    projectCardsEl.innerHTML = repoItems
      .map((item) => {
        const { href, extra } = linkAttrs(item);
        const icon = ICONS[item.icon] || ICONS.github;
        const label = pickLocalized(item.label, lang);
        const desc = pickLocalized(item.description, lang);
        return `
          <a href="${escapeHtml(href)}" ${extra} class="card repo-card">
            <div class="repo-card-top">
              <span class="repo-icon">${icon}</span>
              <span class="repo-action">${escapeHtml(t.openExternal)} ↗</span>
            </div>
            <h3>${escapeHtml(label)}</h3>
            ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}
          </a>
        `;
      })
      .join('');
  }

  // Contact cards + LinkedIn QR from linksData.satellites.moonLinks
  if (contactCardsEl) {
    const contactItems = linksData.satellites?.moonLinks?.items || [];
    contactCardsEl.innerHTML = contactItems
      .map((item) => {
        const { href, extra, isDownload } = linkAttrs(item);
        const icon = ICONS[item.icon] || ICONS.link;
        const label = pickLocalized(item.label, lang);
        const desc = pickLocalized(item.description, lang);
        const actionText = isDownload ? t.downloadLabel : t.openExternal;
        return `
          <a href="${escapeHtml(href)}" ${extra} class="card contact-row">
            <span class="contact-icon">${icon}</span>
            <div class="contact-copy">
              <strong>${escapeHtml(label)}</strong>
              ${desc ? `<span>${escapeHtml(desc)}</span>` : ''}
            </div>
            <span class="contact-cta">${escapeHtml(actionText)} ${isDownload ? '↓' : '↗'}</span>
          </a>
        `;
      })
      .join('');

    const qrItem = contactItems.find((entry) => entry && entry.qr);
    if (qrWrapEl && contactLayoutEl) {
      if (qrItem) {
        const qrSrc = resolveAsset(qrItem.qr);
        qrWrapEl.innerHTML = `
          <h3>${escapeHtml(t.qrHeading)}</h3>
          <img src="${escapeHtml(qrSrc)}" alt="${escapeHtml(t.qrHeading)}" class="qr-img" />
          <p>${escapeHtml(t.qrCaption)}</p>
        `;
        qrWrapEl.hidden = false;
        contactLayoutEl.classList.add('has-qr');
      } else {
        qrWrapEl.hidden = true;
        contactLayoutEl.classList.remove('has-qr');
      }
    }
  }
  if (videosWrapEl) {
    const videoItems = Array.isArray(linksData.classicVideos) ? linksData.classicVideos : [];
    if (videoItems.length) {
      videosWrapEl.innerHTML = `
        <h3>${escapeHtml(t.videosHeading)}</h3>
        <div class="contact-videos-list">
          ${videoItems
            .map((item) => {
              const { href, extra } = linkAttrs(item);
              const icon = ICONS[item.icon] || ICONS.link;
              const label = pickLocalized(item.label, lang);
              const desc = pickLocalized(item.description, lang);
              return `
                <a href="${escapeHtml(href)}" ${extra} class="card contact-row">
                  <span class="contact-icon">${icon}</span>
                  <div class="contact-copy">
                    <strong>${escapeHtml(label)}</strong>
                    ${desc ? `<span>${escapeHtml(desc)}</span>` : ''}
                  </div>
                  <span class="contact-cta">${escapeHtml(t.openExternal)} ↗</span>
                </a>
              `;
            })
            .join('')}
        </div>
      `;
      videosWrapEl.hidden = false;
    } else {
      videosWrapEl.innerHTML = '';
      videosWrapEl.hidden = true;
    }
  }
}

async function renderMarkdownSections(lang) {
  const t = CLASSIC_STRINGS[lang];
  const sections = [
    { id: 'moon', elId: 'md-moon' },
    { id: 'projects', elId: 'md-projects' },
    { id: 'experiences', elId: 'md-experiences' },
    { id: 'mobility', elId: 'md-mobility' },
    { id: 'interests', elId: 'md-interests' },
  ];

  await Promise.all(
    sections.map(async ({ id, elId }) => {
      const container = document.getElementById(elId);
      if (!container) return;
      const result = await loadSectionMarkdown(lang, id);
      if (result.ok) {
        container.innerHTML = result.html;
      } else {
        container.innerHTML = `<p class="muted-note">${escapeHtml(t.missingMd(result.relPath))}</p>`;
      }
    })
  );
}

async function applyLanguage(lang) {
  currentLang = lang === 'fr' ? 'fr' : 'en';
  saveLanguage(currentLang);
  renderStaticStrings(currentLang);
  renderLinksSections(cachedLinksData, currentLang);
  await renderMarkdownSections(currentLang);
}

// Language buttons
document.getElementById('classic-lang-en')?.addEventListener('click', () => applyLanguage('en'));
document.getElementById('classic-lang-fr')?.addEventListener('click', () => applyLanguage('fr'));

// Print button
document.getElementById('print-btn')?.addEventListener('click', () => window.print());

// Mobile hamburger menu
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

// Highlight active section link on scroll
const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
const observedSections = navLinks
  .map((a) => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

if ('IntersectionObserver' in window && observedSections.length) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = `#${entry.target.id}`;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
      }
    },
    { rootMargin: '-32% 0px -58% 0px', threshold: 0 }
  );
  observedSections.forEach((sec) => io.observe(sec));
}

// Boot
async function boot() {
  cachedLinksData = await loadLinksData();
  await applyLanguage(currentLang);
}

boot();
