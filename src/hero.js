import { TALL as TALL_QUERY } from './phone.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const WIDE = {
  hero: { lift: 1, gap: 0.82, lidGap: 1.06, lidTilt: 0.09, clip: 0, yaw: -0.12, elev: 0.47, units: 5.55, look: 1.86, x: 0, y: 0.015, steam: 0.55 },
  top: { gap: 0.92, lidGap: 1.72, lidTilt: 0.3, yaw: -0.46, elev: 0.68, units: 4.05, look: 2.36, x: 0.17, y: 0.02 },
  low: { gap: 1.42, lidGap: 1.15, lidTilt: 0.1, yaw: 0.36, elev: 0.7, units: 4.05, look: 0.98, x: -0.17, y: 0.02 },
  shut: { lift: 0, lidTilt: 0, clip: 1, yaw: -0.3, elev: 0.3, units: 4.15, look: 1.24, x: 0.16, y: 0.02, steam: 0 }
};
const TALL = {
  hero: { lift: 1, gap: 0.8, lidGap: 1.02, lidTilt: 0.09, clip: 0, yaw: -0.12, elev: 0.47, units: 8.4, look: 1.86, x: 0.13, y: -0.07, steam: 0.55 },
  top: { gap: 0.95, lidGap: 1.6, lidTilt: 0.3, yaw: -0.4, elev: 0.72, units: 6.4, look: 2.36, x: 0, y: -0.2 },
  low: { gap: 1.5, lidGap: 1.1, lidTilt: 0.1, yaw: 0.36, elev: 0.74, units: 6.4, look: 1.0, x: 0, y: -0.2 },
  shut: { lift: 0, lidTilt: 0, clip: 1, yaw: -0.3, elev: 0.3, units: 5.7, look: 1.24, x: 0, y: -0.1, steam: 0 }
};

export function startTiffin({ gsap, ScrollTrigger, calm, fine }) {
  const stage = $('.tiffin .stage');
  const canvas = $('.gl');
  const poster = $('.poster');
  const tall = matchMedia(TALL_QUERY);
  const lead = $('.lead');
  const fit = () => {
    stage.style.setProperty('--lead', lead.offsetHeight + 'px');
    if (!tall.matches) return;
    const H = calm ? canvas.clientHeight : stage.offsetHeight;
    const W = stage.offsetWidth;
    const [a, b] = ['.say-a', '.say-b'].map((q) => $(q));
    const top = a.offsetTop + a.offsetHeight * 0.94;
    const end = b.offsetTop + b.offsetHeight * 0.02;
    const units = Math.max((4.37 * H) / (end - top), (2.5 * H) / (0.68 * W));
    Object.assign(TALL.hero, { units, y: (top + end) / 2 / H - 0.5 + 0.01 });
    if (calm) return;
    const frameTo = (pose, note, up, down, sky, most) => {
      const floor = $(note).offsetTop - 18;
      const px = Math.min((floor * (1 - sky)) / (up + down), most * W);
      Object.assign(pose, { units: H / px, y: (floor - down * px) / H - 0.5 });
    };
    frameTo(TALL.top, '.note-1', 1.12, 2.42, 0.17, 0.4);
    frameTo(TALL.low, '.note-2', 0.7, 1.42, 0.4, 0.4);
    frameTo(TALL.shut, '.note-3', 2.3, 1.55, 0.08, 0.4);
  };
  fit();
  const s = { ...(tall.matches ? TALL : WIDE).hero };
  const intro = { drop: 1, open: 0 };
  const hand = { x: 0, y: 0, tx: 0, ty: 0, spin: 0, v: 0, held: false };
  let box = null;
  let seen = true;
  let shape = '';

  const showPoster = () => {
    if (!poster.dataset.src) return;
    poster.src = poster.dataset.src;
    delete poster.dataset.src;
    poster.onload = () => box || poster.classList.add('on');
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

  const still = () => {
    if (box || !poster.classList.contains('on')) return;
    const want = `assets/img/tiffin-${s.lift < 0.5 ? 'shut' : 'open'}.webp`;
    if (!poster.src.endsWith(want)) poster.src = want;
  };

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
      cam(P.top, 0.15, 1.9);
      say('.note-1', 1.55, 3.35);
      cam(P.low, 3.3, 1.7);
      say('.note-2', 4.5, 6.3);
      cam({ ...P.shut, clip: 0 }, 6.3, 1.7);
      tl.to(s, { clip: 1, duration: 0.55, ease: 'back.out(2)' }, 7.95);
      say('.note-3', 7.7);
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
    addEventListener('resize', () => stage.style.setProperty('--lead', lead.offsetHeight + 'px'));
  } else {
    document.fonts?.ready.then(() => {
      fit();
      Object.assign(s, (tall.matches ? TALL : WIDE).hero);
      box && frame(0);
    });
    document.querySelectorAll('.note').forEach((n) => {
      const f = fill(n);
      if (f) {
        f[0].v = 1;
        f[1]();
      }
    });
  }

  const size = () => box?.resize(canvas.clientWidth, canvas.clientHeight);

  const frame = (t) => {
    const o = intro.open;
    const lift = s.lift * o;
    hand.x += (hand.tx - hand.x) * 0.06;
    hand.y += (hand.ty - hand.y) * 0.06;
    if (!hand.held) {
      hand.spin += hand.v;
      hand.v *= 0.94;
      hand.spin *= 0.985;
    }
    const sway = calm ? 0 : Math.sin(t * 0.55) * 0.045;
    const p = {
      ...s,
      lift,
      lidLift: lift,
      lidGap: s.lidGap + (calm ? 0 : Math.sin(t * 1.15) * 0.025 * lift),
      lidTilt: s.lidTilt * o,
      clip: Math.max(s.clip, 1 - clamp(o * 2.2)),
      yaw: s.yaw + sway + hand.x * 0.34 + hand.spin,
      elev: s.elev + hand.y * 0.07,
      drop: intro.drop * 3.4,
      ground: 1 - clamp(intro.drop * 1.6),
      steam: s.steam * clamp(o),
      time: t
    };
    box.pose(p);
    const now = [p.lift, p.gap, p.lidGap * 0.2, p.lidTilt, p.yaw * 0.5, p.drop, p.clip].map((v) => v.toFixed(2)).join();
    box.renderer.shadowMap.needsUpdate = now !== shape;
    shape = now;
    box.render();
  };

  const slow = { n: 0, sum: 0, step: 0 };
  const watch = (dt) => {
    if (slow.step > 1 || dt > 250) return;
    slow.n++;
    slow.sum += dt;
    if (slow.n < 45) return;
    if (slow.sum / slow.n > 24) {
      slow.step++;
      box.renderer.setPixelRatio(slow.step === 1 ? Math.min(1.25, box.renderer.getPixelRatio()) : 0.85);
      size();
    } else slow.step = 9;
    slow.n = slow.sum = 0;
  };

  const boot = async () => {
    const wait = setTimeout(showPoster, 3500);
    try {
      const { createTiffin } = await import('./tiffin.js');
      box = await createTiffin(canvas, { base: 'assets/tex/', dpr: Math.min(devicePixelRatio || 1, tall.matches ? 1.75 : 2), lite: tall.matches });
    } catch {
      clearTimeout(wait);
      showPoster();
      return;
    }
    clearTimeout(wait);
    box.renderer.shadowMap.autoUpdate = false;
    size();
    addEventListener('resize', size);
    const early = calm || scrollY > innerHeight * 0.25 || poster.classList.contains('on');
    if (early) Object.assign(intro, { drop: 0, open: 1 });
    frame(0);
    canvas.classList.add('on');
    poster.classList.remove('on');
    if (calm) return;
    if (!early)
      gsap
        .timeline()
        .to(intro, { drop: 0, duration: 0.85, ease: 'bounce.out' })
        .to(intro, { open: 1, duration: 1.5, ease: 'elastic.out(1,.75)' }, 0.8);
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(stage);
    let busy = 0;
    let skip = false;
    const wake = () => (busy = performance.now() + 700);
    ['scroll', 'pointermove', 'touchmove'].forEach((n) => addEventListener(n, wake, { passive: true }));
    setTimeout(wake, 0);
    gsap.ticker.add((t, dt) => {
      if (!seen || document.hidden) return;
      const idle = performance.now() > busy && !gsap.isTweening(intro);
      skip = idle && !skip;
      if (skip) return;
      frame(t);
      if (!idle) watch(dt);
    });
  };

  if (fine)
    addEventListener('pointermove', (e) => {
      hand.tx = e.clientX / innerWidth - 0.5;
      hand.ty = e.clientY / innerHeight - 0.5;
    }, { passive: true });
  let px = 0;
  canvas.addEventListener('pointerdown', (e) => {
    hand.held = true;
    px = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!hand.held) return;
    hand.v = (e.clientX - px) * 0.009;
    hand.spin += hand.v;
    px = e.clientX;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => canvas.addEventListener(n, () => (hand.held = false)));

  boot();
  window.__tiffin = { s, intro, frame: (t) => box && frame(t), ready: () => !!box };
}
