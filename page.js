// The page round the picture: the hearth tool, the rose form, the header and the photo.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.Core = { RM, $, $$, clamp };
  const mail = (to, subject, body) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  // a finger going sideways moves the thing under it, up and down still scrolls the page. grab() returns what to do with the distance
  const slide = (el, grab) => { let s = null; el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.isPrimary) s = { x: e.clientX, y: e.clientY, f: grab() }; }); el.addEventListener('pointermove', e => { if (!s || !e.isPrimary) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (s.on || Math.abs(dx) > 6) { s.on = true; s.f(dx, dy); } }); ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { if (s && s.on && s.f.end) s.f.end(); s = null; })); };

  /* ---- hearths: the price list drives the picture ---- */
  const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const TILE = { 'Matt Black': [200, 0, '#2C2C2D', '#2C2C2D'], 'Matt Charcoal': [200, 0, '#4D4E50', '#4D4E50'], 'Light Brown Fleck': [450, 1, '#B09A80', '#7D6650'], 'Black Charcoal Slate': [300, 2, '#34383C', '#565B60'], 'Marble White Grey': [300, 3, '#E4E3E1', '#8E8E92'], 'Charcoal Cloud': [600, 4, '#5B5D60', '#7D7F82'] };
  const EDGE = { 'Black alloy': ['#29292A', -1], 'White alloy': ['#EDEDEB', -1], 'Silver alloy': ['#C9CCD0', 0], 'Gold alloy': ['#CFAE62', 0], 'Solid timber': ['#7C4A30', 1] };
  // published table, GST inclusive: [width, depth, ash, insulated]
  const TABLE = [[900, 900, 350, 370], [900, 1000, 350, 370], [1000, 1000, 350, 400], [1000, 1100, 395, 430], [1100, 1100, 395, 430], [1100, 1200, 420, 470], [1200, 1100, 420, 470], [1200, 1200, 420, 470]];
  const S = { kind: 'Ash', shape: 'Standard, wall', dim: 4, tile: 'Black Charcoal Slate', edge: 'Silver alloy' }, slug = s => s.toLowerCase().replace(/\W+/g, '-');
  $('#dim tbody').innerHTML = TABLE.map(([w, d, a, b], i) => `<tr><th scope="row"><svg class="ic" viewBox="0 0 28 28" aria-hidden="true"><path/></svg>${w} x ${d}<i>&nbsp;mm</i></th>${[['Ash', a], ['Insulated', b]].map(([k, p]) => `<td><button type="button" data-i="${i}" data-k="${k}" aria-label="${k}, ${w} x ${d} mm, $${p}">$${p}</button></td>`).join('')}</tr>`).join('');
  $('#dim').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.dim = +b.dataset.i; S.kind = b.dataset.k; build(); } });
  $$('.kind button').forEach(b => b.addEventListener('click', () => { S.kind = b.dataset.k; build(); }));
  const group = (id, list, html) => list.forEach(v => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html(v); b.dataset.v = v; b.addEventListener('click', () => { S[id] = v; build(); }); $('#' + id).append(b); });
  group('shape', ['Standard, wall', 'Square', 'Corner', 'Rectangle'], v => `<svg class="ic" viewBox="0 0 28 28" aria-hidden="true"><path/></svg>${v}`); const pic = v => `<picture><source media="(max-width:900px)" srcset="img/s-${slug(v)}-m.webp"><img src="img/s-${slug(v)}.jpg" alt="" width="96" height="96"></picture>`;
  group('tile', Object.keys(TILE), v => `${pic(v)}<span>${v}<small>${TILE[v][0]} x ${TILE[v][0]}</small></span>`); group('edge', Object.keys(EDGE), v => `${pic(v)}<span>${v}${v === 'Solid timber' ? '<small>stained to rimu</small>' : ''}</span>`);
  const outline = (w, d, shape = S.shape) => { if (shape === 'Corner') { const q = 2 ** -.5; return [[0, 0], [w, 0], [w, d * .42], [w * .42, d], [0, d]].map(([a, b]) => [(a - b) * q, (a + b) * q]); } const k = shape === 'Standard, wall' ? Math.min(w, d) * .23 : 0; return k ? [[-w / 2, 0], [w / 2, 0], [w / 2, d - k], [w / 2 - k, d], [-w / 2 + k, d], [-w / 2, d - k]] : [[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]]; };
  // the same outline from above, to scale, for the small plans on a phone
  const plan = (w, d, shape) => { const o = outline(w, d, shape), m = [0, 1].map(j => { const v = o.map(q => q[j]); return (Math.min(...v) + Math.max(...v)) / 2; }), k = shape === 'Corner' ? .0168 : .0205; return 'M' + o.map(q => q.map((v, j) => (14 + (v - m[j]) * k).toFixed(1)).join(' ')).join('L') + 'Z'; };
  // the outline as six edges for the renderer, metres
  const planes = o => { const c = [0, 1].map(j => o.reduce((s, q) => s + q[j], 0) / o.length), E = o.map((a, i) => { const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], d = n[0] * a[0] + n[1] * a[1]; if (n[0] * c[0] + n[1] * c[1] > d) { n = n.map(v => -v); d = -d; } return [...n, d / 1000]; }); while (E.length < 6) E.push(E[0]); return { v3: new Float32Array(E.flat()) }; };
  // a square needs equal sides and a rectangle doesn't, so the other sizes step aside
  const fits = i => S.shape === 'Square' ? TABLE[i][0] === TABLE[i][1] : S.shape === 'Rectangle' ? TABLE[i][0] !== TABLE[i][1] : true;
  let st = null, view = null;
  // a size, struck in chalk
  const chalk = (g, u, sm, a, b, txt) => { g.strokeStyle = g.fillStyle = '#1F4B86'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 6 * u, (b[0] - a[0]) / l * 6 * u]; [a, b].forEach(p => { g.beginPath(); g.moveTo(p[0] - n[0], p[1] - n[1]); g.lineTo(p[0] + n[0], p[1] + n[1]); g.stroke(); }); g.font = `600 ${(sm ? 15 : 17) * u}px "Hanken Grotesk", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width + 14 * u, th = (sm ? 22 : 26) * u, m = [clamp((a[0] + b[0]) / 2, tw / 2 + 4, g.canvas.width - tw / 2 - 4), Math.min((a[1] + b[1]) / 2, g.canvas.height - th / 2 - 3)]; g.fillStyle = '#F4F5F3'; g.fillRect(m[0] - tw / 2, m[1] - th / 2, tw, th); g.fillStyle = '#1F4B86'; g.fillText(txt, m[0], m[1] + u); };
  const marks = (g, at) => {
    const [w, d] = TABLE[S.dim], sm = $('#slab').clientWidth < 600, u = g.canvas.width / $('#slab').clientWidth, cor = S.shape === 'Corner', q = 2 ** -.5;
    const lab = (a, b, txt) => chalk(g, u, sm, a, b, txt);
    if (cor) { const o = 90; lab(at((d * .42 - d) * 0 + w * q + o * q, 0, w * q - o * q), at(o * q + w * .30, 0, w * .30 - o * q), `${w} mm`); lab(at(-d * q - o * q, 0, d * q - o * q), at(-o * q - d * .30, 0, d * .30 - o * q), `${d} mm`); }
    else { lab(at(-w / 2, 0, d + 95), at(w / 2, 0, d + 95), `${w} mm`); lab(at(w / 2 + 95, 0, 0), at(w / 2 + 95, 0, d), `${d} mm`); }
  };
  function build() {
    if (!fits(S.dim)) S.dim = TABLE.map((_, i) => i).filter(fits).sort((a, b) => Math.abs(a - S.dim) - Math.abs(b - S.dim))[0];
    const [w, d, ash, ins] = TABLE[S.dim], th = S.kind === 'Ash' ? 30 : 50, [n, kind, c1, c2] = TILE[S.tile], [ec, wd] = EDGE[S.edge], cor = S.shape === 'Corner', o = outline(w, d);
    $$('#dim button').forEach(b => { b.disabled = !fits(+b.dataset.i); b.setAttribute('aria-pressed', +b.dataset.i === S.dim && b.dataset.k === S.kind); }); ['shape', 'tile', 'edge'].forEach(k => $$('#' + k + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S[k])));
    $('#form').dataset.kind = S.kind; $$('.kind button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.kind)); $$('#dim tbody tr').forEach((r, i) => { r.classList.toggle('on', i === S.dim); $('path', r).setAttribute('d', plan(TABLE[i][0], TABLE[i][1], S.shape)); });
    $('.tag b').textContent = `$${S.kind === 'Ash' ? ash : ins}`; $('.tag span').textContent = `${S.kind}\n${w} x ${d} mm`; [['shape', S.shape], ['tile', `${S.tile}, ${n}\u00a0x\u00a0${n}`], ['edge', S.edge]].forEach(([k, t]) => $(`#${k}`).previousElementSibling.lastElementChild.textContent = t);
    $('#spec').textContent = `$${S.kind === 'Ash' ? ash : ins}. ${S.kind}, ${w} x ${d} mm, ${S.tile} tile, ${S.edge.toLowerCase()} edge.`;
    st = { corner: cor, zc: (cor ? Math.max(...o.map(q => q[1])) * .47 : d * .40) / 1000, marks }; st.u = { th: th / 1000, cor: +cor, zc: st.zc, tn: n / 1000, kind, lip: wd > 0 ? .032 : .011, wood: wd, toff: cor ? 0 : Math.round(w / n) % 2 ? n / 2000 : 0, E: planes(o), ca: lin(c1), cb: lin(c2), ea: lin(ec) }; view && view.redo();
  }
  $$('#shape button').forEach(b => $('path', b).setAttribute('d', plan(b.dataset.v === 'Rectangle' ? 1200 : 1050, b.dataset.v === 'Rectangle' ? 850 : 1050, b.dataset.v)));
  // sliding across the picture steps through the published sizes
  slide($('.view'), () => { const L = TABLE.map((_, i) => i).filter(fits), at = L.indexOf(S.dim); return dx => { const i = L[clamp(at + Math.round(dx / 34), 0, L.length - 1)]; if (i === S.dim) return; S.dim = i; $('.view').classList.add('used'); if (!RM) navigator.vibrate?.(8); build(); }; });
  const near = (el, b) => el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: RM ? 'instant' : 'smooth' });
  ['tile', 'edge'].forEach(k => { const el = $('#' + k); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) near(el, b); }); });
  if (innerWidth <= 900) document.fonts.ready.then(() => ['tile', 'edge'].forEach(k => { const el = $('#' + k), b = $('[aria-pressed=true]', el); el.scrollLeft = b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2; }));
  build();
  // the hearth is drawn by its own three files. They come when the visitor gets near, or stands still before that
  const load = f => new Promise((y, n) => { const s = document.createElement('script'); s.src = f; s.onload = y; s.onerror = n; document.head.append(s); });
  const still = () => { $('#chg').remove(); $('#slab').setAttribute('aria-label', 'Picture of a tiled hearth under a wood burner'); };
  { let done = 0; const go = async () => { if (done++) return; try { for (const f of ['rose.js', 'trace.js', 'hearth.js']) await load(f); if (!window.Hearth) return still(); Plaster.lit = true; view = Hearth($('#slab'), () => st); view.redo(); } catch { still(); } };
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: '120% 0px' }).observe($('#hearths')); }
  $('#form').addEventListener('submit', e => {
    e.preventDefault(); const [w, d, a, b] = TABLE[S.dim], n = TILE[S.tile][0];
    location.href = mail('firehearthman@gmail.com', `Fire hearth, ${w} x ${d}`, `Hello,\n\nI'd like a quote for this hearth:\n\nType: ${S.kind} (${S.kind === 'Ash' ? 30 : 50} mm thick)\nShape: ${S.shape}\nSize: ${w} mm wide x ${d} mm deep\nTile: ${S.tile}, ${n} x ${n}\nEdge: ${S.edge}\nPublished price: $${S.kind === 'Ash' ? a : b} GST inclusive\n\nMy fire (make and model):\nDelivery address:\n\nThank you`); $('#note').textContent = 'Your email app should be open with the message ready. Check it, then send.';
  });

  /* ---- a rose to describe. scene.js draws it, from the same carving as the one at the top ---- */
  const R = { petals: 8, rings: 4, size: 900 }, LIM = { petals: [5, 12, 1], rings: [0, 5, 1], size: [450, 1200, 50] };
  const say = () => { $$('.step').forEach(s => { const k = s.dataset.id, [a, b] = LIM[k], x = $$('button', s); $('output', s).textContent = R[k] + (k === 'size' ? ' mm' : ''); x[0].disabled = R[k] <= a; x[1].disabled = R[k] >= b; }); $('#askrose').href = mail('plasterproduct@gmail.com', 'Ceiling rose', `Hello,\n\nI'm interested in a ceiling rose, something like this:\n\nLeaves: ${R.petals}\nMoulded rings: ${R.rings}\nWidth: about ${R.size} mm\n\nRoom and address:\n\nCould you tell me what you have close to it, and what it costs?\n\nThank you`); window.drawRose?.(R); };
  $$('.step').forEach(s => $$('button', s).forEach((b, i) => b.addEventListener('click', () => { const k = s.dataset.id, [a, z, n] = LIM[k]; R[k] = clamp(R[k] + (i ? n : -n), a, z); say(); }))); window.ROSE = R; say();

  /* ---- the story: words and picture always change together. Until scene.js has a stop ready ('live': the rose, 'all': the rest), its still stands there ---- */
  const show = $('.show'), root = document.documentElement, caps = $$('.caps>li'), stills = $$('.still'), WORDS = [[-1, .5], [.74, 2.5], [2.57, 4.5], [4.57, innerWidth > innerHeight * .95 ? 5.7 : 5.6], [innerWidth > innerHeight * .95 ? 6.02 : 5.85, 9]];
  const story = () => {
    if (root.classList.contains('no3d')) return;
    const r = show.getBoundingClientRect(), f = clamp(-r.top / Math.max(1, r.height - innerHeight)) * 6.5, at = f < .6 ? 0 : f < 2.6 ? 1 : f < 4.6 ? 2 : f < 5.6 ? 3 : 4, up = root.classList.contains(at ? 'all' : 'live');
    const k = up ? WORDS.findIndex(([a, b]) => f >= a && f < b) : at;
    caps.forEach((e, i) => e.classList.toggle('on', i === k)); stills.forEach((e, i) => e.classList.toggle('on', !up && i === at));
  };
  for (const t of ['scroll', 'resize', 'story']) addEventListener(t, story, { passive: true }); story();
  const day = new Date().toLocaleDateString('en-NZ', { weekday: 'long', timeZone: 'Pacific/Auckland' }); $$('#hours tr')[{ Thursday: 1, Friday: 2, Saturday: 3, Sunday: 3 }[day] ?? 0].classList.add('now');
  const lb = $('#lightbox'); $$('.photo').forEach(b => b.addEventListener('click', () => { const i = $('img', lb); i.src = b.dataset.full; i.alt = b.dataset.alt; lb.showModal(); })); lb.addEventListener('click', e => { if (e.target.tagName !== 'IMG') lb.close(); });
})();
