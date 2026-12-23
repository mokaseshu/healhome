import { COND, DISHES, BY_ID, KEY, sign, money, readPlate } from '../data.js';
import { morph } from './morph.js';
import { pullDown } from '../phone.js';

const STEP = 25000;
const STAGES = ['Placed', 'Cooking', 'On the way', 'Delivered'];
const TOLD = ['was placed', 'is on the stove', 'is on the way', 'was delivered'];
const MEALS = [['all', 'All meals'], ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']];
const SLOTS = [
  { label: 'Breakfast, 8:00 to 9:00 am', h: 7 },
  { label: 'Lunch, 12:30 to 1:30 pm', h: 11.5 },
  { label: 'Dinner, 7:30 to 8:30 pm', h: 18.5 }
];
const COOKS = [['Lakshmi Devi', 1.8], ['Padma Rao', 2.4], ['Sujatha Reddy', 1.2], ['Annapurna K', 3.1]].map(([name, km]) => ({ name, km }));
const FACTS = [['carbs', 'Carbs', 'g'], ['sugar', 'Sugar', 'g'], ['fiber', 'Fibre', 'g'], ['protein', 'Protein', 'g'], ['fat', 'Fat', 'g'], ['sodium', 'Sodium', 'mg'], ['potassium', 'Potassium', 'mg']];
const SPOTS = [[], [[0, 0, 1.5]], [[-56.5, 0, 1.12], [56.5, 0, 1.12]], [[0, -62, 1], [-53.5, 31, 1], [53.5, 31, 1]], [[-46, -46, 0.9], [46, -46, 0.9], [-46, 46, 0.9], [46, 46, 0.9]]];
const ICONS = {
  overview: '<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5"/>',
  order: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  orders: '<path d="M7 4h10v16l-2.5-1.8L12 20l-2.5-1.8L7 20zM10 8.5h4M10 12h4"/>',
  messages: '<path d="M4.5 5.5h15v10.5H11L6.5 19.500V16h-2z"/>',
  bell: '<path d="M6.5 16.500V11a5.5 5.5 0 0 1 11 0v5.500L19 18.500H5zM10.5 21h3"/>',
  pin: '<path d="M12 20.500s6.5-5.7 6.5-10.500a6.5 6.5 0 0 0-13 0c0 4.8 6.5 10.5 6.5 10.500z"/><circle cx="12" cy="10" r="2.3"/>',
  check: '<path d="M5.5 12.500l4.2 4.200L18.5 8"/>',
  alert: '<path d="M12 7v6.500M12 17v.200"/>',
  send: '<path d="M5 12h13M12.5 6l6 6-6 6"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  close: '<path d="M6.5 6.500l11 11M17.5 6.500l-11 11"/>',
  out: '<path d="M10 5H5.500v14H10M14.5 8l4 4-4 4M18 12H9.5"/>'
};

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const mark = (n) => $(`#marks`).content.querySelector(`[data-m="${n}"]`).innerHTML;
const pic = (id, c = '') => `<img class="${c}" src="../assets/img/dish/${id}.webp" alt="" width="480" height="480" decoding="async">`;
const slim = matchMedia('(max-width: 900px)');

const blank = () => ({ user: '', condition: 'diabetes', location: '', cart: {}, orders: [], threads: {}, notices: [], active: null });
const load = () => {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return blank();
  }
};
const S = load();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
};
const ui = { view: 'overview', meal: 'all', filter: 'all', draft: '', pop: false, peek: null, dlg: null, error: '', form: { address: '', slot: null, pay: 'cod', note: '' } };

const first = () => S.user.trim().split(/\s+/)[0] || 'there';
const letters = () => S.user.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'G';
const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
const stamp = (t) => `${new Date(t).getDate()} ${new Date(t).toLocaleDateString('en-IN', { month: 'short' })}, ${clock(t)}`;
const today = () => {
  const d = new Date();
  const size = slim.matches ? 'short' : 'long';
  return `${d.toLocaleDateString('en-IN', { weekday: size })}, ${d.getDate()} ${d.toLocaleDateString('en-IN', { month: size })}`;
};
const dayName = (t) => {
  const gap = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return gap === 0 ? 'Today' : gap === 1 ? 'Tomorrow' : `${new Date(t).getDate()} ${new Date(t).toLocaleDateString('en-IN', { month: 'short' })}`;
};
const slots = () => {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  return SLOTS.map((s, i) => ({ ...s, i, due: now.getTime() + (h < s.h ? 0 : 864e5) })).sort((a, b) => a.due - b.due || a.i - b.i);
};
const picked = () => slots().find((s) => ui.form.slot !== null && s.i === +ui.form.slot) || slots()[0];

const stage = (o) => (o.cancelled ? -1 : Math.min(3, Math.floor((Date.now() - o.at) / STEP)));
const along = (o) => Math.min(1, (Date.now() - o.at) / STEP / 3);
const running = (o) => stage(o) >= 0 && stage(o) < 3;
const newest = () => [...S.orders].sort((a, b) => b.at - a.at);

const lines = () => Object.entries(S.cart).filter(([id, q]) => BY_ID[id] && q > 0).map(([id, q]) => ({ d: BY_ID[id], q }));
const count = () => lines().reduce((a, l) => a + l.q, 0);
const bill = () => {
  const sub = lines().reduce((a, l) => a + l.d.price * l.q, 0);
  const fee = !sub || sub >= 300 ? 0 : 30;
  return { sub, fee, total: sub + fee };
};
const spread = () => lines().flatMap((l) => Array(l.q).fill(l.d.id));

const thread = (id) => (S.threads[id] ||= { msgs: [], unread: 0 });
const say = (id, from, text) => {
  const t = thread(id);
  t.msgs.push({ f: from, t: text, at: Date.now() });
  if (from === 'them' && !(ui.view === 'messages' && S.active === id)) t.unread++;
};
const note = (text) => {
  S.notices.unshift({ id: `${Date.now()}${Math.random()}`, text, at: Date.now(), read: false });
  S.notices.length = Math.min(S.notices.length, 30);
};
const unreadMsgs = () => Object.values(S.threads).reduce((a, t) => a + (t.unread || 0), 0);
const unreadNotes = () => S.notices.filter((n) => !n.read).length;

const catchUp = () => {
  let changed = false;
  S.orders.forEach((o) => {
    for (let k = o.told + 1; k <= stage(o); k++) {
      note(`Order ${o.code} ${TOLD[k]}.`);
      say(o.id, 'them', ['', `The stove is on, ${first()}. I am cooking your meal now.`, 'The roof is on your tiffin and the rider has left.', 'Your meal is at the door. Eat well, and tell me how it tasted.'][k]);
      o.told = k;
      changed = true;
    }
  });
  if (changed) save();
  return changed;
};

const flags = (d, cond) =>
  COND[cond].metrics.filter((m) => (m.dir === 'low' ? d.n[m.key] > m.good : d.n[m.key] < m.good)).map((m) => `${m.dir === 'low' ? 'High' : 'Low'} ${m.label.toLowerCase()}`);
const menu = (cond, meal = 'all') =>
  DISHES.filter((d) => d.conds.includes(cond) && (meal === 'all' || d.meal === meal))
    .map((d, i) => ({ d, i, bad: flags(d, cond).length > 0 }))
    .sort((a, b) => a.bad - b.bad || a.i - b.i)
    .map((x) => x.d);

const fitText = (d) => {
  const f = flags(d, S.condition);
  return f.length ? `<p class="fit warn">${ic('alert')}${f.join(', ')}</p>` : `<p class="fit">${ic('check')}Fits your diet</p>`;
};
const facts = (d) =>
  `<ul class="facts">${COND[S.condition].metrics
    .map((m) => {
      const v = d.n[m.key];
      const ok = m.dir === 'low' ? v <= m.good : v >= m.good;
      return `<li class="${ok ? '' : 'warn'}"><span>${m.label}</span><i style="--v:${Math.max(0.03, Math.min(1, v / m.max)).toFixed(3)}"></i><b>${v}${m.unit}</b></li>`;
    })
    .join('')}</ul>`;
const stepper = (d) => {
  const q = S.cart[d.id] || 0;
  return q
    ? `<div class="step" data-k="s" role="group" aria-label="${esc(d.name)} on your tray"><button type="button" data-act="less" data-id="${d.id}" aria-label="One less ${esc(d.name)}">−</button><output>${q}</output><button type="button" data-act="more" data-id="${d.id}" aria-label="One more ${esc(d.name)}">+</button></div>`
    : `<button type="button" class="btn small" data-k="a" data-act="more" data-id="${d.id}" aria-label="Add ${esc(d.name)}">Add</button>`;
};
const dish = (d) => `<article class="dish" data-k="${d.id}">
    <button class="dish-pic" data-act="peek" data-id="${d.id}" aria-label="${esc(d.name)}, full details">${pic(d.id)}</button>
    <div class="dish-body"><h3>${esc(d.name)}</h3><p>${esc(d.desc)}</p><p class="meta">${d.mins} min, ${d.kcal} kcal</p>${facts(d)}</div>
    <div class="dish-buy">${fitText(d)}<strong>${money(d.price)}</strong>${stepper(d)}</div>
  </article>`;

const diets = () =>
  `<div class="diets" role="group" aria-label="Diet">${Object.entries(COND).map(([k, c]) => `<button data-act="diet" data-v="${k}" aria-pressed="${S.condition === k}">${sign(k)}<span>${c.label}</span></button>`).join('')}</div>`;

const tracker = (o) => {
  const s = stage(o);
  return `<div class="track" style="--p:${along(o).toFixed(4)}" data-track="${o.id}"><div class="rail"><i></i><span class="ride">${mark('symbol')}</span></div>
    <ol>${STAGES.map((l, i) => `<li class="${i < s ? 'done' : i === s ? 'now' : ''}"${i === s ? ' aria-current="step"' : ''}>${l}</li>`).join('')}</ol></div>`;
};

const thali = (ids) => {
  const seen = [...new Set(ids)];
  const show = seen.slice(0, 4);
  return `<div class="mini"><img src="../assets/img/thali.webp" alt="" width="1000" height="1000">${show
    .map((id, i) => {
      const [x, y, k] = SPOTS[show.length][i];
      return `<span data-k="${id}" style="transform:translate(${x}%,${y}%) scale(${k})">${pic(id)}</span>`;
    })
    .join('')}</div>`;
};

const overview = () => {
  const c = COND[S.condition];
  const live = newest().find(running);
  const st = S.orders.map(stage);
  const counts = [[S.orders.length, 'Total orders'], [st.filter((x) => x >= 0 && x < 3).length, 'Active'], [st.filter((x) => x === 3).length, 'Completed'], [st.filter((x) => x === 0).length, 'Pending']];
  return `<section class="hi">
      <div><p>Welcome${S.orders.length ? ' back' : ''}, ${esc(first())}</p><h2>Fresh home-cooked meals, made for your health</h2><a class="btn big" href="#/order">Order now</a></div>
      <img src="../assets/img/tiffin-open.webp" alt="" width="1000" height="1320">
    </section>
    ${live ? `<section class="live" data-k="live"><div class="live-top"><h2>${['Your order is in.', 'Your meal is on the stove.', 'Your meal is on its way.'][stage(live)]}</h2><p>${esc(COOKS[live.cook].name)}, ${COOKS[live.cook].km} km away. Order ${live.code}. <a href="#/orders">See the order</a></p></div>${tracker(live)}</section>` : ''}
    <section class="counts" data-k="counts" aria-label="Order counts">${counts.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</section>
    <section class="quick" data-k="quick"><div class="head"><h2>Quick order</h2><a href="#/order">See all meals</a></div>${diets()}<p class="blurb">${c.blurb}</p><div class="grid">${menu(S.condition).slice(0, 4).map(dish).join('')}</div></section>
    <section class="limits" data-k="limits"><h2>What we watch for ${c.watch}</h2><dl>${c.metrics.map((m) => `<div><dt>${m.label}</dt><dd class="big">${m.good}${m.unit}</dd><dd>${m.dir === 'low' ? 'or less' : 'or more'} in one dish</dd></div>`).join('')}</dl></section>`;
};

const tray = () => {
  const l = lines();
  const more = `<a class="more only-slim" href="#/order">${ic('back')}${l.length ? 'Add more dishes' : 'See the menu'}</a>`;
  if (!l.length)
    return `<aside class="tray" id="tray">${more}<h2>Your tray</h2><div class="mini bare"><img src="../assets/img/thali.webp" alt="" width="1000" height="1000"></div><p class="hush">Nothing on it yet. Add a dish and it will land here.</p></aside>`;
  const t = bill();
  const f = ui.form;
  const ids = spread();
  const r = readPlate(ids, S.condition);
  return `<aside class="tray" id="tray">${more}<form id="pay" novalidate><h2>Your tray</h2>${thali(ids)}
      <ul class="lines">${l.map((x) => `<li data-k="${x.d.id}"><span>${esc(x.d.name)}</span>${stepper(x.d)}<b>${money(x.d.price * x.q)}</b></li>`).join('')}</ul>
      <div class="sum"><h3>If this is one ${COND[S.condition].noun} meal</h3><ul class="facts">${r.map((m) => `<li class="${m.state === 'bad' ? 'over' : m.state === 'low' ? 'warn' : ''}"><span>${m.label}</span><i style="--v:${Math.max(0.03, m.fill).toFixed(3)}" class="cap"></i><b>${m.v} / ${m.plate}${m.unit}</b></li>`).join('')}</ul></div>
      <dl class="bill"><div><dt>Food</dt><dd>${money(t.sub)}</dd></div><div><dt>Delivery</dt><dd>${t.fee ? money(t.fee) : 'Free'}</dd></div><div class="all"><dt>Total</dt><dd>${money(t.total)}</dd></div></dl>
      ${t.fee ? `<p class="hush">Add ${money(300 - t.sub)} more for free delivery.</p>` : ''}
        <label for="addr">Where should we bring it?</label>
        <textarea id="addr" name="address" rows="2" placeholder="Ward, room or house number, street, area" autocomplete="street-address"${ui.error ? ' aria-invalid="true" aria-describedby="addrErr"' : ''}>${esc(f.address || S.location)}</textarea>
        ${ui.error ? `<p class="err" id="addrErr" role="alert">${ui.error}</p>` : ''}
        <label for="slot">When?</label>
        <select id="slot" name="slot">${slots().map((s) => `<option value="${s.i}"${s.i === picked().i ? ' selected' : ''}>${dayName(s.due)}, ${s.label}</option>`).join('')}</select>
        <fieldset><legend>Pay at the door</legend><label class="opt"><input type="radio" name="pay" value="cod"${f.pay === 'cod' ? ' checked' : ''}>Cash</label><label class="opt"><input type="radio" name="pay" value="upi"${f.pay === 'upi' ? ' checked' : ''}>UPI</label></fieldset>
        <label for="note">Note for the cook <span>(optional)</span></label>
        <textarea id="note" name="note" rows="2" placeholder="Allergies, spice level or salt limit">${esc(f.note)}</textarea>
        <p class="hush">Demo order. Nobody is charged and no food is sent.</p>
        <div class="paybar"><button class="btn big wide" type="submit">Place order, ${money(t.total)}</button></div>
      </form></aside>`;
};

const order = () => {
  const list = menu(S.condition, ui.meal);
  const n = count();
  return `<div class="shop"><section class="menu"><h2 class="sr">Menu</h2>${diets()}<p class="blurb">${COND[S.condition].blurb}</p>
      <div class="chips" role="group" aria-label="Meal">${MEALS.map(([k, l]) => `<button data-act="meal" data-v="${k}" aria-pressed="${ui.meal === k}">${l}</button>`).join('')}</div>
      ${list.length ? `<div class="grid">${list.map(dish).join('')}</div>` : `<div class="empty"><h2>No ${ui.meal === 'snack' ? 'snacks' : ui.meal} for this diet yet</h2><button class="btn" data-act="meal" data-v="all">Show all meals</button></div>`}
    </section>${slim.matches ? '' : tray()}</div>
    ${n ? `<button class="traybar" data-k="bar" data-act="totray"><span>${n} ${n === 1 ? 'dish' : 'dishes'} on your tray</span><b>${money(bill().total)}</b></button>` : ''}`;
};

const orderCard = (o) => {
  const s = stage(o);
  const c = COOKS[o.cook];
  const verb = o.cancelled ? 'was going to cook this' : s === 3 ? 'cooked this' : 'is cooking this';
  return `<article class="slip ${o.cancelled ? 'off' : ''}" data-k="${o.id}">
      <header><div><h2>${o.cancelled ? 'Cancelled' : ['Order placed', 'Cooking now', 'On the way', 'Delivered'][s]}</h2><p>Order ${o.code}<br>${stamp(o.at)}</p></div><div class="stack">${o.items.slice(0, 4).map((i) => pic(i.id)).join('')}</div></header>
      ${o.cancelled ? '' : tracker(o)}
      <ul class="lines plain">${o.items.map((i) => `<li><span>${i.q} × ${esc(i.name)}</span><b>${money(i.q * i.price)}</b></li>`).join('')}<li class="all"><span>Total, ${o.pay === 'upi' ? 'UPI' : 'cash'} at the door</span><b>${money(o.total)}</b></li></ul>
      <p class="who"><b>${esc(c.name)}</b> ${verb} ${c.km} km away.<br>${o.due ? `${dayName(o.due)}, ` : ''}${esc(o.slot)}. ${esc(o.address)}</p>
      <div class="acts"><button class="btn small" data-act="again" data-id="${o.id}">Order again</button><button class="plain-btn" data-act="write" data-id="${o.id}">Message ${esc(c.name.split(' ')[0])}</button>${!o.cancelled && s < 2 ? `<button class="plain-btn" data-act="askcancel" data-id="${o.id}">Cancel order</button>` : ''}</div>
    </article>`;
};

const orders = () => {
  const all = newest();
  const is = { all: () => true, active: running, done: (o) => stage(o) === 3, cancelled: (o) => o.cancelled };
  const tabs = [['all', 'All'], ['active', 'Active'], ['done', 'Completed'], ['cancelled', 'Cancelled']];
  const list = all.filter(is[ui.filter]);
  if (!all.length) return `<div class="empty tall"><img src="../assets/img/tiffin-shut.webp" alt="" width="1000" height="1000"><h2>No orders yet</h2><p>Pick a meal that fits your diet and you can follow it from the stove to your door here.</p><a class="btn big" href="#/order">Browse meals</a></div>`;
  return `<div class="chips" role="group" aria-label="Filter orders">${tabs.map(([k, l]) => `<button data-act="filter" data-v="${k}" aria-pressed="${ui.filter === k}">${l} <small>${all.filter(is[k]).length}</small></button>`).join('')}</div>
    ${list.length ? `<div class="slips">${list.map(orderCard).join('')}</div>` : '<div class="empty"><h2>Nothing here yet</h2><p>Orders that match this filter will show up here.</p></div>'}
    <p class="hush">Demo orders move one step every 25 seconds.</p>`;
};

const threads = () =>
  [{ id: 'support', name: 'HealHome dietitian', sub: 'Diet and meal questions' }, ...S.orders.map((o) => ({ id: o.id, name: COOKS[o.cook].name, sub: `Order ${o.code}` }))]
    .map((x) => ({ ...x, t: thread(x.id) }))
    .sort((a, b) => (b.t.msgs.at(-1)?.at || 0) - (a.t.msgs.at(-1)?.at || 0));

const messages = () => {
  const list = threads();
  if (!S.active && !slim.matches) S.active = list[0].id;
  const cur = list.find((x) => x.id === S.active);
  return `<div class="chat ${cur ? 'open' : ''}"><nav class="people" aria-label="Conversations">${list
    .map((x) => `<button data-k="${x.id}" data-act="talk" data-id="${x.id}" aria-pressed="${x.id === S.active}"><span class="face">${x.name[0]}</span><span><b>${esc(x.name)}</b><small>${esc(x.sub)}</small><em>${esc(x.t.msgs.at(-1)?.t || '')}</em></span>${x.t.unread ? `<i class="dot">${x.t.unread}</i>` : ''}</button>`)
    .join('')}</nav>
    <section class="talk" aria-label="Conversation">${
      cur
        ? `<header><button class="round only-slim" data-act="leave" aria-label="All conversations">${ic('back')}</button><span class="face">${cur.name[0]}</span><div><b>${esc(cur.name)}</b><small>${esc(cur.sub)}</small></div></header>
      <div class="msgs" id="msgs" tabindex="0" aria-label="Messages">${cur.t.msgs.map((m) => `<div class="msg ${m.f}"><p>${esc(m.t)}</p><time>${clock(m.at)}</time></div>`).join('')}</div>
      <form id="write"><label class="sr" for="draft">Message</label><input id="draft" autocomplete="off" placeholder="Write a message" value="${esc(ui.draft)}"><button class="btn" type="submit">Send</button></form><p class="hush">Replies in this demo are automatic. For medical advice, ask your doctor.</p>`
        : ''
    }</section></div>`;
};

const VIEWS = { overview: ['Overview', overview], order: ['Place order', order], orders: ['My orders', orders], messages: ['Messages', messages], tray: ['Your tray', tray] };

const nav = () => [['overview', 'Overview', 0], ['order', 'Place order', count()], ['orders', 'My orders', S.orders.filter(running).length], ['messages', 'Messages', unreadMsgs()]];
const link = ([k, l, n], short) => `<a href="#/${k}"${ui.view === k || (k === 'order' && ui.view === 'tray') ? ' aria-current="page"' : ''}>${ic(k)}<span>${short ? l.replace(/^(Place|My) /, '').replace(/^\w/, (c) => c.toUpperCase()) : l}</span>${n ? `<i class="dot">${n}</i>` : ''}</a>`;

const chrome = () => {
  morph($('#side'), `<a class="logo" href="../" aria-label="HealHome home page">${mark('logo')}</a><nav>${nav().map((x) => link(x)).join('')}</nav><h2>Your diet</h2><div class="side-diets">${Object.entries(COND).map(([k, c]) => `<button data-act="diet" data-v="${k}" aria-pressed="${S.condition === k}">${sign(k)}<span>${c.label}</span></button>`).join('')}</div><div class="profile"><span class="face">${esc(letters())}</span><div><b>${esc(S.user)}</b><small>Patient</small></div><button class="round" data-act="logout" aria-label="Log out">${ic('out')}</button></div>`);
  morph($('#tabs'), nav().map((x) => link(x, true)).join(''));
  const n = unreadNotes();
  morph($('#top'), `<a class="top-mark only-slim" href="../" aria-label="HealHome home page">${mark('dark')}</a><div class="title"><h1 tabindex="-1" id="title">${VIEWS[ui.view][0]}</h1><p>${today()}</p></div>
    <button class="place" data-act="place">${ic('pin')}<span>${S.location ? esc(S.location) : 'Set location'}</span></button>
    <div class="bell"><button class="round" data-act="bell" id="bell" aria-label="Notifications${n ? `, ${n} new` : ''}" aria-expanded="${ui.pop}">${ic('bell')}${n ? `<i class="dot">${n}</i>` : ''}</button>${ui.pop ? `<div class="pop"><h2>Notifications</h2>${S.notices.length ? `<ul>${S.notices.slice(0, 7).map((x) => `<li>${esc(x.text)}<time>${stamp(x.at)}</time></li>`).join('')}</ul>` : '<p>Order updates will show up here.</p>'}</div>` : ''}</div>`);
  document.title = `${VIEWS[ui.view][0]} | HealHome`;
};

const sheets = {
  peek: (d) => `<button class="round x" data-act="shut" aria-label="Close">${ic('close')}</button><div class="peek"><div class="peek-pic">${pic(d.id)}</div><div><h2 id="dlgTitle">${esc(d.name)}</h2><p>${esc(d.desc)}. ${d.mins} minutes, ${d.kcal} kcal.</p>${fitText(d)}
      <table><caption class="sr">Nutrition in one serving</caption>${FACTS.map(([k, l, u]) => `<tr${COND[S.condition].metrics.some((m) => m.key === k) ? ' class="key"' : ''}><th scope="row">${l}</th><td>${d.n[k]} ${u}</td></tr>`).join('')}</table>
      <p class="suits">On the menu for ${d.conds.map((k) => `<span>${sign(k)}${COND[k].label}</span>`).join('')}</p>
      <div class="dish-buy"><strong>${money(d.price)}</strong>${stepper(d)}</div></div></div>`,
  place: () => `<form id="where"><h2 id="dlgTitle">Where are you eating?</h2><p>A ward, a hostel room, a desk. We find a cook close to it.</p><label for="spot">Area, street or landmark</label><input id="spot" autocomplete="street-address" placeholder="Brodipet, Guntur" value="${esc(S.location)}"><div class="acts"><button class="btn" type="submit">Save location</button><button type="button" class="plain-btn" data-act="shut">Not now</button></div></form>`,
  cancel: (o) => `<h2 id="dlgTitle">Cancel order ${o.code}?</h2><p>${COOKS[o.cook].name.split(' ')[0]} will stop cooking and nothing will be sent.</p><div class="acts"><button class="btn" data-act="cancel" data-id="${o.id}">Cancel this order</button><button class="plain-btn" data-act="shut">Keep it</button></div>`
};
const dlg = $('#dlg');
const paintSheet = () => {
  if (!ui.dlg) return;
  const [k, v] = ui.dlg;
  dlg.className = `dlg is-${k}`;
  morph($('#dlgBody'), sheets[k](v));
};
const openSheet = (k, v) => {
  ui.dlg = [k, v];
  $('#dlgBody').innerHTML = '';
  paintSheet();
  if (!dlg.open) dlg.showModal();
};
dlg.addEventListener('close', () => {
  ui.dlg = null;
  if (location.hash.split('/').length > 2) history.replaceState(null, '', '#/order');
});
dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());

const paint = () => {
  morph($('#view'), VIEWS[ui.view][1]());
  $('#view').dataset.view = ui.view;
  chrome();
  paintSheet();
  if (ui.view === 'messages') {
    const m = $('#msgs');
    if (m) m.scrollTop = m.scrollHeight;
  }
};

let toastT;
const toast = (t) => {
  const el = $('#toast');
  el.textContent = t;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), 2600);
};

const hello = () => {
  const has = count();
  $('#hello').innerHTML = `<div class="hello-pic"><a class="logo" href="../" aria-label="HealHome home page">${mark('dark')}</a><img src="../assets/img/tiffin-open.webp" alt="" width="1000" height="1320"></div>
    <form id="start"><h1>Who are we cooking for?</h1><label for="name">Name</label><input id="name" autocomplete="name" placeholder="First name is fine">
      <fieldset><legend>Diet</legend><div class="diets">${Object.entries(COND).map(([k, c]) => `<label><input type="radio" name="diet" value="${k}"${S.condition === k ? ' checked' : ''}>${sign(k)}<span>${c.label}</span></label>`).join('')}</div></fieldset>
      <div class="acts"><button class="btn big" type="submit">${has ? 'Go to my tray' : 'See the menu'}</button><button type="button" class="plain-btn" data-act="guest">Look around first</button></div>
      <p class="hush">This is a demo. What you type stays in this browser.</p></form>`;
};

const show = () => {
  const inside = !!S.user;
  $('#hello').hidden = inside;
  $('#app').hidden = !inside;
  document.body.classList.toggle('greeting', !inside);
  if (inside) {
    catchUp();
    route(true);
  } else {
    hello();
    document.title = 'Order a meal | HealHome';
  }
};

const enter = (name) => {
  S.user = name;
  const s = thread('support');
  if (!s.msgs.length) say('support', 'them', `Hello ${first()}. Tell me about your diet and any allergies, and I will help you choose.`);
  save();
  if (!location.hash || location.hash === '#/overview') history.replaceState(null, '', count() ? '#/tray' : '#/overview');
  show();
  scrollTo(0, 0);
};

const route = (quietly) => {
  const [, v = 'overview', id] = location.hash.split('/');
  const was = ui.view;
  ui.view = v === 'tray' && !slim.matches ? 'order' : VIEWS[v] ? v : 'overview';
  ui.pop = false;
  if (ui.view === 'messages' && S.active) thread(S.active).unread = 0;
  save();
  if (!S.user) return;
  paint();
  if (was !== ui.view) {
    scrollTo(0, 0);
    if (quietly !== true) $('#title')?.focus({ preventScroll: true });
  }
  if (ui.view === 'order' && BY_ID[id]) {
    if (!BY_ID[id].conds.includes(S.condition)) {
      S.condition = BY_ID[id].conds[0];
      paint();
    }
    openSheet('peek', BY_ID[id]);
  }
};

const answer = (id, text) => {
  const rules = [
    [/salt|sodium/i, 'Every meal is cooked with very little added salt. If your doctor gave you a limit, add it to the order note.'],
    [/oil|fry|fried/i, 'We steam, boil or lightly sauté. Nothing is deep fried.'],
    [/spic|chilli|chili|mild/i, 'Understood. I will keep it mild.'],
    [/allerg/i, 'Thank you for telling me. Please add the allergy to the order note so the cook sees it before cooking.'],
    [/when|late|time|where|eta/i, 'You can follow it live under My orders.'],
    [/sugar|diabet|insulin/i, 'Each dish shows its carbs, sugar and fibre. For anything about your medicine, please ask your doctor.'],
    [/thank/i, 'You are welcome. Eat well.']
  ];
  const hit = rules.find(([r]) => r.test(text));
  setTimeout(() => {
    say(id, 'them', hit ? hit[1] : id === 'support' ? 'Thank you. In the real service a dietitian would read this and write back.' : 'Noted. I will take care of it.');
    if (ui.view === 'messages' && S.active === id) thread(id).unread = 0;
    save();
    paint();
  }, 1100);
};

const place = () => {
  const f = ui.form;
  const address = (f.address || S.location).trim();
  if (address.length < 6) {
    ui.error = 'Add an address so the rider can find you.';
    paint();
    $('#addr').focus();
    return;
  }
  ui.error = '';
  const slot = picked();
  const o = {
    id: 'o' + Date.now(),
    code: 'HH-' + Math.floor(1000 + Math.random() * 9000),
    at: Date.now(),
    items: lines().map((l) => ({ id: l.d.id, name: l.d.name, price: l.d.price, q: l.q })),
    total: bill().total,
    slot: slot.label,
    due: slot.due,
    address,
    pay: f.pay,
    note: f.note.trim(),
    cook: Math.floor(Math.random() * COOKS.length),
    told: 0,
    cancelled: false
  };
  S.orders.push(o);
  S.cart = {};
  if (!S.location) S.location = address.slice(0, 40);
  Object.assign(ui.form, { address: '', note: '', slot: null });
  ui.filter = 'all';
  note(`Order ${o.code} ${TOLD[0]}.`);
  say(o.id, 'them', `Hello ${first()}, this is ${COOKS[o.cook].name.split(' ')[0]}. I will cook this fresh for you${o.note ? ', and I have read your note' : ''}.`);
  save();
  toast('Order placed. The stove is next.');
  location.hash = '#/orders';
};

const find = (el) => S.orders.find((o) => o.id === el.dataset.id);
const act = {
  more: (el) => (S.cart[el.dataset.id] = (S.cart[el.dataset.id] || 0) + 1),
  less: (el) => {
    const q = (S.cart[el.dataset.id] || 0) - 1;
    if (q > 0) S.cart[el.dataset.id] = q;
    else delete S.cart[el.dataset.id];
  },
  diet: (el) => (S.condition = el.dataset.v),
  meal: (el) => (ui.meal = el.dataset.v),
  filter: (el) => (ui.filter = el.dataset.v),
  peek: (el) => openSheet('peek', BY_ID[el.dataset.id]),
  place: () => openSheet('place'),
  shut: () => dlg.close(),
  totray: () => (location.hash = '#/tray'),
  askcancel: (el) => openSheet('cancel', find(el)),
  cancel: (el) => {
    const o = find(el);
    o.cancelled = true;
    note(`Order ${o.code} was cancelled.`);
    say(o.id, 'them', 'Your order is cancelled. I hope to cook for you another day.');
    dlg.close();
    toast('Order cancelled');
  },
  again: (el) => {
    find(el).items.forEach((i) => BY_ID[i.id] && (S.cart[i.id] = (S.cart[i.id] || 0) + i.q));
    toast('Added to your tray');
    location.hash = '#/tray';
  },
  write: (el) => {
    S.active = el.dataset.id;
    location.hash = '#/messages';
  },
  talk: (el) => {
    S.active = el.dataset.id;
    thread(S.active).unread = 0;
  },
  leave: () => (S.active = null),
  bell: () => {
    ui.pop = !ui.pop;
    if (ui.pop) setTimeout(() => S.notices.forEach((n) => (n.read = true)));
  },
  guest: () => enter('Guest'),
  logout: () => {
    S.user = '';
    save();
    show();
    scrollTo(0, 0);
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) {
    if (ui.pop && !e.target.closest('.bell')) {
      ui.pop = false;
      chrome();
    }
    return;
  }
  act[el.dataset.act](el);
  save();
  if (S.user) paint();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.pop) {
    ui.pop = false;
    chrome();
    $('#bell').focus();
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'draft') ui.draft = t.value;
  else if (t.id === 'addr') {
    ui.form.address = t.value;
    if (ui.error && t.value.trim().length > 5) {
      ui.error = '';
      paint();
    }
  } else if (t.id === 'note') ui.form.note = t.value;
  else if (t.id === 'slot') ui.form.slot = t.value;
  else if (t.name === 'pay') ui.form.pay = t.value;
  else if (t.name === 'diet') S.condition = t.value;
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = e.target.id;
  if (id === 'pay') place();
  else if (id === 'start') enter($('#name').value.trim().replace(/\s+/g, ' ') || 'Guest');
  else if (id === 'where') {
    S.location = $('#spot').value.trim();
    save();
    dlg.close();
    paint();
    if (S.location) toast('Location saved');
  } else if (id === 'write') {
    const text = ui.draft.trim();
    if (!text || !S.active) return;
    say(S.active, 'me', text);
    ui.draft = '';
    $('#draft').value = '';
    save();
    paint();
    answer(S.active, text);
  }
});
addEventListener('hashchange', route);
slim.addEventListener('change', () => route(true));
pullDown(dlg, () => dlg.close());

let sig = '';
setInterval(() => {
  if (!S.user || document.hidden) return;
  document.querySelectorAll('[data-track]').forEach((el) => {
    const o = S.orders.find((x) => x.id === el.dataset.track);
    if (o) el.style.setProperty('--p', along(o).toFixed(4));
  });
  const now = S.orders.map(stage).join();
  if (catchUp() || now !== sig) {
    sig = now;
    paint();
  }
}, 1000);

show();
