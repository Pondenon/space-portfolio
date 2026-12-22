export const LANG_STORAGE_KEY = 'space-portfolio-lang';

export function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    // Ignore storage access errors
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
    badgeOrbiting: (name) => `Auto-Orbit · ${name}`,

    hintOrbit: 'Drag to orbit · Scroll to zoom · Click a planet · R reset · W to fly',
    hintCruise: 'W/S thrust · A/D turn · Space/E up · C down · Shift boost · V Up/Down mode · L land',
    hintVertical: 'W/S up & down · A/D turn · Shift boost · V Cruise mode · O orbit · L land',
    hintOrbiting: 'Orbiting opposite planet spin · O or W/S to leave orbit · L land on Moon',

    btnPilot: 'Fly Rocket',
    btnOrbit: 'Orbit View',
    btnLand: 'Land on Moon',
    btnModeCruise: 'Cruise',
    btnModeVertical: 'Up / Down',
    btnUp: 'Up',
    btnDown: 'Down',
    btnOrbitPlanet: (name) => `Orbit ${name}`,
    btnLeaveOrbit: 'Leave Orbit',

    speedLabel: 'SPD',
    elevLabel: 'Y',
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
    badgeOrbiting: (name) => `Orbite Auto · ${name}`,

    hintOrbit: 'Glisser pour pivoter · Molette pour zoomer · Cliquer une planète · R reset · Z/W voler',
    hintCruise: 'W/Z/S avancer · A/Q/D tourner · Espace/E monter · C descendre · Shift boost · V Haut/Bas · L atterrir',
    hintVertical: 'W/Z monter · S descendre · A/Q/D tourner · Shift boost · V Croisière · O orbite · L atterrir',
    hintOrbiting: 'Orbite opposée à la rotation · O ou W/Z/S quitter · L atterrir sur la Lune',

    btnPilot: 'Piloter la fusée',
    btnOrbit: 'Vue orbite',
    btnLand: 'Atterrir sur la Lune',
    btnModeCruise: 'Croisière',
    btnModeVertical: 'Haut / Bas',
    btnUp: 'Monter',
    btnDown: 'Descendre',
    btnOrbitPlanet: (name) => `Orbiter : ${name}`,
    btnLeaveOrbit: 'Quitter l’orbite',

    speedLabel: 'VIT',
    elevLabel: 'Y',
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
