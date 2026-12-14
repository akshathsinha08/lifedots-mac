const { createCanvas } = require('@napi-rs/canvas');
const DAY = 864e5;
const ymd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const key = d => d.toLocaleDateString('en-CA');

function build(cfg, now) {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (cfg.view === 'life') {
    const lived = Math.floor((t - ymd(cfg.birth)) / (7 * DAY));
    const total = cfg.lifespan * 52;
    return { cols: 52, label: `${Math.max(0, total - lived).toLocaleString()} weeks left`,
      cells: Array.from({ length: total }, (_, i) => (i < lived ? 'past' : i === lived ? 'today' : 'future')) };
  }
  if (cfg.view === 'month') {
    const y = t.getFullYear(), m = t.getMonth();
    const n = new Date(y, m + 1, 0).getDate();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
    const cells = Array(lead).fill(null);
    for (let d = 1; d <= n; d++) cells.push(d < t.getDate() ? 'past' : d === t.getDate() ? 'today' : 'future');
    return { cols: 7, cells, label: `${t.toLocaleString('en', { month: 'long' })} · day ${t.getDate()} of ${n}` };
  }
  if (cfg.view === 'death') {
    const total = cfg.lifespan * 365;
    const lived = Math.floor((t - ymd(cfg.birth)) / DAY);
    const cols = 200;
    const n = Math.min(total, 50000);
    const cells = Array.from({ length: n }, (_, i) => (i < lived ? 'past' : i === lived ? 'today' : 'future'));
    return { cols, cells, label: `${Math.max(0, total - lived).toLocaleString()} days left` };
  }
  const y = t.getFullYear();
  const start = new Date(y, 0, 1);
  const n = (new Date(y + 1, 0, 1) - start) / DAY;
  const today = Math.floor((t - start) / DAY);
  const done = new Set(cfg.done);
  const cells = Array.from({ length: n }, (_, i) => {
    if (cfg.view === 'habits') {
      const k = key(new Date(y, 0, 1 + i));
      return done.has(k) ? 'done' : i < today ? 'missed' : i === today ? 'today' : 'future';
    }
    return i < today ? 'past' : i === today ? 'today' : 'future';
  });
  const label = cfg.view === 'habits'
    ? `${[...done].filter(k => k.startsWith(y)).length} days done in ${y}`
    : `${n - today - 1} days left in ${y}`;
  return { cols: 20, cells, label };
}

function render(cfg, w, h) {
  const { cols, cells, label } = build(cfg, new Date());
  const c = createCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = cfg.bg; g.fillRect(0, 0, w, h);
  const rows = Math.ceil(cells.length / cols);
  const pitch = Math.min((w * 0.6) / cols, (h * 0.68) / rows);
  const gw = pitch * cols, gh = pitch * rows;
  const x0 = (w - gw) / 2, y0 = (h - gh) / 2 - pitch * 0.8, r = pitch * 0.32;
  const dotR = Math.max(1, Math.min(24, r));
  cells.forEach((s, i) => {
    if (!s) return;
    const cx = x0 + (i % cols + 0.5) * pitch, cy = y0 + (Math.floor(i / cols) + 0.5) * pitch;
    g.beginPath(); g.arc(cx, cy, dotR, 0, Math.PI * 2);
    if (s === 'past' || s === 'done') { g.fillStyle = cfg.accent; g.fill(); }
    else if (s === 'missed') { g.fillStyle = cfg.dim; g.fill(); }
    else if (s === 'today') {
      g.fillStyle = cfg.accent; g.fill();
      g.beginPath(); g.arc(cx, cy, dotR * 1.6, 0, Math.PI * 2);
      g.strokeStyle = cfg.accent; g.lineWidth = Math.max(1, r * 0.25); g.stroke();
    } else if (cfg.view === 'habits') { g.strokeStyle = cfg.dim; g.lineWidth = Math.max(1, r * 0.2); g.stroke(); }
    else { g.fillStyle = cfg.dim; g.fill(); }
  });
  if (cfg.label) {
    g.fillStyle = cfg.accent; g.globalAlpha = 0.6; g.textAlign = 'center';
    g.font = `${Math.max(14, pitch * 0.9)}px Helvetica`;
    g.fillText(label, w / 2, y0 + gh + pitch * 2.2); g.globalAlpha = 1;
  }
  return c.toBuffer('image/png');
}
module.exports = { render, key };