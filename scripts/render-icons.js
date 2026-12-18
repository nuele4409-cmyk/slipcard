/**
 * Renders the Slipcard app icon set into assets/ with Chromium (Playwright).
 * Run: node scripts/render-icons.js
 */
const path = require('path');
const { chromium } = require('playwright');
const GREEN = '#143829', PAPER = '#F5F4EE', INK = '#181817', MINT = '#7FD3A0';
function teeth(x0, x1, y, n, h) {
  const w = (x1 - x0) / n; let d = '';
  for (let i = 0; i < n; i++) d += ` L ${x0 + w * i + w / 2} ${y + h} L ${x0 + w * (i + 1)} ${y}`;
  return d;
}
// Slip: 420 x 540 at (302,222) in a 1024 box, zigzag bottom.
function slip({ fill = PAPER, lines = true, badge = true, mono = false } = {}) {
  const x0 = 302, x1 = 722, y0 = 214, y1 = 742, r = 34;
  const path = `M ${x0} ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} L ${x1 - r} ${y0} Q ${x1} ${y0} ${x1} ${y0 + r} L ${x1} ${y1}${teeth(x1, x0, y1, 7, 36)} Z`;
  const ink = mono ? 'transparent' : INK;
  const soft = mono ? 'transparent' : '#C9C6BB';
  let g = `<g transform="rotate(-6 512 512)"><path d="${path}" fill="${fill}"/>`;
  if (lines) g += `<rect x="358" y="292" width="150" height="26" rx="13" fill="${soft}"/>
    <rect x="358" y="380" width="308" height="40" rx="20" fill="${ink}"/>
    <rect x="358" y="458" width="228" height="22" rx="11" fill="${soft}"/>
    <rect x="358" y="512" width="262" height="22" rx="11" fill="${soft}"/>`;
  g += '</g>';
  if (badge && mono) return `<defs><mask id="cut"><rect width="1024" height="1024" fill="#fff"/><path d="M 628 690 L 666 728 L 740 650" fill="none" stroke="#000" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><circle cx="682" cy="690" r="131" fill="none" stroke="#000" stroke-width="26"/></mask></defs><g mask="url(#cut)">${g}<circle cx="682" cy="690" r="118" fill="${fill}"/></g>`;
  if (badge) g += `<circle cx="682" cy="690" r="118" fill="${mono ? fill : MINT}" ${mono ? '' : `stroke="${GREEN}" stroke-width="26"`}/>
    <path d="M 628 690 L 666 728 L 740 650" fill="none" stroke="${mono ? '#000' : GREEN}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`;
  return g;
}
const svg = (inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}${inner}</svg>`;
// Adaptive foreground lives in the central 66%: scale the mark down around the centre.
const shrink = (inner, s) => `<g transform="translate(512 512) scale(${s}) translate(-512 -512)">${inner}</g>`;
const outputs = {
  'icon.png': [svg(slip(), GREEN), 1024],
  'android-icon-foreground.png': [svg(shrink(slip(), 0.8)), 512],
  'android-icon-background.png': [svg('', GREEN), 512],
  'android-icon-monochrome.png': [svg(shrink(slip({ fill: '#000', lines: false, mono: true }), 0.8)), 432],
  'splash-icon.png': [svg(`<rect x="112" y="112" width="800" height="800" rx="180" fill="${GREEN}"/>` + shrink(slip(), 0.78)), 1024],
  'favicon.png': [svg(`<rect width="1024" height="1024" rx="220" fill="${GREEN}"/>` + slip()), 48],
};
(async () => {
  const b = await chromium.launch();
  for (const [name, [s, size]] of Object.entries(outputs)) {
    const p = await (await b.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })).newPage();
    await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('width="1024" height="1024"', `width="${size}" height="${size}"`)}</body></html>`);
    await p.screenshot({ path: path.join(__dirname, '..', 'assets', name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close();
})();
