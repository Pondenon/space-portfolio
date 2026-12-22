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

// Single place to update all real recruiter links & project repos
export const LINKS = {
  cv: `${import.meta.env.BASE_URL}cv.pdf`,
  github: 'https://github.com/pondenon',
  // TODO: Paste your real LinkedIn URL below (empty = shows setup toast instead of 404)
  linkedin: '',
  email: 'venenciejeremy@gmail.com',
  legacyPortfolio: 'https://jeremyvenencieseportfolio.webflow.io/',
  // TODO: Replace each repo URL with the exact repository link on github.com/pondenon
  repos: {
    shazam: 'https://github.com/pondenon',
    wordle: 'https://github.com/pondenon',
    sudoku: 'https://github.com/pondenon',
    splendor: 'https://github.com/pondenon',
  },
};

export const TRANSLATIONS = {
  en: {
    pageTitle: 'Jeremy Venencie — 3D Space Portfolio',
    loaderKicker: 'PHASE 3 · MISSION CONTROL',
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

    hintOrbit: 'Drag to orbit · Scroll to zoom · Click a planet or radar · R reset · W to fly',
    hintCruise: 'W/S thrust · A/D turn · Space/E up · C down · Shift boost · V Up/Down · I info · L land',
    hintVertical: 'W/S up & down · A/D turn · Shift boost · V Cruise · O orbit · I info · L land',
    hintOrbiting: 'Orbiting opposite planet spin · O or W/S to leave · I info · L land on Moon',

    btnPilot: 'Fly Rocket',
    btnOrbit: 'Orbit View',
    btnLand: 'Land on Moon',
    btnModeCruise: 'Cruise',
    btnModeVertical: 'Up / Down',
    btnUp: 'Up',
    btnDown: 'Down',
    btnOrbitPlanet: (name) => `Orbit ${name}`,
    btnLeaveOrbit: 'Leave Orbit',
    btnOpenInfo: 'Open Info',
    btnCloseInfo: 'Close Info',

    speedLabel: 'SPD',
    elevLabel: 'Y',
    altLabel: 'DIST',
    boostLabel: 'BOOST',
    horizonWarning: 'Event Horizon Proximity — Deflecting Course',
    outerWarning: 'Outer System Boundary — Turning Back',
    approachPrefix: 'Approaching',
    radarTitle: 'RADAR',
    audioMutedTitle: 'Enable sound effects (muted by default)',
    audioOnTitle: 'Mute sound effects',

    pills: {
      cv: 'CV',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'Email',
      cvTitle: 'Download CV (PDF)',
      githubTitle: 'Open GitHub Profile',
      linkedinTitle: 'Open LinkedIn Profile',
      emailTitle: 'Copy email address',
    },

    toasts: {
      emailCopied: (addr) => `Copied: ${addr}`,
      openMail: 'Open mail app',
      linkedinPending: 'Add your LinkedIn URL in src/data/content.js',
      dossierClosed: 'Press I or click a planet to open info',
    },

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
      gargantua: 'Gargantua Black Hole — Orbital Telemetry',
    },
  },
  fr: {
    pageTitle: 'Jeremy Venencie — E-Portfolio Spatial 3D',
    loaderKicker: 'PHASE 3 · CONTRÔLE DE MISSION',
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

    hintOrbit: 'Glisser pour pivoter · Molette pour zoomer · Cliquer une planète ou le radar · R reset · Z/W voler',
    hintCruise: 'W/Z/S avancer · A/Q/D tourner · Espace/E monter · C descendre · Shift boost · V Haut/Bas · I infos · L atterrir',
    hintVertical: 'W/Z monter · S descendre · A/Q/D tourner · Shift boost · V Croisière · O orbite · I infos · L atterrir',
    hintOrbiting: 'Orbite opposée à la rotation · O ou W/Z/S quitter · I infos · L atterrir sur la Lune',

    btnPilot: 'Piloter la fusée',
    btnOrbit: 'Vue orbite',
    btnLand: 'Atterrir sur la Lune',
    btnModeCruise: 'Croisière',
    btnModeVertical: 'Haut / Bas',
    btnUp: 'Monter',
    btnDown: 'Descendre',
    btnOrbitPlanet: (name) => `Orbiter : ${name}`,
    btnLeaveOrbit: 'Quitter l’orbite',
    btnOpenInfo: 'Ouvrir la fiche',
    btnCloseInfo: 'Fermer',

    speedLabel: 'VIT',
    elevLabel: 'Y',
    altLabel: 'DIST',
    boostLabel: 'BOOST',
    horizonWarning: "Proximité de l'horizon des événements — Correction de trajectoire",
    outerWarning: 'Limite du système solaire — Demi-tour automatique',
    approachPrefix: 'Approche',
    radarTitle: 'RADAR',
    audioMutedTitle: 'Activer les sons (coupé par défaut)',
    audioOnTitle: 'Couper les sons',

    pills: {
      cv: 'CV',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      email: 'Email',
      cvTitle: 'Télécharger le CV (PDF)',
      githubTitle: 'Ouvrir le profil GitHub',
      linkedinTitle: 'Ouvrir le profil LinkedIn',
      emailTitle: 'Copier l’adresse email',
    },

    toasts: {
      emailCopied: (addr) => `Copié : ${addr}`,
      openMail: 'Ouvrir la messagerie',
      linkedinPending: 'Ajoutez votre URL LinkedIn dans src/data/content.js',
      dossierClosed: 'Appuyez sur I ou cliquez sur une planète',
    },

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
      gargantua: 'Trou noir Gargantua — Télémétrie orbitale',
    },
  },
};

// All planet dossiers & satellite transmission cards (strictly EN/FR)
export const DOSSIERS = {
  moon: {
    kicker: { en: 'HOME & EDUCATION', fr: 'ACCUEIL & FORMATION' },
    title: { en: 'Jeremy Venencie', fr: 'Jeremy Venencie' },
    subtitle: {
      en: 'AI & Data Science Engineering Student · Toulouse INP – ENSEEIHT',
      fr: 'Étudiant ingénieur IA & Data Science · Toulouse INP – ENSEEIHT',
    },
    intro: {
      en: 'Second-year Digital Sciences engineering student specializing in High-Performance Computing and Big Data (HPCBD), with a strong focus on artificial intelligence and scientific computing. Seeking opportunities in AI, Data Science, and HPC.',
      fr: 'Étudiant en 2e année du cycle ingénieur Sciences du Numérique à Toulouse INP – ENSEEIHT, spécialisé en Calcul Haute Performance et Big Data (HPCBD), passionné par l’IA et le calcul scientifique. À la recherche d’opportunités en IA, Data Science et HPC.',
    },
    ctaPrimary: {
      label: { en: 'Download Full CV (PDF)', fr: 'Télécharger le CV (PDF)' },
      href: LINKS.cv,
      download: true,
    },
    ctaSecondary: {
      label: { en: 'Open Contact Satellite', fr: 'Satellite Contact & Liens' },
      focus: 'moonLinks',
    },
    educationTitle: { en: 'Engineering Course', fr: 'Parcours Ingénieur' },
    education: [
      {
        school: 'Toulouse INP – ENSEEIHT',
        term: { en: 'Semester VII · HPC & Big Data', fr: 'Semestre VII · HPC & Big Data' },
        items: {
          en: [
            'Hilbertian Analysis & Middleware',
            'Numerical Optimization & Operations Research (Julia)',
            'Automata, Formal Languages & Graph Theory',
            'Functional Programming & Language Translation (OCaml)',
            'Software & Systems Engineering (Model-Driven, Java, Eclipse)',
            'English, Japanese, Sport, Careers & Management',
          ],
          fr: [
            'Analyse hilbertienne & Middleware',
            'Optimisation numérique & Recherche opérationnelle (Julia)',
            'Automates, langages formels & théorie des graphes',
            'Programmation fonctionnelle & traduction de langages (OCaml)',
            'Génie logiciel & systèmes (IDM, Java, Eclipse)',
            'Anglais, Japonais, Sport, Carrières & Management',
          ],
        },
      },
      {
        school: 'Toulouse INP – ENSEEIHT',
        term: { en: 'Semester VI · Digital Sciences', fr: 'Semestre VI · Sciences du Numérique' },
        items: {
          en: [
            'Scientific Computing & Machine Learning',
            'Object-Oriented Programming (Java, MVC)',
            'Computer Architecture & Operating Systems (C, Assembly, Unix)',
            'Computer Networks (TCP/IP, Wireshark, iptables)',
            'Signal Processing & Telecommunications',
            'English, Japanese, Sport, Careers & Management',
          ],
          fr: [
            'Calcul scientifique & Machine Learning',
            'Programmation orientée objet (Java, MVC)',
            'Architecture & systèmes d’exploitation (C, Assembleur, Unix)',
            'Réseaux informatiques (TCP/IP, Wireshark, iptables)',
            'Traitement du signal & télécommunications',
            'Anglais, Japonais, Sport, Carrières & Management',
          ],
        },
      },
      {
        school: 'Toulouse INP – ENSEEIHT',
        term: { en: 'Semester V · Digital Sciences', fr: 'Semestre V · Sciences du Numérique' },
        items: {
          en: [
            'Integration & Probability Theory',
            'Imperative Programming (Ada)',
            'Control Systems & Data Analysis (MATLAB)',
            'Numerical Analysis & Statistics (MATLAB)',
            'Modeling & Computer Architecture',
            'English, Japanese, Sport, Careers & Management',
          ],
          fr: [
            'Intégration & théorie des probabilités',
            'Programmation impérative (Ada)',
            'Automatique & analyse de données (MATLAB)',
            'Analyse numérique & statistiques (MATLAB)',
            'Modélisation & architecture des ordinateurs',
            'Anglais, Japonais, Sport, Carrières & Management',
          ],
        },
      },
      {
        school: 'Lycée Janson de Sailly',
        term: { en: 'Year II · CPGE MPI', fr: '2e année · CPGE MPI' },
        items: {
          en: [
            'Advanced Mathematics (Calculus, Integration, Algebra, Probability)',
            'Physics',
            'Computer Science (OCaml, Graph Theory, Concurrency, Formal Languages)',
            'French Literature, Philosophy & English',
          ],
          fr: [
            'Mathématiques avancées (Analyse, Intégration, Algèbre, Probabilités)',
            'Physique',
            'Informatique (OCaml, Graphes, Concurrence, Langages formels)',
            'Lettres, Philosophie & Anglais',
          ],
        },
      },
      {
        school: 'Lycée Janson de Sailly',
        term: { en: 'Year I · CPGE MP2I', fr: '1re année · CPGE MP2I' },
        items: {
          en: [
            'Mathematics (Analysis, Linear Algebra, Probability, Logic)',
            'Physics',
            'Computer Science (C, SQL, Data Structures, Algorithmic Complexity)',
            'French Literature, Philosophy & English',
          ],
          fr: [
            'Mathématiques (Analyse, Algèbre linéaire, Probabilités, Logique)',
            'Physique',
            'Informatique (C, SQL, Structures de données, Complexité)',
            'Lettres, Philosophie & Anglais',
          ],
        },
      },
    ],
  },

  moonLinks: {
    kicker: { en: 'ORBITAL TRANSMISSION · MOON SAT', fr: 'TRANSMISSION ORBITALE · SAT LUNE' },
    title: { en: 'CV, Contact & Profiles', fr: 'CV, Contact & Profils' },
    subtitle: {
      en: 'Direct recruiter links — always one click away',
      fr: 'Liens directs recruteurs — accessibles en un clic',
    },
    items: [
      {
        label: { en: 'Download Resume / CV (PDF)', fr: 'Télécharger le CV (PDF)' },
        desc: { en: 'public/cv.pdf · Updated resume', fr: 'public/cv.pdf · CV à jour' },
        href: LINKS.cv,
        download: true,
        badge: 'PDF',
      },
      {
        label: { en: 'GitHub — pondenon', fr: 'GitHub — pondenon' },
        desc: { en: 'Repositories & this 3D portfolio', fr: 'Dépôts & code source de ce portfolio' },
        href: LINKS.github,
        badge: 'GH',
      },
      {
        label: { en: 'LinkedIn Profile', fr: 'Profil LinkedIn' },
        desc: {
          en: LINKS.linkedin ? 'Connect on LinkedIn' : 'Set URL in src/data/content.js',
          fr: LINKS.linkedin ? 'Se connecter sur LinkedIn' : 'À renseigner dans src/data/content.js',
        },
        href: LINKS.linkedin || '#linkedin-pending',
        isPendingLinkedin: !LINKS.linkedin,
        badge: 'IN',
      },
      {
        label: { en: 'Email — Direct Contact', fr: 'Email — Contact direct' },
        desc: { en: LINKS.email, fr: LINKS.email },
        href: `mailto:${LINKS.email}`,
        copyValue: LINKS.email,
        badge: '@',
      },
      {
        label: { en: 'Classic Portfolio (Webflow)', fr: 'Portfolio classique (Webflow)' },
        desc: {
          en: 'jeremyvenencieseportfolio.webflow.io',
          fr: 'jeremyvenencieseportfolio.webflow.io',
        },
        href: LINKS.legacyPortfolio,
        badge: 'WEB',
      },
    ],
  },

  projects: {
    kicker: { en: 'FORGE WORLD · SOFTWARE PROJECTS', fr: 'FORGE WORLD · PROJETS LOGICIELS' },
    title: { en: 'Built & Shipped', fr: 'Réalisations Logicielles' },
    subtitle: {
      en: 'Academic & personal engineering builds — click any card for GitHub',
      fr: 'Projets académiques et personnels — accès direct vers GitHub',
    },
    intro: {
      en: 'My proudest build is Shazam (TIPE), which required mastering audio signal processing and specialized Python libraries—identifying songs from a 7-second clip with 90% accuracy even in noisy street environments.',
      fr: 'Mon projet le plus abouti est Shazam (TIPE), mêlant traitement du signal audio et bibliothèques Python spécialisées — capable d’identifier un morceau à partir d’un extrait de 7 secondes avec 90 % de précision, même en environnement bruyant.',
    },
    ctaSecondary: {
      label: { en: 'Open GitHub Satellite', fr: 'Satellite GitHub' },
      focus: 'projectsLinks',
    },
    projects: [
      {
        name: 'Shazam',
        featured: true,
        period: { en: 'Sept – June 2025 · TIPE', fr: 'Sept – Juin 2025 · TIPE' },
        tags: ['Python', 'Audio DSP', 'TIPE'],
        desc: {
          en: 'Song recognition from a short extract (~5 s), comparing three progressively stronger acoustic fingerprinting methods. Reached 90% accuracy on 7-second clips even in noisy street environments.',
          fr: 'Reconnaissance musicale à partir d’un court extrait (~5 s), comparant trois méthodes de plus en plus performantes. 90 % de précision sur des extraits de 7 s même dans la rue.',
        },
        repo: LINKS.repos.shazam,
      },
      {
        name: 'Wordle',
        period: { en: 'July – Aug 2023', fr: 'Juil – Août 2023' },
        tags: ['Python', 'EN/FR/DE/ES'],
        desc: {
          en: 'Multilingual Python Wordle game choosing random 4-, 5-, or 6-letter words in English, French, German, or Spanish with 6 attempts.',
          fr: 'Jeu Wordle multilingue en Python (mots de 4, 5 ou 6 lettres en anglais, français, allemand ou espagnol, 6 tentatives).',
        },
        repo: LINKS.repos.wordle,
      },
      {
        name: 'Sudoku',
        period: { en: 'July 2023', fr: 'Juillet 2023' },
        tags: ['Python', 'Backtracking'],
        desc: {
          en: 'Generates valid Sudoku puzzles across multiple difficulty levels and includes an automated solver.',
          fr: 'Application Python générant des grilles valides sur plusieurs niveaux de difficulté avec solveur intégré.',
        },
        repo: LINKS.repos.sudoku,
      },
      {
        name: 'Splendor',
        period: { en: 'Sept – Dec 2022 · Dev Jan 2023', fr: 'Sept – Déc 2022 · Dév Janv 2023' },
        tags: ['Python', 'TKinter', 'Team (3)'],
        desc: {
          en: 'Multiplayer strategy board game built using Python’s TKinter module in a team of three.',
          fr: 'Jeu de société stratégique multijoueur développé en Python (TKinter) en équipe de trois.',
        },
        repo: LINKS.repos.splendor,
      },
    ],
  },

  projectsLinks: {
    kicker: { en: 'ORBITAL TRANSMISSION · FORGE SAT', fr: 'TRANSMISSION ORBITALE · SAT PROJETS' },
    title: { en: 'GitHub Repositories', fr: 'Dépôts GitHub' },
    subtitle: {
      en: 'Direct jump to profile & project repositories',
      fr: 'Accès direct au profil et aux dépôts',
    },
    items: [
      {
        label: { en: 'All Repositories — github.com/pondenon', fr: 'Tous les dépôts — github.com/pondenon' },
        desc: { en: 'Browse profile & latest code', fr: 'Parcourir le profil et les derniers projets' },
        href: LINKS.github,
        badge: 'GH',
      },
      {
        label: { en: 'Shazam (Audio Fingerprinting)', fr: 'Shazam (Empreinte audio)' },
        desc: { en: 'TIPE · 90% accuracy / 7 s noisy clips', fr: 'TIPE · 90 % de précision / 7 s' },
        href: LINKS.repos.shazam,
        badge: '01',
      },
      {
        label: { en: 'Wordle (Multilingual)', fr: 'Wordle (Multilingue)' },
        desc: { en: 'Python · EN / FR / DE / ES', fr: 'Python · EN / FR / DE / ES' },
        href: LINKS.repos.wordle,
        badge: '02',
      },
      {
        label: { en: 'Sudoku (Generator + Solver)', fr: 'Sudoku (Générateur + Solveur)' },
        desc: { en: 'Python · Multi-difficulty', fr: 'Python · Multi-niveaux' },
        href: LINKS.repos.sudoku,
        badge: '03',
      },
      {
        label: { en: 'Splendor (Multiplayer)', fr: 'Splendor (Multijoueur)' },
        desc: { en: 'Python · TKinter · Team of 3', fr: 'Python · TKinter · Équipe de 3' },
        href: LINKS.repos.splendor,
        badge: '04',
      },
    ],
  },

  experiences: {
    kicker: { en: 'WORK & CIVIC ENGAGEMENT', fr: 'EXPÉRIENCES & ENGAGEMENT' },
    title: { en: 'Field Experience', fr: 'Expériences de Terrain' },
    subtitle: {
      en: 'Hospitality in Japan, remote tutoring & Paris 2024',
      fr: 'Hôtellerie au Japon, tutorat & Paris 2024',
    },
    intro: {
      en: 'Three continents of people skills packed onto one globe: hospitality in a Nikko ryokan, individualized remote math tutoring, and Olympic visitor support in Paris.',
      fr: 'Communication et adaptabilité réunies autour d’une même planète : ryokan à Nikko, cours particuliers de mathématiques et bénévolat olympique à Paris.',
    },
    ctaPrimary: {
      label: { en: 'Download Full CV (PDF)', fr: 'Télécharger le CV (PDF)' },
      href: LINKS.cv,
      download: true,
    },
    items: [
      {
        role: { en: 'Hospitality Intern', fr: 'Stagiaire Hôtellerie' },
        org: 'Hotel YouWan',
        meta: { en: 'Jul 2026 – Aug 2026 · Nikko, Japan', fr: 'Juil 2026 – Août 2026 · Nikko, Japon' },
        landmark: { en: 'Landmark: Ryokan, Pagoda & Taikobashi Bridge', fr: 'Repère : Ryokan, Pagode & Pont Taikobashi' },
        desc: {
          en: 'Guest reception and dining service in a Japanese ryokan, communicating daily in Japanese and English within a fast-paced team.',
          fr: 'Accueil des clients et service de restauration dans un ryokan japonais, avec communication quotidienne en japonais et en anglais au sein d’une équipe dynamique.',
        },
      },
      {
        role: { en: 'Private Mathematics Tutor', fr: 'Professeur particulier de mathématiques' },
        org: 'Les Sherpas',
        meta: { en: 'Feb 2026 – Present · Remote, France', fr: 'Fév 2026 – Présent · À distance, France' },
        landmark: { en: 'Landmark: Math Deck & Study Cottage', fr: 'Repère : Terrasse Math & Chalet d’étude' },
        desc: {
          en: 'Individualized math tutoring for middle and high school students (Grades 9–12) with tailored Brevet and Baccalauréat exam preparation.',
          fr: 'Accompagnement personnalisé en mathématiques pour collégiens et lycéens (3e à Terminale), préparation ciblée au Brevet et au Baccalauréat.',
        },
      },
      {
        role: { en: 'Olympic & Paralympic Volunteer', fr: 'Bénévole Jeux Olympiques & Paralympiques' },
        org: 'Paris 2024',
        meta: {
          en: 'Late Jul – Aug 2024 · Parc Monceau, Paris 8th',
          fr: 'Fin juil – Août 2024 · Parc Monceau, Paris 8e',
        },
        landmark: { en: 'Landmark: Eiffel Tower, Olympic Rings & Kiosk', fr: 'Repère : Tour Eiffel, Anneaux & Kiosque' },
        desc: {
          en: 'Stationed at the Parc Monceau fan zone to greet visitors and ensure activities ran smoothly during the 2024 Games in France.',
          fr: 'Affecté à la fan zone du Parc Monceau pour accueillir les visiteurs et veiller au bon déroulement des animations durant les Jeux de Paris 2024.',
        },
      },
    ],
  },

  interests: {
    kicker: { en: 'BEYOND ENGINEERING', fr: 'CENTRES D’INTÉRÊT' },
    title: { en: 'Personal World', fr: 'Univers Personnel' },
    subtitle: {
      en: 'Spin the tilted globe to see every biome sweep into sunlight',
      fr: 'La planète tourne sur un axe incliné pour révéler chaque biome',
    },
    items: [
      {
        title: { en: 'Football', fr: 'Football' },
        tag: { en: 'Sports Quarter', fr: 'Quartier Sport' },
        desc: {
          en: 'Played 9 years in a club before moving to Hong Kong; still always up for a friendly match.',
          fr: '9 ans en club avant de déménager à Hong Kong ; toujours partant pour un match amical.',
        },
      },
      {
        title: { en: 'Fencing', fr: 'Escrime' },
        tag: { en: 'Piste & Crossed Épées', fr: 'Piste & Épées croisées' },
        desc: {
          en: 'Started at age 7 and fenced for 8 years, earning all coats of arms and competing in regional tournaments.',
          fr: '8 ans de pratique dès 7 ans, obtention de tous les blasons et nombreuses compétitions régionales.',
        },
      },
      {
        title: { en: 'Hiking', fr: 'Randonnée' },
        tag: { en: 'Mountains & Trails', fr: 'Montagnes & Sentiers' },
        desc: {
          en: 'Longstanding family tradition — hiking up mountains to unplug, breathe fresh air, and enjoy nature.',
          fr: 'Passion familiale — grimper des sommets pour déconnecter, profiter de la nature et faire du sport.',
        },
      },
      {
        title: { en: 'Cooking', fr: 'Cuisine' },
        tag: { en: 'Campfire Pot', fr: 'Marmite de camp' },
        desc: {
          en: 'Cooking and baking from scratch as a relaxing way to build something step by step (and taste it along the way).',
          fr: 'Cuisiner et pâtisser maison pour se détendre et « construire » un plat de zéro.',
        },
      },
      {
        title: { en: 'Basketball & Fitness', fr: 'Basket-ball & Sport' },
        tag: { en: 'Arena & Workout Pad', fr: 'Terrain & Street-Workout' },
        desc: {
          en: 'Half-court basketball and outdoor strength training alongside football and fencing.',
          fr: 'Terrain de basket-ball et zone de musculation en plein air.',
        },
      },
      {
        title: { en: 'Movies, Series & Gaming', fr: 'Cinéma, Séries & Jeux' },
        tag: { en: 'Cinema · Avatar · GoT · BotW', fr: 'Cinéma · Avatar · GoT · BotW' },
        desc: {
          en: 'Grand Art-Deco Cinema District, Avatar: The Last Airbender (Air Temple & Spirit Oasis), Game of Thrones (Winterfell & Ice Wall), and Breath of the Wild (Sheikah Tower & Master Sword).',
          fr: 'Quartier Cinéma Art-Déco, Avatar : le dernier maître de l’air (Temple de l’Air & Oasis), Game of Thrones (Winterfell & le Mur), et Breath of the Wild (Tour Sheikah & Épée de Légende).',
        },
      },
    ],
  },

  gargantua: {
    kicker: { en: 'CENTRAL ANCHOR · KEPLERIAN SYSTEM', fr: 'POINT CENTRAL · SYSTÈME KÉPLÉRIEN' },
    title: { en: 'Gargantua', fr: 'Gargantua' },
    subtitle: {
      en: 'Interstellar-inspired black hole · Sole light source of the system',
      fr: 'Trou noir inspiré d’Interstellar · Source lumineuse unique',
    },
    intro: {
      en: 'Every planet circles Gargantua at a distinct Keplerian angular speed (inner orbits move noticeably faster than outer ones). Planets only catch light on the hemisphere facing the accretion disk.',
      fr: 'Chaque planète orbite autour de Gargantua à une vitesse angulaire distincte (loi de Kepler : les orbites internes sont nettement plus rapides). Seul l’hémisphère tourné vers le disque est éclairé.',
    },
    telemetryTitle: { en: 'Orbital Speed Table', fr: 'Tableau des vitesses orbitales' },
  },
};
