// draw.js — everything the canvas paints for DEEP HAUL: the dusk sea in three
// depth bands, the trawler and its net, fish and jellyfish, and the HUD.
// The HUD anatomy never moves: NETS (lives) top left, WAVE top centre,
// SCORE top right, and a depth gauge down the right edge that shows where
// the net is and what each band pays. Every element is a system sea.js runs.

import { VIEW, BANDS, NET_HALF_W, NET_HALF_H, netLoad } from './sea.js';

const PANEL = 'rgba(5, 22, 36, 0.74)';
const PANEL_EDGE = 'rgba(190, 235, 255, 0.45)';
const INK = '#f4fbff';

export function drawSea(ctx, sea) {
  const { width, height, surfaceY, floorY } = VIEW;
  ctx.save();
  if (sea.shake > 0) {
    const s = sea.shake * 9;
    ctx.translate(Math.sin(sea.time * 61) * s, Math.cos(sea.time * 53) * s * 0.6);
  }

  drawSky(ctx, sea);
  drawWater(ctx, sea);
  drawSeabed(ctx, sea);
  drawFishSchool(ctx, sea);
  drawJellies(ctx, sea);
  drawNetAndBoat(ctx, sea);
  drawBubbles(ctx, sea);
  drawPopups(ctx, sea);

  ctx.restore();

  if (sea.flash > 0) {
    ctx.fillStyle = `rgba(255, 46, 78, ${0.28 * (sea.flash / 0.5)})`;
    ctx.fillRect(0, 0, width, height);
  }
  drawHud(ctx, sea);
  if (sea.phase === 'title') drawTitle(ctx, sea);
  if (sea.phase === 'over') drawGameOver(ctx, sea);
  if (sea.phase === 'play' && sea.banner > 0) drawWaveBanner(ctx, sea);
}

function drawSky(ctx, sea) {
  const { width, surfaceY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, surfaceY);
  sky.addColorStop(0, '#2c4a72');
  sky.addColorStop(0.62, '#c96f4a');
  sky.addColorStop(1, '#f7b267');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, surfaceY);
  // The low sun, half sunk on the horizon.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(width * 0.78, surfaceY - 16, 27, 0, Math.PI * 2);
  ctx.fill();
  // Two slow clouds, drawn as soft overlapping ellipses.
  ctx.fillStyle = 'rgba(255, 214, 170, 0.55)';
  for (const [baseX, y, scale] of [[0.16, 34, 1], [0.55, 20, 0.7]]) {
    const x = ((baseX * width + sea.time * 4 * scale) % (width + 160)) - 80;
    for (const [dx, dy, r] of [[0, 0, 26], [24, 4, 19], [-25, 5, 17]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * scale, y + dy * scale, r * scale, r * 0.42 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, sea) {
  const { width, height, surfaceY } = VIEW;
  const water = ctx.createLinearGradient(0, surfaceY, 0, height);
  water.addColorStop(0, '#1d7f96');
  water.addColorStop(0.45, '#14586f');
  water.addColorStop(1, '#082f47');
  ctx.fillStyle = water;
  ctx.fillRect(0, surfaceY, width, height - surfaceY);

  // Slanting light rays from the surface, swaying gently.
  ctx.fillStyle = 'rgba(255, 240, 190, 0.07)';
  for (let i = 0; i < 4; i += 1) {
    const x = 120 + i * 230 + Math.sin(sea.time * 0.4 + i * 1.7) * 16;
    ctx.beginPath();
    ctx.moveTo(x, surfaceY);
    ctx.lineTo(x + 52, surfaceY);
    ctx.lineTo(x + 150, 470);
    ctx.lineTo(x + 62, 470);
    ctx.closePath();
    ctx.fill();
  }

  // Band dividers with their pay labels, so the risk reads at a glance.
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  for (const band of BANDS) {
    ctx.strokeStyle = 'rgba(190, 235, 255, 0.16)';
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(0, band.top);
    ctx.lineTo(width, band.top);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(216, 247, 255, 0.5)';
    ctx.fillText(`${band.name} · ${band.points} PTS`, 12, band.top + 18);
  }

  // The bright surface line and its foam.
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 16) {
    const y = surfaceY + Math.sin(x * 0.045 + sea.time * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawSeabed(ctx, sea) {
  const { width, height, floorY } = VIEW;
  ctx.fillStyle = '#0d3a30';
  ctx.beginPath();
  ctx.moveTo(0, floorY + 12);
  for (let x = 0; x <= width; x += 32) {
    ctx.lineTo(x, floorY + 8 + Math.sin(x * 0.02 + 2) * 6);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  // Kelp strands swaying from the sand, and two rocks.
  ctx.strokeStyle = 'rgba(64, 190, 120, 0.75)';
  ctx.lineWidth = 4;
  for (const kx of [60, 150, 838, 905]) {
    ctx.beginPath();
    ctx.moveTo(kx, floorY + 12);
    ctx.quadraticCurveTo(kx + Math.sin(sea.time * 1.3 + kx) * 13, floorY - 26, kx + Math.sin(sea.time * 1.3 + kx + 1) * 20, floorY - 52);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  ctx.fillStyle = '#274b43';
  for (const [rx, ry, rr] of [[300, floorY + 22, 26], [640, floorY + 26, 19]]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fishColour(f) {
  if (f.gold) return { body: '#ffd94d', fin: '#f0a832' };
  if (f.band.name === 'SHALLOW') return { body: '#bfeef2', fin: '#5fb8c4' };
  if (f.band.name === 'MID') return { body: '#9fd0e8', fin: '#4d84b8' };
  return { body: '#c9b8f2', fin: '#7d63c4' };
}

function drawFishSchool(ctx, sea) {
  for (const f of sea.fish) {
    if (f.gone) continue;
    const dir = f.vx >= 0 ? 1 : -1;
    const wag = Math.sin(f.wobble * 3) * 0.28;
    const c = fishColour(f);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(dir, 1);
    if (f.gold) {
      ctx.shadowColor = 'rgba(255, 217, 77, 0.9)';
      ctx.shadowBlur = 16;
    }
    // Tail, wagging with the swim.
    ctx.fillStyle = c.fin;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(-24, -8 + wag * 7);
    ctx.lineTo(-24, 8 + wag * 7);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal fin.
    ctx.beginPath();
    ctx.moveTo(-3, -7);
    ctx.lineTo(4, -13);
    ctx.lineTo(8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Eye.
    ctx.fillStyle = '#0a2436';
    ctx.beginPath();
    ctx.arc(9, -2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawJellies(ctx, sea) {
  for (const j of sea.jellies) {
    const squeeze = 1 + Math.sin(j.pulse) * 0.1;
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.scale(1 / squeeze, squeeze);
    // Tentacles: four hanging sine strands.
    ctx.strokeStyle = 'rgba(255, 120, 170, 0.8)';
    ctx.lineWidth = 2.5;
    for (let t = -1.5; t <= 1.5; t += 1) {
      ctx.beginPath();
      ctx.moveTo(t * 8, 4);
      for (let s = 1; s <= 4; s += 1) {
        ctx.lineTo(t * 8 + Math.sin(j.pulse * 2 + s * 1.2 + t) * 5, 4 + s * 9);
      }
      ctx.stroke();
    }
    // The bell.
    const bell = ctx.createRadialGradient(0, -4, 3, 0, 0, j.r + 4);
    bell.addColorStop(0, 'rgba(255, 190, 220, 0.95)');
    bell.addColorStop(1, 'rgba(240, 70, 140, 0.75)');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.arc(0, 2, j.r, Math.PI, 0);
    ctx.quadraticCurveTo(j.r * 0.5, 10, 0, 6);
    ctx.quadraticCurveTo(-j.r * 0.5, 10, -j.r, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.lineWidth = 1;
}

function drawNetAndBoat(ctx, sea) {
  const { surfaceY } = VIEW;
  const boat = sea.boat;
  const net = sea.net;
  const bobY = Math.sin(boat.bob) * 3;
  const boatY = surfaceY - 12 + bobY;
  const load = netLoad(sea);

  // Wake foam behind a moving boat.
  if (Math.abs(boat.vx) > 20 && sea.phase === 'play') {
    ctx.fillStyle = 'rgba(240, 253, 255, 0.5)';
    const dir = boat.vx > 0 ? -1 : 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(boat.x + dir * (34 + i * 15), surfaceY + 3 + i, 12 - i * 3, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The rope, from the stern down to both top corners of the net.
  ctx.strokeStyle = 'rgba(240, 230, 200, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(boat.x + 18, boatY - 4);
  ctx.lineTo(net.x - NET_HALF_W + 8, net.y - NET_HALF_H);
  ctx.moveTo(boat.x + 18, boatY - 4);
  ctx.lineTo(net.x + NET_HALF_W - 8, net.y - NET_HALF_H);
  ctx.stroke();

  // The net: a mesh trapezoid that bulges as it fills.
  const bulge = 1 + load * 0.07;
  const hw = NET_HALF_W * bulge;
  const hh = NET_HALF_H * (1 + load * 0.05);
  const blink = sea.immune > 0 && Math.floor(sea.time * 9) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(190, 240, 230, 0.16)';
  ctx.strokeStyle = 'rgba(220, 250, 240, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(net.x - hw + 14, net.y - hh);
  ctx.lineTo(net.x + hw - 14, net.y - hh);
  ctx.lineTo(net.x + hw, net.y + hh);
  ctx.lineTo(net.x - hw, net.y + hh);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(220, 250, 240, 0.4)';
  // Mesh: horizontal strands following the trapezoid's taper, then verticals.
  for (let i = 1; i < 5; i += 1) {
    const t = i / 5;
    const y = net.y - hh + hh * 2 * t;
    const inset = 14 * (1 - t);
    ctx.beginPath();
    ctx.moveTo(net.x - hw + inset, y);
    ctx.lineTo(net.x + hw - inset, y);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(net.x - hw + 14 + (hw * 2 - 28) * t, net.y - hh);
    ctx.lineTo(net.x - hw + hw * 2 * t, net.y + hh);
    ctx.stroke();
  }
  ctx.restore();

  drawBoat(ctx, boat.x, boatY, sea);
  ctx.lineWidth = 1;
}

function drawBoat(ctx, x, y, sea) {
  // Hull.
  ctx.fillStyle = '#e2543e';
  ctx.beginPath();
  ctx.moveTo(x - 46, y - 8);
  ctx.lineTo(x + 46, y - 8);
  ctx.lineTo(x + 34, y + 12);
  ctx.lineTo(x - 34, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f2f21';
  ctx.fillRect(x - 46, y - 11, 92, 4);
  // Cabin and wheelhouse window.
  ctx.fillStyle = '#f6f1e3';
  ctx.fillRect(x - 26, y - 30, 30, 20);
  ctx.fillStyle = '#274b63';
  ctx.fillRect(x - 20, y - 26, 12, 10);
  // Mast with a pennant that streams with the boat's speed.
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 10);
  ctx.lineTo(x + 14, y - 44);
  ctx.stroke();
  ctx.lineWidth = 1;
  const flutter = Math.sin(sea.time * 9) * 2;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 44);
  ctx.lineTo(x + 32, y - 39 + flutter);
  ctx.lineTo(x + 14, y - 33);
  ctx.closePath();
  ctx.fill();
  // The fisher, leaning over the stern winch.
  ctx.fillStyle = '#20303c';
  ctx.beginPath();
  ctx.arc(x + 24, y - 24, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 20, y - 19, 8, 10);
}

function drawBubbles(ctx, sea) {
  ctx.strokeStyle = 'rgba(230, 250, 255, 0.65)';
  ctx.lineWidth = 1.2;
  for (const b of sea.bubbles) {
    ctx.globalAlpha = Math.min(1, b.life);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
}

function drawPopups(ctx, sea) {
  ctx.font = '800 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const p of sea.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(4, 20, 32, 0.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1;
}

/** A pocket net glyph, the lives icon: a ring with a mesh bag under it. */
function netGlyph(ctx, x, y, alive) {
  ctx.save();
  ctx.globalAlpha = alive ? 1 : 0.25;
  ctx.strokeStyle = '#aef2d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 3, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6.5, y - 1);
  ctx.lineTo(x - 3.5, y + 8);
  ctx.lineTo(x + 3.5, y + 8);
  ctx.lineTo(x + 6.5, y - 1);
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 1;
}

function drawHud(ctx, sea) {
  const { width } = VIEW;
  ctx.textBaseline = 'middle';

  // NETS (lives), top left.
  panel(ctx, 12, 10, 168, 46);
  ctx.fillStyle = INK;
  ctx.font = '800 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NETS', 26, 34);
  for (let i = 0; i < 3; i += 1) netGlyph(ctx, 92 + i * 28, 32, i < sea.nets);

  // WAVE, top centre.
  panel(ctx, width / 2 - 74, 10, 148, 46);
  ctx.textAlign = 'center';
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`WAVE ${sea.wave}`, width / 2, 34);

  // SCORE and BEST, top right.
  panel(ctx, width - 224, 10, 212, 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`SCORE ${sea.score.toLocaleString('en-US')}`, width - 26, 28);
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(216, 247, 255, 0.75)';
  ctx.fillText(`BEST ${Math.max(sea.best, sea.score).toLocaleString('en-US')}`, width - 26, 47);

  drawDepthGauge(ctx, sea);
  ctx.textBaseline = 'alphabetic';
}

function drawDepthGauge(ctx, sea) {
  const { width } = VIEW;
  const top = 150;
  const bottom = 648;
  const x = width - 20;
  // The track, split into the three bands.
  const colours = ['#5fb8c4', '#4d84b8', '#7d63c4'];
  BANDS.forEach((band, i) => {
    const y0 = top + ((band.top - 150) / (648 - 150)) * (bottom - top);
    const y1 = top + ((band.bottom - 150) / (648 - 150)) * (bottom - top);
    ctx.fillStyle = colours[i];
    ctx.fillRect(x - 4, y0, 8, y1 - y0);
  });
  // The marker rides at the net's own depth.
  const my = top + ((sea.net.y - 150) / (648 - 150)) * (bottom - top);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x - 13, my);
  ctx.lineTo(x - 4, my - 6);
  ctx.lineTo(x - 4, my + 6);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(216, 247, 255, 0.8)';
  ctx.fillText('NET', x - 16, top - 8);
}

function drawWaveBanner(ctx, sea) {
  const { width } = VIEW;
  ctx.save();
  ctx.globalAlpha = Math.min(1, sea.banner);
  ctx.font = '900 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(4, 20, 32, 0.9)';
  const y = 208;
  ctx.strokeText(`WAVE ${sea.wave}`, width / 2, y);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`WAVE ${sea.wave}`, width / 2, y);
  ctx.restore();
  ctx.lineWidth = 1;
}

function drawTitle(ctx, sea) {
  const { width, height } = VIEW;
  ctx.fillStyle = 'rgba(4, 18, 30, 0.42)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.font = '900 92px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(4, 20, 32, 0.92)';
  ctx.strokeText('DEEP HAUL', width / 2, 268);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('DEEP HAUL', width / 2, 268);
  ctx.font = '700 25px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Steer the trawler. Dive the net. Scoop the deep fish.', width / 2, 330);
  ctx.font = '700 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb3c2';
  ctx.fillText('Jellyfish tear nets — three tears and the day is done.', width / 2, 366);
  ctx.fillStyle = '#aef2b0';
  ctx.fillText('Surface a full net for the haul bonus.', width / 2, 400);
  if (Math.floor(sea.time * 1.6) % 2 === 0) {
    ctx.font = '900 27px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ENTER — CAST OFF', width / 2, 486);
  }
  ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(216, 247, 255, 0.85)';
  ctx.fillText('← → steer    ↑ ↓ dive and haul    ·    mouse works too', width / 2, 528);
}

function drawGameOver(ctx, sea) {
  const { width, height } = VIEW;
  ctx.fillStyle = 'rgba(4, 14, 24, 0.62)';
  ctx.fillRect(0, 0, width, height);
  panel(ctx, width / 2 - 235, 208, 470, 268);
  ctx.textAlign = 'center';
  ctx.font = '900 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ff8fa5';
  ctx.fillText('GAME OVER', width / 2, 268);
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`FINAL SCORE  ${sea.score.toLocaleString('en-US')}`, width / 2, 330);
  ctx.font = '700 23px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`WAVE REACHED  ${sea.wave}`, width / 2, 372);
  ctx.fillStyle = 'rgba(216, 247, 255, 0.85)';
  ctx.fillText(`BEST  ${Math.max(sea.best, sea.score).toLocaleString('en-US')}`, width / 2, 406);
  if (Math.floor(sea.time * 1.6) % 2 === 0) {
    ctx.font = '900 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#aef2b0';
    ctx.fillText('PRESS R — FISH AGAIN', width / 2, 452);
  }
}
