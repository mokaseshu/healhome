import { COND, DISHES, BY_ID, KEY, readPlate, verdict, money } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const START = { diabetes: ['methi', 'veg'], post: ['khichdi', 'egg'], kidney: ['cauli', 'kfish'], heart: ['ragi', 'sprouts'] };
const SPOTS = [
  [],
  [[0, 0, 1.5]],
  [[-56.5, 0, 1.12], [56.5, 0, 1.12]],
  [[0, -62, 1], [-53.5, 31, 1], [53.5, 31, 1]],
  [[-46, -46, 0.9], [46, -46, 0.9], [-46, 46, 0.9], [46, 46, 0.9]]
];
const ICON = {
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2c7a4b"/><path d="M7 12.4l3.4 3.4L17.2 9" fill="none" stroke="#fffdf7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bad: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#c0392b"/><path d="M12 6.5v6.6M12 17v.2" fill="none" stroke="#fffdf7" stroke-width="2.6" stroke-linecap="round"/></svg>',
  low: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#eca70b"/><path d="M7 12h10M12 7v10" fill="none" stroke="#5c0f33" stroke-width="2.4" stroke-linecap="round"/></svg>',
  idle: ''
};

export function startPlate({ calm }) {
  const thali = $('#thali');
  const shelf = $('#shelf');
  const meters = $('#meters');
  const out = $('#verdict');
  const go = $('#plateGo');
  const dock = $('#dockGo');
  const usual = { text: dock.textContent, href: dock.getAttribute('href') };
  let near = false;
  let cond = 'diabetes';
  let ids = [...START[cond]];
  const bowls = new Map();

  const share = () => {
    dock.textContent = near ? go.textContent : usual.text;
    dock.setAttribute('href', near ? go.getAttribute('href') : usual.href);
  };

  const place = () => {
    ids.forEach((id, i) => {
      const [x, y, k] = SPOTS[ids.length][i];
      const b = bowls.get(id);
      if (!b) return;
      b.style.setProperty('--x', x + '%');
      b.style.setProperty('--y', y + '%');
      b.style.setProperty('--s', k);
    });
  };

  const drop = (id) => {
    const b = bowls.get(id);
    if (!b) return;
    bowls.delete(id);
    b.classList.add('out');
    b.tabIndex = -1;
    setTimeout(() => b.remove(), calm ? 0 : 320);
  };

  const put = (id, from) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bowl';
    b.setAttribute('aria-label', `Take ${BY_ID[id].name} off the plate`);
    b.innerHTML = `<img src="assets/img/dish/${id}.webp" alt="" width="480" height="480">`;
    b.onclick = () => toggle(id);
    thali.append(b);
    bowls.set(id, b);
    place();
    if (from && !calm) {
      const a = from.getBoundingClientRect();
      const t = thali.getBoundingClientRect();
      const w = t.width * 0.38;
      b.style.transition = 'none';
      b.style.transform = `translate(${a.left + a.width / 2 - t.left - t.width / 2}px,${a.top + a.height / 2 - t.top - t.height / 2}px) scale(${a.width / w})`;
      b.style.zIndex = 5;
      b.getBoundingClientRect();
      b.style.transition = '';
      b.style.transform = '';
      setTimeout(() => (b.style.zIndex = ''), 700);
    }
  };

  const paint = (note) => {
    const r = readPlate(ids, cond);
    if (meters.childElementCount !== r.length || meters.dataset.c !== cond) {
      meters.dataset.c = cond;
      meters.innerHTML = r.map((m) => `<div class="meter"><span>${m.label}</span><b class="amt"><span class="long"></span><span class="brief"></span></b><div class="gauge" style="--at:72%;grid-column:1/-1"><i style="--v:0"></i></div></div>`).join('');
      meters.getBoundingClientRect();
    }
    [...meters.children].forEach((el, i) => {
      const m = r[i];
      el.className = `meter ${m.state}`;
      $('.long', el).textContent = `${m.v}${m.unit}, ${m.dir === 'low' ? 'limit' : 'aim for'} ${m.plate}${m.unit}`;
      $('.brief', el).textContent = `${m.v} / ${m.plate}${m.unit}`;
      $('i', el).style.setProperty('--v', Math.min(1, (m.v / m.plate) * 0.72));
    });
    const [k, text] = note ? ['low', note] : verdict(ids, cond);
    out.innerHTML = ICON[k] + `<span>${text}</span>`;
    const sum = ids.reduce((a, id) => a + BY_ID[id].price, 0);
    go.textContent = ids.length ? `Order this plate, ${money(sum)}` : 'See the full menu';
    [...shelf.children].forEach((p) => p.setAttribute('aria-pressed', ids.includes(p.dataset.id)));
    share();
  };

  const toggle = (id, from) => {
    if (ids.includes(id)) {
      ids = ids.filter((x) => x !== id);
      drop(id);
      place();
      paint();
    } else if (ids.length > 3) paint('The thali is full. Take a dish off first.');
    else {
      ids.push(id);
      put(id, from);
      paint();
    }
  };

  const stock = () => {
    shelf.innerHTML = DISHES.filter((d) => d.conds.includes(cond))
      .map((d) => `<button type="button" class="pick" data-id="${d.id}" aria-pressed="false"><span><img src="assets/img/dish/${d.id}.webp" alt="" width="480" height="480" loading="lazy"></span>${d.name.replace(/( with |, ).*/, '<i class="tail">$&</i>')}<em>${money(d.price)}</em></button>`)
      .join('');
    const n = shelf.childElementCount;
    shelf.style.setProperty('--cols', n < 9 ? n : Math.ceil(n / 2));
    shelf.scrollLeft = 0;
  };

  shelf.addEventListener('click', (e) => {
    const p = e.target.closest('.pick');
    if (p) toggle(p.dataset.id, $('img', p));
  });

  document.querySelectorAll('.diets input').forEach((r) =>
    r.addEventListener('change', () => {
      ids.forEach(drop);
      cond = r.value;
      ids = [];
      stock();
      START[cond].forEach((id) => {
        ids.push(id);
        put(id);
      });
      paint();
    })
  );

  const keep = () => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch {}
    const cart = { ...(saved.cart || {}) };
    ids.forEach((id) => (cart[id] = Math.max(1, cart[id] || 0)));
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...saved, cart, condition: cond }));
    } catch {}
  };
  go.addEventListener('click', keep);
  dock.addEventListener('click', () => near && keep());
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    share();
  }, { rootMargin: '-48% 0px -48% 0px' }).observe($('#plate'));

  stock();
  ids.forEach((id) => put(id));
  paint();
}
