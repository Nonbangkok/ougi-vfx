// Twelve more ultimates, ending in the move this library is named after. Same (S, from, to, o) shape.

import { KIND } from './batch.js';
import { rand, pick, clamp, lerp, easeIn, easeOut, easeIO, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, pillar, focusLines } from './prims.js';
import { MagicCircle } from './circle.js';
import { boom, circleAt, above, lerp3, many, bez } from './skills2.js';
import { blade } from './skills4.js';
import { palette } from './palette.js';
import { sprite } from './sprites.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26;
const TAU = Math.PI * 2;
const RAINBOW = [[2.8, .4, .35], [2.8, 1.2, .3], [2.6, 2.3, .4], [.5, 2.6, .8], [.4, 1.6, 2.8], [.9, .6, 2.8], [2.2, .6, 2.6]];
const fade = (t, T, out = .4) => t > T - out ? Math.max(0, (T - t) / out) : 1;

// ---- crescent: three moon-shaped slashes fly in, then one huge one ----
export function crescent(S, from, to, o) {
  const { pal, u } = o, B = S.batch;
  const one = (i, big) => S.after(i * .22, () => {
    const R = (big ? 3.2 : 2.4) * u, tilt = big ? 0 : (i % 2 ? .45 : -.45), T = big ? .45 : .42, hist = [];
    S.add(T, k => {
      const e = easeIn(k) * .5 + k * .5, p = lerp3(from, to, e), dx = to[0] - from[0], dy = to[1] - from[1], ang = Math.atan2(dy, dx);
      hist.unshift(p); if (hist.length > 6) hist.pop();
      hist.forEach((q, j) => {
        const pts = [], a = 1 - j / 6;
        for (let s = 0; s <= 14; s++) { const t = (s / 14 - .5) * 2.2, aa = ang + t + tilt; pts.push([q[0] - Math.cos(ang) * R * .6 + Math.cos(aa) * R, q[1] - Math.sin(ang) * R * .6 + Math.sin(aa) * R, 0]); }
        B.strip(pts, R * .45 * a, pal.main, .75 * a, [4, .4, 6, 0], KIND.ENERGY, 'mid');
        if (j === 0) B.strip(pts, R * .14, WHITE, 1, [4, 1.6, 6, 0], KIND.ENERGY, 'mid');
      });
    }, () => {
      if (big) {
        boom(S, to, o, 2.4, i); focusLines(S, to, pal.hi, 7 * u); S.rays(to[0], to[1], 1, 1.4);
        const a = Math.atan2(to[1] - from[1], to[0] - from[0]) + Math.PI / 2, L = Math.hypot(innerWidth, innerHeight);
        S.add(.6, k => {
          const w = (1 - k) * (k < .1 ? k / .1 : 1), d = [Math.cos(a) * L, Math.sin(a) * L];
          B.strip([[to[0] - d[0], to[1] - d[1], 0], [to[0] + d[0], to[1] + d[1], 0]], .5 * u * w, pal.hi, w, [2, 1.5, 4, 0], KIND.ENERGY, 'mid');
        });
      } else {
        glowFlash(S, to, 1.6 * u, pal.main, 1.3, .3); ring(S, to, pal.hi, 2 * u, .35, { tilt: tilt + .5 });
        burst(S, to, 200, { speed: [2 * u, 8 * u], colors: [WHITE, pal.main], size: [.03 * u, .08 * u], life: [.2, .6], drag: .93 });
        S.flash(.4); S.shake(10); o.onImpact?.(to, i);
      }
    });
  });
  for (let i = 0; i < 3; i++) one(i, false);
  one(3.6, true);
}

// ---- abyss: tentacles of shadow-light rise from a portal and crush the target ----
export function abyss(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, g = [c[0], c[1] + 1.4 * u, 0], T = 3.4;
  const arms = Array.from({ length: 9 }, (_, i) => ({ a: i / 9 * TAU, ph: rand(0, TAU), r: rand(2.6, 3.6) * u, h: rand(4.5, 6.5) * u }));
  S.add(T, (k, dt) => {
    const t = k * T, rise = easeOut(clamp(t / .9, 0, 1)), coil = easeIO(clamp((t - 1.1) / .7, 0, 1)), back = t > 2.6 ? easeIn((t - 2.6) / .6) : 0, f = fade(t, T, .4);
    B.plane(g, 4.6 * u * Math.min(1, t * 3), FLOOR, t * .5, pal.deep, .7 * f, [2], KIND.GLOW);
    B.plane(g, 4 * u * Math.min(1, t * 3), FLOOR, -t, pal.hi, .6 * f, [.02], KIND.RING);
    B.plane(g, 2.6 * u * Math.min(1, t * 3), FLOOR, t * 1.4, pal.main, .5 * f, [.03], KIND.RING);
    for (const A of arms) {
      const base = planePoint(g, FLOOR, Math.cos(A.a) * A.r, Math.sin(A.a) * A.r), pts = [], len = rise * (1 - back);
      for (let j = 0; j <= 16; j++) {
        const s = j / 16 * len, wig = Math.sin(t * 5 + A.ph + s * 6) * .5 * u * (1 - coil);
        const free = [base[0] + wig, base[1] - s * A.h, base[2]];
        const ang = A.a + s * 5 + t * 3, wrap = [c[0] + Math.cos(ang) * (1.6 - s * .8) * u, c[1] + (s - .6) * 2 * u, Math.sin(ang) * (1.6 - s * .8) * u];
        pts.push(lerp3(free, wrap, coil * s));
      }
      B.strip(pts, 1 * u, pal.deep, .5 * f, [5, 0, 4, 0], KIND.ENERGY, 'end');
      B.strip(pts, .45 * u, pal.main, .9 * f, [6, .5, 5, 0], KIND.ENERGY, 'end');
      B.strip(pts, .12 * u, pal.hi, f, [6, 1.4, 5, 0], KIND.ENERGY, 'end');
    }
    if (t > 1.8 && t < 2.6) S.shake(4);
  });
  S.after(.4, () => { S.wave(g[0], g[1], .8, .8); S.flash(.6); });
  for (let i = 0; i < 4; i++) S.after(1.9 + i * .16, () => { glowFlash(S, c, 2 * u, pal.main, 1.2, .3); S.shake(9); o.onImpact?.(c, i); });
  S.after(2.6, () => { boom(S, c, o, 2.4, 4); focusLines(S, c, pal.hi, 6 * u); S.rays(c[0], c[1], .9, 1.4); });
}

// ---- blizzard: a whirling snowstorm, then the target freezes into a crystal and shatters ----
export function blizzard(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, star = sprite(S, 'star');
  const bands = Array.from({ length: 8 }, () => ({ y: rand(-3, 2) * u, r: rand(2.5, 5) * u, ph: rand(0, TAU), sp: rand(2, 4) }));
  S.add(2.3, (k, dt) => {
    const t = k * 2.3, f = Math.min(1, t * 2) * (t > 1.9 ? (2.3 - t) / .4 : 1);
    for (const b of bands) {
      b.ph += dt * b.sp;
      const pts = [];
      for (let j = 0; j <= 12; j++) { const a = b.ph - j * .12; pts.push([c[0] + Math.cos(a) * b.r, c[1] + b.y + Math.sin(a) * b.r * .25, Math.sin(a) * b.r]); }
      B.strip(pts, .3 * u, pal.hi, .5 * f, [3, .8, 5, 0], KIND.ENERGY, 'start');
    }
    for (let i = 0; i < many(S, dt * 900 * f); i++) {
      const a = rand(0, TAU), r = rand(1, 6) * u, x = Math.cos(a), z = Math.sin(a);
      P.emit(c[0] + x * r, c[1] + rand(-4, 2) * u, z * r, -z * r * 2.2, rand(.5, 2) * u, x * r * 2.2, { life: rand(.4, .9), size: rand(.03, .08) * u, color: pick([WHITE, pal.hi]), drag: .97 });
    }
    S.shake(2 * f);
  });
  for (let i = 0; i < 6; i++) S.after(.5 + i * .25, () => o.onImpact?.(c, i));
  // the crystal
  S.after(2.1, () => S.add(1.4, (k, dt, t) => {
    if (t < .2) return;
    const g = easeOut(Math.min(1, (t - .2) / .5)), f = t > 1.1 ? 0 : 1;
    if (!f) return;
    const H = 3.6 * u * g, W = 1.6 * u * g, top = [c[0], c[1] - H, 0], bot = [c[0], c[1] + H * .4, 0];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + t * .3, p = [c[0] + Math.cos(a) * W, c[1] - H * .25, Math.sin(a) * W];
      B.strip([top, p, bot], .1 * u, pal.hi, .9, [1, 1.4, 1, 0], KIND.ENERGY);
    }
    B.billboard([c[0], c[1] - H * .3, 0], W * 1.4, H, 0, pal.main, .45, [2], KIND.GLOW);
    B.billboard(top, .8 * u, .8 * u, t * 2, WHITE, .9, [], KIND.SPRITE, star);
  }));
  S.after(2.3 + .2, () => { S.flash(.5); S.wave(c[0], c[1], -.6, .5); });
  S.after(2.3 + 1.1, () => {
    S.flash(1.6); S.ca(.05); S.shake(30); S.wave(c[0], c[1], 1.6, 1.1); S.rays(c[0], c[1], 1, 1.4);
    for (let i = 0; i < 50; i++) {
      const a = rand(0, TAU), p = [c[0] + rand(-1, 1) * u, c[1] - rand(0, 3) * u, 0], v = rand(5, 16) * u, len = rand(.25, .7) * u, spin = rand(-9, 9), ph = rand(0, TAU);
      S.add(rand(.7, 1.3), k => {
        const d = v * easeOut(k) * .3, q = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d + k * k * 4 * u, 0], b = ph + spin * k;
        B.strip([[q[0] - Math.cos(b) * len, q[1] - Math.sin(b) * len, 0], [q[0] + Math.cos(b) * len, q[1] + Math.sin(b) * len, 0]], .3 * u, pal.hi, 1 - k, [1, 1.4, 1, 0], KIND.ENERGY, 'mid');
      });
    }
    boom(S, c, o, 2.2, 6); focusLines(S, c, pal.hi, 6 * u);
  });
}

// ---- rainbow: a rainbow bridge arcs from the caster to the target and stars ride it down ----
export function rainbow(S, from, to, o) {
  const { u } = o, B = S.batch, star = sprite(S, 'star'), top = innerHeight * .06, T = 2.8;
  const ctl = [(from[0] + to[0]) / 2, Math.max(top, Math.min(from[1], to[1]) - 6 * u), 0];
  const path = (s, off) => { const p = bez(from, ctl, to, s); return [p[0], p[1] - off, p[2]]; };
  S.add(T, (k, dt) => {
    const t = k * T, draw = easeOut(Math.min(1, t / .8)), f = fade(t, T, .6);
    RAINBOW.forEach((col, i) => {
      const pts = [];
      for (let j = 0; j <= 24; j++) pts.push(path(j / 24 * draw, (i - 3) * .32 * u * Math.sin(Math.PI * j / 24)));
      B.strip(pts, .4 * u, col, .55 * f, [3, .4, 3, 0], KIND.ENERGY);
    });
    if (t > .5 && t < 2) for (let n = 0; n < 6; n++) {
      const s = ((t - .5) * .9 + n / 6) % 1, p = path(s, 0), sz = (.5 + .3 * Math.sin(t * 9 + n)) * u;
      B.billboard(p, sz, sz, t * 3 + n, WHITE, .9, [], KIND.SPRITE, star);
    }
  });
  for (let i = 0; i < 7; i++) S.after(.7 + i * .17, () => {
    const g = planePoint(to, FLOOR, rand(-1.4, 1.4) * u, rand(-1, 1) * u), col = RAINBOW[i];
    glowFlash(S, g, 1.4 * u, col, 1.2, .35); ring(S, g, col, 1.8 * u, .4, { tilt: FLOOR });
    burst(S, g, 120, { speed: [1 * u, 6 * u], colors: [col, WHITE], size: [.03 * u, .07 * u], life: [.3, .8], drag: .93, grav: 4 * u, up: -3 * u });
    S.shake(6); o.onImpact?.(g, i);
  });
  S.after(2, () => {
    boom(S, to, o, 2, 7);
    RAINBOW.forEach((col, i) => ring(S, to, col, (2.5 + i * .8) * u, .9, { tilt: FLOOR, thick: .014 }));
    burst(S, to, 1500, { speed: [3 * u, 13 * u], colors: RAINBOW, size: [.04 * u, .1 * u], life: [.6, 1.5], drag: .95, grav: 2 * u });
  });
}

// ---- nebula: clouds of coloured gas swirl, stars are born, then it all collapses ----
export function nebula(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, star = sprite(S, 'star'), T = 3.4;
  const cols = [pal.main, palette('rose').main, palette('cyan').main, palette('violet').main, pal.hi];
  const clouds = Array.from({ length: 14 }, (_, i) => ({ col: cols[i % cols.length], r: rand(1.5, 5) * u, a: rand(0, TAU), s: rand(1.6, 3.4) * u, sp: rand(.2, .6) * (Math.random() < .5 ? -1 : 1) }));
  const stars = Array.from({ length: 30 }, () => ({ x: rand(-5, 5) * u, y: rand(-3.5, 2.5) * u, b: rand(.3, 2.2), s: rand(.25, .6) * u }));
  S.add(T, (k, dt) => {
    const t = k * T, grow = easeOut(Math.min(1, t / 1)), col = t > 2.2 ? easeIn(clamp((t - 2.2) / .5, 0, 1)) : 0, f = fade(t, T, .3);
    for (const C of clouds) {
      C.a += dt * C.sp * (1 + col * 6);
      const r = C.r * (1 - col), p = [c[0] + Math.cos(C.a) * r, c[1] + Math.sin(C.a) * r * .55, 0];
      B.billboard(p, C.s * grow * (1 - col * .7), C.s * grow * .8 * (1 - col * .7), C.a, C.col, .22 * f, [1.6], KIND.GLOW);
    }
    for (const s of stars) {
      if (t < s.b) continue;
      const g = Math.min(1, (t - s.b) / .2), p = [c[0] + s.x * (1 - col), c[1] + s.y * (1 - col), 0], tw = .7 + .3 * Math.sin(t * 8 + s.x);
      B.billboard(p, s.s * g * tw, s.s * g * tw, t, WHITE, .8 * f, [], KIND.SPRITE, star);
    }
    S.shake(1 + col * 5);
  });
  S.after(2.75, () => {
    boom(S, c, o, 2.4, 0); S.rays(c[0], c[1], 1.1, 1.6); focusLines(S, c, pal.hi, 7 * u);
    shell(S, c, pal.main, .4 * u, 7 * u, 1.1, { rim: 2.4, I: .6 });
    burst(S, c, 2400, { speed: [3 * u, 18 * u], colors: cols.concat([WHITE]), size: [.04 * u, .1 * u], life: [.6, 1.8], drag: .955 });
  });
}

// ---- satellite: a targeting reticle locks on, then a beam falls from orbit ----
export function satellite(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, sky = [c[0], Math.min(-40, c[1] - innerHeight), 0], T = 1.3;
  S.add(T, (k, dt) => {
    const t = k * T, lock = easeIO(Math.min(1, t / 1.1));
    for (let i = 0; i < 3; i++) B.billboard(c, (4.5 - i * 1.1 - lock * (2.4 - i * .5)) * u, (4.5 - i * 1.1 - lock * (2.4 - i * .5)) * u, 0, i === 1 ? pal.hi : pal.main, .8, [.02 + i * .01], KIND.RING);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + t * (1 - lock) * 4, r0 = (3.2 - lock * 1.4) * u, r1 = r0 + 1.4 * u;
      B.strip([[c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0, 0], [c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1, 0]], .12 * u, pal.hi, 1, [1, 1.2, 1, 0], KIND.ENERGY);
    }
    if (t > .5) B.strip([sky, c], .05 * u * (1 + Math.sin(t * 40)), pal.main, .7, [1, 1, 1, 0], KIND.ENERGY);
    if (t > 1.05 && Math.sin(t * 50) > 0) B.billboard(c, 1.3 * u, 1.3 * u, 0, WHITE, 1, [.05], KIND.RING);
  }, () => {
    S.flash(1.8); S.ca(.05); S.shake(30); S.wave(c[0], c[1], 1.6, 1.1); S.rays(c[0], c[1], 1, 1.8);
    let hitT = 0, tick = 0;
    S.add(1.4, (k, dt) => {
      const w = Math.min(1, k * 14) * (k > .8 ? (1 - k) / .2 : 1) * (1 + Math.sin(S.time * 70) * .06);
      B.strip([sky, c], 3.6 * u * w, pal.deep, .45, [6, 0, 14, 0], KIND.ENERGY);
      B.strip([sky, c], 1.8 * u * w, pal.main, .75, [8, .3, 18, 0], KIND.ENERGY);
      B.strip([sky, c], .6 * u * w, WHITE, 1, [8, 1.6, 22, 0], KIND.ENERGY);
      B.plane(c, (2 + k * 4) * u, FLOOR, S.time, pal.main, .6 * w, [2.2], KIND.GLOW);
      B.plane(c, (2.4 + k * 5) * u, FLOOR, 0, pal.hi, .8 * w, [.02], KIND.RING);
      for (let i = 0; i < many(S, 40 * dt * 60 * w); i++) {
        const a = rand(0, TAU), s = rand(4, 14) * u;
        P.emit(c[0], c[1], 0, Math.cos(a) * s, -rand(2, 10) * u, Math.sin(a) * s, { life: rand(.4, 1), size: rand(.04, .12) * u, color: pick([WHITE, pal.main, pal.hi]), drag: .95, grav: 9 * u });
      }
      S.shake(10 * w);
      if ((hitT += dt) > .2) { hitT = 0; ring(S, c, pal.hi, 4 * u, .5, { tilt: FLOOR }); o.onImpact?.(c, tick++); }
    }, () => boom(S, c, o, 2.4, tick));
  });
}

// ---- cage: bars of light slam down around the target, then the cage implodes ----
export function cage(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, n = 12, R = 2.6 * u, H = 5 * u, T = 3;
  const bars = Array.from({ length: n }, (_, i) => ({ a: i / n * TAU, at: .1 + i * .06, hit: false }));
  S.add(T, (k, dt) => {
    const t = k * T, squeeze = t > 2 ? easeIn(clamp((t - 2) / .5, 0, 1)) : 0, f = t > 2.5 ? 0 : 1, rr = R * (1 - squeeze * .95);
    if (!f) return;
    for (const b of bars) {
      if (t < b.at) continue;
      const d = easeIn(Math.min(1, (t - b.at) / .25)), x = Math.cos(b.a + t * .4) * rr, z = Math.sin(b.a + t * .4) * rr;
      const bot = [c[0] + x, c[1] + 1.2 * u - (1 - d) * H * 1.5, z], top = [bot[0], bot[1] - H, z];
      B.strip([top, bot], .5 * u, pal.main, .7, [3, .4, 4, 0], KIND.ENERGY, 'mid');
      B.strip([top, bot], .14 * u, WHITE, 1, [3, 1.5, 4, 0], KIND.ENERGY, 'mid');
      if (d >= 1 && !b.hit) { b.hit = true; glowFlash(S, bot, .9 * u, pal.main, 1.2, .3, { tilt: FLOOR }); S.shake(4); S.flash(.2); }
    }
    const lit = Math.min(1, t / .9);
    B.plane([c[0], c[1] + 1.2 * u, 0], rr * 1.15, FLOOR, t, pal.hi, .8 * lit, [.025], KIND.RING);
    B.plane([c[0], c[1] + 1.2 * u - H, 0], rr * 1.15, FLOOR, -t, pal.hi, .8 * lit, [.025], KIND.RING);
    B.billboard([c[0], c[1] - H * .4, 0], rr * 1.2, H * .7, 0, pal.deep, .25 * lit, [2], KIND.GLOW);
    if (squeeze > 0) S.shake(4 + squeeze * 8);
  });
  for (let i = 0; i < 3; i++) S.after(1.1 + i * .3, () => o.onImpact?.(c, i));
  S.after(2.5, () => {
    boom(S, c, o, 2.4, 3); S.rays(c[0], c[1], 1, 1.5); focusLines(S, c, pal.hi, 6 * u);
    pillar(S, c, 1.3 * u, Math.max(7 * u, c[1] - innerHeight * .05), pal.main, { dur: 1.4, rate: 16, I: .5, u });
  });
}

// ---- foxfire: nine spirit flames gather round the caster and dart in one by one ----
export function foxfire(S, from, to, o) {
  const { pal, u } = o, B = S.batch, P = S.particles, n = 9;
  const wisps = Array.from({ length: n }, (_, i) => ({ a: Math.PI + (i / (n - 1) - .5) * 2.6, go: 1 + i * .14, done: false, side: Math.random() < .5 ? -1 : 1 }));
  const T = 1 + n * .14 + .5;
  S.add(T, (k, dt) => {
    const t = k * T;
    wisps.forEach((w, i) => {
      const home = [from[0] + Math.cos(w.a + Math.PI / 2) * 2.6 * u, from[1] - Math.abs(Math.sin(w.a + Math.PI / 2)) * 2.2 * u - .5 * u, 0];
      let p;
      if (t < w.go) { const g = easeOut(Math.min(1, (t - i * .05) / .4)); if (g <= 0) return; p = lerp3(from, home, g); p[1] += Math.sin(t * 6 + i) * .15 * u; }
      else {
        const q = Math.min(1, (t - w.go) / .4), ctl = [(home[0] + to[0]) / 2 + w.side * 3 * u, Math.min(home[1], to[1]) - 3 * u, 0];
        p = bez(home, ctl, to, easeIn(q));
        if (q >= 1) {
          if (!w.done) { w.done = true; glowFlash(S, to, 1.5 * u, pal.main, 1.3, .3); burst(S, to, 150, { speed: [1 * u, 7 * u], colors: [WHITE, pal.main, pal.hi], size: [.03 * u, .08 * u], life: [.3, .8], drag: .93, grav: -3 * u }); S.shake(7); S.flash(.3); o.onImpact?.(to, i); }
          return;
        }
      }
      const fl = 1 + Math.sin(t * 23 + i * 3) * .15;
      B.billboard(p, .26 * u * fl, .36 * u * fl, 0, pal.main, 1, [1.2, 1.6], KIND.SHELL);
      B.billboard(p, .9 * u, 1.1 * u, 0, pal.main, .3, [2.2], KIND.GLOW);
      for (let j = 0; j < many(S, 3 * dt * 60); j++) P.emit(p[0] + rand(-.2, .2) * u, p[1], 0, rand(-.3, .3) * u, -rand(1, 3) * u, 0, { life: rand(.3, .6), size: rand(.06, .14) * u, color: pick([pal.main, pal.hi, pal.deep]), drag: .94, grav: -2 * u });
    });
  });
  S.after(1 + n * .14 + .45, () => { boom(S, to, o, 2.2, n); focusLines(S, to, pal.hi, 6 * u); pillar(S, to, 1 * u, 7 * u, pal.main, { dur: 1.3, rate: 14, I: .45, u }); });
}

// ---- sunfall: a sun is born above the target and slowly falls onto it ----
export function sunfall(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, R = 1.8 * u, hi = above(c, 6 * u, R + .6 * u), T = 2.4;
  S.add(T, (k, dt) => {
    const t = k * T, born = easeOut(Math.min(1, t / .6)), drop = easeIn(clamp((t - .9) / 1.5, 0, 1)), p = [c[0], c[1] - hi * (1 - drop), 0], r = R * born * (1 + drop * .3);
    B.billboard(p, r * 3.2, r * 3.2, 0, pal.deep, .45, [1.6], KIND.GLOW);
    B.billboard(p, r, r, 0, pal.hi, 1.2, [1.4, 1.6], KIND.SHELL);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + t * .6, l = (.6 + .4 * Math.sin(t * 7 + i * 2.1)) * r;
      B.strip([[p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 0], [p[0] + Math.cos(a) * (r + l), p[1] + Math.sin(a) * (r + l), 0]], .35 * u, pal.main, .55, [3, .6, 4, 0], KIND.ENERGY, 'end');
    }
    B.plane(c, (1.5 + drop * 5) * u, FLOOR, 0, pal.main, .55 * born * (.3 + drop), [2.2], KIND.GLOW);
    for (let i = 0; i < many(S, 10 * dt * 60 * born); i++) {
      const a = rand(0, TAU);
      P.emit(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 0, Math.cos(a) * rand(1, 4) * u, Math.sin(a) * rand(1, 4) * u, 0, { life: rand(.3, .7), size: rand(.05, .12) * u, color: pick(pal.sparks), drag: .93 });
    }
    S.shake(1 + drop * 10);
  }, () => {
    S.flash(1.8); S.ca(.06); S.shake(48); S.wave(c[0], c[1], 2.2, 1.4); S.rays(c[0], c[1], 1.3, 2.2); focusLines(S, c, pal.hi, 8 * u, .4);
    S.after(.2, () => S.wave(c[0], c[1], 1.2, 1.2));
    shell(S, c, pal.hi, .5 * u, 4 * u, .5, { rim: 1.5, core: .6, I: .9 });
    shell(S, c, pal.main, .6 * u, 11 * u, 1.4, { rim: 2.6, I: .6 });
    for (let i = 0; i < 4; i++) ring(S, c, i % 2 ? pal.hi : pal.main, (5 + i * 2.4) * u, 1 + i * .15, { tilt: FLOOR, thick: .014 });
    pillar(S, c, 2.2 * u, Math.max(8 * u, c[1] - innerHeight * .04), pal.main, { dur: 1.8, rate: 22, I: .5, u });
    burst(S, c, 3500, { speed: [4 * u, 22 * u], colors: pal.sparks.concat([WHITE]), size: [.04 * u, .11 * u], life: [.6, 1.8], drag: .955, grav: 4 * u, up: -6 * u });
    o.onImpact?.(c, 0);
  });
}

// ---- sanctuary: a vast circle spreads under the target, pillars rise, light descends ----
export function sanctuary(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, R = 7 * u, plus = sprite(S, 'plus'), T = 3.6;
  const mc = new MagicCircle(S, Math.random() * 1e9 | 0, { res: 1024 }), rev = [0, 0, 0, 0], rot = [0, 1, 2, 3];
  S.add(T, (k, dt) => {
    const t = k * T, f = fade(t, T, .5);
    for (let i = 0; i < 4; i++) { rev[i] = clamp(t * 1.6 - i * .2, 0, 1); rot[i] += dt * (i % 2 ? -.25 : .18); }
    mc.draw(c, R, { tilt: FLOOR, reveal: rev, rot, color: pal.main, I: .8 * f });
    B.plane(c, R * 1.1, FLOOR, 0, pal.deep, .3 * f * Math.min(1, t), [2.2], KIND.GLOW);
    if (t > 1) for (let i = 0; i < 2; i++) {
      const a = rand(0, TAU), r = rand(.2, 1) * R, p = planePoint(c, FLOOR, Math.cos(a) * r, Math.sin(a) * r), sz = rand(.15, .3) * u, life = rand(1, 1.8);
      S.add(life, q => B.billboard([p[0], p[1] - q * 3 * u, p[2]], sz, sz, 0, pal.hi, Math.sin(Math.PI * q) * .8, [], KIND.SPRITE, plus));
    }
  }, () => mc.dispose());
  for (let i = 0; i < 6; i++) S.after(.9 + i * .1, () => {
    const a = i / 6 * TAU, g = planePoint(c, FLOOR, Math.cos(a) * R * .85, Math.sin(a) * R * .85);
    pillar(S, g, .6 * u, Math.max(6 * u, g[1] - innerHeight * .04), pal.main, { dur: 2.4 - i * .1, rate: 7, I: .45, u });
    glowFlash(S, g, 1.3 * u, pal.main, 1.1, .4, { tilt: FLOOR }); S.flash(.3); S.shake(6);
  });
  S.after(2.3, () => {
    const sky = [c[0], Math.min(-40, c[1] - innerHeight), 0];
    S.add(.9, k => {
      const w = Math.min(1, k * 8) * (1 - easeIn(k));
      B.strip([sky, c], 3 * u * w, pal.main, .6, [6, .3, 10, 0], KIND.ENERGY);
      B.strip([sky, c], 1 * u * w, WHITE, 1, [6, 1.6, 12, 0], KIND.ENERGY);
    });
    boom(S, c, o, 2.6, 0); S.rays(c[0], c[1], 1.2, 1.8); focusLines(S, c, pal.hi, 7 * u);
    shell(S, c, pal.main, .4 * u, 8 * u, 1.1, { rim: 2.4, I: .6 });
  });
}

// ---- dimension: three cuts split the whole screen, then space tears apart along them ----
export function dimension(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, L = Math.hypot(innerWidth, innerHeight), base = rand(0, Math.PI);
  const cuts = [0, 1, 2].map(i => ({ a: base + i * Math.PI / 3 + rand(-.15, .15), at: i * .18 }));
  const T = 2.4;
  S.add(T, (k, dt) => {
    const t = k * T;
    cuts.forEach((C, i) => {
      if (t < C.at) return;
      const q = t - C.at, draw = easeOut(Math.min(1, q / .12)), d = [Math.cos(C.a) * L * draw, Math.sin(C.a) * L * draw];
      const p0 = [c[0] - d[0], c[1] - d[1], 0], p1 = [c[0] + d[0], c[1] + d[1], 0];
      const open = t > 1.2 ? easeOut(clamp((t - 1.2) / .25, 0, 1)) : 0, f = t > 1.6 ? Math.max(0, 1 - (t - 1.6) / .8) : 1;
      B.strip([p0, p1], (.12 + open * 1.4) * u * f, pal.main, .8 * f, [12, .4, 10, 0], KIND.ENERGY, 'mid');
      B.strip([p0, p1], (.05 + open * .4) * u * f, WHITE, f, [12, 1.6, 12, 0], KIND.ENERGY, 'mid');
    });
  });
  cuts.forEach((C, i) => S.after(C.at, () => { S.flash(.5); S.shake(10); S.ca(.03); o.onImpact?.(c, i); }));
  S.after(.6, () => { S.wave(c[0], c[1], -.8, .6); });
  S.after(1.2, () => {
    S.flash(1.6); S.ca(.07); S.shake(40); S.wave(c[0], c[1], 2, 1.3); S.rays(c[0], c[1], 1, 1.6); focusLines(S, c, pal.hi, 7 * u);
    for (const C of cuts) for (let j = -4; j <= 4; j++) {
      if (!j) continue;
      const p = [c[0] + Math.cos(C.a) * j * 1.6 * u, c[1] + Math.sin(C.a) * j * 1.6 * u, 0];
      S.after(Math.abs(j) * .05, () => { glowFlash(S, p, 1.2 * u, pal.main, 1.2, .35); burst(S, p, 70, { speed: [1 * u, 6 * u], colors: [WHITE, pal.main, pal.hi], size: [.03 * u, .07 * u], life: [.3, .8], drag: .93 }); });
    }
    boom(S, c, o, 2.6, 3);
  });
}

// ---- ougi: the move this library is named after — sanctuary, dimension cuts, a sword halo and a falling sun ----
export function ougi(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch;
  circleAt(S, c, 6 * u, FLOOR, pal, 7.2, .7);
  S.add(7.2, (k, dt, t) => { B.plane(c, 7 * u, FLOOR, 0, pal.deep, .3 * Math.min(1, t) * (t > 6.6 ? (7.2 - t) / .6 : 1), [2.2], KIND.GLOW); });
  S.after(.3, () => dimension(S, from, c, { ...o, pal: palette('violet') }));
  S.after(2.2, () => {
    const n = 10, R = 3.4 * u, h = [c[0], c[1] - above(c, 5 * u, R + .5 * u), 0];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU - Math.PI / 2, base = [h[0] + Math.cos(a) * R, h[1] + Math.sin(a) * R * .55, 0], aim = planePoint(c, FLOOR, rand(-1.2, 1.2) * u, rand(-.8, .8) * u);
      const dx = aim[0] - base[0], dy = aim[1] - base[1], l = Math.hypot(dx, dy), nx = dx / l, ny = dy / l, fire = .5 + i * .06;
      S.add(fire + .18, (k, dt, t) => {
        const g = easeOut(Math.min(1, t / .25)), len = 1.6 * u;
        if (t < fire) { blade(B, base, [base[0] + nx * len * g, base[1] + ny * len * g, 0], .2 * u, pal, g); return; }
        const head = lerp3(base, aim, easeIn(Math.min(1, (t - fire) / .18)));
        blade(B, [head[0] - nx * len, head[1] - ny * len, 0], head, .2 * u, pal, 1);
      }, () => { glowFlash(S, aim, 1.1 * u, pal.main, 1.2, .3, { tilt: FLOOR }); S.shake(6); S.flash(.2); o.onImpact?.(aim, i); });
    }
  });
  S.after(3.6, () => sunfall(S, from, c, o));
}
