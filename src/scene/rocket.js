import * as THREE from 'three';
import { ROCKET_CONFIG , UNITS_CONFIG} from '../config.js';

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const s = UNITS_CONFIG.distanceScale;

export function createRocketController({ scene, rocketModel, rocketFlame, moonPlanet, planetList, gargantua }) {
  const group = new THREE.Group();
  group.add(rocketModel);

  // Warm thruster light — strictly 0 whenever flame is off
  const flameLight = new THREE.PointLight(0xff8c2b, 0, 28, 1.8);
  flameLight.position.set(0, -1.6, 0);
  group.add(flameLight);

  // Lightweight engine trail puffs (only emitted when thrusting)
  const puffGeo = new THREE.SphereGeometry(0.45, 7, 5);
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xffd2a1,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const trailPool = [];
  for (let i = 0; i < ROCKET_CONFIG.maxTrailPuffs; i++) {
    const m = new THREE.Mesh(puffGeo, puffMat.clone());
    m.visible = false;
    scene.add(m);
    trailPool.push({ mesh: m, life: 0, maxLife: 0.65, vel: new THREE.Vector3() });
  }
  let trailCursor = 0;
  let trailSpawnAccum = 0;

  const state = {
    mode: 'landed',            // 'landed' | 'flying' | 'orbiting'
    verticalMode: false,       // Cruise vs 3D Up/Down mode
    velocity: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    thrustLevel: 0,
    orbitPlanet: null,
    orbitAngle: 0,
    warningKey: null,          // null | 'horizonWarning' | 'outerWarning'
    speedDisplay: 0,
    distFromCenter: 265,
    altitudeY: 0,
  };

  const keys = new Set();

  window.addEventListener('blur', () => {
    keys.clear();
    resetTouchInputs();
  });


  const touch = {
    up: false,
    down: false,
    left: false,
    right: false,
    altUp: false,
    altDown: false,
  };

  function setTouchInput(dir, active) {
    if (Object.prototype.hasOwnProperty.call(touch, dir)) {
      touch[dir] = Boolean(active);
    }
  }

  function resetTouchInputs() {
    for (const k of Object.keys(touch)) touch[k] = false;
  }


  function attachToMoonPad() {
    if (moonPlanet?.padAnchor) {
      moonPlanet.padAnchor.add(group);
      group.position.set(0, 0, 0);
      group.quaternion.identity();
      group.scale.setScalar(1);
    } else {
      scene.add(group);
    }
    state.mode = 'landed';
    state.orbitPlanet = null;
    state.velocity.set(0, 0, 0);
    state.thrustLevel = 0;
    state.warningKey = null;
    state.gargantuaDrift = 0;
    setFlameVisual(0, 0);
    resetTouchInputs();
  }

  function detachToSpace(initialBoost = false) {
    if (group.parent !== scene) {
      scene.attach(group);
    }
    // Initialize yaw facing current horizontal outward direction away from Moon center
    const worldPos = group.position.clone();
    const moonPos = new THREE.Vector3();
    moonPlanet.getWorldPosition(moonPos);
    const out = worldPos.sub(moonPos);
    if (out.lengthSq() > 0.01) {
      state.yaw = Math.atan2(out.x, out.z);
    }
    state.pitch = 0;
    state.mode = 'flying';
    state.orbitPlanet = null;
    if (initialBoost) {
      state.velocity.copy(out.normalize()).multiplyScalar(20);
    }
  }

  function setFlameVisual(level, elapsed) {
    if (!rocketFlame) return;
    if (level < 0.025) {
      rocketFlame.visible = false;
      rocketFlame.scale.set(1, 0, 1);
      flameLight.intensity = 0;
      return;
    }
    rocketFlame.visible = true;
    const flicker = 0.91 + Math.sin(elapsed * 29) * 0.09;
    const rad = 0.9 + level * 0.1;
    rocketFlame.scale.set(rad, level * flicker, rad);
    flameLight.intensity = level * 3.8 * flicker;
  }

  function spawnTrailPuff(worldPos, dirVec) {
    const p = trailPool[trailCursor];
    trailCursor = (trailCursor + 1) % trailPool.length;
    p.mesh.position.copy(worldPos);
    p.mesh.scale.setScalar(0.85 + Math.random() * 0.55);
    p.mesh.material.opacity = 0.42;
    p.mesh.visible = true;
    p.life = p.maxLife;
    p.vel
      .copy(dirVec)
      .multiplyScalar(-12 - Math.random() * 8)
      .add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 3
        )
      );
  }

  function getForwardVector() {
    const cp = Math.cos(state.pitch);
    return new THREE.Vector3(
      Math.sin(state.yaw) * cp,
      Math.sin(state.pitch),
      Math.cos(state.yaw) * cp
    ).normalize();
  }

  function orientNoseAlong(dir) {
    const up = dir.clone().normalize();
    const ref = Math.abs(up.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : WORLD_UP;
    const right = new THREE.Vector3().crossVectors(ref, up).normalize();
    const back = new THREE.Vector3().crossVectors(right, up).normalize();
    const m = new THREE.Matrix4().makeBasis(right, up, back);
    group.quaternion.setFromRotationMatrix(m);
  }

  function getNearestPlanet(maxExtra = ROCKET_CONFIG.orbitTriggerExtra) {
    const rPos = new THREE.Vector3();
    group.getWorldPosition(rPos);
    const pPos = new THREE.Vector3();
    let best = null;
    let bestSurfaceDist = Infinity;

    for (const p of planetList) {
      p.getWorldPosition(pPos);
      const d = rPos.distanceTo(pPos) - p.radius;
      if (d < maxExtra && d < bestSurfaceDist) {
        bestSurfaceDist = d;
        best = p;
      }
    }
    return best;
  }

  function startOrbit(planet) {
    if (!planet) return false;
    if (group.parent !== scene) scene.attach(group);
    const pPos = new THREE.Vector3();
    planet.getWorldPosition(pPos);
    const rel = group.position.clone().sub(pPos);
    state.orbitAngle = Math.atan2(rel.z, rel.x);
    state.orbitPlanet = planet;
    state.mode = 'orbiting';
    const orbitR = planet.radius + planet.rocketOrbitExtra;
    state.speedDisplay = Number((orbitR * ROCKET_CONFIG.orbitSpeed * s).toFixed(1));
    state.distFromCenter = Math.round(group.position.length() * s);
    state.altitudeY = Math.round(group.position.y * s);
    state.velocity.set(0, 0, 0);
    state.gargantuaDrift = 0;
    return true;
  }

  function leaveOrbit() {
    if (state.mode !== 'orbiting' || !state.orbitPlanet) return;
    const p = state.orbitPlanet;
    const pPos = new THREE.Vector3();
    p.getWorldPosition(pPos);
    const dir = -Math.sign(p.spinSpeed || 1);
    const tangent = new THREE.Vector3(
      -Math.sin(state.orbitAngle) * dir,
      0,
      Math.cos(state.orbitAngle) * dir
    ).normalize();
    state.yaw = Math.atan2(tangent.x, tangent.z);
    state.pitch = 0;
    state.velocity.copy(tangent).multiplyScalar(22);
    state.orbitPlanet = null;
    state.mode = 'flying';
    state.gargantuaDrift = 0;
  }

  function toggleOrbit() {
    if (state.mode === 'orbiting') {
      leaveOrbit();
      return;
    }
    const target = getNearestPlanet(ROCKET_CONFIG.orbitTriggerExtra);
    if (target) startOrbit(target);
  }

  function enterFlight() {
    if (state.mode === 'landed') {
      detachToSpace(true);
    }
  }

  function returnToMoon() {
    attachToMoonPad();
  }

  function toggleVerticalMode() {
    state.verticalMode = !state.verticalMode;
    return state.verticalMode;
  }

  // Initial placement on Moon launchpad
  attachToMoonPad();

  const _pPos = new THREE.Vector3();
  const _rocketWorld = new THREE.Vector3();
  const _nozzlePos = new THREE.Vector3();

  function update(delta, elapsed, isPilotMode) {
    // Decay trail puffs regardless of mode
    for (const p of trailPool) {
      if (!p.mesh.visible) continue;
      p.life -= delta;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, delta);
      p.mesh.scale.multiplyScalar(1 + delta * 1.4);
      p.mesh.material.opacity = (p.life / p.maxLife) * 0.4;
    }

    // Inputs via physical e.code (supports both QWERTY & French AZERTY automatically)
    const fwd      = keys.has('KeyW') || keys.has('KeyZ') || keys.has('ArrowUp')    || touch.up;
    const back     = keys.has('KeyS') || keys.has('ArrowDown')                      || touch.down;
    const left     = keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')  || touch.left;
    const right    = keys.has('KeyD') || keys.has('ArrowRight')                     || touch.right;
    const climbKey = keys.has('Space') || keys.has('KeyE') || keys.has('PageUp')    || touch.altUp;
    const diveKey  = keys.has('KeyC') || keys.has('PageDown')                       || touch.altDown;
    const boost    = keys.has('ShiftLeft') || keys.has('ShiftRight');

    state.warningKey = null;

    if (state.mode === 'landed') {
      group.getWorldPosition(_rocketWorld);
      state.speedDisplay = 0;
      state.distFromCenter = Math.round(_rocketWorld.length() * s);
      state.altitudeY = Math.round(_rocketWorld.y * s);
      setFlameVisual(0, elapsed);
      return;
    }

    if (state.mode === 'orbiting' && state.orbitPlanet) {
      if (isPilotMode && (fwd || back)) {
        leaveOrbit();
      } else {
        const p = state.orbitPlanet;
        // Opposite direction of the planet's axial spin, slower ROCKET_CONFIG.orbitSpeed
        const orbitDir = -Math.sign(p.spinSpeed || 1);
        state.orbitAngle += delta * ROCKET_CONFIG.orbitSpeed * orbitDir;

        const orbitR = p.radius + p.rocketOrbitExtra;
        p.getWorldPosition(_pPos);
        group.position.set(
          _pPos.x + Math.cos(state.orbitAngle) * orbitR,
          _pPos.y + Math.sin(state.orbitAngle * 0.5) * 2.5,
          _pPos.z + Math.sin(state.orbitAngle) * orbitR
        );

        const tangent = new THREE.Vector3(
          -Math.sin(state.orbitAngle) * orbitDir,
          Math.cos(state.orbitAngle * 0.5) * 0.08,
          Math.cos(state.orbitAngle) * orbitDir
        ).normalize();
        orientNoseAlong(tangent);
        state.yaw = Math.atan2(tangent.x, tangent.z);

        const orbitFlame = 0.36;
        state.thrustLevel += (orbitFlame - state.thrustLevel) * Math.min(1, delta * 8);
        setFlameVisual(state.thrustLevel, elapsed);
        state.speedDisplay = Number((orbitR * ROCKET_CONFIG.orbitSpeed * s).toFixed(1));
        state.distFromCenter = Math.round(group.position.length() * s);
        state.altitudeY = Math.round(group.position.y * s);
        return;
      }
    }

    // Free-flight physics
    let isThrusting = false;
    let targetThrust = 0;

    if (isPilotMode) {
      if (left) state.yaw += ROCKET_CONFIG.turnSpeed * delta;
      if (right) state.yaw -= ROCKET_CONFIG.turnSpeed * delta;

      const power = boost ? ROCKET_CONFIG.boostMultiplier : 1;
      const forwardHoriz = new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));

      if (state.verticalMode) {
        // In Up/Down mode, W/S pitch & climb/dive in 3D
        let vInput = 0;
        if (fwd || climbKey) vInput += 1;
        if (back || diveKey) vInput -= 1;

        const targetPitch = vInput * 1.05;
        state.pitch += (targetPitch - state.pitch) * Math.min(1, delta * 6);

        if (vInput !== 0) {
          state.velocity.y += vInput * ROCKET_CONFIG.verticalSpeed * power * delta;
          state.velocity.addScaledVector(forwardHoriz, vInput * 12 * power * delta);
          isThrusting = true;
          targetThrust = boost ? 1.45 : 1.0;
        }
      } else {
        // Cruise mode
        let targetPitch = 0;
        if (climbKey) targetPitch = 0.55;
        if (diveKey) targetPitch = -0.55;
        state.pitch += (targetPitch - state.pitch) * Math.min(1, delta * 6);

        if (fwd) {
          state.velocity.addScaledVector(forwardHoriz, ROCKET_CONFIG.accel * power * delta);
          isThrusting = true;
          targetThrust = boost ? 1.45 : 1.0;
        } else if (back) {
          state.velocity.addScaledVector(forwardHoriz, -ROCKET_CONFIG.accel * 0.65 * delta);
          isThrusting = true;
          targetThrust = 0.6;
        }

        if (climbKey) {
          state.velocity.y += ROCKET_CONFIG.verticalSpeed * power * delta;
          isThrusting = true;
          targetThrust = Math.max(targetThrust, boost ? 1.4 : 0.95);
        } else if (diveKey) {
          state.velocity.y -= ROCKET_CONFIG.verticalSpeed * power * delta;
          isThrusting = true;
          targetThrust = Math.max(targetThrust, boost ? 1.4 : 0.95);
        }
      }
    }

    // Damping & speed clamp
    const damping = Math.exp(-ROCKET_CONFIG.drag * delta);
    state.velocity.multiplyScalar(damping);
    const maxV = ROCKET_CONFIG.maxSpeed * (boost ? ROCKET_CONFIG.boostMultiplier : 1);
    if (state.velocity.length() > maxV) state.velocity.setLength(maxV);

    group.position.addScaledVector(state.velocity, delta);

    // Passive orbit around Gargantua when cruising without thrust
    const targetDrift = isThrusting ? 0 : 1;
    state.gargantuaDrift =
      (state.gargantuaDrift ?? 0) +
      (targetDrift - (state.gargantuaDrift ?? 0)) * Math.min(1, delta * (isThrusting ? 8 : 1.5));

    let orbitSpeedUnit = 0;
    let orbitTangX = 0;
    let orbitTangZ = 0;
    const orbitDir = -1; // matches Gargantua disk & planet orbit direction (use -1 to reverse)

    if (state.gargantuaDrift > 0.001) {
      const rx = group.position.x;
      const rz = group.position.z;
      const rXZ = Math.hypot(rx, rz);

      if (rXZ > 1) {
        // Kepler-style speed: faster close to Gargantua, gentler near outer planets
        // Tune 60000 up/down to speed up or slow down the passive orbit
        const orbitalSpeed = THREE.MathUtils.clamp(Math.sqrt(60000 / rXZ), 4, 18);
        const dAngle = (orbitalSpeed / rXZ) * delta * state.gargantuaDrift * orbitDir;

        const c = Math.cos(dAngle);
        const sn = Math.sin(dAngle);
        group.position.x = rx * c + rz * sn;
        group.position.z = -rx * sn + rz * c;

        orbitSpeedUnit = orbitalSpeed * state.gargantuaDrift;
        orbitTangX = (rz / rXZ) * orbitDir;
        orbitTangZ = (-rx / rXZ) * orbitDir;

        // Gently turn nose along orbit only in Orbit View (never fights steering in Pilot Mode)
        if (!isPilotMode) {
          const targetYaw = Math.atan2(orbitTangX, orbitTangZ);
          let diff = targetYaw - state.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          state.yaw += diff * Math.min(1, delta * 1.5);
        }
      }
    }


    // Safe boundary around Gargantua
    const centerDist = group.position.length();
    if (centerDist < gargantua.safeRocketRadius) {
      const out = group.position.clone().normalize();
      group.position.copy(out.multiplyScalar(gargantua.safeRocketRadius));
      state.velocity.addScaledVector(out.normalize(), 42 * delta);
      state.warningKey = 'horizonWarning';
    } else if (centerDist > ROCKET_CONFIG.outerBoundary) {
      const inward = group.position.clone().normalize().negate();
      group.position.setLength(ROCKET_CONFIG.outerBoundary);
      state.velocity.addScaledVector(inward, 48 * delta);
      state.warningKey = 'outerWarning';
    }

    // Gentle planet core collision spheres
    for (const p of planetList) {
      p.getWorldPosition(_pPos);
      const diff = group.position.clone().sub(_pPos);
      const minR = p.radius + ROCKET_CONFIG.collisionMargin;
      const d = diff.length();
      if (d < minR) {
        if (d < 0.001) diff.set(0, 1, 0);
        diff.setLength(minR);
        group.position.copy(_pPos).add(diff);
        const n = diff.clone().normalize();
        const vn = state.velocity.dot(n);
        if (vn < 0) state.velocity.addScaledVector(n, -vn * 1.15);
      }
    }

    // Orient nose along heading
    const heading = getForwardVector();
    orientNoseAlong(heading);

    // Strict engine cutoff when not thrusting
    state.thrustLevel += (targetThrust - state.thrustLevel) * Math.min(1, delta * (isThrusting ? 10 : 12));
    setFlameVisual(state.thrustLevel, elapsed);

    if (isThrusting && state.thrustLevel > 0.25) {
      trailSpawnAccum += delta;
      if (trailSpawnAccum >= 0.032) {
        trailSpawnAccum = 0;
        _nozzlePos.copy(group.position).addScaledVector(heading, -2.6);
        spawnTrailPuff(_nozzlePos, heading);
      }
    }

  const totalSpeed = Math.hypot(
    state.velocity.x + orbitTangX * orbitSpeedUnit,
    state.velocity.y,
    state.velocity.z + orbitTangZ * orbitSpeedUnit
  );
  state.speedDisplay = Number((totalSpeed * s).toFixed(1));
  state.distFromCenter = Math.round(group.position.length() * s);
    state.altitudeY = Math.round(group.position.y * s);
  }

  return {
    group,
    state,
    keys,
    enterFlight,
    returnToMoon,
    toggleVerticalMode,
    toggleOrbit,
    startOrbit,
    leaveOrbit,
    setTouchInput,
    getNearestPlanet,
    getForwardVector,
    resetTouchInputs,
    update,
  };
}
