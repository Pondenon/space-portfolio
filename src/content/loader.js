import { assetUrl, safeExternalUrl } from '../config.js';

let cachedLinks = null;
const mdCache = new Map();

const DEV_NO_CACHE = import.meta.env.DEV ? { cache: 'no-store' } : undefined;

const DEFAULT_CV_FILES = {
  FR: 'CV_FR',
  EN: 'CV_EN',
};

function cleanCvBaseName(name, fallback) {
  const raw = String(name || fallback || '').trim();
  return raw.replace(/\.pdf$/i, '');
}

function getCvFilenames(linksData) {
  const cfg = linksData?.cvFiles || DEFAULT_CV_FILES;
  return {
    FR: `${cleanCvBaseName(cfg.FR, DEFAULT_CV_FILES.FR)}.pdf`,
    EN: `${cleanCvBaseName(cfg.EN, DEFAULT_CV_FILES.EN)}.pdf`,
  };
}

function resolveCvItem(item, cvFilenames) {
  if (!item || !item.cvKey) return item;
  const filename = cvFilenames[item.cvKey];
  if (!filename) return item;
  return {
    ...item,
    url: filename,
    downloadName: filename,
    download: item.download ?? true,
  };
}

function normalizeLinksData(data) {
  if (!data || typeof data !== 'object') return data;
  const cvFilenames = getCvFilenames(data);

  const global = Array.isArray(data.global)
    ? data.global.map((item) => resolveCvItem(item, cvFilenames))
    : [];

  const satellites = {};
  if (data.satellites && typeof data.satellites === 'object') {
    for (const [key, sat] of Object.entries(data.satellites)) {
      satellites[key] = {
        ...sat,
        items: Array.isArray(sat?.items)
          ? sat.items.map((item) => resolveCvItem(item, cvFilenames))
          : [],
      };
    }
  }

  return { ...data, global, satellites };
}

export function clearContentCache() {
  cachedLinks = null;
  mdCache.clear();
}

export async function loadLinksData() {
  if (cachedLinks) return cachedLinks;
  try {
    const res = await fetch(assetUrl('content/links.json'), DEV_NO_CACHE);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    cachedLinks = normalizeLinksData(data);
    return cachedLinks;
  } catch (err) {
    console.warn('[Content] Failed to load public/content/links.json:', err);
    return null;
  }
}

export async function loadSectionMarkdown(lang, sectionId) {
  const relPath = `content/${lang}/${sectionId}.md`;
  if (!import.meta.env.DEV && mdCache.has(relPath)) {
    return { ok: true, relPath, html: mdCache.get(relPath) };
  }

  try {
    const [res, linksData] = await Promise.all([
      fetch(assetUrl(relPath), DEV_NO_CACHE),
      loadLinksData(),
    ]);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cvFilenames = getCvFilenames(linksData);
    const raw = (await res.text())
      .replaceAll('{{CV_FR}}', cvFilenames.FR)
      .replaceAll('{{CV_EN}}', cvFilenames.EN);
    const html = parseMarkdownToHtml(raw);
    if (!import.meta.env.DEV) mdCache.set(relPath, html);
    return { ok: true, relPath, html };
  } catch {
    return { ok: false, relPath, html: '' };
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderInline(raw) {
  let text = escapeHtml(raw);

  // Inline code: `code`
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Markdown links: [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const unescapedUrl = url.replaceAll('&amp;', '&');
    const href = escapeHtml(safeExternalUrl(unescapedUrl));
    const isMail = /^mailto:/i.test(unescapedUrl);
    const isLocalPdf = !/^https?:/i.test(unescapedUrl) && /\.pdf($|\?)/i.test(unescapedUrl);
    const filename = isLocalPdf ? unescapedUrl.split('/').pop().split('?')[0] : '';
    const extra = isMail
      ? ''
      : isLocalPdf
        ? ` download="${escapeHtml(filename)}"`
        : ' target="_blank" rel="noopener noreferrer"';
    return `<a href="${href}"${extra}>${label}</a>`;
  });

  // Bold: **text**
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic: *text*
  text = text.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');

  return text;
}

/**
 * Tiny safe Markdown-to-HTML renderer (zero dependencies).
 * Supports #, ##, ###, ---, > quote, - bullets, 1. numbered list, paragraphs, **bold**, *italic*, `code`, [links](url).
 */
export function parseMarkdownToHtml(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inUl = false;
  let inOl = false;
  let paragraph = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
      paragraph = [];
    }
  };
  const closeLists = () => {
    if (inUl) {
      out.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      out.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      closeLists();
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushParagraph();
      closeLists();
      out.push('<hr />');
      continue;
    }

  const heading = line.match(/^(#{1,5})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      closeLists();
      const level = heading[1].length;
      const tag = `h${level + 1}`; // #->h2, ##->h3, ###->h4, ####->h5, #####->h6
      out.push(`<${tag}>${renderInline(heading[2])}</${tag}>`);
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      closeLists();
      out.push(`<blockquote>${renderInline(quote[1])}</blockquote>`);
      continue;
    }

    const ul = line.match(/^[-*]\s+(.*)$/);
    if (ul) {
      flushParagraph();
      if (inOl) {
        out.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        out.push('<ul>');
        inUl = true;
      }
      out.push(`<li>${renderInline(ul[1])}</li>`);
      continue;
    }

    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (ol) {
      flushParagraph();
      if (inUl) {
        out.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        out.push('<ol>');
        inOl = true;
      }
      out.push(`<li>${renderInline(ol[1])}</li>`);
      continue;
    }

    closeLists();
    paragraph.push(line);
  }

  flushParagraph();
  closeLists();
  return out.join('\n');
}
