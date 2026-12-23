const key = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') || n.id || '' : '');
const match = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && key(a) === key(b);

const attrs = (a, b) => {
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
};

const sync = (a, b) => {
  if (a.nodeType !== 1) {
    if (a.data !== b.data) a.data = b.data;
    return;
  }
  attrs(a, b);
  if (a.nodeName === 'TEXTAREA' || a.nodeName === 'INPUT') {
    if (a !== document.activeElement) {
      a.value = b.nodeName === 'TEXTAREA' ? b.textContent : b.getAttribute('value') || a.value;
      a.checked = b.hasAttribute('checked');
    }
    return;
  }
  children(a, b);
  if (a.nodeName === 'SELECT') a.value = b.value;
};

const children = (a, b) => {
  let at = a.firstChild;
  for (const want of [...b.childNodes]) {
    let have = at;
    while (have && !match(have, want)) have = have.nextSibling;
    if (have) {
      if (have !== at) a.insertBefore(have, at);
      else at = at.nextSibling;
      sync(have, want);
    } else a.insertBefore(want, at);
  }
  while (at) {
    const next = at.nextSibling;
    at.remove();
    at = next;
  }
};

export const morph = (el, html) => {
  const t = document.createElement('template');
  t.innerHTML = html;
  children(el, t.content);
};
