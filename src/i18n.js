export const LANG_STORAGE_KEY = 'space-portfolio-lang';

export function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    // Ignore storage access errors (private browsing, etc.)
  }
  const browser = (navigator.language || 'en').toLowerCase();
  return browser.startsWith('fr') ? 'fr' : 'en';
}

export const TRANSLATIONS = {
  en: {
    pageTitle: 'Jeremy Venencie — 3D Space Portfolio',
    loaderKicker: 'PHASE 2 · FLIGHT SYSTEMS',
    loaderHeading: 'Igniting Thrusters…',
    loaderPreparing: 'Preparing orbital scene…',
    loaderLoadingFile: (file) => `Loading ${file}…`,
    loaderLoadedFile: (file) => `Loaded ${file}`,
    loaderReady: 'All 7 assets locked in orbit',
    loaderError: (files) =>
      `Could not load: ${files.join(', ')}. Check public/models/ and the browser Console.`,

    badgeOrbit: 'Space Portfolio · Orbit View',
    badgePilot: 'Space Portfolio · Flight Mode',
    hintOrbit: 'Drag to orbit · Scroll to zoom · Click a planet · R reset · W/Space to fly',
    hintPilot: 'W/S thrust · A/D turn · Q/E altitude · Shift boost · L land on Moon',

    btnPilot: 'Fly Rocket',
    btnOrbit: 'Orbit View',
    btnLand: 'Land on Moon',

    speedLabel: 'SPD',
    altLabel: 'DIST',
    boostLabel: 'BOOST',
    horizonWarning: 'Event Horizon Proximity — Deflecting Course',
    outerWarning: 'Outer System Boundary — Turning Back',
    approachPrefix: 'Approaching',

    nav: {
      rocket: 'Rocket',
      system: 'System',
      moon: 'Moon',
      moonLinks: 'Links',
      projects: 'Projects',
      projectsLinks: 'Links',
      experiences: 'Experiences',
      interests: 'Interests',
      gargantua: 'Gargantua',
    },
    navTitles: {
      rocket: 'Focus on the Tintin rocket',
      system: 'Full solar system overview (R)',
      moon: 'Home & Education (Janson de Sailly, ENSEEIHT)',
      moonLinks: 'Moon Satellite — CV, LinkedIn & Contact Links',
      projects: 'Software Projects (Shazam, Splendor, Sudoku, Wordle)',
      projectsLinks: 'Projects Satellite — GitHub Repository Links',
      experiences: 'Experiences & Civic Engagement (Hotel YouWan, Les Sherpas, Paris 2024)',
      interests: 'Personal Interests (Sports, Fencing, Hiking, Cinema, Gaming)',
      gargantua: 'Gargantua Black Hole (Center of Orbit)',
    },
  },
  fr: {
    pageTitle: 'Jeremy Venencie — E-Portfolio Spatial 3D',
    loaderKicker: 'PHASE 2 · SYSTÈMES DE VOL',
    loaderHeading: 'Allumage des propulseurs…',
    loaderPreparing: 'Préparation de la scène orbitale…',
    loaderLoadingFile: (file) => `Chargement de ${file}…`,
    loaderLoadedFile: (file) => `${file} chargé`,
    loaderReady: 'Les 7 modèles sont en orbite',
    loaderError: (files) =>
      `Impossible de charger : ${files.join(', ')}. Vérifiez public/models/ et la console.`,

    badgeOrbit: 'E-Portfolio Spatial · Vue Orbite',
    badgePilot: 'E-Portfolio Spatial · Mode Pilotage',
    hintOrbit: 'Glisser pour pivoter · Molette pour zoomer · Cliquer une planète · R reset · Z/Espace pour voler',
    hintPilot: 'W/Z/↑ avancer · S/↓ reculer · A/Q/← D/→ tourner · Q/E altitude · Shift boost · L atterrir',

    btnPilot: 'Piloter la fusée',
    btnOrbit: 'Vue orbite',
    btnLand: 'Atterrir sur la Lune',

    speedLabel: 'VIT',
    altLabel: 'DIST',
    boostLabel: 'BOOST',
    horizonWarning: "Proximité de l'horizon des événements — Correction de trajectoire",
    outerWarning: 'Limite du système solaire — Demi-tour automatique',
    approachPrefix: 'Approche',

    nav: {
      rocket: 'Fusée',
      system: 'Système',
      moon: 'Lune',
      moonLinks: 'Liens',
      projects: 'Projets',
      projectsLinks: 'Liens',
      experiences: 'Expériences',
      interests: 'Intérêts',
      gargantua: 'Gargantua',
    },
    navTitles: {
      rocket: 'Centrer sur la fusée de Tintin',
      system: 'Vue d’ensemble du système solaire (R)',
      moon: 'Accueil & Formation (Janson de Sailly, ENSEEIHT)',
      moonLinks: 'Satellite Lune — CV, LinkedIn & Contact',
      projects: 'Projets logiciels (Shazam, Splendor, Sudoku, Wordle)',
      projectsLinks: 'Satellite Projets — Dépôts GitHub',
      experiences: 'Expériences & Engagement (Hotel YouWan, Les Sherpas, Paris 2024)',
      interests: 'Centres d’intérêt (Sport, Escrime, Randonnée, Cinéma, Jeux)',
      gargantua: 'Trou noir Gargantua (Centre orbital)',
    },
  },
};
