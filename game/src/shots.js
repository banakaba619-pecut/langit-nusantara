// Staged scenes for screenshots: ?shot=start|play|rings|landing (with
// &seed=N) puts the game in a fixed, photogenic state instead of running
// the loop, paints it twice and sets window.__shotReady.
import { forwardVector } from './physics.js';

export function stageShot(name, game) {
  const { flight, mission, terrain } = game;
  const pad = terrain.pads[0];

  function placeNearRing(index, distance, bank) {
    const ring = mission.rings[index] ?? mission.rings[0];
    const dir = ring.dir;
    flight.pos.set(
      ring.pos.x - dir.x * distance,
      ring.pos.y - dir.y * distance,
      ring.pos.z - dir.z * distance,
    );
    flight.heading = Math.atan2(dir.x, -dir.z);
    flight.pitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
    flight.roll = bank;
    flight.speed = 72;
    flight.throttle = 0.7;
    flight.onGround = false;
    flight.fuel = 78;
  }

  if (name === 'start') {
    // On the runway at dawn of the flight, title screen over the chase view.
    flight.pos.set(pad.x, pad.h + 1.5, pad.z);
    flight.heading = Math.PI / 2 - pad.heading;
    flight.pitch = 0;
    flight.roll = 0;
    flight.speed = 0;
    flight.throttle = 0;
    flight.fuel = 100;
    flight.onGround = true;
    game.screen = 'title';
    game.selectedMission = 0;
    return 'title';
  }
  if (name === 'play') {
    placeNearRing(0, 170, 0.12);
    mission.ringIndex = 0;
    mission.score = 320;
    mission.timeLeft = 187;
    game.screen = 'play';
    game.message = 'Cincin berikutnya di depan — jaga ketinggian!';
    game.messageUntil = 999999;
    return 'play';
  }
  if (name === 'rings') {
    placeNearRing(1, 55, 0.55);
    mission.ringIndex = 1;
    mission.score = 480;
    mission.timeLeft = 164;
    game.screen = 'play';
    game.message = null;
    return 'play';
  }
  // landing: final approach to Merdeka's strip.
  const stripDir = { x: Math.cos(pad.heading), z: -Math.sin(pad.heading) };
  flight.pos.set(pad.x - stripDir.x * 620, pad.h + 58, pad.z - stripDir.z * 620);
  flight.heading = Math.PI / 2 - pad.heading;
  flight.pitch = -0.07;
  flight.roll = 0;
  flight.speed = 56;
  flight.throttle = 0.32;
  flight.onGround = false;
  flight.fuel = 34;
  mission.score = 740;
  mission.timeLeft = 96;
  game.screen = 'play';
  game.message = 'Final — landasan di depan, turun perlahan!';
  game.messageUntil = 999999;
  return 'play';
}

export { forwardVector };
