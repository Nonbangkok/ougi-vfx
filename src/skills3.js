// The biggest ultimates: multi-stage skills built from the smaller ones. Same (S, from, to, o) shape.

import { KIND } from './batch.js';
import { rand, pick, clamp, lerp, easeIn, easeOut, easeIO, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, pillar } from './prims.js';
import { MagicCircle, CIRCLE_STYLES } from './circle.js';
import { chargeAura } from './skills.js';
import { boom, circleAt, above, lerp3, many, bez, meteor, sword } from './skills2.js';
import { palette, PALETTES } from './palette.js';
import { sprite } from './sprites.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26;
const TAU = Math.PI * 2;

// ---- supernova: a star collapses, then detonates in waves of colour ----
export function supernova(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, G = 1.3;
  let pullT = 0;
  S.add(G, (k, dt) => {
    const r = (.15 + easeIn(k) * .9) * u * (1 + Math.sin(S.time * 50) * .04 * k);
    B.billboard(c, r, r, 0, WHITE, 1.2, [1.2, 1.8], KIND.SHELL);
    B.billboard(c, (1.5 + k * 4) * u, (1.5 + k * 4) * u, 0, pal.deep, .25 + k * .5, [2.4], KIND.GLOW);
    for (let i = 0; i < many(S, dt * 2600); i++) P.orbitIn(c, rand(3, 10) * u, { life: rand(.45, .9), size: rand(.04, .11) * u, color: pick(pal.sparks), turns: rand(.6, 1.6) });
    if ((pullT += dt) > .3) { pullT = 0; ring(S, c, pal.hi, rand(5, 7) * u, .35, { grow: false, thick: .02 }); S.wave(c[0], c[1], -.4, .5); }
    S.shake(2 + k * 8);
  }, () => {
    S.flash(1.6); S.ca(.05); S.shake(40); S.wave(c[0], c[1], 2, 1.3); S.rays(c[0], c[1], 1.1, 2);
    S.after(.18, () => { S.wave(c[0], c[1], 1.2, 1.2); S.flash(1.2); });
    S.after(.4, () => S.wave(c[0], c[1], .8, 1));
    shell(S, c, WHITE, .3 * u, 3.2 * u, .55, { rim: 1.6, core: .5, I: .85 });
    shell(S, c, pal.main, .5 * u, 10 * u, 1.4, { rim: 2.6, I: .55 });
    const cols = pal.sparks.concat([WHITE, pal.hi]);
    for (let i = 0; i < 6; i++) S.after(i * .09, () => {
      const t = rand(-.6, .6) + (i % 2 ? FLOOR : 0);
      ring(S, c, cols[i % cols.length], (5 + i * 1.6) * u, 1 + i * .1, { tilt: i % 3 === 2 ? null : t, thick: .015 });
    });
    burst(S, c, 4000, { speed: [3 * u, 24 * u], colors: cols, size: [.04 * u, .1 * u], life: [.6, 2], drag: .955 });
    burst(S, c, 250, { speed: [.5 * u, 4 * u], colors: [pal.deep, pal.main], size: [.12 * u, .25 * u], life: [1.4, 2.6], drag: .97 });
    S.add(3, k => {
      const a = 1 - easeIn(k);
      B.billboard(c, (5 + k * 3) * u, (5 + k * 3) * u, 0, pal.deep, .35 * a, [1.8], KIND.GLOW);
      B.plane(c, (3 + k * 2) * u, 1.2, S.time * .6, pal.main, .5 * a, [.02], KIND.RING);
      B.plane(c, (4 + k * 3) * u, .9, -S.time * .4, pal.hi, .35 * a, [.015], KIND.RING);
    });
    o.onImpact?.(c, 0);
  });
}

// ---- phoenix: a burning bird flies from the caster and bursts on the target ----
export function phoenix(S, from, to, o) {
  const { pal, u } = o, B = S.batch, P = S.particles, T = 1.25;
  const top = innerHeight * .08, ctl = [(from[0] + to[0]) / 2, Math.max(top, Math.min(from[1], to[1]) - 7 * u), 0];
  const fire = [pal.hi, pal.main, pal.main, pal.deep, WHITE];
  ring(S, from, pal.hi, 2.6 * u, .5); S.flash(.6); S.shake(8);
  let prev = from.slice(), hit = false;
  S.add(T + .05, (k, dt) => {
    const e = Math.min(1, easeIO(Math.min(1, k * (T + .05) / T))), p = bez(from, ctl, to, e);
    let dx = p[0] - prev[0], dy = p[1] - prev[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; prev = p;
    const nx = -dy, ny = dx, flap = Math.sin(S.time * 16), sp = 2.6 * u;
    const at = (a, b) => [p[0] + dx * a + nx * b, p[1] + dy * a + ny * b, 0];
    for (const side of [-1, 1]) {
      const sh = at(-.3 * u, 0), mid = at(-.6 * u + flap * .3 * u, side * sp * .5), tip = at(-1.5 * u + flap * .9 * u, side * sp * (.8 + .2 * flap));
      B.strip([sh, mid, tip], 1.3 * u, pal.main, .7, [5, .4, 9, 0], KIND.ENERGY, 'end');
      B.strip([sh, mid, tip], .45 * u, pal.hi, .9, [6, 1.2, 9, 0], KIND.ENERGY, 'end');
    }
    for (let i = -1; i <= 1; i++) {
      const pts = [];
      for (let j = 0; j <= 8; j++) { const s = j / 8; pts.push(at(-.4 * u - s * 3.4 * u, i * s * 1.1 * u + Math.sin(S.time * 8 + s * 5 + i) * .35 * u * s)); }
      B.strip(pts, .55 * u, pal.main, .7, [4, .3, 8, 0], KIND.ENERGY, 'end');
    }
    B.strip([at(-.6 * u, 0), at(.7 * u, 0)], .7 * u, pal.hi, 1, [3, 1.5, 6, 0], KIND.ENERGY, 'end');
    B.billboard(p, 2.6 * u, 2.6 * u, 0, pal.deep, .5, [2.2], KIND.GLOW);
    for (let i = 0; i < many(S, 30 * dt * 60); i++) {
      const q = at(rand(-2, .3) * u, rand(-1.5, 1.5) * u);
      P.emit(q[0], q[1], rand(-.5, .5) * u, -dx * rand(2, 6) * u, -dy * rand(2, 6) * u - u, rand(-1, 1) * u, { life: rand(.3, .7), size: rand(.06, .15) * u, color: pick(fire), drag: .93, grav: -3 * u });
    }
    if (!hit && e >= 1) {
      hit = true;
      boom(S, to, o, 2);
      pillar(S, to, 1.1 * u, 9 * u, pal.main, { dur: 1.4, rate: 16, I: .5, u });
      burst(S, to, 1800, { speed: [3 * u, 14 * u], colors: fire, size: [.06 * u, .16 * u], life: [.5, 1.4], drag: .93, grav: -2.5 * u });
      S.shake(28); S.flash(1.8); S.wave(to[0], to[1], 1.6, 1.1);
    }
  });
}

// ---- raijin: the sky crackles, then a god-sized bolt splits the screen ----
export function raijin(S, from, at, o) {
  const { pal, u } = o, c = at, sky = Math.max(-40, c[1] - 14 * u);
  let t0 = 0;
  S.add(.9, (k, dt) => {
    if ((t0 += dt) < .06) return;
    t0 = 0;
    const a = [c[0] + rand(-6, 6) * u, sky + rand(0, 2) * u, 0], b = [a[0] + rand(-3, 3) * u, a[1] + rand(1, 3) * u, 0];
    bolt(S, a, b, pal.main, { r: .02 * u, glowR: .08 * u, branches: 1, life: .1 });
    S.flash(.15 + k * .3);
  });
  for (let i = 0; i < 3; i++) S.after(.9 + i * .16, () => {
    bolt(S, [c[0] + rand(-.8, .8) * u, sky, 0], c, WHITE, { r: (.12 - i * .02) * u, glowR: .7 * u, branches: 7, life: .45 });
    bolt(S, [c[0] + rand(-1.5, 1.5) * u, sky, 0], c, pal.main, { r: .05 * u, glowR: .35 * u, branches: 4, life: .35 });
    S.flash(2 - i * .4); S.shake(30 - i * 6); S.ca(.05); S.wave(c[0], c[1], 1.5 - i * .3, 1);
    shell(S, c, pal.main, .3 * u, (3.5 + i) * u, .6, { rim: 1.6, core: .6, I: 1.2 });
    o.onImpact?.(c, i);
  });
  S.after(.9, () => {
    S.rays(c[0], c[1], 1, 1.4);
    pillar(S, c, 1 * u, Math.max(6 * u, c[1] - sky), pal.main, { dur: 1.1, rate: 10, I: .6, u });
    ring(S, c, pal.hi, 9 * u, .9, { tilt: FLOOR, thick: .015 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, e = planePoint(c, FLOOR, Math.cos(a) * rand(5, 7.5) * u, Math.sin(a) * rand(5, 7.5) * u);
      bolt(S, c, e, pal.main, { r: .03 * u, glowR: .14 * u, branches: 3, life: .55 });
    }
    burst(S, c, 3000, { speed: [3 * u, 16 * u], colors: [WHITE, pal.main, pal.hi], size: [.03 * u, .1 * u], life: [.4, 1.3], drag: .94, grav: 3 * u, up: -3 * u });
  });
  let arcT = 0;
  S.add(2.4, (k, dt) => {
    if (k < .4 || (arcT += dt) < .05) return;
    arcT = 0;
    const a = rand(0, TAU), r = rand(.8, 2.6) * u;
    bolt(S, c, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * .7, 0], pal.hi, { r: .015 * u, glowR: .06 * u, branches: 1, life: .09 });
  });
}

// ---- chain: lightning hops through points around the target, then all at once ----
export function chain(S, from, to, o) {
  const { pal, u } = o, nodes = [from];
  for (let i = 0; i < 7; i++) nodes.push(planePoint(to, FLOOR, rand(-4, 4) * u, rand(-3, 3) * u));
  nodes.push(to);
  for (let i = 1; i < nodes.length; i++) S.after(i * .08, () => {
    bolt(S, nodes[i - 1], nodes[i], pal.main, { r: .035 * u, glowR: .15 * u, branches: 2, life: .3 });
    ring(S, nodes[i], pal.hi, 1.5 * u, .35);
    glowFlash(S, nodes[i], 1.3 * u, pal.main, 1.4, .3);
    burst(S, nodes[i], 120, { speed: [1 * u, 6 * u], colors: [WHITE, pal.main], size: [.03 * u, .07 * u], life: [.2, .6], drag: .93, grav: 5 * u });
    S.flash(.4); S.shake(6);
    o.onImpact?.(nodes[i], i - 1);
  });
  S.after(nodes.length * .08 + .2, () => {
    for (let i = 1; i < nodes.length - 1; i++) bolt(S, nodes[i], to, WHITE, { r: .05 * u, glowR: .25 * u, branches: 3, life: .4 });
    boom(S, to, o, 1.8, nodes.length);
  });
}

// ---- eclipse: a black sun with a burning corona rains rays down ----
export function eclipse(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, sun = [c[0], c[1] - above(c, 6 * u, 2.6 * u), 0], R = 1.7 * u, T = 2.2;
  S.add(T + .8, (k, dt) => {
    const t = k * (T + .8), g = easeOut(Math.min(1, t / .6)), f = t > T + .3 ? 1 - (t - T - .3) / .5 : 1;
    B.billboard(sun, R * 2.6 * g, R * 2.6 * g, 0, pal.deep, .5 * f, [1.6], KIND.GLOW);
    B.billboard(sun, R * g, R * g, 0, pal.hi, 1.3 * f, [.05], KIND.RING);
    B.billboard(sun, R * 1.05 * g, R * 1.05 * g, 0, pal.main, .9 * f, [12, 0], KIND.SHELL);
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU + S.time * .3, l = (1.2 + Math.sin(S.time * 6 + i * 2.7) * .5 + (i % 2) * .6) * R * g;
      const p0 = [sun[0] + Math.cos(a) * R * 1.02, sun[1] + Math.sin(a) * R * 1.02, 0], p1 = [sun[0] + Math.cos(a) * (R + l), sun[1] + Math.sin(a) * (R + l), 0];
      B.strip([p0, p1], .3 * u, pal.main, .6 * f, [3, .6, 4, 0], KIND.ENERGY, 'end');
    }
    S.shake(2 * f);
  });
  for (let i = 0; i < 14; i++) S.after(T * .55 + i * .07, () => {
    const g = i === 13 ? c.slice() : planePoint(c, FLOOR, rand(-3.5, 3.5) * u, rand(-2.5, 2.5) * u);
    S.add(.35, k => {
      const a = 1 - k, s = [sun[0], sun[1] + R * .6, 0];
      B.strip([s, g], (i === 13 ? .9 : .3) * u * a, pal.main, .8 * a, [6, .3, 14, 0], KIND.ENERGY);
      B.strip([s, g], (i === 13 ? .35 : .12) * u * a, pal.hi, a, [6, 1.6, 14, 0], KIND.ENERGY);
    });
    if (i === 13) boom(S, g, o, 2.2, i);
    else { ring(S, g, pal.hi, 1.4 * u, .4, { tilt: FLOOR }); glowFlash(S, g, 1.5 * u, pal.main, 1.4, .4, { tilt: FLOOR }); S.flash(.4); S.shake(7); o.onImpact?.(g, i); }
  });
}

// ---- gate: a towering circle opens above the target and fires through it ----
export function gate(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, R = 3 * u, g = [c[0], c[1] - above(c, 5.5 * u, R + .3 * u), 0];
  const big = new MagicCircle(S, Math.random() * 1e9 | 0, { res: 1024 }), side = [0, 1].map(() => new MagicCircle(S, Math.random() * 1e9 | 0, { res: 512 }));
  const rev = [0, 0, 0, 0], rot = [0, 1, 2, 3], T = 3.3;
  S.add(T, (k, dt) => {
    const t = k * T, f = t > T - .5 ? (T - t) / .5 : 1;
    for (let i = 0; i < 4; i++) { rev[i] = clamp(t * 2 - i * .3, 0, 1); rot[i] += dt * (i % 2 ? -1 : .7) * (t > 1.2 ? 3 : 1); }
    big.draw(g, R, { reveal: rev, rot, color: pal.main, I: .85 * f });
    side.forEach((m, j) => m.draw([g[0] + (j ? 1 : -1) * R * 1.45, g[1] + R * .3, 0], R * .45, { reveal: rev, rot: rot.map(r => -r * 1.3), color: pal.hi, I: .7 * f }));
    B.billboard(g, R * 1.5, R * 1.5, 0, pal.deep, .25 * f * Math.min(1, t), [2], KIND.GLOW);
    if (t > 1.3 && t < 2.6) {
      const w = Math.min(1, (t - 1.3) / .1) * (t > 2.4 ? (2.6 - t) / .2 : 1) * (1 + Math.sin(S.time * 60) * .06);
      B.strip([g, c], 2.4 * u * w, pal.deep, .6, [8, 0, 12, 0], KIND.ENERGY);
      B.strip([g, c], 1.2 * u * w, pal.main, .8, [10, .3, 16, 0], KIND.ENERGY);
      B.strip([g, c], .45 * u * w, pal.hi, 1, [10, 1.6, 18, 0], KIND.ENERGY);
      B.billboard(c, 2 * u * w, 2 * u * w, 0, pal.main, .7 * w, [2], KIND.GLOW);
      burst(S, c, Math.round(25 * dt * 60), { speed: [2 * u, 9 * u], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .1 * u], life: [.3, .8], drag: .94, grav: 4 * u, up: -3 * u });
      S.shake(6);
    }
  }, () => { big.dispose(); side.forEach(m => m.dispose()); });
  S.after(1.3, () => { S.flash(1.6); S.wave(g[0], g[1], 1, .8); boom(S, c, o, 1.4, 0); });
  S.after(2.55, () => boom(S, c, o, 2, 1));
}

// ---- rift: space cracks open and spikes of light tear out of it ----
export function rift(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, L = 8 * u, a = rand(-.4, .4);
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24 - .5; pts.push([c[0] + Math.cos(a) * t * L + (i % 2 ? 1 : -1) * rand(.1, .45) * u * Math.sin(a + 1.57), c[1] + Math.sin(a) * t * L + (i % 2 ? 1 : -1) * rand(.1, .45) * u, 0]); }
  pts[0] = [c[0] - Math.cos(a) * L / 2, c[1] - Math.sin(a) * L / 2, 0]; pts[24] = [c[0] + Math.cos(a) * L / 2, c[1] + Math.sin(a) * L / 2, 0];
  const T = 2.6;
  S.add(T, (k, dt) => {
    const t = k * T, grow = easeOut(Math.min(1, t / .35)), open = easeOut(clamp((t - .5) / .4, 0, 1)), f = t > T - .5 ? (T - t) / .5 : 1;
    const n = Math.max(2, Math.round(grow * 12)), seg = pts.slice(12 - n, 13 + n);
    B.strip(seg, (.3 + open * 1.6) * u, pal.deep, .7 * f, [10, 0, 6, 0], KIND.ENERGY, 'mid');
    B.strip(seg, (.12 + open * .5) * u, pal.hi, f, [12, 1.8, 8, 0], KIND.ENERGY, 'mid');
    B.billboard(c, L * .6, (.8 + open * 2.4) * u, a, pal.main, .35 * open * f, [1.6], KIND.GLOW);
    if (open > 0 && t < T - .6) for (let i = 0; i < many(S, 20 * dt * 60); i++) { const q = pick(seg); P.orbitIn(q, rand(1.5, 4) * u, { life: rand(.3, .6), size: rand(.03, .08) * u, color: pick(pal.sparks), turns: .4 }); }
    S.shake(2 + open * 4);
  });
  S.after(.5, () => { S.flash(1.2); S.wave(c[0], c[1], 1, .9); S.ca(.04); o.onImpact?.(c, 0); });
  for (let i = 0; i < 22; i++) S.after(.75 + i * .045, () => {
    const p = pts[2 + (Math.random() * 21 | 0)], side = i % 2 ? 1 : -1, ang = a + side * Math.PI / 2 + rand(-.6, .6), len = rand(2, 5) * u;
    const tip = [p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len, rand(-1, 1) * u];
    S.add(.7, k => {
      const g = easeOut(Math.min(1, k / .15)), f = 1 - easeIn(k), q = lerp3(p, tip, g);
      B.strip([p, q], .5 * u, pal.main, .9 * f, [3, .8, 4, 0], KIND.ENERGY, 'end');
      B.strip([p, q], .18 * u, WHITE, f, [3, 1.5, 4, 0], KIND.ENERGY, 'end');
    });
    S.shake(5);
  });
  S.after(1.9, () => boom(S, c, o, 2, 1));
}

// ---- tempest: a cyclone of wind ribbons wraps the target, then blows outward ----
export function tempest(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, P = S.particles, g = [c[0], c[1] + 1.6 * u, 0], H = 8 * u, T = 2.8;
  const bands = Array.from({ length: 14 }, (_, i) => ({ h: rand(0, 1), ph: rand(0, TAU), sp: rand(5, 9), len: rand(1.6, 3), w: rand(.15, .4) }));
  let hitT = 0, tick = 0;
  S.add(T, (k, dt) => {
    const t = k * T, grow = easeOut(Math.min(1, t / .5)), f = t > T - .4 ? (T - t) / .4 : 1;
    for (const b of bands) {
      b.ph += dt * b.sp;
      const pts = [], rad = (.6 + b.h * b.h * 3.2) * u * grow, y = g[1] - b.h * H * grow;
      for (let j = 0; j <= 14; j++) { const a = b.ph - j / 14 * b.len; pts.push([g[0] + Math.cos(a) * rad, y + Math.sin(a) * rad * .22 - j * .03 * u, Math.sin(a) * rad]); }
      B.strip(pts, b.w * u, pal.hi, .7 * f, [3, .9, 6, 0], KIND.ENERGY, 'start');
    }
    for (let i = 0; i < many(S, dt * 700 * f); i++) {
      const h = Math.random(), rad = (.6 + h * h * 3.2) * u, a = rand(0, TAU), x = Math.cos(a), z = Math.sin(a);
      P.emit(g[0] + x * rad, g[1] - h * H * grow, z * rad, -z * rad * 6, -rand(1, 3) * u, x * rad * 6, { life: rand(.25, .5), size: rand(.03, .07) * u, color: pick([WHITE, pal.main, pal.hi]), drag: .9 });
    }
    B.plane(g, 3.6 * u * grow, FLOOR, -S.time * 3, pal.main, .5 * f, [.03], KIND.RING);
    S.shake(3 * f);
    if ((hitT += dt) > .3 && t < T - .5) { hitT = 0; o.onImpact?.(c, tick++); }
  }, () => {
    S.wave(c[0], c[1], 1.3, 1); S.flash(.9); S.shake(14);
    ring(S, g, pal.hi, 9 * u, .8, { tilt: FLOOR, thick: .015 });
    burst(S, [g[0], g[1] - H * .4, 0], 2500, { speed: [4 * u, 16 * u], colors: [WHITE, pal.main, pal.hi], size: [.03 * u, .08 * u], life: [.4, 1.1], drag: .94 });
  });
}

// ---- cannon: a long charge into a screen-wide beam that keeps hammering the target ----
export function cannon(S, from, to, o) {
  const { pal, u } = o;
  const aura = chargeAura(S, () => from, pal, u * 1.4);
  S.add(1.1, k => { aura.level = .15 + easeIn(k) * .85; }, () => { aura.stop(); fire(); });
  function fire() {
    const B = S.batch, P = S.particles, dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1, nx = dx / len, ny = dy / len, T = 1.9;
    S.flash(1.8); S.ca(.05); S.shake(24); S.wave(from[0], from[1], 1.2, .9);
    let hitT = 0, tick = 0;
    S.add(T, (k, dt) => {
      const t = k * T, w = Math.min(1, t / .08) * (t > T - .35 ? (T - t) / .35 : 1) * (1 + Math.sin(S.time * 80) * .05), L = Math.min(1, t / .1) * len;
      const pts = [from, [from[0] + nx * L, from[1] + ny * L, 0]], f = len / u * .5;
      B.strip(pts, 3.4 * u * w, pal.deep, .5, [f, 0, 10, 0], KIND.ENERGY);
      B.strip(pts, 1.8 * u * w, pal.main, .7, [f, .2, 15, 0], KIND.ENERGY);
      B.strip(pts, .7 * u * w, WHITE, 1, [f, 1.5, 20, 0], KIND.ENERGY);
      for (let i = 0; i < 7; i++) {
        const s = ((S.time * 1.6 + i / 7) % 1) * L, p = [from[0] + nx * s, from[1] + ny * s, 0];
        B.billboard(p, 1.1 * u * w, 2 * u * w, Math.atan2(ny, nx), pal.hi, .6 * w, [.04], KIND.RING);
      }
      B.billboard(from, 2.4 * u * w, 2.4 * u * w, 0, pal.main, 1.2, [1.3, 1.4], KIND.SHELL);
      B.billboard(to, 3 * u * w, 3 * u * w, 0, pal.main, .8 * w, [1.8], KIND.GLOW);
      for (let i = 0; i < many(S, 40 * dt * 60 * w); i++) {
        const d = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], dot = d[0] * nx + d[1] * ny;
        if (dot > 0) { d[0] -= 2 * dot * nx; d[1] -= 2 * dot * ny; }
        const s = rand(5, 16) * u;
        P.emit(to[0], to[1], 0, d[0] * s, d[1] * s - 2 * u, d[2] * s, { life: rand(.3, .9), size: rand(.05, .13) * u, color: pick([WHITE, pal.main, pal.hi]), drag: .95, grav: 6 * u });
      }
      S.shake(10 * w);
      if (t > .1 && (hitT += dt) > .22) { hitT = 0; ring(S, to, pal.hi, 3.5 * u, .4); S.wave(to[0], to[1], .6, .5); o.onImpact?.(to, tick++); }
    }, () => boom(S, to, o, 2.4, tick));
  }
}

// ---- fireworks: rockets climb and burst in every colour ----
export function fireworks(S, from, at, o) {
  const { u } = o, c = at, B = S.batch, n = 14, star = sprite(S, 'star');
  for (let i = 0; i < n; i++) S.after(i * .17 + rand(0, .1), () => {
    const last = i === n - 1, pal = last ? o.pal : palette(pick(PALETTES));
    const st = [c[0] + rand(-4, 4) * u, Math.min(innerHeight + 20, c[1] + 4 * u), 0];
    const top = [st[0] + rand(-1, 1) * u, Math.max(innerHeight * .12, c[1] - rand(3, 7) * u), rand(-1, 1) * u];
    const hist = [];
    S.add(.55, k => {
      const p = lerp3(st, top, easeOut(k));
      hist.push(p); if (hist.length > 10) hist.shift();
      B.strip(hist, .12 * u, pal.main, .9, [2, 1, 4, 0], KIND.ENERGY, 'start');
      S.particles.emit(p[0], p[1], p[2], rand(-.3, .3) * u, rand(.5, 1.5) * u, 0, { life: rand(.3, .6), size: rand(.03, .06) * u, color: pal.hi, drag: .96, grav: 2 * u });
    }, () => {
      const k = last ? 2 : rand(.9, 1.3);
      burst(S, top, Math.round(700 * k), { speed: [4 * u * k, 9 * u * k], colors: pal.sparks.concat([WHITE]), size: [.05 * u, .11 * u], life: [.9, 1.8], drag: .955, grav: 2.2 * u });
      burst(S, top, Math.round(200 * k), { speed: [1 * u, 3 * u * k], colors: [WHITE], size: [.03 * u, .06 * u], life: [1.2, 2], drag: .96, grav: 1.5 * u });
      glowFlash(S, top, 3 * u * k, pal.main, 1.2, .5);
      ring(S, top, pal.hi, 4.5 * u * k, .7, { tilt: rand(-.8, .8) });
      S.add(.5, q => B.billboard(top, 1.4 * u * k * Math.sin(Math.PI * q), 1.4 * u * k * Math.sin(Math.PI * q), q, WHITE, 1, [], KIND.SPRITE, star));
      S.flash(.35 * k); S.shake(4 * k); S.wave(top[0], top[1], .3 * k, .6);
      o.onImpact?.(c, i);
    });
  });
}

// ---- mandala: five circles of different styles stack up, lift and collapse into light ----
export function mandala(S, from, at, o) {
  const { pal, u } = o, c = at, B = S.batch, styles = CIRCLE_STYLES.slice().sort(() => Math.random() - .5).slice(0, 5);
  const layers = styles.map((style, i) => ({ mc: new MagicCircle(S, Math.random() * 1e9 | 0, { style, res: 512 }), R: (1.4 + i * .95) * u, tilt: [0, .5, FLOOR, -.45, .9][i], rot: [0, 1, 2, 3].map(() => rand(0, TAU)), sp: (i % 2 ? -1 : 1) * (.5 + i * .15) }));
  const T = 3.2, cols = [pal.main, pal.hi, pal.main, pal.hi, pal.deep];
  S.add(T, (k, dt) => {
    const t = k * T, col = t > 2.2 ? easeIn(clamp((t - 2.2) / .5, 0, 1)) : 0, f = t > T - .3 ? (T - t) / .3 : 1;
    layers.forEach((L, i) => {
      const rv = clamp((t - i * .22) * 2.4, 0, 1);
      for (let j = 0; j < 4; j++) L.rot[j] += dt * L.sp * (j % 2 ? -1 : 1) * (1 + t * 1.5);
      L.mc.draw(c, L.R * (1 - col * .9), { tilt: L.tilt * (1 - col), reveal: [rv, rv, rv, rv], rot: L.rot, color: cols[i], I: .7 * f });
    });
    B.billboard(c, (1 + t) * u, (1 + t) * u, 0, pal.deep, (.2 + col * .8) * f, [2], KIND.GLOW);
    S.shake(1 + t * 2);
  }, () => layers.forEach(L => L.mc.dispose()));
  S.after(2.75, () => {
    S.flash(2.2); S.ca(.05); S.shake(34); S.wave(c[0], c[1], 1.8, 1.2); S.rays(c[0], c[1], 1.2, 2);
    S.after(.15, () => S.wave(c[0], c[1], 1, 1));
    pillar(S, c, 1.6 * u, Math.max(8 * u, c[1] + 2 * u), pal.main, { dur: 1.8, rate: 20, I: .45, u });
    shell(S, c, pal.main, .4 * u, 8 * u, 1.2, { rim: 2.4, I: .9 });
    for (let i = 0; i < 4; i++) ring(S, c, i % 2 ? pal.hi : WHITE, (5 + i * 2) * u, .9 + i * .1, { tilt: [null, FLOOR, .5, -.5][i], thick: .014 });
    burst(S, c, 4500, { speed: [3 * u, 18 * u], colors: pal.sparks.concat([WHITE]), size: [.04 * u, .12 * u], life: [.6, 1.8], drag: .95, grav: 1.5 * u });
    o.onImpact?.(c, 0);
  });
}

// ---- ragnarok: the finale — a floor circle, a meteor shower, a judgement blade and a supernova ----
export function ragnarok(S, from, at, o) {
  const { pal, u } = o, c = at;
  circleAt(S, c, 5.5 * u, FLOOR, pal, 6.5, .7);
  let t0 = 0;
  S.add(6.5, (k, dt) => {
    if ((t0 += dt) < .25) return;
    t0 = 0;
    const e = planePoint(c, FLOOR, rand(-5, 5) * u, rand(-3.5, 3.5) * u);
    bolt(S, [e[0] + rand(-2, 2) * u, Math.max(-40, e[1] - 10 * u), 0], e, pal.hi, { r: .02 * u, glowR: .1 * u, branches: 2, life: .15 });
  });
  S.after(.5, () => meteor(S, from, c, { ...o, pal: palette('ember') }));
  S.after(2.3, () => sword(S, from, c, { ...o, pal: palette('holy') }));
  S.after(4, () => supernova(S, from, c, o));
}
