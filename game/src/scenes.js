// scenes.js — the staged screenshot scenes behind ?shot=cover|title|frenzy|over.
// Each one plays the real rules forward from a fixed seed with an autopilot,
// so a screenshot is a frame a real game honestly reaches, and the same seed
// always reaches the same frame. main.js freezes on the staged state.

import { createSea, stepSea, netLoad, seedAmbient, VIEW } from './sea.js';

const STEP = 1 / 60;

function clampUnit(v) {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}

/**
 * The careful pilot: chase the fish worth the most per distance, haul when
 * the net is nearly full, and give every jellyfish a wide berth.
 */
function carefulPilot(sea) {
  const net = sea.net;
  // A jellyfish close to the net: lift clear and slide away from it.
  for (const j of sea.jellies) {
    if (Math.abs(j.x - net.x) < 120 && Math.abs(j.y - net.y) < 88) {
      return { move: clampUnit((sea.boat.x - j.x) / 60) || (j.x < net.x ? 1 : -1), dive: -1 };
    }
  }
  if (netLoad(sea) >= 4) return { move: 0, dive: -1 }; // bank the haul

  let target = null;
  let bestRate = -1;
  for (const f of sea.fish) {
    if (f.caught || f.gone) continue;
    const dist = Math.abs(f.x - net.x) + Math.abs(f.y - net.y);
    const rate = (f.gold ? 150 : f.band.points) / (1 + dist / 130);
    if (rate > bestRate) {
      bestRate = rate;
      target = f;
    }
  }
  if (!target) return { move: 0, dive: 0 };
  return {
    move: clampUnit((target.x - sea.boat.x) / 42),
    dive: clampUnit((target.y - net.y) / 42),
  };
}

/** The hurried pilot of the game-over scene: dives on the deepest fish and never looks for jellies. */
function hurriedPilot(sea) {
  const net = sea.net;
  let target = null;
  for (const f of sea.fish) {
    if (f.caught || f.gone) continue;
    if (!target || f.y > target.y) target = f;
  }
  if (!target) return { move: 0, dive: 1 };
  return {
    move: clampUnit((target.x - sea.boat.x) / 30),
    dive: clampUnit((target.y - net.y) / 30),
  };
}

function runSeconds(sea, pilot, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepSea(sea, pilot(sea), STEP);
}

/** Advance in tiny steps until the blinking prompt is in its visible half-second. */
function settleBlink(sea) {
  for (let i = 0; i < 50 && Math.floor(sea.time * 1.6) % 2 !== 0; i += 1) {
    stepSea(sea, { move: 0, dive: 0 }, STEP);
  }
}

/** Is this frame the cover the entry deserves? Net busy, a threat close, a catch just made. */
function coverMoment(sea) {
  if (netLoad(sea) < 3 || sea.popups.length === 0) return false;
  if (sea.net.y < 300) return false; // the net must be down in the colour
  if (!boatClearOfHud(sea)) return false;
  if (sea.net.x < 250 || sea.net.x > 695) return false; // the net and its score popups stay clear of the edges and the depth gauge
  for (const j of sea.jellies) {
    if (Math.abs(j.x - sea.net.x) < 300 && Math.abs(j.y - sea.net.y) < 190) return true;
  }
  return false;
}

/** The boat must not hide behind the WAVE panel at the top centre. */
function boatClearOfHud(sea) {
  return Math.abs(sea.boat.x - VIEW.width / 2) > 165;
}

/**
 * Build the named scene and return its sea, frozen at the frame to shoot.
 * Any name but cover/frenzy/over is the title.
 */
export function stageScene(name, seed) {
  const sea = createSea(seed);

  if (name === 'cover' || name === 'frenzy') {
    sea.phase = 'play';
    const wantWave = name === 'cover' ? 2 : 4;
    let waited = 0;
    // Play until the wave arrives, then keep going until the frame itself is
    // worth shooting: the cover wants a loaded net near a jellyfish, the
    // frenzy wants fish in the net under the new wave.
    while (sea.phase === 'play' && waited < 260) {
      stepSea(sea, carefulPilot(sea), STEP);
      waited += STEP;
      if (sea.wave < wantWave) continue;
      if (name === 'cover' && coverMoment(sea)) break;
      if (name === 'frenzy' && netLoad(sea) >= 2 && sea.popups.length > 0 && boatClearOfHud(sea)) break;
      if (name === 'frenzy' && waited > 235) break;
    }
    return sea;
  }

  if (name === 'over') {
    sea.phase = 'play';
    let waited = 0;
    while (sea.phase === 'play' && waited < 300) {
      stepSea(sea, hurriedPilot(sea), STEP);
      waited += STEP;
    }
    runSeconds(sea, () => ({ move: 0, dive: 0 }), 0.4);
    settleBlink(sea);
    return sea;
  }

  // Title: a living sea scattered behind the words, no run in progress.
  seedAmbient(sea, 9);
  runSeconds(sea, () => ({ move: 0, dive: 0 }), 2.5);
  sea.net.y = VIEW.surfaceY + 46;
  settleBlink(sea);
  return sea;
}
