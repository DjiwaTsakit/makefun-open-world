// Renderer: a small hand-written WebGL engine. Flat-shaded vertex-colour
// meshes, a gradient sky with sun and drifting cloud bands, animated sea,
// distance fog and blob shadows. No library, no textures, no network.

export class MeshBuilder {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.glow = [];
  }

  tri(a, b, c, color, glow = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(nx, ny, nz);
      this.col.push(color[0], color[1], color[2]);
      this.glow.push(glow);
    }
  }

  quad(a, b, c, d, color, glow = 0) {
    this.tri(a, b, c, color, glow);
    this.tri(a, c, d, color, glow);
  }

  // Axis-aligned or yaw-rotated box centred at (x,y,z).
  box(x, y, z, w, h, d, color, yaw = 0, glow = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const corner = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const p = [
      corner(-hw, -hh, -hd), corner(hw, -hh, -hd), corner(hw, hh, -hd), corner(-hw, hh, -hd),
      corner(-hw, -hh, hd), corner(hw, -hh, hd), corner(hw, hh, hd), corner(-hw, hh, hd),
    ];
    const shade = (f) => [color[0] * f, color[1] * f, color[2] * f];
    this.quad(p[3], p[2], p[6], p[7], shade(1.08), glow); // top
    this.quad(p[0], p[1], p[2], p[3], shade(0.82), glow); // back
    this.quad(p[5], p[4], p[7], p[6], shade(0.95), glow); // front
    this.quad(p[4], p[0], p[3], p[7], shade(0.72), glow); // left
    this.quad(p[1], p[5], p[6], p[2], shade(0.88), glow); // right
    this.quad(p[4], p[5], p[1], p[0], shade(0.55), glow); // bottom
  }

  // Roof prism: ridge along local x.
  prism(x, y, z, w, h, d, color, yaw = 0, glow = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const corner = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const hw = w / 2, hd = d / 2;
    const a = corner(-hw, 0, -hd), b = corner(hw, 0, -hd);
    const c = corner(hw, 0, hd), e = corner(-hw, 0, hd);
    const r1 = corner(-hw, h, 0), r2 = corner(hw, h, 0);
    const shade = (f) => [color[0] * f, color[1] * f, color[2] * f];
    this.quad(a, b, r2, r1, shade(0.9), glow);
    this.quad(c, e, r1, r2, shade(1.05), glow);
    this.tri(e, a, r1, shade(0.75), glow);
    this.tri(b, c, r2, shade(0.8), glow);
    this.quad(e, c, b, a, shade(0.5), glow);
  }

  cone(x, y, z, radius, h, color, sides = 8, glow = 0, squash = 1) {
    const apex = [x, y + h, z];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * radius, y, z + Math.sin(a0) * radius * squash];
      const p1 = [x + Math.cos(a1) * radius, y, z + Math.sin(a1) * radius * squash];
      const f = 0.82 + 0.3 * (0.5 + 0.5 * Math.cos(a0 - 0.7));
      this.tri(p0, p1, apex, [color[0] * f, color[1] * f, color[2] * f], glow);
    }
  }

  cylinder(x, y, z, r0, r1, h, color, sides = 8, glow = 0) {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const b0 = [x + Math.cos(a0) * r0, y, z + Math.sin(a0) * r0];
      const b1 = [x + Math.cos(a1) * r0, y, z + Math.sin(a1) * r0];
      const t0 = [x + Math.cos(a0) * r1, y + h, z + Math.sin(a0) * r1];
      const t1 = [x + Math.cos(a1) * r1, y + h, z + Math.sin(a1) * r1];
      const f = 0.8 + 0.32 * (0.5 + 0.5 * Math.cos(a0 - 0.7));
      this.quad(b0, b1, t1, t0, [color[0] * f, color[1] * f, color[2] * f], glow);
    }
    this.disc(x, y + h, z, r1, color, sides, glow);
  }

  disc(x, y, z, radius, color, sides = 10, glow = 0) {
    const centre = [x, y, z];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      this.tri(centre,
        [x + Math.cos(a1) * radius, y, z + Math.sin(a1) * radius],
        [x + Math.cos(a0) * radius, y, z + Math.sin(a0) * radius],
        color, glow);
    }
  }

  sphere(x, y, z, radius, color, glow = 0, squashY = 1) {
    const rings = 6, sides = 9;
    for (let r = 0; r < rings; r++) {
      const phi0 = (r / rings) * Math.PI;
      const phi1 = ((r + 1) / rings) * Math.PI;
      for (let s = 0; s < sides; s++) {
        const th0 = (s / sides) * Math.PI * 2;
        const th1 = ((s + 1) / sides) * Math.PI * 2;
        const pt = (phi, th) => [
          x + radius * Math.sin(phi) * Math.cos(th),
          y + radius * Math.cos(phi) * squashY,
          z + radius * Math.sin(phi) * Math.sin(th),
        ];
        const f = 0.85 + 0.25 * Math.cos(th0 - 0.7);
        this.quad(pt(phi0, th0), pt(phi0, th1), pt(phi1, th1), pt(phi1, th0),
          [color[0] * f, color[1] * f, color[2] * f], glow);
      }
    }
  }

  // Tapered limb / beam between two points.
  beam(a, b, radius, color, glow = 0) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const px = Math.abs(uy) < 0.9 ? -uz : 1;
    const pz = Math.abs(uy) < 0.9 ? ux : 0;
    const pl = Math.hypot(px, pz) || 1;
    const e1 = [px / pl, 0, pz / pl];
    const e2 = [uy * e1[2] - uz * 0, uz * e1[0] - ux * e1[2], ux * 0 - uy * e1[0]];
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const off = (ang, base) => [
        base[0] + (e1[0] * Math.cos(ang) + e2[0] * Math.sin(ang)) * radius,
        base[1] + (e2[1] * Math.sin(ang)) * radius,
        base[2] + (e1[2] * Math.cos(ang) + e2[2] * Math.sin(ang)) * radius,
      ];
      this.quad(off(a0, a), off(a1, a), off(a1, b), off(a0, b), color, glow);
    }
  }

  get vertexCount() { return this.pos.length / 3; }
}

// --- matrix helpers (column-major, WebGL order) ---
export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f;
  m[10] = (far + near) / (near - far); m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export function lookAt(eye, target, up = [0, 1, 0]) {
  const zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  const zl = Math.hypot(zx, zy, zz) || 1;
  const z = [zx / zl, zy / zl, zz / zl];
  let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]];
  const xl = Math.hypot(x[0], x[1], x[2]) || 1;
  x = [x[0] / xl, x[1] / xl, x[2] / xl];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const m = new Float32Array(16);
  m[0] = x[0]; m[1] = y[0]; m[2] = z[0];
  m[4] = x[1]; m[5] = y[1]; m[6] = z[1];
  m[8] = x[2]; m[9] = y[2]; m[10] = z[2];
  m[12] = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
  m[13] = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
  m[14] = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);
  m[15] = 1;
  return m;
}

export function multiply(a, b) {
  const m = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      m[c * 4 + r] = s;
    }
  }
  return m;
}

const MESH_VS = `
precision mediump float;
attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute float aGlow;
uniform mat4 uMvp;
varying vec3 vCol; varying vec3 vNor; varying vec3 vWorld; varying float vGlow;
void main() {
  vCol = aCol; vNor = aNor; vWorld = aPos; vGlow = aGlow;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const MESH_FS = `
precision mediump float;
varying vec3 vCol; varying vec3 vNor; varying vec3 vWorld; varying float vGlow;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmbient;
uniform vec3 uCamPos; uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar;
uniform float uTime;
void main() {
  vec3 n = normalize(vNor);
  float diff = max(dot(n, normalize(uSunDir)), 0.0);
  vec3 col = vCol * (uAmbient + uSunCol * diff);
  col += vCol * vGlow * (1.1 + 0.25 * sin(uTime * 7.0 + vWorld.x + vWorld.z));
  float dist = length(vWorld - uCamPos);
  float fog = smoothstep(uFogNear, uFogFar, dist);
  col = mix(col, uFogCol, fog);
  gl_FragColor = vec4(col, 1.0);
}`;

const SKY_VS = `
precision mediump float;
attribute vec2 aXY; varying vec2 vXY;
void main() { vXY = aXY; gl_Position = vec4(aXY, 0.9999, 1.0); }`;

const SKY_FS = `
precision mediump float;
varying vec2 vXY;
uniform vec3 uCamFwd; uniform vec3 uCamRight; uniform vec3 uCamUp;
uniform vec3 uSunDir; uniform vec3 uHorizon; uniform vec3 uZenith; uniform vec3 uSunCol;
uniform float uAspect; uniform float uTime; uniform float uStars;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 dir = normalize(uCamFwd + vXY.x * uAspect * 0.72 * uCamRight + vXY.y * 0.72 * uCamUp);
  float h = clamp(dir.y, -0.08, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));
  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
  col += uSunCol * (pow(sunAmt, 220.0) * 1.6 + pow(sunAmt, 10.0) * 0.38);
  // Drifting cloud bands from layered sine noise.
  vec2 cuv = dir.xz / (abs(dir.y) + 0.22);
  float cloud = sin(cuv.x * 1.6 + uTime * 0.012) * sin(cuv.y * 2.3 - uTime * 0.008)
              + 0.6 * sin(cuv.x * 4.1 - uTime * 0.02) * sin(cuv.y * 3.7);
  float cmask = smoothstep(0.55, 1.25, cloud) * smoothstep(0.02, 0.24, dir.y) * 0.5;
  col = mix(col, mix(uHorizon, vec3(1.0), 0.55), cmask);
  if (uStars > 0.01 && dir.y > 0.05) {
    vec2 sp = floor(dir.xz / (dir.y + 0.35) * 60.0);
    float star = step(0.992, hash(sp)) * uStars * smoothstep(0.05, 0.4, dir.y);
    col += vec3(star);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const WATER_VS = `
precision mediump float;
attribute vec3 aPos; uniform mat4 uMvp; uniform float uTime;
varying vec3 vWorld;
void main() {
  vec3 p = aPos;
  p.y += sin(p.x * 0.11 + uTime * 1.3) * 0.14 + cos(p.z * 0.09 + uTime * 1.05) * 0.14;
  vWorld = p;
  gl_Position = uMvp * vec4(p, 1.0);
}`;

const WATER_FS = `
precision mediump float;
varying vec3 vWorld;
uniform vec3 uCamPos; uniform vec3 uSunDir; uniform vec3 uDeep; uniform vec3 uShallow;
uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar; uniform float uTime;
void main() {
  float sparkle = sin(vWorld.x * 0.55 + uTime * 1.4 + sin(vWorld.z * 0.33) * 2.1)
    * sin(vWorld.z * 0.47 - uTime * 1.1 + sin(vWorld.x * 0.29) * 1.7);
  sparkle = smoothstep(0.86, 1.0, sparkle) * 0.16;
  vec3 viewDir = normalize(vWorld - uCamPos);
  float fres = pow(1.0 - max(-viewDir.y, 0.0), 2.0);
  vec3 col = mix(uDeep, uShallow, 0.35 + fres * 0.5) + sparkle;
  float dist = length(vWorld - uCamPos);
  col = mix(col, uFogCol, smoothstep(uFogNear, uFogFar, dist));
  gl_FragColor = vec4(col, 0.86);
}`;

function compile(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh));
  }
  return sh;
}

function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  // Fixed attribute locations keep the three programs from fighting
  // over enabled arrays between draws.
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.bindAttribLocation(p, 0, 'aXY');
  gl.bindAttribLocation(p, 1, 'aNor');
  gl.bindAttribLocation(p, 2, 'aCol');
  gl.bindAttribLocation(p, 3, 'aGlow');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`shader link failed: ${gl.getProgramInfoLog(p)}`);
  }
  const uniforms = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(p, i);
    uniforms[info.name] = gl.getUniformLocation(p, info.name);
  }
  return { program: p, uniforms };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL is not available in this browser.');
    this.gl = gl;
    this.meshProg = program(gl, MESH_VS, MESH_FS);
    this.skyProg = program(gl, SKY_VS, SKY_FS);
    this.waterProg = program(gl, WATER_VS, WATER_FS);
    this.dynamicBuffer = gl.createBuffer();
    this.skyBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.waterBuffer = gl.createBuffer();
    const water = [];
    const ext = 900, cells = 48;
    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        const x0 = -ext + (i / cells) * ext * 2, x1 = -ext + ((i + 1) / cells) * ext * 2;
        const z0 = -ext + (j / cells) * ext * 2, z1 = -ext + ((j + 1) / cells) * ext * 2;
        water.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z0, x1, 0, z1, x0, 0, z1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.waterBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(water), gl.STATIC_DRAW);
    this.waterCount = water.length / 3;
    this.staticMesh = null;
    gl.enable(gl.DEPTH_TEST);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.floor(this.canvas.clientWidth * dpr);
    const h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    return this.canvas.width / this.canvas.height;
  }

  uploadStatic(builder) {
    const gl = this.gl;
    const interleaved = new Float32Array(builder.vertexCount * 10);
    for (let i = 0; i < builder.vertexCount; i++) {
      interleaved.set(builder.pos.slice(i * 3, i * 3 + 3), i * 10);
      interleaved.set(builder.nor.slice(i * 3, i * 3 + 3), i * 10 + 3);
      interleaved.set(builder.col.slice(i * 3, i * 3 + 3), i * 10 + 6);
      interleaved[i * 10 + 9] = builder.glow[i];
    }
    this.staticBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.staticBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.STATIC_DRAW);
    this.staticCount = builder.vertexCount;
  }

  bindMeshAttribs(prog) {
    const gl = this.gl;
    const stride = 10 * 4;
    const loc = (name) => gl.getAttribLocation(prog.program, name);
    const setup = (name, size, offset) => {
      const l = loc(name);
      if (l < 0) return;
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset * 4);
    };
    setup('aPos', 3, 0);
    setup('aNor', 3, 3);
    setup('aCol', 3, 6);
    setup('aGlow', 1, 9);
  }

  drawScene(scene) {
    const gl = this.gl;
    const aspect = this.resize();
    const { camera, lighting, dynamic, time } = scene;
    const proj = perspective(1.08, aspect, 0.1, 1400);
    const view = lookAt(camera.pos, camera.target);
    const mvp = multiply(proj, view);

    // Sky first, depth write off.
    gl.depthMask(false);
    gl.useProgram(this.skyProg.program);
    const su = this.skyProg.uniforms;
    const fwd = norm3(sub3(camera.target, camera.pos));
    const right = norm3(cross3(fwd, [0, 1, 0]));
    const up = cross3(right, fwd);
    gl.uniform3fv(su.uCamFwd, fwd);
    gl.uniform3fv(su.uCamRight, right);
    gl.uniform3fv(su.uCamUp, up);
    gl.uniform3fv(su.uSunDir, lighting.sunDir);
    gl.uniform3fv(su.uHorizon, lighting.horizon);
    gl.uniform3fv(su.uZenith, lighting.zenith);
    gl.uniform3fv(su.uSunCol, lighting.sunColor);
    gl.uniform1f(su.uAspect, aspect);
    gl.uniform1f(su.uTime, time);
    gl.uniform1f(su.uStars, lighting.stars);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuffer);
    const xyLoc = gl.getAttribLocation(this.skyProg.program, 'aXY');
    gl.enableVertexAttribArray(xyLoc);
    gl.vertexAttribPointer(xyLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(xyLoc);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    // Meshes (static world, then dynamic actors).
    gl.useProgram(this.meshProg.program);
    const mu = this.meshProg.uniforms;
    gl.uniformMatrix4fv(mu.uMvp, false, mvp);
    gl.uniform3fv(mu.uSunDir, lighting.sunDir);
    gl.uniform3fv(mu.uSunCol, lighting.sunColor);
    gl.uniform3fv(mu.uAmbient, lighting.ambient);
    gl.uniform3fv(mu.uCamPos, camera.pos);
    gl.uniform3fv(mu.uFogCol, lighting.horizon);
    gl.uniform1f(mu.uFogNear, lighting.fogNear);
    gl.uniform1f(mu.uFogFar, lighting.fogFar);
    gl.uniform1f(mu.uTime, time);
    if (this.staticBuffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.staticBuffer);
      this.bindMeshAttribs(this.meshProg);
      gl.drawArrays(gl.TRIANGLES, 0, this.staticCount);
    }
    if (dynamic && dynamic.vertexCount > 0) {
      const interleaved = new Float32Array(dynamic.vertexCount * 10);
      for (let i = 0; i < dynamic.vertexCount; i++) {
        interleaved.set(dynamic.pos.slice(i * 3, i * 3 + 3), i * 10);
        interleaved.set(dynamic.nor.slice(i * 3, i * 3 + 3), i * 10 + 3);
        interleaved.set(dynamic.col.slice(i * 3, i * 3 + 3), i * 10 + 6);
        interleaved[i * 10 + 9] = dynamic.glow[i];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynamicBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.DYNAMIC_DRAW);
      this.bindMeshAttribs(this.meshProg);
      gl.drawArrays(gl.TRIANGLES, 0, dynamic.vertexCount);
    }

    // Sea last, translucent. Mesh-only attributes off so the water draw
    // never reads past the dynamic buffer.
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.disableVertexAttribArray(3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.waterProg.program);
    const wu = this.waterProg.uniforms;
    gl.uniformMatrix4fv(wu.uMvp, false, mvp);
    gl.uniform1f(wu.uTime, time);
    gl.uniform3fv(wu.uCamPos, camera.pos);
    gl.uniform3fv(wu.uSunDir, lighting.sunDir);
    gl.uniform3fv(wu.uDeep, lighting.seaDeep);
    gl.uniform3fv(wu.uShallow, lighting.seaShallow);
    gl.uniform3fv(wu.uFogCol, lighting.horizon);
    gl.uniform1f(wu.uFogNear, lighting.fogNear);
    gl.uniform1f(wu.uFogFar, lighting.fogFar);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.waterBuffer);
    const posLoc = gl.getAttribLocation(this.waterProg.program, 'aPos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, this.waterCount);
    gl.disable(gl.BLEND);
  }

  // Project a world point to screen pixels for HUD markers.
  project(point, camera, width, height) {
    const aspect = width / height;
    const mvp = multiply(perspective(1.08, aspect, 0.1, 1400), lookAt(camera.pos, camera.target));
    const [x, y, z] = point;
    const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
    const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
    const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
    if (cw <= 0.1) return null;
    return { x: (cx / cw * 0.5 + 0.5) * width, y: (0.5 - cy / cw * 0.5) * height, behind: false };
  }
}

export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export function norm3(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
