// Arcade flight model for the Elang-7: throttle drives speed, pitch trades
// speed for altitude, bank turns the nose, and slow flight stalls. Landing
// is safe only on a runway pad, gently; anything else is a crash.
import * as THREE from 'three';
import { PLANE, WORLD } from './config.js';

export function createFlight(pad) {
  const startHeading = Math.PI / 2 - pad.heading;
  return {
    pos: new THREE.Vector3(pad.x, pad.h + 1.5, pad.z),
    heading: startHeading,
    pitch: 0,
    roll: 0,
    speed: 0,
    throttle: 0,
    fuel: PLANE.fuelCapacity,
    vspeed: 0,
    onGround: true,
    crashed: false,
    landedPad: null,
    outOfFuel: false,
    outOfBounds: false,
    /** Seconds after liftoff during which the ground cannot catch the plane. */
    grace: 0,
  };
}

/** Forward vector from heading and pitch. */
export function forwardVector(heading, pitch) {
  return new THREE.Vector3(
    Math.sin(heading) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(heading) * Math.cos(pitch),
  );
}

/** Is a point over a runway pad? Returns the pad or null. */
export function padAt(pads, x, z) {
  for (const pad of pads) {
    const dx = x - pad.x;
    const dz = z - pad.z;
    const cos = Math.cos(-pad.heading);
    const sin = Math.sin(-pad.heading);
    const u = dx * cos - dz * sin;
    const v = dx * sin + dz * cos;
    if (Math.abs(u) < pad.length / 2 && Math.abs(v) < pad.width / 2) return pad;
  }
  return null;
}

export function updateFlight(f, dt, input, env) {
  const events = { crashed: false, landedPad: null, outOfFuel: false, outOfBounds: false };
  if (f.crashed) return events;

  // Throttle: W/S nudge it, Shift full, Control idle.
  if (input.throttleUp) f.throttle = Math.min(1, f.throttle + dt * 0.9);
  if (input.throttleDown) f.throttle = Math.max(0, f.throttle - dt * 0.9);
  if (input.throttleFull) f.throttle = 1;
  if (input.throttleIdle) f.throttle = 0;
  if (input.brake) f.throttle = Math.max(0, f.throttle - dt * 2);

  // Fuel: the engine drinks with throttle; empty means gliding.
  const burn = (PLANE.fuelIdle + f.throttle * PLANE.fuelBurn) * dt;
  if (f.fuel > 0) {
    f.fuel = Math.max(0, f.fuel - burn);
    if (f.fuel === 0) events.outOfFuel = true;
  }
  const thrust = f.fuel > 0 ? f.throttle : 0;

  if (f.onGround) {
    f.pitch = 0;
    f.roll = 0;
    f.speed += thrust * PLANE.accel * dt - f.speed * 0.35 * dt;
    if (f.speed < 0) f.speed = 0;
    // Roll forward along the ground.
    const fwd = forwardVector(f.heading, 0);
    f.pos.addScaledVector(fwd, f.speed * dt);
    // The pilot pulls up: liftoff once the stick is back past rotate speed.
    if (f.speed > PLANE.rotateSpeed && input.pitchUp) {
      f.onGround = false;
      f.grace = 0.8;
    }
    // Rough ground off the strip slows the plane hard; water stops it for good.
    const padNow = padAt(env.pads, f.pos.x, f.pos.z);
    if (!padNow) f.speed = Math.max(0, f.speed - 40 * dt);
    if (env.heightAt(f.pos.x, f.pos.z) <= 0.5) {
      f.crashed = true;
      events.crashed = true;
      return events;
    }
  } else {
    // Pitch and roll from the stick.
    if (input.pitchUp) f.pitch += PLANE.pitchRate * dt;
    if (input.pitchDown) f.pitch -= PLANE.pitchRate * dt;
    if (!input.pitchUp && !input.pitchDown) {
      f.pitch += (0 - f.pitch) * Math.min(1, 0.35 * dt);
    }
    f.pitch = Math.max(-0.65, Math.min(0.65, f.pitch));
    if (input.rollLeft) f.roll -= PLANE.rollRate * dt;
    if (input.rollRight) f.roll += PLANE.rollRate * dt;
    if (!input.rollLeft && !input.rollRight) {
      f.roll += (0 - f.roll) * Math.min(1, 1.4 * dt);
    }
    f.roll = Math.max(-1.2, Math.min(1.2, f.roll));

    // Bank turns the nose; speed bleeds in a climb and grows in a dive.
    const speedFactor = Math.min(1.4, Math.max(0.4, f.speed / PLANE.cruiseSpeed));
    f.heading += PLANE.turnRate * Math.sin(f.roll) * speedFactor * dt;
    f.speed += (thrust * PLANE.accel - PLANE.drag * f.speed) * dt;
    f.speed -= Math.sin(f.pitch) * 20 * dt;

    // Stall: below flying speed the nose drops and the plane sinks.
    if (f.speed < PLANE.stallSpeed) {
      f.pitch += (-0.18 - f.pitch) * Math.min(1, 1.2 * dt);
      f.pos.y -= (PLANE.stallSpeed - f.speed) * 0.55 * dt;
    }
    f.speed = Math.max(0, Math.min(PLANE.maxSpeed * 1.15, f.speed));

    // Fly.
    const fwd = forwardVector(f.heading, f.pitch);
    f.pos.addScaledVector(fwd, f.speed * dt);
    f.vspeed = f.speed * Math.sin(f.pitch);

    // Wind drift and a little turbulence in strong wind.
    f.pos.x += env.wind.x * dt;
    f.pos.z += env.wind.z * dt;
    f.roll += Math.sin(env.time * 1.7) * 0.03 * env.windFactor * dt;
  }

  // Soft wall: the wind pushes the plane back toward the islands.
  if (Math.abs(f.pos.x) > WORLD.bound || Math.abs(f.pos.z) > WORLD.bound) {
    events.outOfBounds = true;
    f.pos.x = Math.max(-WORLD.bound, Math.min(WORLD.bound, f.pos.x));
    f.pos.z = Math.max(-WORLD.bound, Math.min(WORLD.bound, f.pos.z));
    const home = Math.atan2(-f.pos.x, -f.pos.z);
    let dh = home - f.heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    f.heading += Math.max(-1, Math.min(1, dh)) * dt * 0.5;
  }

  // Ground and water.
  const ground = env.heightAt(f.pos.x, f.pos.z);
  const gear = 1.5;
  if (f.grace > 0) f.grace -= dt;
  if (!f.onGround && f.grace <= 0) {
    const pad = padAt(env.pads, f.pos.x, f.pos.z);
    const gentle = Math.abs(f.vspeed) <= PLANE.safeSink && f.speed <= 85;
    // Ground effect: a gentle plane a couple of metres over a strip settles
    // onto it instead of floating there forever.
    if (pad && gentle && f.pos.y <= pad.h + gear + 2.5) {
      f.onGround = true;
      f.pos.y = pad.h + gear;
      f.pitch = 0;
      f.roll = 0;
      f.fuel = PLANE.fuelCapacity;
      f.landedPad = pad;
      events.landedPad = pad;
    } else if (f.pos.y <= ground + gear) {
      f.crashed = true;
      f.pos.y = ground + gear;
      events.crashed = true;
    }
  }
  if (f.onGround) {
    f.pos.y = ground + gear;
    // Rolling resistance.
    if (f.speed > 0 && thrust < 0.15) f.speed = Math.max(0, f.speed - 26 * dt);
  }

  f.outOfFuel = f.fuel <= 0;
  return events;
}
