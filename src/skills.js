// The ultimate skills. Every option bag `o` carries { pal, u, charge, onImpact }:
// pal from palette(), u = px per effect unit, charge = seconds of wind-up (0 skips it).

import { sfx, chargeHum } from './audio.js';
import { KIND } from './batch.js';
import { rand, pick, clamp, easeIn, planePoint } from './math.js';
import { ring, shell, glowFlash, burst, bolt, pillar } from './prims.js';
import { MagicCircle } from './circle.js';

const WHITE = [2.6, 2.6, 2.6];
const FLOOR = 1.26; // radians: a floor seen from a little above

// Energy gathering around a point while a button is held. Set .level 0..1 each frame; call stop().
export function chargeAura(S, getC, pal, u) {
  const L = {
    level: 0, dead: false, ringT: 0, arcT: 0, hum: undefined,
    active() { return !this.dead; },
    update(dt) {
      const c = getC(), k = this.level, P = S.particles;
      if (this.hum === undefined && k > 0) this.hum = chargeHum(S, c[0]);
      this.hum?.set(k);
      const n = Math.floor(dt * 1300 * k * S.density + Math.random());
      for (let i = 0; i < n; i++) P.orbitIn(c, rand(1, 3) * u * (.6 + .4 * k), { life: rand(.35, .75), size: rand(.04, .1) * u, color: pick(pal.sparks), turns: rand(.6, 1.4) });
      if (k > .15 && (this.ringT += dt) > .24) { this.ringT = 0; ring(S, c, pal.hi, rand(1.4, 2.2) * u * (.5 + .5 * k), .45, { grow: false, thick: .03 }); }
      if (k > .55 && (this.arcT += dt) > .07) {
        this.arcT = 0;
        const a = rand(0, 6.283), r = rand(.5, 1.1) * u;
        bolt(S, c, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], pal.main, { r: .012 * u, glowR: .04 * u, branches: 0, life: .08 });
      }
      S.batch.billboard(c, (.4 + k * 1.6) * u, (.4 + k * 1.6) * u, 0, pal.deep, .2 + k * .8, [2.4], KIND.GLOW);
      const cr = (.05 + k * .45) * u * (1 + Math.sin(S.time * 40) * .03 * k);
      S.batch.billboard(c, cr, cr, 0, pal.main, 1.2, [1.3, 1.2], KIND.SHELL);
      S.shake(k * k * 3);
    },
    stop() { this.dead = true; this.hum?.stop(); },
  };
  return S.addLayer(L);
}

function precharge(S, c, o, then) {
  if (!(o.charge > 0)) return then();
  const a = chargeAura(S, () => c, o.pal, o.u);
  S.add(o.charge, k => { a.level = .1 + easeIn(k) * .9; }, () => { a.stop(); then(); });
}

// ---- beam ----
export function beam(S, from, to, o) { precharge(S, from, o, () => fireBeam(S, from, to, o)); }

function fireBeam(S, from, to, o) {
  const { pal, u } = o, P = S.particles, B = S.batch;
  const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1, nx = dx / len, ny = dy / len;
  const freq = len / u * .6;
  S.flash(1); S.ca(.02); S.shake(10); S.wave(from[0], from[1], .7, .7);
  ring(S, from, pal.hi, 2.8 * u, .5);
  let hit = false;
  S.add(1.25, (k, dt) => {
    const t = k * 1.25, L = Math.min(1, t / .13) * len;
    const w = (t < 1 ? 1 : Math.max(0, 1 - (t - 1) / .25)) * (1 + Math.sin(S.time * 70) * .05 + rand(-.04, .04));
    const pts = [from, [from[0] + nx * L, from[1] + ny * L, 0]];
    B.strip(pts, 1.24 * u * w + .01, pal.deep, .5, [freq, 0, 9, 0], KIND.ENERGY);
    B.strip(pts, .68 * u * w + .01, pal.main, .6, [freq, .15, 14, 0], KIND.ENERGY);
    B.strip(pts, .3 * u * w + .01, pal.hi, 1, [freq, 1, 17, 0], KIND.ENERGY);
    B.billboard(from, (.55 * w + .05) * u, (.55 * w + .05) * u, 0, pal.main, 1.3, [1.3, 1.4], KIND.SHELL);
    B.billboard(from, 2 * u * w + 1, 2 * u * w + 1, 0, pal.deep, .6 * w, [2.4], KIND.GLOW);
    if (!hit && t >= .13) { hit = true; impact(S, to, o); }
    if (hit && w > .1) {
      const m = Math.round(30 * dt * 60 * S.density);
      for (let i = 0; i < m; i++) {
        const s = rand(0, len), off = rand(-.5, .5) * u * w, sp = rand(10, 22) * u;
        P.emit(from[0] + nx * s - ny * off, from[1] + ny * s + nx * off, rand(-.5, .5) * u * w, nx * sp + rand(-1, 1) * u, ny * sp + rand(-1, 1) * u, rand(-1, 1) * u,
          { life: rand(.15, .35), size: rand(.04, .09) * u, color: pick(pal.sparks) });
      }
      const m2 = Math.round(22 * dt * 60 * S.density);
      for (let i = 0; i < m2; i++) {
        const d = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], dot = d[0] * nx + d[1] * ny;
        if (dot > 0) { d[0] -= 2 * dot * nx; d[1] -= 2 * dot * ny; }
        const s = rand(4, 12) * u;
        P.emit(to[0] - nx * .6 * u, to[1] - ny * .6 * u, 0, d[0] * s, d[1] * s - 2 * u, d[2] * s,
          { life: rand(.3, .8), size: rand(.05, .12) * u, color: pick([WHITE, pal.main, pal.hi]), drag: .95, grav: 6 * u });
      }
      B.billboard(to, 1.4 * u * w, 1.4 * u * w, 0, pal.main, .8 * w, [2], KIND.GLOW);
      S.shake(4);
    }
  });
}

function impact(S, at, o) {
  const { pal, u } = o;
  S.wave(at[0], at[1], 1.3, 1); S.flash(1.6); S.ca(.035); S.shake(18);
  shell(S, at, pal.main, .3 * u, 2.5 * u, .6, { rim: 1.8, core: .6, I: 1.6 });
  burst(S, at, 2200, { speed: [3 * u, 16 * u], colors: [WHITE, pal.main, pal.hi], size: [.04 * u, .12 * u], life: [.4, 1.3], drag: .94, grav: 3 * u });
  ring(S, at, pal.hi, 3.5 * u, .6);
  ring(S, at, pal.main, 2.2 * u, .5, { tilt: FLOOR });
  glowFlash(S, at, 3 * u, pal.main, 1.6, .8);
  o.onImpact?.(at, 0);
}

// ---- nova ----
export function nova(S, at, o) {
  const { pal, u } = o, P = S.particles, C = at;
  const boom = () => {
    S.flash(2); S.ca(.045); S.shake(26); S.wave(C[0], C[1], 1.6, 1.2);
    S.after(.18, () => S.wave(C[0], C[1], .8, 1));
    shell(S, C, pal.deep, .3 * u, 7.3 * u, 1.1, { rim: 2.6, core: 0, I: .9 });
    ring(S, C, pal.hi, 9 * u, 1, { tilt: FLOOR, thick: .015 });
    ring(S, C, pal.hi, 6 * u, .8);
    burst(S, C, 3500, { speed: [3 * u, 18 * u], colors: pal.sparks.concat([[2.4, .8, 1.4]]), size: [.04 * u, .13 * u], life: [.6, 1.8], drag: .95, grav: 2 * u });
    glowFlash(S, C, 5 * u, pal.main, .9, .8);
    o.onImpact?.(C, 0);
  };
  if (!(o.charge > 0)) return boom();
  S.add(o.charge, (k, dt) => {
    const cr = (.05 + easeIn(k) * .75) * u;
    S.batch.billboard(C, cr, cr, 0, pal.main, 1.4, [1.2, 1.6], KIND.SHELL);
    S.batch.billboard(C, (1 + k * 3) * u, (1 + k * 3) * u, 0, pal.deep, .2 + k * .6, [2.4], KIND.GLOW);
    const n = Math.floor(dt * 1800 * S.density);
    for (let i = 0; i < n; i++) P.orbitIn(C, rand(2, 5) * u, { life: rand(.4, .85), size: rand(.05, .11) * u, color: pick(pal.sparks), turns: rand(.5, 1.2) });
    S.shake(k * 5);
  }, boom);
}

// ---- holy pillars ----
export function pillars(S, at, o) {
  const { pal, u } = o, c = at, tilt = FLOOR;
  const mc = new MagicCircle(S, Math.random() * 1e9 | 0);
  const reveal = [0, 0, 0, 0], rot = [0, 0, 0, 0];
  S.add(4.2, (k, dt) => {
    const t = k * 4.2;
    for (let i = 0; i < 4; i++) {
      reveal[i] = clamp(t / .8 * 1.6 - i * .2, 0, 1);
      rot[i] += dt * (i % 2 ? -.6 : .4) * (1 + k * 2);
    }
    const fade = t > 3.4 ? 1 - (t - 3.4) / .8 : 1;
    mc.draw(c, 3.8 * u, { tilt, reveal, rot, color: pal.main, I: .8 * fade });
  }, () => mc.dispose());
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    S.after(.55 + i * .1, () => {
      pillar(S, planePoint(c, tilt, Math.cos(a) * 2.75 * u, Math.sin(a) * 2.75 * u), .42 * u, 7 * u, pal.main, { dur: 2.2, rate: 6, I: .6, tilt, u });
      S.shake(6);
    });
  }
  S.after(1.4, () => {
    pillar(S, c, 1.25 * u, 12 * u, pal.deep, { dur: 2, rate: 14, I: .4, tilt, u });
    S.flash(1.6); S.ca(.02); S.shake(22); S.wave(c[0], c[1] - u, 1.3, 1);
    burst(S, [c[0], c[1] - .6 * u, c[2]], 1800, { speed: [3 * u, 12 * u], colors: pal.sparks, size: [.04 * u, .11 * u], life: [.5, 1.5], drag: .95, grav: 2.5 * u, up: -2 * u });
    o.onImpact?.(c, 0);
  });
}

// ---- lightning storm ----
export function storm(S, at, o) {
  const { pal, u } = o, c = at, tilt = FLOOR;
  for (let i = 0; i < 15; i++) {
    S.after(i * .14 + rand(0, .08), () => {
      const end = i % 4 === 0 ? c.slice() : planePoint(c, tilt, rand(-3, 3) * u, rand(-2.4, 2.4) * u);
      const start = [end[0] + rand(-1.5, 1.5) * u, Math.min(-40, end[1] - 9 * u), end[2]];
      bolt(S, start, end, pal.main, { r: .03 * u, glowR: .13 * u, branches: 3, life: .2 });
      S.flash(1.2); S.shake(9); S.wave(end[0], end[1], .45, .5);
      glowFlash(S, end, 1.7 * u, pal.main, 2, .5, { tilt });
      ring(S, end, pal.hi, 1.6 * u, .4, { tilt });
      burst(S, end, 260, { speed: [2 * u, 9 * u], colors: [WHITE, pal.main], size: [.03 * u, .08 * u], life: [.3, .9], drag: .95, grav: 9 * u, up: -3 * u });
      o.onImpact?.(end, i);
    });
  }
}

// ---- released too early ----
export function fizzle(S, at, o) {
  const { pal, u } = o;
  sfx(S, 'fizzle', at[0]);
  ring(S, at, pal.main, 1.2 * u, .35, { thick: .03, I: .6 });
  glowFlash(S, at, 1.2 * u, pal.deep, .6, .4);
  burst(S, at, 90, { speed: [.5 * u, 2.5 * u], colors: [pal.deep, pal.main], size: [.03 * u, .07 * u], life: [.3, .7], drag: .92, grav: -.5 * u });
}

export const SKILLS = { beam, nova, pillars, storm };
