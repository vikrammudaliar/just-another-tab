// Small WebGL 2 helpers, matrices, and the room's camera (the one its pictures were rendered with: models/kit.py).

export const program = (gl, vs, fs) => {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + src); gl.compileShader(s); gl.attachShader(p, s); p.log = (p.log || '') + (gl.getShaderInfoLog(s) || ''); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('cozy shader: ' + (p.log || gl.getProgramInfoLog(p)));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
  return { p, u };
};
export const FULL = 'out vec2 uv; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; uv = q; gl_Position = vec4(q * 2. - 1., 0, 1); }';   // one triangle over everything

export const target = (gl, w, h, old) => {
  const t = old || { tex: gl.createTexture(), fb: gl.createFramebuffer() }; t.w = w; t.h = h;
  gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return t;
};

/* 4×4 matrices, column by column */
export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const place = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {   // scale, then turn about x, y, z, then move
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return new Float32Array([e * c * s, f * c * s, -d * s, 0, (e * d * b - f * a) * s, (f * d * b + e * a) * s, c * b * s, 0, (e * d * a + f * b) * s, (f * d * a - e * b) * s, c * a * s, 0, x, y, z, 1]);
};
export const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

// the camera looks straight at the window wall (y = 1) from y = -2.2 at a height of 0.75; the picture is 3.2 wide there
export const CAM = { y: -2.2, z: 0.75, dist: 3.2, width: 3.2, horizon: 0.243, aspect: 16 / 9 };
/** Where a point of the room falls in the room's picture: across and down, 0 to 1, and how large things are there. */
export const project = ([x, y, z]) => { const s = CAM.dist / (y - CAM.y) / CAM.width; return [0.5 + x * s, CAM.horizon + (CAM.z - z) * s * CAM.aspect, s]; };
/** The matrix for the part of the picture the window shows: `cut` is that part, { x, y, w, h } of the picture. */
export const camera = cut => {
  const n = 0.4, f = 6, k = CAM.dist / CAM.width * 2;   // picture x: -1..1
  const sx = 1 / cut.w, ox = (1 - 2 * cut.x) / cut.w - 1, sy = 1 / cut.h, oy = 1 - (1 - 2 * cut.y) / cut.h;
  // picture coordinates px = k*x/d, py = 1 - 2*horizon + k*aspect*(z - cz)/d (up); clip = p*s + o
  const m = new Float32Array(16), A = (f + n) / (f - n), D = -2 * f * n / (f - n), c = 1 - 2 * CAM.horizon;
  m[0] = k * sx; m[4] = ox; m[12] = -CAM.y * ox;
  m[9] = k * CAM.aspect * sy; m[5] = c * sy + oy; m[13] = -CAM.z * k * CAM.aspect * sy - CAM.y * (c * sy + oy);
  m[6] = A; m[14] = -CAM.y * A + D; m[7] = 1; m[15] = -CAM.y; return m;
};
