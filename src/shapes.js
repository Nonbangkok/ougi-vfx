// More point-cloud shapes for <ougi-morph>, in the same local units as morph.js:
// x about -5..5, y about -3..3 (up), z toward the viewer. Each returns { pos, col }.

import { rand, lerp, clamp, gauss, randUnit } from './math.js';

const TAU = Math.PI * 2;
const out = N => ({ pos: new Float32Array(N * 3), col: new Float32Array(N * 3) });
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const tiltX = (p, t) => [p[0], p[1] * Math.cos(t) - p[2] * Math.sin(t), p[1] * Math.sin(t) + p[2] * Math.cos(t)];
const sparkle = (r0, r1) => mul(randUnit(), rand(r0, r1));
const pick = a => a[Math.random() * a.length | 0];

// Fill N points from a sampler that returns [position, colour, brightness].
function build(N, sample, k = .5) {
  const o = out(N);
  for (let i = 0; i < N; i++) {
    const [p, c] = sample(Math.random());
    o.pos.set(p, i * 3);
    o.col.set(mul(c, k), i * 3);
  }
  return o;
}

// A frame around a direction, for tubes.
function basis(d) {
  const r = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], a = norm(cross(d, r));
  return [a, cross(d, a)];
}

function tube(C, s, r, eps = .002) {
  const d = norm(sub(C(Math.min(1, s + eps)), C(Math.max(0, s - eps)))), [a, b] = basis(d), ph = rand(0, TAU);
  return add(C(s), add(mul(a, Math.cos(ph) * r), mul(b, Math.sin(ph) * r)));
}

export function heart(N) {
  return build(N, q => {
    if (q > .975) return [sparkle(3, 5.5), [1.6, .6, 1]];
    const t = rand(0, TAU), r = Math.random() < .45 ? 1 - Math.random() * .06 : Math.sqrt(Math.random());
    const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const z = rand(-1, 1) * Math.sqrt(Math.max(0, 1 - r * r)) * 1.1;
    return [[hx * r * .17, hy * r * .17 + .4, z], [lerp(2.6, 2.2, r), lerp(1.2, .3, r), lerp(1.6, .7, r)]];
  });
}

export function phoenix(N) {
  return build(N, q => {
    if (q < .5) {
      const side = Math.random() < .5 ? 1 : -1, f = (Math.random() * 16 | 0) / 16 + rand(0, .02), t = Math.random();
      const root = [side * f * 2.3, .5 + f * 1.3 - f * f * .7, -f * .3], ang = lerp(1.25, .1, f), len = .7 + f * 2.5;
      const p = add(root, [side * Math.cos(ang) * len * t, Math.sin(ang) * len * t - t * t * .25 * len, Math.sin(t * 3) * .15]);
      return [add(p, [gauss() * .03, gauss() * .03, gauss() * .03]), [2.6, lerp(2, .5, t * .7 + f * .3), lerp(.7, .15, t)]];
    }
    if (q < .6) {
      const u = randUnit();
      if (Math.random() < .7) return [[u[0] * .32, .2 + u[1] * .9, u[2] * .32], [2.6, 1.7, .6]];
      return [[u[0] * .22, 1.45 + u[1] * .22, u[2] * .22 + .05], [2.6, 2.2, 1.2]];
    }
    if (q < .65) {
      const k = Math.random() * 3 | 0, t = Math.random();
      return [[(k - 1) * .12 * t, 1.6 + t * .9, -t * .6 - t * t * .3 * k], [2.6, 1.3, .4]];
    }
    if (q < .97) {
      const k = Math.random() * 5 | 0, a = (k - 2) * .32, t = Math.random();
      return [[Math.sin(a) * t * 3.2 + Math.sin(t * 5 + k) * .3 + gauss() * .06 * (1 + t * 2), -.6 - t * 2.4, Math.cos(t * 3 + k) * .4 + gauss() * .06],
        [2.6, lerp(1.6, .35, t), lerp(.5, .15, t)]];
    }
    return [mul(randUnit(), rand(2.5, 5.5)), [1, .55, .2]];
  });
}

export function sword(N) {
  const ang = .5, cx = Math.cos(ang), sx = Math.sin(ang), place = (a, b, z) => [(a - 2.3) * cx - b * sx, (a - 2.3) * sx + b * cx, z];
  return build(N, q => {
    if (q < .55) {
      const a = Math.random() * 6.5, s = a / 6.5, b0 = .3 * s * s, w = .24 * (1 - Math.pow(s, 8)), v = rand(-1, .45);
      const edge = v < -.92, hamon = Math.abs(v + .45 + Math.sin(a * 9) * .1) < .04;
      return [place(a, b0 + v * w, gauss() * .02), edge ? [2.6, 2.6, 2.6] : hamon ? [2.4, 2.5, 2.6] : [1.2, 1.5, 2.2]];
    }
    if (q < .65) { const t = rand(0, TAU), r = Math.sqrt(Math.random()) * .55; return [place(rand(-.06, .06), Math.cos(t) * r, Math.sin(t) * r), [2.6, 1.8, .5]]; }
    if (q < .8) {
      const a = -Math.random() * 1.9, t = rand(0, TAU), wrap = Math.sin(a * 22 + t * 2) > 0;
      return [place(a, Math.cos(t) * .12, Math.sin(t) * .12), wrap ? [1.6, .4, .5] : [.9, .7, .8]];
    }
    if (q < .91) { const a = rand(-.5, 6.8); return [place(a, .3 * (a / 6.5) ** 2 + gauss() * .3, gauss() * .3), [.6, 1.2, 2.6]]; }
    return [place(rand(-1.9, 6.5), gauss() * .06, gauss() * .06), [2.2, 2.4, 2.6]];
  });
}

export function crown(N) {
  const R = 2.3, jewels = [[2.6, .4, .5], [.4, 1, 2.6], [.4, 2.4, 1]];
  return build(N, q => {
    let p, c;
    if (q < .4) {
      const t = rand(0, TAU), y = rand(-1.2, -.1), rim = Math.random() < .25;
      p = [Math.cos(t) * R, rim ? pick([-1.2, -.1]) : y, Math.sin(t) * R]; c = rim ? [2.6, 2.3, 1.2] : [2.3, 1.6, .5];
    } else if (q < .78) {
      const k = Math.random() * 9 | 0, t = Math.random(), h = k % 2 ? 1.25 : 1.75, w = (1 - t) * .34;
      const th = k / 9 * TAU + rand(-w, w);
      p = [Math.cos(th) * R, -.1 + t * h, Math.sin(th) * R]; c = [2.5, 1.8, .6];
    } else if (q < .975) {
      const k = Math.random() * 18 | 0, top = k < 9, th = (k % 9) / 9 * TAU + (top ? 0 : TAU / 18), u = randUnit();
      const base = top ? [Math.cos(th) * R, -.1 + (k % 2 ? 1.25 : 1.75) + .12, Math.sin(th) * R] : [Math.cos(th) * R * 1.03, -.65, Math.sin(th) * R * 1.03];
      p = add(base, mul(u, top ? .15 : .13)); c = jewels[k % 3];
    } else { p = sparkle(3, 5); c = [2.2, 1.8, 1]; }
    return [tiltX(p, .42), c];
  });
}

export function butterfly(N) {
  return build(N, q => {
    if (q < .86) {
      const t = rand(0, TAU), R = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.sin(t / 12) ** 5, s = Math.random() < .3 ? 1 - Math.random() * .05 : Math.sqrt(Math.random());
      const x = Math.sin(t) * R * s * .72, y = Math.cos(t) * R * s * .72 + .3;
      const edge = s > .95, spot = Math.hypot(Math.abs(x) - 1.7, y - 1.3) < .35;
      return [[x, y, -Math.abs(x) * .45 + gauss() * .03], edge ? [2.2, 2.4, 2.6] : spot ? [2.6, 2.4, 2] : mix3([1.8, .5, 2.6], [.4, 1.6, 2.6], clamp(s * 1.2 - .1, 0, 1))];
    }
    if (q < .94) return [[gauss() * .07, rand(-1.4, 1.3), gauss() * .07], [1.6, 1.2, 1]];
    if (q < .985) { const side = Math.random() < .5 ? 1 : -1, t = Math.random(); return [[side * (t * .7 + t * t * .3), 1.3 + t * 1.1, 0], [2, 1.6, 1.4]]; }
    return [sparkle(3.5, 5.5), [1.4, 1.2, 2.6]];
  });
}

export function planet(N) {
  const ring = p => { const a = tiltX(p, 1.15); const r = .35, c = Math.cos(r), s = Math.sin(r); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c, a[2]]; };
  return build(N, q => {
    if (q < .34) {
      const u = randUnit(), r = 1.75, lat = u[1];
      const band = .5 + .5 * Math.sin(lat * 14 + Math.sin(u[0] * 3) * .6);
      return [mul(u, r), mix3([1.1, .5, .3], [2.2, 1.5, .8], band)];
    }
    if (q < .95) {
      let r = 2.3 + Math.pow(Math.random(), .8) * 1.7;
      if (r > 3.05 && r < 3.2) r += .3;
      const t = rand(0, TAU);
      return [ring([Math.cos(t) * r, gauss() * .02, Math.sin(t) * r]), mix3([2.4, 2, 1.5], [1.3, 1, .9], (r - 2.3) / 1.7)];
    }
    if (q < .985) { const k = Math.random() < .5; return [add(k ? [-3.9, 1.9, .5] : [3.6, -2.1, -.4], mul(randUnit(), k ? .3 : .2)), [1.8, 1.9, 2.2]]; }
    return [[rand(-5.5, 5.5), rand(-3.2, 3.2), rand(-3, -1)], [1.6, 1.7, 2.2]];
  });
}

export function blackhole(N) {
  return build(N, q => {
    if (q < .6) {
      const r = 1.25 + Math.pow(Math.random(), 1.8) * 3.8, t = rand(0, TAU), heat = clamp((r - 1.25) / 3.8, 0, 1);
      return [tiltX([Math.cos(t) * r, gauss() * .03 * r, Math.sin(t) * r], .2), mix3([2.6, 2.4, 1.8], [2.4, .6, .15], heat)];
    }
    if (q < .82) {
      const r = 1.15 + Math.pow(Math.random(), 2) * 1.2, t = rand(0, TAU);
      return [[Math.cos(t) * r * 1.05, Math.sin(t) * r * .9, -.5], mix3([2.6, 2.2, 1.5], [2.2, .8, .3], (r - 1.15) / 1.2)];
    }
    if (q < .9) { const t = rand(0, TAU); return [[Math.cos(t) * 1.02, Math.sin(t) * 1.02, 0], [2.6, 2.6, 2.4]]; }
    if (q < .985) { const s = Math.random() < .5 ? 1 : -1, t = Math.random(); return [[gauss() * .06 * (1 + t * 3), s * (1.1 + t * 2.4), gauss() * .06], [.7, 1.2, 2.6]]; }
    return [[rand(-5.5, 5.5), rand(-3.2, 3.2), rand(-3, -1)], [1.4, 1.3, 1.6]];
  });
}

export function crystal(N) {
  const X = [];
  for (let k = 0; k < 8; k++) {
    const a = k === 0 ? 0 : rand(.35, .95) * (k % 2 ? 1 : -1), b = k === 0 ? 0 : rand(-.5, .5);
    X.push({ d: norm([Math.sin(a), Math.cos(a), Math.sin(b)]), L: k === 0 ? 4.6 : rand(1.8, 3.6), r: k === 0 ? .62 : rand(.28, .48), spin: rand(0, TAU) });
  }
  const base = [0, -2.2, 0];
  return build(N, q => {
    if (q > .98) return [sparkle(2.5, 5.5), [1.6, 2.2, 2.6]];
    const c = X[Math.random() < .25 ? 0 : 1 + (Math.random() * 7 | 0)], [e1, e2] = basis(c.d), t = Math.random();
    const taper = t > .78 ? 1 - (t - .78) / .22 : 1, vertex = Math.random() < .5;
    const face = Math.random() * 6 | 0, f = vertex ? 0 : rand(0, 1);
    const a0 = c.spin + face / 6 * TAU, a1 = a0 + TAU / 6, px = lerp(Math.cos(a0), Math.cos(a1), f), py = lerp(Math.sin(a0), Math.sin(a1), f);
    const p = add(add(base, mul(c.d, t * c.L)), add(mul(e1, px * c.r * taper), mul(e2, py * c.r * taper)));
    return [p, vertex ? [2.4, 2.6, 2.6] : mix3([.6, 1.2, 2.6], [1.6, 1, 2.6], t)];
  });
}

export function moon(N) {
  const stars = Array.from({ length: 9 }, () => [rand(-5, 5), rand(-2.8, 2.8), rand(-1, .5)]).filter(s => Math.hypot(s[0] + .3, s[1]) > 3);
  return build(N, q => {
    if (q < .8) {
      for (let tries = 0; tries < 30; tries++) {
        const t = rand(0, TAU), r = Math.sqrt(Math.random()) * 2.7, x = Math.cos(t) * r - .3, y = Math.sin(t) * r;
        if (Math.hypot(x - .75, y - .5) < 2.25) continue;
        const z = rand(-1, 1) * Math.sqrt(Math.max(0, 1 - (r / 2.7) ** 2)) * .8;
        return [[x, y, z], r > 2.62 ? [2.6, 2.5, 2.1] : [2.2, 1.9, 1.3]];
      }
      return [[-2.5, 0, 0], [2.2, 1.9, 1.3]];
    }
    if (q < .985 && stars.length) {
      const s = pick(stars), arm = Math.random() * 4 | 0, l = Math.pow(Math.random(), 2) * .5;
      return [add(s, [arm === 0 ? l : arm === 1 ? -l : gauss() * .02, arm === 2 ? l : arm === 3 ? -l : gauss() * .02, 0]), [2.6, 2.5, 2.2]];
    }
    return [[rand(-5.5, 5.5), rand(-3.2, 3.2), rand(-3, -.5)], [1.6, 1.6, 2]];
  });
}

export function tree(N) {
  const segs = [], tips = [];
  const grow = (a, d, L, r, depth) => {
    const b = add(a, mul(d, L));
    segs.push([a, b, r, L]);
    if (depth === 0) { tips.push(b); return; }
    const n = depth > 3 ? 2 : 3, [e1, e2] = basis(d);
    for (let i = 0; i < n; i++) {
      const ph = i / n * TAU + rand(-.4, .4) + depth, spread = rand(.35, .6);
      const nd = norm(add(add(mul(d, Math.cos(spread)), mul(e1, Math.sin(spread) * Math.cos(ph))), mul(e2, Math.sin(spread) * Math.sin(ph))));
      grow(b, norm(add(nd, [0, .15, 0])), L * rand(.66, .78), r * .62, depth - 1);
    }
  };
  grow([0, -3, 0], [0, 1, 0], 1.55, .28, 6);
  const W = segs.map(s => s[2] * s[3]), tot = W.reduce((a, b) => a + b, 0);
  const pickSeg = () => { let x = Math.random() * tot; for (let i = 0; i < segs.length; i++) if ((x -= W[i]) <= 0) return segs[i]; return segs[0]; };
  return build(N, q => {
    if (q < .5) {
      const [a, b, r] = pickSeg(), t = Math.random(), d = norm(sub(b, a)), [e1, e2] = basis(d), ph = rand(0, TAU);
      return [add(mix3(a, b, t), add(mul(e1, Math.cos(ph) * r), mul(e2, Math.sin(ph) * r))), [1.6, 1.1, .6]];
    }
    if (q < .99) { const tp = pick(tips); return [add(tp, [gauss() * .5, gauss() * .4, gauss() * .5]), Math.random() < .3 ? [1.6, .7, 1.2] : [.3, 1.4, .7]]; }
    return [[rand(-4.5, 4.5), rand(-2.8, 2.8), rand(-2, 2)], [2.2, 2.6, 1]];
  });
}

export function knot(N) {
  const C = s => { const t = s * TAU, r = Math.cos(3 * t) + 2.1; return [r * Math.cos(2 * t) * 1.2, r * Math.sin(2 * t) * 1.05, -Math.sin(3 * t) * 1.2]; };
  return build(N, q => {
    if (q > .98) return [sparkle(4, 5.5), [1.4, 1.6, 2.6]];
    const s = Math.random(), surf = Math.random() < .7;
    const p = tube(C, s, surf ? .4 : .4 * Math.sqrt(Math.random()));
    const h = (s * 3) % 1;
    return [p, mix3(mix3([.4, 2, 2.6], [1.8, .6, 2.6], clamp(h * 2, 0, 1)), [2.6, .8, 1.4], clamp(h * 2 - 1, 0, 1))];
  });
}

export function dna(N) {
  const A = x => x * 1.35;
  return build(N, q => {
    const x = rand(-4.6, 4.6), a = A(x);
    if (q < .6) {
      const s = Math.random() < .5 ? 0 : Math.PI, p = [x, Math.cos(a + s) * 1.3, Math.sin(a + s) * 1.3];
      return [add(p, mul(randUnit(), .1)), s ? [2.6, .7, 1.4] : [.5, 1.8, 2.6]];
    }
    if (q < .99) {
      const xi = Math.round(x / .36) * .36, ai = A(xi), t = Math.random();
      const p0 = [xi, Math.cos(ai) * 1.3, Math.sin(ai) * 1.3], p1 = [xi, -Math.cos(ai) * 1.3, -Math.sin(ai) * 1.3];
      return [add(mix3(p0, p1, t), mul(randUnit(), .04)), t < .5 ? ((xi / .36) % 2 ? [2.6, 2, .6] : [.6, 2.4, 1.3]) : ((xi / .36) % 2 ? [1.6, .7, 2.6] : [2.6, 1.3, .7])];
    }
    return [[rand(-5, 5), rand(-3, 3), rand(-2, 2)], [1.4, 1.8, 2.6]];
  });
}

export function atom(N) {
  const nuc = Array.from({ length: 14 }, (_, i) => [mul(randUnit(), Math.cbrt(Math.random()) * .5), i % 2]);
  const orbit = (k, t) => { const a = k / 3 * Math.PI, p = tiltX([Math.cos(t) * 3.3, Math.sin(t) * 1.15, 0], .5); return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]]; };
  return build(N, q => {
    if (q < .3) { const [c, k] = pick(nuc); return [add(c, mul(randUnit(), .27)), k ? [2.6, .7, .5] : [.6, 1.2, 2.6]]; }
    if (q < .82) { const k = Math.random() * 3 | 0; return [add(orbit(k, rand(0, TAU)), mul(randUnit(), .035)), [.6, 1.8, 2.6]]; }
    if (q < .92) { const k = Math.random() * 3 | 0; return [add(orbit(k, k * 2.1 + .6), mul(randUnit(), .17 * Math.cbrt(Math.random()))), [2.6, 2.6, 2.6]]; }
    return [mul(randUnit(), rand(.6, 1.8)), [.5, 1, 2.2]];
  });
}

export function star(N) {
  const V = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 1.25 : 3; return [Math.cos(a) * r, Math.sin(a) * r - .15]; });
  return build(N, q => {
    if (q > .97) return [sparkle(3.5, 5.5), [2.6, 2.2, 1.2]];
    const i = Math.random() * 10 | 0, a = V[i], b = V[(i + 1) % 10];
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const x = a[0] * u + b[0] * v, y = a[1] * u + b[1] * v - .15 * (1 - u - v), s = u + v;
    const z = (1 - s) * 1.1 * (Math.random() < .5 ? 1 : -1);
    return [[x, y, z], s > .96 ? [2.6, 2.6, 2.4] : mix3([2.2, 2, 1.4], [2.6, 1.3, .3], s)];
  }, .32);
}

export function sakura(N) {
  return build(N, q => {
    if (q < .82) {
      const k = Math.random() * 5 | 0, v = rand(-1, 1);
      let u = Math.sqrt(Math.random());
      u = Math.min(u, 1 - .16 * Math.exp(-v * v * 14));
      const w = Math.sqrt(Math.max(0, 1 - ((u - .58) / .42) ** 2)) * Math.min(1, u * 2.5 + .15) * 1.15, along = .2 + u * 2.6, across = v * w;
      const a = Math.PI / 2 + k / 5 * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const p = [ca * along - sa * across, sa * along + ca * across, .5 * u * u + gauss() * .02];
      const edge = Math.abs(v) > .94 || u > .97;
      return [tiltX(p, -.45), edge ? [2.6, 2.3, 2.5] : mix3([2.4, .5, 1.3], [2.6, 1.9, 2.3], u)];
    }
    if (q < .99) {
      const a = rand(0, TAU), t = Math.random(), r = t * .8, tip = t > .9;
      return [tiltX([Math.cos(a) * r, Math.sin(a) * r, t * .5], -.45), tip ? [2.6, 2.2, .6] : [2.4, 1.2, 1.4]];
    }
    return [[rand(-5, 5), rand(-3, 3), rand(-2, 2)], [2.6, 1.4, 2]];
  });
}

export const MORE_SHAPES = { heart, phoenix, sword, crown, butterfly, planet, blackhole, crystal, moon, tree, knot, dna, atom, star, sakura };
