// The Elang-7: a small single-prop island hopper, built from primitives so it
// is the game's own art. Local forward is -Z, up is +Y.
import * as THREE from 'three';
import { PALETTE } from './config.js';

export function createAircraft() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: PALETTE.planeBody, roughness: 0.45, metalness: 0.25 });
  const wingMat = new THREE.MeshStandardMaterial({ color: PALETTE.planeWing, roughness: 0.5, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.planeGlass,
    roughness: 0.12,
    metalness: 0.4,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.6 });

  // Fuselage: a cylinder along Z with a rounded nose.
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 6.4, 12), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = 0.4;
  group.add(fuselage);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8), bodyMat);
  nose.scale.set(1, 1, 1.4);
  nose.position.z = -2.9;
  group.add(nose);

  // Canopy over the cockpit.
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), glassMat);
  canopy.scale.set(0.95, 0.75, 1.9);
  canopy.position.set(0, 0.85, -0.9);
  group.add(canopy);

  // Main wings and tail.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.28, 2.3), wingMat);
  wing.position.set(0, 0.1, -0.2);
  group.add(wing);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.5), wingMat);
  tailWing.position.set(0, 0.35, 3.4);
  group.add(tailWing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 1.7), bodyMat);
  fin.position.set(0, 1.1, 3.4);
  group.add(fin);

  // Propeller: hub and two blades, spun by the renderer.
  const prop = new THREE.Group();
  prop.position.set(0, 0, -4.05);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), darkMat);
  prop.add(hub);
  for (const side of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.4, 0.14), darkMat);
    blade.position.y = side * 1.7;
    prop.add(blade);
  }
  // A faint disc so the spinning prop reads at speed.
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 24),
    new THREE.MeshBasicMaterial({ color: '#22262b', transparent: true, opacity: 0.07, side: THREE.DoubleSide }),
  );
  prop.add(disc);
  group.add(prop);

  // Fixed landing gear.
  for (const [gx, gz] of [[-1.1, -1.2], [1.1, -1.2], [0, 2.6]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), darkMat);
    strut.position.set(gx, -0.9, gz);
    group.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, -1.45, gz);
    group.add(wheel);
  }

  // Navigation lights: red left, green right, white tail.
  const lightGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const leftLight = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: '#ff2a1a' }));
  leftLight.position.set(-6.75, 0.1, -0.2);
  group.add(leftLight);
  const rightLight = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: '#2aff5a' }));
  rightLight.position.set(6.75, 0.1, -0.2);
  group.add(rightLight);
  const tailLight = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  tailLight.position.set(0, 0.4, 4.1);
  group.add(tailLight);

  return { group, prop };
}
