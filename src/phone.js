const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const TALL = '(max-aspect-ratio: 1/1), (max-width: 760px) and (min-height: 481px)';

export function pullDown(box, shut) {
  let from = null;
  let gap = 0;
  const release = () => {
    if (from === null) return;
    from = null;
    box.style.transition = 'transform .28s cubic-bezier(.16,1,.3,1)';
    if (gap > 90) shut();
    box.style.transform = '';
    setTimeout(() => (box.style.transition = ''), 300);
  };
  box.addEventListener('touchstart', (e) => {
    const inner = e.target.closest('[data-scrolls]') || box;
    from = inner.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    gap = 0;
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (from === null) return;
    gap = e.touches[0].clientY - from;
    box.style.transform = gap > 6 ? `translateY(${gap}px)` : '';
  }, { passive: true });
  box.addEventListener('touchend', release);
  box.addEventListener('touchcancel', release);
}

export function startMenu() {
  const menu = $('#menu');
  $$('[data-menu]').forEach((b) => b.addEventListener('click', () => menu.showModal()));
  menu.addEventListener('click', (e) => {
    if (e.target === menu || e.target.closest('[data-shut]')) menu.close();
  });
  pullDown(menu, () => menu.close());
  return () => menu.open && menu.close();
}

export function swipeRooms({ gsap, ScrollTrigger, calm }) {
  const swap = $('#swap');
  const hops = $('#hops');
  const wall = $('.wall');
  const rooms = $$('.room', swap);
  const tabs = $$('button', hops);
  const last = rooms.length - 1;
  const hint = { v: 0 };
  const stop = new AbortController();
  const on = (el, name, fn, more) => el.addEventListener(name, fn, { signal: stop.signal, ...more });
  let w = swap.clientWidth;
  let now = -1;
  let touched = false;

  const paint = () => {
    const p = clamp(swap.scrollLeft / w + hint.v, 0, last);
    rooms.forEach((r, i) => i && (r.style.clipPath = `inset(0 0 0 ${((1 - clamp(p - i + 1)) * 100).toFixed(2)}%)`));
    const f = p % 1;
    wall.style.transform = `translateX(${f ? (1 - f) * (w + 48) - 24 : w + 60}px)`;
    hops.style.setProperty('--p', p.toFixed(4));
    const at = Math.round(p);
    if (at === now) return;
    now = at;
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === at));
    rooms.forEach((r, i) => r.classList.toggle('here', i === at));
  };
  const go = (i) => swap.scrollTo({ left: clamp(i, 0, last) * w, behavior: calm ? 'auto' : 'smooth' });

  swap.tabIndex = 0;
  swap.setAttribute('role', 'group');
  swap.setAttribute('aria-label', 'Four rooms. Swipe sideways to see each one.');
  on(swap, 'scroll', paint, { passive: true });
  on(swap, 'touchstart', () => (touched = true), { passive: true });
  tabs.forEach((t, i) => on(t, 'click', () => {
    touched = true;
    go(i);
  }));
  on(window, 'resize', () => {
    const p = Math.round(swap.scrollLeft / w);
    w = swap.clientWidth;
    swap.scrollLeft = p * w;
    paint();
  });

  let hold = null;
  on(swap, 'pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    hold = { x: e.clientX, from: swap.scrollLeft, move: 0 };
    touched = true;
    swap.style.scrollSnapType = 'none';
    swap.setPointerCapture(e.pointerId);
  });
  on(swap, 'pointermove', (e) => {
    if (!hold) return;
    hold.move = hold.x - e.clientX;
    swap.scrollLeft = hold.from + hold.move;
  });
  const drop = () => {
    if (!hold) return;
    const i = Math.round(hold.from / w) + (Math.abs(hold.move) > w * 0.12 ? Math.sign(hold.move) : 0);
    hold = null;
    go(i);
    setTimeout(() => (swap.style.scrollSnapType = ''), calm ? 0 : 650);
  };
  on(swap, 'pointerup', drop);
  on(swap, 'pointercancel', drop);

  if (!calm)
    ScrollTrigger.create({
      trigger: swap,
      start: 'top 25%',
      once: true,
      onEnter: () =>
        !touched && gsap.to(hint, { v: 0.17, duration: 0.55, ease: 'power2.out', yoyo: true, repeat: 1, repeatDelay: 0.12, delay: 0.5, onUpdate: () => (touched && (hint.v = 0), paint()) })
    });
  paint();

  return () => {
    stop.abort();
    swap.removeAttribute('tabindex');
    swap.removeAttribute('role');
    swap.removeAttribute('aria-label');
    rooms.forEach((r) => (r.style.clipPath = ''));
    wall.style.transform = '';
  };
}

export function swipeLanes({ gsap }) {
  const stop = new AbortController();
  $$('.swipe').forEach((box) => {
    const lane = $('.lane', box);
    const back = lane.classList.contains('back');
    const plates = $$('img', lane);
    const turn = gsap.quickSetter(plates, 'rotation', 'deg');
    const slide = gsap.quickSetter(lane, 'x', 'px');
    const drift = { x: 0 };
    let r = plates[0].offsetWidth / 2 || 70;
    const roll = () => {
      slide(drift.x);
      turn((((drift.x - box.scrollLeft) / r) * 180) / Math.PI);
    };
    if (back) box.scrollLeft = (box.scrollWidth - box.clientWidth) * 0.42;
    box.addEventListener('scroll', roll, { passive: true, signal: stop.signal });
    addEventListener('resize', () => (r = plates[0].offsetWidth / 2 || r), { signal: stop.signal });
    gsap.fromTo(drift, { x: back ? -46 : 46 }, { x: back ? 46 : -46, ease: 'none', onUpdate: roll, scrollTrigger: { trigger: '.roll', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
  });
  return () => stop.abort();
}
