/* api.js — Lapisan komunikasi cepat: dedupe in-flight, auto-batch baca,
   cache SWR (memori; hanya data non-medis di localStorage), epoch tulis. */
(function () {
  'use strict';
  const cfg = window.APP_CONFIG || {};
  const READ = /^(boot|me\.|dash\.|laporan\.|pub\.(jadwal|monitor|verifikasi))|\.(list|get|cari|riwayat|tagihan|data|semua|peringatan|kuota|tiket|rekap|belumLunas|mutasi)$/;
  const PERSIST = /^(boot|obat\.list|jadwal\.list|admin\.tarif\.list)$/; // non-PHI saja
  const mem = new Map(), inflight = new Map(), queue = [];
  let epoch = 0, tm = null, token = '', uid = '';
  const API = { stats: { last: 0, n: 0, batch: 0 }, onAuth: null, onNet: null };
  const store = (k, v) => { try { v === null ? (localStorage.removeItem(k), sessionStorage.removeItem(k)) : (API.remember ? localStorage : sessionStorage).setItem(k, v); } catch (e) { } };
  const load = k => { try { return sessionStorage.getItem(k) || localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  token = load('sk_token'); API.remember = !!localStorage.getItem('sk_token');
  API.setToken = (t, userId, remember) => { token = t || ''; uid = userId || ''; API.remember = !!remember; mem.clear(); if (!t) { store('sk_token', null); store('sk_uid', null); clearPersist(); } else { store('sk_token', t); store('sk_uid', uid); } };
  API.hasToken = () => !!token;
  API.uid = () => uid || load('sk_uid');
  function clearPersist() { try { Object.keys(localStorage).forEach(k => { if (k.indexOf('sk_c_') === 0) localStorage.removeItem(k); }); } catch (e) { } }
  function keyOf(a, d) { return a + '|' + JSON.stringify(d || {}); }
  function pget(k) { try { const r = localStorage.getItem('sk_c_' + API.uid() + '_' + k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function pset(k, v) { try { localStorage.setItem('sk_c_' + API.uid() + '_' + k, JSON.stringify(v)); } catch (e) { } }

  async function post(body, retry) {
    if (!cfg.GAS_URL || /GANTI_DENGAN/.test(cfg.GAS_URL)) throw Object.assign(new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js'), { code: 'CONFIG' });
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000), t0 = performance.now();
    try {
      const res = await fetch(cfg.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token }, body)), signal: ac.signal });
      const j = await res.json();
      API.stats.last = Math.round(performance.now() - t0); API.stats.n++; API.stats.srv = j.ms;
      if (API.onNet) API.onNet(true);
      return j;
    } catch (e) {
      if (e.code === 'CONFIG') throw e;
      if (retry) { await new Promise(r => setTimeout(r, 700)); return post(body, false); }
      if (API.onNet) API.onNet(false);
      throw Object.assign(new Error(navigator.onLine === false ? 'Anda sedang offline.' : 'Gagal terhubung ke server. Periksa internet.'), { code: 'NET' });
    } finally { clearTimeout(to); }
  }
  function handle(j) {
    if (j && j.success) return j.data;
    if (j && j.code === 'AUTH' && API.onAuth) API.onAuth();
    throw Object.assign(new Error((j && j.message) || 'Terjadi kesalahan.'), { code: j && j.code });
  }
  function flush() {
    tm = null; const q = queue.splice(0, queue.length);
    if (!q.length) return;
    if (q.length === 1) { post({ action: q[0].a, data: q[0].d }, true).then(j => { try { q[0].res(handle(j)); } catch (e) { q[0].rej(e); } }, q[0].rej); return; }
    API.stats.batch++;
    post({ action: 'batch', calls: q.map(x => ({ action: x.a, data: x.d })) }, true).then(j => {
      if (!j.success) { q.forEach(x => x.rej(new Error(j.message))); return handle(j); }
      j.data.results.forEach((r, i) => { try { q[i].res(handle(r)); } catch (e) { q[i].rej(e); } });
    }, e => q.forEach(x => x.rej(e)));
  }
  // Baca: dedupe + auto-batch dalam satu tick
  function read(a, d) {
    const k = epoch + '|' + keyOf(a, d);
    if (inflight.has(k)) return inflight.get(k);
    const p = new Promise((res, rej) => { queue.push({ a, d: d || {}, res, rej }); if (!tm) tm = setTimeout(flush, 0); });
    inflight.set(k, p); const done = () => inflight.delete(k); p.then(done, done);
    return p;
  }
  API.call = function (a, d, o) {
    o = o || {};
    if (!READ.test(a) || /^(auth\.|pub\.daftarOnline)/.test(a)) {
      epoch++; mem.forEach((v, k) => { if (!PERSIST.test(k.split('|')[0])) mem.delete(k); });
      return post({ action: a, data: d || {} }, false).then(j => { const r = handle(j); return r; });
    }
    return read(a, d).then(r => { mem.set(keyOf(a, d), { t: Date.now(), e: epoch, data: r }); if (PERSIST.test(a)) pset(keyOf(a, d), r); return r; });
  };
  // Stale-While-Revalidate: cb(data, dariCache). TTL dalam ms.
  API.swr = function (a, d, cb, ttl) {
    ttl = ttl === undefined ? 8000 : ttl;
    const k = keyOf(a, d); let c = mem.get(k);
    if (!c && PERSIST.test(a)) { const p = pget(k); if (p) c = { t: 0, e: -1, data: p }; }
    let last = c ? JSON.stringify(c.data) : null;
    if (c) cb(c.data, true);
    if (c && Date.now() - c.t < ttl && c.e === epoch) return Promise.resolve(c.data);
    return API.call(a, d).then(r => { const s = JSON.stringify(r); if (s !== last) cb(r, false); return r; }).catch(e => { if (!c) throw e; if (e.code !== 'NET') throw e; return c.data; });
  };
  API.peek = (a, d) => { const c = mem.get(keyOf(a, d)); return c ? c.data : null; };
  API.prefetch = (a, d) => { const c = mem.get(keyOf(a, d)); if (!c || Date.now() - c.t > 8000) API.call(a, d).catch(() => { }); };
  API.invalidate = () => { epoch++; mem.forEach((v, k) => { if (!PERSIST.test(k.split('|')[0])) mem.delete(k); }); };
  API.ping = () => fetch(cfg.GAS_URL + '?ping').then(r => r.json());
  // Panggilan publik (tanpa token)
  API.pub = (a, d) => post({ action: a, data: d || {}, token: '' }, false).then(handle);
  window.API = API;
})();
