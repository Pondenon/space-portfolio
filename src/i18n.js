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

export function saveLang(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}

export const TRANSLATIONS = {
  en: {
    pageTitle: 'Jeremy Venencie — 3D Space Portfolio',
    loaderKicker: 'SPACE PORTFOLIO',
    loaderHeading: 'Igniting Thrusters…',
    loaderPreparing: 'Preparing orbital scene…',
    loaderLoadingFile: (file) => `Loading ${file}…`,
    loaderLoadedFile: (file) => `Loaded ${file}`,
    loaderReady: 'All 7 assets locked in orbit',
    loaderError: (files) =>
      `Could not load: ${files.join(', ')}. Check public/models/ and the browser Console.`,

    badgeOrbit: 'Orbit View',
    badgePilot: 'Flight Mode',
    badgeRocketOrbit: (name) => `Orbiting ${name}`,

    classicView: 'Classic View',
    classicViewTitle: 'Switch to classic portfolio',

    hintOrbit: 'Drag to orbit · Scroll to zoom · Click a planet/satellite · I info · R reset · Click Gargantua for help',
    hintPilot: 'WASD/ZQSD/↑↓ thrust · C/Space altitude · V Up/Down · O orbit · L land · I info',
    hintPilotVertical: 'Up/Down mode: W/↑ climb · S/↓ dive · A/D turn · V cruise · O orbit',
    hintRocketOrbit: 'Auto-orbit active — W/S or O to leave orbit · Drag to look around',

    btnPilot: 'Fly Rocket',
    btnOrbit: 'Orbit View',
    btnLand: 'Land on Moon',
    btnCruise: 'Cruise',
    btnUpDown: 'Up / Down',
    btnInfoTitle: 'Toggle Info & Links panel (I)',

    orbitPrompt: (name) => `Orbit ${name} (O)`,
    leaveOrbitPrompt: (name) => `Leave ${name} Orbit (O)`,

    speedLabel: 'SPD',
    altLabel: 'DIST',
    yLabel: 'Y',
    boostLabel: 'BOOST',
    horizonWarning: 'Event Horizon Proximity — Deflecting Course',
    outerWarning: 'Outer System Boundary — Turning Back',
    approachPrefix: 'Approaching',

    drawerTabInfo: 'Info',
    drawerTabLinks: 'Links',
    drawerCloseAria: 'Close panel',
    drawerKickerSection: 'PORTFOLIO SECTION',
    drawerKickerLinks: 'SATELLITE RELAY',
    drawerKickerGlobalLinks: 'QUICK LINKS',
    drawerGlobalTitle: 'Profile & Contact',
    drawerSourceFile: (path) => `Edit: public/${path}`,
    drawerMissingMd: (path) =>
      `No text file found yet.\n\nCreate \`public/${path}\` to write this section in plain text / Markdown.`,
    drawerMissingLinks: 'Could not load public/content/links.json. Check the JSON syntax (commas & quotes).',
    drawerOpenExternal: 'Open',
    drawerDownload: 'Download',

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
      interests: 'Personal Interests (Football, Fencing, Hiking, Cinema, Gaming)',
      gargantua: 'Gargantua Black Hole (Center of Orbit)',
    },
  },
  fr: {
    pageTitle: 'Jeremy Venencie — E-Portfolio Spatial 3D',
    loaderKicker: 'E-PORTFOLIO SPATIAL',
    loaderHeading: 'Allumage des propulseurs…',
    loaderPreparing: 'Préparation de la scène orbitale…',
    loaderLoadingFile: (file) => `Chargement de ${file}…`,
    loaderLoadedFile: (file) => `${file} chargé`,
    loaderReady: 'Les 7 modèles sont en orbite',
    loaderError: (files) =>
      `Impossible de charger : ${files.join(', ')}. Vérifiez public/models/ et la console.`,

    badgeOrbit: 'Vue Orbite',
    badgePilot: 'Mode Pilotage',
    badgeRocketOrbit: (name) => `En orbite : ${name}`,

    classicView: 'Vue Classique',
    classicViewTitle: 'Passer au portfolio classique',

    hintOrbit: 'Glisser pour pivoter · Molette zoom · Cliquer une planète/satellite · I infos · R reset · Cliquer Gargantua pour l\'aide',
    hintPilot: 'ZQSD/WASD/↑↓ voler · C/Espace altitude · V Haut/Bas · O orbite · L atterrir · I infos',
    hintPilotVertical: 'Mode Haut/Bas : Z/↑ monter · S/↓ plonger · Q/D tourner · V croisière · O orbite',
    hintRocketOrbit: 'Orbite auto active — Z/S ou O pour quitter · Glisser pour observer',

    btnPilot: 'Piloter la fusée',
    btnOrbit: 'Vue orbite',
    btnLand: 'Atterrir (Lune)',
    btnCruise: 'Croisière',
    btnUpDown: 'Haut / Bas',
    btnInfoTitle: 'Afficher / masquer le panneau Infos & Liens (I)',

    orbitPrompt: (name) => `Orbiter ${name} (O)`,
    leaveOrbitPrompt: (name) => `Quitter l’orbite : ${name} (O)`,

    speedLabel: 'VIT',
    altLabel: 'DIST',
    yLabel: 'Y',
    boostLabel: 'BOOST',
    horizonWarning: "Proximité de l’horizon des événements — Correction de trajectoire",
    outerWarning: 'Limite du système solaire — Demi-tour automatique',
    approachPrefix: 'Approche',

    drawerTabInfo: 'Infos',
    drawerTabLinks: 'Liens',
    drawerCloseAria: 'Fermer le panneau',
    drawerKickerSection: 'SECTION DU PORTFOLIO',
    drawerKickerLinks: 'RELAIS SATELLITE',
    drawerKickerGlobalLinks: 'LIENS RAPIDES',
    drawerGlobalTitle: 'Profil & Contact',
    drawerSourceFile: (path) => `Modifier : public/${path}`,
    drawerMissingMd: (path) =>
      `Fichier texte introuvable.\n\nCréez \`public/${path}\` pour écrire cette section en texte / Markdown.`,
    drawerMissingLinks:
      'Impossible de charger public/content/links.json. Vérifiez la syntaxe JSON (virgules et guillemets).',
    drawerOpenExternal: 'Ouvrir',
    drawerDownload: 'Télécharger',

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
      interests: 'Centres d’intérêt (Football, Escrime, Randonnée, Cinéma, Jeux)',
      gargantua: 'Trou noir Gargantua (Centre orbital)',
    },
  },
};
