// Small soft textures drawn once per page: sparkle star, petal, cross, hex shield.

const DRAW = {
  star(x, S) {
    const C = S / 2;
    const g = x.createRadialGradient(C, C, 0, C, C, C * .45);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    for (const [len, w, rot] of [[C * .98, S * .035, 0], [C * .6, S * .022, Math.PI / 4]]) {
      for (let i = 0; i < 4; i++) {
        x.save(); x.translate(C, C); x.rotate(rot + i * Math.PI / 2);
        const lg = x.createLinearGradient(0, 0, len, 0);
        lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = lg;
        x.beginPath(); x.moveTo(0, -w); x.lineTo(len, 0); x.lineTo(0, w); x.fill();
        x.restore();
      }
    }
  },
  petal(x, S) {
    const C = S / 2;
    const g = x.createRadialGradient(C, C * 1.1, 0, C, C, C);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,.35)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(C, S * .95);
    x.bezierCurveTo(S * .05, S * .65, S * .1, S * .12, C * .82, S * .1);
    x.lineTo(C, S * .2);
    x.lineTo(C * 1.18, S * .1);
    x.bezierCurveTo(S * .9, S * .12, S * .95, S * .65, C, S * .95);
    x.fill();
  },
  plus(x, S) {
    const C = S / 2;
    x.shadowColor = '#fff'; x.shadowBlur = S * .12;
    x.fillStyle = '#fff';
    const a = S * .11, b = S * .34;
    x.beginPath(); x.roundRect(C - a, C - b, a * 2, b * 2, a); x.fill();
    x.beginPath(); x.roundRect(C - b, C - a, b * 2, a * 2, a); x.fill();
  },
  hex(x, S) {
    const C = S / 2, R = C * .98, h = S / 18, w = h * Math.sqrt(3);
    x.strokeStyle = '#fff'; x.lineWidth = S / 300;
    for (let row = -12; row <= 12; row++) {
      for (let col = -12; col <= 12; col++) {
        const cx = C + col * w + (row & 1 ? w / 2 : 0), cy = C + row * h * 1.5;
        const d = Math.hypot(cx - C, cy - C) / R;
        if (d > 1.02) continue;
        x.globalAlpha = .15 + .85 * Math.pow(Math.min(1, d), 3);
        x.beginPath();
        for (let k = 0; k <= 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const px = cx + Math.cos(a) * h * .96, py = cy + Math.sin(a) * h * .96; k ? x.lineTo(px, py) : x.moveTo(px, py); }
        x.stroke();
      }
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-in';
    const m = x.createRadialGradient(C, C, R * .9, C, C, R);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(0, 0, S, S);
  },
};

export function sprite(S, name) {
  const key = 'sprite:' + name;
  if (S.cache.has(key)) return S.cache.get(key);
  const size = name === 'hex' ? 512 : 128, c = document.createElement('canvas');
  c.width = c.height = size;
  DRAW[name](c.getContext('2d'), size);
  const t = S.texture(c);
  S.cache.set(key, t);
  return t;
}
