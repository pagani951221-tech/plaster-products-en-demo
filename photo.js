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
    const near = (el, b) => el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: RM ? 'instant' : 'smooth' });
  ['tile', 'edge'].forEach(k => { const el = $('#' + k); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) near(el, b); }); });
  if (innerWidth <= 900) document.fonts.ready.then(() => ['tile', 'edge'].forEach(k => { const el = $('#' + k), b = $('[aria-pressed=true]', el); el.scrollLeft = b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2; }));
  build();
    $('#form').addEventListener('submit', e => {
    e.preventDefault(); const [w, d, a, b] = TABLE[S.dim], n = TILE[S.tile][0];
    location.href = mail('firehearthman@gmail.com', `Fire hearth, ${w} x ${d}`, `Hello,\n\nI'd like a quote for this hearth:\n\nType: ${S.kind} (${S.kind === 'Ash' ? 30 : 50} mm thick)\nShape: ${S.shape}\nSize: ${w} mm wide x ${d} mm deep\nTile: ${S.tile}, ${n} x ${n}\nEdge: ${S.edge}\nPublished price: $${S.kind === 'Ash' ? a : b} GST inclusive\n\nMy fire (make and model):\nDelivery address:\n\nThank you`); $('#note').textContent = 'Your email app should be open with the message ready. Check it, then send.';
  });

  /* ---- a rose to describe. scene.js draws it, from the same carving as the one at the top ---- */
  const R = { petals: 8, rings: 4, size: 900 }, LIM = { petals: [5, 12, 1], rings: [0, 5, 1], size: [450, 1200, 50] };
  const say = () => { $$('.step').forEach(s => { const k = s.dataset.id, [a, b] = LIM[k], x = $$('button', s); $('output', s).textContent = R[k] + (k === 'size' ? ' mm' : ''); x[0].disabled = R[k] <= a; x[1].disabled = R[k] >= b; }); $('#askrose').href = mail('plasterproduct@gmail.com', 'Ceiling rose', `Hello,\n\nI'm interested in a ceiling rose, something like this:\n\nLeaves: ${R.petals}\nMoulded rings: ${R.rings}\nWidth: about ${R.size} mm\n\nRoom and address:\n\nCould you tell me what you have close to it, and what it costs?\n\nThank you`); window.drawRose?.(R); };
  $$('.step').forEach(s => $$('button', s).forEach((b, i) => b.addEventListener('click', () => { const k = s.dataset.id, [a, z, n] = LIM[k]; R[k] = clamp(R[k] + (i ? n : -n), a, z); say(); }))); window.ROSE = R; say();

    const day = new Date().toLocaleDateString('en-NZ', { weekday: 'long', timeZone: 'Pacific/Auckland' }); $$('#hours tr')[{ Thursday: 1, Friday: 2, Saturday: 3, Sunday: 3 }[day] ?? 0].classList.add('now');
  const lb = $('#lightbox'); $$('.bphoto').forEach(b => b.addEventListener('click', () => { const i = $('img', lb); i.src = b.dataset.full; i.alt = b.dataset.alt; lb.showModal(); })); lb.addEventListener('click', e => { if (e.target.tagName !== 'IMG') lb.close(); });
})();

// The rose that somebody describes, drawn from its three numbers: leaves, moulded rings, width
window.drawRose = R => {
  const s = document.querySelector('#rosev'), r = 292 * Math.sqrt(R.size / 1200), I = r * .27, O = r * (.93 - .075 * R.rings), step = (r - O) / (R.rings + .6), n = R.petals, a = Math.PI / n, w = O * Math.sin(a) * .86;
  const leaf = `M0 ${-I}C${-w * .9} ${-I - (O - I) * .32} ${-w} ${-O * .82} 0 ${-O * .97}C${w} ${-O * .82} ${w * .9} ${-I - (O - I) * .32} 0 ${-I}Z`, vein = `M0 ${-I * 1.1}V${-O * .86}`;
  const ring = (q, k) => `<circle r="${q}" fill="none" stroke="#9d9a93" stroke-width="${k}" transform="translate(${k * .22} ${k * .3})" opacity=".8"/><circle r="${q}" fill="none" stroke="#fdfcf9" stroke-width="${k}"/><circle r="${q - k * .28}" fill="none" stroke="#c9c5bc" stroke-width="${k * .16}"/>`;
  s.innerHTML = `<defs><radialGradient id="pg" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#fffefb"/><stop offset=".6" stop-color="#ece9e2"/><stop offset="1" stop-color="#cfcbc1"/></radialGradient></defs><circle r="${r}" fill="#00000022" transform="translate(9 13)"/><circle r="${r}" fill="url(#pg)"/>` + Array.from({ length: R.rings }, (_, i) => ring(O + step * (i + .8), step * .62)).join('') + `<circle r="${O}" fill="#e3e0d8"/>` + Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 * i / n})"><path d="${leaf}" fill="#8f8b82" opacity=".55" transform="translate(3 4)"/><path d="${leaf}" fill="url(#pg)" stroke="#b9b5ab" stroke-width="1.4"/><path d="${vein}" stroke="#bcb8ae" stroke-width="2.4" stroke-linecap="round"/></g>`).join('') + ring(I * .92, I * .16) + `<circle r="${I * .74}" fill="url(#pg)" stroke="#b5b1a7" stroke-width="1.5"/><circle r="${I * .2}" fill="#8e8a81"/>`;
};
drawRose(window.ROSE);
// The change: the old picture turns into a ceiling rose. Its rings turn against each other and give way from the middle outwards.
const PV = {
  d: 1900, w: .55,
  swap({ box, a, b, W, H, mv, el, copy }) {
    const D = Math.hypot(W, H) / 2 + 6, X = W / 2, Y = (H - 60) / 2, n = 5, at = i => D * ((i + 1) / n) ** 1.12;
    for (let i = n - 1; i >= 0; i--) {
      const r = at(i), q = i ? at(i - 1) - 1.5 : 0, h = r - q, t = .05 + .085 * i, m = `radial-gradient(circle closest-side,transparent ${q - .6}px,#000 ${q + .6}px)`;
      const k = el('fxl', box, `left:${X - r}px;top:${Y - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%${i ? `;-webkit-mask:${m};mask:${m}` : ''}`);
      copy(a, k, r - X, r - Y);
      // the moulding: a rounded edge on both sides, and flutes on every second ring
      mv(el('fxh', k, `background:radial-gradient(circle closest-side,transparent ${q}px,rgba(40,44,50,.6) ${q + 1}px,rgba(255,255,255,.75) ${q + h * .07}px,rgba(255,255,255,.12) ${q + h * .17}px,rgba(255,255,255,0) ${r - h * .26}px,rgba(255,255,255,.85) ${r - h * .14}px,rgba(255,255,255,.3) ${r - h * .07}px,rgba(40,44,50,.62) ${r}px)${i % 2 ? `,repeating-conic-gradient(rgba(255,255,255,.42) 0 ${2.6}deg,rgba(255,255,255,0) 4deg,rgba(40,44,50,.34) 6.4deg,rgba(255,255,255,.42) 7.5deg)` : ''}`), { opacity: 0 }, { opacity: 1 }, 0, .16, 'ease-out');
      mv(k, [{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'none', opacity: 1, offset: t, easing: 'cubic-bezier(.5,0,.4,1)' }, { transform: `rotate(${(i % 2 ? -1 : 1) * 46}deg)`, opacity: 1, offset: t + .3, easing: 'cubic-bezier(.4,0,.7,1)' }, { transform: `rotate(${(i % 2 ? -1 : 1) * 78}deg)`, opacity: 0, offset: t + .54 }, { transform: `rotate(${(i % 2 ? -1 : 1) * 78}deg)`, opacity: 0, offset: 1 }]);
    }
    return b;
  }
};

// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  const span = () => show.offsetHeight - innerHeight, at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
