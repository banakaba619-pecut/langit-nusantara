// The world: sea, three islands from a seeded heightmap, runways on flattened
// pads, palms, a volcano, clouds and a lighthouse. heightAt is the one source
// of truth for terrain height: the mesh and the physics both read it.
import * as THREE from 'three';
import { ISLANDS, PALETTE, WORLD } from './config.js';
import { createNoise } from './random.js';

const PAD_BLEND = 46;

/** Island profile: peak at the centre, smooth fall to the sea at the edge. */
function islandProfile(d, radius, peak) {
  if (d >= radius) return 0;
  const t = d / radius;
  return peak * Math.pow(Math.cos((t * Math.PI) / 2), 1.5);
}

/** Smoothstep helper. */
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function createTerrain(scene, rand) {
  const noise = createNoise(1337);
  const noise2 = createNoise(7331);

  // Runway pads: one per island that has a runway. The pad flattens the
  // heightmap to a constant so the strip sits level.
  const pads = [
    { island: 'merdeka', x: 0, z: 560, heading: 0, length: 460, width: 36, h: 0 },
    { island: 'karang', x: -1450, z: -780, heading: 0, length: 380, width: 30, h: 0 },
    { island: 'api', x: 1500, z: 820, heading: Math.PI / 4, length: 380, width: 30, h: 0 },
  ];

  function rawHeight(x, z) {
    let h = 0;
    for (const isl of ISLANDS) {
      const dx = x - isl.x;
      const dz = z - isl.z;
      const d = Math.hypot(dx, dz);
      const base = islandProfile(d, isl.radius, isl.peak);
      if (base > 0) {
        const detail =
          noise(x * 0.004, z * 0.004) * 9 + noise2(x * 0.02, z * 0.02) * 2.5;
        h = Math.max(h, base + detail * Math.min(1, base / 40));
      }
    }
    return h;
  }

  // Pad heights come from the raw height at the pad centre.
  for (const pad of pads) pad.h = Math.max(4, rawHeight(pad.x, pad.z));

  function padBlend(x, z) {
    let blend = 0;
    for (const pad of pads) {
      const dx = x - pad.x;
      const dz = z - pad.z;
      const cos = Math.cos(-pad.heading);
      const sin = Math.sin(-pad.heading);
      const u = dx * cos - dz * sin;
      const v = dx * sin + dz * cos;
      const du = Math.max(0, Math.abs(u) - pad.length / 2);
      const dv = Math.max(0, Math.abs(v) - pad.width / 2);
      const outside = Math.hypot(du, dv);
      const b = 1 - smooth(0, PAD_BLEND, outside);
      if (b > blend) {
        blend = b;
        // Only one pad can win: remember which, via a closure variable.
        padBlend.winner = pad;
      }
    }
    return blend;
  }

  function heightAt(x, z) {
    const h = rawHeight(x, z);
    let best = 0;
    let winner = null;
    for (const pad of pads) {
      const dx = x - pad.x;
      const dz = z - pad.z;
      const cos = Math.cos(-pad.heading);
      const sin = Math.sin(-pad.heading);
      const u = dx * cos - dz * sin;
      const v = dx * sin + dz * cos;
      const du = Math.max(0, Math.abs(u) - pad.length / 2);
      const dv = Math.max(0, Math.abs(v) - pad.width / 2);
      const outside = Math.hypot(du, dv);
      const b = 1 - smooth(0, PAD_BLEND, outside);
      if (b > best) {
        best = b;
        winner = pad;
      }
    }
    if (winner && best > 0) return h * (1 - best) + winner.h * best;
    return Math.max(0, h);
  }

  // ---- sea ----
  const seaGeo = new THREE.PlaneGeometry(WORLD.size, WORLD.size);
  const seaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PALETTE.sea),
    roughness: 0.35,
    metalness: 0.1,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.5;
  scene.add(sea);

  // ---- island heightmap mesh, vertex-coloured ----
  const SEG = 180;
  const landGeo = new THREE.PlaneGeometry(WORLD.size, WORLD.size, SEG, SEG);
  landGeo.rotateX(-Math.PI / 2);
  const pos = landGeo.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(PALETTE.sand);
  const cGrass = new THREE.Color(PALETTE.grass);
  const cDry = new THREE.Color(PALETTE.grassDry);
  const cRock = new THREE.Color(PALETTE.rock);
  const cVolc = new THREE.Color(PALETTE.volcano);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    // Sink sea-floor vertices below the sea plane so nothing z-fights.
    pos.setY(i, h > 0.4 ? h : -2);
    let island = null;
    for (const isl of ISLANDS) {
      if (Math.hypot(x - isl.x, z - isl.z) < isl.radius) island = isl;
    }
    if (h <= 0.4) tmp.copy(cSand);
    else if (h < 6) tmp.copy(cSand).lerp(cGrass, (h - 0.4) / 5.6);
    else if (h < 90) tmp.copy(cGrass);
    else if (h < 130) tmp.copy(cGrass).lerp(cDry, (h - 90) / 40);
    else tmp.copy(cRock);
    if (island && island.volcano && h > 130) tmp.copy(cVolc).lerp(cRock, 0.35);
    // A little noise in the colour so the ground does not look flat.
    const n = noise(x * 0.05, z * 0.05) * 0.06;
    colours[i * 3] = Math.min(1, Math.max(0, tmp.r + n));
    colours[i * 3 + 1] = Math.min(1, Math.max(0, tmp.g + n));
    colours[i * 3 + 2] = Math.min(1, Math.max(0, tmp.b + n));
  }
  landGeo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  landGeo.computeVertexNormals();
  const land = new THREE.Mesh(
    landGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  scene.add(land);

  // ---- runways: strip, centre line, thresholds, windsock ----
  const runwayGroup = new THREE.Group();
  const stripMat = new THREE.MeshStandardMaterial({ color: PALETTE.runway, roughness: 0.9 });
  const lineMat = new THREE.MeshBasicMaterial({ color: PALETTE.runwayLine });
  const windsocks = [];
  for (const pad of pads) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(pad.length, pad.width), stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -pad.heading;
    strip.position.set(pad.x, pad.h + 1.2, pad.z);
    runwayGroup.add(strip);
    const dashes = Math.floor(pad.length / 40);
    for (let i = -dashes; i <= dashes; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.rotation.z = -pad.heading;
      const along = i * 40;
      dash.position.set(
        pad.x + Math.cos(pad.heading) * along,
        pad.h + 1.4,
        pad.z + Math.sin(pad.heading) * along,
      );
      runwayGroup.add(dash);
    }
    // Windsock beside the strip.
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 9, 6),
      new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: 0.6 }),
    );
    const sx = pad.x + -Math.sin(pad.heading) * (pad.width / 2 + 14);
    const sz = pad.z + Math.cos(pad.heading) * (pad.width / 2 + 14);
    pole.position.set(sx, pad.h + 4.5, sz);
    runwayGroup.add(pole);
    const sock = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 4.5, 8),
      new THREE.MeshStandardMaterial({ color: '#ff7a2a', roughness: 0.7 }),
    );
    sock.rotation.z = Math.PI / 2;
    sock.position.set(sx + 2.2, pad.h + 8.6, sz);
    runwayGroup.add(sock);
    windsocks.push(sock);
  }
  scene.add(runwayGroup);

  // ---- buildings near Merdeka's strip, and a lighthouse on Karang ----
  const buildingMat = new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c65a3a', roughness: 0.85 });
  const merdeka = pads[0];
  for (let i = 0; i < 4; i++) {
    const bx = merdeka.x + Math.cos(merdeka.heading + Math.PI / 2) * (merdeka.width / 2 + 30 + i * 4);
    const bz = merdeka.z - Math.sin(merdeka.heading + Math.PI / 2) * (merdeka.width / 2 + 30 + i * 4) + (i - 1.5) * 26;
    const bh = heightAt(bx, bz);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 12), buildingMat);
    hall.position.set(bx, bh + 3.5, bz);
    scene.add(hall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 4, 4), roofMat);
    roof.position.set(bx, bh + 9, bz);
    roof.rotation.y = Math.PI / 4;
    scene.add(roof);
  }
  const lightMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#d83a2c', roughness: 0.7 });
  const lx = -1450 + 420;
  const lz = -1050 + 260;
  const lh = heightAt(lx, lz);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(4, 5.5, 26, 10), lightMat);
  tower.position.set(lx, lh + 13, lz);
  scene.add(tower);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 5, 10), bandMat);
  band.position.set(lx, lh + 16, lz);
  scene.add(band);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffe9a8' }),
  );
  lamp.position.set(lx, lh + 27.5, lz);
  scene.add(lamp);

  // ---- palms: instanced trunks and canopies ----
  const palmSpots = [];
  let guard = 0;
  while (palmSpots.length < 150 && guard++ < 4000) {
    const isl = ISLANDS[Math.floor(rand() * ISLANDS.length)];
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * isl.radius * 0.92;
    const x = isl.x + Math.cos(a) * d;
    const z = isl.z + Math.sin(a) * d;
    const h = heightAt(x, z);
    if (h > 2 && h < isl.peak * 0.45) palmSpots.push({ x, z, h, s: 0.8 + rand() * 0.7 });
  }
  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 9, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7a5a38', roughness: 0.95 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
  const canopyGeo = new THREE.SphereGeometry(3.4, 8, 6);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#2f7d33', roughness: 0.9 });
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, palmSpots.length);
  palmSpots.forEach((p, i) => {
    dummy.position.set(p.x, p.h + 4.5 * p.s, p.z);
    dummy.scale.setScalar(p.s);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, p.h + 9.5 * p.s, p.z);
    dummy.scale.set(p.s * 1.4, p.s * 0.55, p.s * 1.4);
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunks);
  scene.add(canopies);

  // ---- volcano cone and smoke on Pulau Api ----
  const api = ISLANDS[2];
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(150, 120, 24),
    new THREE.MeshStandardMaterial({ color: PALETTE.volcano, roughness: 1 }),
  );
  cone.position.set(api.x, api.peak - 10, api.z);
  scene.add(cone);
  const smoke = [];
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#9aa0a3',
    transparent: true,
    opacity: 0.55,
    roughness: 1,
  });
  for (let i = 0; i < 7; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(16 + i * 3, 8, 6), smokeMat);
    puff.position.set(api.x, api.peak + 60 + i * 22, api.z);
    puff.userData.phase = i * 0.9;
    scene.add(puff);
    smoke.push(puff);
  }

  // ---- clouds: instanced puffs drifting with the wind ----
  const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.82,
    roughness: 1,
  });
  const cloudCount = 90;
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const cloudData = [];
  for (let i = 0; i < cloudCount; i++) {
    const cx = (rand() - 0.5) * WORLD.size * 0.95;
    const cz = (rand() - 0.5) * WORLD.size * 0.95;
    const cy = 260 + rand() * 220;
    const s = 18 + rand() * 30;
    cloudData.push({ x: cx, y: cy, z: cz, s, drift: 2 + rand() * 4 });
  }
  function layoutClouds() {
    cloudData.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.scale.set(c.s * 1.8, c.s * 0.55, c.s);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      clouds.setMatrixAt(i, dummy.matrix);
    });
    clouds.instanceMatrix.needsUpdate = true;
  }
  layoutClouds();
  scene.add(clouds);

  function update(dt, time) {
    for (const puff of smoke) {
      puff.position.y += dt * 6;
      puff.position.x += Math.sin(time * 0.4 + puff.userData.phase) * dt * 4;
      if (puff.position.y > api.peak + 220) puff.position.y = api.peak + 55;
    }
    for (const c of cloudData) {
      c.x += c.drift * dt;
      if (c.x > WORLD.size / 2) c.x = -WORLD.size / 2;
    }
    layoutClouds();
    for (const sock of windsocks) {
      sock.rotation.y = Math.sin(time * 0.7) * 0.25;
    }
  }

  return { heightAt, pads, update, padBlend };
}
