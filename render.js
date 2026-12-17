const { createCanvas } = require('@napi-rs/canvas');
const { draw } = require('./shared');

function render(cfg, w, h) {
  const c = createCanvas(w, h);
  draw(c.getContext('2d'), cfg, w, h);
  return c.toBuffer('image/png');
}
module.exports = { render };
