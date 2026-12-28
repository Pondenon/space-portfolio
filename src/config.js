export const UNITS_CONFIG = {
  distanceUnit: 'km',
  speedUnit: 'km/s',
  // 1 scene unit = 1 km. Raise this (e.g. 10) if you want larger-sounding planetary scales.
  // Because both distance and speed multiply by this, (distance / time = speed) always stays true.
  distanceScale: 1,
};


/**
 * Central knobs for speeds, radii, lighting, and camera distances.
 * Tweak values here and save — Vite updates live with `npm run dev`.
 */

export const GARGANTUA_CONFIG = {
  file: 'models/gargantua_black_hole.glb',
  tiltDeg: 8,
  emissiveScale: 0.5,         // Luminosity multiplier (lower = dimmer disk)
  diskSpinSpeed: 0.48,
  debrisSpinSpeed: 0.095,
  safeRocketRadius: 160,      // Deflection shell around outer debris belt
  camSafeRadius: 60,          // Minimum camera distance from event horizon
  focusDistance: 325,
};

/**
 * Planet orbit speeds (rad/s) — raised so orbital motion around Gargantua is clearly alive.
 * Rocket auto-orbit speed is defined separately below in ROCKET_CONFIG.
 */
export const PLANET_SPECS = [
  {
    id: 'moon',
    file: 'models/planet_moon_home.glb',
    radius: 16.0,             // Matches planet_moon_home.glb
    orbitRadius: 265,         //
    startAngle: 0.45,
    orbitSpeed: 0.042,        // Faster orbit around Gargantua
    spinSpeed: 0.26,          // Axial rotation (rad/s)
    tiltDeg: 32,              // Tilted so poles/craters sweep across sunlit side
    precessionAmp: 0.16,
    precessionSpeed: 0.14,
    padY: 16.026,             // Launchpad surface height
    atmosphereColor: 0x9ec5ff,
    atmosphereIntensity: 0.42,
    camSafeMargin: 5.5,       // Camera never gets closer than radius + 5.5 m
    rocketOrbitExtra: 10.5,    // Rocket auto-orbit altitude above radius
    focusDistance: 54,
    hasMoonPad: true,
    linkedSatId: 'moonLinks',
  },
  {
    id: 'projects',
    file: 'models/planet_forge.glb',
    radius: 20.0,             // Matches planet_forge.glb
    orbitRadius: 355,         //
    startAngle: 2.25,
    orbitSpeed: 0.030,        // Faster orbit around Gargantua
    spinSpeed: 0.24,
    tiltDeg: 58,
    precessionAmp: 0.20,
    precessionSpeed: 0.11,
    atmosphereColor: 0x28e8ff,
    atmosphereIntensity: 0.55,
    camSafeMargin: 10.5,      // Clears ForgeRing (~28.8 m)
    rocketOrbitExtra: 17.5,   // Clears ForgeRing while orbiting
    focusDistance: 74,
    linkedSatId: 'projectsLinks',
  },
  {
    id: 'experiences',
    file: 'models/planet_experiences.glb',
    radius: 24.0,             // Matches planet_experiences.glb
    orbitRadius: 455,         //
    startAngle: 4.10,
    orbitSpeed: 0.020,        // Faster orbit around Gargantua
    spinSpeed: 0.21,
    tiltDeg: 55,
    precessionAmp: 0.18,
    precessionSpeed: 0.10,
    atmosphereColor: 0xffe0a8,
    atmosphereIntensity: 0.45,
    camSafeMargin: 6.5,
    rocketOrbitExtra: 14.5,
    focusDistance: 76,
    linkedSatId: null,
  },
  {
    id: 'interests',
    file: 'models/planet_interests.glb',
    radius: 18.5,             // Target normalized core radius (from Blender R=6.0)
    orbitRadius: 560,         //
    startAngle: 5.55,
    orbitSpeed: 0.014,        // Faster orbit around Gargantua
    spinSpeed: 0.22,
    tiltDeg: 62,
    precessionAmp: 0.20,
    precessionSpeed: 0.12,
    atmosphereColor: 0x6ef7b2,
    atmosphereIntensity: 0.46,
    camSafeMargin: 6.5,
    rocketOrbitExtra: 15.5,
    focusDistance: 66,
    linkedSatId: null,
    normalizeCoreName: 'Planet_Core',
    blenderCoreRadius: 6.0,   //
  },
];

/**
 * Exactly 2 reusable satellites (cloned from satellite.glb).
 */
export const SATELLITE_SPECS = [
  {
    id: 'moonLinks',
    hostId: 'moon',
    orbitRadius: 31.0,
    startAngle: 0.9,
    orbitSpeed: 0.36,         // Gentle satellite orbit speed around Moon
    tiltX: 0.14,
    tiltZ: -0.09,
    targetWingspan: 11.5,
    focusDistance: 22,
    ringColor: 0x55d6ff,
  },
  {
    id: 'projectsLinks',
    hostId: 'projects',
    orbitRadius: 41.0,        // Clear outside ForgeRing
    startAngle: 3.4,
    orbitSpeed: 0.29,
    tiltX: -0.16,
    tiltZ: 0.11,
    targetWingspan: 13.5,
    focusDistance: 25,
    ringColor: 0xf5b951,
  },
];

export const ROCKET_CONFIG = {
  file: 'models/rocket_tintin_v3.glb',
  maxSpeed: 80,
  boostMultiplier: 1.75,
  accel: 60,
  drag: 1.85,
  turnSpeed: 1.7,
  verticalSpeed: 42,
  orbitSpeed: 0.28,           // 👈 Slower rocket auto-orbit around planets (rad/s)
  orbitTriggerExtra: 55,      // Distance beyond planet radius to show Orbit button
  outerBoundary: 720,
  collisionMargin: 6.8,
  maxTrailPuffs: 50,
};

export const CAMERA_CONFIG = {
  fov: 48,
  near: 0.5,
  far: 3200,
  systemPos: [0, 320, 860],
  systemTarget: [0, 0, 0],
  chaseDist: 28,
  chaseHeight: 11,
  lerpSpeed: 4.5,
};

export const BLOOM_CONFIG = {
  strength: 0.22,
  radius: 0.45,
  threshold: 0.96,
};

export const PLANET_BRIGHTNESS = 0.65; // 1.0 = default, 0.5–0.75 = softer detail

export const STARFIELD_CONFIG = {
  count: 2600,
  minRadius: 1150,
  maxRadius: 2400,
};

/**
 * Resolves local paths against Vite's BASE_URL (safe for GitHub Pages subpaths).
 */
export function assetUrl(path) {
  if (!path) return '#';
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/+$/, '')}/${String(path).replace(/^\/+/, '')}`;
}

export function safeExternalUrl(path) {
  const trimmed = String(path || '').trim();
  if (/^javascript:/i.test(trimmed)) return '#';
  return assetUrl(trimmed);
}
