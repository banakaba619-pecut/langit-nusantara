// The Three.js stage: renderer, sky, sun, chase camera and the per-frame
// motion (propeller, camera lag, dusk light).
import * as THREE from 'three';
import { PALETTE } from './config.js';
import { forwardVector } from './physics.js';

export function createStage(canvas, aircraft) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.skyDay);
  scene.fog = new THREE.Fog(new THREE.Color(PALETTE.skyDay), 900, 4200);

  const hemi = new THREE.HemisphereLight(0xcfe8f5, 0x3a6b4a, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2cf, 1.6);
  sun.position.set(800, 1200, 400);
  scene.add(sun);

  // Sun disc, far away in the light's direction.
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(90, 24),
    new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false }),
  );
  sunDisc.position.set(1600, 1500, 800);
  sunDisc.lookAt(0, 0, 0);
  scene.add(sunDisc);

  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 2, 9000);
  camera.position.set(0, 40, 60);

  const camPos = new THREE.Vector3(0, 40, 60);
  const camLook = new THREE.Vector3(0, 20, 0);
  let yawOffset = 0;
  let pitchOffset = 0;
  let dusk = false;

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function setDusk(value) {
    dusk = value;
    if (dusk) {
      scene.background.set(PALETTE.skyDusk);
      scene.fog.color.set(PALETTE.skyDusk);
      sun.color.set('#ffb36b');
      sun.intensity = 1.0;
      sun.position.set(-600, 500, 900);
      sunDisc.position.set(-1400, 700, 1800);
      sunDisc.material.color.set('#ffcf7a');
      hemi.intensity = 0.55;
    } else {
      scene.background.set(PALETTE.skyDay);
      scene.fog.color.set(PALETTE.skyDay);
      sun.color.set('#fff2cf');
      sun.intensity = 1.6;
      sun.position.set(800, 1200, 400);
      sunDisc.position.set(1600, 1500, 800);
      sunDisc.material.color.set('#fff3c4');
      hemi.intensity = 0.95;
    }
  }

  function update(dt, flight, drag) {
    // Mouse drag orbits the chase camera a little; it eases back.
    yawOffset += drag.x * 0.003;
    pitchOffset += drag.y * 0.002;
    yawOffset = Math.max(-0.7, Math.min(0.7, yawOffset));
    pitchOffset = Math.max(-0.3, Math.min(0.35, pitchOffset));
    yawOffset *= Math.max(0, 1 - dt * 0.7);
    pitchOffset *= Math.max(0, 1 - dt * 0.7);

    // Aircraft transform: yaw, then pitch, then roll.
    aircraft.group.position.copy(flight.pos);
    aircraft.group.rotation.order = 'YXZ';
    aircraft.group.rotation.y = flight.heading;
    aircraft.group.rotation.x = flight.pitch;
    aircraft.group.rotation.z = -flight.roll;

    // Propeller spins with throttle and speed.
    aircraft.prop.rotation.z -= dt * (3 + flight.throttle * 26 + flight.speed * 0.25);

    // Chase camera: behind and above, lagging the plane.
    const heading = flight.heading + yawOffset;
    const back = new THREE.Vector3(Math.sin(heading), 0, -Math.cos(heading));
    const desired = new THREE.Vector3()
      .copy(flight.pos)
      .addScaledVector(back, -24)
      .add(new THREE.Vector3(0, 7 + pitchOffset * 18, 0));
    const k = 1 - Math.exp(-3.2 * dt);
    camPos.lerp(desired, k);
    camera.position.copy(camPos);
    const lookTarget = new THREE.Vector3()
      .copy(flight.pos)
      .addScaledVector(forwardVector(flight.heading, flight.pitch), 26)
      .add(new THREE.Vector3(0, 9, 0));
    camLook.lerp(lookTarget, 1 - Math.exp(-6 * dt));
    camera.lookAt(camLook);

    renderer.render(scene, camera);
  }

  return { scene, camera, renderer, setDusk, update, resize };
}
