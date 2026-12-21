// The one full-viewport WebGL2 layer every effect draws into.
// It sits over the page with mix-blend-mode: screen, so black is invisible and light adds.
// It only runs while something is on screen, then hides itself.

import { sfx } from './audio.js';
import { compile, makeTarget, deleteTarget, canvasTexture, FS_VS, NOISE, PROJ } from './gl.js';
import { Batch } from './batch.js';
import { Particles } from './particles.js';
import { clamp, easeOut } from './math.js';

const QUAD_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aCol;
layout(location=3) in vec4 aPrm; layout(location=4) in float aKind;
${PROJ}
out vec2 vUv; out vec4 vCol; out vec4 vPrm; flat out int vKind;
void main() { vUv = aUv; vCol = aCol; vPrm = aPrm; vKind = int(aKind + .5); gl_Position = proj(aPos); }`;

const QUAD_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec4 vCol; in vec4 vPrm; flat in int vKind;
uniform sampler2D uTex; uniform float uTime;
out vec4 o;
${NOISE}
void main() {
  vec4 t = texture(uTex, vUv);
  vec2 q = vUv * 2. - 1.; float r = length(q); float a = 0.;
  if (vKind == 0) {            // soft glow disc
    a = pow(max(0., 1. - r), vPrm.x > 0. ? vPrm.x : 2.);
  } else if (vKind == 1) {     // thin ring
    float th = max(vPrm.x, .004); float x = (r - (1. - th * 2.5)) / th; a = exp(-x * x);
  } else if (vKind == 2) {     // energy shell: bright rim, optional hot core
    if (r > 1.) discard;
    a = (pow(r, vPrm.x) + vPrm.y * (1. - r) * (1. - r)) * smoothstep(1., .94, r);
  } else if (vKind == 3) {     // flowing energy ribbon: beams, pillars, bolts
    float y = abs(vUv.y * 2. - 1.);
    float n = noise(vec2(vUv.x * vPrm.x - uTime * vPrm.z, vUv.y * 4.)) * .65
            + noise(vec2(vUv.x * vPrm.x * 2.3 - uTime * vPrm.z * 1.7, vUv.y * 9.)) * .35;
    float edge = exp(-y * y * 3.) * (.25 + n * n * 1.8) * smoothstep(1., .7, y);
    float core = exp(-y * y * 26.) * vPrm.y * (.6 + n * .6);
    float along = vPrm.w > 0. ? pow(max(1. - vUv.x, 0.), vPrm.w) : 1.;
    o = vec4((vCol.rgb * edge + vec3(core)) * along * vCol.a, 1.);
    return;
  } else if (vKind == 4) {     // line art that draws itself around the circle
    float m = t.r * t.a;
    float ang = fract(atan(q.y, q.x) / 6.28318 + .25);
    float vis = step(ang, vPrm.x);
    float front = exp(-abs(vPrm.x - ang) * 50.) * step(vPrm.x, .999) * step(.001, vPrm.x) * vPrm.y;
    a = m * (vis + front);
  } else {                     // plain sprite
    a = t.r * t.a;
  }
  o = vec4(vCol.rgb * a * vCol.a, 1.);
}`;

const PT_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aCol; layout(location=2) in float aSize; layout(location=3) in float aAlpha;
${PROJ}
out vec3 vC; out float vA;
void main() { vec4 c = proj(aPos); gl_Position = c; gl_PointSize = max(aSize * uF / c.w * uScale, 1.); vC = aCol; vA = aAlpha; }`;

const PT_FS = `#version 300 es
precision highp float;
in vec3 vC; in float vA; out vec4 o;
void main() { vec2 p = gl_PointCoord - .5; float a = smoothstep(.5, 0., length(p)); a *= a; if (a * vA < .003) discard; o = vec4(vC * a * vA, 1.); }`;

const PRE_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThreshold, uClamp;
in vec2 vUv; out vec4 o;
void main() {
  vec3 c = (texture(uTex, vUv + uTexel * vec2(-.5, -.5)).rgb + texture(uTex, vUv + uTexel * vec2(.5, -.5)).rgb
          + texture(uTex, vUv + uTexel * vec2(-.5, .5)).rgb + texture(uTex, vUv + uTexel * vec2(.5, .5)).rgb) * .25;
  float m = max(c.r, max(c.g, c.b)); if (m > uClamp) c *= uClamp / m;
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThreshold * .5, 0., uThreshold); soft = soft * soft / (4. * uThreshold + 1e-4);
  o = vec4(c * max(soft, br - uThreshold) / max(br, 1e-4), 1.);
}`;

const DOWN_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uTexel; in vec2 vUv; out vec4 o;
vec3 T(float x, float y) { return texture(uTex, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 c = T(0., 0.) * .125 + (T(-2., 2.) + T(2., 2.) + T(-2., -2.) + T(2., -2.)) * .03125
         + (T(0., 2.) + T(-2., 0.) + T(2., 0.) + T(0., -2.)) * .0625 + (T(-1., 1.) + T(1., 1.) + T(-1., -1.) + T(1., -1.)) * .125;
  o = vec4(c, 1.);
}`;

const UP_FS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uWeight; in vec2 vUv; out vec4 o;
vec3 T(float x, float y) { return texture(uTex, vUv + vec2(x, y) * uTexel).rgb; }
void main() {
  vec3 c = T(-1., 1.) + T(0., 1.) * 2. + T(1., 1.) + T(-1., 0.) * 2. + T(0., 0.) * 4. + T(1., 0.) * 2. + T(-1., -1.) + T(0., -1.) * 2. + T(1., -1.);
  o = vec4(c / 16. * uWeight, 1.);
}`;

const COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uScene, uBloom; uniform float uBloomStr, uCA, uFlash, uAspect, uExposure; uniform vec4 uWaves[4], uRays[2];
in vec2 vUv; out vec4 o;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 uv = vUv;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i]; if (abs(w.w) <= .001) continue;
    vec2 d = uv - w.xy; d.x *= uAspect; float r = length(d); float x = r - w.z;
    float f = exp(-x * x * 500.) * w.w; vec2 n = d / (r + 1e-4); n.x /= uAspect; uv -= n * f * .04;
  }
  vec2 c = uv - .5; vec2 off = c * uCA * (1. + length(c) * 3.) * 4.;
  vec3 s = vec3(texture(uScene, uv + off).r, texture(uScene, uv).g, texture(uScene, uv - off).b);
  vec3 b = vec3(texture(uBloom, uv + off).r, texture(uBloom, uv).g, texture(uBloom, uv - off).b);
  // god rays: march toward each ray source through the scene's brightest pixels, so light streaks outward
  vec3 g = vec3(0.);
  for (int i = 0; i < 2; i++) {
    vec4 r = uRays[i]; if (r.z <= .001) continue;
    vec2 e = uv - r.xy, d = e * .7 / 28.; vec2 p = uv; float w = 1.; vec3 a = vec3(0.);
    for (int j = 0; j < 28; j++) { p -= d; a += max(texture(uScene, p).rgb - .9, 0.) * w; w *= .94; }
    e.x *= uAspect;
    g += a * r.z / (12. * (1. + 4. * length(e)));
  }
  vec3 col = aces((s + b * uBloomStr + g) * uExposure + uFlash);
  col = max(col - .004, 0.) * 1.004; // keep the faint halo from greying the page
  o = vec4(pow(col, vec3(1. / 2.2)), 1.);
}`;

const FOV = 40 * Math.PI / 180;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  constructor() {
    this.ok = false;
    const cv = this.canvas = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.dataset.ougi = '';
    Object.assign(cv.style, {
      position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', pointerEvents: 'none',
      zIndex: '2147483000', mixBlendMode: 'screen', display: 'none',
    });
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float');
    try {
      this.progQuad = compile(gl, QUAD_VS, QUAD_FS);
      this.progPt = compile(gl, PT_VS, PT_FS);
      this.progPre = compile(gl, FS_VS, PRE_FS);
      this.progDown = compile(gl, FS_VS, DOWN_FS);
      this.progUp = compile(gl, FS_VS, UP_FS);
      this.progComp = compile(gl, FS_VS, COMP_FS);
    } catch (e) {
      console.warn(e);
      return;
    }
    this.tri = gl.createVertexArray();
    gl.bindVertexArray(this.tri);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.white = this.solid([255, 255, 255, 255]);
    this.black = this.solid([0, 0, 0, 255]);
    this.batch = new Batch(gl, 240000);
    this.particles = new Particles(gl);
    this.tasks = [];
    this.layers = [];
    this.waves = [];
    this.waveData = new Float32Array(16);
    this.rayList = [];
    this.rayData = new Float32Array(8);
    this.cache = new Map();
    this.time = 0;
    this.shakeAmt = 0;
    this.flashAmt = 0;
    this.caAmt = 0;
    this.offset = [0, 0];
    this.bloomStr = .18;
    // juice scales flash, shake, shockwaves and colour fringing; density scales particle counts;
    // exposure scales the whole layer's brightness.
    // anchor: 'page' keeps each effect where it was cast as the page scrolls; 'screen' pins it to the viewport.
    this.config = { shakePage: false, juice: 1, density: 1, exposure: 1, anchor: 'page' };
    // Positions are stored in page px. Each task remembers the scroll position it was created at (its
    // origin), so skill code can keep working in plain viewport px; the render subtracts the live scroll.
    this.ctx = null;
    this.liveNext = false;
    // quiet: tasks created while it is set make no sound (the showcase loops).
    this.quiet = false;
    this.view = [0, 0];
    this.drawOrg = [0, 0];
    this.running = false;
    this.dirty = true;
    this.tick = this.tick.bind(this);
    addEventListener('resize', () => { this.dirty = true; });
    this.ok = true;
  }

  solid(rgba) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  }

  // px per effect unit, so effects keep their proportions on any screen.
  get u() { return clamp(Math.min(innerWidth, innerHeight) / 11, 36, 96); }
  get reduced() { return reduced(); }

  texture(canvas) { return canvasTexture(this.gl, canvas); }
  deleteTexture(t) { this.gl.deleteTexture(t); }

  // ---- timeline ----
  add(dur, fn, end) {
    const k = { t: 0, dur, fn, end, org: this.liveNext ? null : this.ctx || this.scrollNow(), quiet: this.quiet };
    this.tasks.push(k); this.wake(); return k;
  }
  /** Current scroll, or [0, 0] when effects are pinned to the screen. */
  scrollNow() { return this.config.anchor === 'screen' ? [0, 0] : [scrollX, scrollY]; }
  /** Run fn with everything it creates anchored to the page at the current scroll position. */
  here(fn, quiet = false) {
    const o = this.scrollNow(), prev = this.ctx, pq = this.quiet;
    this.ctx = o; this.quiet = quiet; this.setDraw(o);
    try { return fn(); } finally { this.ctx = prev; this.quiet = pq; }
  }
  /** Run fn with the tasks it adds following the screen instead (cut-in lines, a charge aura on a live button). */
  live(fn) { this.liveNext = true; try { return fn(); } finally { this.liveNext = false; } }
  setDraw(o) { this.drawOrg = o; this.batch.ox = o[0]; this.batch.oy = o[1]; this.particles.ox = o[0]; this.particles.oy = o[1]; }
  after(d, fn) { this.add(d, null, fn); }
  addLayer(l) { if (l.org === undefined) l.org = this.liveNext ? null : this.ctx; if (l.quiet === undefined) l.quiet = this.quiet; this.layers.push(l); this.wake(); return l; }

  // ---- camera juice ----
  get density() { return (reduced() ? .33 : 1) * this.config.density; }
  shake(px) { if (!reduced()) { this.shakeAmt = Math.max(this.shakeAmt, px * this.config.juice); this.wake(); } }
  flash(v) { v *= this.config.juice; this.flashAmt = Math.max(this.flashAmt, reduced() ? Math.min(v, .2) : v); this.wake(); }
  ca(v) { if (!reduced()) this.caAmt = Math.max(this.caAmt, v * this.config.juice ** 2); }
  wave(x, y, s = 1, dur = .9) {
    if (s > .2) sfx(this, 'boom', s, x); else if (s < -.2) sfx(this, 'suck', x);
    s *= this.config.juice;
    if (reduced() || Math.abs(s) < .05) return;
    this.waves.push({ x: x + this.drawOrg[0], y: y + this.drawOrg[1], t: 0, dur, s });
    if (this.waves.length > 4) this.waves.shift();
    this.wake();
  }

  /** God rays streaming out from (x, y) in viewport px. Two can run at once. */
  rays(x, y, s = 1, dur = 1.2) {
    sfx(this, 'shine', x);
    s *= this.config.juice;
    if (reduced() || s < .05) return;
    this.rayList.push({ x: x + this.drawOrg[0], y: y + this.drawOrg[1], t: 0, dur, s });
    if (this.rayList.length > 2) this.rayList.shift();
    this.wake();
  }

  wake() {
    if (!this.ok || this.running) return;
    if (!this.canvas.isConnected) document.documentElement.appendChild(this.canvas);
    this.running = true;
    this.canvas.style.display = 'block';
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }

  isActive() {
    return this.tasks.length > 0 || this.particles.alive > 0 || this.waves.length > 0 || this.rayList.length > 0 ||
      this.flashAmt > .005 || this.shakeAmt > .2 || this.layers.some(l => l.active());
  }

  tick(now) {
    const dt = Math.min(.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    if (this.dirty || this.W !== innerWidth || this.H !== innerHeight) this.resize();
    this.update(dt);
    this.render();
    if (this.isActive()) requestAnimationFrame(this.tick);
    else {
      this.running = false;
      this.canvas.style.display = 'none';
      this.pageShake(0, 0);
    }
  }

  resize() {
    const gl = this.gl, W = innerWidth, H = innerHeight;
    const s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / Math.max(1, W * H)));
    this.W = W; this.H = H; this.scale = s; this.F = H / 2 / Math.tan(FOV / 2);
    const w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
    this.canvas.width = w; this.canvas.height = h;
    deleteTarget(gl, this.scene);
    (this.levels || []).forEach(t => deleteTarget(gl, t));
    this.scene = makeTarget(gl, w, h, this.hdr);
    this.levels = [];
    let lw = w >> 1, lh = h >> 1;
    while (this.levels.length < 7 && lw >= 4 && lh >= 4) { this.levels.push(makeTarget(gl, lw, lh, this.hdr)); lw >>= 1; lh >>= 1; }
    this.dirty = false;
  }

  update(dt) {
    const now = this.scrollNow();
    this.batch.reset();
    const list = this.tasks, keep = [];
    this.tasks = [];
    for (const k of list) {
      k.t += dt;
      const done = k.t >= k.dur;
      const o = k.org || now;
      this.ctx = o; this.quiet = k.quiet; this.setDraw(o);
      if (k.fn) k.fn(k.dur > 0 ? Math.min(1, k.t / k.dur) : 1, dt, k.t);
      if (done) k.end?.(); else keep.push(k);
    }
    this.tasks = keep.concat(this.tasks);
    this.layers = this.layers.filter(l => !l.dead);
    for (const l of this.layers.slice()) if (l.active()) { const o = l.org || now; this.ctx = l.org || null; this.quiet = !!l.quiet; this.setDraw(o); l.update(dt, this); }
    this.ctx = null; this.quiet = false; this.setDraw(now);
    this.particles.update(dt);

    this.shakeAmt *= Math.pow(.015, dt);
    this.flashAmt *= Math.pow(.012, dt);
    this.caAmt *= Math.pow(.02, dt);
    const s = this.shakeAmt > .2 ? this.shakeAmt : 0;
    this.offset[0] = (Math.random() * 2 - 1) * s;
    this.offset[1] = (Math.random() * 2 - 1) * s;
    this.pageShake(this.offset[0], this.offset[1]);
    this.rayList = this.rayList.filter(r => (r.t += dt) < r.dur);
    this.rayData.fill(0);
    const uvX = x => (x - now[0]) / innerWidth, uvY = y => 1 - (y - now[1]) / innerHeight;
    this.rayList.forEach((r, i) => { const k = r.t / r.dur; this.rayData.set([uvX(r.x), uvY(r.y), r.s * Math.min(1, r.t * 12) * (1 - k) * (1 - k), 0], i * 4); });
    this.waves = this.waves.filter(w => (w.t += dt) < w.dur);
    this.waveData.fill(0);
    this.waves.forEach((w, i) => { const k = w.t / w.dur; this.waveData.set([uvX(w.x), uvY(w.y), easeOut(k) * .85, w.s * (1 - k)], i * 4); });
  }

  pageShake(x, y) {
    if (!this.config.shakePage || !document.body) return;
    document.body.style.translate = x || y ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : '';
  }

  setCommon(pr) {
    const gl = this.gl, u = pr.u;
    gl.useProgram(pr.p);
    gl.uniform2f(u.uRes ?? null, this.W, this.H);
    gl.uniform1f(u.uF ?? null, this.F);
    gl.uniform2f(u.uOff ?? null, this.offset[0] - this.view[0], this.offset[1] - this.view[1]);
    gl.uniform1f(u.uScale ?? null, this.scale);
    gl.uniform1f(u.uTime ?? null, this.time);
  }

  pass(pr, tgt, texs, unis) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fbo : null);
    if (tgt) gl.viewport(0, 0, tgt.w, tgt.h); else gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(pr.p);
    let unit = 0;
    for (const k in texs) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texs[k]); gl.uniform1i(pr.u[k] ?? null, unit++); }
    for (const k in unis) {
      const v = unis[k], loc = pr.u[k] ?? null;
      if (v instanceof Float32Array) gl.uniform4fv(loc, v);
      else if (Array.isArray(v)) gl.uniform2fv(loc, v);
      else gl.uniform1f(loc, v);
    }
    gl.bindVertexArray(this.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  render() {
    this.view = this.scrollNow();
    const gl = this.gl, sc = this.scene, L = this.levels;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo);
    gl.viewport(0, 0, sc.w, sc.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.setCommon(this.progQuad);
    gl.uniform1i(this.progQuad.u.uTex ?? null, 0);
    this.batch.draw(this.white);
    this.setCommon(this.progPt);
    this.particles.draw();
    for (const l of this.layers) if (l.draw && l.active()) l.draw(gl, this);
    gl.disable(gl.BLEND);

    if (L.length) {
      this.pass(this.progPre, L[0], { uTex: sc.tex }, { uTexel: [1 / sc.w, 1 / sc.h], uThreshold: .35, uClamp: 2 });
      for (let i = 1; i < L.length; i++) this.pass(this.progDown, L[i], { uTex: L[i - 1].tex }, { uTexel: [1 / L[i - 1].w, 1 / L[i - 1].h] });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = L.length - 1; i > 0; i--) this.pass(this.progUp, L[i - 1], { uTex: L[i].tex }, { uTexel: [1 / L[i].w, 1 / L[i].h], uWeight: 1 });
      gl.disable(gl.BLEND);
    }
    this.pass(this.progComp, null, { uScene: sc.tex, uBloom: L.length ? L[0].tex : this.black }, {
      uBloomStr: this.bloomStr + Math.min(this.flashAmt, 2) * .05,
      uCA: .0005 + this.caAmt,
      uFlash: Math.min(this.flashAmt, 2) * .05,
      uExposure: this.config.exposure,
      uAspect: this.W / this.H,
      uWaves: this.waveData,
      uRays: this.rayData,
    });
  }
}

let stage = null;
export function getStage() {
  if (typeof document === 'undefined') return null;
  if (!stage) stage = new Stage();
  return stage.ok ? stage : null;
}
