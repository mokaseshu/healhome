export const COND = {
  diabetes: {
    label: 'Diabetes',
    noun: 'diabetes',
    watch: 'diabetes',
    blurb: 'Steady carbs, low sugar and plenty of fibre.',
    metrics: [
      { key: 'carbs', label: 'Carbs', unit: ' g', dir: 'low', good: 45, max: 70, plate: 60 },
      { key: 'sugar', label: 'Sugar', unit: ' g', dir: 'low', good: 15, max: 25, plate: 15 },
      { key: 'fiber', label: 'Fibre', unit: ' g', dir: 'high', good: 3, max: 10, plate: 8 }
    ]
  },
  post: {
    label: 'Post surgery',
    noun: 'post-surgery',
    watch: 'recovery after surgery',
    blurb: 'Protein for healing, soft and easy to digest.',
    metrics: [
      { key: 'protein', label: 'Protein', unit: ' g', dir: 'high', good: 10, max: 30, plate: 25 },
      { key: 'fat', label: 'Fat', unit: ' g', dir: 'low', good: 12, max: 25, plate: 20 },
      { key: 'sodium', label: 'Sodium', unit: ' mg', dir: 'low', good: 400, max: 800, plate: 600 }
    ]
  },
  kidney: {
    label: 'Kidney diet',
    noun: 'kidney',
    watch: 'a kidney diet',
    blurb: 'Low salt, low potassium and measured protein.',
    metrics: [
      { key: 'sodium', label: 'Sodium', unit: ' mg', dir: 'low', good: 200, max: 600, plate: 500 },
      { key: 'potassium', label: 'Potassium', unit: ' mg', dir: 'low', good: 300, max: 600, plate: 700 },
      { key: 'protein', label: 'Protein', unit: ' g', dir: 'low', good: 14, max: 25, plate: 20 }
    ]
  },
  heart: {
    label: 'Heart patient',
    noun: 'heart',
    watch: 'heart health',
    blurb: 'Very little salt, light on fat and sugar.',
    metrics: [
      { key: 'sodium', label: 'Sodium', unit: ' mg', dir: 'low', good: 250, max: 600, plate: 500 },
      { key: 'fat', label: 'Fat', unit: ' g', dir: 'low', good: 10, max: 25, plate: 20 },
      { key: 'sugar', label: 'Sugar', unit: ' g', dir: 'low', good: 12, max: 25, plate: 15 }
    ]
  }
};

const dish = (id, name, desc, conds, meal, kcal, mins, price, n) => ({
  id, name, desc, conds, meal, kcal, mins, price,
  n: { carbs: n[0], sugar: n[1], fiber: n[2], protein: n[3], sodium: n[4], potassium: n[5], fat: n[6] }
});

export const DISHES = [
  dish('oats', 'Oats Porridge', 'No salt, low fat', ['diabetes', 'heart', 'post'], 'breakfast', 160, 10, 60, [27, 1, 4, 6, 5, 180, 3]),
  dish('brice', 'Brown Rice', 'Whole grain, low sodium', ['diabetes', 'heart'], 'lunch', 220, 30, 70, [45, 1, 3.5, 5, 8, 150, 2]),
  dish('veg', 'Steamed Veg', 'No oil, fresh greens', ['diabetes', 'heart', 'post'], 'lunch', 120, 15, 80, [18, 5, 6, 5, 40, 420, 1]),
  dish('fruit', 'Fruit Bowl', 'Seasonal, fresh cut', ['diabetes', 'heart', 'post'], 'snack', 150, 5, 90, [30, 14, 6, 2, 3, 300, 1]),
  dish('ragi', 'Ragi Dosa with Mint Chutney', 'Fermented finger millet, light on oil', ['diabetes', 'heart'], 'breakfast', 190, 20, 80, [32, 2, 5, 6, 120, 210, 4]),
  dish('khichdi', 'Moong Dal Khichdi', 'Soft rice and lentils, mild spice', ['post', 'diabetes', 'heart'], 'lunch', 240, 25, 110, [38, 2, 5, 12, 180, 320, 5]),
  dish('methi', 'Methi Roti with Lauki Sabzi', 'Fenugreek flatbread, bottle gourd curry', ['diabetes', 'kidney'], 'lunch', 210, 25, 100, [34, 3, 6, 7, 160, 250, 5]),
  dish('fish', 'Grilled Fish, Lemon Herb', 'Lean protein, no frying', ['post', 'heart', 'diabetes'], 'dinner', 260, 30, 190, [3, 0, 1, 28, 110, 420, 9]),
  dish('walnut', 'Walnut Oat Bowl', 'Oats, walnuts and chia, no added sugar', ['heart', 'diabetes'], 'breakfast', 240, 10, 110, [28, 5, 6, 8, 10, 250, 11]),
  dish('palak', 'Palak Dal', 'Spinach and lentils, tempered with garlic', ['heart', 'diabetes'], 'lunch', 200, 25, 100, [27, 2, 8, 12, 140, 520, 4]),
  dish('sprouts', 'Sprouts Salad', 'Moong sprouts, cucumber, lemon', ['diabetes', 'heart'], 'snack', 130, 10, 60, [20, 3, 7, 9, 20, 380, 1]),
  dish('chickensoup', 'Chicken Clear Soup', 'Light broth, easy on the stomach', ['post'], 'dinner', 140, 20, 120, [6, 2, 1, 16, 260, 280, 4]),
  dish('egg', 'Egg Scramble', 'Two eggs, olive oil, black pepper', ['post', 'kidney', 'heart'], 'breakfast', 140, 10, 70, [2, 1, 0, 13, 170, 130, 10]),
  dish('daliya', 'Vegetable Daliya', 'Soft broken wheat with moong dal', ['post', 'diabetes'], 'breakfast', 160, 20, 80, [28, 3, 5, 10, 90, 240, 3]),
  dish('dalsoup', 'Protein Dal Soup', 'Strained lentil soup, mild spice', ['post', 'diabetes'], 'snack', 150, 15, 90, [18, 2, 4, 12, 150, 380, 3]),
  dish('pumpkin', 'Pumpkin Mash', 'Soft and smooth, no salt added', ['post'], 'dinner', 130, 20, 80, [24, 8, 3, 3, 40, 340, 2]),
  dish('idli', 'Idli with Low-salt Sambar', 'Steamed rice cakes, light sambar', ['kidney', 'heart'], 'breakfast', 180, 25, 70, [34, 2, 3, 6, 140, 210, 2]),
  dish('cabbage', 'Cabbage Carrot Stir-fry', 'Quick sauté, minimal oil', ['kidney', 'heart'], 'lunch', 100, 15, 70, [12, 4, 3, 2, 60, 230, 4]),
  dish('cauli', 'White Rice with Cauliflower Curry', 'Low-potassium lunch plate', ['kidney'], 'lunch', 230, 30, 90, [44, 3, 3, 5, 90, 260, 3]),
  dish('apple', 'Apple Cinnamon Compote', 'Stewed apple, no added sugar', ['kidney', 'post'], 'snack', 90, 10, 60, [22, 16, 3, 0.5, 2, 140, 0]),
  dish('lauki', 'Bottle Gourd Soup', 'Light, hydrating, low salt', ['kidney', 'heart'], 'snack', 70, 15, 50, [10, 3, 2, 2, 50, 200, 2]),
  dish('kfish', 'Steamed Fish with Ginger', 'Small portion, gently steamed', ['kidney'], 'dinner', 170, 25, 150, [2, 0, 0, 14, 90, 290, 6])
];

export const BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]));
export const KEY = 'healhome.v2';

export const SIGNS = {
  diabetes: ['20 8 60 86', '<path d="M50 8C68 34 80 48 80 64a30 30 0 0 1-60 0c0-16 12-30 30-56z"/>'],
  post: ['13 7 74 86', '<g transform="rotate(-45 50 50)"><rect x="4" y="32" width="92" height="36" rx="18"/><g fill="currentColor"><path d="M31 32h4v36h-4zM65 32h4v36h-4z"/><circle cx="43.5" cy="43.5" r="3.6"/><circle cx="56.5" cy="43.5" r="3.6"/><circle cx="43.5" cy="56.5" r="3.6"/><circle cx="56.5" cy="56.5" r="3.6"/></g></g>'],
  kidney: ['24 7 56 86', '<path transform="translate(-11)" d="M54 8C78 6 92 28 90 52 88 78 72 94 54 92 38 90 32 74 42 64 52 55 52 47 42 38 30 26 36 9 54 8z"/>'],
  heart: ['8 10 84 82', '<path d="M50 88C18 66 8 50 8 35a21 21 0 0 1 42-7 21 21 0 0 1 42 7c0 15-10 31-42 53z"/>']
};
export const sign = (k, c = '') => `<svg class="${c}" viewBox="${SIGNS[k][0]}" aria-hidden="true">${SIGNS[k][1]}</svg>`;

export const total = (ids, key) => Math.round(ids.reduce((a, id) => a + BY_ID[id].n[key], 0) * 10) / 10;

export const readPlate = (ids, cond) =>
  COND[cond].metrics.map((m) => {
    const v = total(ids, m.key);
    const low = m.dir === 'low';
    const state = low ? (v > m.plate ? 'bad' : 'ok') : v >= m.plate ? 'ok' : 'low';
    return { ...m, v, state, gap: Math.round(Math.abs(v - m.plate) * 10) / 10, fill: Math.min(1, (v / m.plate) * 0.72) };
  });

const HELP = { fiber: 'Add a vegetable or a dal', protein: 'Add a dal, egg or fish' };

export const verdict = (ids, cond) => {
  if (!ids.length) return ['idle', 'Tap a dish to start the plate.'];
  const r = readPlate(ids, cond);
  const bad = r.find((m) => m.state === 'bad');
  if (bad) return ['bad', `${bad.label} is ${bad.gap}${bad.unit} over the limit. Take one dish off.`];
  const low = r.find((m) => m.state === 'low');
  if (low) return ['low', `${low.gap}${low.unit} more ${low.label.toLowerCase()} to go. ${HELP[low.key]}.`];
  return ['ok', `This fits one ${COND[cond].noun} meal.`];
};

export const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
