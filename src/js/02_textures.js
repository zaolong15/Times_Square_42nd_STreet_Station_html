/* ============================================================================
   1. Procedural texture foundry — tile, terrazzo, steel, mosaics, print
   ========================================================================== */
const _noiseCache = new Map();
function noiseTile(seed = 1, size = 256) {
  const key = seed + '_' + size;
  if (_noiseCache.has(key)) return _noiseCache.get(key);
  const c = mkCanvas(size, size), x = c.getContext('2d'), id = x.createImageData(size, size), r = mulberry32(seed);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (r() - 0.5) * 150;
    id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255;
  }
  x.putImageData(id, 0, 0); _noiseCache.set(key, c); return c;
}
function addNoise(ctx, w, h, alpha = 0.12, seed = 3, comp = 'overlay') {
  ctx.save(); ctx.globalCompositeOperation = comp; ctx.globalAlpha = alpha;
  ctx.fillStyle = ctx.createPattern(noiseTile(seed), 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
}
function addGrime(ctx, w, h, { seed = 1, drips = 16, blotches = 12, edges = 0.35, dripAlpha = 0.32, tint = '24,20,14' } = {}) {
  const r = mulberry32(seed * 977 + 13);
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (let i = 0; i < drips; i++) {
    const x = r() * w, y0 = r() * h * 0.25, len = h * (0.18 + r() * 0.6), wd = 2 + r() * 12;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, `rgba(${tint},${dripAlpha * (0.5 + r() * 0.7)})`);
    g.addColorStop(0.55, `rgba(${tint},${dripAlpha * 0.45})`);
    g.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = g; ctx.fillRect(x, y0, wd, len);
  }
  for (let i = 0; i < blotches; i++) {
    const x = r() * w, y = r() * h, rad = (0.05 + r() * 0.22) * Math.max(w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${tint},${0.14 + r() * 0.24})`); g.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  if (edges > 0) {
    const ge = ctx.createLinearGradient(0, 0, 0, h);
    ge.addColorStop(0, `rgba(${tint},${edges * 0.7})`); ge.addColorStop(0.16, `rgba(${tint},0)`);
    ge.addColorStop(0.82, `rgba(${tint},0)`); ge.addColorStop(1, `rgba(${tint},${edges})`);
    ctx.fillStyle = ge; ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/* ---------------------------------------------------------------------------
   Glazed subway tile
   ------------------------------------------------------------------------- */
function makeTileTexture(o = {}) {
  const { size = 512, cols = 8, rows = 16, base = '#d8d1bd', grout = '#4a4437', seed = 1, variation = 0.075, grime = 0.4, chips = 0.02, glaze = 0.34, dirtTint = '26,22,15', running = true, dark = 0.0 } = o;
  const r = mulberry32(seed), c = mkCanvas(size, size), x = c.getContext('2d');
  x.fillStyle = grout; x.fillRect(0, 0, size, size);
  const tw = size / cols, th = size / rows, gap = Math.max(1.1, size / 420);
  for (let row = 0; row < rows; row++) {
    const off = running && (row % 2) ? tw * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const px = col * tw + off + gap * 0.5, py = row * th + gap * 0.5, pw = tw - gap, ph = th - gap;
      let v = (r() - 0.5) * 2 * variation - dark + (r() < 0.06 ? -0.12 : 0);
      const colr = shade(base, v);
      const g = x.createLinearGradient(px, py, px + pw * 0.4, py + ph);
      g.addColorStop(0, colr); g.addColorStop(0.6, colr); g.addColorStop(1, shade(base, v - 0.14));
      x.fillStyle = g; x.beginPath(); x.roundRect(px, py, pw, ph, Math.min(3, ph * 0.22)); x.fill();
      // glaze highlight
      const hg = x.createLinearGradient(px, py, px, py + ph * 0.55);
      hg.addColorStop(0, `rgba(255,252,240,${glaze * (0.5 + r() * 0.6)})`); hg.addColorStop(1, 'rgba(255,252,240,0)');
      x.fillStyle = hg; x.fillRect(px + 1, py + 1, pw - 2, ph * 0.55);
      // inner lower bevel shadow
      x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(px + 1, py + ph - 1.5, pw - 2, 1.5);
      x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(px + 1, py + 0.6, pw - 2, 1);
      // hairline crack / craze
      if (r() < 0.03) {
        x.strokeStyle = 'rgba(30,26,20,0.35)'; x.lineWidth = 0.7; x.beginPath();
        let cx = px + r() * pw, cy = py; x.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += (r() - 0.5) * pw * 0.35; cy += ph / 4; x.lineTo(cx, cy); }
        x.stroke();
      }
      // chipped tile
      if (r() < chips) {
        x.fillStyle = 'rgba(40,34,26,0.75)'; x.beginPath();
        x.moveTo(px + pw * (0.1 + r() * 0.5), py + ph); x.lineTo(px + pw, py + ph); x.lineTo(px + pw, py + ph * (0.2 + r() * 0.4)); x.closePath(); x.fill();
        x.fillStyle = 'rgba(160,148,126,0.6)'; x.fillRect(px + pw * 0.4, py + ph * 0.6, pw * 0.28, ph * 0.16);
      }
    }
  }
  addNoise(x, size, size, 0.13, seed + 5);
  if (grime > 0) addGrime(x, size, size, { seed, drips: Math.round(6 + grime * 14), blotches: Math.round(3 + grime * 9), edges: 0.22 * grime, dripAlpha: 0.3 * grime, tint: dirtTint });
  addNoise(x, size, size, 0.05, seed + 9, 'screen');
  return c;
}

/* ---------------------------------------------------------------------------
   Terrazzo
   ------------------------------------------------------------------------- */
function makeTerrazzoTexture(o = {}) {
  const { size = 1024, base = '#6d685e', seed = 5, chips = 4200, brass = '#8b6d3c', scuff = 60, stains = 16, slabs = 2, wear = 0.5, dark = 0 } = o;
  const r = mulberry32(seed), c = mkCanvas(size, size), x = c.getContext('2d');
  x.fillStyle = shade(base, -dark); x.fillRect(0, 0, size, size);
  // subtle cloudy tonal variation
  for (let i = 0; i < 70; i++) {
    const cx = r() * size, cy = r() * size, rad = 60 + r() * 200;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const light = r() > 0.5;
    g.addColorStop(0, light ? 'rgba(255,245,225,0.06)' : 'rgba(10,10,10,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // marble / stone chips
  const palette = ['#d9d0bd', '#bcb29c', '#8e8676', '#e9e2d2', '#5a544b', '#a08e72', '#7d8479', '#c9b696', '#3f3a34'];
  for (let i = 0; i < chips; i++) {
    const cx = r() * size, cy = r() * size, s = 1.2 + r() * r() * 8.5;
    x.save(); x.translate(cx, cy); x.rotate(r() * Math.PI);
    x.fillStyle = hexA(palette[Math.floor(r() * palette.length)], 0.5 + r() * 0.42);
    const type = r();
    if (type < 0.55) { x.beginPath(); x.ellipse(0, 0, s, s * (0.45 + r() * 0.5), 0, 0, 6.3); x.fill(); }
    else { x.beginPath(); x.moveTo(-s, -s * 0.4); x.lineTo(s * (0.4 + r()), -s); x.lineTo(s, s * 0.5); x.lineTo(-s * 0.5, s * (0.4 + r() * 0.5)); x.closePath(); x.fill(); }
    x.restore();
  }
  // slab brass dividers
  const step = size / slabs;
  for (let i = 0; i < slabs; i++) {
    for (const horizontal of [true, false]) {
      const p = i * step;
      x.fillStyle = 'rgba(20,16,10,0.5)';
      if (horizontal) x.fillRect(0, p - 1, size, 4); else x.fillRect(p - 1, 0, 4, size);
      x.fillStyle = brass; if (horizontal) x.fillRect(0, p, size, 2.2); else x.fillRect(p, 0, 2.2, size);
      x.fillStyle = 'rgba(255,235,190,0.28)'; if (horizontal) x.fillRect(0, p, size, 0.8); else x.fillRect(p, 0, 0.8, size);
    }
  }
  // scuff arcs & heel marks
  for (let i = 0; i < scuff; i++) {
    const cx = r() * size, cy = r() * size, rad = 20 + r() * 80, a0 = r() * 6.3, len = 0.2 + r() * 0.9;
    x.strokeStyle = r() > 0.4 ? `rgba(15,13,10,${0.06 + r() * 0.12})` : `rgba(240,230,210,${0.04 + r() * 0.07})`;
    x.lineWidth = 0.8 + r() * 3.5; x.beginPath(); x.arc(cx, cy, rad, a0, a0 + len); x.stroke();
  }
  // stains / spills
  for (let i = 0; i < stains; i++) {
    const cx = r() * size, cy = r() * size, rad = 30 + r() * 130;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, `rgba(22,18,12,${(0.1 + r() * 0.18) * wear})`); g.addColorStop(0.7, `rgba(22,18,12,${0.04 * wear})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  addNoise(x, size, size, 0.16, seed + 2);
  addGrime(x, size, size, { seed, drips: 5, blotches: 6, edges: 0.05, dripAlpha: 0.08 * wear, tint: '14,12,9' });
  return c;
}

function makeTactileTexture(bump = false) {
  const c = mkCanvas(256, 256), x = c.getContext('2d');
  if (bump) { x.fillStyle = '#666'; x.fillRect(0, 0, 256, 256); }
  else {
    x.fillStyle = '#caa016'; x.fillRect(0, 0, 256, 256);
    addNoise(x, 256, 256, 0.25, 33); addGrime(x, 256, 256, { seed: 44, drips: 0, blotches: 8, edges: 0.15, tint: '40,28,6' });
  }
  const n = 6, step = 256 / n;
  for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) {
    const cx = (ix + 0.5) * step, cy = (iy + 0.5) * step, rad = step * 0.27;
    if (bump) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#ddd'); g.addColorStop(1, '#666');
      x.fillStyle = g;
    } else {
      const g = x.createRadialGradient(cx - rad * 0.35, cy - rad * 0.35, 0, cx, cy, rad);
      g.addColorStop(0, '#ffe07a'); g.addColorStop(0.55, '#d7ab1c'); g.addColorStop(1, '#7a5c08');
      x.fillStyle = g;
    }
    x.beginPath(); x.arc(cx, cy, rad, 0, 6.3); x.fill();
  }
  return c;
}

function makeConcreteTexture(seed = 7, base = '#6d6a63', dirt = 0.5, size = 512) {
  const r = mulberry32(seed), c = mkCanvas(size, size), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 45; i++) {
    const cx = r() * size, cy = r() * size, rad = 40 + r() * 170, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, r() > 0.45 ? 'rgba(255,250,235,0.07)' : 'rgba(12,10,8,0.13)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // formwork seams
  x.strokeStyle = 'rgba(15,12,9,0.28)'; x.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) { const p = (i + 0.5) * size / 2; x.beginPath(); x.moveTo(p, 0); x.lineTo(p + (r() - 0.5) * 4, size); x.stroke(); }
  addNoise(x, size, size, 0.3, seed + 4); addGrime(x, size, size, { seed, drips: 10, blotches: 14, edges: 0.3 * dirt, dripAlpha: 0.3, tint: '20,18,13' });
  return c;
}

function makePlasterCeiling() {
  const size = 512, c = mkCanvas(size, size), x = c.getContext('2d'), r = mulberry32(88);
  x.fillStyle = '#b9b3a4'; x.fillRect(0, 0, size, size);
  addNoise(x, size, size, 0.22, 12);
  for (let i = 0; i < 16; i++) { // water rings
    const cx = r() * size, cy = r() * size, rad = 25 + r() * 85;
    for (let k = 0; k < 4; k++) {
      x.strokeStyle = `rgba(92,68,36,${0.06 + r() * 0.09})`; x.lineWidth = 1 + r() * 2.5;
      x.beginPath(); x.arc(cx + (r() - 0.5) * 16, cy + (r() - 0.5) * 16, rad * (0.35 + k * 0.2), 0, 6.3); x.stroke();
    }
  }
  for (let i = 0; i < 24; i++) { const x0 = r() * size, y0 = r() * size; x.strokeStyle = 'rgba(30,26,20,0.25)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + (r() - 0.5) * 40, y0 + (r() - 0.5) * 40); x.stroke(); }
  addGrime(x, size, size, { seed: 31, drips: 0, blotches: 18, edges: 0.35, tint: '28,24,16' });
  return c;
}

function makeBrushedSteel(seed = 21, base = '#b9bdc2', darker = 0) {
  const w = 512, h = 512, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(seed);
  x.fillStyle = shade(base, -darker); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    const y = r() * h, x0 = r() * w * 0.5, len = r() * w;
    x.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.03 + r() * 0.1})` : `rgba(20,22,26,${0.03 + r() * 0.1})`;
    x.lineWidth = 0.4 + r() * 1.2; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + len, y + (r() - 0.5) * 1.3); x.stroke();
  }
  // vertical drip marks & grime
  for (let i = 0; i < 14; i++) {
    const x0 = r() * w, y0 = r() * h * 0.4, len = 80 + r() * 320;
    const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(24,22,18,0.28)'); g.addColorStop(1, 'rgba(24,22,18,0)');
    x.fillStyle = g; x.fillRect(x0, y0, 2 + r() * 9, len);
  }
  for (let i = 0; i < 24; i++) {
    const x0 = r() * w, y0 = r() * h, len = 20 + r() * 130, a = r() * 0.9 - 0.45;
    x.strokeStyle = `rgba(245,248,255,${0.12 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 0.8;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); x.stroke();
  }
  addNoise(x, w, h, 0.1, seed + 4);
  return c;
}

function makeFlutedSteel() {
  const w = 1024, h = 512, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(77);
  // brushed base
  const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#aeb3b8'); bg.addColorStop(0.45, '#d5d9dc'); bg.addColorStop(1, '#8f959b');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const y = r() * h; x.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,24,28'},${0.03 + r() * 0.07})`; x.lineWidth = 0.6 + r(); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + (r() - 0.5)); x.stroke(); }
  // fluted ribs: horizontal banding — light ridge on top, shadow below
  const ribs = 26, rh = h / ribs;
  for (let i = 0; i < ribs; i++) {
    const y = i * rh;
    let g = x.createLinearGradient(0, y, 0, y + rh);
    g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.18, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.52, 'rgba(20,24,28,0.26)'); g.addColorStop(0.72, 'rgba(20,24,28,0.05)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(10,12,14,0.42)');
    x.fillStyle = g; x.fillRect(0, y, w, rh + 1);
  }
  // dirt streaks and brake dust
  for (let i = 0; i < 40; i++) {
    const x0 = r() * w, y0 = r() * h * 0.35, len = 80 + r() * 360, wd = 3 + r() * 22;
    const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, `rgba(26,22,16,${0.12 + r() * 0.2})`); g.addColorStop(1, 'rgba(26,22,16,0)');
    x.fillStyle = g; x.fillRect(x0, y0, wd, len);
  }
  addGrime(x, w, h, { seed: 19, drips: 24, blotches: 18, edges: 0.35, dripAlpha: 0.3 });
  addNoise(x, w, h, 0.12, 6);
  return c;
}

function makePaintedMetal(seed = 42, base = '#35513f', chipAmt = 0.6) {
  const s = 512, c = mkCanvas(s, s), x = c.getContext('2d'), r = mulberry32(seed);
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 30; i++) { const cx = r() * s, cy = r() * s, rad = 30 + r() * 140, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, r() > 0.5 ? 'rgba(255,250,230,0.09)' : 'rgba(6,10,8,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  // chipped paint & rust
  const chips = Math.round(70 * chipAmt);
  for (let i = 0; i < chips; i++) {
    const cx = r() * s, cy = r() * s, rad = 2 + r() * r() * 22;
    x.fillStyle = r() > 0.4 ? '#5d3a22' : '#1c2220';
    x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, rr2 = rad * (0.5 + r() * 0.8); const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill();
    x.strokeStyle = 'rgba(220,205,170,0.32)'; x.lineWidth = 1; x.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const x0 = r() * s, y0 = r() * s, len = 20 + r() * 100, a = r() * 6.3;
    x.strokeStyle = r() > 0.4 ? 'rgba(225,220,200,0.25)' : 'rgba(10,12,10,0.3)'; x.lineWidth = 0.5 + r() * 1.4;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); x.stroke();
  }
  addNoise(x, s, s, 0.2, seed + 2); addGrime(x, s, s, { seed, drips: 8, blotches: 10, edges: 0.25, tint: '12,14,10' });
  return c;
}

function makeWoodTexture(seed = 61) {
  const w = 512, h = 256, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(seed);
  x.fillStyle = '#6b4c2f'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    const y0 = r() * h, amp = 2 + r() * 8, f = 0.005 + r() * 0.02, ph = r() * 6.3;
    x.strokeStyle = r() > 0.45 ? `rgba(30,16,6,${0.1 + r() * 0.25})` : `rgba(210,160,100,${0.08 + r() * 0.16})`; x.lineWidth = 0.7 + r() * 2.2;
    x.beginPath(); for (let px = 0; px <= w; px += 12) { const py = y0 + Math.sin(px * f + ph) * amp; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  }
  for (let i = 0; i < 4; i++) { const cx = r() * w, cy = r() * h; for (let k = 0; k < 4; k++) { x.strokeStyle = 'rgba(28,14,5,0.4)'; x.lineWidth = 1.3; x.beginPath(); x.ellipse(cx, cy, 4 + k * 4, 2 + k * 2, 0.2, 0, 6.3); x.stroke(); } }
  addNoise(x, w, h, 0.16, seed);
  return c;
}

function makeBrickTexture(seed = 51, size = 512, base = '#4b4038', mortar = '#241f1b') {
  const c = mkCanvas(size, size), x = c.getContext('2d'), r = mulberry32(seed);
  x.fillStyle = mortar; x.fillRect(0, 0, size, size);
  const rows = 12, cols = 5, bh = size / rows, bw = size / cols, gap = 4;
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const px = col * bw + off, py = row * bh;
      const colr = shade(base, (r() - 0.5) * 0.3 + (r() < 0.1 ? -0.2 : 0));
      x.fillStyle = colr; x.fillRect(px + gap / 2, py + gap / 2, bw - gap, bh - gap);
      x.fillStyle = 'rgba(255,240,220,0.05)'; x.fillRect(px + gap / 2, py + gap / 2, bw - gap, 2);
      if (r() < 0.25) { x.fillStyle = 'rgba(18,12,10,0.25)'; x.fillRect(px + gap / 2, py + gap / 2 + (bh - gap) * r() * 0.6, bw - gap, (bh - gap) * 0.3); }
    }
  }
  addNoise(x, size, size, 0.26, seed + 8); addGrime(x, size, size, { seed, drips: 16, blotches: 18, edges: 0.3, dripAlpha: 0.4, tint: '8,8,8' });
  return c;
}

function makeTrainFloorTexture() {
  const size = 512, c = mkCanvas(size, size), x = c.getContext('2d'), r = mulberry32(105);
  x.fillStyle = '#3b4046'; x.fillRect(0, 0, size, size);
  const pal = ['#767d84', '#20242a', '#8e8a80', '#545b63', '#b0a58c'];
  for (let i = 0; i < 2600; i++) { x.fillStyle = hexA(pal[Math.floor(r() * pal.length)], 0.35 + r() * 0.35); x.beginPath(); x.ellipse(r() * size, r() * size, 0.8 + r() * 2.6, 0.6 + r() * 1.8, r() * 3, 0, 6.3); x.fill(); }
  // scuffs from decades of shoes
  for (let i = 0; i < 35; i++) { x.strokeStyle = `rgba(12,12,12,${0.07 + r() * 0.12})`; x.lineWidth = 1 + r() * 3; x.beginPath(); const cx = r() * size, cy = r() * size; x.arc(cx, cy, 30 + r() * 90, r() * 6, r() * 6 + 0.8); x.stroke(); }
  addNoise(x, size, size, 0.2, 105); addGrime(x, size, size, { seed: 105, drips: 0, blotches: 14, edges: 0.25, tint: '6,7,8' });
  return c;
}

function makeStreetTexture() {
  const w = 1024, h = 1024, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(303);
  x.fillStyle = '#16191d'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const cx = r() * w, cy = r() * h, rad = 30 + r() * 150, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, r() > 0.5 ? 'rgba(255,190,110,0.07)' : 'rgba(80,140,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  // paving joints
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke(); x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke(); }
  addNoise(x, w, h, 0.35, 303);
  // wet sheen blotches
  for (let i = 0; i < 26; i++) { const cx = r() * w, cy = r() * h, rad = 50 + r() * 160, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, 'rgba(130,160,200,0.12)'); g.addColorStop(1, 'rgba(120,150,190,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  return c;
}

function hexA(hex, a) { const c = hexToRgb(hex); return `rgba(${c.r},${c.g},${c.b},${a})`; }
function roundRectPath(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/* ---------------------------------------------------------------------------
   Mosaic conversion — renders any artwork as tesserae
   --------------------------------------------------------------------------- */
function mosaicFromArt(art, cell = 9, seed = 1, o = {}) {
  const { grout = '#29241d', variation = 0.1, highlight = 0.2 } = o;
  const w = art.width, h = art.height, cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const c = mkCanvas(cols * cell, rows * cell), x = c.getContext('2d');
  const src = art.getContext('2d').getImageData(0, 0, w, h).data;
  const r = mulberry32(seed);
  x.fillStyle = grout; x.fillRect(0, 0, c.width, c.height);
  const gap = Math.max(1, cell * 0.12);
  for (let ry = 0; ry < rows; ry++) for (let rx = 0; rx < cols; rx++) {
    const sx = clamp(Math.floor((rx + 0.5) * cell), 0, w - 1), sy = clamp(Math.floor((ry + 0.5) * cell), 0, h - 1);
    const i = (sy * w + sx) * 4;
    let R = src[i], G = src[i + 1], B = src[i + 2];
    const j = 1 + (r() - 0.5) * 2 * variation;
    R = clamp(R * j + (r() - 0.5) * 20, 0, 255); G = clamp(G * (1 + (r() - 0.5) * 2 * variation) + (r() - 0.5) * 20, 0, 255); B = clamp(B * (1 + (r() - 0.5) * 2 * variation) + (r() - 0.5) * 20, 0, 255);
    const px = rx * cell + gap / 2, py = ry * cell + gap / 2, s = cell - gap;
    x.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`;
    x.beginPath(); x.roundRect(px, py, s, s, Math.min(2, cell * 0.16)); x.fill();
    // tessera glass glint
    x.fillStyle = `rgba(255,255,255,${highlight * (0.25 + r() * 0.75)})`; x.fillRect(px + 0.5, py + 0.5, s * 0.55, Math.max(0.8, cell * 0.08));
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(px + 0.5, py + s - Math.max(0.8, cell * 0.1), s - 1, Math.max(0.8, cell * 0.1));
    if (r() < 0.035) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px + r() * s * 0.6, py, s * 0.3, s); }
  }
  // subtle overall glaze & grime
  addNoise(x, c.width, c.height, 0.1, seed + 3);
  const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, 'rgba(255,242,210,0.1)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,8,5,0.25)');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  return c;
}

function fitText(ctx, text, maxW, font, size, weight = '700') {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${font}`; if (ctx.measureText(text).width <= maxW) break; s -= 2; } while (s > 10);
  return s;
}
function spacedText(ctx, text, cx, y, spacing = 0) {
  const chars = [...text]; let total = 0; const widths = chars.map(ch => { const w = ctx.measureText(ch).width; total += w + spacing; return w; });
  total -= spacing; let px = cx - total / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) { ctx.fillText(chars[i], px, y); px += widths[i] + spacing; }
  ctx.textAlign = 'center';
}

/* Name tablets — mosaic tesserae generated from vector art */
const SERIF = '"Playfair Display", Georgia, "Times New Roman", serif';
const COND = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function makeTabletArt(title, sub, o = {}) {
  const w = o.w || 1600, h = o.h || 440;
  const { bg = '#d2c19b', fg = '#1b2d4b', borderA = '#1d3a63', borderB = '#b5964f', borderC = '#3d6650', small = 'INTERBOROUGH RAPID TRANSIT · 1904' } = o;
  const c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  // border bands
  x.fillStyle = borderA; x.fillRect(0, 0, w, 26); x.fillRect(0, h - 26, w, 26); x.fillRect(0, 0, 26, h); x.fillRect(w - 26, 0, 26, h);
  x.fillStyle = borderB; x.fillRect(26, 26, w - 52, 16); x.fillRect(26, h - 42, w - 52, 16); x.fillRect(26, 26, 16, h - 52); x.fillRect(w - 42, 26, 16, h - 52);
  x.fillStyle = borderC; x.fillRect(46, 46, w - 92, 10); x.fillRect(46, h - 56, w - 92, 10); x.fillRect(46, 46, 10, h - 92); x.fillRect(w - 56, 46, 10, h - 92);
  // checker dentil pattern in border
  for (let i = 0; i < w / 34; i++) {
    const px = i * 34 + 8;
    x.fillStyle = i % 2 ? borderB : borderC; x.fillRect(px, 6, 22, 14); x.fillRect(px, h - 20, 22, 14);
  }
  for (let i = 0; i < h / 34; i++) { const py = i * 34 + 8; x.fillStyle = i % 2 ? borderB : borderC; x.fillRect(6, py, 14, 22); x.fillRect(w - 20, py, 14, 22); }
  // corner rosettes
  for (const [cx, cy] of [[62, 62], [w - 62, 62], [62, h - 62], [w - 62, h - 62]]) {
    x.fillStyle = borderB; x.beginPath(); x.arc(cx, cy, 22, 0, 6.3); x.fill();
    x.fillStyle = borderA; x.beginPath(); x.arc(cx, cy, 11, 0, 6.3); x.fill();
  }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const maxW = w - 190;
  if (sub) {
    const sz = fitText(x, title, maxW, SERIF, 196, '700');
    x.font = `700 ${sz}px ${SERIF}`; x.fillText(title, w / 2, h * 0.43);
    x.font = `600 54px ${COND}`; x.fillStyle = shade(fg, 0.08);
    spacedText(x, sub, w / 2, h * 0.73, 14);
    x.font = `500 25px ${COND}`; x.fillStyle = shade(fg, 0.3);
    spacedText(x, small, w / 2, h * 0.875, 7);
  } else {
    const sz = fitText(x, title, maxW, SERIF, 206, '700');
    x.font = `700 ${sz}px ${SERIF}`; x.fillText(title, w / 2, h * 0.52);
  }
  // aged varnish spots
  const r = mulberry32(title.length * 77 + 5);
  for (let i = 0; i < 16; i++) { const px = r() * w, py = r() * h, rad = 20 + r() * 70; const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(70,48,20,0.16)'); g.addColorStop(1, 'rgba(70,48,20,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  return c;
}
function makeMosaicTablet(title, sub, seed = 1, o = {}) {
  const art = makeTabletArt(title, sub, o);
  const c = mosaicFromArt(art, o.cell || 8, seed, { grout: '#332b20', variation: 0.075, highlight: 0.16 });
  const x = c.getContext('2d'); addGrime(x, c.width, c.height, { seed, drips: 10, blotches: 8, edges: 0.25, dripAlpha: 0.26, tint: '12,10,8' });
  return c;
}

function makeRoundel42(seed = 3) {
  const S = 512, c = mkCanvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#cdbf9d'; x.fillRect(0, 0, S, S);
  x.strokeStyle = '#1e3a5f'; x.lineWidth = 26; x.beginPath(); x.arc(S / 2, S / 2, 214, 0, 6.3); x.stroke();
  x.strokeStyle = '#b5964f'; x.lineWidth = 14; x.beginPath(); x.arc(S / 2, S / 2, 186, 0, 6.3); x.stroke();
  x.strokeStyle = '#3b6650'; x.lineWidth = 8; x.beginPath(); x.arc(S / 2, S / 2, 164, 0, 6.3); x.stroke();
  x.fillStyle = '#e0d3b2'; x.beginPath(); x.arc(S / 2, S / 2, 152, 0, 6.3); x.fill();
  // radiating mosaic petals
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2; x.save(); x.translate(S / 2 + Math.cos(a) * 198, S / 2 + Math.sin(a) * 198); x.rotate(a);
    x.fillStyle = i % 2 ? '#b5964f' : '#274b79'; x.beginPath(); x.ellipse(0, 0, 15, 8, 0, 0, 6.3); x.fill(); x.restore();
  }
  x.fillStyle = '#1f3352'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 196px ${SERIF}`; x.fillText('42', S / 2, S / 2 + 6);
  x.font = `600 30px ${COND}`; spacedText(x, 'TIMES SQUARE', S / 2, 92, 6);
  spacedText(x, '42 STREET', S / 2, S - 88, 6);
  const out = mosaicFromArt(c, 8, seed, { grout: '#2c251b', variation: 0.085, highlight: 0.16 });
  addGrime(out.getContext('2d'), out.width, out.height, { seed, drips: 5, blotches: 6, edges: 0.2, dripAlpha: 0.22 });
  return out;
}

/* ---------------------------------------------------------------------------
   Mural artworks (original homage compositions rendered as mosaic)
   --------------------------------------------------------------------------- */
function artLawrence(w = 1600, h = 560) {
  const c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(2001);
  // color field
  let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d88b3c'); g.addColorStop(0.42, '#e6b25e'); g.addColorStop(0.43, '#356b70'); g.addColorStop(1, '#1c3f4a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // sun
  x.fillStyle = '#f6d37e'; x.beginPath(); x.arc(w * 0.83, 118, 64, 0, 6.3); x.fill();
  x.fillStyle = '#f2a94b'; x.beginPath(); x.arc(w * 0.83, 118, 44, 0, 6.3); x.fill();
  // elevated train line
  x.strokeStyle = '#1c262b'; x.lineWidth = 20; x.beginPath(); x.moveTo(0, 96); x.lineTo(w, 96); x.stroke();
  x.lineWidth = 7; for (let i = 0; i < 11; i++) { const px = 40 + i * 150; x.beginPath(); x.moveTo(px, 96); x.lineTo(px - 66, 300); x.stroke(); x.beginPath(); x.moveTo(px - 44, 186); x.lineTo(px + 78, 186); x.stroke(); }
  // train
  for (let i = 0; i < 5; i++) {
    const tx = 50 + i * 232, ty = 36;
    x.fillStyle = i % 2 ? '#b9452f' : '#d6ad5f'; x.fillRect(tx, ty, 216, 74); x.strokeStyle = '#1c262b'; x.lineWidth = 6; x.strokeRect(tx, ty, 216, 74);
    x.fillStyle = '#1c262b'; x.fillRect(tx + 10, ty - 8, 196, 8);
    for (let k = 0; k < 4; k++) { x.fillStyle = '#8ec3c9'; x.fillRect(tx + 16 + k * 50, ty + 16, 32, 28); x.fillStyle = '#24201e'; x.beginPath(); x.arc(tx + 32 + k * 50, ty + 34, 9, 0, 6.3); x.fill(); }
  }
  // row houses
  const houseCols = ['#8e4029', '#a4522f', '#733526', '#b1643a', '#662f25'];
  for (let i = 0; i < 13; i++) {
    const bx = i * 128 - 20, by = 292 + (i % 3) * 14, bh = 148 - (i % 3) * 10;
    x.fillStyle = houseCols[i % houseCols.length]; x.fillRect(bx, by, 118, bh);
    x.fillStyle = '#2a1a16'; x.fillRect(bx - 4, by - 8, 126, 10);
    for (let ww = 0; ww < 3; ww++) for (let wh = 0; wh < 2; wh++) { x.fillStyle = (ww + wh + i) % 3 === 0 ? '#f3cf7d' : '#2d4d58'; x.fillRect(bx + 12 + ww * 36, by + 18 + wh * 52, 22, 34); x.strokeStyle = '#221714'; x.lineWidth = 3; x.strokeRect(bx + 12 + ww * 36, by + 18 + wh * 52, 22, 34); }
    x.fillStyle = '#1c282c'; x.fillRect(bx + 44, by + bh - 46, 28, 46);
  }
  // ground band
  x.fillStyle = '#22454b'; x.fillRect(0, 436, w, h - 436);
  x.fillStyle = '#2f5b5e'; x.fillRect(0, 436, w, 10);
  // figures
  const skins = ['#6f4228', '#8a5636', '#4f2e1e', '#b57a52', '#dfb28a', '#5b3824'];
  const coats = ['#c43b2e', '#2a5c8f', '#e0a93b', '#efe6cf', '#3c7a57', '#7d3f78', '#d4692e', '#26333c', '#b8356a', '#598bac'];
  const drawPerson = (px, base, hh, coat, skin, hat, pose = 0, accent = '#f2d07a') => {
    const bw = hh * 0.36, hy = base - hh;
    x.lineWidth = 5; x.strokeStyle = '#1d1714';
    // legs
    x.fillStyle = '#242a33'; x.fillRect(px - bw * 0.4, base - hh * 0.48, bw * 0.34, hh * 0.48); x.fillRect(px + bw * 0.06, base - hh * 0.48, bw * 0.34, hh * 0.48);
    // coat
    x.fillStyle = coat; x.beginPath(); x.moveTo(px - bw * 0.62, base - hh * 0.42); x.lineTo(px - bw * 0.52, base - hh * 0.8); x.quadraticCurveTo(px, base - hh * 0.9, px + bw * 0.52, base - hh * 0.8); x.lineTo(px + bw * 0.66, base - hh * 0.42); x.closePath(); x.fill(); x.stroke();
    // arms
    x.strokeStyle = '#1d1714'; x.lineWidth = bw * 0.26; x.strokeStyle = coat; x.lineCap = 'round';
    if (pose === 1) { x.beginPath(); x.moveTo(px + bw * 0.45, base - hh * 0.72); x.lineTo(px + bw * 1.15, base - hh * 0.95); x.stroke(); x.beginPath(); x.moveTo(px - bw * 0.45, base - hh * 0.7); x.lineTo(px - bw * 0.85, base - hh * 0.35); x.stroke(); }
    else if (pose === 2) { x.beginPath(); x.moveTo(px + bw * 0.45, base - hh * 0.72); x.lineTo(px + bw * 0.95, base - hh * 0.58); x.stroke(); x.beginPath(); x.moveTo(px - bw * 0.45, base - hh * 0.72); x.lineTo(px - bw * 0.92, base - hh * 0.56); x.stroke(); }
    else { x.beginPath(); x.moveTo(px + bw * 0.5, base - hh * 0.72); x.lineTo(px + bw * 0.64, base - hh * 0.34); x.stroke(); x.beginPath(); x.moveTo(px - bw * 0.5, base - hh * 0.72); x.lineTo(px - bw * 0.64, base - hh * 0.34); x.stroke(); }
    x.lineCap = 'butt';
    // head
    x.fillStyle = skin; x.beginPath(); x.arc(px, hy + hh * 0.11, hh * 0.092, 0, 6.3); x.fill(); x.lineWidth = 4; x.strokeStyle = '#1d1714'; x.stroke();
    // hat
    if (hat) { x.fillStyle = hat; x.beginPath(); x.ellipse(px, hy + hh * 0.055, hh * 0.13, hh * 0.035, 0, 0, 6.3); x.fill(); x.fillRect(px - hh * 0.075, hy - hh * 0.015, hh * 0.15, hh * 0.07); x.strokeRect(px - hh * 0.075, hy - hh * 0.015, hh * 0.15, hh * 0.07); }
    else { x.fillStyle = '#1d1714'; x.beginPath(); x.arc(px, hy + hh * 0.085, hh * 0.094, Math.PI, 0); x.fill(); }
    // collar accent
    x.fillStyle = accent; x.beginPath(); x.moveTo(px - bw * 0.14, base - hh * 0.8); x.lineTo(px, base - hh * 0.66); x.lineTo(px + bw * 0.14, base - hh * 0.8); x.closePath(); x.fill();
  };
  const figs = [
    [140, 536, 250, 0, 0, '#2c3e50', 1, '#f2c14e'], [290, 540, 282, 3, 2, '#c43b2e', 2, '#2d5f8a'], [430, 534, 226, 1, 4, '#1d2b36', 1, '#f2d07a'],
    [560, 542, 276, 4, 3, '#e0a93b', 2, '#b8352a'], [700, 536, 244, 6, 0, '#2a5c8f', 1, '#f5ecd2'], [820, 542, 296, 7, 5, '#efe6cf', 2, '#c43b2e'],
    [955, 536, 256, 8, 1, '#f2c14e', 1, '#8a5636'], [1085, 540, 236, 5, 4, '#26333c', 2, '#f2d07a'], [1215, 542, 280, 9, 2, '#e6b25e', 1, '#26333c'],
    [1345, 536, 246, 2, 0, '#c43b2e', 2, '#f5ecd2'], [1465, 540, 268, 0, 3, '#1d2b36', 1, '#598bac']
  ];
  for (const f of figs) drawPerson(...f);
  // trumpet player
  x.fillStyle = '#f0c14b'; x.strokeStyle = '#1d1714'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(845, 352); x.lineTo(930, 330); x.lineTo(942, 352); x.lineTo(856, 376); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(930, 330); x.lineTo(962, 312); x.lineTo(966, 338); x.lineTo(942, 352); x.closePath(); x.fill(); x.stroke();
  // kid on shoulders + little dog
  drawPerson(680, 470, 126, 6, 4, '#f2c14e', 2, '#2a5c8f');
  x.fillStyle = '#7a4a2a'; x.beginPath(); x.ellipse(1170, 512, 42, 24, 0, 0, 6.3); x.fill(); x.stroke(); x.beginPath(); x.arc(1212, 494, 20, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = '#7a4a2a'; x.fillRect(1136, 520, 10, 24); x.fillRect(1198, 520, 10, 24); x.beginPath(); x.moveTo(1128, 508); x.quadraticCurveTo(1100, 480, 1112, 468); x.lineWidth = 8; x.strokeStyle = '#7a4a2a'; x.stroke();
  // birds
  x.strokeStyle = '#1c262b'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { const bx = 240 + i * 148 + r() * 50, by = 140 + r() * 70; x.beginPath(); x.moveTo(bx - 12, by); x.quadraticCurveTo(bx - 4, by - 9, bx, by); x.quadraticCurveTo(bx + 4, by - 9, bx + 12, by); x.stroke(); }
  return c;
}

function artCave(w = 1600, h = 560) {
  const c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(2022);
  x.fillStyle = '#141c36'; x.fillRect(0, 0, w, h);
  // radiating rings
  const cxs = [w * 0.22, w * 0.56, w * 0.86];
  const ringCols = ['#f05a2a', '#f6b43a', '#e63e6d', '#29b6c9', '#f4e6c8', '#7d4fd6', '#58b85a'];
  cxs.forEach((cx, ci) => {
    for (let k = 22; k > 0; k--) { x.strokeStyle = hexA(ringCols[(k + ci) % ringCols.length], 0.85); x.lineWidth = 10 + (k % 3) * 6; x.beginPath(); x.arc(cx, 300, k * 36, 0, 6.3); x.stroke(); }
  });
  x.fillStyle = 'rgba(12,18,38,0.55)'; x.fillRect(0, 0, w, h);
  // soundsuit figures
  const suits = [
    { x: 190, base: 552, h: 420, pal: ['#e8442c', '#f6b93b', '#2a9bb5', '#f3e3c3', '#7a3fb8'] },
    { x: 500, base: 556, h: 470, pal: ['#f05a9e', '#f8d44c', '#2e6fd0', '#f4ede0', '#e64a2e'] },
    { x: 815, base: 552, h: 430, pal: ['#34b77a', '#f2b23a', '#d83a5e', '#2a3f8f', '#f7edda'] },
    { x: 1120, base: 558, h: 486, pal: ['#f26a2e', '#2fb0c4', '#f6d55c', '#b23a8e', '#f7f1e3'] },
    { x: 1425, base: 552, h: 420, pal: ['#e23b3b', '#3d7fe0', '#f5c542', '#59b85c', '#f8efe0'] }
  ];
  const dot = (x0, y0, rad, col) => { x.fillStyle = col; x.beginPath(); x.arc(x0, y0, rad, 0, 6.3); x.fill(); };
  for (const s of suits) {
    const { x: px, base, h: hh, pal } = s, top = base - hh;
    // legs with stripes
    for (const side of [-1, 1]) {
      const lx = px + side * hh * 0.085;
      for (let k = 0; k < 7; k++) { x.fillStyle = pal[k % pal.length]; x.fillRect(lx - hh * 0.045, base - hh * 0.3 + k * hh * 0.042, hh * 0.09, hh * 0.046); x.strokeStyle = '#10152a'; x.lineWidth = 3; x.strokeRect(lx - hh * 0.045, base - hh * 0.3 + k * hh * 0.042, hh * 0.09, hh * 0.046); }
      x.fillStyle = '#10152a'; x.beginPath(); x.ellipse(lx + side * hh * 0.025, base - 4, hh * 0.075, hh * 0.026, 0, 0, 6.3); x.fill();
    }
    // torso rings of petals
    const cy = top + hh * 0.45;
    for (let ring = 0; ring < 6; ring++) {
      const rr2 = hh * (0.24 - ring * 0.033), n = 16 - ring * 2, colBase = pal[ring % pal.length];
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + ring * 0.3; const fx = px + Math.cos(a) * rr2, fy = cy + Math.sin(a) * rr2 * 1.12;
        x.save(); x.translate(fx, fy); x.rotate(a); x.fillStyle = i % 3 === 0 ? pal[(ring + 2) % pal.length] : colBase;
        x.beginPath(); x.ellipse(0, 0, hh * 0.055, hh * 0.03, 0, 0, 6.3); x.fill(); x.strokeStyle = '#10152a'; x.lineWidth = 3; x.stroke(); x.restore();
      }
      if (ring === 2) { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; dot(px + Math.cos(a) * hh * 0.125, cy + Math.sin(a) * hh * 0.14, hh * 0.018, '#f6e7bd'); } }
    }
    dot(px, cy, hh * 0.07, pal[3]); dot(px, cy, hh * 0.035, '#10152a');
    // arms as dotted tentacles
    for (const side of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const t = k / 7, ax = px + side * (hh * 0.2 + t * hh * 0.2 + Math.sin(t * 5) * hh * 0.03), ay = cy + hh * 0.06 - Math.sin(t * Math.PI) * hh * 0.20 + t * hh * 0.1;
        dot(ax, ay, hh * (0.034 - t * 0.018), pal[(k + (side > 0 ? 1 : 2)) % pal.length]);
      }
    }
    // head: mask made of rings, beads, feathers
    const hy = top + hh * 0.135;
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; x.fillStyle = pal[i % pal.length]; x.save(); x.translate(px + Math.cos(a) * hh * 0.115, hy - hh * 0.03 + Math.sin(a) * hh * 0.115); x.rotate(a); x.beginPath(); x.ellipse(0, 0, hh * 0.05, hh * 0.024, 0, 0, 6.3); x.fill(); x.restore(); }
    dot(px, hy - hh * 0.03, hh * 0.085, '#f5ead2'); dot(px, hy - hh * 0.03, hh * 0.062, pal[0]); dot(px, hy - hh * 0.03, hh * 0.03, '#10152a');
    // plume
    for (let k = 0; k < 5; k++) { dot(px + (k - 2) * hh * 0.032, top + hh * 0.005 + Math.abs(k - 2) * hh * 0.016, hh * 0.02, pal[(k + 1) % pal.length]); }
  }
  // confetti circles
  for (let i = 0; i < 60; i++) { dot(r() * w, r() * h, 4 + r() * 9, hexA(ringCols[Math.floor(r() * ringCols.length)], 0.75)); }
  return c;
}

function artLichtenstein(w = 1600, h = 560) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  // blue sky + ben-day dots
  x.fillStyle = '#2f7fd0'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#7fb8ee'; for (let yy = 0; yy < h; yy += 16) for (let xx = (yy / 16 % 2) * 8; xx < w; xx += 16) { x.beginPath(); x.arc(xx, yy, 3, 0, 6.3); x.fill(); }
  // yellow burst
  x.save(); x.translate(w * 0.36, h * 0.52);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, len = i % 2 ? 760 : 600; x.fillStyle = i % 2 ? '#f7c53a' : '#f08a2c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - 0.09) * len, Math.sin(a - 0.09) * len); x.lineTo(Math.cos(a + 0.09) * len, Math.sin(a + 0.09) * len); x.closePath(); x.fill(); x.strokeStyle = '#141414'; x.lineWidth = 8; x.stroke(); }
  x.restore();
  x.fillStyle = '#f7d96b'; x.beginPath(); x.arc(w * 0.36, h * 0.52, 210, 0, 6.3); x.fill(); x.strokeStyle = '#141414'; x.lineWidth = 12; x.stroke();
  // red rocket-train
  x.save(); x.translate(w * 0.37, h * 0.53); x.rotate(-0.2);
  x.fillStyle = '#d9352c'; x.strokeStyle = '#141414'; x.lineWidth = 12;
  x.beginPath(); x.moveTo(-250, -40); x.lineTo(80, -86); x.quadraticCurveTo(220, -66, 286, 0); x.quadraticCurveTo(220, 60, 80, 74); x.lineTo(-250, 42); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#f6ecd8'; x.fillRect(-220, -26, 170, 46); x.strokeRect(-220, -26, 170, 46);
  x.fillStyle = '#1f5fa8'; for (let i = 0; i < 3; i++) { x.beginPath(); x.roundRect(-205 + i * 53, -15, 38, 26, 6); x.fill(); x.stroke(); }
  // nose cone stripes
  x.strokeStyle = '#141414'; x.lineWidth = 9; x.beginPath(); x.moveTo(120, -72); x.quadraticCurveTo(176, -30, 190, 24); x.stroke();
  // speed lines
  x.strokeStyle = '#141414'; x.lineWidth = 10; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-360, -70 + i * 36); x.lineTo(-236, -64 + i * 32); x.stroke(); }
  x.restore();
  // 42 plaque
  x.save(); x.translate(w * 0.77, h * 0.34); x.rotate(0.07);
  x.fillStyle = '#f4ecd8'; x.strokeStyle = '#141414'; x.lineWidth = 12; x.beginPath(); x.roundRect(-130, -96, 260, 192, 20); x.fill(); x.stroke();
  x.fillStyle = '#141414'; x.font = `700 150px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('42', 0, 10);
  x.restore();
  // speech bubble
  x.save(); x.translate(w * 0.72, h * 0.8);
  x.fillStyle = '#fffdf3'; x.strokeStyle = '#141414'; x.lineWidth = 12;
  x.beginPath(); x.moveTo(-290, -58); x.quadraticCurveTo(-300, -96, -250, -96); x.lineTo(250, -96); x.quadraticCurveTo(300, -96, 300, -52); x.lineTo(300, 42); x.quadraticCurveTo(300, 80, 256, 80); x.lineTo(-20, 80); x.lineTo(-86, 132); x.lineTo(-84, 80); x.lineTo(-256, 80); x.quadraticCurveTo(-300, 80, -300, 40); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#141414'; x.font = `italic 600 54px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NEXT STOP — THE FUTURE!', 0, -8);
  x.restore();
  // halftone overlay corners
  x.fillStyle = 'rgba(255,255,255,0.1)'; for (let yy = 0; yy < h; yy += 14) for (let xx = 0; xx < w; xx += 14) { x.beginPath(); x.arc(xx, yy, 1.5, 0, 6.3); x.fill(); }
  return c;
}
function makeMuralCanvas(kind) {
  if (kind === 'lawrence') {
    const out = mosaicFromArt(artLawrence(1600, 560), 9, 1001, { grout: '#241c15', variation: 0.1, highlight: 0.2 });
    addGrime(out.getContext('2d'), out.width, out.height, { seed: 71, drips: 6, blotches: 4, edges: 0.14, dripAlpha: 0.18 }); return out;
  }
  if (kind === 'cave') {
    const out = mosaicFromArt(artCave(1600, 560), 9, 1002, { grout: '#16131a', variation: 0.09, highlight: 0.28 });
    addGrime(out.getContext('2d'), out.width, out.height, { seed: 72, drips: 3, blotches: 3, edges: 0.1, dripAlpha: 0.14 }); return out;
  }
  const out = mosaicFromArt(artLichtenstein(1600, 560), 9, 1003, { grout: '#1a1712', variation: 0.08, highlight: 0.24 });
  addGrime(out.getContext('2d'), out.width, out.height, { seed: 73, drips: 4, blotches: 3, edges: 0.12, dripAlpha: 0.16 }); return out;
}

/* ---------------------------------------------------------------------------
   Posters, ads & wear
   --------------------------------------------------------------------------- */
function wearPoster(ctx, w, h, seed = 1, torn = true) {
  const r = mulberry32(seed * 53 + 7);
  // fold lines
  ctx.save();
  for (const fy of [0.33, 0.66]) { const g = ctx.createLinearGradient(0, h * fy - 6, 0, h * fy + 6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.25)'); g.addColorStop(0.55, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, h * fy - 6, w, 12); }
  const gx = ctx.createLinearGradient(w * 0.5 - 5, 0, w * 0.5 + 5, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,0.18)'); gx.addColorStop(0.55, 'rgba(255,255,255,0.13)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gx; ctx.fillRect(w * 0.5 - 5, 0, 10, h);
  ctx.restore();
  // torn corner
  if (torn) {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath();
    const corner = r() > 0.5 ? [w, h] : [0, h];
    ctx.moveTo(corner[0], corner[1]); ctx.lineTo(corner[0] + (corner[0] ? -1 : 1) * (24 + r() * 40), corner[1] - 2);
    ctx.lineTo(corner[0] + (corner[0] ? -1 : 1) * (40 + r() * 30), corner[1] - (36 + r() * 44)); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  addGrime(ctx, w, h, { seed: seed + 20, drips: 5, blotches: 5, edges: 0.42, dripAlpha: 0.28, tint: '16,12,8' });
  addNoise(ctx, w, h, 0.15, seed + 50);
  // scuffs
  for (let i = 0; i < 10; i++) { ctx.strokeStyle = `rgba(240,230,210,${0.05 + r() * 0.1})`; ctx.lineWidth = 1 + r() * 3; ctx.beginPath(); const x0 = r() * w, y0 = r() * h; ctx.moveTo(x0, y0); ctx.lineTo(x0 + (r() - 0.5) * 120, y0 + (r() - 0.5) * 60); ctx.stroke(); }
  // frame shadow vignette
  const vg = ctx.createLinearGradient(0, 0, 0, h); vg.addColorStop(0, 'rgba(0,0,0,0.22)'); vg.addColorStop(0.08, 'rgba(0,0,0,0)'); vg.addColorStop(0.9, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.3)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}

function makeAdPoster(kind, W = 600, H = 880) {
  const c = mkCanvas(W, H), x = c.getContext('2d'), w = W, h = H;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 0) { // MIDNIGHT CABARET
    x.fillStyle = '#0e0b0c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) { x.strokeStyle = hexA(i % 2 ? '#c99a4a' : '#7a2a24', 0.45); x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 330); x.lineTo(w / 2 + Math.cos(Math.PI + i / 19 * Math.PI) * 900, 330 + Math.sin(Math.PI + i / 19 * Math.PI) * 900); x.stroke(); }
    x.fillStyle = '#1a0d12'; x.beginPath(); x.arc(w / 2, 330, 150, 0, 6.3); x.fill();
    x.strokeStyle = '#d9ad5c'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, 330, 150, 0, 6.3); x.stroke();
    // silhouette dancer
    x.fillStyle = '#e9c88a'; x.beginPath(); x.arc(w / 2 + 8, 278, 26, 0, 6.3); x.fill();
    x.strokeStyle = '#e9c88a'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(w / 2 + 4, 310); x.lineTo(w / 2 - 26, 392); x.lineTo(w / 2 + 40, 440); x.stroke(); x.beginPath(); x.moveTo(w / 2 + 2, 318); x.lineTo(w / 2 + 70, 288); x.lineTo(w / 2 + 104, 310); x.stroke(); x.beginPath(); x.moveTo(w / 2 - 8, 340); x.lineTo(w / 2 - 82, 286); x.stroke(); x.lineCap = 'butt';
    x.fillStyle = '#d9ad5c'; x.font = `500 28px ${MONO}`; spacedText(x, 'LIVE ON 42ND STREET', w / 2, 86, 5);
    x.fillStyle = '#f1d9a8'; x.font = `700 112px ${SERIF}`; x.fillText('MIDNIGHT', w / 2, 560); x.fillStyle = '#d95a3a'; x.fillText('CABARET', w / 2, 668);
    x.fillStyle = '#d9ad5c'; x.fillRect(90, 724, w - 180, 2); x.font = `600 34px ${COND}`; spacedText(x, 'EVERY NIGHT · 11:30 PM · 42 ST & BROADWAY', w / 2, 766, 2);
    x.font = `400 22px ${MONO}`; x.fillStyle = '#9c8a6c'; x.fillText('TICKETS AT THE DOOR · NO PHOTOGRAPHY', w / 2, 812);
  } else if (kind === 1) { // coffee
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#efe4cf'); g.addColorStop(1, '#d8c4a2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#3b2418'; x.beginPath(); x.arc(w / 2, 392, 178, 0, 6.3); x.fill();
    x.fillStyle = '#f1e2c8'; x.beginPath(); x.arc(w / 2, 392, 152, 0, 6.3); x.fill();
    x.fillStyle = '#4a2a18'; x.beginPath(); x.ellipse(w / 2, 398, 102, 82, 0, 0, 6.3); x.fill();
    x.fillStyle = '#c98d52'; x.beginPath(); x.ellipse(w / 2 - 22, 374, 58, 34, -0.3, 0, 6.3); x.fill();
    x.strokeStyle = '#3b2418'; x.lineWidth = 22; x.beginPath(); x.arc(w / 2 + 122, 398, 46, -1.2, 1.2); x.stroke();
    x.strokeStyle = 'rgba(59,36,24,0.55)'; x.lineWidth = 10; x.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(w / 2 + i * 42, 282); x.bezierCurveTo(w / 2 + i * 42 - 30, 244, w / 2 + i * 42 + 28, 224, w / 2 + i * 42, 188); x.stroke(); } x.lineCap = 'butt';
    x.fillStyle = '#2c1a10'; x.font = `700 74px ${SERIF}`; x.fillText('Baker & Co.', w / 2, 92);
    x.font = `500 23px ${MONO}`; spacedText(x, 'COFFEE · EST. 1912', w / 2, 148, 5);
    x.font = `700 96px ${COND}`; x.fillStyle = '#3b2418'; spacedText(x, 'OPEN ALL NIGHT', w / 2, 640, 2);
    x.fillStyle = '#7c2d1c'; x.fillRect(120, 700, w - 240, 4);
    x.font = `500 27px ${MONO}`; x.fillStyle = '#4a3020'; x.fillText('42ND & 7TH AVE · HOT CUP $1.75', w / 2, 752); x.font = `400 21px ${MONO}`; x.fillStyle = '#7d644c'; x.fillText('A little warmth before the last local.', w / 2, 800);
  } else if (kind === 2) { // musical
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1a33'); g.addColorStop(0.6, '#152c4f'); g.addColorStop(1, '#070b15'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(255,224,160,${0.05 + i * 0.015})`; x.beginPath(); x.moveTo(w * 0.2 + i * 90, 0); x.lineTo(w * 0.05 + i * 140, 560); x.lineTo(w * 0.32 + i * 140, 560); x.closePath(); x.fill(); }
    x.fillStyle = '#f2c078'; x.font = `500 25px ${MONO}`; spacedText(x, 'A NEW MUSICAL', w / 2, 96, 8);
    x.fillStyle = '#f7e7c6'; x.font = `700 148px ${SERIF}`; x.fillText('LAST', w / 2, 214); x.fillStyle = '#f2a65a'; x.fillText('LOCAL', w / 2, 344);
    x.fillStyle = '#e8e1d2'; x.font = `500 34px ${COND}`; spacedText(x, 'THE CITY IS THE STAGE. THE NIGHT IS THE TICKET.', w / 2, 424, 3);
    // two figures silhouette in train door light
    x.fillStyle = '#f2c078'; x.fillRect(w / 2 - 120, 492, 240, 244);
    x.fillStyle = '#0c1322'; x.fillRect(w / 2 - 8, 492, 16, 244);
    x.fillStyle = '#0c1322'; x.beginPath(); x.arc(w / 2 - 62, 584, 26, 0, 6.3); x.fill(); x.beginPath(); x.roundRect(w / 2 - 96, 612, 68, 110, 16); x.fill(); x.beginPath(); x.arc(w / 2 + 64, 574, 24, 0, 6.3); x.fill(); x.beginPath(); x.roundRect(w / 2 + 30, 600, 68, 124, 16); x.fill();
    x.fillStyle = '#a9b6cc'; x.font = `500 24px ${MONO}`; x.fillText('ALBERT THEATRE · 42ND STREET · 8:00 PM', w / 2, 792); x.fillStyle = '#6f7d95'; x.font = `400 20px ${MONO}`; x.fillText('“YOU WILL MISS YOUR TRAIN.” — THE MIDTOWN LEDGER', w / 2, 834);
  } else if (kind === 3) { // NY in 48 hours
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f06b3a'); g.addColorStop(0.55, '#f2a65a'); g.addColorStop(1, '#1b6a7a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f7d9a8'; x.beginPath(); x.arc(w * 0.74, 160, 96, 0, 6.3); x.fill();
    x.fillStyle = '#173a47';
    const bl = [[40, 470, 80, 240], [130, 400, 70, 310], [210, 450, 96, 260], [316, 330, 84, 380], [410, 420, 70, 290], [490, 360, 86, 350]]; bl.forEach(([bx, by, bwd, bh]) => { x.fillRect(bx, by, bwd, bh); for (let yy = by + 18; yy < by + bh - 14; yy += 34) for (let xx = bx + 12; xx < bx + bwd - 12; xx += 24) { x.fillStyle = (Math.round(xx + yy) % 3 === 0) ? '#f2c078' : '#24505e'; x.fillRect(xx, yy, 10, 14); } x.fillStyle = '#173a47'; });
    x.fillStyle = '#102c37'; x.beginPath(); x.moveTo(378, 330); x.lineTo(420, 200); x.lineTo(432, 200); x.lineTo(460, 330); x.closePath(); x.fill(); x.fillRect(421, 160, 6, 60);
    x.fillStyle = '#f7efe0'; x.font = `700 200px ${COND}`; x.fillText('NEW YORK', w / 2, 118); x.font = `700 104px ${COND}`; x.fillStyle = '#102c37'; x.fillText('IN 48 HOURS', w / 2, 240);
    x.save(); x.translate(w / 2, 640); x.rotate(-0.05); x.fillStyle = '#f7d046'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, rad = i % 2 ? 92 : 112; const px = Math.cos(a) * rad, py = Math.sin(a) * rad; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill(); x.fillStyle = '#102c37'; x.font = `700 44px ${COND}`; x.fillText('SEE IT ALL', 0, -6); x.font = `500 24px ${MONO}`; x.fillText('FROM $2.90', 0, 36); x.restore();
    x.fillStyle = '#f7efe0'; x.font = `500 26px ${MONO}`; x.fillText('5 BOROUGHS · 472 STATIONS · ONE CITY', w / 2, 820);
  } else if (kind === 4) { // night classes
    x.fillStyle = '#0d2f66'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 1; x.beginPath(); x.moveTo(i * 46, 0); x.lineTo(i * 46, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 66); x.lineTo(w, i * 66); x.stroke(); }
    x.fillStyle = '#f4f1e8'; x.font = `700 92px ${SERIF}`; x.fillText('CITY', w / 2, 150); x.font = `700 146px ${COND}`; x.fillText('UNIVERSITY', w / 2, 256);
    x.fillStyle = '#f2c078'; x.fillRect(70, 332, w - 140, 5);
    x.fillStyle = '#f4f1e8'; x.font = `600 82px ${COND}`; x.fillText('NIGHT CLASSES', w / 2, 420);
    x.font = `500 30px ${MONO}`; spacedText(x, 'SPRING TERM · 6–10 PM', w / 2, 492, 5);
    x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(72, 550, w - 144, 160);
    x.fillStyle = '#cfe1ff'; x.font = `500 30px ${MONO}`; x.fillText('WRITING · ACCOUNTING', w / 2, 608); x.fillText('FILM · DATA · HISTORY', w / 2, 654);
    x.fillStyle = '#f2c078'; x.font = `600 34px ${COND}`; x.fillText('FINISH WHAT THE CITY STARTED.', w / 2, 778); x.fillStyle = '#9fb6dc'; x.font = `400 22px ${MONO}`; x.fillText('42 ST & 7 AVE · ROOM 204', w / 2, 830);
  } else { // stand clear PSA
    x.fillStyle = '#f0ece2'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#111'; x.fillRect(0, 0, w, 82); x.fillStyle = '#f0ece2'; x.font = `600 27px ${COND}`; spacedText(x, 'MTA · NEW YORK CITY TRANSIT', w / 2, 42, 5);
    x.fillStyle = '#111'; x.fillRect(w / 2 - 150, 130, 300, 360); x.fillStyle = '#f0ece2'; x.fillRect(w / 2 - 12, 130, 24, 360); x.fillStyle = '#c63a2e'; x.fillRect(w / 2 - 8, 300, 16, 80);
    x.fillStyle = '#111'; x.font = `700 104px ${COND}`; x.fillText('STAND CLEAR', w / 2, 590); x.fillStyle = '#c63a2e'; x.fillText('OF THE CLOSING DOORS', w / 2, 680);
    x.fillStyle = '#333'; x.font = `400 25px ${MONO}`; x.fillText('Let them close. There is another train.', w / 2, 756);
    ['1', '2', '3', '7'].forEach((b, i) => { x.fillStyle = i === 3 ? '#B933AD' : '#EE352E'; x.beginPath(); x.arc(160 + i * 54, 820, 22, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.font = `700 28px ${COND}`; x.fillText(b, 160 + i * 54, 822); });
    x.fillStyle = '#555'; x.font = `400 20px ${MONO}`; x.fillText('Courtesy counts underground.', 400, 824);
  }
  wearPoster(x, w, h, kind + 1, kind !== 5);
  return c;
}

function makeBillboard(kind, W = 1024, H = 560) {
  const c = mkCanvas(W, H), x = c.getContext('2d'), w = W, h = H; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 0) { // city never sleeps
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070d1c'); g.addColorStop(1, '#13294a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f6e8c8'; x.beginPath(); x.arc(w * 0.82, 140, 72, 0, 6.3); x.fill(); x.fillStyle = '#13294a'; x.beginPath(); x.arc(w * 0.79, 128, 62, 0, 6.3); x.fill();
    for (let i = 0; i < 80; i++) { const px = (i * 137.5) % w, py = (i * 91.3) % 320; x.fillStyle = `rgba(255,240,210,${0.25 + (i % 5) * 0.12})`; x.fillRect(px, py, 2.5, 2.5); }
    x.fillStyle = '#0b1428'; for (let i = 0; i < 14; i++) { const bw = 54 + (i * 37) % 60, bh = 90 + (i * 83) % 190; x.fillRect(i * 76 - 8, h - bh - 70, bw, bh); for (let k = 0; k < 6; k++) { x.fillStyle = (i + k) % 3 === 0 ? '#f2c078' : '#243d66'; x.fillRect(i * 76 + 2 + (k % 3) * 16, h - bh - 58 + Math.floor(k / 3) * 26, 8, 12); } x.fillStyle = '#0b1428'; }
    x.fillStyle = '#f6e8c8'; x.font = `italic 600 108px ${SERIF}`; x.fillText('The city never sleeps.', w / 2, 210); x.fillStyle = '#f2c078'; x.font = `600 58px ${COND}`; spacedText(x, 'BUT THE LAST LOCAL WAITS FOR NO ONE.', w / 2, 330, 3);
    x.fillStyle = '#f6e8c8'; x.font = `500 25px ${MONO}`; x.fillText('SERVICE EVERY 8 MINUTES · 24 HOURS', w / 2, 418); x.fillStyle = '#f2c078'; x.fillRect(w / 2 - 180, 452, 360, 3);
    x.fillStyle = '#bcd0ea'; x.font = `500 24px ${MONO}`; x.fillText('MTA · GO YOUR OWN WAY', w / 2, 494);
  } else if (kind === 1) { // cabaret
    x.fillStyle = '#130b0d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) { x.strokeStyle = hexA(i % 2 ? '#d1a252' : '#8c2f26', 0.55); x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h * 0.58); x.lineTo(w / 2 + Math.cos(Math.PI + i / 23 * Math.PI) * 900, h * 0.58 + Math.sin(Math.PI + i / 23 * Math.PI) * 900); x.stroke(); }
    x.fillStyle = '#f2d6a0'; x.font = `700 178px ${SERIF}`; x.fillText('MIDNIGHT', w / 2, 186); x.fillStyle = '#de5d3a'; x.fillText('CABARET', w / 2, 342);
    x.fillStyle = '#f2d6a0'; x.font = `500 30px ${MONO}`; spacedText(x, 'LIVE ON 42ND STREET · EVERY NIGHT · 11:30 PM', w / 2, 458, 3); x.fillStyle = '#c9a25a'; x.font = `500 24px ${MONO}`; x.fillText('ONE NIGHT ONLY — EVERY NIGHT', w / 2, 512);
  } else if (kind === 2) { // NYE
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#160b30'); g.addColorStop(1, '#3d1358'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cols = ['#f2c078', '#ee5d45', '#4aa8e0', '#f6e8c8', '#c06be0', '#54c48a'];
    for (let i = 0; i < 110; i++) { x.save(); x.translate((i * 173.3) % w, (i * 97.7) % h); x.rotate(i + 0.3); x.fillStyle = cols[i % cols.length]; x.fillRect(-8, -4, 16, 8); x.restore(); }
    x.fillStyle = '#0a0618'; x.beginPath(); x.roundRect(w / 2 - 260, 60, 520, 440, 24); x.fill(); x.strokeStyle = '#f2c078'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#f6e8c8'; x.font = `700 130px ${SERIF}`; x.fillText('NEW YEAR’S', w / 2, 172); x.fillStyle = '#f2c078'; x.font = `700 176px ${COND}`; x.fillText('EVENING', w / 2, 302); x.fillStyle = '#f6e8c8'; x.font = `600 46px ${COND}`; spacedText(x, 'ONE TIMES SQUARE · DECEMBER 31', w / 2, 388, 3);
    x.fillStyle = '#f2c078'; x.beginPath(); x.arc(w / 2, 448, 26, 0, 6.3); x.fill();
  } else { // new musical/show
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b3a48'); g.addColorStop(1, '#06141d'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(242,192,120,0.16)'; x.beginPath(); x.arc(w * 0.78, h * 0.45, 240, 0, 6.3); x.fill();
    x.fillStyle = '#f2c078'; x.font = `500 25px ${MONO}`; x.fillText('BROADWAY’S NEW LATE-NIGHT MUSICAL', w / 2, 76);
    x.fillStyle = '#f7e7c6'; x.font = `700 148px ${SERIF}`; x.fillText('LAST LOCAL', w / 2, 246); x.fillStyle = '#f2a65a'; x.font = `600 64px ${COND}`; spacedText(x, 'THE NIGHT TRAIN IS WAITING FOR YOU', w / 2, 370, 4);
    x.fillStyle = '#e9dfcb'; x.beginPath(); x.roundRect(w / 2 - 290, 418, 580, 70, 3); x.fill(); x.fillStyle = '#14100c'; x.font = `600 27px ${MONO}`; x.fillText('TICKETS AT THE ALBERT THEATRE · 42 ST', w / 2, 454);
  }
  addGrime(x, w, h, { seed: kind + 44, drips: 4, blotches: 4, edges: 0.2, dripAlpha: 0.2 }); addNoise(x, w, h, 0.14, kind + 54);
  return c;
}

/* newspapers & magazine covers */
function makeNewspaper(kind = 0, W = 512, H = 680) {
  const c = mkCanvas(W, H), x = c.getContext('2d'), w = W, h = H, r = mulberry32(700 + kind);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 0) {
    x.fillStyle = '#e9e2d2'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#161411'; x.font = `700 66px ${SERIF}`; x.fillText('The Midtown Ledger', w / 2, 58);
    x.fillRect(30, 94, w - 60, 3); x.fillRect(30, 102, w - 60, 1);
    x.font = `500 17px ${MONO}`; x.fillText('LATE EDITION · TUESDAY, NOVEMBER 17 · 75¢', w / 2, 122);
    x.fillRect(30, 136, w - 60, 1);
    x.font = `700 62px ${COND}`; x.fillText('CITY THAT NEVER SLEEPS', w / 2, 186); x.fillText('FINALLY YAWNED', w / 2, 240);
    x.font = `italic 500 24px ${SERIF}`; x.fillText('Rain empties midtown; last locals run on time', w / 2, 286);
    x.fillStyle = '#8a857c'; x.fillRect(40, 316, w - 80, 170);
    x.fillStyle = '#2a2c30'; x.fillRect(40, 316, w - 80, 170); x.fillStyle = '#4a4e55'; for (let i = 0; i < 6; i++) x.fillRect(60 + i * 60, 350 + (i % 3) * 22, 44, 100);
    x.fillStyle = '#d9c27a'; x.fillRect(100, 336, 60, 34); x.fillRect(320, 338, 90, 26);
    for (let col = 0; col < 4; col++) { x.fillStyle = '#4d4941'; for (let i = 0; i < 24; i++) { const lw = 70 + r() * 38; x.fillRect(40 + col * 111, 510 + i * 6.2, Math.max(20, lw - r() * 50), 2.2); } }
    x.fillStyle = '#9b2f24'; x.font = `700 26px ${COND}`; x.fillText('SUBWAY', 70, 502); x.fillStyle = '#161411'; x.font = `500 12px ${MONO}`; x.fillText('SERVICE', 130, 504);
  } else if (kind === 1) {
    x.fillStyle = '#ece7dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4382b'; x.fillRect(0, 0, w, 150);
    x.fillStyle = '#fff'; x.font = `700 106px ${COND}`; x.fillText('METRO', w / 2, 78); x.fillStyle = '#1b1b1b'; x.font = `500 17px ${MONO}`; x.fillText('FREE · TUESDAY · NEW YORK', w / 2, 168);
    x.font = `700 54px ${COND}`; x.fillText('THE 11:47 TO EVERYWHERE', w / 2, 232); x.fillStyle = '#555'; x.font = `italic 500 24px ${SERIF}`; x.fillText('Twelve strangers, one last train home', w / 2, 278);
    x.fillStyle = '#b9b4aa'; x.fillRect(50, 310, w - 100, 210); x.fillStyle = '#3a3b3d'; x.fillRect(140, 360, 80, 160); x.fillStyle = '#6b6e72'; x.fillRect(220, 380, 160, 140);
    for (let col = 0; col < 3; col++) for (let i = 0; i < 18; i++) { x.fillStyle = '#66625a'; x.fillRect(48 + col * 146, 544 + i * 6.2, 90 + r() * 30, 2.2); }
  } else {
    // magazine-style cover
    x.fillStyle = '#f2c078'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b2d4b'; x.fillRect(0, 0, w, 110);
    x.fillStyle = '#f6f0e4'; x.font = `700 74px ${COND}`; x.fillText('THE NEW YORKER', w / 2, 62);
    x.fillStyle = '#ee352e'; x.beginPath(); x.arc(w / 2, 330, 150, 0, 6.3); x.fill(); x.fillStyle = '#f6f0e4'; x.font = `700 186px ${COND}`; x.fillText('42', w / 2, 338);
    x.fillStyle = '#1b2d4b'; x.font = `500 25px ${MONO}`; x.fillText('THE UNDERGROUND ISSUE', w / 2, 548); x.font = `italic 500 34px ${SERIF}`; x.fillText('Stories from the last local', w / 2, 606);
  }
  addGrime(x, w, h, { seed: 90 + kind, drips: 2, blotches: 5, edges: 0.35, dripAlpha: 0.25 });
  return c;
}

function makeMagazine(kind = 0, W = 200, H = 270) {
  const c = mkCanvas(W, H), x = c.getContext('2d'), w = W, h = H;
  const cols = [['#c4352b', '#f6ecd2', 'TIME'], ['#163b67', '#f2c078', 'CITY'], ['#e7a12c', '#1b1b1b', 'BEAT'], ['#1d5c4a', '#f6ecd2', 'PARK'], ['#e9e3d6', '#c4352b', 'THE WEEK'], ['#472a65', '#f2c078', 'STAGE']];
  const [bg, fg, title] = cols[kind % cols.length];
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.font = `700 ${title.length > 5 ? 48 : 62}px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(title, w / 2, 48);
  x.fillStyle = hexA('#ffffff', 0.18); x.beginPath(); x.arc(w / 2, 160, 60, 0, 6.3); x.fill();
  x.fillStyle = fg; x.beginPath(); x.roundRect(w / 2 - 32, 108, 64, 104, 10); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(w / 2, 144, 18, 0, 6.3); x.fill();
  x.fillStyle = fg; x.font = `600 15px ${MONO}`; x.fillText(['THE LAST LOCAL', 'AFTER DARK', 'JAZZ AT 42', 'NIGHT BLOOM', 'THE UNDERGROUND', 'CURTAIN UP'][kind % 6], w / 2, 240);
  addGrime(x, w, h, { seed: 30 + kind, drips: 0, blotches: 2, edges: 0.25, dripAlpha: 0.15 });
  return c;
}

/* ---------------------------------------------------------------------------
   Route maps, strip map, kiosk board, TVM face
   --------------------------------------------------------------------------- */
function drawBullet(ctx, x, y, r, label, bg, fg = '#ffffff') {
  ctx.save(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(r * 1.26)}px ${COND}`; ctx.fillText(label, x, y + r * 0.05); ctx.restore();
}
const BULLET = { '1': ['#EE352E', '#fff'], '2': ['#EE352E', '#fff'], '3': ['#EE352E', '#fff'], '7': ['#B933AD', '#fff'], 'N': ['#FCCC0A', '#111'], 'Q': ['#FCCC0A', '#111'], 'R': ['#FCCC0A', '#111'], 'W': ['#FCCC0A', '#111'], 'S': ['#808183', '#fff'], 'A': ['#0039A6', '#fff'], 'C': ['#0039A6', '#fff'], 'E': ['#0039A6', '#fff'], 'B': ['#FF6319', '#fff'], 'D': ['#FF6319', '#fff'], 'F': ['#FF6319', '#fff'], 'M': ['#FF6319', '#fff'], '4': ['#00933C', '#fff'], '5': ['#00933C', '#fff'], '6': ['#00933C', '#fff'], 'L': ['#A7A9AC', '#111'], 'G': ['#6CBE45', '#fff'] };
function bullet(ctx, x, y, r, label) { const b = BULLET[label] || ['#666', '#fff']; drawBullet(ctx, x, y, r, label, b[0], b[1]); }

function makeStripMap(W = 2048, H = 230) {
  const c = mkCanvas(W, H), x = c.getContext('2d'); x.fillStyle = '#f3f0e8'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#181818'; x.font = `700 30px ${COND}`; x.fillText('2 · 7 AVENUE EXPRESS', 36, 40);
  bullet(x, 330, 32, 18, '2'); bullet(x, 374, 32, 18, '3'); bullet(x, 418, 32, 18, '1');
  x.font = `600 22px ${COND}`; x.fillStyle = '#333'; x.fillText('UPTOWN & THE BRONX  ·  WAKEFIELD–241 ST', 450, 40);
  x.fillStyle = '#444'; x.font = `500 15px ${MONO}`; x.textAlign = 'right'; x.fillText('BRONX → MANHATTAN → BROOKLYN', W - 36, 40);
  const st = ['241 St', 'Nereid Av', '233 St', '225 St', '219 St', 'Gun Hill Rd', 'Burke Av', 'Allerton Av', 'Pelham Pkwy', 'Bronx Park E', 'E 180 St', 'West Farms', '174 St', 'Freeman St', 'Simpson St', 'Intervale Av', 'Prospect Av', 'Jackson Av', '3 Av–149 St', '149 St–GC', '135 St', '125 St', '116 St', '110 St', '103 St', '96 St', '86 St', '79 St', '72 St', '66 St–LC', '59 St–CC', '50 St', 'TIMES SQ–42 ST', '34 St–Penn', '28 St', '23 St', '18 St', '14 St', 'Christopher St', 'Houston St', 'Canal St', 'Franklin St', 'Chambers St', 'Park Pl', 'Fulton St', 'Wall St', 'Clark St', 'Borough Hall', 'Hoyt St', 'Nevins St', 'Atlantic Av', 'Bergen St', 'Grand Army Plaza', 'Eastern Pkwy', 'Franklin Av', 'President St', 'Sterling St', 'Winthrop St', 'Church Av', 'Beverly Rd', 'Newkirk Av', 'Flatbush Av', 'New Lots Av'];
  const y = 128, x0 = 70, x1 = W - 70, n = st.length;
  x.strokeStyle = '#EE352E'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
  x.strokeStyle = '#B933AD'; x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y + 20); x.lineTo(x0 + (x1 - x0) * 0.44, y + 20); x.stroke();
  for (let i = 0; i < n; i++) {
    const px = x0 + (x1 - x0) * i / (n - 1), hl = st[i].startsWith('TIMES SQ');
    x.fillStyle = '#fff'; x.beginPath(); x.arc(px, y, hl ? 12 : 6, 0, 6.3); x.fill(); x.strokeStyle = hl ? '#111' : '#EE352E'; x.lineWidth = hl ? 5 : 3; x.stroke();
    if (hl) { x.fillStyle = '#EE352E'; x.beginPath(); x.arc(px, y, 5, 0, 6.3); x.fill(); x.fillStyle = '#111'; x.font = `700 20px ${COND}`; x.textAlign = 'center'; x.fillText('YOU ARE HERE', px, y - 32); }
    x.save(); x.translate(px, y + 34); x.rotate(-0.62); x.fillStyle = hl ? '#111' : '#555'; x.font = `${hl ? '700' : '500'} ${hl ? 15 : 13}px ${SANS}`; x.textAlign = 'left'; x.fillText(st[i], 0, 0); x.restore();
  }
  x.fillStyle = '#999'; x.font = `500 12px ${MONO}`; x.fillText('R142 · CAR 6366 · AUTOMATIC ANNOUNCEMENTS', 36, H - 14);
  return c;
}

function makeRouteMapBoard(W = 1536, H = 980) {
  const c = mkCanvas(W, H), x = c.getContext('2d'), r = mulberry32(404);
  x.fillStyle = '#f2efe6'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#111'; x.fillRect(0, 0, W, 116);
  x.fillStyle = '#f6f1e5'; x.font = `700 62px ${COND}`; x.fillText('Subway Map · Manhattan', 42, 54);
  x.font = `500 22px ${MONO}`; x.fillStyle = '#f2c078'; x.fillText('MTA NEW YORK CITY TRANSIT · LATE NIGHT SERVICE', 44, 90);
  // river bands
  x.fillStyle = '#b9d0dc'; x.fillRect(0, 148, 250, H - 170); x.fillRect(W - 260, 148, 260, H - 170);
  // land
  x.fillStyle = '#e9e4d8'; x.fillRect(260, 130, W - 540, H - 140);
  // central park
  x.fillStyle = '#bfd6ac'; x.fillRect(W * 0.46, 150, 170, 260);
  // BROADWAY lines (yellow) N Q R W
  const drawLine = (pts, col, lw = 16) => { x.strokeStyle = '#111'; x.lineWidth = lw + 8; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
  drawLine([[W * 0.56, 170], [W * 0.56, 420], [W * 0.52, 520], [W * 0.54, 900]], '#FCCC0A', 16);
  // 7 purple across
  drawLine([[250, 560], [W * 0.52, 560], [W - 250, 540]], '#B933AD', 16);
  // 8th ave blue
  drawLine([[W * 0.32, 160], [W * 0.32, 430], [W * 0.44, 500], [W * 0.44, 900]], '#0039A6', 14);
  // red 1 2 3
  drawLine([[W * 0.5, 162], [W * 0.5, 450], [W * 0.48, 560], [W * 0.47, 630], [W * 0.47, 910]], '#EE352E', 16);
  // 6 green
  drawLine([[W * 0.7, 160], [W * 0.7, 430], [W * 0.66, 560], [W * 0.67, 900]], '#00933C', 14);
  // grey shuttle
  drawLine([[W * 0.48, 560], [W * 0.7, 560]], '#808183', 10);
  const station = (px, py, name, side = 'right', bold = false) => {
    x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, bold ? 13 : 8, 0, 6.3); x.fill(); x.strokeStyle = '#111'; x.lineWidth = bold ? 6 : 3.5; x.stroke();
    x.fillStyle = '#111'; x.font = `${bold ? '700' : '500'} ${bold ? 27 : 21}px ${SANS}`; x.textAlign = side === 'right' ? 'left' : 'right'; x.fillText(name, px + (side === 'right' ? 20 : -20), py + 7);
  };
  station(W * 0.5, 190, '96 St', 'right'); station(W * 0.5, 250, '86 St', 'left'); station(W * 0.5, 310, '79 St', 'right'); station(W * 0.5, 370, '72 St', 'left');
  station(W * 0.5, 450, '59 St–Columbus Circle', 'right');
  station(W * 0.48, 560, 'TIMES SQ–42 ST', 'left', true); station(W * 0.48, 560, '', 'right', true);
  station(W * 0.47, 630, '34 St–Penn Station', 'left'); station(W * 0.47, 700, '28 St', 'right'); station(W * 0.47, 742, '23 St', 'right'); station(W * 0.47, 788, '14 St', 'left'); station(W * 0.47, 838, 'Chambers St', 'right'); station(W * 0.47, 880, 'Wall St', 'left');
  station(W * 0.56, 630, '34 St–Herald Sq', 'right'); station(W * 0.54, 760, '14 St–Union Sq', 'left'); station(W * 0.32, 500, '42 St–Port Authority', 'left'); station(W * 0.7, 560, 'Grand Central–42 St', 'right'); station(W * 0.7, 430, '51 St', 'right'); station(W * 0.7, 760, '14 St–Union Sq', 'right');
  // Our station callout
  x.strokeStyle = '#c4382b'; x.lineWidth = 5; x.beginPath(); x.arc(W * 0.485, 560, 46, 0, 6.3); x.stroke();
  x.fillStyle = '#c4382b'; x.beginPath(); x.roundRect(W * 0.40, 500, 250, 42, 4); x.fill(); x.fillStyle = '#fff'; x.font = `700 27px ${COND}`; x.textAlign = 'center'; x.fillText('YOU ARE HERE · 42 ST', W * 0.40 + 125, 528);
  // labels & bullets
  x.textAlign = 'left'; x.font = `700 30px ${COND}`; x.fillStyle = '#111'; x.fillText('MANHATTAN', 20, 190); x.fillStyle = '#48697b'; x.fillText('HUDSON RIVER', 20, 222); x.save(); x.translate(W - 140, 190); x.fillStyle = '#111'; x.fillText('EAST RIVER', 0, 0); x.restore();
  const rows = [['1', '2', '3', '7 Av Express · Local late nights'], ['7', 'Flushing Local · Hudson Yards ↔ Flushing–Main St'], ['N', 'Q', 'R', 'W', 'Broadway Express · Local'], ['S', '42 St Shuttle · Times Sq ↔ Grand Central'], ['A', 'C', 'E', '8 Av Line · 42 St–Port Authority (in-system transfer)'], ['L', '14 St–Canarsie Local']];
  let ly = 168; x.textAlign = 'left'; x.font = `500 22px ${SANS}`;
  rows.forEach((row, i) => { let bx = 280; row.slice(0, -1).forEach(b => { bullet(x, bx, ly, 17, b); bx += 40; }); x.fillStyle = '#222'; x.font = `500 21px ${SANS}`; x.fillText(row[row.length - 1], bx + 6, ly + 7); ly += 38; });
  x.fillStyle = '#777'; x.font = `400 16px ${MONO}`; x.fillText('Schematic diagram — not to scale. Service subject to change. © MTA', 42, H - 26);
  addGrime(x, W, H, { seed: 404, drips: 4, blotches: 6, edges: 0.14, dripAlpha: 0.14 });
  return c;
}

const KIOSK_ITEMS = [
  { id: 'coffee', name: 'Hot Coffee', zh: '现磨热咖啡', price: 1.75, ico: 'CF', desc: '12 oz · 现煮美式，加奶另说' },
  { id: 'pretzel', name: 'Soft Pretzel', zh: '纽约碱水结', price: 3.5, ico: 'PR', desc: '粗盐 · 芥末酱自取 · 刚出炉' },
  { id: 'pretzel', name: 'Soft Pretzel', zh: '纽约碱水结', price: 3.5, ico: 'PR', desc: '粗盐 · 芥末酱自取 · 刚出炉' },
  { id: 'water', name: 'Bottled Water', zh: '瓶装水', price: 2.0, ico: 'H2O', desc: '500 ml · 冰镇' },
  { id: 'times', name: 'The New York Times', zh: '纽约时报', price: 2.5, ico: 'NYT', desc: 'Late edition · 今日纸本' },
  { id: 'nuts', name: 'Mixed Nuts', zh: '混合坚果', price: 2.25, ico: 'MX', desc: '烤盐味 · 60 g' },
  { id: 'keychain', name: 'MTA Keychain', zh: '地铁线路钥匙扣', price: 4.5, ico: 'MTA', desc: '黄铜 · 42 St 纪念款' },
];
const SHOP_STOCK = [
  { id: 'coffee', qty: 1 }, { id: 'pretzel', qty: 2 }, { id: 'water', qty: 3 }, { id: 'times', qty: 2 }, { id: 'nuts', qty: 2 }, { id: 'keychain', qty: 1 },
];
const SHOP_META = {
  coffee: { ico: 'CF', name: 'Hot Coffee', zh: '现磨热咖啡', price: 1.75, desc: '12 oz · 现煮美式，捧在手里刚好暖' },
  pretzel: { ico: 'PR', name: 'Soft Pretzel', zh: '纽约碱水结', price: 3.5, desc: '粗盐 · 芥末酱自取 · 玻璃柜里刚出炉' },
  water: { ico: 'H2O', name: 'Bottled Water', zh: '瓶装水', price: 2.0, desc: '500 ml · 冰镇' },
  times: { ico: 'NYT', name: 'The New York Times', zh: '纽约时报', price: 2.5, desc: 'Late edition · 今日纸本' },
  nuts: { ico: 'MX', name: 'Mixed Nuts', zh: '混合坚果', price: 2.25, desc: '烤盐味 · 60 g' },
  keychain: { ico: 'MTA', name: 'MTA Keychain', zh: '地铁线路钥匙扣', price: 4.5, desc: '黄铜 · 42 St 纪念款' },
};

function makePriceBoard(W = 900, H = 560) {
  const c = mkCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#12261e'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b69355'; x.lineWidth = 10; x.strokeRect(14, 14, W - 28, H - 28); x.strokeStyle = '#5f4b28'; x.lineWidth = 2; x.strokeRect(28, 28, W - 56, H - 56);
  x.fillStyle = '#f2e6c8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 68px ${SERIF}`; x.fillText('Times Square News & Market', W / 2, 82);
  x.fillStyle = '#d2ad6c'; x.font = `500 23px ${MONO}`; spacedText(x, 'MAGAZINES · COFFEE · SNACKS · LOTTO · SINCE 1974', W / 2, 130, 2);
  x.fillStyle = '#b69355'; x.fillRect(70, 158, W - 140, 2);
  const rows = [['Hot Coffee', '12 oz', '1.75'], ['Soft Pretzel', 'with mustard', '3.50'], ['Bottled Water', '500 ml', '2.00'], ['The New York Times', 'late edition', '2.50'], ['Mixed Nuts', '60 g', '2.25'], ['MTA Keychain', 'brass souvenir', '4.50']];
  let y = 204;
  rows.forEach((row, i) => {
    x.textAlign = 'left'; x.fillStyle = '#f2e6c8'; x.font = `600 38px ${COND}`; x.fillText(row[0], 78, y);
    x.fillStyle = '#b9a98a'; x.font = `400 21px ${MONO}`; x.fillText(row[1], 450, y + 2);
    x.textAlign = 'right'; x.fillStyle = '#f2c078'; x.font = `700 44px ${COND}`; x.fillText('$' + row[2], W - 78, y);
    x.strokeStyle = 'rgba(210,173,108,0.25)'; x.setLineDash([4, 8]); x.beginPath(); x.moveTo(78, y + 26); x.lineTo(W - 78, y + 26); x.stroke(); x.setLineDash([]);
    y += 56;
  });
  x.textAlign = 'center'; x.fillStyle = '#b9a98a'; x.font = `500 20px ${MONO}`; x.fillText('CASH · CARD · EXACT CHANGE APPRECIATED', W / 2, H - 40);
  addGrime(x, W, H, { seed: 606, drips: 3, blotches: 4, edges: 0.28, dripAlpha: 0.25 }); addNoise(x, W, H, 0.16, 606);
  return c;
}

function makeTvmFace(W = 640, H = 1180) {
  const c = mkCanvas(W, H), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  // cabinet blue
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#15498f'); g.addColorStop(0.5, '#0d3268'); g.addColorStop(1, '#08244d'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // header
  x.fillStyle = '#f3efe4'; x.font = `italic 700 76px ${SANS}`; x.fillText('MetroCard', W / 2, 78);
  x.fillStyle = '#f2c078'; x.font = `600 28px ${COND}`; spacedText(x, 'VENDING MACHINE · 24 HOURS', W / 2, 138, 4);
  // screen
  x.fillStyle = '#08131f'; x.beginPath(); x.roundRect(70, 180, W - 140, 410, 12); x.fill(); x.strokeStyle = '#7d8896'; x.lineWidth = 10; x.stroke();
  const sg = x.createLinearGradient(0, 190, 0, 580); sg.addColorStop(0, '#123f78'); sg.addColorStop(1, '#0a2447'); x.fillStyle = sg; x.fillRect(84, 194, W - 168, 382);
  x.fillStyle = '#f6f2e8'; x.font = `600 34px ${COND}`; x.fillText('TOUCH SCREEN TO START', W / 2, 246);
  x.fillStyle = '#8fc0f2'; x.font = `500 22px ${MONO}`; x.fillText('English · Español · Français', W / 2, 286);
  ['1 SINGLE RIDE', '7-DAY UNLIMITED', 'REFILL CARD'].forEach((t, i) => { x.fillStyle = i === 0 ? '#f2c078' : '#1d4f92'; x.beginPath(); x.roundRect(120, 326 + i * 74, W - 240, 56, 6); x.fill(); x.fillStyle = i === 0 ? '#18120a' : '#e8eef8'; x.font = `600 28px ${COND}`; x.fillText(t, W / 2, 356 + i * 74); });
  x.fillStyle = '#f2c078'; x.font = `700 48px ${COND}`; x.fillText('$2.90', W / 2, 558);
  // keypad
  x.fillStyle = '#1b1d21'; x.beginPath(); x.roundRect(92, 632, 212, 260, 10); x.fill();
  for (let i = 0; i < 12; i++) { const kx = 112 + (i % 3) * 60, ky = 650 + Math.floor(i / 3) * 56; x.fillStyle = '#c9ccd0'; x.beginPath(); x.roundRect(kx, ky, 48, 42, 6); x.fill(); x.fillStyle = '#222'; x.font = `600 22px ${MONO}`; x.fillText(['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'][i], kx + 24, ky + 23); }
  // card slots & tray
  x.fillStyle = '#0c0f13'; x.beginPath(); x.roundRect(346, 650, 212, 48, 8); x.fill(); x.fillStyle = '#c7a43c'; x.fillRect(360, 670, 120, 8); x.fillStyle = '#d6d6d6'; x.font = `500 19px ${MONO}`; x.fillText('INSERT CARD', 452, 728);
  x.fillStyle = '#0c0f13'; x.beginPath(); x.roundRect(346, 760, 212, 32, 6); x.fill(); x.fillStyle = '#9aa3ae'; x.font = `500 18px ${MONO}`; x.fillText('BILLS: $1 $5 $10 $20', 452, 816);
  x.fillStyle = '#0c0f13'; x.beginPath(); x.roundRect(346, 850, 212, 38, 6); x.fill(); x.fillStyle = '#f2c078'; x.beginPath(); x.roundRect(356, 858, 190, 14, 4); x.fill(); x.fillStyle = '#d6d6d6'; x.font = `500 19px ${MONO}`; x.fillText('TAKE CARD & RECEIPT', 452, 910);
  // lower panel
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(40, 950, W - 80, 2);
  x.fillStyle = '#e6edf7'; x.font = `600 34px ${COND}`; x.fillText('SINGLE RIDE  $2.90', W / 2, 998);
  x.fillStyle = '#a9c5e8'; x.font = `500 22px ${MONO}`; x.fillText('7-DAY UNLIMITED  $34.00', W / 2, 1040);
  x.fillStyle = '#f2c078'; x.font = `500 20px ${MONO}`; x.fillText('MTA · NYCT · 42 ST–TIMES SQUARE', W / 2, 1102);
  // worn edges
  addGrime(x, W, H, { seed: 808, drips: 12, blotches: 10, edges: 0.35, dripAlpha: 0.28 });
  return c;
}

function makeTvmScreen(W = 512, H = 400) {
  const c = mkCanvas(W, H), x = c.getContext('2d'); x.fillStyle = '#0b274d'; x.fillRect(0, 0, W, H); x.fillStyle = '#3c7bd0'; x.fillRect(0, 0, W, 64);
  x.fillStyle = '#fff'; x.font = `600 34px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('MetroCard', 22, 34);
  x.textAlign = 'center'; x.font = `600 36px ${COND}`; x.fillStyle = '#f6efdf'; x.fillText('TOUCH TO START', W / 2, 126); x.fillStyle = '#9fc6f2'; x.font = `500 22px ${MONO}`; x.fillText('Single Ride  $2.90', W / 2, 190); x.fillText('7-Day Unlimited  $34.00', W / 2, 228);
  x.fillStyle = '#f2c078'; x.beginPath(); x.roundRect(W / 2 - 90, 276, 180, 58, 8); x.fill(); x.fillStyle = '#141414'; x.font = `700 30px ${COND}`; x.fillText('START', W / 2, 306);
  return c;
}

function makePriceTag(text) {
  const c = mkCanvas(160, 80), x = c.getContext('2d'); x.fillStyle = '#f2e5b8'; x.fillRect(0, 0, 160, 80); x.strokeStyle = '#b3352a'; x.lineWidth = 4; x.strokeRect(4, 4, 152, 72);
  x.fillStyle = '#a32a20'; x.font = `700 46px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 80, 42);
  return c;
}

/* price tag & sidewalk steam textures */
function makeSoftDisc(size = 128, inner = 0.2) {
  const c = mkCanvas(size, size), x = c.getContext('2d'); const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(inner, 'rgba(255,255,255,0.55)'); g.addColorStop(0.65, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}

/* ---------------------------------------------------------------------------
   Materials
   --------------------------------------------------------------------------- */
function buildMaterials() {
  // ---- surface textures
  const tileCream = canvasTex(makeTileTexture({ seed: 11, base: '#d9d1bd', grout: '#4b4437', grime: 0.32, variation: 0.07 }), { repeat: true, name: 'tileCream' });
  const tileCreamDirty = canvasTex(makeTileTexture({ seed: 12, base: '#cfc6ae', grout: '#3f392e', grime: 0.7, variation: 0.085, chips: 0.035, dark: 0.02, dirtTint: '24,20,13' }), { repeat: true, name: 'tileCreamDirty' });
  const tileCreamWallLow = canvasTex(makeTileTexture({ seed: 13, base: '#cfc7b3', grout: '#3c372c', grime: 0.5, variation: 0.075, chips: 0.028 }), { repeat: true, name: 'tileCreamLow' });
  const tilePlat = canvasTex(makeTileTexture({ seed: 15, base: '#ded7c4', grout: '#4c4639', grime: 0.44, variation: 0.07, chips: 0.03, seedMix: 2 }), { repeat: true, name: 'tilePlat' });
  const tileGreen = canvasTex(makeTileTexture({ seed: 21, base: '#4f6b56', grout: '#243129', grime: 0.45, variation: 0.1, chips: 0.03, glaze: 0.22, dirtTint: '10,16,10' }), { repeat: true, name: 'tileGreen' });
  const tileGreenDark = canvasTex(makeTileTexture({ seed: 22, base: '#3d5546', grout: '#1b2620', grime: 0.55, variation: 0.09, chips: 0.04, glaze: 0.18 }), { repeat: true, name: 'tileGreenDark' });
  const terrazzoHall = canvasTex(makeTerrazzoTexture({ seed: 31, base: '#787268', wear: 0.6, chips: 4200, stains: 18, scuff: 85 }), { repeat: true, name: 'terrazzoHall' });
  const terrazzoPlat = canvasTex(makeTerrazzoTexture({ seed: 32, base: '#5c574e', wear: 1.05, chips: 3600, stains: 26, scuff: 110, dark: 0.05, brass: '#655232' }), { repeat: true, name: 'terrazzoPlat' });
  const terrazzoPaid = canvasTex(makeTerrazzoTexture({ seed: 33, base: '#6f6960', wear: 0.75, chips: 4000, stains: 20, scuff: 95 }), { repeat: true, name: 'terrazzoPaid' });
  const tileTactile = canvasTex(makeTactileTexture(false), { repeat: true, name: 'tactile' });
  const tileTactileBump = canvasTex(makeTactileTexture(true), { srgb: false, repeat: true, name: 'tactileBump' });
  const concrete = canvasTex(makeConcreteTexture(41, '#6f6b63', 0.55), { repeat: true, name: 'concrete' });
  const concreteDark = canvasTex(makeConcreteTexture(42, '#3d3b37', 0.85), { repeat: true, name: 'concreteDark' });
  const plaster = canvasTex(makePlasterCeiling(), { repeat: true, name: 'plaster' });
  const steel = canvasTex(makeBrushedSteel(51), { repeat: true, name: 'steel' });
  const steelDark = canvasTex(makeBrushedSteel(52, '#8d9298', 0.15), { repeat: true, name: 'steelDark' });
  const flutedSteel = canvasTex(makeFlutedSteel(), { repeat: true, name: 'flutedSteel' });
  const paintedGreen = canvasTex(makePaintedMetal(61, '#38543f', 0.8), { repeat: true, name: 'paintedGreen' });
  const paintedCream = canvasTex(makePaintedMetal(62, '#b8ae97', 0.45), { repeat: true, name: 'paintedCream' });
  const paintedBlack = canvasTex(makePaintedMetal(63, '#1e2326', 0.5), { repeat: true, name: 'paintedBlack' });
  const paintedBlue = canvasTex(makePaintedMetal(64, '#163f7c', 0.45), { repeat: true, name: 'paintedBlue' });
  const wood = canvasTex(makeWoodTexture(71), { repeat: true, name: 'wood' });
  const brickTunnel = canvasTex(makeBrickTexture(81, 512, '#443b34', '#1f1b18'), { repeat: true, name: 'brickTunnel' });
  const trainFloor = canvasTex(makeTrainFloorTexture(), { repeat: true, name: 'trainFloor' });
  const street = canvasTex(makeStreetTexture(), { repeat: true, name: 'street' });
  const softDisc = canvasTex(makeSoftDisc(128, 0.18), { srgb: true, name: 'softDisc' });

  // simple colour roughness textures
  TEX = { tileCream, tileCreamDirty, tileCreamWallLow, tilePlat, tileGreen, tileGreenDark, terrazzoHall, terrazzoPlat, terrazzoPaid, tileTactile, tileTactileBump, concrete, concreteDark, plaster, steel, steelDark, flutedSteel, paintedGreen, paintedCream, paintedBlack, paintedBlue, wood, brickTunnel, trainFloor, street, softDisc };

  Object.assign(MAT, {
    wallCream: stdMat({ map: tileCreamDirty, bumpMap: tileCreamDirty, bumpScale: 0.6, roughness: 0.34, metalness: 0.0, envMapIntensity: 0.9 }),
    wallCreamHall: stdMat({ map: tileCream, bumpMap: tileCream, bumpScale: 0.5, roughness: 0.3, metalness: 0.0, envMapIntensity: 0.95 }),
    wallCreamLow: stdMat({ map: tileCreamWallLow, bumpMap: tileCreamWallLow, bumpScale: 0.55, roughness: 0.36, metalness: 0.0, envMapIntensity: 0.8 }),
    wallPlat: stdMat({ map: tilePlat, bumpMap: tilePlat, bumpScale: 0.55, roughness: 0.37, metalness: 0.0, envMapIntensity: 0.88 }),
    ceilPlat: stdMat({ map: plaster, bumpMap: plaster, bumpScale: 0.45, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.28, color: 0xb4aea2 }),
    wallGreen: stdMat({ map: tileGreen, bumpMap: tileGreen, bumpScale: 0.5, roughness: 0.3, metalness: 0.0, envMapIntensity: 0.9 }),
    wallGreenDark: stdMat({ map: tileGreenDark, bumpMap: tileGreenDark, bumpScale: 0.5, roughness: 0.36, metalness: 0.0, envMapIntensity: 0.7 }),
    floorHall: physMat({ map: terrazzoHall, bumpMap: terrazzoHall, bumpScale: 0.4, roughness: 0.24, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 1.1, color: 0xe8e2d8 }),
    floorPaid: physMat({ map: terrazzoPaid, bumpMap: terrazzoPaid, bumpScale: 0.4, roughness: 0.26, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 1.05, color: 0xece6dc }),
    floorPlat: physMat({ map: terrazzoPlat, bumpMap: terrazzoPlat, bumpScale: 0.5, roughness: 0.3, metalness: 0.06, clearcoat: 0.42, clearcoatRoughness: 0.22, envMapIntensity: 1.0, color: 0xe5dfd6 }),
    tactile: stdMat({ map: tileTactile, bumpMap: tileTactileBump, bumpScale: 1.4, roughness: 0.52, metalness: 0.0, envMapIntensity: 0.7 }),
    concrete: stdMat({ map: concrete, bumpMap: concrete, bumpScale: 0.7, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.35 }),
    concreteDark: stdMat({ map: concreteDark, bumpMap: concreteDark, bumpScale: 0.8, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.25 }),
    plaster: stdMat({ map: plaster, bumpMap: plaster, bumpScale: 0.5, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.3, color: 0xc8c2b5 }),
    plasterDark: stdMat({ map: plaster, bumpMap: plaster, bumpScale: 0.5, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.25, color: 0x7d786d }),
    ceilingSteel: stdMat({ map: paintedCream, roughness: 0.55, metalness: 0.35, envMapIntensity: 0.6, color: 0xc5bca7 }),
    beamSteel: stdMat({ map: paintedGreen, roughness: 0.5, metalness: 0.45, envMapIntensity: 0.7, color: 0xbfc3b4 }),
    steel: stdMat({ map: steel, roughness: 0.27, metalness: 0.92, envMapIntensity: 1.25 }),
    steelDark: stdMat({ map: steelDark, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.05 }),
    chrome: stdMat({ color: 0xdfe4e8, roughness: 0.08, metalness: 1.0, envMapIntensity: 1.6 }),
    brass: stdMat({ color: 0xb9924c, roughness: 0.28, metalness: 0.95, envMapIntensity: 1.25 }),
    fluted: stdMat({ map: flutedSteel, bumpMap: flutedSteel, bumpScale: 0.35, roughness: 0.3, metalness: 0.92, envMapIntensity: 1.25 }),
    paintedGreen: stdMat({ map: paintedGreen, bumpMap: paintedGreen, bumpScale: 0.35, roughness: 0.48, metalness: 0.5, envMapIntensity: 0.8 }),
    paintedCream: stdMat({ map: paintedCream, bumpMap: paintedCream, bumpScale: 0.3, roughness: 0.55, metalness: 0.4, envMapIntensity: 0.6 }),
    paintedBlack: stdMat({ map: paintedBlack, bumpMap: paintedBlack, bumpScale: 0.3, roughness: 0.45, metalness: 0.6, envMapIntensity: 0.85 }),
    paintedBlue: stdMat({ map: paintedBlue, bumpMap: paintedBlue, bumpScale: 0.25, roughness: 0.38, metalness: 0.55, envMapIntensity: 0.95 }),
    blackPlastic: stdMat({ color: 0x121416, roughness: 0.46, metalness: 0.1, envMapIntensity: 0.6 }),
    rubber: stdMat({ color: 0x151719, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.25 }),
    wood: stdMat({ map: wood, bumpMap: wood, bumpScale: 0.3, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.5 }),
    woodDark: stdMat({ map: wood, bumpMap: wood, bumpScale: 0.3, roughness: 0.7, metalness: 0.0, envMapIntensity: 0.4, color: 0x9a7a5e }),
    brickTunnel: stdMat({ map: brickTunnel, bumpMap: brickTunnel, bumpScale: 0.9, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.2, color: 0xbdb6ad }),
    trainFloor: physMat({ map: trainFloor, bumpMap: trainFloor, bumpScale: 0.25, roughness: 0.4, metalness: 0.15, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.75 }),
    trainBody: stdMat({ map: flutedSteel, bumpMap: flutedSteel, bumpScale: 0.28, roughness: 0.27, metalness: 0.93, envMapIntensity: 1.3 }),
    trainUpper: stdMat({ map: steel, bumpMap: steel, bumpScale: 0.18, roughness: 0.25, metalness: 0.94, envMapIntensity: 1.3 }),
    trainInner: stdMat({ color: 0xd9d5c8, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.32 }),
    trainCeil: stdMat({ color: 0xbfc0bd, roughness: 0.7, metalness: 0.05, envMapIntensity: 0.25 }),
    seat: stdMat({ color: 0xb8402a, roughness: 0.58, metalness: 0.0, envMapIntensity: 0.35 }),
    seatDark: stdMat({ color: 0x7e2a1d, roughness: 0.66, metalness: 0.0, envMapIntensity: 0.3 }),
    seatShell: stdMat({ color: 0x2c3034, roughness: 0.55, metalness: 0.15, envMapIntensity: 0.4 }),
    glass: physMat({ color: 0xbfd4e0, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.22, envMapIntensity: 1.6, clearcoat: 1.0, clearcoatRoughness: 0.04, side: THREE.DoubleSide, depthWrite: false }),
    glassBlue: physMat({ color: 0x82a7c2, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.26, envMapIntensity: 1.5, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
    trainGlass: physMat({ color: 0x9fb7c7, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }),
    darkGlass: stdMat({ color: 0x06090c, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.4 }),
    tubeLit: stdMat({ color: 0xffffff, emissive: 0xfff2dc, emissiveIntensity: 5.2, roughness: 0.4 }),
    tubeCool: stdMat({ color: 0xffffff, emissive: 0xd2e6ff, emissiveIntensity: 5.6, roughness: 0.4 }),
    tubeWarm: stdMat({ color: 0xffffff, emissive: 0xffc98a, emissiveIntensity: 4.4, roughness: 0.4 }),
    tubeDead: stdMat({ color: 0x9a9b97, emissive: 0x223040, emissiveIntensity: 0.25, roughness: 0.35 }),
    bulbWarm: stdMat({ color: 0xfff2d8, emissive: 0xffb45e, emissiveIntensity: 5.0, roughness: 0.4 }),
    neonRed: stdMat({ color: 0x330806, emissive: 0xff2f20, emissiveIntensity: 3.6, roughness: 0.4 }),
    neonGreen: stdMat({ color: 0x062a14, emissive: 0x35ff8a, emissiveIntensity: 3.2, roughness: 0.4 }),
    neonBlue: stdMat({ color: 0x061a30, emissive: 0x4f9bff, emissiveIntensity: 3.0, roughness: 0.4 }),
    neonPink: stdMat({ color: 0x30081c, emissive: 0xff4d9e, emissiveIntensity: 2.6, roughness: 0.4 }),
    neonAmber: stdMat({ color: 0x301a04, emissive: 0xffa53a, emissiveIntensity: 3.0, roughness: 0.4 }),
    signalRed: stdMat({ color: 0x300604, emissive: 0xff2415, emissiveIntensity: 6.0, roughness: 0.3 }),
    signalGreen: stdMat({ color: 0x042a12, emissive: 0x3aff88, emissiveIntensity: 4.5, roughness: 0.3 }),
    puddle: physMat({ color: 0x090d11, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.35, depthWrite: false }),
    street: physMat({ map: street, bumpMap: street, bumpScale: 0.5, roughness: 0.58, metalness: 0.04, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.3, color: 0x8e98a3 }),
    darkBuilding: stdMat({ color: 0x0d1218, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.3 }),
    yellowPaint: stdMat({ color: 0xd9a416, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.5 }),
    redPaint: stdMat({ color: 0xa3271f, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.5 }),
    whitePlastic: stdMat({ color: 0xe3dfd4, roughness: 0.45, metalness: 0.0, envMapIntensity: 0.5 }),
    paper: stdMat({ color: 0xe9e2d0, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.25, side: THREE.DoubleSide }),
    cardboard: stdMat({ color: 0x9a7a52, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.2 }),
    trashBag: stdMat({ color: 0x111315, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.55 }),
    brassDark: stdMat({ color: 0x5d4a2a, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.8 }),
    tileBlue: stdMat({ map: tileGreen, bumpMap: tileGreen, bumpScale: 0.5, roughness: 0.25, metalness: 0.0, envMapIntensity: 1.0, color: 0x7f9fd0 }),
    tileMaroon: stdMat({ color: 0x5a2320, roughness: 0.3, metalness: 0.0, envMapIntensity: 0.8 }),
  });
}

/* ---------------------------------------------------------------------------
   Sign face factory (cached)
   --------------------------------------------------------------------------- */
const SIGN_LIB = {};
function signTexFrom(canvas, { emissive = 0.55, rough = 0.46 } = {}) {
  const t = canvasTex(canvas, { srgb: true, aniso: 8 });
  return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0.08, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emissive, envMapIntensity: 0.5 });
}
function drawSignBase(x, w, h, bg = '#0c0d0f') { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.textBaseline = 'middle'; }
function drawWhiteText(x, text, px, py, size, o = {}) { x.fillStyle = o.color || '#f6f2e8'; x.font = `${o.weight || 600} ${size}px ${o.font || COND}`; x.textAlign = o.align || 'left'; x.fillText(text, px, py); }

function buildSignLibrary() {
  const S = {};
  const mk = (key, w, h, draw, opts) => { const c = mkCanvas(w, h); const x = c.getContext('2d'); draw(x, w, h); addNoise(x, w, h, 0.1, key.length * 31 + 3); const m = signTexFrom(c, opts); S[key] = m; return m; };

  // ---- station name strips
  mk('stationBlack', 1600, 200, (x, w, h) => {
    drawSignBase(x, w, h, '#0a0b0c');
    x.fillStyle = '#f6f2e8'; x.font = `600 84px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Times Sq–42 St', 44, h / 2 + 4);
    const bs = ['1', '2', '3', '7', 'N', 'Q', 'R', 'W', 'S'];
    bs.forEach((b, i) => bullet(x, w - 104 - (bs.length - 1 - i) * 80, h / 2, 31, b));
  }, { emissive: 0.25 });
  mk('stationWhite', 1600, 200, (x, w, h) => {
    drawSignBase(x, w, h, '#ece8de');
    x.fillStyle = '#111'; x.font = `700 82px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Times Square–42nd Street', 44, h / 2 + 4);
    x.fillStyle = '#d02f24'; x.fillRect(w - 330, 56, 280, 88); x.fillStyle = '#fff'; x.font = `700 48px ${COND}`; x.textAlign = 'center'; x.fillText('LATE NIGHT', w - 190, 86); x.font = `500 24px ${MONO}`; x.fillText('24 HOURS', w - 190, 122);
  }, { emissive: 0.2 });

  // ---- directional signs
  const dirSign = (key, items, opts = {}) => mk(key, opts.w || 1600, opts.h || 220, (x, w, h) => {
    drawSignBase(x, w, h, opts.bg || '#0a0b0c');
    let cursor = 50; x.textBaseline = 'middle';
    for (const it of items) {
      if (it.b) { for (const b of (Array.isArray(it.b) ? it.b : [it.b])) { bullet(x, cursor + 34, h / 2, 32, b); cursor += 76; } }
      if (it.t) { x.fillStyle = it.c || '#f6f2e8'; x.font = `${it.weight || 600} ${it.size || 78}px ${it.font || COND}`; x.textAlign = 'left'; x.fillText(it.t, cursor, h / 2 + 5); cursor += x.measureText(it.t).width + 34; }
      if (it.a) { x.fillStyle = opts.accent || '#f2c078'; x.font = `600 86px ${SANS}`; x.fillText(it.a, cursor, h / 2); cursor += 80; }
    }
  }, { emissive: 0.32 });
  dirSign('dirUptown', [{ b: ['1', '2', '3'], t: 'Uptown & The Bronx' }, { a: '→' }], { w: 1500 });
  dirSign('dirDowntown', [{ a: '←' }, { b: ['1', '2', '3'], t: 'Downtown & Brooklyn' }], { w: 1500 });
  dirSign('dirTrainsDown', [{ b: ['1', '2', '3'], t: 'Trains' }, { a: '↓' }], { w: 900 });
  dirSign('dirTransfers', [{ b: ['7', 'N', 'Q', 'R', 'W', 'S'], t: 'Transfers' }, { a: '→' }], { w: 1500 });
  dirSign('dirAce', [{ b: ['A', 'C', 'E'], t: '42 St–Port Authority' }, { a: '←' }], { w: 1600 });
  dirSign('exitBroadway', [{ b: 'S', t: 'Exit · 42 St & Broadway' }, { a: '↑' }], { w: 1500, bg: '#101214', accent: '#8fd18a' });
  dirSign('exit42', [{ a: '←' }, { t: 'Exit · 42 St & 7 Av' }], { w: 1100, bg: '#101214' });
  mk('exitOnly', 900, 220, (x, w, h) => { drawSignBase(x, w, h, '#15181b'); x.fillStyle = '#f6f2e8'; x.font = `600 72px ${COND}`; x.textAlign = 'center'; x.fillText('EXIT  ↑  42 St & Broadway', w / 2, h / 2 + 4); }, { emissive: 0.35 });
  mk('exitCyan', 900, 200, (x, w, h) => { drawSignBase(x, w, h, '#0b2a30'); x.fillStyle = '#a8f0e6'; x.font = `600 66px ${COND}`; x.textAlign = 'center'; x.fillText('EXIT  →  42 St & Broadway', w / 2, h / 2 + 4); }, { emissive: 0.7 });
  mk('standHere', 1000, 230, (x, w, h) => { drawSignBase(x, w, h, '#e4b224'); x.fillStyle = '#111'; x.font = `700 74px ${COND}`; x.textAlign = 'center'; x.fillText('STAND BACK FROM PLATFORM EDGE', w / 2, h - 150); x.font = `600 42px ${COND}`; x.fillText('STAY BEHIND THE YELLOW LINE · WATCH THE GAP', w / 2, 190); }, { emissive: 0.15, rough: 0.6 });
  mk('watchStair', 760, 240, (x, w, h) => { x.fillStyle = '#1b1a16'; x.fillRect(0, 0, w, h); x.fillStyle = '#e2b22a'; x.fillRect(10, 10, w - 20, 16); x.fillRect(10, h - 26, w - 20, 16); x.fillStyle = '#f2c078'; x.font = `700 78px ${COND}`; x.textAlign = 'center'; x.fillText('WATCH THE STAIR', w / 2, 100); x.font = `600 40px ${COND}`; x.fillStyle = '#f2ead8'; x.fillText('USE HANDRAIL · NO RUNNING', w / 2, 178); }, { emissive: 0.18 });

  // ---- fare control & station IDs
  mk('fareControl', 1300, 200, (x, w, h) => { drawSignBase(x, w, h, '#0b0d10'); x.fillStyle = '#f2c078'; x.font = `600 86px ${COND}`; x.textAlign = 'center'; x.fillText('FARE CONTROL', w / 2, h / 2 + 4); }, { emissive: 0.3 });
  mk('metroHeader', 1200, 260, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0f3d7c'); g.addColorStop(1, '#1b65b8'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `italic 700 110px ${SANS}`; x.fillText('MetroCard', 56, 110); x.fillStyle = '#f2c078'; x.font = `600 42px ${COND}`; spacedText(x, 'VENDING MACHINE · SINGLE RIDE $2.90 · 24 HOURS', w / 2, 212, 3); }, { emissive: 0.85 });
  mk('infoSign', 1200, 260, (x, w, h) => { x.fillStyle = '#233d30'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b99655'; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#f2dca6'; x.font = `700 112px ${SERIF}`; x.textAlign = 'center'; x.fillText('Information', w / 2, 112); x.fillStyle = '#d9b675'; x.font = `600 42px ${COND}`; spacedText(x, 'TOKEN BOOTH · INFORMACIÓN · CUSTOMER SERVICE', w / 2, 202, 4); }, { emissive: 0.3 });
  mk('kioskSign', 1600, 240, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#18362a'); g.addColorStop(1, '#0f251d'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#c19d58'; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#f3e4bd'; x.font = `700 98px ${SERIF}`; x.textAlign = 'center'; x.fillText('Times Square News & Market', w / 2, 108); x.fillStyle = '#d2ae6c'; x.font = `600 40px ${COND}`; spacedText(x, 'MAGAZINES · COFFEE · SNACKS · LOTTO · OPEN LATE', w / 2, 192, 4); }, { emissive: 0.75 });
  mk('kioskBanner', 1200, 160, (x, w, h) => { x.fillStyle = '#b9352a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6ecd2'; x.font = `700 78px ${COND}`; x.textAlign = 'center'; x.fillText('HOT COFFEE $1.75 · PRETZEL $3.50 · WATER $2.00', w / 2, h / 2 + 4); }, { emissive: 0.5 });
  mk('noExit', 760, 220, (x, w, h) => { drawSignBase(x, w, h, '#f0ede6'); x.fillStyle = '#c43026'; x.font = `700 92px ${COND}`; x.textAlign = 'center'; x.fillText('NO EXIT', w / 2, 92); x.fillStyle = '#222'; x.font = `600 40px ${COND}`; x.fillText('EMERGENCY EXIT ONLY · ALARM WILL SOUND', w / 2, 166); }, { emissive: 0.12 });
  mk('employees', 600, 180, (x, w, h) => { drawSignBase(x, w, h, '#e8e2d2'); x.fillStyle = '#b02a22'; x.font = `700 70px ${COND}`; x.textAlign = 'center'; x.fillText('EMPLOYEES ONLY', w / 2, h / 2 + 2); }, { emissive: 0.1 });
  mk('platformTimes', 1000, 210, (x, w, h) => { drawSignBase(x, w, h, '#0a0b0c'); x.fillStyle = '#f6f2e8'; x.font = `600 86px ${SANS}`; x.textAlign = 'center'; x.fillText('Times Sq–42 St', w / 2, h / 2 + 4); bullet(x, 74, h / 2, 30, '1'); bullet(x, 134, h / 2, 30, '2'); bullet(x, 194, h / 2, 30, '3'); }, { emissive: 0.35 });
  mk('platformTimes7', 1200, 210, (x, w, h) => { drawSignBase(x, w, h, '#0a0b0c'); x.fillStyle = '#f6f2e8'; x.font = `600 78px ${SANS}`; x.textAlign = 'center'; x.fillText('Times Sq–42 St', w / 2, h / 2 + 4); ['7', 'N', 'Q', 'R', 'W', 'S'].forEach((b, i) => bullet(x, 78 + i * 62, h / 2, 26, b)); }, { emissive: 0.35 });

  // ---- fare lane displays
  const lane = (key, sym, col) => mk(key, 320, 200, (x, w, h) => { drawSignBase(x, w, h, '#08090a'); x.fillStyle = col; x.font = `700 150px ${SANS}`; x.textAlign = 'center'; x.fillText(sym, w / 2, h / 2 + 8); }, { emissive: 1.25 });
  lane('laneX', '✕', '#ff3a2c'); lane('laneArrow', '➜', '#48ff8a'); lane('laneArrowDown', '↓', '#48ff8a');

  // ---- street & shop small signs
  mk('streetSign', 1500, 210, (x, w, h) => { drawSignBase(x, w, h, '#0f2c26'); x.fillStyle = '#f1f5ef'; x.font = `700 84px ${SANS}`; x.fillText('Times Sq–42 St Station', 50, 78); x.fillStyle = '#9fd8c7'; x.font = `600 44px ${COND}`; spacedText(x, '42 ST & BROADWAY · ONE TIMES SQUARE · 7 AV', w / 2, 160, 3); }, { emissive: 0.65 });
  mk('policeTape', 1024, 96, (x, w, h) => { x.fillStyle = '#f2c320'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = `700 62px ${COND}`; x.textAlign = 'center'; x.fillText('POLICE LINE · DO NOT CROSS · NYPD', w / 2, h / 2 + 4); x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); }, { emissive: 0.08, rough: 0.6 });
  mk('wetFloor', 420, 560, (x, w, h) => { x.fillStyle = '#e9b820'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.beginPath(); x.moveTo(w / 2, 36); x.lineTo(w - 40, 170); x.lineTo(40, 170); x.closePath(); x.fill(); x.fillStyle = '#e9b820'; x.font = `700 96px ${SANS}`; x.textAlign = 'center'; x.fillText('!', w / 2, 140); x.fillStyle = '#111'; x.font = `700 84px ${COND}`; x.fillText('CAUTION', w / 2, 250); x.font = `700 64px ${COND}`; x.fillText('WET FLOOR', w / 2, 326); x.font = `600 40px ${SANS}`; x.fillText('CUIDADO', w / 2, 402); x.fillText('PISO MOJADO', w / 2, 452); addGrime(x, w, h, { seed: 14, drips: 4, blotches: 4, edges: 0.3, dripAlpha: 0.2 }); }, { emissive: 0.12, rough: 0.55 });
  mk('oneWay', 720, 220, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f0e6'; x.beginPath(); x.moveTo(30, 60); x.lineTo(420, 60); x.lineTo(420, 24); x.lineTo(560, 110); x.lineTo(420, 196); x.lineTo(420, 160); x.lineTo(30, 160); x.closePath(); x.fill(); x.fillStyle = '#111'; x.font = `700 86px ${COND}`; x.fillText('ONE WAY', 62, 118); }, { emissive: 0.15 });
  mk('standClearPoster', 600, 840, (x, w, h) => { x.drawImage(makeAdPoster(5, 600, 840), 0, 0); }, { emissive: 0.15 });

  // ---- countdown dynamic (not cached)
  const cd = mkCanvas(1024, 256);
  S._countdownCanvas = cd;
  S._countdownTex = canvasTex(cd, { srgb: true });
  S._countdownMat = new THREE.MeshBasicMaterial({ map: S._countdownTex, toneMapped: false });
  SIGN_LIB._countdown = 0;

  // ---- canvas materials for ads & murals (emissive lightboxes)
  SIGN_LIB._ads = [0, 1, 2, 3, 4, 5].map(i => signTexFrom(makeAdPoster(i), { emissive: 0.78, rough: 0.32 }));
  SIGN_LIB._adsDim = [0, 1, 2, 3, 4, 5].map(i => signTexFrom(makeAdPoster(i + 2 > 5 ? i - 4 : i + 2), { emissive: 0.42, rough: 0.4 }));
  SIGN_LIB._muralLawrence = signTexFrom(makeMuralCanvas('lawrence'), { emissive: 0.5, rough: 0.3 });
  SIGN_LIB._muralCave = signTexFrom(makeMuralCanvas('cave'), { emissive: 0.55, rough: 0.3 });
  SIGN_LIB._muralPop = signTexFrom(makeMuralCanvas('pop'), { emissive: 0.5, rough: 0.3 });
  SIGN_LIB._priceBoard = signTexFrom(makePriceBoard(), { emissive: 0.72, rough: 0.5 });
  SIGN_LIB._tvmFace = signTexFrom(makeTvmFace(), { emissive: 0.42, rough: 0.38 });
  SIGN_LIB._tvmScreen = signTexFrom(makeTvmScreen(), { emissive: 1.0, rough: 0.25 });
  SIGN_LIB._routeMap = signTexFrom(makeRouteMapBoard(), { emissive: 0.52, rough: 0.38 });
  SIGN_LIB._stripMap = [signTexFrom(makeStripMap(), { emissive: 0.65, rough: 0.4 }), signTexFrom(makeStripMap(), { emissive: 0.65, rough: 0.4 })];
  SIGN_LIB._tileTabMain = [
    signTexFrom(makeMosaicTablet('TIMES SQUARE', '42 STREET', 201, { w: 1800, h: 460 }), { emissive: 0.34, rough: 0.26 }),
    signTexFrom(makeMosaicTablet('TIMES SQUARE', '42 STREET', 202, { w: 1800, h: 460, borderA: '#254a3d', borderC: '#243c63', bg: '#d6c7a3' }), { emissive: 0.34, rough: 0.26 }),
    signTexFrom(makeMosaicTablet('42ND STREET', null, 203, { w: 1300, h: 440 }), { emissive: 0.34, rough: 0.26 }),
    signTexFrom(makeMosaicTablet('TIMES SQUARE', 'INTERBOROUGH RAPID TRANSIT', 204, { w: 1500, h: 470, small: 'OPENED OCTOBER 27, 1904' }), { emissive: 0.34, rough: 0.26 }),
  ];
  SIGN_LIB._roundel = [makeRoundel42(301), makeRoundel42(302)].map(c => signTexFrom(c, { emissive: 0.3, rough: 0.26 }));
  SIGN_LIB._papers = [0, 1].map(i => signTexFrom(makeNewspaper(i), { emissive: 0.06, rough: 0.85 }));
  SIGN_LIB._magazines = [0, 1, 2, 3, 4, 5].map(i => signTexFrom(makeMagazine(i), { emissive: 0.25, rough: 0.5 }));
  SIGN_LIB._billboards = [0, 1, 2, 3].map(i => { const t = canvasTex(makeBillboard(i), { srgb: true }); return new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color(1.55, 1.55, 1.55) }); });
  SIGN_LIB._neonTaxi = mkCanvas(256, 96);
  { const x = SIGN_LIB._neonTaxi.getContext('2d'); x.fillStyle = '#f2c12e'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#111'; x.font = `700 58px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', 128, 52); SIGN_LIB._taxiSign = new THREE.MeshBasicMaterial({ map: canvasTex(SIGN_LIB._neonTaxi), color: new THREE.Color(2.2, 2.0, 1.5), toneMapped: false }); }

  Object.assign(S, SIGN_LIB);
  return S;
}
