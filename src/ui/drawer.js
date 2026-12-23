import { safeExternalUrl } from '../config.js';
import { TRANSLATIONS } from '../i18n.js';
import { loadLinksData, loadSectionMarkdown, parseMarkdownToHtml } from '../content/loader.js';

function linkIconSvg(icon) {
  switch (icon) {
    case 'cv':
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`;
    case 'github':
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.05c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.82.58A12 12 0 0 0 12 .5z"/></svg>`;
    case 'linkedin':
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm7 0h3.8v1.64h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.6c0-1.34-.02-3.06-1.87-3.06-1.87 0-2.15 1.46-2.15 2.96V21h-4V9z"/></svg>`;
    case 'email':
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`;
    default:
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>`;
  }
}

export function createDrawer({ getLang, onToggleState }) {
  const el = document.getElementById('info-drawer');
  const kickerEl = document.getElementById('drawer-kicker');
  const titleEl = document.getElementById('drawer-title');
  const closeBtn = document.getElementById('drawer-close');
  const tabInfo = document.getElementById('tab-info');
  const tabLinks = document.getElementById('tab-links');
  const infoPane = document.getElementById('drawer-info-pane');
  const linksPane = document.getElementById('drawer-links-pane');
  const sourceHint = document.getElementById('drawer-source-hint');

  let isOpenState = false;
  let currentSection = 'moon';
  let currentLinksKey = 'moonLinks'; // 'moonLinks' | 'projectsLinks' | 'global'
  let currentTab = 'info';           // 'info' | 'links'

  const SECTION_FOR_SAT = {
    moonLinks: 'moon',
    projectsLinks: 'projects',
  };
  const SAT_FOR_SECTION = {
    moon: 'moonLinks',
    projects: 'projectsLinks',
  };

  function pickText(value, lang) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return value[lang] || value.en || value.fr || '';
  }

  function showOpen() {
    isOpenState = true;
    el.hidden = false;
    // Trigger CSS transition on next frame
    requestAnimationFrame(() => {
      if (isOpenState) el.classList.add('is-open');
    });
    onToggleState?.(true);
  }

  function close() {
    if (!isOpenState && el.hidden) return;
    isOpenState = false;
    el.classList.remove('is-open');
    el.hidden = true; // Instant + guaranteed closed (cannot steal clicks)
    onToggleState?.(false);
  }

  function updateTabUi() {
    const t = TRANSLATIONS[getLang()];
    tabInfo.textContent = t.drawerTabInfo;
    tabLinks.textContent = t.drawerTabLinks;
    closeBtn.setAttribute('aria-label', t.drawerCloseAria);

    const onInfo = currentTab === 'info';
    tabInfo.classList.toggle('active', onInfo);
    tabInfo.setAttribute('aria-selected', String(onInfo));
    tabLinks.classList.toggle('active', !onInfo);
    tabLinks.setAttribute('aria-selected', String(!onInfo));

    infoPane.hidden = !onInfo;
    linksPane.hidden = onInfo;
  }

  async function renderInfoPane() {
    const lang = getLang();
    const t = TRANSLATIONS[lang];
    kickerEl.textContent = t.drawerKickerSection;
    titleEl.textContent = t.nav[currentSection] || currentSection;

    const result = await loadSectionMarkdown(lang, currentSection);
    // Avoid overwriting if user switched rapidly
    if (currentTab !== 'info') return;

    if (result.ok) {
      infoPane.innerHTML = result.html;
    } else {
      infoPane.innerHTML = parseMarkdownToHtml(t.drawerMissingMd(result.relPath));
    }

    if (currentSection === 'moon') {
      const avatar = document.createElement('img');
      avatar.src = `${import.meta.env.BASE_URL}images/profile_picture.jpg`;
      avatar.alt = 'Profile';
      avatar.className = 'profile-avatar';
      infoPane.prepend(avatar);
  }

    sourceHint.textContent = t.drawerSourceFile(result.relPath);
  }

  async function renderLinksPane() {
    const lang = getLang();
    const t = TRANSLATIONS[lang];
    const data = await loadLinksData();
    if (currentTab !== 'links') return;

    if (!data) {
      kickerEl.textContent = t.drawerKickerLinks;
      titleEl.textContent = t.drawerTabLinks;
      linksPane.innerHTML = `<p class="drawer-empty">${t.drawerMissingLinks}</p>`;
      sourceHint.textContent = t.drawerSourceFile('content/links.json');
      return;
    }

    const satData = data.satellites?.[currentLinksKey];
    let items = [];
    let subtitle = '';

    if (satData) {
      kickerEl.textContent = t.drawerKickerLinks;
      titleEl.textContent = pickText(satData.title, lang);
      subtitle = pickText(satData.subtitle, lang);
      items = satData.items || [];
    } else {
      kickerEl.textContent = t.drawerKickerGlobalLinks;
      titleEl.textContent = t.drawerGlobalTitle;
      items = data.global || [];
    }

    linksPane.innerHTML = '';
    if (subtitle) {
      const p = document.createElement('p');
      p.className = 'links-intro';
      p.textContent = subtitle;
      linksPane.appendChild(p);
    }

    const list = document.createElement('div');
    list.className = 'links-list';

    items.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'link-card';
      const rawUrl = item.url || '#';
      a.href = safeExternalUrl(rawUrl);
      const isMail = /^mailto:/i.test(rawUrl);
      if (item.download) {
        a.setAttribute('download', '');
      }
      if (!isMail) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }

      const iconWrap = document.createElement('span');
      iconWrap.className = 'link-card-icon';
      iconWrap.innerHTML = linkIconSvg(item.icon);

      const textWrap = document.createElement('span');
      textWrap.className = 'link-card-text';

      const lbl = document.createElement('strong');
      lbl.textContent = pickText(item.label, lang);
      textWrap.appendChild(lbl);

      const desc = pickText(item.description, lang);
      if (desc) {
        const small = document.createElement('small');
        small.textContent = desc;
        textWrap.appendChild(small);
      }

      const badge = document.createElement('span');
      badge.className = 'link-card-action';
      badge.textContent = item.download ? t.drawerDownload : t.drawerOpenExternal;

      a.appendChild(iconWrap);
      a.appendChild(textWrap);
      a.appendChild(badge);

      // Optional QR code image (e.g. LinkedIn)
      if (item.qr) {
        const qrImg = document.createElement('img');
        qrImg.src = item.qr;
        qrImg.alt = `${pickText(item.label, lang)} QR code`;
        qrImg.className = 'link-qr';
        a.appendChild(qrImg);
      }
      
      list.appendChild(a);
    });

    linksPane.appendChild(list);
    sourceHint.textContent = t.drawerSourceFile('content/links.json');
  }

  async function renderActive() {
    updateTabUi();
    if (currentTab === 'info') {
      await renderInfoPane();
    } else {
      await renderLinksPane();
    }
  }

  function openSection(sectionId) {
    currentSection = sectionId;
    currentLinksKey = SAT_FOR_SECTION[sectionId] || 'global';
    currentTab = 'info';
    showOpen();
    renderActive();
  }

  function openLinks(linksKey) {
    currentLinksKey = linksKey;
    if (SECTION_FOR_SAT[linksKey]) {
      currentSection = SECTION_FOR_SAT[linksKey];
    }
    currentTab = 'links';
    showOpen();
    renderActive();
  }

  function toggle() {
    if (isOpenState) {
      close();
    } else {
      showOpen();
      renderActive();
    }
  }

  function refresh() {
    if (isOpenState) {
      renderActive();
    } else {
      updateTabUi();
    }
  }

  // Stop clicks/wheel inside drawer from ever reaching the Three.js canvas
  ['pointerdown', 'pointerup', 'click', 'wheel'].forEach((evt) => {
    el.addEventListener(evt, (e) => e.stopPropagation());
  });

  // Bulletproof close button listener
  closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    close();
  });

  tabInfo.addEventListener('click', (e) => {
    e.preventDefault();
    currentTab = 'info';
    renderActive();
  });

  tabLinks.addEventListener('click', (e) => {
    e.preventDefault();
    currentTab = 'links';
    renderActive();
  });

  updateTabUi();

  return {
    openSection,
    openLinks,
    toggle,
    close,
    refresh,
    isOpen: () => isOpenState,
    getCurrentTab: () => currentTab,
    getCurrentLinksKey: () => currentLinksKey,
    getCurrentSection: () => currentSection,
  };
}
