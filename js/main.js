/* =====================================================================
   Puts it together: fills the page from content.js, measures where
   everything landed, and writes the crew their list of jobs.
   ===================================================================== */
(async () => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], C = PAINT, S = Crew.step, root = document.documentElement;
const qs = new URLSearchParams(location.search), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---- words ---------------------------------------------------------- */
$$('[data-href]').forEach(a => { a.href = SITE[a.dataset.href]; a.target = '_blank'; a.rel = 'noopener'; });
$('.wall').innerHTML = WORK.map(w => `<a class="piece" href="${w.url}" target="_blank" rel="noopener" data-id="${w.id}"><div class="shot"><video muted loop playsinline preload="none" src="media/${w.id}.mp4" aria-hidden="true"></video></div>
  <div class="cap wash"><div><h3>${esc(w.title)}</h3>${w.note ? `<span>${esc(w.note)}</span>` : ''}</div><p>${esc(w.text)}</p></div></a>`).join('');
$('.apps ul').innerHTML = APPS.map(a => `<li class="wash"><a href="${a.url}" target="_blank" rel="noopener"><b>${esc(a.title)}</b>${esc(a.text)}</a></li>`).join('');
$('.story ol').innerHTML = STORY.map(s => `<li><div class="year wash">${esc(s.year)}</div><div class="tale wash"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`).join('');
$('.pol-list').innerHTML = POLITICS.map(p => `<li class="wash"><b>${esc(p.year)}</b><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('');
const TUBES = [['Red', C.red, C.redLight, C.redDeep], ['Yellow', C.yellow, C.yellowLight, C.orange], ['Blue', C.blue, C.blueLight, C.blueDeep], ['Green', C.green, '#2FB98A', '#064A37'], ['Rose', C.rose, '#FF6E9C', '#8F1540'], ['Brown', '#8A4B2A', '#B9723F', '#4F2713'], ['Black', '#191A24', '#363848', '#08080C'], ['White', '#FBFBF7', '#FFFFFF', '#E4E7F2']];
$('.tubes').innerHTML = TUBES.map(([n], i) => `<button type="button" aria-label="${n}" aria-pressed="${i === 0}"></button>`).join('');

/* ---- can this browser paint? ---------------------------------------- */
let ok = false; try { ok = !qs.has('flat') && Paint.init($('#paint')) && Brushes.init($('#brushes')); } catch (e) { console.error(e); }
if (!ok) {
  root.classList.add('flat'); $$('.piece, .spot-frame').forEach(p => { const s = $('.shot', p) || p; s.style.backgroundImage = `url(media/${p.dataset.id}.jpg)`; }); $('.portrait').style.backgroundImage = `url(${PICTURES.vijay.paint})`;
  return;
}
root.classList.add('painting');
Crew.state.still = matchMedia('(prefers-reduced-motion: reduce)').matches && !qs.has('motion');
if (qs.has('clean')) document.body.classList.add('clean');
if (qs.has('speed')) Crew.state.speed = Math.max(.25, Math.min(6, +qs.get('speed') || 1));
await Promise.all([document.fonts.load('80px "Dela Gothic One"', 'VIJAY'), document.fonts.load('18px "Instrument Sans"'), Paint.decode('vijay', 'paint'), Paint.decode('vijay', 'pencil'), Paint.decode('front', 'pencil'), Paint.decode('emblem', 'paint'), Paint.decode('tvkflag', 'paint'), Paint.decode('tvkflag', 'pencil'), Paint.decode('launch', 'paint'), Paint.decode('launch', 'pencil'), Paint.decode('rampwalk', 'paint'), Paint.decode('rampwalk', 'pencil'), ...WORK.flatMap(w => [Paint.decode(w.id, 'paint'), Paint.decode(w.id, 'pencil')])]);

/* ---- helpers for writing jobs --------------------------------------- */
const finished = new Set(); let pages = {};
const at = (pg, el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX - pg.x, y: r.top + scrollY - pg.y, w: r.width, h: r.height }; };
function job(pg, key, y0, y1, o) {
  const t = Crew.add(Object.assign({ key, top: pg.y + y0, bottom: pg.y + y1 }, o)); t.onDone = () => finished.add(key); if (finished.has(key)) t.redo = true; return t;
}
/* back-and-forth strokes that cover a box, split into n pieces of work */
function scrub(b, angle, width, gap, bow = .06, over = .5) {
  const c = Math.cos(angle), s = Math.sin(angle), cx = b.x + b.w / 2, cy = b.y + b.h / 2, L = Math.abs(b.w * c) + Math.abs(b.h * s) + width * over * 2, D = Math.abs(b.w * s) + Math.abs(b.h * c), n = Math.max(1, Math.ceil(D / (width * gap))), out = [];
  for (let i = 0; i <= n; i++) {
    // trim each pass to the box so brushes don't paint thin air
    const d = -D / 2 + D * i / n; let t0 = 1e9, t1 = -1e9;
    for (let k = 0; k <= 60; k++) { const t = -L / 2 + L * k / 60, x = cx + c * t - s * d, y = cy + s * t + c * d; if (x > b.x - width * .5 && x < b.x + b.w + width * .5 && y > b.y - width * .5 && y < b.y + b.h + width * .5) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); } }
    if (t1 - t0 < width * .5) continue; const p = []; for (let k = 0; k <= 4; k++) { const t = t0 + (t1 - t0) * k / 4, w = d + Math.sin(k / 4 * Math.PI) * (t1 - t0) * bow; p.push([cx + c * t - s * w, cy + s * t + c * w]); }
    out.push(i % 2 ? p.reverse() : p);
  }
  return out;
}
const split = (a, n) => { const out = Array.from({ length: Math.min(n, a.length) }, () => []); a.forEach((v, i) => out[Math.min(out.length - 1, Math.floor(i / a.length * out.length))].push(v)); return out; };

/* painted headings: a mask with the exact letterforms, then real strokes under it */
function headings(pg, list) {
  const m = document.createElement('canvas').getContext('2d', { willReadFrequently: false }), boxes = list.map(h => at(pg, h.el));
  const x0 = Math.min(...boxes.map(b => b.x)) - 20, y0 = Math.min(...boxes.map(b => b.y)) - 20, x1 = Math.max(...boxes.map(b => b.x + b.w)) + 20, y1 = Math.max(...boxes.map(b => b.y + b.h)) + 20, k = Math.min(2, 4000 / (x1 - x0));
  m.canvas.width = (x1 - x0) * k; m.canvas.height = (y1 - y0) * k; m.scale(k, k); m.translate(-x0, -y0); m.fillStyle = '#fff'; pg.maskRect = [x0, y0, x1 - x0, y1 - y0];
  const tasks = [];
  list.forEach((h, hi) => {
    const cs = getComputedStyle(h.el), node = h.el.firstChild, text = node.data, size = parseFloat(cs.fontSize); m.font = `${size}px "Dela Gothic One"`; m.textBaseline = 'alphabetic';
    const fm = m.measureText('H'), cap = fm.actualBoundingBoxAscent, first = document.createRange(); let gy0 = 1e9, gy1 = 0;
    [...text].forEach((ch, i) => {
      if (ch === ' ') return; const need = (typeof h.needs === 'function' ? h.needs(i) : h.needs) || []; first.setStart(node, i); first.setEnd(node, i + 1); const r = first.getBoundingClientRect(), x = r.left + scrollX - pg.x, base = r.top + scrollY - pg.y + (r.height - fm.fontBoundingBoxAscent - fm.fontBoundingBoxDescent) / 2 + fm.fontBoundingBoxAscent;
      m.fillText(ch, x, base); const g = m.measureText(ch), gx = x - g.actualBoundingBoxLeft, gw = g.actualBoundingBoxLeft + g.actualBoundingBoxRight, gy = base - g.actualBoundingBoxAscent, gh = g.actualBoundingBoxAscent + g.actualBoundingBoxDescent; gy0 = Math.min(gy0, gy); gy1 = Math.max(gy1, gy + gh);
      const cols = typeof h.colors === 'function' ? h.colors(i, text.length) : h.colors, w = cap * .47;
      tasks.push(job(pg, `${pg.el.id}-h${hi}-${i}`, gy, gy + gh, { x: pg.x + gx, order: h.order ?? 1, needs: need, steps: LETTERS[ch].map(st => S.stroke(pg, st.pts.map(([a, b]) => [gx + a * gw, gy + b * gh]), { width: w, c: cols, smooth: st.smooth, masked: true, body: 1.15, dry: .06, rag: .05 }, cap * 6.6 + 480)) }));
    });
    // the pencil lines a sign painter rules first
    const b = boxes[hi], ln = y => [[b.x - 26, y + 1], [b.x + b.w * .5, y - 1], [b.x + b.w + 30, y]];
    const rule = job(pg, `${pg.el.id}-r${hi}`, gy0, gy1, { kind: 'pencil', order: 0, needs: (typeof h.needs === 'function' ? [] : h.needs) || [], x: pg.x + b.x, steps: [ln(gy0), ln(gy1).reverse()].map(p => S.stroke(pg, p, { width: 2.4, c: [h.rule || C.graphite], body: .02, dry: .5, rag: .2, alpha: h.rule ? .5 : .55 }, 3600)) });
    tasks.slice(-[...text].filter(c => c !== ' ').length).forEach(t => t.needs = [...t.needs, rule]);
  });
  pg.mask = Paint.maskFrom(m.canvas); return tasks;
}
const washes = (pg, els, color, o = {}) => els.map((el, i) => { if (el.classList.contains('washed')) return null; const b = at(pg, el); return job(pg, `${pg.el.id}-w-${o.tag || ''}${i}`, b.y, b.y + b.h, Object.assign({ order: 3, x: pg.x + b.x, steps: [S.wash(el, color)] }, o)); }).filter(Boolean);

/* prime a white canvas, sketch on it, paint over the sketch */
function framed(pg, id, el, frame, needs, tag) {
  const f = at(pg, frame), b = at(pg, el), rect = [b.x, b.y, b.w, b.h], y0 = f.y, y1 = f.y + f.h, o = { x: pg.x + f.x, order: 2 };
  const shade = job(pg, tag + '-shadow', y0, y1, { needs, time: .5, run: (n, d) => { if (d > 0) Paint.shadow(pg, f.x + 4, f.y + 14, f.w, f.h, 30, 1 - Math.pow(1 - .5, d)); } });
  const prime = split(scrub(f, 0, Math.min(120, f.h / 4), .62, 0, .2), 2).map((p, i) => job(pg, `${tag}-prime${i}`, y0, y1, { ...o, order: 1, needs: [shade], steps: p.map(q => S.stroke(pg, q, { width: Math.min(120, f.h / 4), c: [C.white, '#FFFFFF', '#EEF0F6'], clip: [f.x, f.y, f.w, f.h], body: .2, dry: 0, rag: .1 }, 3600)) }));
  const sketch = split(scrub(b, .5, 90, .62), 2).map((p, i) => job(pg, `${tag}-pencil${i}`, y0, y1, { ...o, kind: 'pencil', needs: prime, steps: p.map(q => S.stroke(pg, q, { mode: 2, src: [id, 'pencil'], rect, width: 110, c: [C.graphite], alpha: .85, clip: rect }, 3400)) }));
  return { f, b, rect, sketch, prime, o, y0, y1 };
}
function picture(pg, id, el, frame, needs) {
  const { b, rect, sketch, o, y0, y1 } = framed(pg, id, el, frame, needs, id), W = Math.max(46, b.w / 8);
  const rough = split(scrub(b, -.42, W, .6), 3).map((p, i) => job(pg, `${id}-rough${i}`, y0, y1, { ...o, needs: sketch, steps: p.map(q => S.stroke(pg, q, { mode: 1, src: [id, 'paint'], rect, lod: 4.6, width: W, clip: rect, clipRag: 9, body: 1, dry: .3, rag: .2, c: ['#8890B8'] }, 3300)) }));
  return split(scrub(b, .16, W * .62, .56, .03), 3).map((p, i) => job(pg, `${id}-fine${i}`, y0, y1, { ...o, needs: rough, steps: p.map(q => S.stroke(pg, q, { mode: 1, src: [id, 'paint'], rect, lod: .2, width: W * .62, clip: rect, clipRag: 9, body: .3, dry: .0, rag: .12, c: ['#F4F0E0'] }, 3600)) }));
}
/* a hake brush floods a whole section, two passes at a time */
function flood(pg, c, o = {}) {
  const W = Math.max(150, Math.min(270, pg.w * .19)), n = Math.ceil((pg.h - W * .3) / (W * .72)), rows = []; let prev = [];
  for (let i = 0; i <= n; i++) { const y = Math.min(pg.h - (o.toEdge ? 0 : W * .6), W * .62 + i * W * .72), a = [[-W * .5, y], [pg.w * .3, y + W * .05], [pg.w * .7, y - W * .05], [pg.w + W * .5, y]]; rows.push(i % 2 ? a.reverse() : a); }
  const out = []; split(rows, Math.ceil(rows.length / 2)).forEach((p, i) => { const y0 = p[0][0][1] - W, t = job(pg, `${pg.el.id}-flood${i}`, Math.max(0, y0), p[p.length - 1][0][1], { kind: 'wide', order: 0, needs: prev, steps: p.map(q => S.stroke(pg, q, { width: W, c, body: .5, dry: .08, rag: .13 }, pg.w * 2.5 + 900)) }); prev = [t]; out.push(t); });
  return y => { const k = out.findIndex(t => t.bottom - pg.y > y + 40); return [out[k < 0 ? out.length - 1 : k]]; };
}

/* ---- the sections --------------------------------------------------- */
function hero() {
  const el = $('#home'), pg = pages.home = new Paint.Painting(el, C.canvas), s = at(pg, $('.sun')), cx = s.x + s.w / 2, cy = s.y + s.h / 2, R = s.w / 2, W = R * .27;
  const spiral = [], turns = (R - W * .45) / (W * .66); for (let i = 0; i <= turns * 26; i++) { const a = i / 26 * 6.283 - 1.9, r = i / 26 * W * .66; spiral.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  for (let i = 1; i <= 20; i++) { const a = turns * 6.283 - 1.9 + i / 26 * 6.283; spiral.push([cx + Math.cos(a) * (R - W * .45), cy + Math.sin(a) * (R - W * .45)]); }
  const sun = job(pg, 'sun', s.y, s.y + s.h, { x: cx, order: 0, steps: [S.stroke(pg, spiral, { width: W, c: [C.yellow, C.yellowLight, C.orange], body: 1.5, dry: .03, rag: .14 }, R * 17)] });
  const rays = [], N = 26; for (let i = 0; i < N; i++) { const a = i / N * 6.283 - 1.6, r0 = R * 1.08, r1 = R * (i % 2 ? 1.24 : 1.4), xm = cx + Math.cos(a) * R * 1.24, ym = cy + Math.sin(a) * R * 1.24; if ($$('h1 .paint', el).some(q => { const l = at(pg, q); return xm > l.x - 20 && xm < l.x + l.w + 20 && ym > l.y - 4 && ym < l.y + l.h * 1.04; })) continue; const pb = at(pg, $('.portrait')); if (ym > pb.y + pb.h * .6 && xm > pb.x && xm < pb.x + pb.w) continue; rays.push([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]]); }
  const beams = split(rays, 3).map((p, i) => job(pg, `rays${i}`, s.y, s.y + s.h, { x: cx, needs: [sun], order: 2, steps: p.map((q, j) => S.stroke(pg, q, { width: R * .072, c: j % 3 ? [C.yellow, C.yellowLight, C.orange] : [C.orange, C.yellow, C.redLight], body: 1.5, dry: .3, rag: .3 }, 900)) }));
  const [ra, vi] = $$('.paint', el), red = [C.red, C.redLight, C.redDeep];
  const letters = headings(pg, [{ el: ra, colors: red, order: 0, needs: i => i ? [sun] : [] }, { el: vi, colors: red, order: 0, needs: i => i ? [] : [sun] }]);
  // red elephants & party emblem painted onto the yellow sun behind Vijay
  const sRect = [s.x, s.y, s.w, s.h];
  const emblem = split(scrub(s, .25, 58, .56), 3).map((p, i) => job(pg, `sun-emblem${i}`, s.y, s.y + s.h, { x: s.x, order: 0, needs: [sun], steps: p.map(q => S.stroke(pg, q, { mode: 1, src: ['emblem', 'paint'], rect: sRect, lod: .2, width: 58, clip: sRect, body: .5, dry: .05, rag: .12, c: ['#D6121C'] }, 3400)) }));
  // the portrait sits on top of both
  const b = at(pg, $('.portrait')), rect = [b.x, b.y, b.w, b.h], fade = [b.y + b.h * .70, b.y + b.h * .99], clip = [b.x - 20, b.y - 20, b.w - 40, b.h + 40], y0 = b.y, y1 = b.y + b.h;
  const base = { src: ['vijay', 'paint'], rect, mode: 1, clip, clipRag: 44 }, P = (key, paths, o, speed, needs, order = 1, n = 3) => split(paths, n).map((p, i) => job(pg, key + i, y0, y1, { x: b.x, needs, order, kind: o.mode === 2 ? 'pencil' : 'brush', steps: p.map(q => S.stroke(pg, q, { ...base, ...o }, speed)) }));
  const line = P('p-line', scrub(b, .55, 120, .6), { mode: 2, src: ['vijay', 'pencil'], width: 150, c: ['#22222A'], alpha: .92, fade }, 9000, [sun, ...beams, ...emblem, letters[1], letters[2]], 0, 3);
  const block = P('p-block', scrub(b, -.7, 96, .55), { width: 96, lod: 5, body: 1.1, dry: .22, rag: .22, fade, c: ['#8A5236'] }, 5200, line, 0, 5);
  const form = P('p-form', scrub(b, .35, 50, .56), { width: 50, lod: 2.4, body: .8, dry: .22, rag: .18, fade: [fade[0] - b.h * .03, fade[1] - b.h * .06], c: ['#B0714A'] }, 4700, block, 0, 6);
  P('p-fine', scrub({ ...b, h: b.h * .9 }, -.5, 34, .54), { width: 34, lod: 0, body: .24, dry: 0, rag: .1, fade: [fade[0] - b.h * .05, fade[1] - b.h * .09], c: ['#C98A5E'] }, 4800, form, 0, 9);
  washes(pg, $$('.wash', el), C.red, { order: 1, needs: [sun] });
}
function work() {
  const el = $('#work'), pg = pages.work = new Paint.Painting(el, C.canvas), wet = flood(pg, [C.red, '#F0452A', '#9E0A14']), hs = $$('.paint', el);
  headings(pg, hs.map((h, i) => ({ el: h, colors: [C.white, '#FFFFFF', '#FFE489'], needs: wet(at(pg, h).y + at(pg, h).h), rule: '#FFB3A7' })));
  $$('.piece', el).forEach(p => { const b = at(pg, p), fine = picture(pg, p.dataset.id, $('.shot', p), p, wet(b.y + b.h * .7)); washes(pg, [$('.cap', p)], C.red, { tag: p.dataset.id, needs: fine.slice(0, 1) }); });
  washes(pg, $$('.work-top .wash', el), C.yellow, { tag: 'top', needs: wet(at(pg, $('.work-top', el)).y + 200) });
  $$('.apps .wash', el).forEach((a, i) => { const b = at(pg, a); washes(pg, [a], C.yellow, { tag: 'app' + i, needs: wet(b.y + b.h) }); });
}
function story() {
  const el = $('#story'), pg = pages.story = new Paint.Painting(el, C.canvas), hs = $$('.paint', el);
  headings(pg, hs.map(h => ({ el: h, colors: [C.red, C.redLight, C.redDeep] })));
  const rows = $$('.year', el).map(y => at(pg, y)), H = rows[0].h, w = pg.w, gap = rows.length > 1 ? rows[1].y - rows[0].y : 240, pts = [], R = gap / 2, far = Math.max(R * .55, w * .04);
  rows.forEach((r, i) => {
    const y = r.y + H / 2, dir = i % 2 ? -1 : 1, a = dir > 0 ? far + R * .4 : w - far - R * .4, b = w - a, n = Math.max(6, Math.min(24, Math.round(Math.abs(b - a) / 26))), gapX = Math.abs(b - a) / n;
    // keep the points evenly spaced, or the curve kinks where the spacing jumps
    if (!i) for (let x = -H; x < a - gapX * .5; x += gapX) pts.push([x, y]);
    for (let k = 0; k <= n; k++) { const q = k / n; pts.push([a + (b - a) * q, y + Math.sin(q * 10 + i) * H * .035 * Math.sin(q * Math.PI)]); }
    if (i < rows.length - 1) for (let k = 1; k < 16; k++) { const t = k / 16 * Math.PI; pts.push([b + dir * Math.sin(t) * R * .62, y + R * (1 - Math.cos(t))]); }
    else for (let x = gapX; x < far + R + H + gapX; x += gapX) pts.push([b + dir * x, y]);
  });
  let line; const make = () => line = line || new Paint.Stroke(pg, pts, { mode: 3, width: H * 1.02, body: 1.25, dry: 0, rag: .1, pal: [C.red, C.blue, C.green, C.rose, C.violet, C.red], c: [C.red] });
  const L = make().len, per = rows.map((r, i) => i === rows.length - 1 ? 1 : ((r.y - rows[0].y) / gap * (w - 2 * far + R * 1.6) + w - far * .5) / L); let prev = [];
  const cols = [C.red, C.blue, C.green, C.rose, C.violet];
  rows.forEach((r, i) => { const t = job(pg, `story-band${i}`, i ? rows[i - 1].y : r.y, r.y + H, { order: 0, needs: prev, x: i % 2 ? pg.w : 0, steps: [S.part(pg, make, Math.min(1, per[i]), 2300, cols[i], H * 1.02)] }); prev = [t]; const li = $$('li', el)[i]; washes(pg, $$('.wash', li), i ? cols[i] : C.red, { tag: 'y' + i, order: 1, needs: [t] }); });
}
let flagImg = null, flagStage = null, flagCv = null;
function politics() {
  const el = $('#politics'), pg = pages.politics = new Paint.Painting(el, C.canvas), hs = $$('.paint', el);
  headings(pg, hs.map(h => ({ el: h, colors: ['#D6121C', C.red, '#9E0A14'] })));
  washes(pg, $$('.wash', el), '#D6121C', { order: 2 });
  const pole = at(pg, $('.flag-pole', el)), box = $('.flag-box', el), b = at(pg, box), rect = [b.x, b.y, b.w, b.h];
  const stick = job(pg, 'tvk-pole', pole.y, pole.y + pole.h, {
    x: pg.x + pole.x, order: 1,
    steps: [S.stroke(pg, [[pole.x + pole.w * .5, pole.y + pole.h], [pole.x + pole.w * .5, pole.y]], { width: pole.w * 1.15, c: ['#3B2314', '#5D3A1A', '#D4AF37'], body: 1.4, dry: .05, rag: .1 }, 1600)]
  });
  const sketch = split(scrub(b, .4, 90, .62), 2).map((p, i) => job(pg, `tvkflag-pencil${i}`, b.y, b.y + b.h, { x: pg.x + b.x, order: 1, kind: 'pencil', needs: [stick], steps: p.map(q => S.stroke(pg, q, { mode: 2, src: ['tvkflag', 'pencil'], rect, width: 110, c: [C.graphite], alpha: .85, clip: rect }, 3200)) }));
  const rough = split(scrub(b, -.35, 56, .6), 3).map((p, i) => job(pg, `tvkflag-rough${i}`, b.y, b.y + b.h, { x: pg.x + b.x, order: 1, needs: sketch, steps: p.map(q => S.stroke(pg, q, { mode: 1, src: ['tvkflag', 'paint'], rect, lod: 4, width: 56, clip: rect, clipRag: 6, body: 1.1, dry: .2, rag: .15, c: ['#D6121C'] }, 3000)) }));
  const fine = split(scrub(b, .12, 34, .55, .03), 3).map((p, i) => job(pg, `tvkflag-fine${i}`, b.y, b.y + b.h, { x: pg.x + b.x, order: 1, needs: rough, steps: p.map(q => S.stroke(pg, q, { mode: 1, src: ['tvkflag', 'paint'], rect, lod: .2, width: 34, clip: rect, clipRag: 6, body: .35, dry: 0, rag: .1, c: ['#FFC20E'] }, 3400)) }));
  flagStage = $('.flag-stage', el); flagCv = $('.flag-wave', el);
  const lastFine = fine[fine.length - 1], prevDone = lastFine.onDone;
  lastFine.onDone = () => { prevDone(); if (flagStage && !Crew.state.still) flagStage.classList.add('waving'); };
  if (!flagImg) { flagImg = new Image(); flagImg.src = PICTURES.tvkflag.paint; }
}
function waveFlag(sec) {
  if (!flagCv || !flagImg || !flagImg.complete || !flagStage || !flagStage.classList.contains('waving')) return;
  const dw = flagCv.clientWidth | 0, dh = flagCv.clientHeight | 0; if (!dw || !dh) return;
  if (flagCv.width !== dw || flagCv.height !== dh) { flagCv.width = dw; flagCv.height = dh; }
  const ctx = flagCv.getContext('2d'), pad = 14, fh = dh - pad * 2, iw = flagImg.naturalWidth, ih = flagImg.naturalHeight;
  ctx.clearRect(0, 0, dw, dh);
  for (let x = 0; x < dw; x += 2) {
    const u = x / dw, wave = Math.sin(u * 5.6 - sec * 3.8) * 11 * u, shade = Math.cos(u * 5.6 - sec * 3.8) * .12 * u;
    ctx.drawImage(flagImg, Math.floor(u * iw), 0, Math.max(1, Math.ceil(2 / dw * iw)), ih, x, pad + wave, 2.5, fh);
    if (shade !== 0) { ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`; ctx.fillRect(x, pad + wave, 2.5, fh); }
  }
}
let easel;
function play() {
  const el = $('#paint-me'), pg = pages.play = new Paint.Painting(el, C.canvas), wet = flood(pg, [C.yellow, '#FFD02E', '#FFAE12'], { toEdge: true }), hs = $$('.paint', el), all = wet(1e9);
  headings(pg, hs.map(h => ({ el: h, colors: [C.red, C.redLight, C.redDeep], needs: wet(at(pg, h).y + at(pg, h).h) })));
  washes(pg, $$('.wash', el), C.red, { needs: all });
  const box = $('.easel', el), f = framed(pg, 'front', box, box, all, 'easel');
  $$('.tubes button', el).forEach((b, i) => { const r = at(pg, b), cx = r.x + r.w / 2, cy = r.y + r.h / 2, q = r.w / 62, p = []; for (let k = 0; k < 34; k++) p.push([cx + Math.cos(k * .42) * k * .52 * q, cy + Math.sin(k * .42) * k * .52 * q]); job(pg, `tube${i}`, r.y, r.y + r.h, { x: r.x + pg.x, order: 2, needs: all, steps: [S.stroke(pg, p, { width: 23 * q, c: TUBES[i].slice(1), body: 2.1, dry: 0, rag: .16 }, 420)] }); });
  easel = { pg, ...f };
}
function spotlight(id, darkBg) {
  const el = $('#' + id), pg = pages[id] = new Paint.Painting(el, C.canvas), hs = $$('.paint', el);
  const wet = darkBg ? flood(pg, [C.red, '#F0452A', '#9E0A14'], { toEdge: true }) : null;
  const needs = wet ? wet(at(pg, el).y + 200) : [];
  headings(pg, hs.map(h => ({ el: h, colors: darkBg ? [C.white, '#FFFFFF', '#FFE489'] : [C.red, C.redLight, C.redDeep], needs: wet ? wet(at(pg, h).y + at(pg, h).h) : [], rule: darkBg ? '#FFB3A7' : undefined })));
  washes(pg, $$('.wash', el), darkBg ? C.yellow : C.red, { needs, tag: id + '-w' });
  const frame = $('.spot-frame', el), card = $('.spot-card', el), b = at(pg, card);
  const fine = picture(pg, id, frame, card, wet ? wet(b.y + b.h * .6) : []);
  const last = fine[fine.length - 1], prevDone = last.onDone;
  last.onDone = () => { prevDone(); checkSpotVideo(frame); };
}
function checkSpotVideo(frame) {
  if (!frame || Crew.state.still) return;
  const v = $('video', frame), id = frame.dataset.id;
  const done = Crew.tasks.filter(t => t.key.startsWith(id + '-')).every(t => t.done);
  const r = frame.getBoundingClientRect(), inView = r.top < innerHeight * .92 && r.bottom > innerHeight * .08;
  if (done && inView) { v.play().then(() => frame.classList.add('playing')).catch(() => {}); }
  else if (!inView) { frame.classList.remove('playing'); v.pause(); }
}
function voteSection() {
  const el = $('#vote'), pg = pages.vote = new Paint.Painting(el, C.canvas), hs = $$('.paint', el);
  headings(pg, hs.map(h => ({ el: h, colors: [C.red, C.redLight, C.redDeep] })));
  washes(pg, $$('.wash', el), C.red, { order: 1 });
}
let voteOrder = null, voteCount = +(localStorage.getItem('vijay_votes_40k') || 0), paintedCount = 0;
const VOTE_COLS = 100, VOTE_ROWS = 100, VOTE_TOTAL = VOTE_COLS * VOTE_ROWS, VOTE_BASE = 1200;
const VOTE_API = 'https://abacus.jasoncameron.dev';
const VOTE_NS = 'cm-vijay-anna.vercel.app', VOTE_KEY = 'vijay-40k-votes';
function initVoteMosaic() {
  const cv = $('#vote-mosaic'), btn = $('#vote-btn'), countEl = $('#vote-count'), fillEl = $('#vote-fill'), hintEl = $('#vote-hint'), pingEl = $('#vote-ping');
  if (!cv || !btn) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cw = W / VOTE_COLS, ch = H / VOTE_ROWS;
  let hasVoted = localStorage.getItem('vijay_voted_v1') === '1', busy = false;
  const img = new Image();
  img.onload = () => {
    const tmp = document.createElement('canvas'); tmp.width = VOTE_COLS; tmp.height = VOTE_ROWS;
    const tc = tmp.getContext('2d');
    const sc = Math.min(VOTE_COLS / img.naturalWidth, VOTE_ROWS / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    tc.drawImage(img, (VOTE_COLS - dw) / 2, (VOTE_ROWS - dh) / 2, dw, dh);
    const px = tc.getImageData(0, 0, VOTE_COLS, VOTE_ROWS).data;

    // 40,000 cells sorted outward from one single center point (cx, cy)
    const cx = VOTE_COLS * 0.5, cy = VOTE_ROWS * 0.45, list = [];
    for (let r = 0; r < VOTE_ROWS; r++) {
      for (let c = 0; c < VOTE_COLS; c++) {
        const i = (r * VOTE_COLS + c) * 4, a = px[i + 3];
        const dx = c - cx, dy = r - cy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const col = a > 30 ? `rgb(${px[i]},${px[i + 1]},${px[i + 2]})` : '#F7D24A';
        list.push({ c, r, dist, ang, col });
      }
    }
    list.sort((a, b) => a.dist - b.dist || a.ang - b.ang);
    voteOrder = list;

    // Draw faint unrevealed 40,000-word VIJAY grid
    ctx.fillStyle = '#F7F7F5'; ctx.fillRect(0, 0, W, H);
    ctx.font = `700 ${Math.floor(ch * 0.52)}px "Instrument Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(58, 58, 66, 0.16)';
    for (let k = 0; k < VOTE_TOTAL; k++) {
      const cell = list[k];
      ctx.fillText('VIJAY', (cell.c + 0.5) * cw, (cell.r + 0.5) * ch);
    }

    const paintCell = k => {
      const cell = voteOrder[k]; if (!cell) return;
      const x = cell.c * cw, y = cell.r * ch;
      ctx.fillStyle = '#FFFDF8'; ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = cell.col;
      ctx.fillText('VIJAY', x + cw * 0.5, y + ch * 0.5);
    };

    const applyTotal = (n, popLast = false) => {
      const target = Math.min(VOTE_TOTAL, Math.max(0, n | 0));
      voteCount = target;
      localStorage.setItem('vijay_votes_40k', target);
      while (paintedCount < target) { paintCell(paintedCount); paintedCount++; }
      countEl.textContent = voteCount.toLocaleString();
      fillEl.style.width = `${(voteCount / VOTE_TOTAL) * 100}%`;
      if (popLast && target > 0 && pingEl) {
        const cell = voteOrder[target - 1];
        if (cell) {
          pingEl.style.left = `${(cell.c + 0.5) / VOTE_COLS * 100}%`;
          pingEl.style.top = `${(cell.r + 0.5) / VOTE_ROWS * 100}%`;
          pingEl.classList.remove('pop'); void pingEl.offsetWidth; pingEl.classList.add('pop');
        }
      }
      if (voteCount >= VOTE_TOTAL) {
        btn.disabled = true; btn.textContent = '10,000 REVEALED!';
        hintEl.textContent = 'All 10,000 VIJAY segments revealed!';
      } else if (hasVoted) {
        btn.disabled = true; btn.textContent = 'Voted ✓';
        hintEl.textContent = '1 vote per person — your VIJAY vote is recorded!';
      }
    };

    applyTotal(Math.max(VOTE_BASE, voteCount), false);

    const fetchGlobal = async () => {
      try {
        const r = await fetch(`${VOTE_API}/get/${VOTE_NS}/${VOTE_KEY}`, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (typeof d.value === 'number') applyTotal(VOTE_BASE + d.value, false);
      } catch {}
    };
    fetchGlobal();
    setInterval(fetchGlobal, 15000);

    btn.addEventListener('click', async () => {
      if (!voteOrder || hasVoted || busy || voteCount >= VOTE_TOTAL) return;
      busy = true; btn.disabled = true; btn.textContent = 'Voting...';
      try {
        const r = await fetch(`${VOTE_API}/hit/${VOTE_NS}/${VOTE_KEY}`, { cache: 'no-store' });
        if (!r.ok) throw new Error('Vote failed');
        const d = await r.json();
        hasVoted = true;
        localStorage.setItem('vijay_voted_v1', '1');
        applyTotal(typeof d.value === 'number' ? VOTE_BASE + d.value : voteCount + 1, true);
      } catch {
        btn.disabled = false; btn.textContent = 'VOTE';
        hintEl.textContent = 'Network issue — please tap VOTE again.';
      } finally { busy = false; }
    });
  };
  img.src = PICTURES.vijay.paint;
}
function hello() {
  const el = $('#hello'), pg = pages.hello = new Paint.Painting(el, C.yellow), plan = sunsetPlan(pg.w, pg.h), keep = [...$$('.paint', el), ...$$('.wash', el)].map(e => at(pg, e)), size = n => Math.ceil(n / (innerWidth < 760 ? 14 : 11));
  const lay = (name, list, n, speed, needs) => split(list, n).map((p, i) => { const ys = p.map(q => q.pts[0][1]); return job(pg, `sunset-${name}${i}`, Math.min(...ys), Math.max(...ys) + 20, { needs, order: 0, x: pg.x + p[0].pts[0][0], swarm: true, steps: p.map(q => S.stroke(pg, q.pts, q.o, speed)) }); });
  // leave room for the words
  plan.top = plan.top.filter(q => !q.pts.some(([x, y]) => keep.some(b => x > b.x - 26 && x < b.x + b.w + 26 && y > b.y - 14 && y < b.y + b.h + 14)));
  const under = lay('under', plan.base[0], size(plan.base[0].length * 6), 4200, []), base = lay('base', plan.base[1], size(plan.base[1].length * 6), 4200, under), mid = lay('mid', plan.mid, size(plan.mid.length), 2700, base), top = lay('top', plan.top, size(plan.top.length), 1100, mid);
  const under2 = e => { const b = at(pg, e); return mid.filter(t => t.top - pg.y < b.y + b.h + 20 && t.bottom - pg.y > b.y - 20); };
  headings(pg, $$('.paint', el).map(h => ({ el: h, colors: [C.white, '#FFFFFF', '#FFE489'], needs: under2(h), order: 1, rule: '#FFFFFF' })));
  $$('.wash', el).forEach((w, i) => washes(pg, [w], C.yellow, { needs: under2(w), order: 1, tag: 'h' + i }));
}

/* ---- build, and rebuild when the window changes ---------------------- */
let width = 0;
function build() {
  width = root.clientWidth; Paint.clear(); Crew.reset(); easel = null; Paint.resize(); Brushes.resize();
  hero(); work(); story(); politics(); play(); spotlight('launch', true); spotlight('rampwalk', false); voteSection(); hello();
  Crew.hire('wide', 1); Crew.hire('pencil', 3); Crew.hire('brush', SITE.brushes - 1); swarmed = false;
  Crew.tasks.filter(t => t.redo).forEach(t => Crew.instant(t)); count();
}
let swarmed = false;
function count() { const [a, b] = Crew.progress(); $('#done').textContent = a; $('#total').textContent = b; }
Crew.changed = count;
let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (root.clientWidth !== width || innerWidth > 820) build(); }, 220); });
$('#paint').addEventListener('webglcontextlost', e => e.preventDefault());
$('#paint').addEventListener('webglcontextrestored', () => { Paint.setup(); build(); });

function again() {
  finished.clear(); if (flagStage) flagStage.classList.remove('waving'); $$('.spot-frame').forEach(f => { f.classList.remove('playing'); const v = $('video', f); if (v) { v.pause(); v.currentTime = 0; } }); $$('.washed').forEach(e => { e.classList.remove('washed'); e.classList.add('wash'); e.style.removeProperty('--w'); });
  $$('.wash').forEach(e => e.style.removeProperty('--w')); root.classList.add('touring'); scrollTo(0, 0); build(); requestAnimationFrame(() => root.classList.remove('touring'));
}

/* ---- your turn ------------------------------------------------------- */
const mine = new Crew.Agent('brush'); Object.assign(mine, { kind: 'flat', handle: '#B3201A', tip: '#17161A', on: false, z: 26 });
let tube = 0, live = null, trail = [];
$$('.tubes button').forEach((b, i) => b.addEventListener('click', () => { tube = i; $$('.tubes button').forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }));
const box = $('.easel'), local = e => [e.pageX - easel.pg.x, e.pageY - easel.pg.y], brushW = () => +$('#size').value * Math.min(1, innerWidth / 900 + .3);
box.addEventListener('pointerenter', e => { mine.on = true; mine.x = e.pageX; mine.y = e.pageY; });
box.addEventListener('pointerleave', () => { if (!live) mine.on = false; });
box.addEventListener('pointerdown', e => {
  if (!easel || !easel.sketch.every(t => t.done)) return; box.setPointerCapture(e.pointerId); mine.on = true; trail = [local(e)]; mine.tx = e.pageX; mine.ty = e.pageY;
  live = new Paint.Stroke(easel.pg, [trail[0], [trail[0][0] + .5, trail[0][1]]], { width: brushW(), c: TUBES[tube].slice(1), body: 1.35, dry: 0, rag: .16, clip: easel.rect, live: true });
});
box.addEventListener('pointermove', e => {
  mine.tx = e.pageX; mine.ty = e.pageY; if (!live) return;
  for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) { const p = local(q), l = trail[trail.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 5) trail.push([l[0] + (p[0] - l[0]) * .75, l[1] + (p[1] - l[1]) * .75]); }
});
const lift = e => { live = null; if (e.pointerType === 'touch') mine.on = false; }; box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
function minePaint(dt) {
  if (!mine.on) return; const px = mine.x, py = mine.y, k = 1 - Math.exp(-dt * 26);
  if (live && trail.length > 2) { const u = live.u; live.setPath(trail.length > 3 ? Paint.curve(trail) : trail); live.u = Math.min(u, live.len); live.paintTo(live.len - live.o.width * .12); }
  mine.x += ((mine.tx ?? mine.x) - mine.x) * k; mine.y += ((mine.ty ?? mine.y) - mine.y) * k; mine.z += ((live ? 0 : 26) - mine.z) * k; mine.size += (Math.max(9, brushW() * .84) - mine.size) * k; mine.len = mine.length(mine.size); mine.paint = TUBES[tube][1]; mine.load = .72;
  const vx = (mine.x - px) / dt, vy = (mine.y - py) / dt; mine.vx += (vx - mine.vx) * .3; mine.vy += (vy - mine.vy) * .3; const v = Math.hypot(mine.vx, mine.vy), B = live ? mine.len * .16 * Math.min(1, v / 500) : 0;
  mine.bx += ((v > 5 ? mine.vx / v * B : 0) - mine.bx) * .3; mine.by += ((v > 5 ? mine.vy / v * B : 0) - mine.by) * .3;
  if (v > 60) { const r = Math.atan2(mine.vy, mine.vx), d = ((r - mine.roll) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2; mine.roll += d * .25; }
  if (live) Crew.state.press += Math.min(2, v / 400);
}
$('#wipe').addEventListener('click', () => {
  for (const t of Crew.tasks) if (/^easel-(prime|pencil)/.test(t.key)) { t.done = false; t.busy = false; t.steps.forEach(s => s.live = null); Crew.agents.forEach(a => a.task === t && a.drop()); finished.delete(t.key); } count();
});
$('#save').addEventListener('click', () => {
  if (!easel) return; const [x, y, w, h] = easel.rect, cv = Paint.snapshot(easel.pg, x, y, w, h, 1400 / w), a = document.createElement('a');
  a.download = 'vijay-painted-by-me.png'; a.href = cv.toDataURL('image/png'); a.click();
});

/* ---- video on hover --------------------------------------------------- */
$$('.piece').forEach(p => {
  const v = $('video', p), done = () => Crew.tasks.filter(t => t.key.startsWith(p.dataset.id + '-')).every(t => t.done);
  const on = () => { if (done() && !Crew.state.still) v.play().then(() => p.classList.add('playing')).catch(() => {}); }, off = () => { p.classList.remove('playing'); setTimeout(() => p.classList.contains('playing') || v.pause(), 600); };
  p.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on()); p.addEventListener('pointerleave', off); p.addEventListener('focus', on); p.addEventListener('blur', off);
});

/* ---- autoplay spotlight videos when scrolled into view ------------------ */
const spotObs = new IntersectionObserver(entries => {
  entries.forEach(e => checkSpotVideo(e.target));
}, { threshold: [0, 0.15, 0.5] });
$$('.spot-frame').forEach(f => spotObs.observe(f));

/* ---- controls --------------------------------------------------------- */
const SPEEDS = [1, 2, .5]; let tour = qs.has('tour');
const pause = () => { Crew.state.paused = !Crew.state.paused; $('#pause').textContent = Crew.state.paused ? 'Resume' : 'Pause'; };
const speed = () => { Crew.state.speed = SPEEDS[(SPEEDS.indexOf(Crew.state.speed) + 1) % 3]; $('#speed').textContent = `${Crew.state.speed}×`.replace('0.5', '½'); };
const sound = () => { const on = Sound.toggle(); $('#sound').textContent = on ? 'Sound on' : 'Sound off'; $('#sound').setAttribute('aria-pressed', on); };
const bgm = $('#bgm'), musicBtn = $('#music'), gate = $('#audio-gate'), allowBtn = $('#allow-audio'), skipBtn = $('#skip-audio'); let musicWanted = true;
const syncMusic = () => { const on = bgm && !bgm.paused && !bgm.muted; musicBtn.textContent = on ? 'Music on' : 'Music off'; musicBtn.setAttribute('aria-pressed', on); if (on && gate) gate.hidden = true; };
const unlockAudio = () => {
  if (!bgm) return;
  musicWanted = true; bgm.muted = false; bgm.volume = 0.75;
  bgm.play().then(syncMusic).catch(() => { if (gate && musicWanted) gate.hidden = false; });
};
const startMusic = () => { if (bgm && musicWanted && (bgm.paused || bgm.muted)) unlockAudio(); };
const toggleMusic = () => { if (!bgm) return; if (bgm.paused || bgm.muted) { unlockAudio(); } else { musicWanted = false; bgm.pause(); syncMusic(); } };
if (bgm) {
  bgm.muted = false; bgm.volume = 0.75;
  bgm.play().then(syncMusic).catch(() => { if (gate) gate.hidden = false; });
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'click']) addEventListener(ev, startMusic, { passive: true });
  if (allowBtn) allowBtn.addEventListener('click', e => { e.stopPropagation(); unlockAudio(); if (gate) gate.hidden = true; });
  if (skipBtn) skipBtn.addEventListener('click', e => { e.stopPropagation(); musicWanted = false; bgm.pause(); syncMusic(); if (gate) gate.hidden = true; });
  bgm.addEventListener('play', syncMusic); bgm.addEventListener('pause', syncMusic);
}
$('#pause').onclick = pause; $('#speed').onclick = speed; $('#music').onclick = toggleMusic; $('#sound').onclick = sound; $('#again').onclick = again;
const shareBtn = $('#share');
if (shareBtn) shareBtn.onclick = async () => {
  const data = { title: 'CM Thalapathy Vijay', text: 'Developed by Inmy Solution', url: location.href };
  if (navigator.share) { try { await navigator.share(data); return; } catch {} }
  try { await navigator.clipboard.writeText(location.href); shareBtn.textContent = 'Link copied!'; setTimeout(() => shareBtn.textContent = 'Share this page', 2000); } catch {}
};
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input')) return; const k = e.key.toLowerCase();
  if (k === ' ' && e.target === document.body) { e.preventDefault(); pause(); } else if (k === 's') speed(); else if (k === 'm') sound(); else if (k === 'r') again(); else if (k === 'h') document.body.classList.toggle('clean'); else if (k === 't') tour = !tour; else if (k === 'f') document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
});
for (const n of ['wheel', 'touchstart', 'pointerdown']) addEventListener(n, () => tour = false, { passive: true });
addEventListener('pointermove', e => { Paint.lamp.tx = e.clientX / innerWidth; Paint.lamp.ty = e.clientY / innerHeight * .8 - .1; }, { passive: true });

/* the hands-free tour waits for the paint, then moves on */
let ty = 0, tv = 0;
function drive(dt) {
  if (!tour) { ty = scrollY; tv = 0; root.classList.remove('touring'); return; }
  root.classList.add('touring'); const max = root.scrollHeight - innerHeight; if (Math.abs(ty - scrollY) > 4) ty = scrollY;
  const want = Crew.waiting() ? 0 : innerHeight * .62; tv += (want - tv) * (1 - Math.exp(-dt * 3)); ty = Math.min(max, ty + tv * dt); scrollTo(0, ty);
  if (ty >= max - 1 && !Crew.waiting()) tour = false;
}
const bar = $('.bar'), secs = $$('main section'), links = $$('.bar nav a'); let lastY = 0;
function header() {
  const y = scrollY; let cur = secs[0]; for (const s of secs) if (s.offsetTop <= y + 60) cur = s;
  bar.classList.toggle('light', cur.dataset.ink === 'light'); bar.classList.toggle('moved', y > 60); if (Math.abs(y - lastY) > 6) { bar.classList.toggle('away', y > lastY && y > innerHeight * .4); lastY = y; }
  links.forEach(a => a.hash === '#' + cur.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}

build();
initVoteMosaic();
let last = performance.now();
function frame(t) {
  const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t;
  drive(dt); Crew.update(dt); minePaint(dt);
  if (!swarmed && !Crew.state.still && Crew.tasks.some(j => j.swarm && !j.done && j.top < scrollY + innerHeight * .9)) { swarmed = true; Crew.hire('brush', innerWidth < 760 ? 12 : SITE.swarm, { temp: true }); }
  Paint.render(); waveFlag(t / 1000); const list = Crew.agents.filter(a => a.seen).map(a => ({ ...a, y: a.y - scrollY })); if (mine.on) list.push({ ...mine, y: mine.y - scrollY });
  list.sort((a, b) => a.y - b.y); Brushes.draw(list); Sound.update(Crew.state.activity, t / 1000); header(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.Studio = { build, again, finished };
})();
