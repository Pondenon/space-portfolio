import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  GARGANTUA_CONFIG,
  PLANET_SPECS,
  SATELLITE_SPECS,
  ROCKET_CONFIG,
  assetUrl,
} from '../config.js';

function createOrbitRing(radius, color, opacity = 0.22, dashed = false) {
  const segs = 160;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity,
        dashSize: 2.2,
        gapSize: 1.6,
        depthWrite: false,
      })
    : new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

/**
 * Single-sided day/night Fresnel halo gated to Gargantua at (0, 0, 0).
 */
function createAtmosphereHalo(radius, colorHex, intensity) {
  const geo = new THREE.SphereGeometry(radius * 1.075, 48, 32);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 toSun = normalize(-vWorldPos);
        float dayMask = smoothstep(-0.16, 0.42, dot(n, toSun));
        float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
        gl_FragColor = vec4(uColor, rim * uIntensity * dayMask);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function tunePlanetMaterials(root) {
  // Keep night sides strictly unlit (only Gargantua PointLight + emissives shine)
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.02;
    });
  });
}

function tagClickable(root, focusId) {
  root.traverse((obj) => {
    obj.userData.focusId = focusId;
  });
}

function addClickHitSphere(parent, radius, focusId) {
  const geo = new THREE.SphereGeometry(radius, 18, 12);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const hit = new THREE.Mesh(geo, mat);
  hit.userData.focusId = focusId;
  parent.add(hit);
  return hit;
}

export function applyPlanetBrightness(root, factor) {
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    for (const mat of mats) {
      if (!mat.userData.orig) {
        mat.userData.orig = {
          color: mat.color ? mat.color.clone() : null,
          emissiveIntensity: mat.emissiveIntensity ?? 1,
          envMapIntensity: mat.envMapIntensity ?? 1,
        };
      }

      if (mat.color && mat.userData.orig.color) {
        mat.color.copy(mat.userData.orig.color).multiplyScalar(factor);
      }
      if ('emissiveIntensity' in mat) {
        mat.emissiveIntensity = mat.userData.orig.emissiveIntensity * (factor * 0.75);
      }
      if ('envMapIntensity' in mat) {
        mat.envMapIntensity = Math.min(0.15, mat.userData.orig.envMapIntensity * factor);
      }
      mat.needsUpdate = true;
    }
  });
}



export async function loadSpaceAssets(scene, callbacks = {}) {
  const { onFileStart, onFileDone, onError } = callbacks;
  const loader = new GLTFLoader();
  const failed = [];

  const loadOne = (relFile) =>
    new Promise((resolve) => {
      onFileStart?.(relFile);
      loader.load(
        assetUrl(relFile),
        (gltf) => {
          onFileDone?.(relFile);
          resolve(gltf.scene);
        },
        undefined,
        (err) => {
          console.error(`[GLB] Failed: ${relFile}`, err);
          failed.push(relFile);
          resolve(null);
        }
      );
    });

  // Load all 7 assets in parallel
  const [gargScene, rocketScene, satScene, ...planetScenes] = await Promise.all([
    loadOne(GARGANTUA_CONFIG.file),
    loadOne(ROCKET_CONFIG.file),
    loadOne('models/satellite.glb'),
    ...PLANET_SPECS.map((s) => loadOne(s.file)),
  ]);

  if (failed.length) {
    onError?.(failed);
  }

  const pickables = [];

  // 1. Gargantua Black Hole
  const gargRoot = gargScene || new THREE.Group();
  gargRoot.rotation.z = THREE.MathUtils.degToRad(GARGANTUA_CONFIG.tiltDeg);
  gargRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if ('emissiveIntensity' in m) {
        m.emissiveIntensity *= GARGANTUA_CONFIG.emissiveScale;
      }
      if (/corona|glow|halo/i.test(m.name || '') || /halo|flare/i.test(obj.name || '')) {
        m.depthWrite = false;
      }
    });
  });
  scene.add(gargRoot);
  tagClickable(gargRoot, 'gargantua');
  pickables.push(addClickHitSphere(gargRoot, 48, 'gargantua'));

  const gargantua = {
    id: 'gargantua',
    root: gargRoot,
    diskGroup: gargRoot.getObjectByName('AccretionDiskGroup') || null,
    haloBillboard: gargRoot.getObjectByName('HaloBillboard') || null,
    debrisStream: gargRoot.getObjectByName('DebrisStream') || null,
    safeRocketRadius: GARGANTUA_CONFIG.safeRocketRadius,
    camSafeRadius: GARGANTUA_CONFIG.camSafeRadius,
    focusDistance: GARGANTUA_CONFIG.focusDistance,
    getWorldPosition: (out) => out.set(0, 0, 0),
  };

  // 2. Planets
  const planets = {};
  const planetList = [];

  PLANET_SPECS.forEach((spec, idx) => {
    const model = planetScenes[idx] || new THREE.Group();
    const orbitRing = createOrbitRing(spec.orbitRadius, 0x7ea6ff, 0.16, false);
    scene.add(orbitRing);

    const rig = new THREE.Group();
    rig.position.set(
      Math.cos(spec.startAngle) * spec.orbitRadius,
      0,
      Math.sin(spec.startAngle) * spec.orbitRadius
    );
    scene.add(rig);

    // Normalize planet_interests.glb from Blender core radius (~6.0)
    if (spec.normalizeCoreName && spec.blenderCoreRadius) {
      const core = model.getObjectByName(spec.normalizeCoreName);
      let measured = spec.blenderCoreRadius;
      if (core) {
        const box = new THREE.Box3().setFromObject(core);
        const size = new THREE.Vector3();
        box.getSize(size);
        measured = Math.max(size.x, size.y, size.z) * 0.5 || spec.blenderCoreRadius;
      } else {
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        if (size.x > 0) measured = Math.max(size.x, size.y, size.z) * 0.5;
      }
      const scale = spec.radius / measured;
      model.scale.setScalar(scale);
    }

    tunePlanetMaterials(model);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(spec.tiltDeg);
    rig.add(tiltGroup);

    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);
    spinGroup.add(model);

    // Atmosphere halo stays centered on rig (does not spin with surface)
    rig.add(createAtmosphereHalo(spec.radius, spec.atmosphereColor, spec.atmosphereIntensity));

    // North-pole landing pad anchor rides Moon's orbit, tilt, and spin
    let padAnchor = null;
    if (spec.hasMoonPad) {
      padAnchor = new THREE.Object3D();
      padAnchor.position.set(0, spec.padY, 0);
      model.add(padAnchor);
    }

    tagClickable(model, spec.id);
    pickables.push(addClickHitSphere(rig, spec.radius * 1.15, spec.id));

    const lavaCore = model.getObjectByName('LavaCore') || null;
    const animNodes = {
      forgeRing: model.getObjectByName('ForgeRing') || null,
      shuttleLane: model.getObjectByName('ShuttleLane') || null,
      shazamWaves: model.getObjectByName('ShazamSoundWaves') || null,
      lavaCore,
      lavaBaseEmissive:
        lavaCore && lavaCore.material && 'emissiveIntensity' in lavaCore.material
          ? lavaCore.material.emissiveIntensity
          : 1.4,
      floatingClouds: model.getObjectByName('FloatingClouds') || null,
      orbitMoons: model.getObjectByName('Orbit_Moons_Spin') || null,
      orbitClouds: model.getObjectByName('Orbit_Clouds_Spin') || null,
      orbitDragon: model.getObjectByName('Orbit_Dragon_Spin') || null,
      avatarKoi: model.getObjectByName('Avatar_Koi_Spin') || null,
    };

    const planet = {
      ...spec,
      rig,
      tiltGroup,
      spinGroup,
      model,
      padAnchor,
      orbitAngle: spec.startAngle,
      animNodes,
      getWorldPosition: (out) => rig.getWorldPosition(out),
    };
    planets[spec.id] = planet;
    planetList.push(planet);
  });

  // 3. Exactly 2 Scaled-Up Reusable Satellites
  const satellites = {};
  const satelliteList = [];

  SATELLITE_SPECS.forEach((satSpec) => {
    const host = planets[satSpec.hostId];
    if (!host) return;

    const satTiltGroup = new THREE.Group();
    satTiltGroup.rotation.set(satSpec.tiltX, 0, satSpec.tiltZ);
    host.rig.add(satTiltGroup); // Attached to rig (not spinGroup) so orbit stays steady

    const satRing = createOrbitRing(satSpec.orbitRadius, satSpec.ringColor, 0.34, true);
    satTiltGroup.add(satRing);

    const mesh = satScene ? satScene.clone(true) : new THREE.Group();

    // Normalize wingspan via Box3 so both satellites read clearly from System view
    const rawBox = new THREE.Box3().setFromObject(mesh);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
    if (maxDim > 0.001) {
      mesh.scale.setScalar(satSpec.targetWingspan / maxDim);
    }

    // Metallic satellite panels catch subtle environment reflections nicely
    mesh.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if ('envMapIntensity' in m) m.envMapIntensity = 0.85;
      });
    });

    const satPivot = new THREE.Group();
    satPivot.position.set(
      Math.cos(satSpec.startAngle) * satSpec.orbitRadius,
      0,
      Math.sin(satSpec.startAngle) * satSpec.orbitRadius
    );
    satPivot.add(mesh);
    satTiltGroup.add(satPivot);

    tagClickable(mesh, satSpec.id);
    // Slightly generous invisible sphere makes orbiting satellites effortless to click
    pickables.push(addClickHitSphere(satPivot, satSpec.targetWingspan * 0.65, satSpec.id));

    const sat = {
      ...satSpec,
      host,
      mesh,
      pivot: satPivot,
      orbitAngle: satSpec.startAngle,
      solarLeft: mesh.getObjectByName('SolarArray_Left') || null,
      solarRight: mesh.getObjectByName('SolarArray_Right') || null,
      getWorldPosition: (out) => satPivot.getWorldPosition(out),
    };
    satellites[satSpec.id] = sat;
    satelliteList.push(sat);
  });

  // 4. Tintin Rocket model
  const rocketModel = rocketScene || new THREE.Group();
  rocketModel.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.7;
    });
  });
  const rocketFlame = rocketModel.getObjectByName('EngineFlame') || null;
  if (rocketFlame) {
    rocketFlame.visible = false;
    rocketFlame.scale.set(1, 0, 1);
  }
  tagClickable(rocketModel, 'rocket');

  // Animation updater
  const _tmpPlanetPos = new THREE.Vector3();

  function update(delta, elapsed, camera) {
    // Gargantua animation + 360° lensed halo billboarding
    if (gargantua.diskGroup) {
      gargantua.diskGroup.rotation.y += delta * GARGANTUA_CONFIG.diskSpinSpeed;
    }
    if (gargantua.debrisStream) {
      gargantua.debrisStream.rotation.y += delta * GARGANTUA_CONFIG.debrisSpinSpeed;
    }
    if (gargantua.haloBillboard && camera) {
      const localCam = gargantua.root.worldToLocal(camera.position.clone());
      gargantua.haloBillboard.rotation.y = Math.atan2(localCam.x, localCam.z);
    }

    // Orbit + tilted spinning + landmark animations
    for (const p of planetList) {
      p.orbitAngle += delta * p.orbitSpeed;
      p.rig.position.set(
        Math.cos(p.orbitAngle) * p.orbitRadius,
        0,
        Math.sin(p.orbitAngle) * p.orbitRadius
      );
      p.spinGroup.rotation.y += delta * p.spinSpeed;
      p.tiltGroup.rotation.x = Math.sin(elapsed * p.precessionSpeed + p.startAngle) * p.precessionAmp;

      const a = p.animNodes;
      if (a.forgeRing) a.forgeRing.rotation.y -= delta * 0.22; //
      if (a.shuttleLane) a.shuttleLane.rotation.y -= delta * 0.36; //
      if (a.shazamWaves) {
        const pulse = 1.0 + 0.08 * Math.sin(elapsed * 3.8);
        a.shazamWaves.scale.set(pulse, pulse, pulse);
      }
      if (a.lavaCore?.material && 'emissiveIntensity' in a.lavaCore.material) {
        a.lavaCore.material.emissiveIntensity =
          a.lavaBaseEmissive * (0.9 + 0.2 * Math.sin(elapsed * 1.6));
      }
      if (a.floatingClouds) a.floatingClouds.rotation.y += delta * 0.04; //
      if (a.orbitMoons) a.orbitMoons.rotation.y += delta * 0.14;
      if (a.orbitClouds) a.orbitClouds.rotation.y += delta * 0.05;
      if (a.orbitDragon) a.orbitDragon.rotation.y += delta * 0.25;
      if (a.avatarKoi) a.avatarKoi.rotation.y += delta * 0.45;
    }

    // Satellites orbit their host planets with dishes aimed inward
    for (const s of satelliteList) {
      s.orbitAngle += delta * s.orbitSpeed;
      s.pivot.position.set(
        Math.cos(s.orbitAngle) * s.orbitRadius,
        0,
        Math.sin(s.orbitAngle) * s.orbitRadius
      );
      s.host.rig.getWorldPosition(_tmpPlanetPos);
      s.mesh.lookAt(_tmpPlanetPos);
      if (s.solarLeft) s.solarLeft.rotation.x = Math.sin(elapsed * 0.3) * 0.12;
      if (s.solarRight) s.solarRight.rotation.x = Math.sin(elapsed * 0.3) * 0.12;
    }
  }

  return {
    gargantua,
    planets,
    planetList,
    satellites,
    satelliteList,
    rocketModel,
    rocketFlame,
    pickables,
    update,
  };
}
