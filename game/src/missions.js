// Missions: ring routes, required landings, the clock and the score. The
// rings are gold toruses floating over the islands; the next one pulses.
import * as THREE from 'three';
import { RING, LANDING, ISLANDS } from './config.js';

function ringRoute(rand, count, start) {
  const anchors = [
    ...ISLANDS.map((isl) => ({ x: isl.x, z: isl.z })),
    { x: -900, z: 700 },
    { x: 900, z: -700 },
    { x: -300, z: -1400 },
    { x: 300, z: 1400 },
  ];
  const points = [start];
  let current = start;
  for (let i = 0; i < count; i++) {
    // Pick an anchor 400–1100 m away from the current point.
    const options = anchors.filter((a) => {
      const d = Math.hypot(a.x - current.x, a.z - current.z);
      return d > 380 && d < 1200;
    });
    const next = options[Math.floor(rand() * options.length)] ?? anchors[i % anchors.length];
    const x = next.x + (rand() - 0.5) * 260;
    const z = next.z + (rand() - 0.5) * 260;
    const y = 70 + rand() * 150;
    points.push({ x, y, z });
    current = { x, z };
  }
  return points.slice(1);
}

export function createMission(def, rand, terrain, scene) {
  const startPad = terrain.pads[0];
  const start = { x: startPad.x, y: 90, z: startPad.z - 120 };
  const spots = ringRoute(rand, def.rings, start);
  const ringGroup = new THREE.Group();
  const ringGeo = new THREE.TorusGeometry(RING.radius, 1.4, 10, 40);
  const rings = spots.map((spot, i) => {
    const next = spots[i + 1] ?? spots[i];
    const dir = new THREE.Vector3(next.x - spot.x, next.y - spot.y, next.z - spot.z).normalize();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xaa7700,
      emissiveIntensity: 0.7,
      roughness: 0.35,
      metalness: 0.5,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.position.set(spot.x, spot.y, spot.z);
    mesh.lookAt(spot.x + dir.x, spot.y + dir.y, spot.z + dir.z);
    ringGroup.add(mesh);
    return { pos: new THREE.Vector3(spot.x, spot.y, spot.z), dir, mesh, mat, passed: false };
  });
  scene.add(ringGroup);

  const state = {
    def,
    rings,
    ringIndex: 0,
    score: 0,
    timeLeft: def.timeLimit,
    landingsRequired: def.landings,
    landed: new Set(),
    landedCount: 0,
    done: false,
    failed: false,
  };

  function update(dt, flight, events, now) {
    if (state.done || state.failed) return [];
    const out = [];
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.failed = true;
      out.push({ type: 'failed' });
      return out;
    }
    // Next ring: pass when the plane crosses its plane within the circle.
    const ring = rings[state.ringIndex];
    if (ring && !flight.onGround) {
      const rel = new THREE.Vector3().subVectors(flight.pos, ring.pos);
      const along = rel.dot(ring.dir);
      const radial = Math.sqrt(Math.max(0, rel.lengthSq() - along * along));
      if (Math.abs(along) < 7 && radial < RING.radius) {
        ring.passed = true;
        ring.mat.emissive.setHex(0x1a5c2a);
        ring.mat.color.setHex(0x58c96b);
        state.ringIndex += 1;
        state.score += RING.points;
        state.timeLeft += RING.timeBonus;
        out.push({ type: 'ring', ring: state.ringIndex });
      }
    }
    if (events.landedPad) {
      const pad = events.landedPad;
      if (state.landingsRequired.includes(pad.island) && !state.landed.has(pad.island)) {
        state.landed.add(pad.island);
        state.landedCount = state.landed.size;
        state.score += LANDING.points;
        out.push({ type: 'landing', island: pad.island });
      } else {
        out.push({ type: 'refuel' });
      }
    }
    if (state.ringIndex >= rings.length && state.landed.size >= state.landingsRequired.length) {
      state.done = true;
      state.score += Math.round(state.timeLeft) * 2;
      out.push({ type: 'complete' });
    }
    // Pulse the next ring so the pilot can find it.
    const next = rings[state.ringIndex];
    if (next) {
      const pulse = 1 + Math.sin(now * 4) * 0.07;
      next.mesh.scale.setScalar(pulse);
      next.mat.emissiveIntensity = 0.9 + Math.sin(now * 4) * 0.4;
    }
    return out;
  }

  function dispose() {
    scene.remove(ringGroup);
    ringGeo.dispose();
    for (const ring of rings) ring.mat.dispose();
  }

  // Return the state object itself (not a copy): the HUD and the probe read
  // score, rings and the clock live from this object.
  return Object.assign(state, { update, dispose });
}
