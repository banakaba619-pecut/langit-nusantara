// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer and HUD paint what is there. The game
// moves between six screens: title, play, paused, over, complete and failed.
//
// ?seed=N fixes the islands, rings and weather. ?shot=start|play|rings|landing
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, MISSIONS, STEP, WIND } from './config.js';
import { createRandom } from './random.js';
import { createTerrain } from './terrain.js';
import { createAircraft } from './aircraft.js';
import { createFlight, updateFlight } from './physics.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createHud } from './hud.js';
import { createMission } from './missions.js';
import { createStage } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const sceneCanvas = document.getElementById('scene');
const hudCanvas = document.getElementById('hud');
const statusEl = document.getElementById('status');

const rand = createRandom(seed);
const aircraft = createAircraft();
const stage = createStage(sceneCanvas, aircraft);
const terrain = createTerrain(stage.scene, rand);
stage.scene.add(aircraft.group);

const input = createInput(sceneCanvas);
const audio = createAudio();
const hud = createHud(hudCanvas);

let missionIndex = 0;
let mission = createMission(MISSIONS[0], createRandom(seed), terrain, stage.scene);
let flight = createFlight(terrain.pads[0]);

const game = {
  screen: 'title',
  selectedMission: 0,
  best: readBest(),
  message: null,
  messageBad: false,
  messageUntil: 0,
  hintUntil: 0,
  crashCause: '',
  outOfBoundsWarn: false,
  now: 0,
  get flight() {
    return flight;
  },
  get mission() {
    return mission;
  },
  get terrain() {
    return terrain;
  },
};
let outOfBoundsUntil = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  statusEl.textContent = message;
}

function showMessage(text, seconds = 4, bad = false) {
  game.message = text;
  game.messageBad = bad;
  game.messageUntil = game.now + seconds;
}

function startMission(index) {
  missionIndex = index;
  mission.dispose();
  mission = createMission(MISSIONS[index], createRandom(seed + index * 7919), terrain, stage.scene);
  stage.setDusk(MISSIONS[index].dusk);
  flight = createFlight(terrain.pads[0]);
  game.screen = 'play';
  game.hintUntil = game.now + 20;
  showMessage(MISSIONS[index].brief, 6);
  announce(`Misi ${MISSIONS[index].name} dimulai.`);
  audio.unlock();
  audio.click();
}

function backToTitle() {
  mission.dispose();
  mission = createMission(MISSIONS[game.selectedMission], createRandom(seed + game.selectedMission * 7919), terrain, stage.scene);
  stage.setDusk(MISSIONS[game.selectedMission].dusk);
  flight = createFlight(terrain.pads[0]);
  game.screen = 'title';
  game.message = null;
  announce('Menu utama.');
}

function finishScore() {
  if (mission.score > game.best) {
    game.best = mission.score;
    saveBest(game.best);
  }
}

function handleMissionEvents(events) {
  for (const event of events) {
    if (event.type === 'ring') {
      showMessage(`Cincin ${event.ring} — +100 poin, +12 detik!`);
      audio.ring();
      announce(`Cincin ${event.ring} dilewati.`);
    } else if (event.type === 'landing') {
      const island = event.island === 'karang' ? 'Pulau Karang' : 'Pulau Api';
      showMessage(`Mendarat di ${island} — +250 poin, bahan bakar penuh!`, 5);
      audio.landing();
      announce(`Mendarat di ${island}.`);
    } else if (event.type === 'refuel') {
      showMessage('Mendarat — bahan bakar penuh!', 4);
      audio.landing();
    } else if (event.type === 'complete') {
      game.screen = 'complete';
      finishScore();
      announce(`Misi selesai. Skor ${mission.score}.`);
    } else if (event.type === 'failed') {
      game.screen = 'failed';
      finishScore();
      announce('Waktu habis. Misi gagal.');
    }
  }
}

function handleEdges() {
  for (const edge of input.drainEdges()) {
    audio.unlock();
    if (edge === 'mute') {
      audio.setMuted(!audio.isMuted());
      showMessage(audio.isMuted() ? 'Suara mati' : 'Suara hidup', 2);
      continue;
    }
    if (game.screen === 'title') {
      if (edge === 'mission-0' || edge === 'mission-1' || edge === 'mission-2') {
        game.selectedMission = Number(edge.slice(-1));
        audio.click();
      } else if (edge === 'confirm') {
        startMission(game.selectedMission);
      }
      continue;
    }
    if (game.screen === 'play') {
      if (edge === 'pause') {
        game.screen = 'paused';
        announce('Jeda.');
      } else if (edge === 'restart') {
        startMission(missionIndex);
      }
      continue;
    }
    if (game.screen === 'paused') {
      if (edge === 'pause') {
        game.screen = 'play';
        announce('Lanjut terbang.');
      } else if (edge === 'restart') {
        startMission(missionIndex);
      }
      continue;
    }
    // over / complete / failed
    if (edge === 'restart') {
      startMission(missionIndex);
    } else if (edge === 'confirm') {
      backToTitle();
    }
  }
}

function handleClicks() {
  for (const click of input.drainClicks()) {
    audio.unlock();
    if (game.screen !== 'title') continue;
    for (const button of hud.buttons) {
      if (
        click.x >= button.x &&
        click.x <= button.x + button.w &&
        click.y >= button.y &&
        click.y <= button.y + button.h
      ) {
        const index = Number(button.id.slice(-1));
        if (game.selectedMission === index) {
          startMission(index);
        } else {
          game.selectedMission = index;
          audio.click();
        }
      }
    }
  }
}

function step(dt) {
  // Wind: a steady push from the west plus gusts, scaled by the mission.
  const windFactor = mission.def.wind;
  const wind = {
    x: (WIND.base + Math.sin(game.now * 0.23) * WIND.gust) * windFactor,
    z: Math.cos(game.now * 0.31) * WIND.gust * windFactor,
  };
  const env = {
    heightAt: (x, z) => terrain.heightAt(x, z),
    pads: terrain.pads,
    wind,
    windFactor,
    time: game.now,
  };
  const events = updateFlight(flight, dt, input.read(), env);
  if (events.outOfBounds) {
    outOfBoundsUntil = game.now + 3;
    if (game.now > (step.lastWarn ?? 0)) {
      step.lastWarn = game.now + 5;
      showMessage('Kembali ke kepulauan!', 3, true);
      audio.warn();
    }
  }
  if (events.outOfFuel) {
    showMessage('Bahan bakar habis — meluncur ke landasan!', 4, true);
    audio.warn();
  }
  if (events.crashed) {
    const ground = terrain.heightAt(flight.pos.x, flight.pos.z);
    game.crashCause =
      ground <= 0.5
        ? 'Elang-7 mendarat di laut.'
        : 'Elang-7 menghantam tanah.';
    game.screen = 'over';
    finishScore();
    audio.crash();
    announce(`Pesawat jatuh. ${game.crashCause} Skor ${mission.score}.`);
  } else {
    handleMissionEvents(mission.update(dt, flight, events, game.now));
  }
  game.outOfBoundsWarn = game.now < outOfBoundsUntil;
}

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(MAX_FRAME, now - (frame.last ?? now));
  frame.last = now;
  game.now = now;

  handleEdges();
  handleClicks();

  if (game.screen === 'play') {
    let acc = (frame.acc ?? 0) + dt;
    let guard = 0;
    while (acc >= STEP && guard++ < 8) {
      step(STEP);
      acc -= STEP;
      if (game.screen !== 'play') break;
    }
    frame.acc = acc;
  }

  terrain.update(dt, now);
  const drag = input.drainDrag();
  stage.update(dt, flight, drag);
  audio.update(flight.throttle, flight.speed, !flight.onGround);
  hud.draw(game);
  requestAnimationFrame(frame);
}

function runShot(name) {
  const screen = stageShot(name, game);
  game.screen = screen;
  // Settle the chase camera, then paint twice like the starter does.
  stage.update(2.0, flight, { x: 0, y: 0 });
  hud.draw(game);
  let painted = 0;
  function paint() {
    stage.update(0.016, flight, { x: 0, y: 0 });
    hud.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  requestAnimationFrame(frame);
}

// Debug handle for automated playtests (not part of the game itself).
window.__langit = {
  get flight() {
    return flight;
  },
  get mission() {
    return mission;
  },
  get screen() {
    return game.screen;
  },
  startMission,
};
