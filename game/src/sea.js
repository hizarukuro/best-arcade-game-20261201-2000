// sea.js — the whole simulation of DEEP HAUL: the trawler, its net on a rope,
// the fish in three depth bands, the jellyfish, waves, scoring and stings.
// Nothing here draws; draw.js reads this state and paints it. The step
// function is deterministic for a fixed seed and a fixed step size, which is
// what lets scenes.js replay a game for the screenshots.

import { makeRng, range, coinSign } from './rng.js';

export const VIEW = { width: 960, height: 720, surfaceY: 104, floorY: 676 };

/** The three depth bands: the deeper a fish swims, the more it is worth. */
export const BANDS = [
  { name: 'SHALLOW', top: 168, bottom: 330, points: 10 },
  { name: 'MID', top: 330, bottom: 500, points: 25 },
  { name: 'DEEP', top: 500, bottom: 648, points: 50 },
];

export const GOLD_POINTS = 150;
export const NET_CAPACITY = 6;
export const HAUL_BONUS_PER_FISH = 10;
export const WAVE_SECONDS = 35;

const BOAT_SPEED = 350;
const NET_SPEED = 300;
const NET_MIN_Y = VIEW.surfaceY + 46;
const NET_MAX_Y = VIEW.floorY - 26;
export const NET_HALF_W = 58;
export const NET_HALF_H = 27;

/** A fresh sea. phase is 'title', 'play' or 'over'. */
export function createSea(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    time: 0,
    phase: 'title',
    score: 0,
    best: 0,
    nets: 3,
    wave: 1,
    waveClock: 0,
    banner: 0, // seconds left showing the WAVE banner
    boat: { x: VIEW.width / 2, vx: 0, bob: rng() * 6 },
    net: { x: VIEW.width / 2, y: NET_MIN_Y, sway: 0 },
    fish: [],
    jellies: [],
    bubbles: [],
    popups: [],
    fishTimer: 0.4,
    jellyTimer: 5,
    stun: 0,
    immune: 0,
    flash: 0, // red sting flash, seconds left
    shake: 0,
    hauled: 0, // fish banked on the last haul, for the popup
  };
}

/** Start (or restart) a run: score and nets reset, the sea refills. */
export function startRun(sea) {
  const keepBest = Math.max(sea.best, sea.score);
  const fresh = createSea((Math.random() * 1e9) >>> 0);
  Object.assign(sea, fresh);
  sea.best = keepBest;
  sea.phase = 'play';
  sea.banner = 1.6;
  for (let i = 0; i < 5; i += 1) spawnFish(sea, true);
}

function spawnFish(sea, anywhere = false) {
  const rng = sea.rng;
  // Deeper bands get likelier as the waves climb, and deep fish pay the most.
  const roll = rng();
  const deepChance = 0.2 + sea.wave * 0.02;
  const band = roll < 0.42 ? BANDS[0] : roll > 1 - deepChance ? BANDS[2] : BANDS[1];
  const dir = coinSign(rng);
  const gold = rng() < 0.055;
  const speed = range(rng, 46, 78) * (1 + (sea.wave - 1) * 0.09);
  sea.fish.push({
    x: anywhere ? range(rng, 40, VIEW.width - 40) : dir > 0 ? -30 : VIEW.width + 30,
    y: range(rng, band.top + 22, band.bottom - 22),
    vx: dir * speed * (gold ? 1.25 : 1),
    band,
    gold,
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 2.2, 3.6),
  });
}

/** Scatter a living sea for the title screen: fish across the whole width, one jelly. */
export function seedAmbient(sea, fishCount) {
  for (let i = 0; i < fishCount; i += 1) spawnFish(sea, true);
  spawnJelly(sea);
}

function spawnJelly(sea) {
  const rng = sea.rng;
  const dir = coinSign(rng);
  sea.jellies.push({
    x: dir > 0 ? -36 : VIEW.width + 36,
    y: range(rng, BANDS[1].top + 30, BANDS[2].bottom - 30),
    vx: dir * range(rng, 14, 26),
    pulse: range(rng, 0, Math.PI * 2),
    r: 24,
  });
}

function popup(sea, x, y, text, colour) {
  sea.popups.push({ x, y, text, colour, life: 1.15 });
}

function burst(sea, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    sea.bubbles.push({
      x: x + range(sea.rng, -22, 22),
      y: y + range(sea.rng, -10, 10),
      r: range(sea.rng, 2, 5.5),
      vy: range(sea.rng, 26, 60),
      life: range(sea.rng, 0.7, 1.6),
    });
  }
}

/** Fish caught this run that are riding in the net right now. */
export function netLoad(sea) {
  return sea.fish.filter((f) => f.caught).length;
}

/**
 * Advance the sea by dt seconds. input is { move: -1..1, dive: -1..1 }.
 * Returns nothing; read the state to see what happened.
 */
export function stepSea(sea, input, dt) {
  sea.time += dt;
  const rng = sea.rng;

  // Ambient bubbles from the seabed, whatever the phase.
  if (rng() < dt * 2.2) {
    sea.bubbles.push({
      x: range(rng, 20, VIEW.width - 20),
      y: VIEW.floorY - 4,
      r: range(rng, 1.6, 4),
      vy: range(rng, 18, 40),
      life: range(rng, 2, 4),
    });
  }
  stepParticles(sea, dt);
  if (sea.phase !== 'play') {
    driftCreatures(sea, dt, true);
    sea.boat.bob += dt * 1.7;
    return;
  }

  // --- the boat and the net ---
  const stunFactor = sea.stun > 0 ? 0.25 : 1;
  sea.stun = Math.max(0, sea.stun - dt);
  sea.immune = Math.max(0, sea.immune - dt);
  sea.flash = Math.max(0, sea.flash - dt);
  sea.shake = Math.max(0, sea.shake - dt);
  sea.banner = Math.max(0, sea.banner - dt);
  const boat = sea.boat;
  boat.vx = input.move * BOAT_SPEED * stunFactor;
  boat.x = clamp(boat.x + boat.vx * dt, 52, VIEW.width - 52);
  boat.bob += dt * (1.7 + Math.abs(boat.vx) / 160);

  const net = sea.net;
  const targetY = clamp(net.y + input.dive * NET_SPEED * stunFactor * dt, NET_MIN_Y, NET_MAX_Y);
  net.y = targetY;
  // The net trails the boat like it hangs from a rope: it springs after it.
  net.sway += ((boat.x - net.x) * 6 - net.sway * 4.5) * dt;
  net.x = clamp(net.x + net.sway * dt * 3.2, NET_HALF_W + 4, VIEW.width - NET_HALF_W - 4);

  // --- spawning, faster and deeper every wave ---
  sea.fishTimer -= dt;
  if (sea.fishTimer <= 0 && sea.fish.length < 15 + sea.wave * 2) {
    spawnFish(sea);
    sea.fishTimer = Math.max(0.34, 1.05 - sea.wave * 0.08) * range(rng, 0.7, 1.3);
  }
  sea.jellyTimer -= dt;
  if (sea.jellyTimer <= 0 && sea.jellies.length < 2 + sea.wave) {
    spawnJelly(sea);
    sea.jellyTimer = range(rng, 4.5, 8) / (1 + (sea.wave - 1) * 0.15);
  }

  driftCreatures(sea, dt, false);
  resolveNet(sea);

  // --- waves ---
  sea.waveClock += dt;
  if (sea.waveClock >= WAVE_SECONDS) {
    sea.waveClock = 0;
    sea.wave += 1;
    sea.banner = 1.8;
    popup(sea, VIEW.width / 2, 210, `WAVE ${sea.wave}`, '#ffe9a8');
  }

  sea.fish = sea.fish.filter((f) => !f.gone && f.x > -70 && f.x < VIEW.width + 70);
  sea.jellies = sea.jellies.filter((j) => j.x > -80 && j.x < VIEW.width + 80);
}

function driftCreatures(sea, dt, ambient) {
  for (const f of sea.fish) {
    if (f.caught) continue;
    f.x += f.vx * dt;
    f.wobble += f.wobbleSpeed * dt;
    f.y += Math.sin(f.wobble) * 7 * dt;
  }
  for (const j of sea.jellies) {
    j.x += j.vx * dt;
    j.pulse += dt * 2.4;
    j.y += Math.sin(j.pulse) * 9 * dt;
  }
  if (ambient) return;
}

function stepParticles(sea, dt) {
  for (const b of sea.bubbles) {
    b.y -= b.vy * dt;
    b.x += Math.sin(sea.time * 3 + b.r * 7) * 6 * dt;
    b.life -= dt;
  }
  sea.bubbles = sea.bubbles.filter((b) => b.life > 0 && b.y > VIEW.surfaceY + 4);
  for (const p of sea.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  sea.popups = sea.popups.filter((p) => p.life > 0);
}

/** Catches, haul bonuses and stings: everything the net touches. */
function resolveNet(sea) {
  const net = sea.net;
  let load = netLoad(sea);

  for (const f of sea.fish) {
    if (f.caught || f.gone) continue;
    if (Math.abs(f.x - net.x) < NET_HALF_W && Math.abs(f.y - net.y) < NET_HALF_H) {
      if (load >= NET_CAPACITY && !f.gold) continue; // a full net turns plain fish away
      f.caught = true;
      load += 1;
      const pts = f.gold ? GOLD_POINTS : f.band.points;
      sea.score += pts;
      popup(sea, f.x, f.y - 18, f.gold ? `+${pts} GOLD!` : `+${pts} ${f.band.name}`, f.gold ? '#ffd94d' : '#d8f7ff');
      burst(sea, f.x, f.y, 5);
      sea.onEvent?.(f.gold ? 'gold' : 'catch');
    }
  }

  // Caught fish ride in the net, stacked around its middle.
  let slot = 0;
  for (const f of sea.fish) {
    if (!f.caught) continue;
    const col = slot % 3;
    const row = Math.floor(slot / 3);
    f.x = net.x + (col - 1) * 30 + Math.sin(sea.time * 5 + slot) * 2;
    f.y = net.y + (row - 0.5) * 20;
    slot += 1;
  }

  // Surfacing with fish aboard banks the haul bonus and empties the net.
  if (net.y <= NET_MIN_Y + 2 && slot > 0) {
    const bonus = slot * HAUL_BONUS_PER_FISH;
    sea.score += bonus;
    sea.hauled = slot;
    popup(sea, net.x, VIEW.surfaceY - 14, `HAUL +${bonus}`, '#aef2b0');
    burst(sea, net.x, VIEW.surfaceY + 6, 10);
    for (const f of sea.fish) if (f.caught) f.gone = true;
    sea.onEvent?.('haul');
  }

  // A jellyfish in the net tears it: the catch is lost and a net is gone.
  if (sea.immune <= 0) {
    for (const j of sea.jellies) {
      if (Math.abs(j.x - net.x) < NET_HALF_W + 8 && Math.abs(j.y - net.y) < NET_HALF_H + 10) {
        sea.nets -= 1;
        sea.stun = 1.1;
        sea.immune = 2.2;
        sea.flash = 0.5;
        sea.shake = 0.45;
        for (const f of sea.fish) if (f.caught) f.gone = true;
        popup(sea, net.x, net.y - 34, 'STUNG! NET TORN', '#ff9db0');
        burst(sea, net.x, net.y, 12);
        sea.onEvent?.('sting');
        if (sea.nets <= 0) {
          sea.phase = 'over';
          sea.best = Math.max(sea.best, sea.score);
        }
        break;
      }
    }
  }
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
