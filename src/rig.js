import P from './parts.json';

const D0 = 9000;
const TILT = 0.464;
const UP = [0, -Math.cos(TILT), Math.sin(TILT)];
const MID = [1024, 1536];
const NEST = 1213 / Math.cos(TILT);
const DROP = 679 / Math.cos(TILT);
const LID = 1.07;

const VS = `#version 300 es
in vec2 a;
uniform vec4 uv,at,z;
uniform vec2 pv;
uniform mat4 m;
uniform float grow;
uniform highp sampler2D relief;
out vec2 t;
out vec2 q;
void main(){
  q=(a-.5)*grow+.5;
  t=uv.xy+q*uv.zw;
  float d=z.x+z.y*textureLod(relief,t,0.).r;
  vec2 p=at.xy+q*at.zw;
  gl_Position=m*vec4(p*(1.-(z.z+d)*z.w)-pv,d,1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 t;
in vec2 q;
uniform sampler2D photo;
uniform vec4 k;
uniform vec3 shade;
out vec4 o;
void main(){
  vec4 c=texture(photo,t,shade.z-.6);
  float l=mix(shade.x,1.,smoothstep(0.,1.,shade.y*1.7-(1.-q.y)*.7));
  o=vec4(c.rgb*mix(vec3(1.,.8,.62),vec3(1.),l)*l*k.rgb,c.a)*k.a;
}`;
const BLUR = `#version 300 es
precision highp float;
in vec2 t;
in vec2 q;
uniform sampler2D photo;
uniform vec4 k,edge,soft;
uniform float lod;
out vec4 o;
void main(){
  vec4 c=vec4(0.);
  for(int i=0;i<16;i++){
    float f=float(i),r=sqrt((f+.5)/16.),g=f*2.39996;
    vec2 p=t+vec2(cos(g),sin(g))*r*soft.xy+soft.zw*(f/15.-.5);
    c+=textureLod(photo,clamp(p,edge.xy,edge.zw),lod);
  }
  o=c*.0625*vec4(k.rgb,1.)*k.a;
}`;
const VQ = `#version 300 es
in vec2 a;
uniform vec4 at;
uniform mat4 m;
out vec2 q;
void main(){q=a;gl_Position=m*vec4(at.xy+a*at.zw,0.,1.);}`;
const STEAM = `#version 300 es
precision highp float;
in vec2 q;
uniform sampler2D steam,noise;
uniform vec4 k;
out vec4 o;
vec2 n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(noise,(i+f+.5)/64.).rg;}
void main(){
  float up=1.-q.y;
  vec2 s=vec2(q.x*2.2+k.y*9.,q.y*2.4+k.z);
  vec2 d=n(s)+.5*n(s*2.1+7.)-.75;
  vec2 p=q+d*vec2(.34,.16)*(.2+up);
  float c=texture(steam,vec2((k.x+clamp(p.x,.01,.99))/3.,clamp(p.y,.01,.99))).r;
  float e=smoothstep(0.,.16,q.x)*smoothstep(1.,.84,q.x)*smoothstep(1.,.72,q.y)*smoothstep(0.,.3,q.y);
  float v=c*e*k.w;
  o=vec4(1.,.985,.94,1.)*v;
}`;
const SHADOW = `#version 300 es
precision highp float;
in vec2 q;
uniform vec4 k;
uniform vec2 hard;
out vec4 o;
void main(){
  float r=length(q-.5)*2.;
  float v=pow(1.-smoothstep(0.,1.,r),hard.x)*k.a;
  v+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*hard.y*step(.0005,v);
  v=max(v,0.);
  o=vec4(k.rgb*v,v);
}`;

const mul = (a, b) => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3];
  return r;
};
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const size = (s) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const turn = ([x, y, z], r) => {
  const c = Math.cos(r);
  const s = Math.sin(r);
  const t = 1 - c;
  return new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]);
};
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];
const chain = (...m) => m.reduce(mul);

const load = (src) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i));
    i.onerror = no;
    i.src = src;
  });

export async function createRig(canvas, { base, small, dpr }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  };
  const grid = (w, h) => {
    const v = new Float32Array((w + 1) * (h + 1) * 2);
    const id = new Uint16Array(w * h * 6);
    let n = 0;
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) (v[n++] = x / w), (v[n++] = y / h);
    n = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * (w + 1) + x;
        id.set([i, i + 1, i + w + 1, i + 1, i + w + 2, i + w + 1], n);
        n += 6;
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, id, gl.STATIC_DRAW);
    return { vao, n: id.length };
  };

  const [photo, relief, steam] = await Promise.all([load(`${base}photo${small ? '-s' : ''}.webp`), load(`${base}relief.webp`), load(`${base}steam.webp`)]);

  let sharp, soft, puff, dark, fine, even, plain, quad, atlas;
  const start = () => {
    sharp = program(VS, FS);
    soft = program(VS, BLUR);
    puff = program(VQ, STEAM);
    dark = program(VQ, SHADOW);
    fine = small ? grid(100, 56) : grid(136, 76);
    even = grid(64, 28);
    plain = grid(14, 14);
    quad = grid(1, 1);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const texture = (unit, img, mips, format) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, format[0], format[1], gl.UNSIGNED_BYTE, img);
      for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      if (mips && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2);
    };
    texture(0, photo, true, [gl.RGBA8, gl.RGBA]);
    texture(1, relief, false, [gl.R8, gl.RED]);
    texture(2, steam, false, [gl.R8, gl.RED]);
    atlas = [photo.naturalWidth, photo.naturalHeight];
    const grit = new Uint8Array(64 * 64 * 2);
    let seed = 9;
    for (let i = 0; i < grit.length; i++) grit[i] = (seed = (seed * 16807) % 2147483647) >> 7;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 64, 64, 0, gl.RG, gl.UNSIGNED_BYTE, grit);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const [g, tex] of [[sharp, { photo: 0, relief: 1 }], [soft, { photo: 0, relief: 1 }], [puff, { steam: 2, noise: 3 }]]) {
      gl.useProgram(g.p);
      for (const n in tex) gl.uniform1i(g.u[n], tex[n]);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  };
  start();
  const rig = { dpr, lost: false };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    rig.lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    start();
    rig.lost = false;
  });

  let W = 1;
  let H = 1;
  rig.resize = (w, h) => {
    W = w;
    H = h;
    canvas.width = Math.round(w * rig.dpr);
    canvas.height = Math.round(h * rig.dpr);
  };

  const rise = (h) => [UP[0] * h, UP[1] * h, UP[2] * h];
  const seat = (x, y) => {
    const Yp = -(y - MID[1]);
    const zp = Yp * Math.tan(TILT);
    const k = 1 - zp / D0;
    return { zp, pv: [(x - MID[0]) * k, (y - MID[1]) * k] };
  };
  const SEAT = { lid: seat(1013, 480), up: seat(1025, 1025.6), lo: seat(1026, 2122.9) };

  let cam, zoom;
  const piece = (g, mesh, name, model, tone, extra) => {
    const e = P[name];
    gl.useProgram(g.p);
    gl.bindVertexArray(mesh.vao);
    gl.uniformMatrix4fv(g.u.m, false, mul(cam, model));
    gl.uniform4fv(g.u.uv, e.uv);
    gl.uniform4fv(g.u.k, tone);
    extra(g.u, e);
    gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
  };
  const part = (name, seatOf, model, light, floor = 1, a = 1) =>
    a > 0.002 && piece(sharp, name.endsWith('b') ? fine : even, name, model, [1, 1, 1, a], (u, e) => {
      const [x0, y0, x1, y1] = e.at;
      gl.uniform4f(u.at, x0 - MID[0], y0 - MID[1], x1 - x0, y1 - y0);
      gl.uniform4f(u.z, e.z[0], e.z[1] - e.z[0], seatOf.zp, 1 / D0);
      gl.uniform2fv(u.pv, seatOf.pv);
      gl.uniform1f(u.grow, 1);
      gl.uniform3f(u.shade, floor, light, 0);
    });
  const bit = (b) => {
    const e = P[b.name];
    const [w, h] = e.size;
    const s = 1 / Math.max(0.12, 1 - b.z / b.D);
    if (s > 7 || b.a < 0.004) return;
    const px = zoom * s * b.k * rig.dpr;
    const out = b.blur * rig.dpr;
    const fast = Math.hypot(b.vx, b.vy) * px;
    const model = chain(move(b.x, b.y, b.z), turn(Z, b.rz), turn(Y, b.ry), turn(X, b.rx), size(b.k));
    const tone = [b.tone, b.tone, b.tone, b.a];
    const set = (u) => {
      gl.uniform4f(u.at, -w / 2, -h / 2, w, h);
      gl.uniform4f(u.z, e.z[0], e.z[1] - e.z[0], 0, 0);
      gl.uniform2f(u.pv, 0, 0);
    };
    if (out < 2.4 && fast < 3) {
      piece(sharp, plain, b.name, model, tone, (u) => {
        set(u);
        gl.uniform1f(u.grow, 1.05);
        gl.uniform3f(u.shade, 1, 1, Math.log2(1 + out * 0.8));
      });
      return;
    }
    const r = Math.min(out / px, 0.42 * Math.max(w, h));
    const c = Math.cos(b.rz);
    const n = Math.sin(b.rz);
    const m = Math.min(1, (0.5 * Math.max(w, h)) / Math.max(1, Math.hypot(b.vx, b.vy)));
    const lx = (b.vx * c + b.vy * n) * m;
    const ly = (b.vy * c - b.vx * n) * m;
    piece(soft, plain, b.name, model, tone, (u) => {
      set(u);
      const sx = e.uv[2] / w;
      const sy = e.uv[3] / h;
      const per = (sx * atlas[0]) / 1;
      gl.uniform1f(u.grow, 1 + (2 * (r + Math.hypot(lx, ly) * 0.5)) / Math.min(w, h));
      gl.uniform4f(u.soft, r * sx, r * sy, lx * sx, ly * sy);
      gl.uniform4f(u.edge, e.uv[0] - 24 * sx, e.uv[1] - 24 * sy, e.uv[0] + e.uv[2] + 24 * sx, e.uv[1] + e.uv[3] + 24 * sy);
      gl.uniform1f(u.lod, Math.max(0, Math.log2(Math.max(per / px, r * per * 0.32, Math.hypot(lx, ly) * per * 0.06, 0.5)) - 0.3));
    });
  };
  const flat = (g, x, y, z, w, h, set, spin = 0) => {
    gl.useProgram(g.p);
    gl.bindVertexArray(quad.vao);
    gl.uniformMatrix4fv(g.u.m, false, chain(cam, move(x, y, z), turn(Z, spin)));
    gl.uniform4f(g.u.at, -w / 2, -h / 2, w, h);
    set(g.u);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };

  rig.render = (s, bits, puffs) => {
    if (rig.lost) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    zoom = H / s.units;
    const ox = s.x * 2;
    const oy = -s.y * 2;
    const lens = new Float32Array([(2 * zoom) / W, 0, 0, 0, 0, (-2 * zoom) / H, 0, 0, -ox / s.D, -oy / s.D, 0, -1 / s.D, ox, oy, 0, 1]);
    cam = chain(lens, turn(X, s.pitch), turn(UP, s.yaw), move(-s.tx, -s.ty, -s.tz));

    const upBy = -DROP * (1 - s.up);
    const lidBy = -NEST * (1 - s.lid);
    const lo = SEAT.lo;
    const up = SEAT.up;
    const lid = SEAT.lid;
    const at = (seatOf, h, dx, ...rest) => {
      const [, ry, rz] = rise(h);
      return chain(move(seatOf.pv[0] + dx, seatOf.pv[1] + ry, seatOf.zp + rz), ...rest);
    };

    const base = 1390 + s.sink;
    const grain = s.clean ? 0 : 0.011;
    if (!s.tight) flat(dark, 330, base - 170, -300, 3300, 1250, (u) => {
      gl.uniform4f(u.k, ...(s.dim || [0.5, 0.23, 0]), 0.34 * s.ground);
      gl.uniform2f(u.hard, 1.3, grain);
    }, -0.2);
    flat(dark, 60, base - 116, -120, s.tight ? 1960 : 2150, s.tight ? 640 : 720, (u) => {
      gl.uniform4f(u.k, ...(s.dim || [0.36, 0.13, 0]), 0.62 * s.ground);
      gl.uniform2f(u.hard, 1.25, grain);
    });

    bits.filter((b) => b.z < -60).sort((a, b) => a.z - b.z).forEach(bit);

    const loM = chain(move(0, s.sink, 0), at(lo, s.jump, 0, turn(Z, s.rock * 0.4), turn(X, s.sink / 6200)));
    const shutUp = Math.min(1, s.up * 14);
    const shutLid = Math.min(1, s.lid * 14);
    part('lob', lo, loM, s.up, 0.22, shutUp);
    const steam = (list) =>
      list.forEach((p) =>
        flat(puff, p.x, p.y, p.z, p.w, p.h, (u) => gl.uniform4f(u.k, p.n, p.seed, p.t, p.a))
      );
    steam(puffs.lo);
    const upM = at(up, upBy + s.jump, 0, turn(Z, s.upRoll), turn(X, s.upTip), size(1 + 0.032 * (1 - Math.min(1, s.up))));
    part('upb', up, upM, s.lid, 0.2, shutLid);
    steam(puffs.up);
    part('upf', up, upM, 1);
    part('lof', lo, loM, 1);
    const lidM = at(lid, lidBy + s.jump, 12 * (1 - Math.min(1, Math.max(0, s.lid))), turn(Z, s.lidRoll), turn(X, s.lidTip), size(LID * (1 + 0.064 * (1 - Math.min(1, s.lid)))));
    part('lid', lid, lidM, 1);
    steam(puffs.top);
    bits.filter((b) => b.z >= -60).sort((a, b) => a.z - b.z).forEach(bit);
  };
  const dot = new Uint8Array(4);
  rig.finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  rig.D0 = D0;
  rig.tilt = TILT;
  return rig;
}
