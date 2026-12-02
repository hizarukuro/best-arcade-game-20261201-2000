// sound.js — small synthesized WebAudio sounds, made in code (no audio
// files): a blip for a catch, a sparkle for gold, a chime for a haul and a
// low buzz for a sting. The context only starts after a real key press or
// click, which is when browsers allow sound at all.

let ctx = null;

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  ctx = new AudioCtor();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, when = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

/** Play the sound for a sea event name: catch, gold, haul, sting, wave. */
export function playEvent(name) {
  if (!ctx && name === 'unlock') {
    ensureContext();
    return;
  }
  if (!ctx) return; // silent until the player first interacts
  if (name === 'catch') tone(520, 880, 0.11, 'square', 0.05);
  else if (name === 'gold') {
    tone(880, 1320, 0.12, 'square', 0.05);
    tone(1320, 1760, 0.14, 'square', 0.04, 0.07);
  } else if (name === 'haul') {
    tone(392, 392, 0.09, 'triangle', 0.09);
    tone(523, 523, 0.09, 'triangle', 0.09, 0.08);
    tone(659, 659, 0.16, 'triangle', 0.09, 0.16);
  } else if (name === 'sting') tone(220, 55, 0.4, 'sawtooth', 0.11);
  else if (name === 'wave') {
    tone(330, 330, 0.1, 'triangle', 0.08);
    tone(440, 440, 0.18, 'triangle', 0.08, 0.1);
  }
}
