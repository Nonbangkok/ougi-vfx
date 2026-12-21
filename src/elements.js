// <ougi-ult>, <ougi-summon> and <ougi-morph>.

import { getStage } from './stage.js';
import { palette } from './palette.js';
import { KIND } from './batch.js';
import { rand, pick, clamp, easeOut, easeIO, planePoint, centerOf } from './math.js';
import { ring, shell, burst, pillar } from './prims.js';
import { chargeAura, fizzle } from './skills.js';
import { MOVES, perform } from './moves.js';
import { MagicCircle, glyphTextures } from './circle.js';
import { MorphLayer, makeShape } from './morph.js';
import { sfx } from './audio.js';

const WHITE = [2.6, 2.6, 2.6];
const define = (name, cls) => { if (!customElements.get(name)) customElements.define(name, cls); };
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };

/* ------------------------------------------------------------------ */
/* <ougi-ult skill="beam|nova|pillars|storm" target="#css" color charge size> */

const ULT_CSS = `
:host { display: inline-block; --ougi-c: #6cf; --lv: 0; --sx: 0px; --sy: 0px; }
:host([disabled]) { opacity: .45; pointer-events: none; }
button {
  all: unset; box-sizing: border-box; position: relative; display: inline-flex; align-items: center; gap: .6em;
  cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: none;
  font: inherit; font-weight: 600; letter-spacing: .03em; color: #fff;
  padding: .95em 1.7em 1.15em; border-radius: 999px;
  background: radial-gradient(120% 140% at 50% 120%, color-mix(in srgb, var(--ougi-c) calc(var(--lv) * 45%), #14151f) 0%, #0c0d14 70%);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--ougi-c) 35%, rgba(255,255,255,.08)) inset,
              0 0 calc(6px + var(--lv) * 44px) color-mix(in srgb, var(--ougi-c) calc(25% + var(--lv) * 60%), transparent);
  transform: translate(var(--sx), var(--sy)) scale(calc(1 - var(--lv) * .045));
  transition: box-shadow .2s;
}
button:focus-visible { outline: 2px solid var(--ougi-c); outline-offset: 4px; }
.bar { position: absolute; left: 1.4em; right: 1.4em; bottom: .45em; height: 3px; border-radius: 3px; background: rgba(255,255,255,.1); overflow: hidden; }
.bar i { display: block; height: 100%; width: calc(var(--lv) * 100%); background: var(--ougi-c); box-shadow: 0 0 10px var(--ougi-c); }
:host([data-full]) button { animation: ready .18s infinite alternate; }
@keyframes ready { to { box-shadow: 0 0 0 1px #fff inset, 0 0 60px var(--ougi-c); } }
@media (prefers-reduced-motion: reduce) { button { transform: none; } :host([data-full]) button { animation: none; } }
`;

class OugiUlt extends HTMLElement {
  static get observedAttributes() { return ['color', 'skill']; }

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${ULT_CSS}</style><button part="button" type="button"><slot>Ultimate</slot><span class="bar" part="bar"><i></i></span></button>`;
    this.btn = root.querySelector('button');
    this.level = 0;
    this.charging = false;
    this.onDown = e => { if (e.button !== 0) return; e.preventDefault(); this.btn.setPointerCapture?.(e.pointerId); this.start(); };
    this.onUp = () => this.release();
    this.onKeyDown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.start(); } };
    this.onKeyUp = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.release(); } };
  }

  connectedCallback() {
    const b = this.btn;
    b.addEventListener('pointerdown', this.onDown);
    b.addEventListener('pointerup', this.onUp);
    b.addEventListener('pointercancel', this.onUp);
    b.addEventListener('keydown', this.onKeyDown);
    b.addEventListener('keyup', this.onKeyUp);
    b.addEventListener('blur', this.onUp);
    this.applyColor();
  }

  disconnectedCallback() {
    const b = this.btn;
    b.removeEventListener('pointerdown', this.onDown);
    b.removeEventListener('pointerup', this.onUp);
    b.removeEventListener('pointercancel', this.onUp);
    b.removeEventListener('keydown', this.onKeyDown);
    b.removeEventListener('keyup', this.onKeyUp);
    b.removeEventListener('blur', this.onUp);
    this.charging = false;
    cancelAnimationFrame(this.raf);
    this.aura?.stop();
  }

  attributeChangedCallback() { this.applyColor(); }

  get skill() { const s = (this.getAttribute('skill') || '').trim().toLowerCase(); return MOVES[s] ? s : 'beam'; }
  get pal() { return palette(this.getAttribute('color') || MOVES[this.skill].color); }
  get chargeMs() { return Math.max(0, num(this.getAttribute('charge'), 900)); }
  get sizeK() { return Math.max(.1, num(this.getAttribute('size'), 1)); }

  applyColor() { this.style.setProperty('--ougi-c', this.pal.css); }

  start() {
    if (this.charging || this.hasAttribute('disabled')) return;
    this.charging = true;
    this.t0 = performance.now();
    this.level = 0;
    const S = getStage();
    if (S) this.aura = chargeAura(S, () => centerOf(this.btn), this.pal, S.u * .7 * this.sizeK);
    const loop = () => {
      if (!this.charging) return;
      const ms = this.chargeMs;
      this.level = ms ? Math.min(1, (performance.now() - this.t0) / ms) : 1;
      if (this.aura) this.aura.level = this.level;
      this.paint();
      if (!ms) { this.release(); return; }
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  paint() {
    const l = this.level, s = l * l * 2.5;
    this.style.setProperty('--lv', l.toFixed(3));
    this.style.setProperty('--sx', (this.charging ? rand(-s, s) : 0).toFixed(2) + 'px');
    this.style.setProperty('--sy', (this.charging ? rand(-s, s) : 0).toFixed(2) + 'px');
    this.toggleAttribute('data-full', this.charging && l >= 1);
  }

  release() {
    if (!this.charging) return;
    this.charging = false;
    cancelAnimationFrame(this.raf);
    this.aura?.stop();
    this.aura = null;
    const lv = this.level;
    this.level = 0;
    this.paint();
    if (lv >= 1) this.cast();
    else {
      const S = getStage();
      if (S && lv > .08) S.here(() => fizzle(S, centerOf(this.btn), { pal: this.pal, u: S.u * .7 * this.sizeK }), this.hasAttribute('muted'));
    }
  }

  // Fire the skill right now, skipping the hold.
  cast() {
    const skill = this.skill, S = getStage(), from = centerOf(this.btn);
    const sel = this.getAttribute('target');
    const tEl = sel ? document.querySelector(sel) : null;
    const to = tEl ? centerOf(tEl) : null;
    const onImpact = (at, i) => (tEl || this).dispatchEvent(new CustomEvent('ougi-impact', { bubbles: true, composed: true, detail: { skill, at, index: i, source: this } }));
    if (S) {
      const o = { pal: this.pal, u: S.u * this.sizeK, charge: 0, onImpact, quiet: this.hasAttribute('muted') };
      const m = MOVES[skill], away = [from[0] < innerWidth / 2 ? innerWidth * .85 : innerWidth * .15, from[1], 0];
      perform(S, skill, from, to || (m.ranged ? away : from), o, this.getAttribute('cinematic') ?? 'auto');
    }
    this.dispatchEvent(new CustomEvent('ougi-cast', { bubbles: true, composed: true, detail: { skill, target: tEl } }));
  }
}

/* ------------------------------------------------------------------ */
/* <ougi-summon value="0..1" color seed tilt inscription> */

const SPIN = [.12, -.22, .38, -.6];

class OugiSummon extends HTMLElement {
  static get observedAttributes() { return ['value', 'seed', 'inscription', 'pattern']; }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{display:inline-grid;place-items:center;width:260px;aspect-ratio:1;position:relative;vertical-align:middle}</style><slot></slot>`;
    this._v = 0;
    this.shown = [0, 0, 0, 0];
    this.rot = [0, 1, 2, 3].map(() => Math.random() * 6.283);
    this.lift = 0;
    this.boost = 1;
    this.busy = false;
    this.glyT = 0;
    this.visible = true;
  }

  get value() { return this._v; }
  set value(v) { this.setAttribute('value', v); }
  get tilt() { return clamp(num(this.getAttribute('tilt'), 0), 0, 85) * Math.PI / 180; }
  get pal() { return palette(this.getAttribute('color') || 'gold'); }

  attributeChangedCallback(name, _o, v) {
    if (name === 'value') {
      const prev = this._v;
      this._v = clamp(num(v, 0), 0, 1);
      if (prev < 1 && this._v >= 1) this.summon();
    } else this.rebuild();
  }

  connectedCallback() {
    const S = this.S = getStage();
    if (!S) return;
    this.rebuild();
    this.layer = S.addLayer({ active: () => this.visible && !!this.circle, update: dt => this.frame(dt) });
    this.io = new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) S.wake(); });
    this.io.observe(this);
  }

  disconnectedCallback() {
    this.io?.disconnect();
    if (this.layer) this.layer.dead = true;
    this.circle?.dispose();
    this.circle = null;
  }

  rebuild() {
    if (!this.S || !this.isConnected) return;
    this.circle?.dispose();
    const seed = parseInt(this.getAttribute('seed'), 10);
    this._seed = Number.isFinite(seed) ? seed : (this._seed ?? (Math.random() * 1e9 | 0));
    const px = Math.min(this.offsetWidth, this.offsetHeight) * (devicePixelRatio || 1), res = !px || px > 420 ? 1024 : px > 200 ? 512 : 256;
    this.circle = new MagicCircle(this.S, this._seed, { text: this.getAttribute('inscription') || '', font: getComputedStyle(this).fontFamily, style: (this.getAttribute('pattern') || '').trim().toLowerCase(), res });
  }

  get pattern() { return this.circle?.style || ''; }

  // A new random pattern.
  reroll() { this.setAttribute('seed', Math.random() * 1e9 | 0); }

  geometry() {
    const r = this.getBoundingClientRect();
    return { c: [r.left + r.width / 2, r.top + r.height / 2, 0], R: Math.min(r.width, r.height) / 2 * .98, r };
  }

  frame(dt) {
    const S = this.S, { c, R, r } = this.geometry();
    if (r.bottom < -R || r.top > innerHeight + R) return;
    const tilt = this.tilt, pal = this.pal, u = R / 3.2;
    const n = [0, -Math.sin(tilt), Math.cos(tilt)];
    for (let i = 0; i < 4; i++) {
      const target = this.busy ? 1 : clamp(this._v * 4 - i, 0, 1);
      this.shown[i] += (target - this.shown[i]) * Math.min(1, dt * 6);
    }
    this.boost = 1 + (this.boost - 1) * Math.pow(.25, dt);
    for (let i = 0; i < 4; i++) this.rot[i] += SPIN[i] * dt * this.boost;
    const prog = (this.shown[0] + this.shown[1] + this.shown[2] + this.shown[3]) / 4;
    this.circle.draw(c, R, { tilt, reveal: this.shown, rot: this.rot, lift: this.lift * u * .5, shrink: this.lift, color: pal.main, I: .75 });
    S.batch.plane(c, R * 1.3, tilt, 0, pal.deep, .05 + prog * .07 + this.lift * .1, [2.2], KIND.GLOW);
    const motes = Math.floor(dt * 90 * prog * S.density + Math.random() * prog);
    for (let i = 0; i < motes; i++) {
      const a = rand(0, 6.283), rr = Math.sqrt(Math.random()) * R * .95, p = planePoint(c, tilt, Math.cos(a) * rr, Math.sin(a) * rr), s = rand(.3, 1.2) * u * (1 + this.lift);
      S.particles.emit(p[0], p[1], p[2], n[0] * s, n[1] * s - u * .2, n[2] * s, { life: rand(1.5, 3.5), size: rand(.03, .07) * u, color: pal.main, drag: .995 });
    }
    if (prog > .25 && (this.glyT += dt) > .35) { this.glyT = 0; this.glyph(c, R, tilt, pal, .5); }
  }

  glyph(c, R, tilt, pal, speed) {
    const S = this.S, tex = pick(glyphTextures(S)), u = R / 3.2;
    const a = rand(0, 6.283), rr = rand(.15, .95) * R, p = planePoint(c, tilt, Math.cos(a) * rr, Math.sin(a) * rr);
    const n = [0, -Math.sin(tilt), Math.cos(tilt)], up = tilt > .5 ? [0, -1, 0] : [n[0], n[1] - .5, n[2]];
    const size = rand(.11, .19) * u, dur = rand(2.5, 4) / Math.max(1, speed);
    let rot = rand(0, 6.283);
    S.add(dur, (k, dt) => {
      const v = speed * u * (1 + k) * dt;
      p[0] += up[0] * v; p[1] += up[1] * v; p[2] += up[2] * v;
      rot += dt * .5;
      S.batch.billboard(p, size, size, rot, pal.main, Math.sin(Math.PI * k) * .7, [], KIND.SPRITE, tex);
    });
  }

  // Play the summoning, whatever the value.
  summon() {
    const S = this.S;
    if (!S || this.busy || !this.circle) return;
    this.busy = true;
    S.add(.9, k => { this.lift = easeOut(k); });
    S.after(1, () => S.here(() => {
      const { c, R } = this.geometry(), tilt = this.tilt, pal = this.pal, u = R / 3.2;
      S.flash(1.4); S.ca(.025); S.shake(14); S.wave(c[0], c[1], 1.4, 1.1);
      this.boost = 6;
      if (tilt >= .5) {
        pillar(S, c, 1.5 * u, 13 * u, pal.main, { dur: 2.2, rate: 18, I: .4, tilt, u });
        burst(S, [c[0], c[1] - .5 * u, c[2]], 2000, { speed: [2 * u, 11 * u], colors: [pal.main, WHITE], size: [.04 * u, .11 * u], life: [.6, 1.6], drag: .96, grav: 1.5 * u, up: -2 * u });
      } else {
        shell(S, c, pal.main, R * .2, R * 2.4, 1, { rim: 2.2, I: 1.3 });
        ring(S, c, pal.hi, R * 2.2, .8, { thick: .015 });
        ring(S, c, pal.main, R * 1.6, .6);
        burst(S, c, 2000, { speed: [1.5 * u, 9 * u], colors: [pal.main, WHITE], size: [.04 * u, .11 * u], life: [.6, 1.6], drag: .95 });
      }
      for (let i = 0; i < 24; i++) this.glyph(c, R, tilt, pal, rand(2.5, 4.5));
      sfx(S, 'shine', c[0]); sfx(S, 'chime', 6, c[0]);
      this.dispatchEvent(new CustomEvent('ougi-summoned', { bubbles: true, composed: true }));
    }, this.hasAttribute('muted')));
    S.after(3.4, () => S.add(1.1, k => { this.lift = 1 - easeIO(k); }, () => { this.busy = false; }));
  }
}

/* ------------------------------------------------------------------ */
/* <ougi-morph shapes="text:Hello, galaxy, lotus, dragon" interval count> */

class OugiMorph extends HTMLElement {
  static get observedAttributes() { return ['shapes']; }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{display:block;position:relative;height:360px;cursor:pointer;touch-action:pan-y}</style><slot></slot>`;
    this.idx = 0;
    this.elapsed = 0;
    this.onMove = e => {
      if (!this.layer) return;
      const r = this.getBoundingClientRect();
      this.layer.mx = (e.clientX - r.left) / r.width - .5;
      this.layer.my = (e.clientY - r.top) / r.height - .5;
    };
    this.onLeave = () => { if (this.layer) this.layer.mx = this.layer.my = 0; };
    this.onClick = () => { if (!this.layer) return; this.layer.kick = 1.4; this.next(); };
  }

  get shapes() { return (this.getAttribute('shapes') || 'galaxy, lotus, dragon').split(',').map(s => s.trim()).filter(Boolean); }
  get interval() { return num(this.getAttribute('interval'), 4500); }
  get font() { return getComputedStyle(this).fontFamily || 'sans-serif'; }
  get current() { return this.layer?.name || ''; }

  attributeChangedCallback() { if (this.layer) { this.idx = 0; this.morph(this.shapes[0]); } }

  async connectedCallback() {
    const S = this.S = getStage();
    if (!S || this.layer) return;
    try { await document.fonts?.ready; } catch { /* fonts are optional */ }
    if (!this.isConnected || this.layer) return;
    const N = clamp(parseInt(this.getAttribute('count'), 10) || 60000, 1000, 200000);
    this.layer = new MorphLayer(S, this, N);
    this.layer.set(makeShape('galaxy', N), 'galaxy');
    this.layer.onUpdate = dt => {
      if (this.interval > 0 && this.layer.p >= 1 && !this.layer.queued && (this.elapsed += dt * 1000) > this.interval) this.next();
    };
    S.addLayer(this.layer);
    this.io = new IntersectionObserver(es => { this.layer.visible = es[es.length - 1].isIntersecting; if (this.layer.visible) S.wake(); });
    this.io.observe(this);
    this.addEventListener('pointermove', this.onMove);
    this.addEventListener('pointerleave', this.onLeave);
    this.addEventListener('click', this.onClick);
    this.morph(this.shapes[0]);
  }

  disconnectedCallback() {
    this.io?.disconnect();
    this.removeEventListener('pointermove', this.onMove);
    this.removeEventListener('pointerleave', this.onLeave);
    this.removeEventListener('click', this.onClick);
    this.layer?.dispose();
    this.layer = null;
  }

  next() {
    const sh = this.shapes;
    this.idx = (this.idx + 1) % sh.length;
    this.morph(sh[this.idx]);
  }

  // "galaxy" | "lotus" | "dragon" | "text:Anything"
  morph(spec) {
    if (!this.layer || !spec) return;
    const i = this.shapes.indexOf(spec);
    if (i >= 0) this.idx = i;
    this.elapsed = 0;
    this.layer.morphTo(makeShape(spec, this.layer.N, this.font), spec);
    if (!this.hasAttribute('muted')) { const r = this.getBoundingClientRect(), x = r.left + r.width / 2; sfx(this.S, 'whoosh', .9, x); sfx(this.S, 'chime', 4, x); }
    this.S.wake();
  }
}

define('ougi-ult', OugiUlt);
define('ougi-summon', OugiSummon);
define('ougi-morph', OugiMorph);
