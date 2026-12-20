// Procedural magic circles: four line-art layers drawn once to canvas, then spun on the GPU.

import { KIND } from './batch.js';
import { mulberry32 } from './math.js';

const TAU = Math.PI * 2;

function drawGlyph(x, cx, cy, s, rng) {
  const P = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P.push([cx + (i - 1) * s * .4, cy + (j - 1) * s * .4]);
  x.beginPath();
  const n = 2 + (rng() * 3 | 0);
  for (let k = 0; k < n; k++) {
    const a = P[rng() * 9 | 0], b = P[rng() * 9 | 0];
    if (a === b) continue;
    x.moveTo(a[0], a[1]);
    x.lineTo(b[0], b[1]);
  }
  if (rng() < .35) { x.moveTo(cx + s * .13, cy); x.arc(cx, cy, s * .13, 0, TAU); }
  x.stroke();
}

function arcane(kind, D) {
  const { x, C, R, rng, ring, at, text, font } = D;
  if (kind === 'outer') {
    ring(1, 5); ring(.955, 2); ring(.8, 6); ring(.772, 1.5);
    const n = 28 + (rng() * 12 | 0);
    x.lineWidth = 3.2;
    for (let i = 0; i < n; i++) { x.save(); x.translate(C, C); x.rotate(i / n * TAU); x.translate(0, -.877 * R); drawGlyph(x, 0, 0, R * .11, rng); x.restore(); }
    x.lineWidth = 2;
    for (let i = 0; i < 144; i++) {
      const a = i / 144 * TAU, l = i % 4 === 0 ? .035 : .016;
      x.beginPath(); x.moveTo(...at(.955, a)); x.lineTo(...at(.955 - l, a)); x.stroke();
    }
    for (let i = 0; i < 8; i++) { const p = at(1, i / 8 * TAU); x.beginPath(); x.arc(p[0], p[1], R * .025, 0, TAU); x.fill(); }
  } else if (kind === 'star') {
    const n = [5, 6, 7, 8, 9, 10][rng() * 6 | 0], k = n <= 6 ? 2 : (rng() < .5 ? 2 : 3), r = .7;
    const gcd = (a, b) => b ? gcd(b, a % b) : a, g = gcd(n, k);
    ring(r, 3.5); ring(r - .025, 1.5);
    x.lineWidth = 4.5;
    for (let s = 0; s < g; s++) {
      x.beginPath();
      for (let i = 0; i <= n / g; i++) { const p = at(r, -Math.PI / 2 + (s + i * k) / n * TAU); i ? x.lineTo(...p) : x.moveTo(...p); }
      x.stroke();
    }
    for (let i = 0; i < n; i++) {
      const p = at(r, -Math.PI / 2 + i / n * TAU);
      x.lineWidth = 3; x.beginPath(); x.arc(p[0], p[1], R * .055, 0, TAU); x.stroke();
      x.beginPath(); x.arc(p[0], p[1], R * .018, 0, TAU); x.fill();
    }
    x.lineWidth = 2.5;
    x.beginPath();
    for (let i = 0; i <= n; i++) { const p = at(.46, -Math.PI / 2 + (i + .5) / n * TAU); i ? x.lineTo(...p) : x.moveTo(...p); }
    x.stroke();
  } else if (kind === 'orbit') {
    ring(.58, 3); ring(.6, 1.2);
    const m = 4 + (rng() * 4 | 0), pts = [];
    for (let i = 0; i < m; i++) {
      const p = at(.58, i / m * TAU + Math.PI / m);
      pts.push(p);
      x.fillStyle = '#000'; x.beginPath(); x.arc(p[0], p[1], R * .1, 0, TAU); x.fill(); x.fillStyle = '#fff';
      x.lineWidth = 3.5; x.beginPath(); x.arc(p[0], p[1], R * .1, 0, TAU); x.stroke();
      x.lineWidth = 1.5; x.beginPath(); x.arc(p[0], p[1], R * .082, 0, TAU); x.stroke();
      x.lineWidth = 3; drawGlyph(x, p[0], p[1], R * .11, rng);
    }
    x.globalCompositeOperation = 'destination-over';
    x.lineWidth = 1.6;
    x.beginPath();
    for (let i = 0; i < m; i++) { x.moveTo(...pts[i]); x.lineTo(...pts[(i + 2) % m]); }
    x.stroke();
    x.globalCompositeOperation = 'source-over';
  } else {
    ring(.36, 3.5); ring(.27, 2); ring(.12, 3); ring(.05, 2);
    if (text) {
      // An inscription runs around the inner ring, repeated to close the loop.
      x.font = `600 ${R * .05}px ${font || 'serif'}`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const gs = typeof Intl !== 'undefined' && Intl.Segmenter
        ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(' ✦ ' + text)].map(s => s.segment)
        : [...(' ✦ ' + text)];
      const rr = R * .315;
      let th = 0, guard = 0;
      while (th < TAU - .05 && guard++ < 50) {
        for (const g of gs) {
          const w = x.measureText(g).width + R * .004;
          if (th + w / rr > TAU - .02) { th = TAU; break; }
          x.save(); x.translate(C, C); x.rotate(th + w / rr / 2); x.translate(0, -rr); x.fillText(g, 0, 0); x.restore();
          th += w / rr;
        }
      }
    } else {
      x.lineWidth = 2.4;
      for (let i = 0; i < 36; i++) { x.save(); x.translate(C, C); x.rotate(i / 36 * TAU); x.translate(0, -.315 * R); drawGlyph(x, 0, 0, R * .055, rng); x.restore(); }
    }
    x.lineWidth = 3;
    for (let s = 0; s < 2; s++) {
      x.beginPath();
      for (let i = 0; i <= 3; i++) { const p = at(.23, -Math.PI / 2 + s * Math.PI / 3 + i / 3 * TAU); i ? x.lineTo(...p) : x.moveTo(...p); }
      x.stroke();
    }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.lineWidth = 2; x.beginPath(); x.moveTo(...at(.12, a)); x.lineTo(...at(.2, a)); x.stroke(); }
  }
}


// ---- shared drawing helpers on a 1024px layer; radii are fractions of R ----
function helpers(x, S, rng, text, font) {
  const C = S / 2, R = S / 2 * .97;
  const D = {
    x, C, R, rng, text, font,
    ring(r, w) { x.lineWidth = w; x.beginPath(); x.arc(C, C, r * R, 0, TAU); x.stroke(); },
    at: (r, a) => [C + Math.cos(a) * r * R, C + Math.sin(a) * r * R],
    // star polygon {n/k} on radius r
    poly(r, n, k = 1, rot = -Math.PI / 2, w = 3) {
      const gcd = (a, b) => b ? gcd(b, a % b) : a, g = gcd(n, k);
      x.lineWidth = w;
      for (let s = 0; s < g; s++) {
        x.beginPath();
        for (let i = 0; i <= n / g; i++) { const p = D.at(r, rot + (s + i * k) / n * TAU); i ? x.lineTo(...p) : x.moveTo(...p); }
        x.stroke();
      }
    },
    dots(r, n, size, rot = -Math.PI / 2, ring = false) {
      for (let i = 0; i < n; i++) {
        const p = D.at(r, rot + i / n * TAU);
        x.beginPath(); x.arc(p[0], p[1], size * R, 0, TAU);
        if (ring) { x.lineWidth = 3; x.stroke(); } else x.fill();
      }
    },
    ticks(r, n, len, w, longEvery = 0, longLen = len * 2) {
      x.lineWidth = w;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, l = longEvery && i % longEvery === 0 ? longLen : len;
        x.beginPath(); x.moveTo(...D.at(r, a)); x.lineTo(...D.at(r - l, a)); x.stroke();
      }
    },
    glyphs(r, n, s, w = 3, draw = drawGlyph) {
      x.lineWidth = w;
      for (let i = 0; i < n; i++) { x.save(); x.translate(C, C); x.rotate(i / n * TAU); x.translate(0, -r * R); draw(x, 0, 0, R * s, rng); x.restore(); }
    },
    arcs(r, n, fill, w, rot = 0) {
      x.lineWidth = w;
      for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; x.beginPath(); x.arc(C, C, r * R, a, a + TAU / n * fill); x.stroke(); }
    },
    circle(cx, cy, r, w = 3) { x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r * R, 0, TAU); x.stroke(); },
    line(a, b, w = 2) { x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); },
    chars(str, r, size, w = 600) {
      x.font = `${w} ${size * R}px ${font || 'serif'}`;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const gs = [...str], n = gs.length;
      gs.forEach((g, i) => { x.save(); x.translate(C, C); x.rotate(i / n * TAU); x.translate(0, -r * R); x.fillText(g, 0, 0); x.restore(); });
    },
  };
  return D;
}

function rune(x, cx, cy, s, rng) {
  const h = s * .45, w = s * .25;
  x.beginPath(); x.moveTo(cx, cy - h); x.lineTo(cx, cy + h);
  const n = 1 + (rng() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const y0 = cy - h + rng() * h * 1.4, dir = rng() < .5 ? -1 : 1, dy = (rng() < .5 ? -1 : 1) * h * .5;
    x.moveTo(cx, y0); x.lineTo(cx + dir * w, y0 + dy);
  }
  x.stroke();
}

function gear(D, cx, cy, r, teeth, w = 3) {
  const { x, R } = D;
  x.lineWidth = w; x.beginPath();
  for (let i = 0; i <= teeth * 4; i++) {
    const a = i / (teeth * 4) * TAU, rr = (i % 4 < 2 ? r : r * .86) * R;
    const p = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    i ? x.lineTo(...p) : x.moveTo(...p);
  }
  x.stroke();
  D.circle(cx, cy, r * .45, w * .8);
}

// ---- the inscription or a ring of glyphs around the core, shared by every style ----
function inscribe(D) {
  const { x, C, R, text, font } = D;
  x.font = `600 ${R * .05}px ${font || 'serif'}`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const gs = typeof Intl !== 'undefined' && Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(' ✦ ' + text)].map(s => s.segment)
    : [...(' ✦ ' + text)];
  const rr = R * .315;
  let th = 0, guard = 0;
  while (th < TAU - .05 && guard++ < 50) {
    for (const g of gs) {
      const w = x.measureText(g).width + R * .004;
      if (th + w / rr > TAU - .02) { th = TAU; break; }
      x.save(); x.translate(C, C); x.rotate(th + w / rr / 2); x.translate(0, -rr); x.fillText(g, 0, 0); x.restore();
      th += w / rr;
    }
  }
  D.ring(.36, 3.5); D.ring(.27, 2);
}

const GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

// Each style: four layers, outermost first. Layer 3 is replaced by the inscription when there is text.
const STYLES = {
  arcane: ['outer', 'star', 'orbit', 'core'].map(k => D => arcane(k, D)),

  hexagram: [
    D => { D.ring(1, 5); D.ring(.96, 1.5); D.ring(.83, 4); D.glyphs(.895, 48, .065, 2.6); D.dots(1, 6, .022); },
    D => { D.poly(.78, 6, 2, -Math.PI / 2, 4.5); D.ring(.78, 2.5); D.poly(.45, 6, 1, 0, 2.5); D.dots(.78, 6, .045, -Math.PI / 2, true); },
    D => { D.ring(.6, 2); for (let i = 0; i < 6; i++) { const p = D.at(.6, i / 6 * TAU); D.circle(p[0], p[1], .07, 3); drawGlyph(D.x, p[0], p[1], D.R * .08, D.rng); } },
    D => { D.ring(.3, 3); D.poly(.3, 6, 2, 0, 2.2); D.ring(.12, 2.5); D.ticks(.3, 24, .03, 2); },
  ],

  pentacle: [
    D => { D.ring(1, 4.5); D.ring(.95, 1.5); D.ring(.84, 3.5); D.chars(GREEK, .895, .07); },
    D => { D.poly(.76, 5, 2, -Math.PI / 2, 4.5); D.ring(.76, 2.5); D.dots(.76, 5, .055, -Math.PI / 2, true); D.dots(.76, 5, .016); },
    D => { D.poly(.29, 5, 1, Math.PI / 2, 2.5); D.ring(.58, 1.6); D.dots(.58, 10, .012); D.arcs(.64, 5, .6, 2.5, -Math.PI / 2 + .2); },
    D => { D.ring(.22, 3); D.ring(.18, 1.5); D.poly(.18, 5, 2, -Math.PI / 2, 2); },
  ],

  sun: [
    D => {
      const { x } = D; D.ring(.78, 5); D.ring(.74, 1.5);
      x.lineWidth = 2.6;
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * TAU, l = i % 2 ? .9 : 1, s = TAU / 36 * .32;
        x.beginPath(); x.moveTo(...D.at(.79, a - s)); x.lineTo(...D.at(l, a)); x.lineTo(...D.at(.79, a + s)); x.stroke();
      }
    },
    D => {
      const { x } = D; x.lineWidth = 3; x.beginPath();
      for (let i = 0; i <= 360; i++) { const a = i / 360 * TAU, p = D.at(.66 + Math.sin(a * 24) * .025, a); i ? x.lineTo(...p) : x.moveTo(...p); }
      x.stroke(); D.ring(.6, 2);
    },
    D => { D.ticks(.54, 12, .1, 3); D.dots(.4, 12, .018); D.ring(.44, 1.6); D.glyphs(.5, 12, .05, 2.2); },
    D => { D.ring(.3, 4); D.ring(.24, 2); D.ticks(.22, 16, .1, 2.5); D.ring(.08, 3); },
  ],

  moon: [
    D => {
      const { x, R } = D; D.ring(1, 4); D.ring(.82, 3); D.ring(.97, 1.2);
      for (let i = 0; i < 8; i++) {
        const p = D.at(.9, -Math.PI / 2 + i / 8 * TAU), r = .055 * R, k = Math.cos(i / 8 * TAU);
        x.lineWidth = 2.5; x.beginPath(); x.arc(p[0], p[1], r, 0, TAU); x.stroke();
        x.beginPath(); x.ellipse(p[0], p[1], Math.abs(k) * r, r, 0, -Math.PI / 2, Math.PI / 2, k < 0); x.arc(p[0], p[1], r, Math.PI / 2, -Math.PI / 2, i > 4); x.fill();
      }
    },
    D => { D.poly(.72, 8, 3, -Math.PI / 2, 2.2); D.ring(.72, 2.5); D.arcs(.66, 8, .5, 2, .2); },
    D => { D.ring(.55, 2); D.arcs(.5, 24, .5, 2.5); for (let i = 0; i < 3; i++) { const p = D.at(.55, i / 3 * TAU); D.circle(p[0], p[1], .05, 3); } },
    D => { const { C, R } = D; D.circle(C, C, .3, 4); D.circle(C + .09 * R, C - .05 * R, .25, 3); D.ring(.36, 1.5); },
  ],

  clockwork: [
    D => { gear(D, D.C, D.C, 1, 72, 3); D.ring(.85, 3); ROMAN.forEach((t, i) => { const { x, C, R } = D; x.font = `600 ${R * .065}px serif`; x.save(); x.translate(C, C); x.rotate(i / 12 * TAU); x.translate(0, -.78 * R); x.fillText(t, 0, 0); x.restore(); }); },
    D => { D.ring(.7, 2.5); D.ticks(.7, 60, .025, 2, 5, .06); D.ring(.62, 1.4); },
    D => { for (let i = 0; i < 3; i++) { const p = D.at(.46, i / 3 * TAU - Math.PI / 2); gear(D, p[0], p[1], .13, 12, 2.6); } D.ring(.46, 1.2); },
    D => { gear(D, D.C, D.C, .27, 18, 3); D.line(D.at(0, 0), D.at(.22, -Math.PI / 2), 5); D.line(D.at(0, 0), D.at(.16, .5), 5); D.ring(.04, 4); },
  ],

  bagua: [
    D => {
      const { x } = D; D.poly(1, 8, 1, Math.PI / 8, 4); D.poly(.9, 8, 1, Math.PI / 8, 1.5);
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + i / 8 * TAU;
        x.save(); x.translate(D.C, D.C); x.rotate(a + Math.PI / 2);
        for (let b = 0; b < 3; b++) {
          const y = -(.74 + b * .045) * D.R, half = .1 * D.R, broken = (i >> b) & 1;
          x.lineWidth = 9; x.beginPath();
          if (broken) { x.moveTo(-half, y); x.lineTo(-half * .18, y); x.moveTo(half * .18, y); x.lineTo(half, y); } else { x.moveTo(-half, y); x.lineTo(half, y); }
          x.stroke();
        }
        x.restore();
      }
    },
    D => { D.poly(.66, 8, 2, Math.PI / 8, 3.5); D.ring(.66, 1.5); },
    D => { D.ring(.5, 2.5); D.dots(.5, 8, .02); D.ring(.46, 1.2); },
    D => {
      const { x, C, R } = D, r = .3 * R; D.ring(.3, 3.5);
      x.lineWidth = 3; x.beginPath(); x.arc(C, C - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); x.arc(C, C + r / 2, r / 2, -Math.PI / 2, Math.PI / 2); x.stroke();
      D.circle(C, C - r / 2, .04, 3); x.beginPath(); x.arc(C, C + r / 2, .04 * R, 0, TAU); x.fill();
    },
  ],

  flower: [
    D => { const { x } = D; D.ring(1, 4); D.ring(.86, 2); x.lineWidth = 2.5; for (let i = 0; i < 24; i++) { const p = D.at(.93, i / 24 * TAU); x.beginPath(); x.arc(p[0], p[1], .065 * D.R, 0, TAU); x.stroke(); } },
    D => { for (let i = 0; i < 12; i++) { const p = D.at(.48, i / 12 * TAU); D.circle(p[0], p[1], .25, 2.2); } D.ring(.74, 2.5); },
    D => { D.circle(D.C, D.C, .18, 2.2); for (let i = 0; i < 6; i++) { const p = D.at(.18, i / 6 * TAU); D.circle(p[0], p[1], .18, 2.2); } },
    D => { D.ring(.06, 3); D.dots(.1, 6, .012); },
  ],

  runic: [
    D => { D.ring(1, 4); D.ring(.95, 1.5); D.ring(.8, 3.5); D.glyphs(.875, 30, .12, 4, rune); },
    D => { for (let i = 0; i < 3; i++) D.poly(.72, 3, 1, -Math.PI / 2 + i * TAU / 9, 3.5); D.ring(.72, 1.5); },
    D => { const { x } = D; D.ring(.5, 2.5); x.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; x.beginPath(); x.moveTo(...D.at(.58, a)); x.lineTo(...D.at(.54, a + .06)); x.lineTo(...D.at(.5, a)); x.lineTo(...D.at(.54, a - .06)); x.closePath(); x.stroke(); } },
    D => {
      const { x, C, R } = D; D.ring(.3, 3);
      x.lineWidth = 4;
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, p = D.at(.11, a); x.beginPath(); x.arc(p[0], p[1], .11 * R, a + Math.PI, a + Math.PI * 2.2); x.stroke(); }
      x.beginPath(); x.arc(C, C, .02 * R, 0, TAU); x.fill();
    },
  ],

  celestial: [
    D => { D.ring(1, 4); D.ring(.97, 1.2); D.ring(.8, 3); D.ticks(.97, 12, .17, 2.2); D.glyphs(.885, 12, .09, 3, (x, cx, cy, s, rng) => { drawGlyph(x, cx, cy, s, rng); }); D.ticks(.8, 72, .02, 1.5); },
    D => {
      const { x, rng } = D, pts = [];
      for (let i = 0; i < 16; i++) pts.push(D.at(.42 + rng() * .32, i / 16 * TAU + rng() * .3));
      x.lineWidth = 1.8; x.beginPath();
      for (let i = 0; i < pts.length; i++) { if (rng() < .75) { x.moveTo(...pts[i]); x.lineTo(...pts[(i + 1) % pts.length]); } }
      x.stroke();
      pts.forEach(p => { x.beginPath(); x.arc(p[0], p[1], D.R * (.008 + rng() * .012), 0, TAU); x.fill(); });
    },
    D => { D.arcs(.6, 36, .45, 2); for (const [r, a] of [[.6, .4], [.6, 2.6], [.6, 4.4]]) { const p = D.at(r, a); D.circle(p[0], p[1], .035, 2.5); D.x.beginPath(); D.x.ellipse(p[0], p[1], .07 * D.R, .02 * D.R, a, 0, TAU); D.x.stroke(); } },
    D => { D.ring(.18, 3.5); D.ticks(.3, 8, .1, 3); D.arcs(.3, 16, .5, 2); D.ring(.06, 3); },
  ],

  tech: [
    D => { D.arcs(.98, 12, .8, 6, .1); D.ring(.92, 1.3); D.ticks(.9, 120, .02, 1.6, 10, .05); },
    D => { D.arcs(.75, 60, .5, 3); D.dots(.68, 4, .014, 0); D.poly(.7, 4, 1, Math.PI / 4, 1.2); },
    D => {
      D.arcs(.6, 1, .35, 5, .3); D.arcs(.6, 1, .2, 5, 3.4); D.arcs(.55, 3, .25, 2.5, 1);
      D.chars('0110 1001 0111 0010 1101 0001 1110 ', .5, .028, 400);
    },
    D => { D.ring(.3, 2.5); D.ring(.12, 3); D.poly(.2, 4, 1, 0, 2); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; D.line(D.at(.14, a), D.at(.27, a), 3); } },
  ],

  metatron: [
    D => { D.ring(1, 4.5); D.ring(.95, 1.5); D.ring(.85, 3); D.glyphs(.9, 40, .06, 2.5); },
    D => {
      const pts = [D.at(0, 0)];
      for (let i = 0; i < 6; i++) pts.push(D.at(.36, -Math.PI / 2 + i / 6 * TAU));
      for (let i = 0; i < 6; i++) pts.push(D.at(.72, -Math.PI / 2 + i / 6 * TAU));
      const { x } = D; x.lineWidth = 1.6; x.beginPath();
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { x.moveTo(...pts[i]); x.lineTo(...pts[j]); }
      x.stroke();
    },
    D => { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i / 6 * TAU; for (const r of [.36, .72]) { const p = D.at(r, a); D.circle(p[0], p[1], .1, 2.6); } } },
    D => { D.circle(D.C, D.C, .1, 3); D.poly(.16, 6, 1, -Math.PI / 2, 2); },
  ],

  thorn: [
    D => {
      const { x, rng } = D; D.ring(.78, 4); D.ring(.74, 1.5); x.lineWidth = 2.5;
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * TAU, l = .84 + rng() * .16, s = TAU / 40 * .3;
        x.beginPath(); x.moveTo(...D.at(.785, a - s)); x.lineTo(...D.at(l, a + s * .6)); x.lineTo(...D.at(.785, a + s)); x.stroke();
      }
    },
    D => { D.poly(.7, 7, 3, -Math.PI / 2, 3.5); D.ring(.7, 1.6); },
    D => { const { x } = D; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= 56; i++) { const p = D.at(i % 2 ? .5 : .57, i / 56 * TAU); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); },
    D => {
      const { x, C, R } = D, w = .3 * R, h = .14 * R; D.ring(.34, 2);
      x.lineWidth = 4; x.beginPath(); x.moveTo(C - w, C); x.quadraticCurveTo(C, C - h * 2, C + w, C); x.quadraticCurveTo(C, C + h * 2, C - w, C); x.stroke();
      D.circle(C, C, .09, 3); x.beginPath(); x.arc(C, C, .035 * R, 0, TAU); x.fill();
    },
  ],
};

export const CIRCLE_STYLES = Object.keys(STYLES);

function makeLayer(style, slot, seed, text, font, res = 1024) {
  const c = document.createElement('canvas'), S = 1024;
  c.width = c.height = res;
  const x = c.getContext('2d');
  x.scale(res / S, res / S);
  x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  const D = helpers(x, S, mulberry32(seed), text, font);
  if (slot === 3 && text && style !== 'arcane') inscribe(D);
  else (STYLES[style] || STYLES.arcane)[slot](D);
  return c;
}

export class MagicCircle {
  // style: one of CIRCLE_STYLES, or anything else for one picked by the seed.
  // res: texture size in px; smaller circles can use 512 or 256.
  constructor(S, seed, { text = '', font = '', style = '', res = 1024 } = {}) {
    this.S = S;
    this.style = STYLES[style] ? style : CIRCLE_STYLES[seed % CIRCLE_STYLES.length];
    this.tex = [0, 1, 2, 3].map(i => S.texture(makeLayer(this.style, i, seed + i * 101, text, font, res)));
  }

  // reveal[i] 0..1 draws layer i around the circle; lift spreads the layers apart along the normal.
  draw(c, R, { tilt = 0, reveal = [1, 1, 1, 1], rot = [0, 0, 0, 0], lift = 0, shrink = 0, color, I = 1, front = 5 } = {}) {
    if (!this.tex.length) return;
    for (let i = 0; i < 4; i++) {
      if (reveal[i] <= .001) continue;
      this.S.batch.plane(c, R * (1 - shrink * i * .09), tilt, rot[i], color, I, [reveal[i], front, 0, 0], KIND.REVEAL, this.tex[i], lift * i);
    }
  }

  dispose() {
    this.tex.forEach(t => this.S.deleteTexture(t));
    this.tex = [];
  }
}

export function glyphTextures(S) {
  if (S.cache.has('glyphs')) return S.cache.get('glyphs');
  const list = Array.from({ length: 16 }, (_, i) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round';
    drawGlyph(x, 64, 64, 120, mulberry32(i * 977 + 13));
    return S.texture(c);
  });
  S.cache.set('glyphs', list);
  return list;
}
