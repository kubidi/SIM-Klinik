/* app.js — Shell, router keep-alive, prefetch, polling adaptif, tema, PWA. */
(function () {
  'use strict';
  const E = U.esc, Pages = window.Pages = window.Pages || {};
  const PUBLIC = ['login', 'daftar', 'monitor', 'verifikasi'];
  const PRE = { beranda: [['antrean.list', {}]], antrean: [['antrean.list', {}]], pasien: [['pasien.list', { limit: 50 }]], rme: [['antrean.list', {}]], farmasi: [['resep.list', {}]], kasir: [['kasir.belumLunas', {}], ['kasir.list', {}]], obat: [['obat.list', {}]], jadwal: [['jadwal.list', {}]], tindaklanjut: [['tl.list', {}]], 'saya-antrean': [['me.antrean', {}]] };
  const $ = s => document.querySelector(s);
  const App = window.App = Object.assign(window.App || {}, { user: null, ref: null, menu: [], cur: null });
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  const ls = { get: k => safe(() => localStorage.getItem(k)), set: (k, v) => safe(() => localStorage.setItem(k, v)) };

  // ---- Tema ----
  const theme = ls.get('sk_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const setTheme = t => { document.documentElement.setAttribute('data-theme', t); ls.set('sk_theme', t); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b1220' : '#0369a1'; };
  setTheme(theme);

  // ---- Router ----
  const parse = () => { const h = (location.hash || '').replace(/^#\/?/, ''), p = h.split('/').map(decodeURIComponent); return { name: p[0] || '', params: p.slice(1) }; };
  App.go = h => { if (location.hash === h) route(); else location.hash = h; };
  const sect = (host, name) => { let s = host.querySelector('[data-p="' + name + '"]'); if (!s) { s = document.createElement('section'); s.className = 'page'; s.dataset.p = name; s.hidden = true; host.appendChild(s); } return s; };
  function showIn(host, name, params) {
    const prev = App.cur; if (prev && prev.name !== name && Pages[prev.name] && Pages[prev.name].hide) safe(() => Pages[prev.name].hide(prev.root));
    host.querySelectorAll(':scope > .page').forEach(x => { x.hidden = x.dataset.p !== name; });
    const s = sect(host, name), P = Pages[name]; s.hidden = false;
    if (!s.dataset.ok) { s.dataset.ok = 1; P.init(s); }
    App.cur = { name, root: s, params }; try { P.show && P.show(s, params); } catch (e) { console.error(e); }
    window.scrollTo(0, 0);
  }
  function route() {
    const r = parse(), authed = API.hasToken() && App.user;
    if (PUBLIC.indexOf(r.name) > -1 && !(r.name === 'login' && authed)) { // halaman publik
      $('#shell').classList.add('hidden'); $('#pub').classList.remove('hidden'); document.title = 'SIM Klinik';
      return showIn($('#pub'), r.name, r.params);
    }
    if (!API.hasToken()) return App.go('#/login');
    if (!App.user) return; // boot berjalan
    const ids = App.menu.map(m => m.id), home = App.user.role === 'pasien' ? 'saya-antrean' : 'beranda';
    if (!r.name || r.name === 'login' || ids.indexOf(r.name) < 0 || !Pages[r.name]) return App.go('#/' + home);
    $('#pub').classList.add('hidden'); $('#shell').classList.remove('hidden');
    const m = App.menu.find(x => x.id === r.name); $('#tb-title').textContent = m.label; document.title = m.label + ' · SIM Klinik';
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.nav === r.name));
    $('#sidebar').classList.remove('open'); $('#scrim').classList.add('hidden');
    showIn($('#content'), r.name, r.params);
  }

  // ---- Shell ----
  function buildShell() {
    const groups = []; App.menu.forEach(m => { let g = groups.find(x => x.n === m.g); if (!g) groups.push(g = { n: m.g, i: [] }); g.i.push(m); });
    const klinik = (App.ref.settings && App.ref.settings.NAMA_KLINIK) || 'SIM Klinik'; ls.set('sk_name', klinik);
<<<<<<< HEAD
    $('#shell').innerHTML = '<div class="shell"><aside class="sidebar" id="sidebar" aria-label="Menu utama"><div class="sb-brand"><div class="sb-logo">' + U.ic('steth') + '</div><div><b>' + E(klinik) + '</b><span>SIM Klinik</span></div></div><nav class="sb-nav">' + groups.map(g => '<div class="sb-group">' + E(g.n) + '</div>' + g.i.map(m => '<button class="nav-item" data-nav="' + m.id + '">' + U.ic(m.icon) + '<span>' + E(m.label) + '</span></button>').join('')).join('') + '</nav><div class="sb-foot"><div class="inline" style="justify-content:space-between"><div style="min-width:0"><div class="fw6" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + E(App.user.nama) + '</div><div class="small muted">' + E(App.user.role.replace('_', ' ')) + '</div></div><button class="btn sm" id="btn-out" title="Keluar">' + U.ic('logout', 'sm') + ' Keluar</button></div></div></aside><div class="scrim hidden" id="scrim"></div><div class="main"><header class="topbar"><button class="btn ghost icon-only burger" id="burger" aria-label="Menu">' + U.ic('menu') + '</button><div class="title" id="tb-title"></div>' + (App.user.darurat ? '<span class="badge b-warn">Akses darurat</span>' : '') + '<span class="tb-live" id="tb-live" title="Pembaruan otomatis"><i class="dot"></i><span class="hide-sm">Langsung</span></span><button class="btn ghost" id="btn-pwa" hidden>' + U.ic('plus', 'sm') + ' Pasang</button><button class="btn ghost icon-only" id="btn-theme" aria-label="Ganti tema">' + U.ic('moon') + '</button></header><main class="content" id="content"></main></div></div>';
=======
    $('#shell').innerHTML = '<div class="shell"><aside class="sidebar" id="sidebar" aria-label="Menu utama"><div class="sb-brand"><div class="sb-logo">' + U.ic('steth') + '</div><div><b>' + E(klinik) + '</b><span>SIM Klinik</span></div></div><nav class="sb-nav">' + groups.map(g => '<div class="sb-group">' + E(g.n) + '</div>' + g.i.map(m => '<button class="nav-item" data-nav="' + m.id + '">' + U.ic(m.icon) + '<span>' + E(m.label) + '</span></button>').join('')).join('') + '</nav><div class="sb-foot"><div class="inline" style="justify-content:space-between"><div style="min-width:0"><div class="fw6" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + E(App.user.nama) + '</div><div class="small muted">' + E(App.user.role.replace('_', ' ')) + '</div></div><button class="btn sm" id="btn-notif" title="Pemberitahuan" hidden></button><button class="btn sm" id="btn-pw" title="Ganti kata sandi">' + U.ic('lock', 'sm') + ' <span class="hide-sm">Sandi</span></button><button class="btn sm" id="btn-out" title="Keluar">' + U.ic('logout', 'sm') + ' Keluar</button></div></div></aside><div class="scrim hidden" id="scrim"></div><div class="main"><header class="topbar"><button class="btn ghost icon-only burger" id="burger" aria-label="Menu">' + U.ic('menu') + '</button><div class="title" id="tb-title"></div>' + (App.user.darurat ? '<span class="badge b-warn">Akses darurat</span>' : '') + '<span class="tb-live" id="tb-live" title="Pembaruan otomatis"><i class="dot"></i><span class="hide-sm">Langsung</span></span><button class="btn ghost" id="btn-pwa" hidden>' + U.ic('plus', 'sm') + ' Pasang</button><button class="btn ghost icon-only" id="btn-theme" aria-label="Ganti tema">' + U.ic('moon') + '</button></header><main class="content" id="content"></main></div></div>';
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    const sb = $('#sidebar'), sc = $('#scrim');
    $('#burger').onclick = () => { sb.classList.toggle('open'); sc.classList.toggle('hidden', !sb.classList.contains('open')); };
    sc.onclick = () => { sb.classList.remove('open'); sc.classList.add('hidden'); };
    $('#btn-theme').onclick = () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    $('#btn-out').onclick = () => App.logout();
<<<<<<< HEAD
=======
    $('#btn-pw').onclick = () => App.gantiSandi();
    $('#btn-notif').onclick = () => { const n = App.notif || []; U.modal({ title: 'Pemberitahuan', body: n.length ? '<ul class="list">' + n.map(x => '<li>' + E(x.teks) + '</li>').join('') + '</ul>' : '<p class="muted">Tidak ada pemberitahuan.</p>', footer: '<button class="btn" data-x>Tutup</button>' }); };
    ringkas();
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    const nav = $('.sb-nav');
    nav.addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b) App.go('#/' + b.dataset.nav); });
    const pf = e => { const b = e.target.closest('[data-nav]'); if (b && PRE[b.dataset.nav]) PRE[b.dataset.nav].forEach(c => API.prefetch(c[0], c[1])); };
    nav.addEventListener('pointerover', pf); nav.addEventListener('touchstart', pf, { passive: true });
    if (window._pwa) $('#btn-pwa').hidden = false; $('#btn-pwa').onclick = installPwa;
  }

  // ---- Boot & sesi ----
  let booted = false;
  function applyBoot(b) {
    App.user = b.user; App.menu = b.menu; App.ref = b.ref;
    safe(() => Struk.pasang({ templates: b.ref.struk.templates, server: b.ref.struk.printer, logoUrl: b.ref.struk.printer.logo || '', appUrl: location.origin + location.pathname }));
    if (!booted) { booted = true; buildShell(); route(); } else { const t = $('#tb-live'); }
  }
<<<<<<< HEAD
=======
  // Ganti kata sandi sendiri (kebijakan: min. 8 karakter, huruf + angka)
  App.gantiSandi = function () {
    if (App.user && App.user.darurat) return U.toast('Akun darurat: gunakan resetAksesDarurat() di Apps Script.', 'warn', 5000);
    return U.formModal('Ganti Kata Sandi', [
      { k: 'lama', l: 'Kata sandi saat ini', t: 'password', req: true }, { k: 'baru', l: 'Kata sandi baru', t: 'password', req: true, hint: 'Minimal 8 karakter, mengandung huruf dan angka.' }, { k: 'ulang', l: 'Ulangi kata sandi baru', t: 'password', req: true }],
      async d => { if (d.baru !== d.ulang) throw new Error('Pengulangan kata sandi tidak sama.'); if (d.baru.length < 8 || !/[A-Za-z]/.test(d.baru) || !/\d/.test(d.baru)) throw new Error('Kata sandi baru minimal 8 karakter dan mengandung huruf serta angka.'); await API.call('akun.ganti', { lama: d.lama, baru: d.baru }); return true; }, { label: 'Ganti Sandi', ok: 'Kata sandi diganti.' });
  };
  // Ringkasan ringan: lencana pemberitahuan + nomor yang sedang dipanggil
  async function ringkas() {
    if (!App.user || App.user.role === 'pasien' || document.visibilityState !== 'visible') return;
    try { const r = await API.call('app.ringkasan', {}); App.notif = r.notif || []; const b = $('#btn-notif'); if (b) { b.hidden = !App.notif.length; b.innerHTML = U.ic('bell', 'sm') + ' ' + App.notif.length; } const l = $('#tb-live span'); if (l) l.textContent = r.berjalan && r.berjalan.length ? 'Dipanggil: ' + r.berjalan.map(x => x.no).join(', ') : 'Langsung'; } catch (e) { }
  }
  App.ringkas = ringkas;
>>>>>>> e530d8a (SIM Klinik v2.2.0)
  App.onLogin = async function () {
    $('#global-loader').classList.remove('hidden');
    try { booted = false; App.user = null; const b = await API.call('boot', {}); applyBoot(b); const home = b.user.role === 'pasien' ? '#/saya-antrean' : '#/beranda'; if (!location.hash || /login/.test(location.hash)) App.go(home); else route(); }
    catch (e) { if (e.code !== 'AUTH') { U.toast(e.message, 'err', 6000); API.setToken(''); App.go('#/login'); } }
    finally { $('#global-loader').classList.add('hidden'); }
  };
  App.logout = async function (silent) {
    if (API.hasToken() && !silent) { try { await API.call('auth.logout', {}); } catch (e) { } }
    API.setToken(''); App.user = null; App.ref = null; booted = false;
    $('#shell').innerHTML = ''; $('#shell').classList.add('hidden'); App.cur = null;
    $('#pub').classList.remove('hidden'); App.go('#/login');
  };
  API.onAuth = () => { if (App.user || API.hasToken()) { U.toast('Sesi berakhir, silakan masuk lagi', 'warn', 4000); App.logout(true); } };

  // ---- Jaringan & polling adaptif ----
  const bar = document.createElement('div'); bar.className = 'offline-bar hidden'; bar.textContent = 'Tidak ada koneksi — menampilkan data terakhir'; document.body.appendChild(bar);
  API.onNet = ok => bar.classList.toggle('hidden', ok && navigator.onLine !== false);
  addEventListener('offline', () => bar.classList.remove('hidden')); addEventListener('online', () => { bar.classList.add('hidden'); if (App.cur) safe(() => Pages[App.cur.name].show(App.cur.root, App.cur.params)); });
  let last = Date.now(); ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { last = Date.now(); }, { passive: true }));
  let polling = false;
  (function loop() {
    const idle = Date.now() - last > 60000, wait = idle ? 60000 : 15000;
    setTimeout(async () => {
<<<<<<< HEAD
      const c = App.cur, P = c && Pages[c.name];
=======
      const c = App.cur, P = c && Pages[c.name]; if (App.user && !idle) ringkas();
>>>>>>> e530d8a (SIM Klinik v2.2.0)
      if (document.visibilityState === 'visible' && App.user && P && P.poll && !polling && navigator.onLine !== false) { polling = true; try { await P.poll(c.root, c.params); } catch (e) { } polling = false; }
      loop();
    }, wait);
  })();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && App.cur && App.user) { const c = App.cur, P = Pages[c.name]; if (P && P.poll) safe(() => P.poll(c.root, c.params)); } });

  // ---- PWA ----
  let deferred = null;
  function installPwa() { if (!deferred) return; deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; const b = $('#btn-pwa'); if (b) b.hidden = true; }); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; window._pwa = 1; const b = $('#btn-pwa'); if (b) b.hidden = false; });
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));

  // ---- Mulai ----
  addEventListener('hashchange', route);
  function start() {
    const gl = $('#global-loader');
    if (API.hasToken()) {
      let first = true, painted = false;
      API.swr('boot', {}, (b, cached) => { if (b && b.user) { if (!painted) { painted = true; applyBoot(b); gl.classList.add('hidden'); } else if (!cached) { App.ref = b.ref; App.menu = b.menu; safe(() => Struk.pasang({ templates: b.ref.struk.templates, server: b.ref.struk.printer })); } } }, 0)
        .then(() => gl.classList.add('hidden'))
        .catch(e => { gl.classList.add('hidden'); if (e.code === 'CONFIG') { $('#pub').classList.remove('hidden'); $('#pub').innerHTML = '<div class="pub-wrap"><div class="alert err">' + E(e.message) + '</div></div>'; } else if (e.code !== 'AUTH') { U.toast(e.message, 'err', 6000); if (!App.user) { API.setToken(''); App.go('#/login'); } } });
    } else { gl.classList.add('hidden'); route(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
