/* Shared site script: mobile menu + small SVG chart helpers (no outside libraries needed) */
{
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('nav.main');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cssVar = n => getComputedStyle(document.body).getPropertyValue(n).trim();

/* Draws an SVG chart into a .chart box and redraws when the box changes size */
function svgChart(boxId, draw) {
  const box = document.getElementById(boxId);
  if (!box) return;
  const render = () => {
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    box.innerHTML = draw(W, H, {
      ink: cssVar('--ink') || '#111', muted: cssVar('--muted') || '#555',
      line: cssVar('--line') || '#ddd', blue: '#0072CE', grey: '#8e9cab', small: W < 560
    });
  };
  const watcher = new ResizeObserver(render);
  watcher.observe(box);
  render();
}

/* Vertical bar chart. bars: [{label:[line1,line2], value, color, tip}] */
function barChart(boxId, bars, opt) {
  svgChart(boxId, (W, H, c) => {
    const m = {l: c.small ? 34 : 48, r: 10, t: 22, b: c.small ? 40 : 46};
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const y = v => m.t + ih - (v / opt.max) * ih;
    const slot = iw / bars.length, bw = Math.max(6, slot * 0.68);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" font-family="inherit">`;
    for (let v = 0; v <= opt.max; v += opt.step) {
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${c.line}"/>`;
      s += `<text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="${c.muted}">${v}%</text>`;
    }
    if (opt.ref) {
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(opt.ref.v)}" y2="${y(opt.ref.v)}" stroke="${c.ink}" stroke-dasharray="6 5" stroke-width="1.5"/>`;
      s += `<text x="${m.l + 6}" y="${y(opt.ref.v) - 6}" font-size="12" font-weight="700" fill="${c.ink}">${esc(opt.ref.label)}</text>`;
    }
    bars.forEach((b, i) => {
      const cx = m.l + slot * i + slot / 2, top = y(b.value);
      const fill = b.color === 'ink' ? c.ink : b.color;
      s += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${m.t + ih - top}" rx="3" fill="${fill}"><title>${esc(b.tip)}</title></rect>`;
      if (!c.small || i % 2 === 0 || i === bars.length - 1)
        s += `<text x="${cx}" y="${top - 6}" text-anchor="middle" font-size="${c.small ? 10 : 12}" font-weight="700" fill="${c.ink}">${b.value}</text>`;
      s += `<text x="${cx}" y="${H - m.b + 17}" text-anchor="middle" font-size="${c.small ? 10 : 12}" fill="${c.ink}">${c.small ? "'" + String(b.label[0]).slice(2) : esc(b.label[0])}</text>`;
      s += `<text x="${cx}" y="${H - m.b + 32}" text-anchor="middle" font-size="${c.small ? 9 : 11}" fill="${c.muted}">${esc(c.small ? b.label[1][0] : b.label[1])}</text>`;
    });
    return s + '</svg>';
  });
}

/* Line chart with numeric x. series: [{name, color, dash, points:[{x,y,tip}]}] */
function lineChart(boxId, series, opt) {
  svgChart(boxId, (W, H, c) => {
    const m = {l: c.small ? 46 : 64, r: c.small ? 16 : 120, t: 20, b: 34};
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const x = v => m.l + (v - opt.xmin) / (opt.xmax - opt.xmin) * iw;
    const y = v => m.t + ih - v / opt.ymax * ih;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" font-family="inherit">`;
    for (let v = 0; v <= opt.ymax; v += opt.ystep) {
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${c.line}"/>`;
      s += `<text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="${c.muted}">${c.small ? (v / 1000) + 'k' : v.toLocaleString('en-US')}</text>`;
    }
    for (let yr = opt.xmin; yr <= opt.xmax; yr += (c.small ? 2 : 1))
      s += `<text x="${x(yr)}" y="${H - 10}" text-anchor="middle" font-size="12" fill="${c.muted}">${c.small ? "'" + String(yr).slice(2) : yr}</text>`;
    series.forEach(se => {
      const col = se.color === 'ink' ? c.ink : se.color;
      const d = se.points.map((p, i) => (i ? 'L' : 'M') + x(p.x).toFixed(1) + ' ' + y(p.y).toFixed(1)).join(' ');
      s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="3" ${se.dash ? 'stroke-dasharray="7 5"' : ''} stroke-linejoin="round"/>`;
      se.points.forEach(p => {
        s += `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5.5" fill="${col}" stroke="${cssVar('--bg') || '#fff'}" stroke-width="2"><title>${esc(p.tip)}</title></circle>`;
      });
      const last = se.points[se.points.length - 1];
      if (!c.small) s += `<text x="${x(last.x) + 12}" y="${y(last.y) + 4}" font-size="13" font-weight="700" fill="${col}">${esc(se.end)}</text>`;
    });
    return s + '</svg>';
  });
}
