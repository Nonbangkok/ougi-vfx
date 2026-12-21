// One dynamic vertex buffer that every effect writes quads into, rebuilt each frame.
// The fragment shader picks a look per quad from `kind`.

export const KIND = { GLOW: 0, RING: 1, SHELL: 2, ENERGY: 3, REVEAL: 4, SPRITE: 5 };

const STRIDE = 14; // pos3 uv2 color4 params4 kind1
const UV = [0, 0, 1, 0, 1, 1, 0, 1];
const ORDER = [0, 1, 2, 0, 2, 3];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const NOPRM = [0, 0, 0, 0];
const TAPER = { mid: t => Math.pow(Math.sin(Math.PI * t), .7), end: t => 1 - t, start: t => t };

export class Batch {
  constructor(gl, max = 120000) {
    this.gl = gl;
    this.max = max;
    this.data = new Float32Array(max * STRIDE);
    this.n = 0;
    this.segs = [];
    this.vao = gl.createVertexArray();
    this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [loc, size, off] of [[0, 3, 0], [1, 2, 3], [2, 4, 5], [3, 4, 9], [4, 1, 13]]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, off * 4);
    }
    gl.bindVertexArray(null);
  }

  // ox, oy: the page offset added to every vertex (see Stage.setDraw).
  ox = 0; oy = 0;
  reset() { this.n = 0; this.segs.length = 0; }

  seg(tex, count) {
    let s = this.segs[this.segs.length - 1];
    if (!s || s.tex !== tex) { s = { tex, first: this.n, count: 0 }; this.segs.push(s); }
    s.count += count;
  }

  push(x, y, z, u, v, col, a, prm, kind) {
    const d = this.data, o = this.n++ * STRIDE;
    d[o] = x + this.ox; d[o + 1] = y + this.oy; d[o + 2] = z; d[o + 3] = u; d[o + 4] = v;
    d[o + 5] = col[0]; d[o + 6] = col[1]; d[o + 7] = col[2]; d[o + 8] = a;
    d[o + 9] = prm[0] || 0; d[o + 10] = prm[1] || 0; d[o + 11] = prm[2] || 0; d[o + 12] = prm[3] || 0;
    d[o + 13] = kind;
  }

  // P: four corners [x, y, z] in order top-left, top-right, bottom-right, bottom-left.
  quad(P, col, a, prm = NOPRM, kind = KIND.GLOW, tex = null) {
    if (this.n + 6 > this.max || a <= 0) return;
    this.seg(tex, 6);
    for (const i of ORDER) { const p = P[i]; this.push(p[0], p[1], p[2], UV[i * 2], UV[i * 2 + 1], col, a, prm, kind); }
  }

  // A quad facing the viewer.
  billboard(c, rx, ry, rot, col, a, prm, kind, tex = null) {
    const cs = Math.cos(rot), sn = Math.sin(rot), P = [];
    for (const [u, v] of CORNERS) P.push([c[0] + u * rx * cs - v * ry * sn, c[1] + u * rx * sn + v * ry * cs, c[2]]);
    this.quad(P, col, a, prm, kind, tex);
  }

  // A quad lying on a plane tipped back by `tilt` radians (0 faces the viewer, PI/2 is a floor),
  // spun by `rot` around its own normal and raised `lift` px along that normal.
  plane(c, R, tilt, rot, col, a, prm, kind, tex = null, lift = 0) {
    const ct = Math.cos(tilt), st = Math.sin(tilt), cs = Math.cos(rot), sn = Math.sin(rot), P = [];
    for (const [u0, v0] of CORNERS) {
      const u = (u0 * cs - v0 * sn) * R, v = (u0 * sn + v0 * cs) * R;
      P.push([c[0] + u, c[1] + v * ct - st * lift, c[2] + v * st + ct * lift]);
    }
    this.quad(P, col, a, prm, kind, tex);
  }

  // A ribbon along a polyline, `width` px wide. uv.x runs 0..1 along it, uv.y 0..1 across.
  // taper: 'mid' (thin at both ends), 'end' (thins to a point at the last point) or 'start'.
  strip(pts, width, col, a, prm, kind, taper) {
    // A straight two-point ribbon gets inner points so a taper has somewhere to swell.
    if (pts.length === 2 && taper) { const [p, q] = pts; pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); } }
    const n = pts.length;
    if (n < 2 || a <= 0 || this.n + (n - 1) * 6 > this.max) return;
    const L = [0];
    for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = L[n - 1] || 1, hw = width / 2, N = [], f = TAPER[taper];
    for (let i = 0; i < n; i++) {
      const a0 = pts[Math.max(0, i - 1)], a1 = pts[Math.min(n - 1, i + 1)];
      let tx = a1[0] - a0[0], ty = a1[1] - a0[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      const k = f ? f(L[i] / tot) : 1;
      N.push([-ty * hw * k, tx * hw * k]);
    }
    this.seg(null, (n - 1) * 6);
    for (let i = 0; i < n - 1; i++) {
      const p = pts[i], q = pts[i + 1], np = N[i], nq = N[i + 1], u0 = L[i] / tot, u1 = L[i + 1] / tot;
      const ax = p[0] - np[0], ay = p[1] - np[1], bx = q[0] - nq[0], by = q[1] - nq[1];
      const cx = q[0] + nq[0], cy = q[1] + nq[1], dx = p[0] + np[0], dy = p[1] + np[1];
      this.push(ax, ay, p[2], u0, 0, col, a, prm, kind);
      this.push(bx, by, q[2], u1, 0, col, a, prm, kind);
      this.push(cx, cy, q[2], u1, 1, col, a, prm, kind);
      this.push(ax, ay, p[2], u0, 0, col, a, prm, kind);
      this.push(cx, cy, q[2], u1, 1, col, a, prm, kind);
      this.push(dx, dy, p[2], u0, 1, col, a, prm, kind);
    }
  }

  draw(white) {
    if (!this.n) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * STRIDE);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    for (const s of this.segs) {
      gl.bindTexture(gl.TEXTURE_2D, s.tex || white);
      gl.drawArrays(gl.TRIANGLES, s.first, s.count);
    }
    gl.bindVertexArray(null);
  }
}
