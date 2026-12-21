// Sound effects, synthesized live with WebAudio: no files to load. Browsers keep audio locked until the
// first click or key press, so nothing plays before then. Every sound goes through one compressor and a
// shared reverb, and each kind is rate-limited so a storm of hits stays a roar, not a wall of clipping.

let ac = null, master, verb, noiseBuf;
let enabled = true, volume = .7, voices = 0;
const last = {};
const MAX_VOICES = 40;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

function build() {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return;
  ac = new AC();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .3;
  master = ac.createGain();
  master.gain.value = volume;
  master.connect(comp); comp.connect(ac.destination);
  // reverb: a generated impulse, two and a half seconds of decaying stereo noise
  const len = ac.sampleRate * 2.6, imp = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb = ac.createConvolver(); verb.buffer = imp;
  const vg = ac.createGain(); vg.gain.value = .55; verb.connect(vg); vg.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
}

if (typeof window !== 'undefined') {
  const unlock = () => { if (!ac) build(); if (ac && ac.state !== 'running') ac.resume(); };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true, passive: true });
}

export const sound = {
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  get volume() { return volume; },
  set volume(v) { volume = Math.max(0, Math.min(1, +v || 0)); if (master) master.gain.value = volume; },
  get ready() { return !!ac && ac.state === 'running'; },
};

const live = S => enabled && ac && ac.state === 'running' && !(S && S.quiet) && voices < MAX_VOICES;
const gate = (key, ms) => { const t = performance.now(); if (t - (last[key] || 0) < ms) return false; last[key] = t; return true; };
const panOf = x => x == null || typeof innerWidth === 'undefined' ? 0 : Math.max(-1, Math.min(1, (x / innerWidth * 2 - 1) * .7));

// A voice's output: gain -> pan -> master, with a reverb send.
function out(pan = 0, g = 1, wet = .3) {
  const gn = ac.createGain(); gn.gain.value = g;
  let tail = gn;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; gn.connect(p); tail = p; }
  tail.connect(master);
  if (wet > 0) { const s = ac.createGain(); s.gain.value = wet; tail.connect(s); s.connect(verb); }
  return gn;
}
const track = node => { voices++; node.onended = () => voices--; };

function env(g, t0, a, peak, dur) {
  g.gain.setValueAtTime(.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + Math.max(a + .01, dur));
}

function tone(dest, type, f0, f1, dur, { t = 0, a = .004, g = .5, detune = 0 } = {}) {
  const t0 = ac.currentTime + t, o = ac.createOscillator(), e = ac.createGain();
  o.type = type; o.detune.value = detune;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  env(e, t0, a, g, dur);
  o.connect(e); e.connect(dest);
  o.start(t0); o.stop(t0 + dur + .05); track(o);
  return o;
}

function noise(dest, dur, { t = 0, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, a = .004, g = .5 } = {}) {
  const t0 = ac.currentTime + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  env(e, t0, a, g, dur);
  s.connect(f); f.connect(e); e.connect(dest);
  s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + .05); track(s);
}

// ---------------------------------------------------------------- recipes

const R = {
  // A deep explosion; k ~ 0.5 (pop) .. 2.5 (screen-shaking).
  boom(k, x) {
    k = Math.min(2.6, Math.max(.3, k));
    const o = out(panOf(x), Math.min(1, .45 + k * .25), .35 + k * .1), d = .45 + k * .35;
    tone(o, 'sine', 110, 26, d, { g: .9 });
    tone(o, 'triangle', 70, 30, d * .8, { g: .5 });
    noise(o, d * .9, { type: 'lowpass', f0: 900 + k * 700, f1: 90, g: .7 });
    noise(o, .07, { type: 'highpass', f0: 2500, g: .25 * k, a: .001 });
    if (k > 1.6) noise(o, 1.6, { t: .05, type: 'lowpass', f0: 260, f1: 50, g: .35, a: .08 });
  },
  // Space folding inward before a blast.
  suck(x) {
    const o = out(panOf(x), .5, .4);
    noise(o, .5, { type: 'bandpass', f0: 3000, f1: 200, q: 1.5, a: .4, g: .5 });
    tone(o, 'sine', 900, 60, .5, { a: .4, g: .2 });
  },
  // A single blow landing.
  hit(x) {
    const o = out(panOf(x), .55, .15);
    noise(o, .09, { type: 'bandpass', f0: 2200, f1: 500, q: 1.2, g: .5, a: .001 });
    tone(o, 'sine', 240, 70, .16, { g: .5 });
  },
  // Lightning: a sharp crack and a rolling rumble.
  crack(x) {
    const o = out(panOf(x), .6, .45);
    noise(o, .06, { type: 'highpass', f0: 3000, g: .7, a: .001 });
    noise(o, .22, { t: .01, type: 'bandpass', f0: 5000, f1: 1200, q: .7, g: .35, a: .002 });
    noise(o, .9, { t: .03, type: 'lowpass', f0: 500, f1: 60, g: .4, a: .02 });
  },
  // A blade cutting the air, with a metallic ring.
  slash(x) {
    const o = out(panOf(x), .55, .35);
    noise(o, .17, { type: 'bandpass', f0: 7000, f1: 900, q: 2.2, g: .6, a: .003 });
    tone(o, 'sine', 2600, 2100, .5, { t: .02, g: .07 });
    tone(o, 'sine', 3900, 3300, .35, { t: .02, g: .04 });
  },
  // Air rushing past, rising or falling.
  whoosh(dur, x, up = true) {
    const o = out(panOf(x), .5, .35);
    noise(o, dur, { type: 'bandpass', f0: up ? 250 : 2600, f1: up ? 2800 : 220, q: .9, a: dur * .55, g: .55 });
  },
  // A column of fire or light roaring up.
  roar(dur, x) {
    const o = out(panOf(x), .5, .35);
    noise(o, dur, { type: 'lowpass', f0: 300, f1: 1800, a: dur * .25, g: .45 });
    noise(o, dur, { type: 'bandpass', f0: 400, f1: 3000, q: 1.5, a: dur * .3, g: .2 });
    tone(o, 'sawtooth', 55, 90, dur, { a: dur * .3, g: .06 });
  },
  // A bright, holy major chord that blooms and fades.
  shine(x) {
    const o = out(panOf(x), .5, .8), root = pick([392, 440, 523.3, 587.3]);
    [1, 1.26, 1.5, 2, 2.52].forEach((r, i) => tone(o, 'sine', root * r, root * r, 2.6, { t: i * .03, a: .08, g: .09 }));
    tone(o, 'triangle', root * 4, root * 4, 1.2, { t: .1, a: .02, g: .03 });
  },
  // Sparkling pentatonic notes.
  chime(n, x) {
    const o = out(panOf(x), .45, .75), scale = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637];
    for (let i = 0; i < n; i++) { const f = pick(scale); tone(o, 'triangle', f, f, .7, { t: i * rnd(.03, .07), a: .003, g: .12 }); tone(o, 'sine', f * 2, f * 2, .4, { t: i * .05, a: .002, g: .04 }); }
  },
  // Glass or ice breaking.
  shatter(x) {
    const o = out(panOf(x), .55, .5);
    noise(o, .3, { type: 'highpass', f0: 3500, g: .5, a: .001 });
    for (let i = 0; i < 10; i++) { const f = rnd(2200, 6000); tone(o, 'sine', f, f * .97, rnd(.15, .5), { t: rnd(0, .18), a: .001, g: .07 }); }
  },
  // A dark, low swell.
  drone(dur, x) {
    const o = out(panOf(x), .5, .6);
    tone(o, 'sawtooth', 55, 49, dur, { a: dur * .4, g: .08 });
    tone(o, 'sawtooth', 82.4, 73.4, dur, { a: dur * .4, g: .06, detune: 7 });
    tone(o, 'sine', 41, 36, dur, { a: dur * .3, g: .3 });
  },
  // A cosmic glissando with shimmer.
  cosmic(x) {
    const o = out(panOf(x), .45, .8);
    tone(o, 'sine', 300, 1600, 1.4, { a: .3, g: .12 });
    tone(o, 'sine', 450, 2400, 1.4, { a: .3, g: .06, detune: 12 });
    R.chime(5, x);
  },
  // Water rushing.
  wash(x) {
    const o = out(panOf(x), .5, .45);
    noise(o, 1.4, { type: 'lowpass', f0: 400, f1: 2500, a: .5, g: .5 });
    noise(o, 1.2, { t: .2, type: 'bandpass', f0: 1800, f1: 600, q: .6, a: .3, g: .25 });
  },
  // The earth groaning.
  rumble(dur, x) {
    const o = out(panOf(x), .6, .3);
    noise(o, dur, { type: 'lowpass', f0: 180, f1: 60, a: dur * .3, g: .8 });
    tone(o, 'sine', 38, 30, dur, { a: dur * .3, g: .4 });
  },
  // A charge that fizzled out.
  fizzle(x) {
    const o = out(panOf(x), .4, .2);
    tone(o, 'square', 520, 90, .28, { g: .05 });
    noise(o, .2, { type: 'bandpass', f0: 1200, f1: 300, g: .15 });
  },
  // The cut-in: taiko hits, a rush of air, a minor brass chord and a final shing.
  cutin(grand) {
    const o = out(0, .9, .5);
    tone(o, 'sine', 150, 48, .55, { g: 1 }); noise(o, .05, { type: 'lowpass', f0: 2000, g: .5, a: .001 });
    tone(o, 'sine', 150, 48, .5, { t: .16, g: .8 });
    if (grand) tone(o, 'sine', 150, 40, .7, { t: .32, g: 1 });
    noise(o, .8, { type: 'bandpass', f0: 300, f1: 3500, q: .8, a: .6, g: .4 });
    const root = grand ? 110 : pick([110, 123.5, 130.8]);
    for (const r of [1, 1.19, 1.5, 2]) for (const dt of [-8, 8]) tone(o, 'sawtooth', root * r, root * r, 1.5, { t: .05, a: .25, g: .035, detune: dt });
    R.slash(null);
    setTimeout(() => live() && R.slash(null), 780);
  },
};

// Play a recipe by name. S may be null; when S.quiet is set the call is silent. Rate limited per name.
export function sfx(S, name, ...args) {
  if (!live(S) || !R[name]) return;
  const ms = { hit: 45, crack: 55, slash: 70, boom: 70, chime: 90, shine: 250, roar: 150, whoosh: 90, shatter: 120, suck: 200 }[name] ?? 60;
  if (!gate(name, ms)) return;
  R[name](...args);
}

// A rising hum for a charge in progress. set(level 0..1) while holding; stop() on release.
export function chargeHum(S, x) {
  if (!live(S)) return null;
  const t0 = ac.currentTime, o = out(panOf(x), 1, .3);
  const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  a.type = 'sawtooth'; b.type = 'sine'; b.detune.value = 5; f.type = 'lowpass'; f.Q.value = 6;
  lfo.frequency.value = 6; lg.gain.value = .02; lfo.connect(lg); lg.connect(g.gain);
  g.gain.setValueAtTime(.0001, t0);
  a.connect(f); b.connect(f); f.connect(g); g.connect(o);
  for (const n of [a, b, lfo]) n.start(t0);
  voices++;
  let done = false;
  return {
    set(level) {
      if (done) return;
      const t = ac.currentTime, k = Math.max(0, Math.min(1, level));
      a.frequency.setTargetAtTime(70 + k * 260, t, .05); b.frequency.setTargetAtTime(140 + k * 520, t, .05);
      f.frequency.setTargetAtTime(300 + k * 3200, t, .05); g.gain.setTargetAtTime(.02 + k * .11, t, .05);
      lfo.frequency.setTargetAtTime(5 + k * 18, t, .05);
    },
    stop() {
      if (done) return;
      done = true; voices--;
      const t = ac.currentTime;
      g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .04);
      for (const n of [a, b, lfo]) n.stop(t + .25);
    },
  };
}
