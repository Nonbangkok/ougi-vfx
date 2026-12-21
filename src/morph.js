// A cloud of glowing points that morphs between shapes, with a lens depth of field:
// points away from the focal plane swell into soft discs.

import { compile, PROJ } from './gl.js';
import { rand, lerp, clamp, gauss, randUnit } from './math.js';
import { MORE_SHAPES } from './shapes.js';

const VS = `#version 300 es
layout(location=0) in vec3 aFrom; layout(location=1) in vec3 aTo; layout(location=2) in vec3 aCF;
layout(location=3) in vec3 aCT; layout(location=4) in vec3 aDir; layout(location=5) in float aR;
${PROJ}
uniform float uP, uBurst, uKick, uUnit, uGain; uniform vec3 uCenter; uniform vec2 uRot;
out vec3 vC; out float vA;
void main() {
  float k = clamp((uP - aR * .4) / .6, 0., 1.);
  float e = k < .5 ? 4. * k * k * k : 1. - pow(-2. * k + 2., 3.) / 2.;
  vec3 p = mix(aFrom, aTo, e);
  float b = sin(3.14159 * e);
  p += aDir * (b * uBurst * (.5 + aR) + uKick * (.6 + aR * 1.4));
  float sw = b * 1.4 * (aR - .5); p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;
  p += aDir * .025 * sin(uTime * 2. + aR * 40.);
  p.xz = mat2(cos(uRot.x), -sin(uRot.x), sin(uRot.x), cos(uRot.x)) * p.xz;
  p.yz = mat2(cos(uRot.y), -sin(uRot.y), sin(uRot.y), cos(uRot.y)) * p.yz;
  float blur = clamp(abs(p.z) * .32, 0., 3.2);
  vec4 c = proj(uCenter + vec3(p.x, -p.y, p.z) * uUnit);
  gl_Position = c;
  gl_PointSize = max((.9 + blur * 4.) * uUnit * .03 * (.75 + aR * .6) * uF / c.w * uScale, 1.);
  vC = mix(aCF, aCT, e) * (1. + b * .8 + uKick * .6);
  vA = (1. / (1. + blur * blur * 2.2)) * (.6 + .4 * sin(uTime * 3. + aR * 90.)) * uGain;
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vC; in float vA; out vec4 o;
void main() { vec2 q = gl_PointCoord - .5; float d = length(q); float a = smoothstep(.5, .36, d) * .55 + smoothstep(.5, 0., d) * .45; if (a < .01) discard; o = vec4(vC * a * vA * .32, 1.); }`;

// ---- shapes, authored in local units (x roughly -5..5, y up) ----
const out = N => ({ pos: new Float32Array(N * 3), col: new Float32Array(N * 3) });
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function textShape(N, str, font) {
  const W = 1600, H = 420, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  let fs = 300;
  x.font = `italic 900 ${fs}px ${font}`;
  const w = x.measureText(str).width;
  if (w > 1500) { fs *= 1500 / w; x.font = `italic 900 ${fs}px ${font}`; }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(str, W / 2, H / 2);
  const d = x.getImageData(0, 0, W, H).data, P = [];
  for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) if (d[(y * W + xx) * 4 + 3] > 128) P.push(xx, y);
  const o = out(N), n = P.length / 2;
  for (let i = 0; i < N; i++) {
    const j = n ? (Math.random() * n | 0) * 2 : -1;
    const px = j >= 0 ? P[j] : W / 2 + rand(-200, 200), py = j >= 0 ? P[j + 1] : H / 2 + rand(-30, 30);
    o.pos.set([(px - W / 2) / 160 + rand(-.01, .01), -(py - H / 2) / 160, rand(-.25, .25)], i * 3);
    const t = clamp((px - 200) / 1200, 0, 1), sp = Math.random() < .04;
    o.col.set(sp ? [2.5, 2.5, 2.5] : [.95, lerp(.55, .2, t), lerp(.15, .6, t)], i * 3);
  }
  return o;
}

function galaxy(N) {
  const o = out(N), arms = 4, tilt = .5;
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 1.4) * 5, arm = (Math.random() * arms | 0) / arms * Math.PI * 2;
    const a = arm + r * 1.15 + gauss() * .6 / (r * .4 + .5);
    const y = gauss() * .2 * (1 - r / 5.5) + (r < .6 ? gauss() * .3 : 0);
    const X = Math.cos(a) * r, Z = Math.sin(a) * r;
    o.pos.set([X, y * Math.cos(tilt) - Z * Math.sin(tilt), y * Math.sin(tilt) + Z * Math.cos(tilt)], i * 3);
    const t = r / 5, hot = Math.random() < .05;
    o.col.set((hot ? [2.4, .6, 1.4] : [lerp(2.6, .5, t), lerp(2, .8, t), lerp(1.2, 2.6, t)]).map(v => v * .6), i * 3);
  }
  return o;
}

function lotus(N) {
  const o = out(N), L = [{ n: 8, R: 3, lift: .5 }, { n: 10, R: 2.3, lift: 1 }, { n: 12, R: 1.5, lift: 1.5 }], tilt = .55;
  for (let i = 0; i < N; i++) {
    let X, Y, Z, c;
    const q = Math.random();
    if (q < .78) {
      const li = Math.random() < .4 ? 0 : Math.random() < .55 ? 1 : 2, l = L[li], j = Math.random() * l.n | 0, u = Math.sqrt(Math.random()), v = rand(-1, 1);
      const th = j / l.n * Math.PI * 2 + li * .3 + v * (Math.PI / l.n) * .95 * Math.sin(Math.PI * Math.pow(u, .75)), r = u * l.R;
      X = Math.cos(th) * r; Z = Math.sin(th) * r; Y = l.lift * u * u * 1.5 + rand(-.03, .03) - 1;
      c = [lerp(1.6, 2.6, u), lerp(.3, 1.6, u), lerp(.7, 1.9, u)];
    } else if (q < .9) {
      const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * .55;
      X = Math.cos(a) * r; Z = Math.sin(a) * r; Y = -.7 + rand(0, .15); c = [2.6, 1.8, .4];
    } else {
      const d = mul(randUnit(), rand(1.5, 5));
      X = d[0]; Y = d[1] * .6; Z = d[2]; c = [1.2, .8, .4];
    }
    o.pos.set([X, Y * Math.cos(tilt) - Z * Math.sin(tilt), Y * Math.sin(tilt) + Z * Math.cos(tilt)], i * 3);
    o.col.set(c.map(v => v * .6), i * 3);
  }
  return o;
}

function dragon(N) {
  const o = out(N), C = s => [(s - .5) * 8.6, Math.sin(s * Math.PI * 2.6) * 1.1 + .2, Math.cos(s * Math.PI * 2) * 1.6];
  const rad = s => .05 + .3 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), .7);
  const frame = s => {
    const T = norm(sub(C(Math.min(1, s + .002)), C(Math.max(0, s - .002)))), Nn = norm(cross(T, [0, 1, 0]));
    return [T, Nn, cross(Nn, T)];
  };
  const [hT, hN, hB] = frame(1), head = add(C(1), mul(hT, .3));
  const V = (p, a, b, c) => add(add(add(p, mul(hT, a)), mul(hN, b)), mul(hB, c));
  for (let i = 0; i < N; i++) {
    const q = Math.random();
    let p, c;
    if (q < .6) {
      const s = Math.random() * .985, ph = rand(0, 6.283), [, Nn, B] = frame(s), r = rad(s) * (1 + .12 * Math.max(0, Math.sin(ph * 7 + s * 220)));
      p = add(add(C(s), mul(Nn, Math.cos(ph) * r)), mul(B, Math.sin(ph) * r));
      const belly = Math.max(0, -Math.sin(ph));
      c = [lerp(1.1, 1.25, belly), lerp(.5, .95, belly), lerp(.1, .45, belly)];
    } else if (q < .72) {
      const s = Math.random() * .95, [, , B] = frame(s), tooth = 1 - (s * 52 % 1) * 2, h = (.1 + .38 * Math.sin(Math.PI * s)) * Math.max(0, tooth) * Math.random();
      p = add(C(s), mul(B, rad(s) + h)); c = [1.5, .35, .12];
    } else if (q < .82) {
      const u = randUnit(), jaw = u[1] < -.1 && u[0] > -.2;
      p = V(head, u[0] * .62, u[2] * .32, u[1] * .3 + (jaw ? -.12 * (u[0] + .2) : 0)); c = [1.25, .7, .2];
    } else if (q < .865) {
      const side = Math.random() < .5 ? 1 : -1, t = Math.random();
      p = V(head, -.2 - t * 1.1, side * (.18 + t * .35), .25 + t * .55 - t * t * .3); c = [1.4, 1.2, .8];
    } else if (q < .9) {
      const side = Math.random() < .5 ? 1 : -1, t = Math.random();
      p = V(head, .55 - t * 2.6, side * (.25 + t * .7), -.1 + Math.sin(t * 7) * .35 * t); c = [1.1, .85, .5];
    } else if (q < .905) {
      const side = Math.random() < .5 ? 1 : -1;
      p = V(head, .12 + rand(-.04, .04), side * .3, .12 + rand(-.03, .03)); c = [3, .9, .4];
    } else {
      p = add(C(Math.random()), mul(randUnit(), rand(.45, 1.4))); c = [.9, .3, .08];
    }
    o.pos.set(p, i * 3);
    o.col.set(c.map(v => v * .45), i * 3);
  }
  return o;
}

const MAKERS = { galaxy, lotus, dragon, ...MORE_SHAPES };
export const SHAPES = Object.keys(MAKERS);
const shapeCache = new Map();

// spec: "galaxy" | "lotus" | "dragon" | "text:Your words"
export function makeShape(spec, N, font = 'sans-serif') {
  spec = String(spec || '').trim();
  const key = spec + '|' + N + '|' + font;
  if (shapeCache.has(key)) return shapeCache.get(key);
  const s = spec.startsWith('text:') ? textShape(N, spec.slice(5) || ' ', font) : (MAKERS[spec.toLowerCase()] || galaxy)(N);
  if (shapeCache.size > 24) shapeCache.clear();
  shapeCache.set(key, s);
  return s;
}

export class MorphLayer {
  constructor(S, el, N) {
    const gl = this.gl = S.gl;
    this.S = S; this.el = el; this.N = N;
    if (!S.cache.has('morphProg')) S.cache.set('morphProg', compile(gl, VS, FS));
    this.prog = S.cache.get('morphProg');
    this.to = new Float32Array(N * 3); this.from = new Float32Array(N * 3);
    this.ct = new Float32Array(N * 3); this.cf = new Float32Array(N * 3);
    const dir = new Float32Array(N * 3), r = new Float32Array(N);
    for (let i = 0; i < N; i++) { dir.set(mul(randUnit(), rand(.3, 1)), i * 3); r[i] = Math.random(); }
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.bufs = [this.from, this.to, this.cf, this.ct, dir, r].map((arr, loc) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, loc < 4 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, loc === 5 ? 1 : 3, gl.FLOAT, false, 0, 0);
      return b;
    });
    gl.bindVertexArray(null);
    this.p = 1; this.queued = null; this.kick = 0; this.burst = 1.8;
    this.mx = 0; this.my = 0; this.yaw = 0; this.pitch = 0; this.spin = 0; this.t = 0;
    this.visible = true; this.dead = false; this.name = '';
  }

  upload() {
    const gl = this.gl;
    [this.from, this.to, this.cf, this.ct].forEach((arr, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); });
  }

  set(shape, name) {
    this.from.set(shape.pos); this.to.set(shape.pos); this.cf.set(shape.col); this.ct.set(shape.col);
    this.upload(); this.p = 1; this.name = name;
  }

  morphTo(shape, name) {
    if (this.p < 1) { this.queued = [shape, name]; return; }
    this.from.set(this.to); this.cf.set(this.ct); this.to.set(shape.pos); this.ct.set(shape.col);
    this.upload(); this.p = 0; this.name = name;
    this.burst = name === 'galaxy' ? 2.6 : 1.8;
  }

  active() { return !this.dead && this.visible; }

  update(dt) {
    this.t += dt;
    if (this.p < 1) {
      this.p = Math.min(1, this.p + dt / 2.4);
      if (this.p >= 1 && this.queued) { const [s, n] = this.queued; this.queued = null; this.morphTo(s, n); }
    }
    this.kick *= Math.pow(.04, dt);
    if (this.name === 'galaxy') this.spin += dt * .05;
    const ty = this.mx * .9 + Math.sin(this.t * .25) * .35 + this.spin, tp = this.my * .5 + Math.sin(this.t * .17) * .08;
    const k = Math.min(1, dt * 4);
    this.yaw += (ty - this.yaw) * k;
    this.pitch += (tp - this.pitch) * k;
    this.onUpdate?.(dt);
  }

  draw(gl, S) {
    const r = this.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width < 2) return;
    const unit = Math.min(r.width / 10.5, r.height / 6.2), pr = this.prog, u = pr.u;
    S.setCommon(pr);
    gl.uniform1f(u.uP ?? null, this.p);
    gl.uniform1f(u.uBurst ?? null, this.burst);
    gl.uniform1f(u.uKick ?? null, this.kick);
    gl.uniform1f(u.uUnit ?? null, unit);
    gl.uniform1f(u.uGain ?? null, clamp(Math.pow(90000 / this.N, .7), .3, 4));
    gl.uniform3f(u.uCenter ?? null, r.left + r.width / 2 + S.view[0], r.top + r.height / 2 + S.view[1], 0);
    gl.uniform2f(u.uRot ?? null, this.yaw, this.pitch);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.bindVertexArray(null);
  }

  dispose() {
    this.dead = true;
    this.bufs.forEach(b => this.gl.deleteBuffer(b));
    this.gl.deleteVertexArray(this.vao);
  }
}
