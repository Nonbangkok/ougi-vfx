// Twelve more ultimates, from a halo of swords to the creation of a world. Same (S, from, to, o) shape.

import { KIND } from './batch.js';
import { rand, pick, clamp, lerp, easeIn, easeOut, easeIO, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, pillar } from './prims.js';
import { MagicCircle } from './circle.js';
import { boom, circleAt, above, lerp3, many, bez } from './skills2.js';
import { palette } from './palette.js';
import { sprite } from './sprites.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26;
const TAU = Math.PI * 2;
const RAINBOW = [[2.8, .4, .35], [2.8, 1.2, .3], [2.6, 2.3, .4], [.5, 2.6, .8], [.4, 1.6, 2.8], [.9, .6, 2.8], [2.2, .6, 2.6]];
const fade = (t, T, out = .4) => t > T - out ? Math.max(0, (T - t) / out) : 1;

// A small blade of light from base to tip.
export function blade(B, base, tip, w, pal, a) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const guard = lerp3(base, tip, .22), hilt = lerp3(base, tip, -.12);
  B.strip([guard, tip], w * 2.2, pal.deep, .4 * a, [3, 0, 3, 0], KIND.ENERGY, 'end');
  B.strip([guard, tip], w, pal.main, a, [4, 1.2, 4, 0], KIND.ENERGY, 'end');
  B.strip([[guard[0] - nx * w * 1.6, guard[1] - ny * w * 1.6, 0], [guard[0] + nx * w * 1.6, guard[1] + ny * w * 1.6, 0]], w * .35, pal.hi, a, [2, 1.4, 2, 0], KIND.ENERGY, 'mid');
  B.strip([hilt, guard], w * .3, pal.hi, a, [2, 1, 2, 0], KIND.ENERGY);
}

// ---- halo: a ring of swords appears in the sky and fires down one by one ----
export function halo(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, n = 18, R = 3.8 * u, h = [c[0], c[1] - above(c, 6 * u, R + .5 * u), 0];
  const swords = Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU - Math.PI / 2, base = [h[0] + Math.cos(a) * R, h[1] + Math.sin(a) * R * .55, Math.sin(a) * R * .4];
    return { base, born: i * .045, fire: 1.05 + i * .07, aim: planePoint(c, FLOOR, rand(-1.6, 1.6) * u, rand(-1.2, 1.2) * u), done: false };
  });
  const T = 1.05 + n * .07 + .5;
  S.add(T, (k, dt) => {
    const t = k * T;
    B.plane(h, R * 1.08 * easeOut(Math.min(1, t * 2)), .95, t * .4, pal.hi, .55 * fade(t, T), [.012], KIND.RING);
    B.billboard(h, R * 1.4, R * .9, 0, pal.deep, .18 * fade(t, T), [2.4], KIND.GLOW);
    for (const s of swords) {
      if (t < s.born) continue;
      const g = easeOut(Math.min(1, (t - s.born) / .3)), len = 1.7 * u;
      const dx = s.aim[0] - s.base[0], dy = s.aim[1] - s.base[1], l = Math.hypot(dx, dy), nx = dx / l, ny = dy / l;
      if (t < s.fire) {
        const pull = t > s.fire - .15 ? (t - s.fire + .15) / .15 * .5 * u : 0;
        const b0 = [s.base[0] - nx * pull, s.base[1] - ny * pull, s.base[2]];
        blade(B, b0, [b0[0] + nx * len * g, b0[1] + ny * len * g, b0[2]], .22 * u, pal, g);
        continue;
      }
      const f = Math.min(1, (t - s.fire) / .16), head = lerp3(s.base, s.aim, easeIn(f));
      blade(B, [head[0] - nx * len, head[1] - ny * len, head[2]], head, .22 * u, pal, 1);
      B.strip([s.base, head], .1 * u, pal.hi, .5 * (1 - f * .5), [2, 1, 6, 0], KIND.ENERGY, 'start');
      if (f >= 1 && !s.done) {
        s.done = true;
        glowFlash(S, s.aim, 1.2 * u, pal.main, 1.3, .3, { tilt: FLOOR });
        ring(S, s.aim, pal.hi, 1.4 * u, .35, { tilt: FLOOR });
        burst(S, s.aim, 90, { speed: [1 * u, 6 * u], colors: [WHITE, pal.main], size: [.03 * u, .07 * u], life: [.2, .6], drag: .93, grav: 6 * u, up: -3 * u });
        S.shake(6); S.flash(.25);
        o.onImpact?.(s.aim, swords.indexOf(s));
      }
    }
  });
  S.after(1.05 + n * .07 + .1, () => boom(S, c, o, 2.2, n));
}

// ---- comet: a giant comet crosses the screen and leaves a crater ----
export function comet(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, side = c[0] > innerWidth / 2 ? -1 : 1;
  const st = [c[0] - side * Math.min(Math.max(innerWidth * .45, 7 * u), 11 * u), Math.min(-1.5 * u, c[1] - 7 * u), -2 * u], T = 1;
  const fire = [WHITE, pal.hi, pal.main, pal.main, pal.deep];
  S.add(T, (k, dt) => {
    const e = k * k * .4 + k * .6, p = lerp3(st, c, e), dx = c[0] - st[0], dy = c[1] - st[1], l = Math.hypot(dx, dy), nx = dx / l, ny = dy / l;
    const tail = [];
    for (let i = 0; i <= 12; i++) { const s = i / 12 * 9 * u * (.4 + k); tail.push([p[0] - nx * s + Math.sin(S.time * 20 + i) * .1 * u * i / 12, p[1] - ny * s, p[2]]); }
    B.strip(tail, 3.6 * u, pal.deep, .45, [3, 0, 8, 0], KIND.ENERGY, 'end');
    B.strip(tail, 1.8 * u, pal.main, .8, [4, .5, 12, 0], KIND.ENERGY, 'end');
    B.strip(tail.slice(0, 7), .7 * u, WHITE, 1, [4, 1.6, 14, 0], KIND.ENERGY, 'end');
    B.billboard(p, 1.2 * u, 1.2 * u, 0, WHITE, 1.3, [1.2, 1.8], KIND.SHELL);
    B.billboard(p, 4 * u, 4 * u, 0, pal.main, .5, [2], KIND.GLOW);
    for (let i = 0; i < many(S, 40 * dt * 60); i++) {
      const s = rand(0, 4) * u;
      P.emit(p[0] - nx * s + rand(-.6, .6) * u, p[1] - ny * s + rand(-.6, .6) * u, p[2], -nx * rand(1, 4) * u + rand(-1, 1) * u, -ny * rand(1, 4) * u + rand(-1, 1) * u, 0, { life: rand(.3, .9), size: rand(.05, .14) * u, color: pick(fire), drag: .95, grav: 2 * u });
    }
    S.shake(3 + k * 10);
  }, () => {
    S.flash(1.5); S.ca(.05); S.shake(44); S.wave(c[0], c[1], 2, 1.4); S.rays(c[0], c[1], 1, 1.8);
    S.after(.2, () => S.wave(c[0], c[1], 1.1, 1.1));
    shell(S, c, WHITE, .3 * u, 2.6 * u, .45, { rim: 1.4, core: .5, I: .9 });
    shell(S, c, pal.main, .5 * u, 9 * u, 1.2, { rim: 2.6, I: .7 });
    for (let i = 0; i < 4; i++) ring(S, c, i % 2 ? pal.hi : WHITE, (5 + i * 2.4) * u, .9 + i * .15, { tilt: FLOOR, thick: .014 });
    burst(S, c, 2200, { speed: [4 * u, 22 * u], colors: fire, size: [.04 * u, .1 * u], life: [.6, 1.8], drag: .95, grav: 9 * u, up: -8 * u });
    S.add(2.6, k => {
      const a = 1 - k;
      B.plane(c, 4.2 * u, FLOOR, 0, pal.main, .55 * a, [2.4], KIND.GLOW);
      B.plane(c, 3.4 * u, FLOOR, S.time * .3, pal.hi, .6 * a, [.03], KIND.RING);
    });
    o.onImpact?.(c, 0);
  });
}

// ---- tsunami: a curling wall of water sweeps across the target ----
export function tsunami(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, side = from[0] > c[0] ? -1 : 1, H = 6.5 * u, T = 2.4;
  const x0 = c[0] - side * 6.5 * u, x1 = c[0] + side * 5.5 * u, base = c[1] + 1.4 * u;
  const layers = Array.from({ length: 16 }, (_, i) => ({ d: i / 15, ph: rand(0, TAU), w: rand(.4, .9) }));
  let hit = false, tick = 0, hitT = 0;
  S.add(T, (k, dt) => {
    const t = k * T, front = lerp(x0, x1, easeIO(k)), rise = easeOut(Math.min(1, t / .6)), f = fade(t, T, .5);
    for (const L of layers) {
      const pts = [], hh = H * rise * (.55 + L.d * .45);
      for (let j = 0; j <= 16; j++) {
        const s = j / 16, curl = Math.pow(s, 3) * 2.2 * u;
        pts.push([front - side * (L.d * 1.6 * u) + side * curl + Math.sin(S.time * 4 + L.ph + s * 6) * .2 * u, base - hh * Math.sin(s * Math.PI * .62), (L.d - .5) * 3 * u]);
      }
      B.strip(pts, L.w * u, L.d < .3 ? pal.hi : L.d > .7 ? pal.deep : pal.main, .4 * f, [5, .5, 9, 0], KIND.ENERGY, 'start');
    }
    B.billboard([front - side * 1.6 * u, base - H * .4 * rise, 0], 3.4 * u, H * .55, 0, pal.deep, .3 * f, [2], KIND.GLOW);
    for (let i = 0; i < many(S, 34 * dt * 60 * f); i++) {
      const s = Math.random(), y = base - H * rise * Math.sin(s * Math.PI * .62);
      P.emit(front + side * rand(0, 1.5) * u, y, rand(-1.5, 1.5) * u, side * rand(3, 9) * u, -rand(1, 5) * u, rand(-1, 1) * u, { life: rand(.3, .8), size: rand(.03, .09) * u, color: pick([WHITE, pal.hi, pal.main]), drag: .94, grav: 9 * u });
    }
    S.shake(4 * f);
    if (Math.abs(front - c[0]) < 2.2 * u && (hitT += dt) > .12) { hitT = 0; o.onImpact?.(c, tick++); glowFlash(S, c, 1.6 * u, pal.main, 1, .3); }
    if (!hit && side * (front - c[0]) > 0) {
      hit = true;
      S.flash(1.1); S.wave(c[0], c[1], 1.4, 1.1); S.shake(22);
      burst(S, c, 1600, { speed: [3 * u, 14 * u], colors: [WHITE, pal.hi, pal.main], size: [.04 * u, .1 * u], life: [.5, 1.3], drag: .95, grav: 8 * u, up: -6 * u });
      ring(S, c, pal.hi, 7 * u, .9, { tilt: FLOOR, thick: .015 });
    }
  });
}

// ---- hydra: three serpents of light spiral up out of a circle and dive in turn ----
export function hydra(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, rise = above(c, 7 * u, 3 * u), R = 2.6 * u;
  const cols = [[pal.main, pal.hi], [pal.hi, WHITE], [pal.deep, pal.main]];
  circleAt(S, c, 4.2 * u, FLOOR, pal, 3.8, .7);
  const heads = [0, 1, 2].map(i => ({ a0: i / 3 * TAU, dive: 1.6 + i * .32, hit: false }));
  const pos = (h, t) => {
    if (t <= 0) return [c[0] + Math.cos(h.a0) * R * .3, c[1], 0];
    if (t < h.dive) {
      const q = t / h.dive, a = h.a0 + q * 4.2;
      return [c[0] + Math.cos(a) * R * (.3 + q * .9), c[1] - easeOut(q) * rise, Math.sin(a) * R * (.3 + q * .9)];
    }
    const top = pos(h, h.dive - 1e-4), q = Math.min(1, (t - h.dive) / .32);
    return lerp3(top, c, easeIn(q));
  };
  const T = 1.6 + 2 * .32 + .32 + .7;
  S.add(T, (k, dt) => {
    const t = k * T;
    heads.forEach((h, i) => {
      if (t > h.dive + .32 + .4) return;
      const f = t > h.dive + .32 ? 1 - (t - h.dive - .32) / .4 : 1, pts = [];
      for (let j = 0; j <= 26; j++) pts.push(pos(h, t - j * .05));
      const [m, hi] = cols[i];
      B.strip(pts, 1.3 * u, pal.deep, .35 * f, [6, 0, 8, 0], KIND.ENERGY, 'mid');
      B.strip(pts, .7 * u, m, f, [8, .6, 10, 0], KIND.ENERGY, 'mid');
      B.strip(pts, .2 * u, hi, f, [8, 1.4, 10, 0], KIND.ENERGY, 'mid');
      const p = pts[0], q = pts[2], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1;
      for (const s of [-1, 1]) B.strip([p, [p[0] - dx / l * .9 * u + dy / l * s * .7 * u, p[1] - dy / l * .9 * u - dx / l * s * .7 * u, p[2]]], .14 * u, hi, f, [2, 1.2, 4, 0], KIND.ENERGY, 'start');
      B.billboard(p, .5 * u, .5 * u, 0, hi, f, [1.2, 1.4], KIND.SHELL);
      for (let n = 0; n < many(S, 8 * dt * 60 * f); n++) P.emit(p[0], p[1], p[2], rand(-1, 1) * u, rand(-1, 1) * u, 0, { life: rand(.3, .7), size: rand(.04, .09) * u, color: pick(pal.sparks), drag: .93 });
      if (!h.hit && t >= h.dive + .32) { h.hit = true; boom(S, c, o, 1.3 + i * .45, i); S.rays(c[0], c[1], .5 + i * .3, 1); }
    });
  });
}

// ---- aurora: curtains of northern lights, then a rain of light needles ----
export function aurora(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, W = Math.min(innerWidth * .9, 18 * u), top = Math.max(innerHeight * .08, c[1] - 7 * u), T = 3.6;
  const cols = [pal.main, palette('violet').main, pal.hi, palette('jade').main, palette('cyan').main];
  const cur = cols.map((col, i) => ({ col, y: top + i * .45 * u, ph: rand(0, TAU), sp: rand(.6, 1.2) }));
  S.add(T, (k, dt) => {
    const t = k * T, g = easeOut(Math.min(1, t / .8)), f = fade(t, T, .7);
    for (const C of cur) {
      const pts = [];
      for (let j = 0; j <= 24; j++) { const s = j / 24; pts.push([c[0] - W / 2 + s * W, C.y + Math.sin(s * 7 + S.time * C.sp + C.ph) * .7 * u + Math.sin(s * 17 + S.time * 2) * .15 * u, -2 * u]); }
      B.strip(pts, 2.6 * u * g, C.col, .32 * f, [14, 0, 1.5, 0], KIND.ENERGY, 'mid');
      B.strip(pts, .3 * u * g, C.col, .7 * f, [20, .6, 2, 0], KIND.ENERGY, 'mid');
      for (let j = 0; j < 7; j++) {
        const p = pts[2 + j * 3];
        B.strip([p, [p[0], p[1] + 3.2 * u * g, p[2]]], .5 * u, C.col, .12 * f * (.6 + .4 * Math.sin(S.time * 3 + j)), [2, 0, 1, 0], KIND.ENERGY, 'start');
      }
    }
  });
  for (let i = 0; i < 40; i++) S.after(1 + i * .05, () => {
    const g = i === 39 ? c : planePoint(c, FLOOR, rand(-4, 4) * u, rand(-2.6, 2.6) * u), s = [g[0] + rand(-.5, .5) * u, top + rand(0, 1.5) * u, 0], col = pick(cols);
    S.add(.3, k => {
      const p = lerp3(s, g, Math.min(1, k * 1.6)), a = k < .6 ? 1 : (1 - k) / .4;
      B.strip([[p[0], p[1] - 1.6 * u, 0], p], .12 * u, col, a, [3, 1.2, 6, 0], KIND.ENERGY, 'start');
    }, () => {});
    S.after(.19, () => {
      glowFlash(S, g, .9 * u, col, 1.2, .3, { tilt: FLOOR });
      burst(S, g, 30, { speed: [.5 * u, 3 * u], colors: [WHITE, col], size: [.03 * u, .06 * u], life: [.2, .5], drag: .93, grav: 4 * u, up: -2 * u });
      if (i % 4 === 0) o.onImpact?.(g, i);
      if (i === 39) { boom(S, c, o, 1.8, i); S.rays(c[0], c[1], .8, 1.4); }
    });
  });
}

// ---- seraph: wings of light unfold behind the target, then a cross of light ----
export function seraph(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, back = [c[0], c[1] - .6 * u, -1 * u], T = 3.4;
  const feathers = Array.from({ length: 11 }, (_, i) => ({ a: lerp(-.15, 1.25, i / 10), l: lerp(6.5, 3, i / 10) * u, w: lerp(.55, .4, i / 10) * u }));
  S.add(T, (k, dt) => {
    const t = k * T, open = easeOut(clamp((t - .1) / .8, 0, 1)), flap = t > 1 ? Math.sin((t - 1) * 3.2) * .12 * Math.max(0, 1 - (t - 1) / 1.6) : 0, f = fade(t, T, .6);
    for (const side of [-1, 1]) for (const F of feathers) {
      const a = Math.PI / 2 + side * (.35 + (F.a - .35) * open + flap) * 1.25, l = F.l * (.3 + .7 * open);
      const tip = [back[0] - Math.cos(a) * l, back[1] - Math.sin(a) * l * .8, back[2] - l * .15], mid = lerp3(back, tip, .5);
      mid[1] -= .4 * u * open;
      B.strip([back, mid, tip], F.w * 2.2, pal.deep, .25 * f, [3, 0, 3, 0], KIND.ENERGY, 'end');
      B.strip([back, mid, tip], F.w, pal.main, .7 * f, [6, .5, 3, 0], KIND.ENERGY, 'end');
    }
    B.billboard(back, 5 * u * open, 3.5 * u * open, 0, pal.deep, .3 * f, [2], KIND.GLOW);
    B.plane([c[0], c[1] - 3.4 * u, -.5 * u], 1.1 * u * open, 1.1, S.time, pal.hi, f, [.06], KIND.RING);
    if (open > .5) for (let i = 0; i < many(S, 3 * dt * 60 * f); i++) {
      const x = c[0] + rand(-7, 7) * u;
      P.emit(x, c[1] - rand(3, 7) * u, rand(-2, 2) * u, rand(-.4, .4) * u, rand(.5, 1.5) * u, 0, { life: rand(1.2, 2), size: rand(.15, .3) * u, color: pal.hi, drag: .99, alpha: .6 });
    }
  });
  S.after(1.6, () => {
    S.flash(1.6); S.shake(20); S.wave(c[0], c[1], 1.4, 1.1); S.rays(c[0], c[1] - u, 1.3, 1.8);
    const v0 = [c[0], c[1] - 7 * u, 0], v1 = [c[0], c[1] + 2.4 * u, 0], h0 = [c[0] - 4 * u, c[1] - 2 * u, 0], h1 = [c[0] + 4 * u, c[1] - 2 * u, 0];
    S.add(1.4, k => {
      const g = easeOut(Math.min(1, k * 6)), a = 1 - easeIn(k);
      for (const [p0, p1, w] of [[v0, v1, 1], [h0, h1, .8]]) {
        const m = lerp3(p0, p1, .5), q0 = lerp3(m, p0, g), q1 = lerp3(m, p1, g);
        B.strip([q0, q1], 1.6 * u * w * a, pal.main, .7 * a, [6, .3, 10, 0], KIND.ENERGY, 'mid');
        B.strip([q0, q1], .5 * u * w * a, WHITE, a, [6, 1.6, 10, 0], KIND.ENERGY, 'mid');
      }
    });
    shell(S, c, pal.main, .3 * u, 4 * u, .8, { rim: 2, core: .4, I: 1 });
    ring(S, c, pal.hi, 8 * u, 1, { tilt: FLOOR, thick: .014 });
    burst(S, [c[0], c[1] - 2 * u, 0], 2200, { speed: [2 * u, 12 * u], colors: [WHITE, pal.hi, pal.main], size: [.04 * u, .1 * u], life: [.6, 1.6], drag: .95, grav: 1.5 * u });
    for (let i = 0; i < 26; i++) S.particles.emit(c[0] + rand(-4, 4) * u, c[1] - rand(1, 5) * u, 0, rand(-2, 2) * u, rand(-2, 1) * u, 0, { life: rand(1.6, 2.6), size: rand(.25, .4) * u, color: pal.hi, drag: .97, grav: 1 * u, alpha: .8 });
    o.onImpact?.(c, 0);
  });
}

// ---- volcano: the floor cracks, erupts and rains lava bombs ----
export function volcano(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, lava = [WHITE, pal.hi, pal.main, pal.main, pal.deep];
  for (let i = 0; i < 9; i++) S.after(i * .06, () => {
    const a = i / 9 * TAU + rand(-.2, .2), e = planePoint(c, FLOOR, Math.cos(a) * rand(3, 5) * u, Math.sin(a) * rand(3, 5) * u);
    bolt(S, c, e, pal.main, { r: .04 * u, glowR: .18 * u, branches: 2, life: 1.2 });
  });
  S.add(.9, k => { B.plane(c, (1 + k * 3.5) * u, FLOOR, 0, pal.main, .5 * k, [2.2], KIND.GLOW); S.shake(2 + k * 8); });
  S.after(.9, () => {
    S.flash(1.8); S.ca(.04); S.shake(34); S.wave(c[0], c[1], 1.6, 1.2); S.rays(c[0], c[1], 1, 1.6);
    pillar(S, c, 1.8 * u, Math.max(8 * u, c[1] - innerHeight * .05), pal.main, { dur: 2, rate: 22, I: .55, u });
    shell(S, c, pal.main, .4 * u, 4.5 * u, .7, { rim: 2.2, core: .5, I: 1 });
    burst(S, c, 3500, { speed: [3 * u, 18 * u], colors: lava, size: [.05 * u, .16 * u], life: [.8, 2], drag: .97, grav: 12 * u, up: -12 * u });
    o.onImpact?.(c, 0);
    for (let i = 0; i < 12; i++) S.after(.1 + i * .1, () => {
      const g = planePoint(c, FLOOR, rand(-6, 6) * u, rand(-3.5, 3.5) * u), top = [lerp(c[0], g[0], .5), c[1] - rand(5, 8) * u, 0], hist = [];
      S.add(.85, q => {
        const p = bez(c, top, g, q);
        hist.unshift(p); if (hist.length > 9) hist.pop();
        B.strip(hist, .35 * u, pal.main, .8, [3, .6, 6, 0], KIND.ENERGY, 'end');
        B.billboard(p, .28 * u, .28 * u, 0, pal.hi, 1, [1.2, 1.6], KIND.SHELL);
      }, () => {
        glowFlash(S, g, 1.8 * u, pal.main, 1.3, .5, { tilt: FLOOR });
        ring(S, g, pal.hi, 2 * u, .45, { tilt: FLOOR });
        burst(S, g, 160, { speed: [1 * u, 6 * u], colors: lava, size: [.04 * u, .1 * u], life: [.3, .8], drag: .93, grav: 9 * u, up: -5 * u });
        S.shake(8); S.flash(.3);
        o.onImpact?.(g, i + 1);
      });
    });
  });
}

// ---- zodiac: twelve stars join into a constellation and fire into its heart ----
export function zodiac(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, R = 4.6 * u, T = 3.6, star = sprite(S, 'star');
  const stars = Array.from({ length: 12 }, (_, i) => ({ a: i / 12 * TAU, r: R * rand(.8, 1.1), fire: 1.6 + i * .09, done: false }));
  const posOf = (s, t) => planePoint(c, .9, Math.cos(s.a + t * .25) * s.r, Math.sin(s.a + t * .25) * s.r);
  S.add(T, (k, dt) => {
    const t = k * T, f = fade(t, T, .5);
    const P = stars.map(s => posOf(s, t));
    B.plane(c, R * 1.18, .9, t * .25, pal.hi, .45 * f * Math.min(1, t * 2), [.01], KIND.RING);
    B.plane(c, R * .62, .9, -t * .4, pal.main, .35 * f * Math.min(1, t * 2), [.015], KIND.RING);
    stars.forEach((s, i) => {
      const born = clamp((t - i * .06) / .3, 0, 1);
      B.billboard(P[i], .9 * u * born, .9 * u * born, t, WHITE, f, [], KIND.SPRITE, star);
      B.billboard(P[i], 1.2 * u * born, 1.2 * u * born, 0, pal.main, .5 * f, [2.4], KIND.GLOW);
      const link = clamp((t - .7 - i * .05) / .2, 0, 1);
      if (link > 0) {
        const n = P[(i + 1) % 12], m = P[(i + 5) % 12];
        B.strip([P[i], lerp3(P[i], n, link)], .06 * u, pal.hi, .7 * f, [1, 1, 1, 0], KIND.ENERGY);
        if (i % 3 === 0) B.strip([P[i], lerp3(P[i], m, link)], .04 * u, pal.main, .5 * f, [1, 1, 1, 0], KIND.ENERGY);
      }
      if (t > s.fire && t < s.fire + .35) {
        const q = (t - s.fire) / .35, a = 1 - q;
        B.strip([P[i], c], .5 * u * a, pal.main, .8 * a, [6, .4, 12, 0], KIND.ENERGY);
        B.strip([P[i], c], .16 * u * a, WHITE, a, [6, 1.6, 12, 0], KIND.ENERGY);
      }
      if (!s.done && t > s.fire) { s.done = true; glowFlash(S, c, 1.6 * u, pal.main, 1.2, .3); S.shake(6); S.flash(.3); o.onImpact?.(c, i); }
    });
    B.billboard(c, (1 + t * .5) * u, (1 + t * .5) * u, 0, pal.deep, .3 * f, [2], KIND.GLOW);
  });
  S.after(1.6 + 12 * .09 + .2, () => { boom(S, c, o, 2.4, 12); S.rays(c[0], c[1], 1.1, 1.6); shell(S, c, pal.main, .4 * u, 6 * u, 1, { rim: 2.4, I: .8 }); });
}

// ---- timestop: a clock seizes the moment; when it breaks, every hit lands at once ----
export function timestop(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, R = 3.6 * u, T = 3.4, mc = new MagicCircle(S, Math.random() * 1e9 | 0, { style: 'clockwork', res: 1024 });
  const rot = [0, 1, 2, 3];
  let hand = 0, speed = 14;
  S.add(T, (k, dt) => {
    const t = k * T, rev = clamp(t * 2.5, 0, 1), f = t > 2.1 ? Math.max(0, 1 - (t - 2.1) / .15) : 1;
    if (t < 1.6) { speed = 14 * (1 - easeIn(t / 1.6)) + .02; for (let i = 0; i < 4; i++) rot[i] += dt * speed * .05 * (i % 2 ? -1 : 1); }
    hand += dt * speed;
    if (f > 0) {
      mc.draw(c, R, { reveal: [rev, rev, rev, rev], rot, color: pal.main, I: .8 * f });
      for (const [l, w, sp] of [[R * .8, .14, 1], [R * .55, .22, 1 / 12]]) {
        const a = hand * sp - Math.PI / 2;
        B.strip([c, [c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l, 0]], w * u, pal.hi, f, [2, 1.4, 2, 0], KIND.ENERGY, 'end');
      }
      B.billboard(c, R * 1.3, R * 1.3, 0, pal.deep, .2 * f, [2], KIND.GLOW);
    }
    if (t > 1.6 && t < 2.1) S.shake(1.5);
  }, () => mc.dispose());
  S.after(1.6, () => { S.flash(.6); S.wave(c[0], c[1], -.8, .5); });
  S.after(2.1, () => {
    S.flash(2.2); S.ca(.07); S.shake(36); S.wave(c[0], c[1], 1.8, 1.2); S.rays(c[0], c[1], 1.2, 1.6);
    for (let i = 0; i < 46; i++) {
      const a = rand(0, TAU), r = rand(.2, 1) * R, p = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, 0], v = rand(4, 14) * u, len = rand(.3, .9) * u, spin = rand(-8, 8), ph = rand(0, TAU);
      S.add(rand(.8, 1.4), k => {
        const d = v * easeOut(k) * .25, q = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d + k * k * 3 * u, 0], b = ph + spin * k;
        B.strip([[q[0] - Math.cos(b) * len, q[1] - Math.sin(b) * len, 0], [q[0] + Math.cos(b) * len, q[1] + Math.sin(b) * len, 0]], .35 * u, pal.hi, 1 - k, [1, 1.4, 1, 0], KIND.ENERGY, 'mid');
      });
    }
    for (let i = 0; i < 8; i++) S.after(i * .05, () => {
      const g = [c[0] + rand(-1.4, 1.4) * u, c[1] + rand(-1.4, 1.4) * u, 0];
      glowFlash(S, g, 1.5 * u, pal.main, 1.4, .3);
      bolt(S, [g[0] + rand(-2, 2) * u, g[1] + rand(-2, 2) * u, 0], g, WHITE, { r: .03 * u, glowR: .14 * u, branches: 1, life: .2 });
      o.onImpact?.(g, i);
    });
    S.after(.45, () => boom(S, c, o, 2.2, 8));
  });
}

// ---- lotus: a lotus of light blooms on the floor and releases a column of petals ----
export function lotus(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, T = 3.6, petal = sprite(S, 'petal');
  const rings = [{ n: 9, L: 4.4 * u, w: .95, d: 0, col: pal.deep, cup: .3 }, { n: 8, L: 3.4 * u, w: .8, d: .25, col: pal.main, cup: .5 }, { n: 6, L: 2.4 * u, w: .65, d: .5, col: pal.hi, cup: .75 }];
  S.add(T, (k, dt) => {
    const t = k * T, f = fade(t, T, .5);
    rings.forEach((Rg, j) => {
      const open = easeOut(clamp((t - Rg.d) / 1.1, 0, 1)) * (t > 2.3 ? 1 + (t - 2.3) * .15 : 1);
      for (let i = 0; i < Rg.n; i++) {
        const a = (i + j * .5) / Rg.n * TAU + t * .08, ca = Math.cos(a), sa = Math.sin(a);
        const lean = Rg.L * (Rg.cup * .8 + (1 - open) * .5), reach = Rg.L * (.15 + (.85 - Rg.cup * .4) * open);
        const tip = planePoint(c, FLOOR, ca * reach, sa * reach); tip[1] -= lean;
        const mid = planePoint(c, FLOOR, ca * reach * .55, sa * reach * .55); mid[1] -= lean * .6 + .3 * u;
        B.strip([c, mid, tip], Rg.w * u * (.5 + .5 * open), Rg.col, .4 * f, [3, .2, 2, 0], KIND.ENERGY, 'mid');
        B.strip([c, mid, tip], .12 * u, pal.hi, .8 * f, [3, 1.2, 2, 0], KIND.ENERGY, 'mid');
      }
    });
    B.plane(c, 5 * u, FLOOR, 0, pal.main, .35 * f * Math.min(1, t), [2.2], KIND.GLOW);
    B.billboard(c, .9 * u, .9 * u, 0, WHITE, f, [1.2, 1.5], KIND.SHELL);
    if (t > 2) for (let i = 0; i < many(S, 6 * dt * 60 * f); i++) {
      const a = rand(0, TAU), r = rand(0, 1) * u;
      P.emit(c[0] + Math.cos(a) * r, c[1], Math.sin(a) * r, rand(-1, 1) * u, -rand(4, 9) * u, rand(-1, 1) * u, { life: rand(.8, 1.6), size: rand(.06, .14) * u, color: pick(pal.sparks), drag: .97, grav: -1 * u });
    }
  });
  S.after(2, () => {
    S.flash(1.4); S.shake(18); S.wave(c[0], c[1], 1.2, 1); S.rays(c[0], c[1], 1, 1.6);
    pillar(S, c, 1.2 * u, Math.max(7 * u, c[1] - innerHeight * .05), pal.main, { dur: 1.6, rate: 14, I: .5, u });
    burst(S, c, 1500, { speed: [2 * u, 11 * u], colors: [WHITE, pal.hi, pal.main], size: [.04 * u, .1 * u], life: [.6, 1.5], drag: .95, grav: 1.5 * u, up: -4 * u });
    for (let i = 0; i < 40; i++) S.after(i * .02, () => {
      const p = [c[0] + rand(-.8, .8) * u, c[1] - rand(0, 2) * u, 0], v = [rand(-5, 5) * u, -rand(4, 10) * u], spin = rand(-4, 4), size = rand(.25, .45) * u, life = rand(1.4, 2.2);
      S.add(life, k => {
        const q = [p[0] + v[0] * k * life * .5, p[1] + v[1] * k * life * .5 + k * k * 4 * u, 0];
        B.billboard(q, size, size * .7, k * spin, pal.hi, .55 * (1 - k), [], KIND.SPRITE, petal);
      });
    });
    o.onImpact?.(c, 0);
  });
}

// ---- prism: a white beam strikes a crystal and splits into a sweeping rainbow ----
export function prism(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, cr = [c[0], c[1] - above(c, 5 * u, 2.4 * u), 0], src = [cr[0] - 9 * u, Math.max(-20, cr[1] - 6 * u), 0], T = 3.3;
  S.add(T, (k, dt) => {
    const t = k * T, form = easeOut(Math.min(1, t / .5)), f = fade(t, T, .4), s = 1.2 * u * form, spin = t * 1.5;
    const pts = [0, 1, 2, 3].map(i => [cr[0] + Math.cos(spin + i * Math.PI / 2) * s * .7, cr[1], Math.sin(spin + i * Math.PI / 2) * s * .7]);
    const topP = [cr[0], cr[1] - s * 1.4, 0], botP = [cr[0], cr[1] + s * 1.4, 0];
    for (const p of pts) { B.strip([topP, p, botP], .07 * u, pal.hi, f, [1, 1.4, 1, 0], KIND.ENERGY); }
    B.billboard(cr, s * 1.4, s * 1.8, 0, pal.main, .4 * f, [2], KIND.GLOW);
    if (t > .6 && t < 2.8) {
      const on = Math.min(1, (t - .6) / .1) * (t > 2.6 ? (2.8 - t) / .2 : 1);
      B.strip([src, cr], .9 * u * on, WHITE, .9, [5, 1.4, 10, 0], KIND.ENERGY);
      const sweep = Math.sin((t - .6) * 2.4);
      RAINBOW.forEach((col, i) => {
        const conv = clamp((t - 2) / .5, 0, 1), off = (i - 3) * 1.3 * u * (1 - conv), g = planePoint(c, FLOOR, off + sweep * 3 * u * (1 - conv), (i - 3) * .3 * u * (1 - conv));
        B.strip([cr, g], .45 * u * on, col, .8, [6, .5, 12, 0], KIND.ENERGY);
        B.billboard(g, 1 * u * on, 1 * u * on, 0, col, .6, [2], KIND.GLOW);
        if (Math.random() < .5) S.particles.emit(g[0], g[1], g[2], rand(-2, 2) * u, -rand(1, 4) * u, rand(-1, 1) * u, { life: rand(.3, .7), size: rand(.03, .07) * u, color: col, drag: .93, grav: 5 * u });
      });
      S.shake(3 * on);
    }
  });
  S.after(.7, () => { S.flash(.9); glowFlash(S, cr, 2.6 * u, WHITE, 1.4, .5); });
  for (let i = 0; i < 6; i++) S.after(.9 + i * .2, () => o.onImpact?.(c, i));
  S.after(2.5, () => {
    boom(S, c, o, 2.2, 6); S.rays(c[0], c[1], 1, 1.6);
    burst(S, c, 1800, { speed: [3 * u, 14 * u], colors: RAINBOW, size: [.04 * u, .1 * u], life: [.6, 1.6], drag: .95, grav: 2 * u });
    RAINBOW.forEach((col, i) => ring(S, c, col, (3 + i * .9) * u, .9 + i * .06, { tilt: FLOOR, thick: .012 }));
  });
}

// ---- genesis: the finale — a big bang, a galaxy, eight pillars of every colour, then creation ----
export function genesis(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles;
  S.add(1.1, (k, dt) => {
    const r = (.1 + easeIn(k) * .6) * u;
    B.billboard(c, r, r, 0, WHITE, 1.4, [1.2, 1.8], KIND.SHELL);
    for (let i = 0; i < many(S, dt * 1800); i++) P.orbitIn(c, rand(3, 9) * u, { life: rand(.4, .8), size: rand(.03, .08) * u, color: pick(RAINBOW), turns: 1.2 });
    S.shake(k * 6);
  });
  S.after(1.1, () => {
    S.flash(1.8); S.ca(.06); S.shake(46); S.wave(c[0], c[1], 2.2, 1.4); S.rays(c[0], c[1], 1.4, 2.2);
    S.after(.2, () => S.wave(c[0], c[1], 1.2, 1.2));
    RAINBOW.forEach((col, i) => shell(S, c, col, .3 * u, (4 + i * 1.3) * u, .9 + i * .1, { rim: 2.4, I: .45 }));
    burst(S, c, 4000, { speed: [3 * u, 26 * u], colors: RAINBOW.concat([WHITE]), size: [.04 * u, .1 * u], life: [.8, 2.4], drag: .96 });
    o.onImpact?.(c, 0);
  });
  // A spiral galaxy turns around the target.
  S.add(4.6, (k, dt, t) => {
    if (t < 1.2) return;
    const q = t - 1.2, g = easeOut(Math.min(1, q / .8)), f = t > 4 ? (4.6 - t) / .6 : 1;
    for (let arm = 0; arm < 4; arm++) {
      const pts = [];
      for (let j = 0; j <= 20; j++) { const s = j / 20, a = arm / 4 * TAU + s * 3.4 + q * 1.4, r = s * 6 * u * g; pts.push(planePoint(c, 1.05, Math.cos(a) * r, Math.sin(a) * r)); }
      B.strip(pts, 1 * u, RAINBOW[arm * 2], .45 * f, [8, .3, 4, 0], KIND.ENERGY, 'start');
    }
    B.plane(c, 6 * u * g, 1.05, 0, pal.deep, .3 * f, [2], KIND.GLOW);
    B.billboard(c, 1.4 * u, 1.4 * u, 0, WHITE, f, [1.2, 1.6], KIND.SHELL);
    S.shake(2 * f);
  });
  const names = ['crimson', 'ember', 'gold', 'jade', 'cyan', 'frost', 'violet', 'rose'];
  names.forEach((n, i) => S.after(2.4 + i * .12, () => {
    const a = i / 8 * TAU, g = planePoint(c, FLOOR, Math.cos(a) * 5 * u, Math.sin(a) * 5 * u), p = palette(n);
    pillar(S, g, .7 * u, Math.max(6 * u, g[1] - innerHeight * .04), p.main, { dur: 2.4 - i * .1, rate: 8, I: .45, u });
    glowFlash(S, g, 1.6 * u, p.main, 1.2, .5, { tilt: FLOOR });
    S.flash(.4); S.shake(8);
  }));
  S.after(3.8, () => circleAt(S, c, 6.2 * u, FLOOR, pal, 2.4, .8));
  S.after(4.6, () => {
    S.flash(1.6); S.ca(.06); S.shake(54); S.wave(c[0], c[1], 2.4, 1.6); S.rays(c[0], c[1], 1.6, 2.6);
    S.after(.25, () => S.wave(c[0], c[1], 1.4, 1.3));
    shell(S, c, WHITE, .3 * u, 3.4 * u, .5, { rim: 1.4, core: .5, I: .8 });
    shell(S, c, pal.main, .5 * u, 12 * u, 1.6, { rim: 2.6, I: .55 });
    pillar(S, c, 1.8 * u, Math.max(9 * u, c[1] + 2 * u), pal.hi, { dur: 2, rate: 14, I: .4, u });
    for (let i = 0; i < 5; i++) ring(S, c, RAINBOW[i], (6 + i * 2.2) * u, 1.1 + i * .12, { tilt: [FLOOR, null, .5, -.5, FLOOR][i], thick: .013 });
    burst(S, c, 4500, { speed: [4 * u, 30 * u], colors: RAINBOW.concat([WHITE]), size: [.04 * u, .11 * u], life: [.8, 2.6], drag: .96, grav: 1 * u });
    o.onImpact?.(c, 1);
  });
}
