// A ring buffer of glowing sparks simulated on the CPU and drawn as point sprites.

import { randUnit } from './math.js';

const WHITE = [1, 1, 1];

export class Particles {
  constructor(gl, N = 30000) {
    this.gl = gl;
    this.N = N;
    this.i = 0;
    this.alive = 0;
    this.pos = new Float32Array(N * 3);
    this.col = new Float32Array(N * 3);
    this.size = new Float32Array(N);
    this.alpha = new Float32Array(N);
    this.vel = new Float32Array(N * 3);
    this.age = new Float32Array(N);
    this.life = new Float32Array(N);
    this.drag = new Float32Array(N);
    this.grav = new Float32Array(N);
    this.a0 = new Float32Array(N);
    this.s0 = new Float32Array(N);
    this.orb = new Float32Array(N * 12);
    this.mode = new Uint8Array(N);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.bufs = [[this.pos, 3], [this.col, 3], [this.size, 1], [this.alpha, 1]].map(([arr, size], loc) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return [b, arr];
    });
    gl.bindVertexArray(null);
  }

  // Positions in px, velocities in px/s, gravity in px/s² (positive falls down the screen).
  // ox, oy: the page offset added to every new particle (see Stage.setDraw).
  ox = 0; oy = 0;
  emit(x, y, z, vx, vy, vz, { life = 1, size = 6, color = WHITE, drag = .96, grav = 0, alpha = 1 } = {}) {
    const i = this.i;
    this.i = (i + 1) % this.N;
    const j = i * 3;
    this.pos[j] = x + this.ox; this.pos[j + 1] = y + this.oy; this.pos[j + 2] = z;
    this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.col[j] = color[0]; this.col[j + 1] = color[1]; this.col[j + 2] = color[2];
    this.size[i] = this.s0[i] = size;
    this.alpha[i] = this.a0[i] = alpha;
    this.age[i] = 0; this.life[i] = life; this.drag[i] = drag; this.grav[i] = grav; this.mode[i] = 0;
    this.alive++;
    return i;
  }

  // A spark that spirals in from radius r0 to the centre c over its life.
  orbitIn(c, r0, { life = .6, size = 6, color = WHITE, turns = 1.2 } = {}) {
    const i = this.emit(c[0], c[1], c[2], 0, 0, 0, { life, size, color });
    this.mode[i] = 1;
    const u = randUnit();
    const ref = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    let e1 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]];
    const l = Math.hypot(...e1) || 1;
    e1 = e1.map(v => v / l);
    const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
    this.orb.set([c[0] + this.ox, c[1] + this.oy, c[2], e1[0], e1[1], e1[2], e2[0], e2[1], e2[2], r0, Math.random() * 6.283, turns * 6.283], i * 12);
  }

  update(dt) {
    const p = this.pos, v = this.vel, O = this.orb;
    let alive = 0;
    for (let i = 0; i < this.N; i++) {
      const L = this.life[i];
      if (L <= 0) continue;
      const a = this.age[i] += dt;
      if (a >= L) { this.life[i] = 0; this.alpha[i] = 0; continue; }
      alive++;
      const t = a / L, j = i * 3;
      if (this.mode[i] === 1) {
        const o = i * 12, r = O[o + 9] * Math.pow(1 - t, 1.6), ang = O[o + 10] + O[o + 11] * t * t;
        const ca = Math.cos(ang) * r, sa = Math.sin(ang) * r;
        p[j] = O[o] + O[o + 3] * ca + O[o + 6] * sa;
        p[j + 1] = O[o + 1] + O[o + 4] * ca + O[o + 7] * sa;
        p[j + 2] = O[o + 2] + O[o + 5] * ca + O[o + 8] * sa;
        this.alpha[i] = this.a0[i] * Math.min(1, t * 4);
      } else {
        const d = Math.pow(this.drag[i], dt * 60);
        v[j] *= d; v[j + 1] = v[j + 1] * d + this.grav[i] * dt; v[j + 2] *= d;
        p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
        this.alpha[i] = this.a0[i] * (1 - t) * (1 - t * .3);
      }
      this.size[i] = this.s0[i] * (1 - t * .5);
    }
    this.alive = alive;
  }

  draw() {
    if (!this.alive) return;
    const gl = this.gl;
    for (const [b, arr] of this.bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); }
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.POINTS, 0, this.N);
    gl.bindVertexArray(null);
  }
}
