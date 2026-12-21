// Twelve more ultimates, from a split in the earth to the whole of creation. Same (S, from, to, o) shape.

import { KIND } from './batch.js';
import { rand, pick, clamp, lerp, easeIn, easeOut, easeIO, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, pillar, focusLines } from './prims.js';
import { boom, above, lerp3, many, bez } from './skills2.js';
import { blade } from './skills4.js';
import { palette } from './palette.js';
import { sfx } from './audio.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26;
const TAU = Math.PI * 2;
const RAINBOW = [[2.8, .4, .35], [2.8, 1.2, .3], [2.6, 2.3, .4], [.5, 2.6, .8], [.4, 1.6, 2.8], [.9, .6, 2.8], [2.2, .6, 2.6]];
const fade = (t, T, out = .4) => t > T - out ? Math.max(0, (T - t) / out) : 1;

// A jagged spike of rock-light thrusting out of the floor.
function spike(S, g, h, pal, lean, dur = 1.2) {
  const tip = [g[0] + lean * h * .4, g[1] - h, g[2]];
  S.add(dur, k => {
    const up = easeOut(Math.min(1, k / .12)), f = k > .7 ? (1 - k) / .3 : 1, t = lerp3(g, tip, up);
    S.batch.strip([g, t], .55 * h / 3, pal.deep, .6 * f, [2, 0, 2, 0], KIND.ENERGY, 'end');
    S.batch.strip([g, t], .22 * h / 3, pal.hi, f, [2, 1.3, 2, 0], KIND.ENERGY, 'end');
  });
}

// ---- quake: the ground splits from the caster to the target and spikes erupt along the crack ----
export function quake(S, from, to, o) {
  const { pal, u } = o, B = S.batch, n = 14, g0 = [from[0], from[1] + .6 * u, 0];
  const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = lerp3(g0, to, t); return i && i < n ? [p[0] + rand(-.5, .5) * u, p[1] + rand(-.3, .3) * u, 0] : p; });
  S.add(2.4, (k, dt, t) => {
    const reach = Math.min(1, t / .8), m = Math.max(2, Math.ceil(reach * n) + 1), f = fade(t, 2.4, .6);
    B.strip(pts.slice(0, m), .5 * u, pal.main, .8 * f, [8, .4, 6, 0], KIND.ENERGY);
    B.strip(pts.slice(0, m), .14 * u, WHITE, f, [8, 1.5, 6, 0], KIND.ENERGY);
    S.shake(3 * f);
  });
  for (let i = 1; i <= n; i++) S.after(i / n * .8, () => {
    const p = pts[i], big = i === n;
    for (let j = 0; j < (big ? 7 : 2); j++) spike(S, [p[0] + rand(-.6, .6) * u, p[1] + rand(-.2, .2) * u, 0], (big ? rand(2.5, 4.5) : rand(.9, 2)) * u, pal, rand(-1, 1));
    burst(S, p, big ? 500 : 60, { speed: [1 * u, (big ? 9 : 4) * u], colors: [pal.deep, pal.main, pal.hi], size: [.03 * u, .09 * u], life: [.4, 1.2], drag: .95, grav: 10 * u, up: -5 * u });
    if (big) { boom(S, p, o, 1.9, i); S.rays(p[0], p[1], .7, 1.2); } else { sfx(S, 'hit', p[0]); S.shake(6); o.onImpact?.(p, i); }
  });
}

// ---- swordstorm: two dozen blades whirl round the target in a rising tornado, then stab inward ----
export function swordstorm(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, n = 24, T = 2.9;
  const sw = Array.from({ length: n }, (_, i) => ({ a: i / n * TAU, h: (i % 6) / 6, stab: 1.6 + i * .04, hit: false }));
  S.add(T, (k, dt, t) => {
    const f = fade(t, T, .3);
    B.plane([c[0], c[1] + 1 * u, 0], 4 * u * Math.min(1, t * 2), FLOOR, -t * 2, pal.hi, .5 * f, [.02], KIND.RING);
    for (const s of sw) {
      const g = easeOut(Math.min(1, t / .5)), ang = s.a + t * 3.2, r = (2.2 + s.h * 2) * u * g, y = c[1] + 1 * u - s.h * 4.5 * u * g;
      const pos = [c[0] + Math.cos(ang) * r, y, Math.sin(ang) * r];
      if (t < s.stab) {
        const tip = [pos[0] - Math.sin(ang) * 1.4 * u, pos[1] + .2 * u, pos[2] + Math.cos(ang) * 1.4 * u];
        blade(B, pos, tip, .18 * u, pal, g);
        continue;
      }
      const q = Math.min(1, (t - s.stab) / .14), head = lerp3(pos, c, easeIn(q)), dx = c[0] - pos[0], dy = c[1] - pos[1], l = Math.hypot(dx, dy) || 1;
      if (q < 1) blade(B, [head[0] - dx / l * 1.4 * u, head[1] - dy / l * 1.4 * u, head[2]], head, .18 * u, pal, 1);
      else if (!s.hit) { s.hit = true; glowFlash(S, c, 1.4 * u, pal.main, 1.2, .25); S.shake(5); o.onImpact?.(c, sw.indexOf(s)); }
    }
  });
  S.after(.1, () => sfx(S, 'whoosh', 1.4, c[0]));
  S.after(1.6 + n * .04 + .2, () => { boom(S, c, o, 2.4, n); S.rays(c[0], c[1], .9, 1.4); });
}

// ---- kaleidoscope: mirrored rings of coloured geometry turn, bloom and collapse ----
export function kaleidoscope(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, T = 3;
  const layers = [6, 8, 12, 5, 7, 10].map((n, i) => ({ n, R: (1.2 + i * .9) * u, sp: (i % 2 ? -1 : 1) * (.4 + i * .12), col: RAINBOW[(i * 2) % 7], skip: i % 2 ? 2 : 3 }));
  S.add(T, (k, dt, t) => {
    const open = easeOut(Math.min(1, t / .8)), col = t > 2.3 ? easeIn(clamp((t - 2.3) / .4, 0, 1)) : 0, f = fade(t, T, .3), pulse = 1 + Math.sin(t * 6) * .05;
    layers.forEach((L, i) => {
      const R = L.R * open * (1 - col * .95) * pulse, rot = t * L.sp + i, pts = [];
      for (let j = 0; j <= L.n; j++) { const a = rot + (j * L.skip) / L.n * TAU; pts.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, 0]); }
      B.strip(pts, .14 * u, L.col, .8 * f, [2, 1, 2, 0], KIND.ENERGY);
      for (let j = 0; j < L.n; j++) {
        const a = rot + j / L.n * TAU, p = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, 0];
        B.billboard(p, .14 * u, .14 * u, a, WHITE, .8 * f, [1.2, 1.6], KIND.SHELL);
      }
    });
    B.billboard(c, (1 + open * 2) * u, (1 + open * 2) * u, 0, pal.deep, .25 * f, [2], KIND.GLOW);
  });
  S.after(.2, () => sfx(S, 'cosmic', c[0]));
  for (let i = 0; i < 5; i++) S.after(.6 + i * .3, () => { sfx(S, 'chime', 3, c[0]); o.onImpact?.(c, i); });
  S.after(2.7, () => {
    boom(S, c, o, 2.4, 5); S.rays(c[0], c[1], 1, 1.6);
    burst(S, c, 2500, { speed: [3 * u, 16 * u], colors: RAINBOW, size: [.04 * u, .1 * u], life: [.6, 1.6], drag: .955 });
    RAINBOW.forEach((col, i) => ring(S, c, col, (3 + i) * u, .9 + i * .05, { thick: .012 }));
  });
}

// ---- bloodmoon: a crimson moon rises and rains blades of red light ----
export function bloodmoon(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, R = 2.4 * u, hi = above(c, 6 * u, R + .4 * u), T = 3.6;
  S.add(T, (k, dt, t) => {
    const rise = easeOut(Math.min(1, t / 1.1)), f = fade(t, T, .5), m = [c[0] + 2 * u, c[1] - hi * rise, -2 * u];
    B.billboard(m, R * 3.4, R * 3.4, 0, pal.deep, .45 * f * rise, [1.4], KIND.GLOW);
    B.billboard(m, R, R, 0, pal.main, 1 * f, [6, .2], KIND.SHELL);
    B.billboard([m[0] + .35 * R, m[1] - .2 * R, m[2]], R * .3, R * .3, 0, pal.deep, .35 * f, [2.4], KIND.GLOW);
    B.billboard([m[0] - .3 * R, m[1] + .35 * R, m[2]], R * .22, R * .22, 0, pal.deep, .3 * f, [2.4], KIND.GLOW);
    B.billboard(m, R * 1.04, R * 1.04, 0, pal.hi, .8 * f, [.03], KIND.RING);
  });
  S.after(.2, () => sfx(S, 'drone', 2.6, c[0]));
  for (let i = 0; i < 36; i++) S.after(1.2 + i * .035, () => {
    const g = i === 35 ? c : planePoint(c, FLOOR, rand(-4, 4) * u, rand(-2.6, 2.6) * u), s = [g[0] + 2.4 * u, g[1] - 7 * u, 0];
    S.add(.25, k => { const p = lerp3(s, g, easeIn(k)), b = lerp3(s, g, Math.max(0, easeIn(k) - .3)); S.batch.strip([b, p], .5 * u, pal.main, .7, [3, .4, 4, 0], KIND.ENERGY, 'end'); blade(S.batch, lerp3(s, g, Math.max(0, easeIn(k) - .18)), p, .22 * u, pal, 1); }, () => {
      glowFlash(S, g, .9 * u, pal.main, 1.1, .3, { tilt: FLOOR }); ring(S, g, pal.hi, 1.1 * u, .3, { tilt: FLOOR });
      if (i % 3 === 0) { S.shake(5); o.onImpact?.(g, i); }
      if (i === 35) { boom(S, c, o, 2.4, i); S.rays(c[0], c[1], .8, 1.2); }
    });
  });
}

// ---- gravity: rings of force slam down on the target again and again ----
export function gravity(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, n = 6;
  for (let i = 0; i < n; i++) S.after(i * .32, () => {
    const big = i === n - 1, R = (big ? 4.6 : 2.6 + i * .3) * u, H = 5 * u;
    S.add(.32, k => {
      const y = lerp(c[1] - H, c[1] + .6 * u, easeIn(k)), p = [c[0], y, 0];
      B.plane(p, R, FLOOR, i, pal.hi, .9, [.03], KIND.RING);
      B.plane(p, R * .7, FLOOR, -i, pal.main, .6, [.05], KIND.RING);
      B.plane(p, R, FLOOR, 0, pal.deep, .3, [2], KIND.GLOW);
    }, () => {
      const g = [c[0], c[1] + .6 * u, 0];
      ring(S, g, pal.hi, R * 1.6, .5, { tilt: FLOOR, thick: .02 });
      glowFlash(S, g, R, pal.main, 1.1, .4, { tilt: FLOOR });
      burst(S, g, big ? 1500 : 200, { speed: [2 * u, (big ? 14 : 6) * u], colors: [pal.deep, pal.main, WHITE], size: [.03 * u, .09 * u], life: [.3, 1], drag: .93, grav: 18 * u, up: -2 * u });
      S.wave(g[0], g[1], big ? 2 : .7, big ? 1.2 : .6); S.shake(big ? 40 : 12); S.flash(big ? 1.4 : .3);
      o.onImpact?.(g, i);
      if (big) { boom(S, g, o, 2.2, i); S.rays(g[0], g[1], .8, 1.3); }
    });
  });
  S.add(2, k => { B.plane([c[0], c[1] + .6 * u, 0], 5 * u, FLOOR, 0, pal.deep, .4 * Math.sin(Math.PI * k), [2.2], KIND.GLOW); });
}

// ---- lanterns: warm lanterns drift up into the sky, then fall as fire ----
export function lanterns(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, n = 26, T = 3.2;
  const L = Array.from({ length: n }, (_, i) => ({ g: planePoint(c, FLOOR, rand(-6, 6) * u, rand(-3, 3) * u), h: rand(3, 6.5) * u, born: i * .03, sw: rand(0, TAU), dive: 2 + i * .03, hit: false }));
  S.add(T, (k, dt, t) => {
    for (const l of L) {
      if (t < l.born) continue;
      const up = easeOut(Math.min(1, (t - l.born) / 1.6)), air = [l.g[0] + Math.sin(t * 1.5 + l.sw) * .4 * u, l.g[1] - l.h * up, l.g[2]];
      let p = air, a = 1;
      if (t > l.dive) { const q = Math.min(1, (t - l.dive) / .3); p = lerp3(air, c, easeIn(q)); if (q >= 1) { if (!l.hit) { l.hit = true; glowFlash(S, c, 1.2 * u, pal.main, 1.1, .3); o.onImpact?.(c, L.indexOf(l)); } continue; } a = 1.3; }
      const fl = .85 + .15 * Math.sin(t * 13 + l.sw);
      B.billboard(p, .22 * u * a, .3 * u * a, 0, pal.hi, fl, [1.3, 1.5], KIND.SHELL);
      B.billboard(p, .8 * u, .9 * u, 0, pal.main, .35 * fl, [2.2], KIND.GLOW);
      if (t > l.dive) B.strip([p, [p[0] + (p[0] - c[0]) * .15, p[1] + (p[1] - c[1]) * .15, 0]], .25 * u, pal.main, .7, [2, .8, 4, 0], KIND.ENERGY, 'start');
    }
  });
  S.after(.3, () => sfx(S, 'chime', 6, c[0]));
  S.after(2, () => sfx(S, 'whoosh', .6, c[0], false));
  S.after(2.5, () => { boom(S, c, o, 2.2, n); pillar(S, c, 1 * u, 7 * u, pal.main, { dur: 1.2, rate: 14, I: .45, u }); });
}

// ---- chakram: three spinning ring blades are thrown, circle the target twice and return ----
export function chakram(S, from, to, o) {
  const { pal, u } = o, B = S.batch, T = 2.6;
  [0, 1, 2].forEach(i => {
    const ph = i / 3 * TAU, hits = [false, false];
    S.add(T, (k, dt, t) => {
      const q = clamp((t - i * .12) / (T - .4), 0, 1);
      if (q <= 0 || q >= 1) return;
      let p;
      if (q < .25) p = bez(from, [lerp(from[0], to[0], .5), Math.min(from[1], to[1]) - 3 * u, 0], [to[0] + Math.cos(ph) * 2.4 * u, to[1] + Math.sin(ph) * 1.2 * u, 0], q / .25);
      else if (q < .8) { const a = ph + (q - .25) / .55 * TAU * 2; p = [to[0] + Math.cos(a) * 2.4 * u, to[1] + Math.sin(a) * 1.2 * u, Math.sin(a) * u]; const lap = (q - .25) / .55 * 2 | 0; if (!hits[lap] && ((q - .25) / .55 * 2) % 1 > .5) { hits[lap] = true; glowFlash(S, to, 1.2 * u, pal.main, 1.2, .25); sfx(S, 'slash', to[0]); o.onImpact?.(to, i * 2 + lap); } }
      else p = lerp3([to[0] + Math.cos(ph) * 2.4 * u, to[1] + Math.sin(ph) * 1.2 * u, 0], from, easeIO((q - .8) / .2));
      const spin = t * 22;
      B.billboard(p, .9 * u, .9 * u, spin, pal.hi, 1, [.12], KIND.RING);
      for (let j = 0; j < 6; j++) { const a = spin + j / 6 * TAU; B.strip([[p[0] + Math.cos(a) * .8 * u, p[1] + Math.sin(a) * .8 * u, 0], [p[0] + Math.cos(a + .5) * 1.2 * u, p[1] + Math.sin(a + .5) * 1.2 * u, 0]], .12 * u, WHITE, 1, [1, 1.4, 1, 0], KIND.ENERGY, 'end'); }
      B.billboard(p, .75 * u, .75 * u, spin * .5, pal.main, .9, [.08], KIND.RING);
      B.billboard(p, 1.4 * u, 1.4 * u, 0, pal.deep, .2, [2], KIND.GLOW);
    });
  });
  S.after(.05, () => sfx(S, 'whoosh', 1, from[0]));
  S.after(1.9, () => boom(S, to, o, 1.8, 6));
}

// ---- pulsar: a spinning star sweeps twin jets like a lighthouse and pulses shockwaves ----
export function pulsar(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, T = 3.2, L = 7 * u;
  S.add(T, (k, dt, t) => {
    const g = easeOut(Math.min(1, t / .5)), f = fade(t, T, .4), a = t * 2.2, tilt = .5;
    const d = [Math.cos(a) * L * g, Math.sin(a) * Math.cos(tilt) * L * .6 * g, Math.sin(a) * L * .5 * g];
    for (const s of [-1, 1]) {
      const e = [c[0] + d[0] * s, c[1] + d[1] * s - s * .5 * L * g * .3, d[2] * s];
      B.strip([c, e], 1.4 * u, pal.main, .5 * f, [6, .2, 12, 0], KIND.ENERGY, 'end');
      B.strip([c, e], .4 * u, WHITE, .9 * f, [6, 1.5, 14, 0], KIND.ENERGY, 'end');
    }
    B.billboard(c, .8 * u * g, .8 * u * g, 0, WHITE, 1.2 * f, [1.2, 1.6], KIND.SHELL);
    B.billboard(c, 2.6 * u * g, 2.6 * u * g, 0, pal.main, .5 * f, [2], KIND.GLOW);
    B.plane(c, 1.6 * u * g, 1.2, t * 4, pal.hi, .8 * f, [.05], KIND.RING);
  });
  for (let i = 0; i < 7; i++) S.after(.4 + i * .36, () => {
    const big = i === 6;
    ring(S, c, big ? WHITE : pal.hi, (big ? 9 : 4.5) * u, .6, { thick: .015 });
    S.wave(c[0], c[1], big ? 1.8 : .5, .7); S.shake(big ? 28 : 6); S.flash(big ? 1.2 : .25);
    o.onImpact?.(c, i);
    if (big) { boom(S, c, o, 2.4, i); S.rays(c[0], c[1], 1, 1.5); }
  });
}

// ---- titan: two giant hands of light sweep in from the sides and clap on the target ----
export function titan(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, W = Math.max(innerWidth * .6, 10 * u), T = 2.2, clap = 1.1;
  const hand = (side, x, a) => {
    const palm = [x, c[1] - .4 * u, 0];
    B.billboard(palm, 1.8 * u, 2.4 * u, 0, pal.deep, .3 * a, [2], KIND.GLOW);
    B.billboard(palm, .9 * u, 1.3 * u, 0, pal.main, .3 * a, [3, .3], KIND.SHELL);
    for (let i = 0; i < 4; i++) {
      const b = [palm[0] + side * .2 * u, palm[1] - (1 - i * .6) * u, 0], tip = [b[0] - side * .3 * u, b[1] - 2.4 * u + i * .25 * u, 0];
      B.strip([b, tip], .75 * u, pal.main, .7 * a, [3, .5, 3, 0], KIND.ENERGY, 'end');
      B.strip([b, tip], .22 * u, WHITE, a, [3, 1.4, 3, 0], KIND.ENERGY, 'end');
    }
    const th = [palm[0] - side * .5 * u, palm[1] + .6 * u, 0];
    B.strip([th, [th[0] - side * 1.2 * u, th[1] - 1.2 * u, 0]], .5 * u, pal.main, .8 * a, [3, .5, 3, 0], KIND.ENERGY, 'end');
  };
  S.add(T, (k, dt, t) => {
    const q = easeIn(Math.min(1, t / clap)), gap = (1 - q) * W + 1.1 * u, a = t > clap + .3 ? Math.max(0, 1 - (t - clap - .3) / .6) : Math.min(1, t * 3);
    hand(-1, c[0] - gap, a); hand(1, c[0] + gap, a);
    if (t < clap) S.shake(2 + q * 6);
  });
  S.after(.05, () => sfx(S, 'whoosh', clap, c[0]));
  S.after(clap, () => {
    S.flash(1.6); S.ca(.06); S.shake(46); S.wave(c[0], c[1], 2.2, 1.3); S.rays(c[0], c[1], 1.1, 1.6);
    focusLines(S, c, pal.hi, 8 * u, .4);
    shell(S, c, pal.main, .3 * u, 5 * u, .6, { rim: 2, core: .4, I: .8 });
    for (let i = 0; i < 3; i++) ring(S, c, i % 2 ? pal.hi : WHITE, (4 + i * 2) * u, .7 + i * .1, { tilt: i === 1 ? FLOOR : null, thick: .015 });
    burst(S, c, 2600, { speed: [3 * u, 20 * u], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .1 * u], life: [.5, 1.4], drag: .95 });
    o.onImpact?.(c, 0);
  });
}

// ---- bloom: a meadow of light flowers opens in a wave across the floor ----
export function bloom(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, T = 3.2;
  const fl = Array.from({ length: 34 }, () => { const r = Math.sqrt(Math.random()) * 6.5 * u, a = rand(0, TAU); return { g: planePoint(c, FLOOR, Math.cos(a) * r, Math.sin(a) * r), d: r / (6.5 * u), s: rand(.5, 1) * u, rot: rand(0, TAU), col: pick([pal.main, pal.hi, palette('rose').main, palette('gold').main]) }; });
  S.add(T, (k, dt, t) => {
    const f = fade(t, T, .5);
    for (const F of fl) {
      const open = easeOut(clamp((t - .2 - F.d * .9) / .5, 0, 1));
      if (open <= 0) continue;
      for (let j = 0; j < 6; j++) {
        const a = F.rot + j / 6 * TAU + t * .3, tip = planePoint(F.g, FLOOR, Math.cos(a) * F.s * open, Math.sin(a) * F.s * open);
        tip[1] -= F.s * .5 * (1 - open * .6);
        B.strip([F.g, tip], .35 * F.s / u * u, F.col, .6 * f, [2, .4, 2, 0], KIND.ENERGY, 'mid');
      }
      B.billboard(F.g, .25 * F.s, .25 * F.s, 0, WHITE, .9 * f * open, [1.2, 1.5], KIND.SHELL);
      if (open >= 1 && Math.random() < dt * 3) P.emit(F.g[0], F.g[1], F.g[2], rand(-.3, .3) * u, -rand(1, 3) * u, 0, { life: rand(.8, 1.4), size: rand(.05, .1) * u, color: F.col, drag: .98 });
    }
  });
  S.after(.2, () => sfx(S, 'chime', 8, c[0]));
  for (let i = 0; i < 4; i++) S.after(.5 + i * .3, () => o.onImpact?.(c, i));
  S.after(1.7, () => { boom(S, c, o, 2, 4); pillar(S, c, 1.1 * u, 7 * u, pal.main, { dur: 1.3, rate: 14, I: .45, u }); });
}

// ---- starlance: a giant spear of light is hurled from the caster and pierces the ground ----
export function starlance(S, from, to, o) {
  const { pal, u } = o, B = S.batch, L = 6 * u, T = 3;
  const hold = [from[0], Math.max(innerHeight * .1, from[1] - 3 * u), 0], dx = to[0] - hold[0], dy = to[1] - hold[1], l = Math.hypot(dx, dy) || 1, nx = dx / l, ny = dy / l;
  const draw = (tip, a, spin) => {
    const back = [tip[0] - nx * L, tip[1] - ny * L, tip[2]];
    B.strip([back, tip], 1.6 * u, pal.deep, .4 * a, [4, 0, 4, 0], KIND.ENERGY, 'end');
    B.strip([back, tip], .55 * u, pal.main, a, [6, .6, 6, 0], KIND.ENERGY, 'end');
    B.strip([back, tip], .16 * u, WHITE, a, [6, 1.6, 6, 0], KIND.ENERGY, 'end');
    for (let i = 0; i < 3; i++) { const p = lerp3(back, tip, .3 + i * .15); B.billboard(p, .25 * u, .7 * u, Math.atan2(ny, nx), pal.hi, .5 * a, [.08], KIND.RING); }
    void spin;
  };
  S.add(T, (k, dt, t) => {
    if (t < .9) { const g = easeOut(t / .9), tip = [hold[0] + nx * L * .5 * g, hold[1] + ny * L * .5 * g, 0]; draw(tip, g, t); S.shake(t * 3); return; }
    const q = Math.min(1, (t - .9) / .22), tip = lerp3([hold[0] + nx * L * .5, hold[1] + ny * L * .5, 0], [to[0] + nx * .8 * u, to[1] + ny * .8 * u, 0], easeIn(q));
    draw(tip, t > T - .5 ? (T - t) / .5 : 1, t);
  });
  S.after(.1, () => { sfx(S, 'shine', hold[0]); ring(S, hold, pal.hi, 2.4 * u, .5); });
  S.after(.88, () => sfx(S, 'whoosh', .25, hold[0]));
  S.after(1.12, () => {
    S.flash(1.4); S.shake(36); S.wave(to[0], to[1], 1.8, 1.2); S.rays(to[0], to[1], 1, 1.6); focusLines(S, to, pal.hi, 7 * u);
    for (let i = 0; i < 3; i++) ring(S, to, i ? pal.hi : WHITE, (3 + i * 2.2) * u, .6 + i * .15, { tilt: FLOOR, thick: .016 });
    burst(S, to, 2200, { speed: [3 * u, 16 * u], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .1 * u], life: [.5, 1.4], drag: .95, grav: 6 * u, up: -6 * u });
    o.onImpact?.(to, 0);
  });
  S.after(1.5, () => { boom(S, to, o, 2.4, 1); pillar(S, to, 1.4 * u, Math.max(7 * u, to[1] - innerHeight * .05), pal.main, { dur: 1.4, rate: 18, I: .5, u }); });
}

// ---- shinra: the grand finale — kaleidoscope, a titan's clap, gravity and a lance from heaven ----
export function shinra(S, from, at, o) {
  const { u } = o, c = at;
  kaleidoscope(S, from, c, o);
  S.after(2, () => titan(S, from, c, { ...o, pal: palette('holy') }));
  S.after(3.6, () => gravity(S, from, c, { ...o, pal: palette('violet') }));
  S.after(5.6, () => starlance(S, [c[0] + 3.5 * u, c[1] - 2.5 * u, 0], c, { ...o, pal: palette('gold') }));
  S.after(7.2, () => {
    RAINBOW.forEach((col, i) => ring(S, c, col, (5 + i * 1.6) * u, 1 + i * .08, { tilt: i % 2 ? FLOOR : null, thick: .012 }));
    burst(S, c, 3000, { speed: [4 * u, 26 * u], colors: RAINBOW.concat([WHITE]), size: [.04 * u, .1 * u], life: [.8, 2.2], drag: .96 });
    S.rays(c[0], c[1], 1.4, 2.4); S.wave(c[0], c[1], 2.4, 1.6); S.flash(1.4); S.shake(50);
    sfx(S, 'shine', c[0]);
  });
}
