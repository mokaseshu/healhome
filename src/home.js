import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { startTiffin } from './hero.js';
import { startPlate } from './plate.js';
import { TALL, startMenu, swipeRooms, swipeLanes } from './phone.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = document.documentElement.classList.contains('calm');
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis;
if (fine && !calm) {
  lenis = new Lenis({ lerp: 0.115 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const goTo = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.5 }) : window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }));
const topOf = (el) => el.getBoundingClientRect().top + scrollY;
const shutMenu = startMenu();

$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    shutMenu();
    const inside = el.id === 'inside';
    requestAnimationFrame(() => goTo(inside ? (calm ? topOf($('.note-1')) - 90 : topOf(el) + (el.offsetHeight - innerHeight) * 0.27) : topOf(el)));
    history.replaceState(null, '', a.getAttribute('href'));
    if (a.classList.contains('skip')) {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
  })
);

const bar = $('.top');
let last = scrollY;
const onScroll = () => {
  const y = scrollY;
  const past = y > innerHeight * 0.5;
  bar.classList.toggle('solid', past);
  if (y < 30 || y < last - 3) bar.classList.remove('away');
  else if (y > last + 3 && !bar.contains(document.activeElement)) bar.classList.add('away');
  last = y;
};
addEventListener('scroll', onScroll, { passive: true });
bar.addEventListener('focusin', () => bar.classList.remove('away'));
onScroll();

startTiffin({ gsap, ScrollTrigger, calm, fine });
startPlate({ calm });

const wipeRooms = () => {
  const walk = gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: { trigger: '.rooms', start: 'top top', end: 'bottom bottom', scrub: 0.35 } });
  $$('.room').forEach((r, i) => {
    if (!i) return;
    const at = 0.4 + (i - 1) * 1.45;
    walk.fromTo(r, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, at);
    walk.fromTo('.wall', { x: () => innerWidth + 24 }, { x: -24, duration: 1, immediateRender: i === 1 }, at);
    walk.fromTo($$('.far i', r), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, at + 0.62);
  });
  walk.to({}, { duration: 0.6 });
};

const rollLanes = () => {
  $$('.swipe').forEach((s) => s.classList.add('moves'));
  $$('.lane').forEach((lane) => {
    const back = lane.classList.contains('back');
    const span = () => lane.offsetWidth - innerWidth;
    const plates = $$('img', lane);
    const turn = gsap.quickSetter(plates, 'rotation', 'deg');
    const from = () => (back ? -span() - innerWidth * 0.1 : innerWidth * 0.12);
    const to = () => (back ? innerWidth * 0.08 : -span() - innerWidth * 0.04);
    let r = 100;
    gsap.fromTo(lane, { x: from }, {
      x: to,
      ease: 'none',
      scrollTrigger: { trigger: '.roll', start: 'top bottom', end: 'bottom top', scrub: 0.4, invalidateOnRefresh: true, onRefresh: () => (r = plates[0].offsetWidth / 2) },
      onUpdate() {
        turn(((gsap.getProperty(lane, 'x') / r) * 180) / Math.PI);
      }
    });
  });
  return () => $$('.swipe').forEach((s) => s.classList.remove('moves'));
};

const either = { tall: TALL, any: 'all' };
gsap.matchMedia().add(either, ({ conditions: { tall } }) => {
  const undo = tall ? [swipeRooms({ gsap, ScrollTrigger, calm }), calm || swipeLanes({ gsap })] : calm ? [] : [wipeRooms(), rollLanes()];
  return () => undo.forEach((f) => typeof f === 'function' && f());
});

if (!calm) {
  gsap.fromTo('.cook img', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.cook', start: 'top bottom', end: 'bottom top', scrub: true } });

  const times = $('.times');
  const mover = $('.mover');
  const setY = gsap.quickSetter(mover, 'y', 'px');
  ScrollTrigger.create({
    trigger: times,
    start: 'top 62%',
    end: 'bottom 58%',
    scrub: 0.3,
    onUpdate: (st) => {
      times.style.setProperty('--go', st.progress);
      setY(st.progress * (times.offsetHeight - 56));
    }
  });
  times.style.setProperty('--go', 0);
}

const night = $('.night .stage');
const aim = () => {
  const w = night.offsetWidth;
  const h = night.offsetHeight;
  const k = Math.max(w / 2304, h / 1296);
  const cx = (w - 2304 * k) * parseFloat(getComputedStyle(night).getPropertyValue('--ox')) + 0.856 * 2304 * k;
  const cy = h - 1296 * k + 0.854 * 1296 * k;
  night.style.setProperty('--cx', cx + 'px');
  night.style.setProperty('--cy', cy + 'px');
  return Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 40;
};
let reach = aim();
addEventListener('resize', () => (reach = aim()));
const light = (v) => {
  const near = Math.min(1, v / 0.2) * night.offsetHeight * 0.17;
  const far = Math.min(1, Math.max(0, (v - 0.36) / 0.52));
  night.style.setProperty('--r', near + far * far * (3 - 2 * far) * reach + 'px');
};
if (!calm)
  gsap.matchMedia().add(either, ({ conditions: { tall } }) => {
    const o = { v: 0 };
    const onUpdate = () => light(o.v);
    light(0);
    if (tall) gsap.to(o, { v: 1, duration: 3.2, ease: 'none', onUpdate, scrollTrigger: { trigger: '.night', start: 'top 40%', once: true } });
    else gsap.to(o, { v: 1, ease: 'none', onUpdate, scrollTrigger: { trigger: '.night', start: 'top 30%', end: 'bottom bottom', scrub: 0.5 } });
  });

document.fonts?.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => {
  ScrollTrigger.refresh();
  setTimeout(() => $$('.room img').forEach((i) => (i.loading = 'eager')), 1200);
});
