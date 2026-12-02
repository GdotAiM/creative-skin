/* Creative Skin admin: magic-link login, post new work, manage gallery. Talks to Supabase with the public key;
   row-level security + the `admins` table decide who may write. */
(() => {
  'use strict';
  const C = window.CS_SUPABASE;
  const $ = (s, r = document) => r.querySelector(s);
  const STYLES = { realism: 'Black & grey realism', portrait: 'Portrait', memorial: 'Memorial & dates', floral: 'Floral & fine-line', lettering: 'Lettering', anime: 'Anime' };
  const MAX_PX = 1600, MAX_BYTES = 5 * 1024 * 1024;
  const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');

  const sb = window.supabase.createClient(C.url, C.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
  });

  const views = ['loading', 'login', 'sent', 'denied', 'app'];
  const show = v => { views.forEach(n => { $('#v-' + n).hidden = n !== v; }); $('#signout').hidden = !(v === 'app' || v === 'denied'); };
  const statusEl = $('#status'); let statusT;
  function say(kind, text, keep) {
    clearTimeout(statusT); statusEl.className = 'status ' + kind; statusEl.textContent = text; statusEl.hidden = !text;
    if (text && kind === 'ok' && !keep) statusT = setTimeout(() => { statusEl.hidden = true; }, 7000);
    if (text) statusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const busy = (btn, on, label) => { btn.disabled = on; if (label) btn.textContent = on ? label : btn.dataset.label; };
  document.querySelectorAll('button.gold').forEach(b => { b.dataset.label = b.textContent; });
  const errText = e => (e && (e.message || e.error_description)) || 'Something went wrong. Please try again.';

  // ---------- auth ----------
  let routedFor = null;
  async function route(session) {
    if (!session) { routedFor = null; show('login'); return; }
    if (routedFor === session.user.id) return; routedFor = session.user.id;
    show('loading');
    const { data, error } = await sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
    if (error) { say('err', 'Could not check your access: ' + errText(error), true); show('login'); return; }
    if (!data) { $('#denied-email').textContent = session.user.email || 'this account'; show('denied'); return; }
    show('app'); loadWorks();
  }

  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#email').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('err', 'Please enter a valid email address.'); $('#email').focus(); return; }
    const btn = $('#login-btn'); busy(btn, true, 'Sending…'); say('info', '');
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: REDIRECT, shouldCreateUser: false } });
    busy(btn, false, true);
    if (error) {
      const m = /signups? not allowed|otp_disabled|not found/i.test(error.message || '') ? "That email isn't set up for this site. Ask Hilda to add you." : /rate|seconds|too many/i.test(error.message || '') ? 'Too many tries. Wait a minute, then try again.' : errText(error);
      say('err', m); return;
    }
    say('info', ''); $('#sent-to').textContent = email; show('sent');
  });
  $('#sent-back').addEventListener('click', () => { say('info', ''); show('login'); $('#email').focus(); });
  const signOut = async () => { routedFor = null; await sb.auth.signOut(); say('info', ''); show('login'); };
  $('#signout').addEventListener('click', signOut); $('#denied-out').addEventListener('click', signOut);

  // ---------- image resize / compress ----------
  async function toBitmap(file) {
    if ('createImageBitmap' in window) {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* fall through */ }
    }
    return await new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => rej(new Error('That file could not be read as a photo.')); i.src = u; });
  }
  async function compress(file) {
    const bmp = await toBitmap(file), w0 = bmp.width, h0 = bmp.height, k = Math.min(1, MAX_PX / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const blob = type => new Promise(r => cv.toBlob(r, type, 0.82));
    let b = await blob('image/webp'), ext = 'webp';
    if (!b || b.type !== 'image/webp') { b = await blob('image/jpeg'); ext = 'jpg'; }
    if (!b) throw new Error('Could not process that photo.');
    if (b.size > MAX_BYTES) { b = await new Promise(r => cv.toBlob(r, b.type, 0.6)); }
    if (!b || b.size > MAX_BYTES) throw new Error('That photo is still too large after shrinking. Try a different one.');
    return { blob: b, ext, width: w, height: h };
  }

  // ---------- post new work ----------
  const photo = $('#photo'), prev = $('#preview'), pinfo = $('#photo-info'); let prepared = null, prevUrl = null;
  photo.addEventListener('change', async () => {
    prepared = null; if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = null; }
    const f = photo.files && photo.files[0];
    if (!f) { prev.hidden = true; $('#pick-empty').hidden = false; pinfo.hidden = true; return; }
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) { say('err', 'Please choose a photo (JPG, PNG, WebP or HEIC).'); photo.value = ''; return; }
    pinfo.hidden = false; pinfo.textContent = 'Preparing photo…';
    try {
      prepared = await compress(f);
      prevUrl = URL.createObjectURL(prepared.blob); prev.src = prevUrl; prev.hidden = false; $('#pick-empty').hidden = true;
      pinfo.textContent = `Ready: ${prepared.width}×${prepared.height}, ${Math.round(prepared.blob.size / 1024)} KB (shrunk to upload fast).`;
    } catch (e) { prev.hidden = true; $('#pick-empty').hidden = false; pinfo.hidden = true; photo.value = ''; say('err', errText(e)); }
  });

  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  $('#post-form').addEventListener('submit', async e => {
    e.preventDefault();
    const style = $('#style').value, caption = $('#caption').value.trim(), placement = $('#placement').value.trim();
    if (!photo.files[0]) { say('err', 'Please choose a photo first.'); return; }
    if (!prepared) { say('err', 'The photo is still being prepared. Wait a moment and try again.'); return; }
    if (!STYLES[style]) { say('err', 'Please choose a style.'); $('#style').focus(); return; }
    const btn = $('#post-btn'); busy(btn, true, 'Posting…'); say('info', 'Uploading your photo…', true);
    const path = `uploads/${uuid()}.${prepared.ext}`;
    try {
      const up = await sb.storage.from(C.bucket).upload(path, prepared.blob, { contentType: prepared.blob.type, cacheControl: '31536000', upsert: false });
      if (up.error) throw up.error;
      const { data: first } = await sb.from('works').select('sort_order').order('sort_order', { ascending: true }).limit(1);
      const top = first && first.length ? first[0].sort_order - 10 : 10;
      const label = caption || STYLES[style];
      const ins = await sb.from('works').insert({
        image_path: path, caption: caption || null, style, placement: placement || null, sort_order: top, published: true,
        alt_text: `Tattoo by Creative Skin: ${label}${placement ? ', ' + placement : ''}`, width: prepared.width, height: prepared.height
      });
      if (ins.error) { await sb.storage.from(C.bucket).remove([path]); throw ins.error; }
      say('ok', 'Posted! It will show on the website within a minute.');
      $('#post-form').reset(); photo.value = ''; prepared = null; prev.hidden = true; $('#pick-empty').hidden = false; pinfo.hidden = true;
      if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = null; }
      loadWorks();
    } catch (err) {
      say('err', /row-level security|permission|not authorized|403/i.test(errText(err)) ? 'Not allowed: your account cannot post work.' : 'Could not post: ' + errText(err), true);
    } finally { busy(btn, false, true); }
  });

  // ---------- manage list ----------
  let works = [];
  const pubUrl = p => `${C.url}/storage/v1/object/public/${C.bucket}/${p.split('/').map(encodeURIComponent).join('/')}`;
  async function loadWorks() {
    const { data, error } = await sb.from('works').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false });
    if (error) { say('err', 'Could not load your work: ' + errText(error), true); return; }
    works = data || []; render();
  }
  function render() {
    const ul = $('#works'); ul.textContent = '';
    $('#empty').hidden = works.length > 0; $('#list-count').textContent = works.length ? `(${works.length})` : '';
    works.forEach((w, i) => {
      const li = document.createElement('li'); li.className = 'w' + (w.published ? '' : ' off');
      const img = document.createElement('img'); img.src = pubUrl(w.image_path); img.alt = w.alt_text || w.caption || 'Tattoo'; img.loading = 'lazy';
      const info = document.createElement('div');
      const h = document.createElement('h3'); h.textContent = w.caption || STYLES[w.style];
      const m = document.createElement('p'); m.className = 'meta'; m.textContent = [STYLES[w.style], w.placement].filter(Boolean).join(' · ');
      info.append(h, m);
      if (!w.published) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = 'Hidden'; info.append(b); }
      const acts = document.createElement('div'); acts.className = 'acts';
      const mk = (txt, label, fn, cls, dis) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-label', label + ': ' + (w.caption || STYLES[w.style])); if (cls) b.className = cls; b.disabled = !!dis; b.addEventListener('click', () => fn(b)); return b; };
      acts.append(
        mk('↑ Up', 'Move up', () => move(i, -1), '', i === 0),
        mk('↓ Down', 'Move down', () => move(i, 1), '', i === works.length - 1),
        mk(w.published ? 'Hide' : 'Show', w.published ? 'Hide' : 'Show', () => toggle(w)),
        mk('Delete', 'Delete', () => del(w), 'del'));
      li.append(img, info, acts); ul.append(li);
    });
  }
  const lock = on => document.querySelectorAll('#works button').forEach(b => { b.disabled = on; });
  async function move(i, d) {
    const j = i + d; if (j < 0 || j >= works.length) return;
    const arr = works.slice(); [arr[i], arr[j]] = [arr[j], arr[i]];
    lock(true);
    const ups = arr.map((w, idx) => ({ w, so: (idx + 1) * 10 })).filter(x => x.w.sort_order !== x.so);
    const res = await Promise.all(ups.map(x => sb.from('works').update({ sort_order: x.so }).eq('id', x.w.id)));
    const bad = res.find(r => r.error);
    if (bad) say('err', 'Could not move it: ' + errText(bad.error), true); else say('ok', 'Order updated.');
    await loadWorks();
  }
  async function toggle(w) {
    lock(true);
    const { error } = await sb.from('works').update({ published: !w.published }).eq('id', w.id);
    if (error) say('err', 'Could not change it: ' + errText(error), true); else say('ok', w.published ? 'Hidden from the website.' : 'Now showing on the website.');
    await loadWorks();
  }
  async function del(w) {
    if (!confirm('Delete this piece for good? This cannot be undone.\n\n' + (w.caption || STYLES[w.style]))) return;
    lock(true);
    const { error } = await sb.from('works').delete().eq('id', w.id);
    if (error) { say('err', 'Could not delete it: ' + errText(error), true); await loadWorks(); return; }
    await sb.storage.from(C.bucket).remove([w.image_path]);
    say('ok', 'Deleted.'); await loadWorks();
  }

  // ---------- start ----------
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'SIGNED_IN') { if (location.hash || location.search) history.replaceState(null, '', location.pathname); setTimeout(() => route(session), 0); }
    if (ev === 'SIGNED_OUT') { routedFor = null; show('login'); }
  });
  (async () => {
    const qs = new URLSearchParams(location.hash.replace(/^#/, '') || location.search);
    if (qs.get('error_description')) { say('err', 'That sign-in link did not work: ' + qs.get('error_description').replace(/\+/g, ' ') + '. Request a new one.', true); history.replaceState(null, '', location.pathname); }
    const { data } = await sb.auth.getSession();
    if (data.session) route(data.session); else if (!/access_token=/.test(location.hash)) show('login');
  })();
})();
