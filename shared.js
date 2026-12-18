// Drawing code used by BOTH the app window and the wallpaper, so previews match exactly.
(function (root) {
const VIEWS = { year: 'Year', month: 'Month', life: 'Life in weeks', death: 'Life in days', habits: 'Habits' };
const THEMES = {
  Graphite: ['#f4f4f5', '#09090b', '#2a2a30'], Emerald: ['#34d399', '#06120e', '#17352b'],
  Saffron: ['#ffb347', '#140d06', '#3a2a17'], Monsoon: ['#7cc4ff', '#07111f', '#1b2f4a'],
  Gulmohar: ['#ff6b5e', '#160808', '#3b1d1b'], Paper: ['#22201d', '#ece9e2', '#c9c4b9']
};
const DEFAULTS = { view: 'year', birth: '2007-01-01', lifespan: 80, accent: '#f4f4f5', bg: '#09090b',
  dim: '#2a2a30', label: true, labelSize: 24, labelAlign: 'center', capX: null, capY: null, done: [] };

const plural = (n, w) => `${n.toLocaleString('en-IN')} ${w}${n === 1 ? '' : 's'}`;
const key = d => d.toLocaleDateString('en-CA');
const days = (a, b) => Math.round((b - a) / 864e5); // round: safe across daylight saving

function clean(c) {
  const o = { ...DEFAULTS, ...c };
  if (!VIEWS[o.view]) o.view = 'year';
  if (!/^\d{4}-\d\d-\d\d$/.test(o.birth) || o.birth < '1900' || o.birth > key(new Date())) o.birth = DEFAULTS.birth;
  o.lifespan = Math.min(120, Math.max(1, Math.round(+o.lifespan) || 80));
  o.labelSize = Math.min(72, Math.max(10, +o.labelSize || 24));
  for (const k of ['accent', 'bg', 'dim']) if (!/^#[0-9a-f]{6}$/i.test(o[k])) o[k] = DEFAULTS[k];
  if (!Array.isArray(o.done)) o.done = [];
  return o;
}

function build(cfg, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), t = new Date(y, m, now.getDate());
  const state = (i, today) => (i < today ? 'past' : i === today ? 'today' : 'future');
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  if (cfg.view === 'life' || cfg.view === 'death') {
    const [by, bm, bd] = cfg.birth.split('-').map(Number), weeks = cfg.view === 'life';
    const lived = weeks ? Math.floor(days(new Date(by, bm - 1, bd), t) / 7) : days(new Date(by, bm - 1, bd), t);
    const total = weeks ? cfg.lifespan * 52 : Math.round(cfg.lifespan * 365.25);
    return { cols: weeks ? 52 : 200, cells: list(total, i => state(i, lived)), pct: Math.min(1, (lived + 1) / total),
      label: `${plural(Math.max(0, total - lived), weeks ? 'week' : 'day')} left` };
  }
  if (cfg.view === 'month') {
    const n = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
    return { cols: 7, cells: [...Array(lead).fill(null), ...list(n, i => state(i + 1, t.getDate()))], pct: t.getDate() / n,
      label: `${t.toLocaleString('en', { month: 'long' })}, day ${t.getDate()} of ${n}` };
  }
  const start = new Date(y, 0, 1), n = days(start, new Date(y + 1, 0, 1)), today = days(start, t);
  const done = new Set(cfg.done), habits = cfg.view === 'habits';
  const cells = list(n, i => {
    if (!habits) return state(i, today);
    if (done.has(key(new Date(y, 0, 1 + i)))) return 'done';
    return i < today ? 'missed' : state(i, today);
  });
  const doneN = [...done].filter(k => k.startsWith(y)).length;
  return { cols: 20, cells, pct: habits ? Math.min(1, doneN / (today + 1)) : (today + 1) / n, label: habits
    ? `${plural(doneN, 'day')} done in ${y}`
    : `${plural(n - today - 1, 'day')} left in ${y}` };
}

// Draws the wallpaper at w×h. `anim` (optional, {p: 0..1}) grows the dots in for the preview.
// Returns where the caption and today's dot landed, plus progress (0..1).
const ease = x => 1 - Math.pow(1 - x, 3);
function draw(g, cfg, w, h, anim) {
  const { cols, cells, label, pct } = build(cfg);
  g.fillStyle = cfg.bg; g.fillRect(0, 0, w, h);
  const rows = Math.ceil(cells.length / cols), pitch = Math.min(w * 0.6 / cols, h * 0.68 / rows);
  const x0 = (w - pitch * cols) / 2, y0 = (h - pitch * rows) / 2 - h * 0.02;
  const r = Math.max(1, Math.min(h / 60, pitch * 0.32)), n = cells.length;
  const pos = i => [x0 + (i % cols + 0.5) * pitch, y0 + (Math.floor(i / cols) + 0.5) * pitch];
  const grow = i => (anim ? ease(Math.min(1, Math.max(0, anim.p * 1.8 - (i / n) * 0.8))) : 1);
  let today = null;
  const paint = (match, color) => {
    g.beginPath();
    cells.forEach((s, i) => {
      if (!s || !match(s)) return;
      const [cx, cy] = pos(i), rr = r * grow(i);
      if (rr > 0.05) { g.moveTo(cx + rr, cy); g.arc(cx, cy, rr, 0, Math.PI * 2); }
    });
    g.fillStyle = color; g.fill();
  };
  paint(s => s === 'past' || s === 'done' || s === 'today', cfg.accent);
  paint(s => s === 'missed' || s === 'future', cfg.dim);
  const t = cells.indexOf('today');
  if (t >= 0) {
    const [cx, cy] = pos(t);
    today = { x: cx / w, y: cy / h };
    g.beginPath(); g.arc(cx, cy, r * 1.6 * grow(t), 0, Math.PI * 2);
    g.strokeStyle = cfg.accent; g.lineWidth = Math.max(1, r * 0.25); g.stroke();
  }
  if (!cfg.label) return { caption: null, today, pct, label };
  const size = cfg.labelSize * h / 900;
  const x = cfg.capX == null ? w / 2 : cfg.capX * w;
  const y = cfg.capY == null ? Math.min(h * 0.94, y0 + pitch * rows + size * 2) : cfg.capY * h;
  g.font = `${size}px "Helvetica Neue", "Segoe UI", Arial, sans-serif`;
  g.textAlign = cfg.labelAlign; g.textBaseline = 'alphabetic';
  g.fillStyle = cfg.accent; g.globalAlpha = 0.7 * (anim ? ease(anim.p) : 1); g.fillText(label, x, y); g.globalAlpha = 1;
  return { caption: { x, y }, today, pct, label };
}

const api = { VIEWS, THEMES, DEFAULTS, clean, build, draw, key };
if (typeof module !== 'undefined') module.exports = api; else root.Dots = api;
})(this);
