import { TALL as TALL_QUERY } from './phone.js';
import FRAME from './frame.json';
import { createRig } from './rig.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const SHUT = 0.17;
const LIGHT = '(max-width: 600px), (max-height: 480px)';

const HERO = { ty: -115, D: 9000, yaw: 0, pitch: 0, up: 1, lid: 1.08, lidRoll: -0.055, upRoll: 0.012, upper: 1, lower: 1, far: 0, side: 0, first: 0, second: 0, sink: 0, steam: 1 };
const WIDE = {
  hero: { ...HERO, units: 3400, x: 0, y: 0.028 },
  top: { units: 1900, ty: -470, x: 0.2, y: 0.05, D: 5600, yaw: -0.1, pitch: -0.085, up: 1, lid: 1.62, lidRoll: -0.2, upRoll: 0, far: 1, side: 1, first: 1, steam: 0.9 },
  low: { units: 1900, ty: 640, x: -0.2, y: 0.04, D: 5600, yaw: 0.1, pitch: -0.085, up: 1.9, lid: 2.3, lidRoll: -0.05, far: 1, side: -1, first: 0, second: 1, steam: 0.9 },
  shut: { units: 2420, ty: 540, x: 0.19, y: 0.02, D: 7600, yaw: -0.07, pitch: SHUT, up: 0, lid: 0, lidRoll: 0, upper: 0, lower: 0, far: 0, side: 0, second: 0, steam: 0 }
};
const TALL = {
  hero: { ...HERO, units: 4900, x: 0.13, y: -0.05 },
  top: { units: 2100, ty: -470, x: 0, y: -0.2, D: 5600, yaw: -0.09, pitch: -0.085, up: 1, lid: 1.8, lidRoll: -0.2, upRoll: 0, far: 1, side: 0, first: 1, sink: 2000, steam: 0.9 },
  low: { units: 2100, ty: 640, x: 0, y: -0.2, D: 5600, yaw: 0.09, pitch: -0.085, up: 2, lid: 2.6, lidRoll: -0.05, far: 1, side: 0, first: 0, second: 1, sink: 0, steam: 0.9 },
  shut: { units: 2600, ty: 540, x: 0, y: -0.1, D: 7600, yaw: -0.07, pitch: SHUT, up: 0, lid: 0, lidRoll: 0, upper: 0, lower: 0, far: 0, side: 0, second: 0, steam: 0 }
};

const KIT = [
  { name: 'carrot', k: 1.35, wide: [-850, -800, 760], tall: [-1090, -700, 620], turn: [0.35, 0.55, -0.3], top: [-600, -1110, 330] },
  { name: 'tilt', k: 1.5, wide: [905, -700, 900], tall: [985, -790, 620], turn: [0.1, -0.35, 0.25], top: [640, -1140, 260] },
  { name: 'sprig', roomy: 1, k: 1.6, wide: [-1290, 640, 700], tall: [-1330, 560, 420], turn: [0.25, 0.35, 0.5] },
  { name: 'chilli', lo: 1, k: 1.35, wide: [1090, 250, 820], tall: [-1010, 1010, 620], turn: [0.2, -0.25, 0.15], low: [480, -60, 320] },
  { name: 'bean', k: 1.2, wide: [-1060, 210, 520], tall: [-1040, 60, 700], turn: [0.3, 0.25, 0.4], top: [-190, -1320, 380] },
  { name: 'leaf', roomy: 1, k: 1.3, wide: [820, -1330, 260], tall: [930, -1400, 200], turn: [0.4, -0.4, 0.6], top: [250, -1370, -80] },
  { name: 'cuke', k: 1.3, wide: [-1560, -960, -640], tall: [-1690, -150, -500], turn: [-0.35, 0.5, 0.3] },
  { name: 'garlic', lo: 1, k: 1.2, wide: [1500, -900, -420], tall: [-1540, -1180, -200], turn: [0.3, 0.35, -0.5], low: [150, -200, 220] },
  { name: 'garlic', lo: 1, roomy: 1.45, k: 1.05, wide: [-980, 900, 260], tall: [900, 1190, 420], turn: [-0.3, -0.3, 1.1], low: [790, 130, 380] },
  { name: 'edge', k: 1.2, wide: [1010, 900, 640], tall: [-1790, 1010, 120], turn: [0.2, 0.2, 0.7] },
  { name: 'bent', k: 1.15, wide: [-980, -1340, 300], tall: [-860, -1260, 350], turn: [0.2, 0.3, -0.35], top: [-860, -1330, 100] },
  { name: 'leaf', k: 1.1, wide: [1830, 330, -1100], tall: [1120, 330, -400], turn: [0.5, 0.4, -0.9] },
  { name: 'bean', k: 1, wide: [1500, 780, -700], tall: [-2100, -560, -900], turn: [0.2, -0.3, -0.5] },
  { name: 'tilt', k: 1.1, wide: [-1930, 300, -1500], tall: [-2160, 1500, -900], turn: [0.2, 0.3, -0.6] },
  { name: 'carrot', k: 0.95, wide: [2180, -880, -1700], tall: null, turn: [0.5, 0.4, 0.3] },
  { name: 'leaf', near: 2.35, roomy: 1, k: 1, rim: -0.468, wide: [0, 230], tall: [-905, 40], turn: [0.5, 0.2, 0.9] },
  { name: 'carrot', near: 2.5, roomy: 1, k: 0.95, rim: 0.462, wide: [0, 210], tall: [420, 690], turn: [0.5, -0.5, 0.4] },
  { name: 'cuke', near: 2.2, roomy: 1.45, k: 0.9, wide: [-440, -790], tall: [470, -700], turn: [0.4, 0.3, 0.9] }
];

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const pieces = () => {
  const rnd = dice(77);
  const list = KIT.map((p) => ({ ...p }));
  const spot = (reach, taller) => {
    for (;;) {
      const x = (rnd() < 0.5 ? -1 : 1) * (800 + rnd() ** 1.7 * reach);
      const y = -1420 + rnd() * 2500;
      if (taller || (!(y > -480 && y < 90) && !(y > 900 && Math.abs(x) > 900))) return [x, y, rnd() * 2100 - 1100];
    }
  };
  for (let i = 0; i < 24; i++) {
    const lo = i % 2;
    const x = lo ? mix(-640, -60, rnd()) : mix(-720, 820, rnd());
    list.push({
      name: lo ? (i % 4 === 1 ? 'rice' : 'rice2') : i % 4 ? 'seed' : 'seed2', lo, k: mix(0.9, 1.25, rnd()), wide: spot(1300, false), tall: spot(900, true), turn: [rnd() * 0.8, rnd() * 0.8, rnd() * 6.3],
      top: !lo && i % 3 ? [x, mix(-1460, -930, rnd()), mix(-200, 420, rnd())] : null,
      low: lo ? [x, mix(-330, 210, rnd()), mix(-100, 420, rnd())] : i % 4 ? null : [mix(120, 820, rnd()), mix(-330, 160, rnd()), 200]
    });
  }
  return list.map((p) => ({
    ...p,
    wait: rnd() * 0.3,
    from: [(rnd() * 2 - 1) * 430, (p.lo ? 420 : -690) + rnd() * 170, 240 + rnd() * 160],
    lift: mix(260, 760, rnd()),
    spin: [(rnd() * 2 - 1) * 2.4, (rnd() * 2 - 1) * 2.4, (rnd() * 2 - 1) * 4],
    pace: mix(0.35, 0.75, rnd()),
    phase: rnd() * 6.283,
    ox: 0, oy: 0, vx: 0, vy: 0, lx: null, ly: null
  }));
};

export function startTiffin({ gsap, ScrollTrigger, calm, fine }) {
  const stage = $('.tiffin .stage');
  const canvas = $('.gl');
  const poster = $('.poster');
  const tall = matchMedia(TALL_QUERY);
  const lead = $('.lead');
  const kit = pieces();
  const wideNow = () => (tall.matches ? TALL : WIDE);

  const s = {};
  const place = () => {
    const H = canvas.clientHeight;
    const W = canvas.clientWidth;
    const P = wideNow().hero;
    const k = H / P.units;
    const [x0, y0, w, h] = FRAME[poster.src.endsWith('open.webp') ? 'open' : 'shut'];
    Object.assign(poster.style, { left: `${W * (0.5 + P.x) + x0 * k}px`, top: `${H * (0.5 + P.y) + y0 * k}px`, width: `${w * k}px`, height: `${h * k}px` });
  };
  const fit = () => {
    stage.style.setProperty('--lead', lead.offsetHeight + 'px');
    if (tall.matches) {
      const H = calm ? canvas.clientHeight : stage.offsetHeight;
      const W = stage.offsetWidth;
      const [a, b] = ['.say-a', '.say-b'].map((q) => $(q));
      const top = a.offsetTop + a.offsetHeight * 0.88;
      const end = b.offsetTop + b.offsetHeight * 0.04;
      const units = Math.max((3060 * H) / (end - top), (1640 * H) / (0.72 * W));
      Object.assign(TALL.hero, { units, y: (top + end) / 2 / H - 0.5, x: clamp(0.5 - (815 * (H / units)) / W - 0.005, 0, 0.16) });
      if (!calm) {
        const frameTo = (pose, note, up, down, sky, most) => {
          const floor = $(note).offsetTop - 14;
          const px = Math.min((floor * (1 - sky)) / (up + down), most * W);
          Object.assign(pose, { units: H / px, y: (floor - down * px) / H - 0.5 });
        };
        frameTo(TALL.top, '.note-1', 400, 850, 0.15, 0.00072);
        frameTo(TALL.low, '.note-2', 380, 830, 0.16, 0.00072);
        frameTo(TALL.shut, '.note-3', 900, 900, 0.16, 0.00056);
      }
    }
    place();
  };
  fit();
  Object.assign(s, wideNow().hero);
  const intro = { up: 0, lid: 0, cam: 0, out: 0, rattle: 0, puff: 0 };
  const hand = { x: 0, y: 0, tx: 0, ty: 0, px: -1e4, py: -1e4 };
  let rig = null;
  let seen = true;

  const show = (name) => {
    const src = `assets/tiffin/${name}.webp`;
    if (!poster.src.endsWith(src)) {
      poster.src = src;
      place();
    }
    poster.classList.add('on');
  };

  const fill = (note) => {
    const b = $('b', note);
    const bar = $('.gauge i', note);
    if (!b) return null;
    const o = { v: 0 };
    return [o, () => {
      b.textContent = Math.round(o.v * b.dataset.to);
      bar.style.setProperty('--v', o.v * bar.dataset.v);
    }];
  };

  let flat = false;
  const still = () => flat && show(s.up < 0.5 ? 'shut' : 'open');

  if (!calm) {
    let mm;
    const script = (P, side) => {
      Object.assign(s, P.hero);
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: '.tiffin', start: 'top top', end: 'bottom bottom', scrub: 0.45 }, onUpdate: still });
      const cam = (pose, at, duration) => tl.to(s, { ...pose, duration }, at);
      const say = (sel, at, until) => {
        const f = fill($(sel));
        tl.fromTo(sel, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, at);
        if (f) tl.fromTo(f[0], { v: 0 }, { v: 1, duration: 1, ease: 'power2.out', onUpdate: f[1] }, at + 0.15);
        if (until) tl.to(sel, { autoAlpha: 0, y: -50, duration: 0.55, ease: 'power2.in' }, until);
      };
      tl.to('.say-a i', { [side ? 'x' : 'y']: () => (side ? -innerWidth * 0.5 : -innerHeight * 0.3), opacity: 0, duration: 1.3, ease: 'power2.in' }, 0);
      tl.to('.say-b i', { [side ? 'x' : 'y']: () => (side ? innerWidth * 0.55 : innerHeight * 0.4), opacity: 0, duration: 1.3, ease: 'power2.in' }, 0);
      tl.to('.lead', { autoAlpha: 0, y: 40, duration: 0.7, ease: 'power2.in' }, 0);
      cam(P.top, 0.1, 1.95);
      say('.note-1', 1.55, 3.35);
      cam(P.low, 3.3, 1.7);
      say('.note-2', 4.5, 6.3);
      const { up, lid, upper, lower, ...rest } = P.shut;
      cam(rest, 6.2, 1.9);
      tl.to(s, { lower, duration: 0.85, ease: 'power1.in' }, 6.2);
      tl.to(s, { upper, duration: 1.2, ease: 'power1.in' }, 6.5);
      tl.to(s, { up, duration: 1.25, ease: 'power2.inOut' }, 6.5);
      tl.to(s, { lid, duration: 1.75, ease: 'power2.in' }, 6.45);
      say('.note-3', 7.8);
      tl.to({}, { duration: 1.5 }, 8.5);
    };
    const setup = () => {
      mm?.revert();
      fit();
      mm = gsap.matchMedia();
      mm.add({ tall: TALL_QUERY, any: 'all' }, ({ conditions }) => {
        fit();
        script(conditions.tall ? TALL : WIDE, !conditions.tall);
      });
    };
    setup();
    document.fonts?.ready.then(setup);
    addEventListener('resize', () => {
      stage.style.setProperty('--lead', lead.offsetHeight + 'px');
      place();
    });
  } else {
    document.fonts?.ready.then(() => {
      fit();
      Object.assign(s, wideNow().hero);
      rig && frame(0);
    });
    document.querySelectorAll('.note').forEach((n) => {
      const f = fill(n);
      if (f) {
        f[0].v = 1;
        f[1]();
      }
    });
  }

  const size = () => {
    rig?.resize(canvas.clientWidth, canvas.clientHeight);
    kit.forEach((p) => (p.lx = null));
  };

  const drift = (t, dt, H, W, zoom) => {
    const key = tall.matches ? 'tall' : 'wide';
    const wave = calm ? 0 : 1;
    const beat = clamp(dt / 16.7, 0.4, 3);
    const focus = (H / 900) * 13;
    const list = [];
    for (const p of kit) {
      const home = p[key];
      const fits = key === 'tall' || !p.roomy || (H > 500 && W / H > p.roomy);
      const o = home && fits ? clamp((p.lo ? s.lower : s.upper) * intro.out * 1.3 - p.wait) : 0;
      if (o <= 0) {
        p.lx = null;
        continue;
      }
      const e = o;
      const near = p.near;
      const gone = s.far * (p.top ? 1 - s.first : 1) * (p.low ? 1 - s.second : 1);
      const push = 1 + gone * (near ? 1.5 : 0.7);
      let hx = (p.rim && key === 'wide' ? (p.rim * W) / zoom / near : home[0]) * push;
      let hy = home[1] + s.ty * gone * 0.8 * (near ? 0.4 : 1);
      let hz = near ? 0 : home[2];
      const aim = (to, v) => {
        if (!to || v <= 0) return;
        hx = mix(hx, to[0], v);
        hy = mix(hy, to[1], v);
        hz = mix(hz, to[2], v);
      };
      aim(p.top, s.first);
      aim(p.low, s.second);
      if (s.side && !near && home[0] * s.side < 0) hx -= s.side * gone * 1500;
      const arc = Math.sin(Math.PI * Math.min(1, e)) * p.lift * (1 - e * 0.55);
      const sink = p.lo ? 0 : 679 * (1 - Math.min(1, s.up * intro.up));
      let x = mix(p.from[0], hx, e);
      let y = mix(p.from[1] + sink, hy, e) - arc;
      const z = near ? mix(p.from[2], s.D * (1 - 1 / near), e) : mix(p.from[2], hz, e);
      const w = p.pace;
      x += Math.sin(t * w + p.phase) * 15 * wave;
      y += Math.cos(t * w * 0.83 + p.phase * 1.7) * 24 * wave;
      const depth = 1 / Math.max(0.14, 1 - z / s.D);
      const sx = W * (0.5 + s.x) + x * zoom * depth;
      const sy = H * (0.5 + s.y) + (y - s.ty) * zoom * depth;
      if (fine && wave) {
        const dx = sx - hand.px;
        const dy = sy - hand.py;
        const d = Math.hypot(dx, dy);
        const reach = 190;
        if (d < reach && d > 1) {
          const f = ((1 - d / reach) ** 2 * 26 * beat) / zoom / depth / 6;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        p.vx = (p.vx - p.ox * 0.02 * beat) * 0.9 ** beat;
        p.vy = (p.vy - p.oy * 0.02 * beat) * 0.9 ** beat;
        p.ox += p.vx * beat;
        p.oy += p.vy * beat;
        x += p.ox;
        y += p.oy;
      }
      const free = 1 - e;
      const mx = p.lx === null ? 0 : (x - p.lx) / p.k / beat;
      const my = p.ly === null ? 0 : (y - p.ly) / p.k / beat;
      p.lx = x;
      p.ly = y;
      const tip = p.ox * 0.0016;
      list.push({
        name: p.name, x, y, z, k: p.k * mix(0.62, 1, step(0, 0.5, e)), D: s.D,
        rx: p.turn[0] * Math.cos(t * w * 0.6 + p.phase) + p.spin[0] * free,
        ry: p.turn[1] * Math.sin(t * w * 0.52 + p.phase) + p.spin[1] * free + tip,
        rz: p.turn[2] + Math.sin(t * w * 0.4 + p.phase) * 0.22 * wave + p.spin[2] * free + tip,
        a: step(0, 0.1, o) * (near ? 1 - s.far : 1),
        blur: Math.abs(depth - 1) * focus * (depth > 1 ? 1 : 1.5),
        vx: wave ? mx * 0.6 : 0, vy: wave ? my * 0.6 : 0,
        tone: mix(0.9, 1.04, clamp((z + 1500) / 2300))
      });
    }
    return list;
  };

  const plumes = (t) => {
    const amount = s.steam * step(0.35, 0.95, s.lid * intro.lid);
    const make = (n, x, y, z, w, h, a, life, wide = 0) =>
      Array.from({ length: n }, (_, i) => {
        const v = ((t / life + i / n) % 1 + 1) % 1;
        const g = 0.72 + v * 0.62;
        return { x: x + (i % 2 ? 1 : -1) * wide * (0.4 + v), y: y - h * 0.18 - v * h * 0.62, z, w: w * g, h: h * g, n: (i * 2 + 1) % 3, seed: i * 0.37 + 0.2, t: t * 0.24 + i * 3.1, a: a * Math.sin(Math.PI * v) ** 1.3 };
      }).filter((p) => p.a > 0.004);
    const burst = intro.puff;
    const lift = -(s.up * intro.up - 1) * 679;
    const up = [...make(4, -170, -560 + lift, 60, 980, 1180, 0.8 * amount, 6.4, 90)];
    if (burst > 0.003 && burst < 0.997) {
      const a = Math.sin(Math.PI * burst ** 0.55) * 0.95;
      up.push({ x: -120, y: 60 - burst * 900, z: 80, w: 1500 + burst * 900, h: 1200 + burst * 900, n: 1, seed: 0.7, t: t * 0.5, a });
      up.push({ x: 260, y: 90 - burst * 700, z: 80, w: 1300 + burst * 900, h: 1000 + burst * 700, n: 2, seed: 0.1, t: t * 0.5 + 4, a: a * 0.8 });
    }
    return { lo: make(3, -240, 420, -60, 900, 1000, 0.6 * amount * clamp(1 - s.sink / 500), 7.1, 420), up, top: make(2, 240, -760 + lift, 520, 760, 1000, 0.2 * amount, 8.3, 160) };
  };

  let last = 0;
  const frame = (t) => {
    const dt = calm ? 16.7 : clamp((t - last) * 1000 || 16.7, 1, 80);
    last = t;
    const H = canvas.clientHeight;
    const W = canvas.clientWidth;
    const wave = calm ? 0 : 1;
    const ease = 1 - 0.93 ** (dt / 16.7);
    hand.x += (hand.tx - hand.x) * ease;
    hand.y += (hand.ty - hand.y) * ease;
    const up = s.up * intro.up;
    const lid = s.lid * intro.lid;
    const open = clamp(up);
    const zoom = H / s.units;
    const shake = Math.sin(t * 74) * intro.rattle;
    const view = {
      units: s.units, tx: 0, ty: s.ty, tz: 0, x: s.x, y: s.y, D: s.D,
      yaw: s.yaw + hand.x * 0.2 + Math.sin(t * 0.42) * 0.026 * wave * open,
      pitch: mix(SHUT, s.pitch, intro.cam) - hand.y * 0.09 * mix(0.35, 1, open) + Math.sin(t * 0.33 + 1) * 0.008 * wave * open,
      up: up + Math.sin(t * 1.05) * 0.0072 * wave * open,
      lid: lid + Math.sin(t * 1.05 - 0.7) * 0.0105 * wave * clamp(lid) + Math.abs(shake) * 0.006,
      jump: 0, rock: 0, sink: s.sink,
      upRoll: (s.upRoll || 0) * open + Math.sin(t * 0.7 + 0.6) * 0.007 * wave * open,
      upTip: 0,
      lidRoll: s.lidRoll * clamp(intro.lid) + Math.sin(t * 0.62) * 0.014 * wave * clamp(lid) + shake * 0.011 + Math.sin(intro.lid * 5.2) * 0.05 * (1 - clamp(intro.lid)),
      lidTip: -SHUT * (1 - clamp(lid)),
      ground: 1
    };
    rig.render(view, drift(t, dt, H, W, zoom), plumes(t));
  };

  const seenCost = [];
  const tune = () => {
    const keep = { ...intro };
    Object.assign(intro, { up: 1, lid: 1, cam: 1, out: 1 });
    const cost = () => {
      let best = Infinity;
      for (let r = 0; r < 6 && best > 11; r++) {
        const from = performance.now();
        for (let i = 0; i < 2; i++) frame(1 + (r * 2 + i) / 60);
        rig.finish();
        best = Math.min(best, (performance.now() - from) / 2);
      }
      seenCost.push([rig.dpr, +best.toFixed(1)]);
      return best;
    };
    for (const next of [1.35, 1]) {
      if (rig.dpr <= next || cost() < 11) break;
      rig.dpr = next;
      size();
    }
    Object.assign(intro, keep);
    kit.forEach((p) => Object.assign(p, { lx: null, ly: null }));
  };

  const slow = { list: [], bad: 0 };
  const watch = (dt) => {
    if (slow.bad > 1 || dt > 250 || rig.dpr <= 1 || !document.hasFocus()) return;
    slow.list.push(dt);
    if (slow.list.length < 40) return;
    slow.bad = slow.list.sort((a, b) => a - b)[20] > 45 ? slow.bad + 1 : 0;
    slow.list = [];
    if (slow.bad < 2) return;
    rig.dpr = 1;
    seenCost.push('late');
    size();
  };

  const lean = (e) => {
    if (e.gamma === null || e.beta === null) return;
    const flip = innerWidth > innerHeight;
    const a = flip ? e.beta : e.gamma;
    const b = flip ? e.gamma : e.beta;
    hand.rx ??= a;
    hand.ry ??= b;
    hand.rx += (a - hand.rx) * 0.02;
    hand.ry += (b - hand.ry) * 0.02;
    hand.tx = clamp((a - hand.rx) / 36, -0.5, 0.5);
    hand.ty = clamp((b - hand.ry) / 36, -0.5, 0.5);
  };

  const boot = async () => {
    const early = calm || scrollY > innerHeight * 0.25;
    if (!early) show('shut');
    const wait = setTimeout(() => (show('open')), 6000);
    try {
      rig = await createRig(canvas, { base: 'assets/tiffin/', small: matchMedia(LIGHT).matches, dpr: Math.min(devicePixelRatio || 1, 2) });
    } catch {
      clearTimeout(wait);
      flat = true;
      show(!calm && s.up < 0.5 ? 'shut' : 'open');
      return;
    }
    const late = early || poster.src.endsWith('open.webp');
    clearTimeout(wait);
    size();
    addEventListener('resize', size);
    if (!calm) tune();
    if (late) Object.assign(intro, { up: 1, lid: 1, cam: 1, out: 1 });
    frame(calm ? 0 : gsap.ticker.time);
    canvas.classList.add('on');
    if (calm) {
      poster.classList.remove('on');
      return;
    }
    setTimeout(() => poster.classList.remove('on'), 60);
    if (!late) {
      const from = Math.max(0.15, 0.95 - performance.now() / 1000);
      gsap
        .timeline({ delay: from })
        .to(intro, { rattle: 1, duration: 0.22, ease: 'power1.in' }, 0)
        .to(intro, { rattle: 0, duration: 0.16 }, 0.3)
        .to(intro, { puff: 1, duration: 2.1, ease: 'power2.out' }, 0.24)
        .to(intro, { lid: 1, duration: 1.7, ease: 'elastic.out(1,.72)' }, 0.32)
        .to(intro, { up: 1, duration: 1.45, ease: 'back.out(1.5)' }, 0.42)
        .to(intro, { cam: 1, duration: 1.8, ease: 'power3.out' }, 0.32)
        .to(intro, { out: 1, duration: 2.5, ease: 'expo.out' }, 0.4)
        .timeScale(0.8);
    }
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(stage);
    if (!fine && 'DeviceOrientationEvent' in window && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', (e) => seen && lean(e), { passive: true });
    let busy = 0;
    let skip = false;
    const wake = () => (busy = performance.now() + (fine ? 15000 : 700));
    ['scroll', 'pointermove', 'touchmove'].forEach((n) => addEventListener(n, wake, { passive: true }));
    setTimeout(wake, 0);
    gsap.ticker.add((t, dt) => {
      if (!seen || document.hidden || window.__hold) return;
      const idle = performance.now() > busy && !gsap.isTweening(intro);
      skip = idle && !skip;
      if (skip) return;
      frame(t);
      if (!idle) watch(dt);
    });
  };

  if (fine) {
    addEventListener('pointermove', (e) => {
      hand.tx = e.clientX / innerWidth - 0.5;
      hand.ty = e.clientY / innerHeight - 0.5;
      const r = canvas.getBoundingClientRect();
      hand.px = e.clientX - r.left;
      hand.py = e.clientY - r.top;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => Object.assign(hand, { tx: 0, ty: 0, px: -1e4, py: -1e4 }));
  }

  boot();
  window.__tiffin = { s, intro, kit, seenCost, frame: (t) => rig && frame(t), ready: () => !!rig };
}
