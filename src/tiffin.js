import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, BufferGeometry, Float32BufferAttribute,
  MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, ShaderMaterial, BoxGeometry, PlaneGeometry, SphereGeometry, TubeGeometry,
  CatmullRomCurve3, Vector2, Vector3, TextureLoader, CanvasTexture, PMREMGenerator, DirectionalLight,
  SRGBColorSpace, NeutralToneMapping, VSMShadowMap, RepeatWrapping, DoubleSide,
  DataTexture, RGBAFormat, FloatType, EquirectangularReflectionMapping, LinearFilter
} from 'three';

const STACK = 0.79;
const LID = 0.925;
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const rounded = (pts, steps = 6) => {
  const out = [];
  pts.forEach(([x, y, r], i) => {
    const a = pts[i - 1];
    const b = pts[i + 1];
    if (!r || !a || !b) return out.push(new Vector2(x, y));
    const va = new Vector2(a[0] - x, a[1] - y);
    const vb = new Vector2(b[0] - x, b[1] - y);
    const la = va.length();
    const lb = vb.length();
    va.normalize();
    vb.normalize();
    const half = Math.acos(clamp(va.dot(vb), -1, 1)) / 2;
    const d = Math.min(r / Math.tan(half), la * 0.49, lb * 0.49);
    const p0 = new Vector2(x, y).addScaledVector(va, d);
    const p1 = new Vector2(x, y).addScaledVector(vb, d);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      out.push(new Vector2(u * u * p0.x + 2 * u * t * x + t * t * p1.x, u * u * p0.y + 2 * u * t * y + t * t * p1.y));
    }
  });
  return out;
};

const lathe = (pts, seg, density = 1.5) => {
  const p = rounded(pts);
  const g = new LatheGeometry(p, seg);
  const len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + p[i].distanceTo(p[i - 1]));
  const uv = g.attributes.uv;
  for (let i = 0; i <= seg; i++) for (let j = 0; j < p.length; j++) uv.setXY(i * p.length + j, (i / seg) * 2, len[j] * density);
  return g;
};

const polar = (r0, r1, a0, a1, rings, segs, map) => {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j <= segs; j++) {
      const r = mix(r0, r1, i / rings);
      const a = mix(a0, a1, j / segs);
      const m = map(r, a);
      pos.push(...m.p);
      uv.push(...m.uv);
    }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j;
      const b = a + segs + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const foodGeometry = (R, segs) =>
  polar(0.0001, R, 0, TAU, 40, segs, (r, a) => {
    const x = Math.cos(a) * r;
    const z = -Math.sin(a) * r;
    const q = r / R;
    return { p: [x, 0.075 * (1 - q * q * q), z], uv: [0.5 + x / (2 * R), 0.5 - z / (2 * R)] };
  });

const wrap = (u, y, R) => [Math.sin(u / R) * R, y, Math.cos(u / R) * R];

const doorway = (half, y0, y1, R) => {
  const pos = [];
  const uv = [];
  const idx = [];
  const nx = 24;
  const ny = 6;
  for (let i = 0; i <= ny; i++)
    for (let j = 0; j <= nx; j++) {
      const u = mix(-half, half, j / nx);
      const y = mix(y0, y1, i / ny);
      pos.push(...wrap(u, y, R));
      uv.push(j / nx, i / ny);
    }
  for (let i = 0; i < ny; i++)
    for (let j = 0; j < nx; j++) {
      const a = i * (nx + 1) + j;
      const b = a + nx + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const archway = (half, y0, R) => polar(0.0001, half, 0, Math.PI, 14, 40, (r, a) => ({ p: wrap(Math.cos(a) * r, y0 + Math.sin(a) * r, R), uv: [0, 0] }));

const line3 = (pts) => new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'catmullrom', 0.5);
const arcPoints = (r, y0, R, n = 40) => Array.from({ length: n + 1 }, (_, i) => wrap(Math.cos((Math.PI * i) / n) * r, y0 + Math.sin((Math.PI * i) / n) * r, R));

const loopCurve = (w, h, r) => {
  const pts = [];
  const corner = (cx, cy, from) => {
    for (let k = 0; k <= 4; k++) {
      const a = from + (Math.PI / 2) * (k / 4);
      pts.push(new Vector3(0, cy + Math.sin(a) * r, cx + Math.cos(a) * r));
    }
  };
  corner(w / 2 - r, h - r, 0);
  corner(-w / 2 + r, h - r, Math.PI / 2);
  corner(-w / 2 + r, r, Math.PI);
  corner(w / 2 - r, r, Math.PI * 1.5);
  return new CatmullRomCurve3(pts, true, 'catmullrom', 0.12);
};

const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const band = (v, a, b, s) => step(a - s, a + s, v) * (1 - step(b - s, b + s, v));

const studio = (w) => {
  const h = w / 2;
  const d = new Float32Array(w * h * 4);
  const deg = 180 / Math.PI;
  for (let y = 0; y < h; y++) {
    const el = ((y + 0.5) / h - 0.5) * 180;
    for (let x = 0; x < w; x++) {
      const ang = ((x + 0.5) / w - 0.5) * TAU;
      const az = Math.atan2(Math.cos(ang), Math.sin(ang)) * deg;
      const up = step(-12, 26, el);
      const low = 0.2 + 0.8 * step(-84, -34, el);
      const side = step(64, 118, Math.abs(az));
      let r = mix(0.4 * low, 0.3, up);
      let g = mix(0.33 * low, 0.29, up);
      let b = mix(0.22 * low, 0.28, up);
      r = mix(r, mix(0.52 * low, 0.24, up), side);
      g = mix(g, mix(0.29 * low, 0.17, up), side);
      b = mix(b, mix(0.035 * low, 0.1, up), side);
      const tall = band(el, -74, 56, 9);
      const dark = (1 - 0.93 * band(az, -40, -26, 3) * tall) * (1 - 0.88 * band(az, 22, 44, 5) * tall) * (1 - 0.8 * band(az, 70, 84, 5) * tall);
      r *= dark;
      g *= dark;
      b *= dark;
      const add = (i, cr, cg, cb) => {
        r += i * cr;
        g += i * cg;
        b += i * cb;
      };
      const bar = clamp(1 - band(az, -61.2, -59.4, 0.4) - band(el, 8, 10.4, 0.5));
      add(5.6 * band(az, -76, -45, 1.4) * band(el, -56, 46, 3) * bar, 1, 0.985, 0.95);
      add(4.6 * band(az, 50, 59, 1.4) * band(el, -62, 60, 4), 1, 0.98, 0.94);
      add(0.34 * band(az, -17, 9, 9) * band(el, -66, 60, 10), 1, 0.98, 0.95);
      add(2 * step(146, 158, Math.abs(az)) * band(el, 2, 46, 6), 1, 0.92, 0.78);
      const dy = Math.sin(el / deg);
      if (dy > 0.3) {
        const c = Math.cos(el / deg) / dy;
        const px = Math.sin(az / deg) * c;
        const pz = Math.cos(az / deg) * c;
        const cross = clamp(1 - band(px, -0.77, -0.73, 0.01) - band(pz, -0.02, 0.02, 0.01));
        add(4.4 * band(px, -1.16, -0.34, 0.025) * band(pz, -0.66, 0.62, 0.025) * cross, 1, 0.985, 0.95);
        add(0.7 * band(px, 0.2, 1.5, 0.3) * band(pz, -0.9, 0.7, 0.3), 1, 0.96, 0.9);
      }
      const k = (y * w + x) * 4;
      d[k] = r;
      d[k + 1] = g;
      d[k + 2] = b;
      d[k + 3] = 1;
    }
  }
  const t = new DataTexture(d, w, h, RGBAFormat, FloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};

const blob = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 30, 128, 128, 128);
  g.addColorStop(0, 'rgba(70,30,0,.62)');
  g.addColorStop(0.52, 'rgba(80,36,0,.42)');
  g.addColorStop(0.74, 'rgba(96,48,0,.14)');
  g.addColorStop(1, 'rgba(110,60,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

const steamMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { t: { value: 0 }, o: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;uniform float t;uniform float o;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}void main(){vec2 p=v;p.x+=(b(vec2(p.y*2.2-t*.22,t*.07))-.5)*.5*p.y;float s=smoothstep(.42,.78,b(vec2(p.x*4.2,p.y*1.7-t*.34)));float m=smoothstep(.0,.16,v.y)*smoothstep(1.,.35,v.y)*smoothstep(.5,.12,abs(p.x-.5));gl_FragColor=vec4(1.,.99,.96,s*m*o);}'
  });

export async function createTiffin(canvas, { base = 'assets/tex/', dpr = 1, lite = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const loader = new TextureLoader();
  const names = ['rice.webp', 'rice-n.webp', 'rice-h.png', 'greens.webp', 'greens-n.webp', 'greens-h.png', 'brush.webp'];
  const [rice, riceN, riceH, greens, greensN, greensH, brush] = await Promise.all(names.map((n) => loader.loadAsync(base + n)));
  [rice, greens].forEach((t) => (t.colorSpace = SRGBColorSpace));
  [rice, greens, brush].forEach((t) => (t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())));
  brush.wrapS = brush.wrapT = RepeatWrapping;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = studio(lite ? 384 : 768);
  scene.environment = pmrem.fromEquirectangular(env).texture;
  env.dispose();
  pmrem.dispose();

  const seg = lite ? 96 : 160;
  const steel = new MeshPhysicalMaterial({ color: 0xe9ebec, metalness: 1, roughness: 0.32, roughnessMap: brush, bumpMap: brush, bumpScale: 0.06 });
  const polished = new MeshPhysicalMaterial({ color: 0xf1f2f2, metalness: 1, roughness: 0.14 });
  const enamel = new MeshPhysicalMaterial({ color: 0x640f38, metalness: 0, roughness: 0.55, specularIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
  const doorMat = new MeshPhysicalMaterial({ color: 0xee9a04, roughness: 0.5, specularIntensity: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.1, emissive: 0xffa51f, emissiveIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -2 });
  const food = (map, normalMap, displacementMap) =>
    new MeshPhysicalMaterial({ map, normalMap, normalScale: new Vector2(0.9, 0.9), displacementMap, displacementScale: 0.05, displacementBias: -0.025, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.62, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.2 });

  const shade = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const tierGeo = lathe(
    [
      [0, 0.02], [0.86, 0.02, 0.02], [0.9, 0, 0.02], [0.945, 0, 0.035], [0.945, 0.1, 0.02], [1, 0.14, 0.035], [1, 0.225, 0.01],
      [1.012, 0.235, 0.008], [1, 0.245, 0.01], [1, 0.845, 0.015], [1.034, 0.862, 0.02], [1.036, 0.905, 0.022], [0.975, 0.912, 0.02],
      [0.972, 0.12, 0.06], [0.9, 0.06, 0.05], [0, 0.06]
    ],
    seg
  );
  const roofGeo = lathe([[1.075, 0, 0.004], [1.13, -0.004, 0.02], [1.142, 0.03, 0.02], [1.09, 0.062, 0.05], [0.13, 0.7, 0.07], [0, 0.712]], seg);
  const underGeo = lathe([[0, 0.64], [0.9, 0.05, 0.05], [0.932, -0.085, 0.01], [0.955, -0.09, 0.008], [0.962, -0.004, 0.012], [1.08, 0.001]], seg);
  const knobGeo = lathe([[0.15, 0.665, 0.01], [0.14, 0.715, 0.015], [0.062, 0.745, 0.03], [0.062, 0.79, 0.02], [0.125, 0.825, 0.05], [0.118, 0.91, 0.05], [0, 0.925]], 64);
  const DOOR = 0.3;
  const foodGeo = foodGeometry(0.972, seg);
  const loopGeo = new TubeGeometry(loopCurve(0.3, 0.42, 0.045), 72, 0.016, 10, true);
  const plateGeo = lathe([[0, 0], [0.05, 0, 0.01], [0.05, 0.03, 0.01], [0, 0.03]], 32);

  const clip = (side) => {
    const g = new Group();
    g.position.set(side * 1.03, 0.6, 0);
    const swing = new Group();
    swing.add(shade(new Mesh(loopGeo, polished)));
    g.add(swing);
    const strap = new Mesh(new BoxGeometry(0.03, 0.075, 0.24), polished);
    strap.position.set(-side * 0.012, 0, 0);
    g.add(shade(strap));
    [-0.08, 0.08].forEach((z) => {
      const b = new Mesh(plateGeo, polished);
      b.rotation.z = -side * Math.PI * 0.5;
      b.scale.set(0.5, 0.5, 0.5);
      b.position.set(side * 0.002, 0, z);
      g.add(b);
    });
    g.userData = { swing, side };
    return g;
  };

  const trim = new MeshPhysicalMaterial({ color: 0x640f38, roughness: 0.5, specularIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  const tube = (pts, r = 0.017) => shade(new Mesh(new TubeGeometry(line3(pts), Math.max(6, pts.length * 2), r, 10, false), trim));

  const tier = (material, front) => {
    const g = new Group();
    g.add(shade(new Mesh(tierGeo, steel)));
    const f = shade(new Mesh(foodGeo, material));
    f.position.y = 0.735;
    g.add(f);
    const d = new Mesh(front, doorMat);
    d.receiveShadow = true;
    g.add(d);
    const clips = [clip(1), clip(-1)];
    clips.forEach((c) => g.add(c));
    g.userData = { clips, food: f };
    return g;
  };

  const lower = tier(food(rice, riceN, riceH), doorway(DOOR, 0.255, 0.84, 1.004));
  const upper = tier(food(greens, greensN, greensH), archway(DOOR, 0.255, 1.004));
  const post = (u) => [0.245, 0.45, 0.65, 0.846].map((y) => wrap(u, y, 1.004));
  lower.add(tube(post(DOOR)), tube(post(-DOOR)), tube(Array.from({ length: 13 }, (_, i) => wrap(mix(-DOOR, DOOR, i / 12), 0.25, 1.004))));
  upper.add(tube(arcPoints(DOOR, 0.246, 1.004)));
  const pull = shade(new Mesh(new SphereGeometry(0.026, 20, 16), polished));
  pull.position.set(...wrap(DOOR * 0.62, 0.52, 1.024));
  lower.add(pull);
  const lid = new Group();
  lid.add(shade(new Mesh(roofGeo, enamel)), shade(new Mesh(underGeo, steel)), shade(new Mesh(knobGeo, polished)));

  const box = new Group();
  box.add(lower, upper, lid);
  scene.add(box);

  const key = new DirectionalLight(0xfff4e2, 1.5);
  key.position.set(-3.6, 7.5, 4.2);
  key.target.position.set(0, 1.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(512);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3.6, bottom: -2.6, near: 1, far: 16 });
  key.shadow.radius = 13;
  key.shadow.blurSamples = lite ? 12 : 22;
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);

  const floor = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ color: 0x5a2c00, opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.004;
  floor.receiveShadow = true;
  const contact = new Mesh(new PlaneGeometry(3.3, 3.3), new MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, toneMapped: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0.05, -0.002, 0.04);
  scene.add(floor, contact);

  const steam = [lower, upper].map((t, i) => {
    const m = new Mesh(new PlaneGeometry(1.7, 1.9), steamMaterial());
    m.position.set(i ? 0.1 : -0.1, 1.72, 0.1);
    m.renderOrder = 5;
    t.add(m);
    return m;
  });

  const camera = new PerspectiveCamera(24, 1, 0.5, 80);
  let W = 1;
  let H = 1;
  const resize = (w, h) => {
    W = w;
    H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  };

  const target = new Vector3();
  const pose = (p) => {
    const lift = p.lift ?? 0;
    const gap = p.gap ?? 0.82;
    lower.position.y = p.drop ?? 0;
    upper.position.y = lower.position.y + STACK + gap * lift;
    lid.position.y = upper.position.y + LID + gap * (p.lidGap ?? 1) * (p.lidLift ?? lift);
    lid.rotation.z = p.lidTilt ?? 0;
    lid.rotation.x = p.lidPitch ?? 0;
    lid.position.x = -(p.lidTilt ?? 0) * 0.35;
    lower.rotation.y = 0;
    upper.rotation.y = p.twist ?? 0;
    box.rotation.y = p.yaw ?? 0;
    [lower, upper].forEach((t, i) => {
      const c = i ? p.clipTop ?? p.clip ?? 1 : p.clip ?? 1;
      t.userData.clips.forEach((g) => {
        const s = g.userData.side;
        g.userData.swing.rotation.z = -s * mix(2.86, i ? 0.13 : 0.0, c);
      });
    });
    doorMat.emissiveIntensity = p.glow ?? 0.05;
    const e = p.elev ?? 0.5;
    const units = p.units ?? 5;
    const dist = units / (2 * Math.tan((camera.fov * Math.PI) / 360));
    target.set(0, p.look ?? 1.6, 0);
    camera.position.set(0, target.y + Math.sin(e) * dist, Math.cos(e) * dist);
    camera.lookAt(target);
    camera.setViewOffset(W, H, -(p.x ?? 0) * W, -(p.y ?? 0) * H, W, H);
    camera.updateProjectionMatrix();
    const ground = p.ground ?? 1;
    floor.material.opacity = 0.16 * ground;
    contact.material.opacity = ground;
    contact.visible = floor.visible = ground > 0.01;
    steam.forEach((m) => {
      m.material.uniforms.t.value = p.time ?? 0;
      m.material.uniforms.o.value = p.steam ?? 0;
      m.visible = (p.steam ?? 0) > 0.01;
      m.rotation.y = -(p.yaw ?? 0);
    });
  };

  const v = new Vector3();
  const project = (part, x, y, z) => {
    const g = { lower, upper, lid }[part];
    v.set(x, y, z);
    g.updateWorldMatrix(true, false);
    v.applyMatrix4(g.matrixWorld).project(camera);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
  };

  const render = () => renderer.render(scene, camera);
  const dispose = () => renderer.dispose();
  return { resize, pose, render, project, dispose, renderer };
}
