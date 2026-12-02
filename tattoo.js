/* Creative Skin: menu, gallery filter + lightbox, WhatsApp booking, open-now, lazy pen illustration. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const WA = '27684225262', RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- header + mobile menu ----------
  const bar = $('#top-bar'), burger = $('#burger'), menu = $('#menu');
  const onScroll = () => bar.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open; document.body.classList.toggle('locked', open);
    if (open) $('a', menu).focus();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width:821px)').addEventListener('change', e => { if (e.matches && !menu.hidden) setMenu(false); });

  // ---------- reveal on scroll ----------
  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  // ---------- gallery filter ----------
  let items = $$('.gi'), curFilter = 'all'; const btns = $$('#filters .f'), count = $('#count');
  const NAMES = { all: 'all styles', realism: 'black & grey realism', portrait: 'portrait', memorial: 'memorial & dates', floral: 'floral & fine-line', lettering: 'lettering', anime: 'anime' };
  function filter(f, scroll) {
    curFilter = f; let n = 0;
    items.forEach(li => { const show = f === 'all' || li.dataset.cats.split(' ').includes(f); li.hidden = !show; if (show) n++; });
    btns.forEach(b => { const on = b.dataset.f === f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    count.textContent = `Showing ${n} of ${items.length} pieces (${NAMES[f]})`;
    if (scroll) $('#work').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  }
  btns.forEach(b => b.addEventListener('click', () => filter(b.dataset.f)));
  // ---------- live gallery from Supabase (falls back to the static list in the HTML if anything fails) ----------
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  (async function loadWorks() {
    const C = window.CS_SUPABASE; if (!C || !('fetch' in window)) return;
    try {
      const ctl = 'AbortController' in window ? new AbortController() : null, to = setTimeout(() => ctl && ctl.abort(), 6000);
      const r = await fetch(`${C.url}/rest/v1/works?select=image_path,caption,style,also_styles,placement,alt_text,width,height&published=eq.true&order=sort_order.asc,created_at.desc`,
        { headers: { apikey: C.key }, signal: ctl ? ctl.signal : undefined });
      clearTimeout(to);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rows = await r.json();
      if (!Array.isArray(rows) || !rows.length) throw new Error('no rows');
      const KEYS = Object.keys(NAMES);
      const html = rows.filter(w => w && w.image_path && KEYS.includes(w.style)).map(w => {
        const cats = [w.style, ...(w.also_styles || [])].filter(k => KEYS.includes(k));
        const cap = [w.caption || NAMES[w.style].replace(/^./, c => c.toUpperCase()), w.placement].filter(Boolean).join(' \u00b7 ');
        const src = `${C.url}/storage/v1/object/public/${C.bucket}/${w.image_path.split('/').map(encodeURIComponent).join('/')}`;
        const dim = w.width && w.height ? ` width="${+w.width}" height="${+w.height}"` : '';
        const alt = w.alt_text || `Tattoo by Creative Skin: ${cap}`;
        return `<li class="gi" data-cats="${esc(cats.join(' '))}"><button type="button" class="gb" data-cap="${esc(cap)}" aria-label="View larger: ${esc(cap)}"><img src="${esc(src)}"${dim} loading="lazy" decoding="async" alt="${esc(alt)}"><span class="gc">${esc(cap)}</span></button></li>`;
      }).join('');
      if (!html) throw new Error('nothing renderable');
      $('#gal').innerHTML = html; items = $$('.gi'); filter(curFilter);
    } catch (e) { /* keep the static gallery */ }
  })();

  $$('[data-filter]').forEach(b => b.addEventListener('click', () => filter(b.dataset.filter, true)));
  filter('all');

  // ---------- lightbox ----------
  const lb = $('#lb'), lbImg = $('#lb-img'), lbCap = $('#lb-cap'); let cur = 0, opener = null;
  const vis = () => items.filter(li => !li.hidden);
  function show(i) {
    const list = vis(); cur = (i + list.length) % list.length;
    const b = $('.gb', list[cur]), im = $('img', b);
    lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; lbImg.width = im.width; lbImg.height = im.height; lbCap.textContent = b.dataset.cap; lb.dataset.cap = b.dataset.cap;
  }
  $('#gal').addEventListener('click', e => {
    const b = e.target.closest('.gb'); if (!b) return;
    opener = b; show(vis().indexOf(b.parentElement));
    lb.showModal(); document.body.classList.add('locked');
  });
  const closeLb = () => lb.close();
  lb.addEventListener('close', () => { document.body.classList.remove('locked'); if (opener) opener.focus(); });
  $('#lb-close').addEventListener('click', closeLb);
  $('#lb-prev').addEventListener('click', () => show(cur - 1));
  $('#lb-next').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let sx = 0, sy = 0;
  lb.addEventListener('touchstart', e => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  lb.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  $('#lb-book').addEventListener('click', e => { e.preventDefault(); prefill('I want something like: ' + (lb.dataset.cap || '') + '. '); closeLb(); goBook(); });


  // ---------- mobile booking dock: hide while the form, menu or lightbox is in view ----------
  const dock = $('#dock'), bookSec = $('#book');
  if (dock && bookSec && 'IntersectionObserver' in window) {
    const syncDock = (hide) => dock.classList.toggle('off', !!hide);
    const ioD = new IntersectionObserver(([e]) => syncDock(e.isIntersecting || !menu.hidden || (lb && lb.open)), { threshold: .18 });
    ioD.observe(bookSec);
    const bump = () => { /* re-evaluate on menu/lightbox by class; IO handles the form */ };
    burger.addEventListener('click', bump);
  }

  // ---------- WhatsApp booking ----------
  const form = $('#book-form'), send = $('#wa-send'), prev = $('#wa-preview'), err = $('#b-err');
  const val = id => ($(id).value || '').trim(), radio = n => { const r = $(`input[name=${n}]:checked`, form); return r ? r.value : ''; };
  const day = $('#b-day');
  const tomorrow = new Date(Date.now() + 864e5); day.min = tomorrow.getFullYear() + '-' + String(tomorrow.getMonth() + 1).padStart(2, '0') + '-' + String(tomorrow.getDate()).padStart(2, '0');
  function dayText() {
    if (!day.value) return 'Flexible';
    const [y, m, d] = day.value.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function message() {
    return [
      'Hi Creative Skin, I would like to book a tattoo.',
      '',
      'Name: ' + (val('#b-name') || '(your name)'),
      'Idea: ' + (val('#b-idea') || '(describe your idea)'),
      'Placement: ' + (val('#b-place') || 'Not sure yet'),
      'Size: ' + (radio('size') || 'Not sure yet'),
      'Preferred day: ' + dayText(),
      'Preferred time: ' + (radio('time') || 'Flexible'),
      '',
      'I am 18 or older. I understand the R260 deposit secures my booking once you confirm my day and time. I will send reference photos in this chat.'
    ].join('\n');
  }
  function update() { const m = message(); prev.textContent = m; send.href = `https://wa.me/${WA}?text=${encodeURIComponent(m)}`; }
  form.addEventListener('input', update); form.addEventListener('change', update); update();
  function problems() {
    const p = [];
    if (!val('#b-name')) p.push(['#b-name', 'your name']);
    if (!val('#b-idea')) p.push(['#b-idea', 'your idea']);
    if (!$('#b-18').checked) p.push(['#b-18', 'confirm you are 18 or older']);
    if (!$('#b-consent').checked) p.push(['#b-consent', 'tick the consent box']);
    return p;
  }
  send.addEventListener('click', e => {
    const p = problems(); $$('.invalid', form).forEach(x => x.classList.remove('invalid'));
    if (p.length) {
      e.preventDefault();
      p.forEach(([id]) => $(id).classList.add('invalid'));
      err.hidden = false; err.textContent = 'Almost there. Please add: ' + p.map(x => x[1]).join(', ') + '.';
      $(p[0][0]).focus();
    } else { err.hidden = true; update(); }
  });
  function prefill(text) { const t = $('#b-idea'); if (!t.value.trim() || t.dataset.pre === t.value) { t.value = text; t.dataset.pre = text; update(); } }
  const goBook = () => { $('#book').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); setTimeout(() => { const t = $('#b-idea'); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); }, RM ? 0 : 500); };
  $$('[data-idea]').forEach(b => b.addEventListener('click', () => { prefill(b.dataset.idea); goBook(); }));

  // ---------- open now (Africa/Johannesburg, 08:00-18:00 daily) ----------
  (function () {
    const el = $('#open-now'); if (!el) return;
    try {
      const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Johannesburg', hour: 'numeric', hour12: false }).format(new Date()) % 24;
      const open = h >= 8 && h < 18; el.textContent = open ? 'Open now, closes 18:00' : 'Closed now, opens 08:00'; el.classList.add(open ? 'on' : 'off');
    } catch (e) { /* ignore */ }
  })();

  // ---------- pen illustration: still by default; frame sequence only on desktop, loaded lazily ----------
  (function () {
    const fig = $('#pen-fig'), cv = $('#pen'), still = $('#pen-still'); if (!fig || !cv) return;
    const saveData = navigator.connection && navigator.connection.saveData;
    if (RM || saveData || !(matchMedia('(min-width:900px)').matches && !matchMedia('(pointer:coarse)').matches) || !('IntersectionObserver' in window)) return;
    const ctx = cv.getContext('2d'); let N = 97, frames = [], loaded = [], started = false, tick = false;
    const nearest = i => { i = clamp(Math.round(i), 0, N - 1); if (loaded[i]) return frames[i]; for (let d = 1; d < N; d++) { if (loaded[i - d]) return frames[i - d]; if (loaded[i + d]) return frames[i + d]; } return null; };
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); };
    const draw = () => {
      tick = false; const r = fig.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh - r.top) / (vh + r.height)), f = clamp((p - .12) / .76) * (N - 1);
      const a = Math.floor(f), b = Math.min(N - 1, a + 1), u = f - a, A = nearest(a); if (!A) return;
      const fit = im => { const s = Math.min(cv.width / im.width, cv.height / im.height); const w = im.width * s, h = im.height * s; ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); };
      ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height); fit(A);
      if (u > .02 && loaded[b] && b !== a) { ctx.globalAlpha = u; fit(frames[b]); ctx.globalAlpha = 1; }
    };
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
    async function load() {
      try {
        const man = (await (await fetch('v2/pen/manifest.json')).json())[innerWidth <= 1100 ? 'sm' : 'lg']; N = man.count;
        size(); cv.hidden = false; addEventListener('scroll', req, { passive: true }); addEventListener('resize', () => { size(); req(); });
        for (const ch of man.chunks) {
          const buf = await (await fetch(ch.file)).arrayBuffer();
          await Promise.all(ch.frames.map(([i, off, len]) => new Promise(res => { const im = new Image(); im.onload = () => { frames[i] = im; loaded[i] = 1; req(); if (still) still.style.visibility = 'hidden'; res(); }; im.onerror = res; im.src = URL.createObjectURL(new Blob([buf.slice(off, off + len)], { type: 'image/webp' })); })));
        }
      } catch (e) { cv.hidden = true; }
    }
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting && !started) { started = true; io.disconnect(); load(); } }, { rootMargin: '300px' }).observe(fig);
  })();
})();
