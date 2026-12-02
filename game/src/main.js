// main.js — boots DEEP HAUL: canvas, the fixed-step game loop, screen flow
// (title → play → game over → restart), and the ?shot= staging hook the
// screenshots are taken through. The simulation lives in sea.js, the
// painting in draw.js; this file only wires them together.

import { createSea, startRun, stepSea } from './sea.js';
import { drawSea } from './draw.js';
import { createControls } from './controls.js';
import { stageScene } from './scenes.js';
import { playEvent } from './sound.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

if (shotName) {
  // A screenshot scene: stage it, paint the one frame, and say when ready.
  const seed = Number(params.get('seed') ?? 1) >>> 0;
  const sea = stageScene(shotName, seed);
  drawSea(ctx, sea);
  window.__shotReady = true;
} else {
  const sea = createSea((Math.random() * 1e9) >>> 0);
  try {
    sea.best = Number(localStorage.getItem('deep-haul-best') ?? 0) || 0;
  } catch {
    sea.best = 0; // storage can be unavailable; the best score is a nicety
  }
  sea.onEvent = (name) => playEvent(name);
  const controls = createControls(canvas);

  let lastWave = sea.wave;
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      if (sea.phase === 'title' && controls.takeStart()) {
        playEvent('unlock');
        startRun(sea);
      } else if (sea.phase === 'over' && controls.takeRestart()) {
        playEvent('unlock');
        startRun(sea);
      }
      stepSea(sea, controls.sample(sea), STEP);
      if (sea.wave !== lastWave) {
        lastWave = sea.wave;
        playEvent('wave');
      }
      acc -= STEP;
    }
    if (sea.phase === 'over' && sea.score >= sea.best && sea.best > 0) {
      try {
        localStorage.setItem('deep-haul-best', String(sea.best));
      } catch {
        /* the best score simply does not persist */
      }
    }
    drawSea(ctx, sea);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
