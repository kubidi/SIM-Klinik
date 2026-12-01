/* pages1.js — Beranda, Pendaftaran & Antrean, Data Pasien, Pemeriksaan/RME */
(function () {
  'use strict';
  const E = U.esc, P = (window.Pages = window.Pages || {});
  const role = () => App.user.role, can = (...r) => r.indexOf(role()) > -1;
  const NEXT = { menunggu: [['dipanggil', 'Panggil', 'primary']], dipanggil: [['diperiksa', 'Mulai periksa', 'primary'], ['menunggu', 'Kembali', '']] };

  // ---------- Beranda ----------
  P.beranda = {
    init(root) { root.innerHTML = '<div class="page-head"><div><h1>Halo, <span id="hn"></span></h1><div class="sub" id="hs"></div></div></div><div class="grid g-kpi" id="kp">' + U.skel(4) + '</div><div class="card" style="margin-top:14px"><div class="card-h"><h3>Antrean hari ini</h3><a class="btn sm" href="#/antrean">Buka</a></div><div class="card-b flush" id="ql"></div></div>';
      root.querySelector('#hn').textContent = App.user.nama; root.querySelector('#hs').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
    show(root) {
      const r = role(), calls = [['antrean.list', {}]];
      if (r === 'super_admin') calls.push(['dash.get', {}]); if (r === 'apoteker' || r === 'super_admin') calls.push(['resep.list', {}], ['stok.peringatan', {}]); if (r === 'perawat' || r === 'super_admin') calls.push(['kasir.belumLunas', {}]);
      Promise.all(calls.map(c => API.swr(c[0], c[1], () => { }, 6000))).then(res => {
        const m = {}; calls.forEach((c, i) => { m[c[0]] = res[i]; });
        const an = (m['antrean.list'] || []).filter(a => r !== 'dokter' || a.id_dokter === App.user.id), cnt = s => an.filter(a => a.status === s).length;
        let k = U.kpi('Menunggu', cnt('menunggu'), 'pasien di antrean', 'users') + U.kpi('Dalam layanan', cnt('dipanggil') + cnt('diperiksa'), 'dipanggil / diperiksa', 'steth') + U.kpi('Selesai', cnt('selesai'), 'hari ini', 'check');
        if (m['dash.get']) k += U.kpi('Omzet hari ini', U.rp(m['dash.get'].hari_ini.omzet), m['dash.get'].hari_ini.kunjungan + ' kunjungan', 'cash');
        if (m['resep.list']) { const rl = m['resep.list'].filter(x => x.status !== 'diserahkan'); k += U.kpi('Resep menunggu', rl.length, 'perlu disiapkan', 'pill'); }
        if (m['stok.peringatan']) k += U.kpi('Stok rendah', m['stok.peringatan'].minimum.length, m['stok.peringatan'].kedaluwarsa.length + ' batch ED/mendekati', 'alert');
        if (m['kasir.belumLunas']) k += U.kpi('Belum dibayar', m['kasir.belumLunas'].length, 'menunggu kasir', 'cash');
        root.querySelector('#kp').innerHTML = k;
        root.querySelector('#ql').innerHTML = an.length ? '<div class="qlist">' + an.slice(0, 8).map(a => '<div class="qrow"><div class="qno">' + E(a.no_antrean) + '</div><div style="flex:1;min-width:0"><div class="fw6">' + E(a.nama_pasien) + '</div><div class="small muted">' + E(a.nama_dokter) + '</div></div>' + U.badge(a.status) + '</div>').join('') + '</div>' : '<div class="empty">Belum ada antrean hari ini.</div>';
      }).catch(e => { root.querySelector('#kp').innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; });
    }
  };

  // ---------- Pendaftaran & Antrean ----------
  let antreanData = [];
  function renderAntrean(root) {
    const el = root.querySelector('#q'); if (!antreanData.length) { el.innerHTML = '<div class="empty">' + U.ic('users') + '<div>Belum ada antrean hari ini</div></div>'; return; }
    const grp = {}; antreanData.forEach(a => (grp[a.nama_dokter] = grp[a.nama_dokter] || []).push(a));
    el.innerHTML = Object.keys(grp).map(d => '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>' + E(d) + '</h3><span class="chip">' + grp[d].filter(x => x.status === 'menunggu').length + ' menunggu</span></div><div class="qlist">' + grp[d].map(a => {
      const mine = role() !== 'dokter' || a.id_dokter === App.user.id, nx = (NEXT[a.status] || []).filter(() => mine && can('super_admin', 'perawat', 'dokter'));
      return '<div class="qrow' + (a.status === 'dipanggil' || a.status === 'diperiksa' ? ' active' : '') + '"><div class="qno">' + E(a.no_antrean) + '</div><div style="flex:1;min-width:0"><div class="fw6">' + E(a.nama_pasien) + (a.sumber === 'online' ? ' <span class="chip">online</span>' : '') + '</div><div class="small muted">' + E(a.no_rm) + ' · ' + U.jam(a.waktu_daftar) + '</div></div>' + U.badge(a.status) +
        '<div class="inline">' + nx.map(n => '<button class="btn sm ' + n[2] + '" data-act="st" data-id="' + a.id_antrean + '" data-s="' + n[0] + '">' + n[1] + '</button>').join('') +
        (a.status === 'diperiksa' && can('super_admin', 'dokter', 'perawat') ? '<a class="btn sm primary" href="#/rme/' + a.id_kunjungan + '">Buka RME</a>' : '') +
        (can('super_admin', 'perawat') && ['menunggu', 'dipanggil', 'diperiksa'].indexOf(a.status) > -1 ? '<a class="btn sm" href="#/rme/' + a.id_kunjungan + '" title="Tanda vital">Vital</a><button class="btn sm ghost" data-act="st" data-id="' + a.id_antrean + '" data-s="batal">Batal</button>' : '') +
        '<button class="btn sm ghost icon-only" data-act="tiket" data-id="' + a.id_antrean + '" title="Cetak tiket" aria-label="Cetak tiket">' + U.ic('print', 'sm') + '</button></div></div>';
    }).join('') + '</div></div>').join('');
  }
  async function setStatus(root, id, s) {
    const a = antreanData.find(x => x.id_antrean === id), old = a.status; a.status = s; renderAntrean(root); // optimistik
    try { await API.call('antrean.status', { id_antrean: id, status: s }); if (s === 'diperiksa') App.go('#/rme/' + a.id_kunjungan); } catch (e) { a.status = old; renderAntrean(root); U.toast(e.message, 'err'); }
  }
  window.App = window.App || {};
  App.registerModal = async function (pas) {
    const dok = App.ref.dokter, lay = App.ref.layanan.filter(l => l.kategori === 'rawat jalan' || l.kategori === 'ODC' || l.kategori === 'tindakan');
    let sel = pas || null;
<<<<<<< HEAD
    const body = '<div id="rg-s"' + (sel ? ' class="hidden"' : '') + '><div class="field"><label>Cari pasien (nama / no. RM / NIK / no. HP)</label><input class="input" id="rg-q" placeholder="Ketik minimal 2 huruf" autocomplete="off"></div><div id="rg-r"></div><button class="btn block" data-new>' + U.ic('plus', 'sm') + ' Pasien baru</button></div><div id="rg-f" class="' + (sel ? '' : 'hidden') + '"><div class="pt-card card" id="rg-p" style="margin-bottom:12px"></div><div class="row"><div class="field"><label>Dokter</label><select class="select" id="rg-d">' + dok.map(d => '<option value="' + d.user_id + '">' + E(d.nama) + ' — ' + E(d.spesialis) + '</option>').join('') + '</select></div><div class="field"><label>Layanan</label><select class="select" id="rg-l">' + lay.map(l => '<option value="' + l.id_layanan + '">' + E(l.nama_layanan) + ' (' + U.rp(l.tarif) + ')</option>').join('') + '</select></div></div></div>';
=======
    const body = '<div id="rg-s"' + (sel ? ' class="hidden"' : '') + '><div class="field"><label>Cari pasien (nama / no. RM / NIK / no. HP)</label><input class="input" id="rg-q" placeholder="Ketik minimal 2 huruf" autocomplete="off"></div><div id="rg-r"></div><button class="btn block" data-new>' + U.ic('plus', 'sm') + ' Pasien baru</button></div><div id="rg-f" class="' + (sel ? '' : 'hidden') + '"><div class="pt-card card" id="rg-p" style="margin-bottom:12px"></div><div class="row"><div class="field"><label>Dokter</label><select class="select" id="rg-d">' + dok.map(d => '<option value="' + d.user_id + '">' + E(d.nama) + ' — ' + E(d.spesialis) + '</option>').join('') + '</select></div><div class="field"><label>Layanan</label><select class="select" id="rg-l">' + lay.map(l => '<option value="' + l.id_layanan + '">' + E(l.nama_layanan) + ' (' + U.rp(l.tarif) + ')</option>').join('') + '</select></div></div><div class="field"><label>Keluhan utama (opsional)</label><input class="input" id="rg-k" maxlength="300" placeholder="mis. demam 3 hari"></div></div>';
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    return U.modal({ title: 'Daftarkan Kunjungan', size: 'lg', body, footer: '<button class="btn" data-x>Tutup</button><button class="btn primary hidden" data-ok>Daftarkan & Beri Nomor</button>', onOpen: (bg, close) => {
      const $ = s => bg.querySelector(s), pick = p => { sel = p; $('#rg-s').classList.add('hidden'); $('#rg-f').classList.remove('hidden'); $('[data-ok]').classList.remove('hidden'); $('#rg-p').innerHTML = '<div class="avatar">' + E(U.inisial(p.nama)) + '</div><div style="flex:1"><div class="fw7">' + E(p.nama) + '</div><div class="small muted">' + E(p.no_rm) + ' · ' + U.umur(p.tgl_lahir) + ' · ' + E(p.penjamin) + '</div></div>' + (p.alergi ? '<span class="chip err">Alergi: ' + E(p.alergi) + '</span>' : ''); };
      if (sel) pick(sel);
      const cari = U.debounce(async () => { const q = $('#rg-q').value.trim(); if (q.length < 2) { $('#rg-r').innerHTML = ''; return; } try { const r = await API.call('pasien.cari', { q }); $('#rg-r').innerHTML = r.length ? '<div class="qlist" style="margin-bottom:10px">' + r.map((p, i) => '<div class="qrow list-sel" data-p="' + i + '"><div class="avatar">' + E(U.inisial(p.nama)) + '</div><div style="flex:1"><div class="fw6">' + E(p.nama) + '</div><div class="small muted">' + E(p.no_rm) + ' · ' + U.tgl(p.tgl_lahir) + ' · ' + E(p.no_hp) + '</div></div></div>').join('') + '</div>' : '<div class="muted small" style="margin-bottom:10px">Tidak ditemukan.</div>'; $('#rg-r').querySelectorAll('[data-p]').forEach(n => n.addEventListener('click', () => pick(r[+n.dataset.p]))); } catch (e) { U.toast(e.message, 'err'); } }, 250);
      if ($('#rg-q')) $('#rg-q').addEventListener('input', cari);
      $('[data-new]').addEventListener('click', async () => { const r = await P.pasien.formBaru(); if (r) pick(r.pasien); });
<<<<<<< HEAD
      $('[data-ok]').addEventListener('click', e => U.act(e.currentTarget, async () => { const a = await API.call('antrean.daftar', { no_rm: sel.no_rm, id_dokter: $('#rg-d').value, layanan: $('#rg-l').value }); close(a); U.toast('Nomor antrean ' + a.no_antrean, 'ok'); Struk.pratinjau({ jenis: 'TIKET', nomor: a.no_antrean, data: Object.assign({}, await API.call('struk.tiket', { id_antrean: a.id_antrean })), waNomor: sel.no_hp }); }));
=======
      $('[data-ok]').addEventListener('click', e => U.act(e.currentTarget, async () => { const a = await API.call('antrean.daftar', { no_rm: sel.no_rm, id_dokter: $('#rg-d').value, layanan: $('#rg-l').value, keluhan: $('#rg-k').value.trim() }); close(a); U.toast('Nomor antrean ' + a.no_antrean, 'ok'); Struk.pratinjau({ jenis: 'TIKET', nomor: a.no_antrean, data: Object.assign({}, await API.call('struk.tiket', { id_antrean: a.id_antrean })), waNomor: sel.no_hp }); }));
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    } });
  };
  P.antrean = {
    init(root) {
<<<<<<< HEAD
      root.innerHTML = '<div class="page-head"><div><h1>Pendaftaran & Antrean</h1><div class="sub">Antrean hari ini · diperbarui otomatis</div></div><div class="inline">' + (can('super_admin', 'perawat') ? '<button class="btn primary" data-act="reg">' + U.ic('plus', 'sm') + ' Daftarkan Pasien</button>' : '') + '<a class="btn" href="#/monitor" target="_blank" rel="noopener">' + U.ic('tv', 'sm') + ' Layar Antrean</a></div></div><div id="q">' + U.skel(4) + '</div>';
      U.on(root, { reg: () => App.registerModal().then(() => this.load(root)), st: el => setStatus(root, el.dataset.id, el.dataset.s), tiket: async el => { const a = antreanData.find(x => x.id_antrean === el.dataset.id); Struk.pratinjau({ jenis: 'TIKET', nomor: a.no_antrean, data: await API.call('struk.tiket', { id_antrean: a.id_antrean }) }); } });
=======
      root.innerHTML = '<div class="page-head"><div><h1>Pendaftaran & Antrean</h1><div class="sub">Antrean hari ini · diperbarui otomatis</div></div><div class="inline">' + (can('super_admin', 'perawat') ? '<button class="btn primary" data-act="reg">' + U.ic('plus', 'sm') + ' Daftarkan Pasien</button>' : '') + (can('super_admin', 'dokter') ? '<button class="btn primary" data-act="next">' + U.ic('users', 'sm') + ' Panggil berikutnya</button>' : '') + '<a class="btn" href="#/monitor" target="_blank" rel="noopener">' + U.ic('tv', 'sm') + ' Layar Antrean</a></div></div><div id="q">' + U.skel(4) + '</div>';
      U.on(root, { next: async el => { let dok = ''; if (role() !== 'dokter') { dok = await U.prompt('Panggil berikutnya', 'ID dokter (mis. USR-0002)'); if (!dok) return; } const r = await U.act(el, () => API.call('antrean.panggil', { id_dokter: dok })); if (r) { U.toast('Memanggil ' + r.no_antrean + ' — ' + r.nama, 'ok', 4000); API.invalidate('antrean'); this.load(root); if (role() === 'dokter') App.go('#/rme/' + r.id_kunjungan); } }, reg: () => App.registerModal().then(() => this.load(root)), st: el => setStatus(root, el.dataset.id, el.dataset.s), tiket: async el => { const a = antreanData.find(x => x.id_antrean === el.dataset.id); Struk.pratinjau({ jenis: 'TIKET', nomor: a.no_antrean, data: await API.call('struk.tiket', { id_antrean: a.id_antrean }) }); } });
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    },
    load(root) { return API.swr('antrean.list', {}, d => { antreanData = d; renderAntrean(root); }, 4000).catch(e => { root.querySelector('#q').innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }); },
    show(root) { this.load(root); }, poll(root) { return this.load(root); }
  };

  // ---------- Data Pasien ----------
<<<<<<< HEAD
  const FP = [{ k: 'nama', l: 'Nama lengkap', req: 1 }, { k: 'tgl_lahir', l: 'Tanggal lahir', t: 'date', req: 1 }, { k: 'jenis_kelamin', l: 'Jenis kelamin', t: 'select', opts: [{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }] }, { k: 'no_hp', l: 'No. HP / WhatsApp', t: 'tel', req: 1, ph: '08xxxxxxxxxx', inputmode: 'tel' }, { k: 'nik', l: 'NIK (16 digit)', inputmode: 'numeric', max: 16, hint: 'Disimpan ter-hash, hanya 4 digit awal/akhir yang tampak.' }, { k: 'penjamin', l: 'Penjamin', t: 'select', opts: ['Umum', 'BPJS', 'Asuransi'] }, { k: 'alamat', l: 'Alamat', t: 'textarea' }, { k: 'alergi', l: 'Alergi', ph: 'mis. Penisilin' }, { k: 'wa_consent', l: 'Pasien setuju menerima pengingat WhatsApp', t: 'check', v: true }];
=======
  const FP = [{ k: 'nama', l: 'Nama lengkap', req: 1 }, { k: 'tgl_lahir', l: 'Tanggal lahir', t: 'date', req: 1 }, { k: 'jenis_kelamin', l: 'Jenis kelamin', t: 'select', opts: [{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }] }, { k: 'no_hp', l: 'No. HP / WhatsApp', t: 'tel', req: 1, ph: '08xxxxxxxxxx', inputmode: 'tel' }, { k: 'nik', l: 'NIK (16 digit)', inputmode: 'numeric', max: 16, hint: 'Hanya untuk SATUSEHAT: disimpan terenkripsi sementara dan dihapus setelah IHS Number didapat; yang tampak hanya 4 digit awal/akhir.' }, { k: 'gol_darah', l: 'Golongan darah', t: 'select', opts: ['', 'A', 'B', 'AB', 'O'] }, { k: 'penjamin', l: 'Penjamin', t: 'select', opts: ['Umum', 'BPJS', 'Asuransi'] }, { k: 'alamat', l: 'Alamat', t: 'textarea' }, { k: 'alergi', l: 'Alergi', ph: 'mis. Penisilin' }, { k: 'wa_consent', l: 'Pasien setuju menerima pengingat WhatsApp', t: 'check', v: true }];
>>>>>>> e530d8a (SIM Klinik v2.2.0)
  const showPin = (pin, nama) => U.modal({ title: 'PIN Pasien', body: '<p class="muted">Berikan PIN ini kepada <b>' + E(nama) + '</b> untuk login portal pasien. PIN hanya ditampilkan sekali.</p><div class="pin-box" style="margin-top:12px">' + E(pin) + '</div>', footer: '<button class="btn primary" data-x>Sudah dicatat</button>' });
  P.pasien = {
    formBaru() { return U.formModal('Pasien Baru', FP, async d => { d.wa_consent = d.wa_consent ? 'ya' : 'tidak'; const r = await API.call('pasien.simpan', d); setTimeout(() => showPin(r.pin_baru, r.pasien.nama), 50); return r; }, { size: 'lg', label: 'Simpan pasien', ok: 'Pasien tersimpan' }); },
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Data Pasien</h1><div class="sub">Cari, tambah, dan ubah data pasien</div></div>' + (can('super_admin', 'perawat') ? '<button class="btn primary" data-act="baru">' + U.ic('plus', 'sm') + ' Pasien Baru</button>' : '') + '</div><div class="card"><div class="card-b"><input class="input" id="ps-q" placeholder="Cari nama, no. RM, NIK, atau no. HP…" autocomplete="off"></div><div class="card-b flush" id="ps-t">' + U.skel(5) + '</div></div>';
      const me = this; let rows = [];
      const draw = r => { rows = r; root.querySelector('#ps-t').innerHTML = U.table([{ l: 'No. RM', k: 'no_rm', cls: 'fw6' }, { l: 'Nama', f: p => '<b>' + E(p.nama) + '</b>' + (p.alergi ? ' <span class="chip err">alergi</span>' : '') }, { l: 'Umur', f: p => U.umur(p.tgl_lahir) }, { l: 'No. HP', k: 'no_hp' }, { l: 'Penjamin', k: 'penjamin' }], r, { click: 1, empty: 'Pasien tidak ditemukan' }); };
      me.load = async () => { const q = root.querySelector('#ps-q').value.trim(); try { if (q.length >= 2) draw(await API.call('pasien.cari', { q })); else await API.swr('pasien.list', { limit: 50 }, d => draw(d.rows), 6000); } catch (e) { U.toast(e.message, 'err'); } };
      root.querySelector('#ps-q').addEventListener('input', U.debounce(() => me.load(), 250));
      root.querySelector('#ps-t').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) me.detail(rows[+tr.dataset.i], root); });
      U.on(root, { baru: () => me.formBaru().then(() => me.load()) });
    },
    detail(p, root) {
      const f = FP.map(x => Object.assign({}, x, { v: x.k === 'wa_consent' ? p.wa_consent !== 'tidak' : x.k === 'nik' ? '' : p[x.k] })); f.find(x => x.k === 'nik').ph = p.nik_mask || 'Belum diisi';
      U.modal({ title: p.nama + ' · ' + p.no_rm, size: 'lg', body: '<form id="fm" novalidate><div class="row">' + f.map(U.field).join('') + '</div></form>',
        footer: (can('super_admin') ? '<button class="btn danger" data-del>Hapus</button>' : '') + (can('super_admin', 'perawat') ? '<button class="btn" data-pin>Reset PIN</button><button class="btn" data-reg>Daftarkan kunjungan</button><button class="btn primary" data-ok>Simpan</button>' : '<button class="btn" data-x>Tutup</button>'),
        onOpen: (bg, close) => { const $ = s => bg.querySelector(s), b = (s, fn) => { const e = $(s); if (e) e.addEventListener('click', fn); };
          b('[data-ok]', ev => U.act(ev.currentTarget, async () => { const d = U.form($('#fm')); d.wa_consent = d.wa_consent ? 'ya' : 'tidak'; if (!d.nik) delete d.nik; d.no_rm = p.no_rm; await API.call('pasien.simpan', d); close(); this.load(); }, 'Perubahan tersimpan'));
          b('[data-pin]', async () => { if (await U.confirm('Buat PIN baru untuk pasien ini?')) { const r = await U.act(null, () => API.call('pasien.resetPin', { no_rm: p.no_rm })); if (r) showPin(r.pin_baru, p.nama); } });
          b('[data-reg]', () => { close(); App.registerModal(p); });
          b('[data-del]', async () => { if (await U.confirm('Hapus pasien ini? (soft delete — data tetap tersimpan)', 'Hapus', true)) { await U.act(null, () => API.call('pasien.hapus', { no_rm: p.no_rm }), 'Pasien dihapus'); close(); this.load(); } }); } });
    },
    show() { if (this.load) this.load(); }
  };

  // ---------- Pemeriksaan / RME ----------
  const VITAL = [['td', 'Tekanan darah', 'mmHg'], ['suhu', 'Suhu', '°C'], ['nadi', 'Nadi', 'x/mnt'], ['rr', 'Napas', 'x/mnt'], ['spo2', 'SpO₂', '%'], ['bb', 'Berat', 'kg'], ['tb', 'Tinggi', 'cm']];
  function abnormal(k, v) { const n = parseFloat(v); if (!v || isNaN(n)) return false; if (k === 'td') return n >= 140 || n < 90; if (k === 'suhu') return n >= 37.5 || n < 35.5; if (k === 'nadi') return n > 100 || n < 60; if (k === 'rr') return n > 24 || n < 12; if (k === 'spo2') return n < 95; return false; }
  P.rme = {
    cur: null, rows: [], state: null,
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Pemeriksaan / RME</h1><div class="sub">Pilih pasien dari daftar hari ini</div></div></div><div class="split"><div class="card"><div class="card-h"><h3>Pasien hari ini</h3></div><div class="card-b flush" id="rl">' + U.skel(4) + '</div></div><div id="rd"><div class="card"><div class="empty">' + U.ic('steth') + '<div>Pilih pasien untuk membuka rekam medis</div></div></div></div></div>';
      root.querySelector('#rl').addEventListener('click', e => { const r = e.target.closest('[data-kj]'); if (r) App.go('#/rme/' + r.dataset.kj); });
      this.root = root; this.autosave = U.debounce(() => this.save(true), 1500);
    },
    drawList() {
      const el = this.root.querySelector('#rl'); const r = this.rows.filter(a => role() !== 'dokter' || a.id_dokter === App.user.id);
      el.innerHTML = r.length ? '<div class="qlist">' + r.map(a => '<div class="qrow list-sel' + (a.id_kunjungan === this.cur ? ' sel' : '') + '" data-kj="' + a.id_kunjungan + '"><div class="qno">' + E(a.no_antrean) + '</div><div style="flex:1;min-width:0"><div class="fw6">' + E(a.nama_pasien) + '</div><div class="small muted">' + E(a.nama_dokter) + '</div></div>' + U.badge(a.status) + '</div>').join('') + '</div>' : '<div class="empty">Belum ada pasien.</div>';
    },
    async show(root, params) {
      this.root = root; API.swr('antrean.list', {}, d => { this.rows = d; this.drawList(); }, 4000).catch(() => { });
      const id = params && params[0]; if (!id) { this.cur = null; this.drawList(); return; }
      if (id === this.cur && this.state && !this.state.dirty) { this.load(id, true); return; } this.cur = id; this.drawList(); this.load(id);
    },
    poll() { return API.swr('antrean.list', {}, d => { this.rows = d; this.drawList(); }, 3000); },
    async load(id, silent) {
      const box = this.root.querySelector('#rd'); if (!silent) box.innerHTML = '<div class="card"><div class="card-b">' + U.skel(5) + '</div></div>';
<<<<<<< HEAD
      try { const d = await API.call('rme.get', { id_kunjungan: id }); if (this.cur !== id) return; if (this.state && this.state.dirty && silent) return; this.state = Object.assign({ dirty: false, resep: [] }, d); this.state.resep = d.resep ? d.resep.detail.map(x => ({ id_obat: x.id_obat, nama: x.nama_obat, dosis: x.dosis, aturan: x.aturan_pakai, jumlah: x.jumlah })) : []; this.draw(); } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
=======
      try { const d = await API.call('rme.get', { id_kunjungan: id }); if (this.cur !== id) return; if (this.state && this.state.dirty && silent) return; this.state = Object.assign({ dirty: false, resep: [] }, d); if (!this.state.pem) this.state.pem = {}; if (!this.state.pem.keluhan) { const ar = this.rows.find(x => x.id_kunjungan === id); if (ar && ar.keluhan) this.state.pem.keluhan = ar.keluhan; } this.state.resep_meta = d.resep || null; this.state.resep = d.resep ? d.resep.detail.map(x => ({ id_obat: x.id_obat, nama: x.nama_obat, dosis: x.dosis, aturan: x.aturan_pakai, jumlah: x.jumlah })) : []; this.draw(); } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    },
    draw() {
      const s = this.state, box = this.root.querySelector('#rd'), pem = s.pem || {}, locked = pem.status_kunci === 'terkunci', isDok = can('super_admin', 'dokter'), ed = !locked, v = pem.tanda_vital || {};
      const ta = (k, l, rows) => '<div class="field"><label class="soap-h">' + l + '</label><textarea class="textarea" data-f="' + k + '" rows="' + (rows || 2) + '"' + (!isDok || locked ? ' disabled' : '') + '>' + E(pem[k] || '') + '</textarea></div>';
      let h = '<div class="card pt-card" style="margin-bottom:14px"><div class="avatar">' + E(U.inisial(s.pasien.nama)) + '</div><div style="flex:1;min-width:0"><h2>' + E(s.pasien.nama) + '</h2><div class="small muted">' + E(s.pasien.no_rm) + ' · ' + E(s.pasien.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan') + ' · ' + U.umur(s.pasien.tgl_lahir) + ' · ' + E(s.pasien.penjamin) + '</div></div>' + (s.pasien.alergi ? '<span class="chip err">' + U.ic('alert', 'sm') + ' Alergi: ' + E(s.pasien.alergi) + '</span>' : '') + (locked ? '<span class="badge b-ok">Terkunci</span>' : '<span class="badge b-warn">Draf</span>') + '</div>';
<<<<<<< HEAD
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Tanda vital & keluhan</h3><span class="small muted" id="sv"></span></div><div class="card-b"><div class="vitals" id="vt">' + VITAL.map(x => '<div class="vtile' + (abnormal(x[0], v[x[0]]) ? ' abn' : '') + '"><div class="l">' + x[1] + '</div><div><input class="input" style="min-height:36px;padding:2px 6px;font-weight:800" data-v="' + x[0] + '" value="' + E(v[x[0]] || '') + '" inputmode="decimal"' + (locked ? ' disabled' : '') + '><span class="u">' + x[2] + '</span></div></div>').join('') + '</div><div class="field" style="margin-top:12px"><label>Keluhan utama</label><textarea class="textarea" data-f="keluhan" rows="2"' + (locked ? ' disabled' : '') + '>' + E(pem.keluhan || '') + '</textarea></div>' + (!isDok && ed ? '<button class="btn primary" data-act="vital">Simpan tanda vital</button>' : '') + '</div></div>';
      if (isDok) {
        h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Pemeriksaan (SOAP)</h3></div><div class="card-b">' + ta('anamnesis', 'S — Anamnesis', 3) + ta('pemeriksaan_fisik', 'O — Pemeriksaan fisik', 3) + '<div class="row"><div class="field"><label class="soap-h">A — Diagnosis</label><input class="input" data-f="diagnosis" value="' + E(pem.diagnosis || '') + '"' + (locked ? ' disabled' : '') + '></div><div class="field"><label class="soap-h">Kode ICD-10 (opsional)</label><input class="input" data-f="kode_icd10" value="' + E(pem.kode_icd10 || '') + '"' + (locked ? ' disabled' : '') + '></div></div>' + ta('tindakan', 'P — Tindakan / terapi', 2) + ta('catatan_dokter', 'Catatan dokter', 2) + '<div class="field"><label>Jadwal kontrol (opsional)</label><input class="input" type="date" data-f="kontrol_tanggal" value="' + E(pem.kontrol_tanggal || '') + '"' + (locked ? ' disabled' : '') + '></div></div></div>';
=======
      h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Tanda vital & keluhan</h3><span class="small muted" id="sv">' + (pem.vital_oleh ? 'Diukur: ' + E(pem.vital_oleh) : '') + '</span></div><div class="card-b"><div class="vitals" id="vt">' + VITAL.map(x => '<div class="vtile' + (abnormal(x[0], v[x[0]]) ? ' abn' : '') + '"><div class="l">' + x[1] + '</div><div><input class="input" style="min-height:36px;padding:2px 6px;font-weight:800" data-v="' + x[0] + '" value="' + E(v[x[0]] || '') + '" inputmode="decimal"' + (locked ? ' disabled' : '') + '><span class="u">' + x[2] + '</span></div></div>').join('') + '</div><div class="field" style="margin-top:12px"><label>Keluhan utama</label><textarea class="textarea" data-f="keluhan" rows="2"' + (locked ? ' disabled' : '') + '>' + E(pem.keluhan || '') + '</textarea></div>' + (!isDok && ed ? '<button class="btn primary" data-act="vital">Simpan tanda vital</button>' : '') + '</div></div>';
      if (isDok) {
        h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Pemeriksaan (SOAP)</h3></div><div class="card-b">' + ta('anamnesis', 'S — Anamnesis', 3) + ta('pemeriksaan_fisik', 'O — Pemeriksaan fisik', 3) + this.dxHtml(pem, locked) + this.tindakanHtml(pem, locked) + ta('rencana', 'P — Rencana / edukasi', 2) + ta('catatan_dokter', 'Catatan dokter', 2) + '<div class="field"><label>Jadwal kontrol (opsional)</label><input class="input" type="date" data-f="kontrol_tanggal" value="' + E(pem.kontrol_tanggal || '') + '"' + (locked ? ' disabled' : '') + '></div></div></div>';
>>>>>>> e530d8a (SIM Klinik v2.2.0)
        h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Resep</h3>' + (s.resep && s.resep.status ? U.badge(s.resep.status) : '') + '</div><div class="card-b" id="rs">' + this.resepHtml(locked) + '</div></div>';
        h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Rawat inap one day care (opsional)</h3></div><div class="card-b"><div class="row"><div class="field"><label>Jam masuk</label><input class="input" type="time" id="od-i" value="' + E((s.odc || {}).jam_masuk || '') + '"></div><div class="field"><label>Jam keluar</label><input class="input" type="time" id="od-o" value="' + E((s.odc || {}).jam_keluar || '') + '"></div></div><div class="field"><label>Catatan observasi</label><textarea class="textarea" id="od-c" rows="2">' + E((s.odc || {}).catatan_observasi || '') + '</textarea></div><button class="btn" data-act="odc">Simpan ODC</button></div></div>';
        if ((s.addendum || []).length) h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Addendum</h3></div><div class="card-b">' + s.addendum.map(a => '<div class="addendum"><div class="small muted">' + E(a.timestamp) + ' · ' + E(a.id_user) + '</div><div>' + E(a.isi) + '</div><div class="small"><b>Alasan:</b> ' + E(a.alasan) + '</div></div>').join('') + '</div></div>';
        if ((s.riwayat || []).length) h += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Riwayat kunjungan</h3></div><div class="card-b flush">' + U.table([{ l: 'Tanggal', f: r => U.tgl(r.tanggal) }, { l: 'Diagnosis', k: 'diagnosis' }, { l: 'Tindakan', k: 'tindakan' }, { l: 'Resep', f: r => E(r.resep.join(', ')) }], s.riwayat) + '</div></div>';
        h += '<div class="sticky-actions">' + (locked ? '<a class="btn" href="#/dokumen/' + s.kunjungan.id_kunjungan + '">' + U.ic('doc', 'sm') + ' Surat & dokumen</a><button class="btn" data-act="add">Tambah addendum</button>' : '<button class="btn" data-act="save">Simpan draf</button><button class="btn primary" data-act="done">' + U.ic('lock', 'sm') + ' Selesai & kunci</button>') + '</div>';
      }
      box.innerHTML = h;
<<<<<<< HEAD
      box.oninput = e => { const t = e.target; if (t.dataset.f || t.dataset.v || t.dataset.rs) { this.state.dirty = true; if (t.dataset.v) t.closest('.vtile').classList.toggle('abn', abnormal(t.dataset.v, t.value)); if (isDok && !locked) this.autosave(); } };
      box.onclick = e => { const a = e.target.closest('[data-act]'); if (!a) return; const f = { vital: () => this.save(false), save: () => this.save(false), odc: () => this.odc(a), done: () => this.done(a), add: () => this.addendum(), addobat: () => this.addObat(), delobat: () => { this.state.resep.splice(+a.dataset.i, 1); this.state.dirty = true; this.root.querySelector('#rs').innerHTML = this.resepHtml(false); }, saveresep: () => this.saveResep(a) }[a.dataset.act]; if (f) f(); };
    },
=======
      box.onchange = e => { const t = e.target; if (t.dataset.tk) { const ids = Array.from(box.querySelectorAll('[data-tk]:checked')).map(x => x.dataset.tk); box.querySelector('[data-f=tindakan]').value = JSON.stringify(ids); this.state.dirty = true; this.autosave(); } if (t.id === 'dx-pick' && this.pilihIcd(t.value)) t.value = ''; };
      box.oninput = e => { const t = e.target; if (t.dataset.f || t.dataset.v || t.dataset.rs) { this.state.dirty = true; if (t.dataset.v) t.closest('.vtile').classList.toggle('abn', abnormal(t.dataset.v, t.value)); if (isDok && !locked) this.autosave(); } };
      box.onclick = e => { const a = e.target.closest('[data-act]'); if (!a) return; const f = { vital: () => this.save(false), save: () => this.save(false), odc: () => this.odc(a), done: () => this.done(a), add: () => this.addendum(), addobat: () => this.addObat(), delobat: () => { this.state.resep.splice(+a.dataset.i, 1); this.state.dirty = true; this.root.querySelector('#rs').innerHTML = this.resepHtml(false); }, saveresep: () => this.saveResep(a) }[a.dataset.act]; if (f) f(); };
    },
    // Diagnosis ganda + autocomplete ICD-10: pilih dari daftar menambah ke kolom diagnosis & kode
    dxHtml(pem, locked) {
      const dis = locked ? ' disabled' : '';
      return '<div class="field"><label class="soap-h">A — Diagnosis (boleh lebih dari satu)</label>' + (locked ? '' : '<input class="input" id="dx-pick" list="icd-l" placeholder="Ketik kode/nama ICD-10 lalu pilih…" autocomplete="off"><datalist id="icd-l">' + (window.ICD10 || []).map(x => '<option value="' + E(x[0] + ' — ' + x[1]) + '"></option>').join('') + '</datalist>') +
        '<div class="row" style="margin-top:6px"><div class="field"><label class="small muted">Diagnosis</label><input class="input" data-f="diagnosis" value="' + E(pem.diagnosis || '') + '"' + dis + ' placeholder="Pisahkan dengan titik koma (;)"></div><div class="field"><label class="small muted">Kode ICD-10</label><input class="input" data-f="kode_icd10" value="' + E(pem.kode_icd10 || '') + '"' + dis + ' placeholder="mis. J06.9, K29.7"></div></div></div>';
    },
    pilihIcd(val) {
      const m = (window.ICD10 || []).find(x => val === x[0] + ' — ' + x[1]); if (!m) return false;
      const R = this.root, dx = R.querySelector('[data-f=diagnosis]'), kd = R.querySelector('[data-f=kode_icd10]');
      const add = (el, v, sep) => { const a = el.value.split(sep).map(s => s.trim()).filter(Boolean); if (a.indexOf(v) < 0) a.push(v); el.value = a.join(sep === ';' ? '; ' : ', '); };
      add(dx, m[1], ';'); add(kd, m[0], ','); this.state.dirty = true; this.autosave(); return true;
    },
    // Tindakan = centang layanan bertarif (ditagih otomatis di kasir); disimpan sebagai JSON array id layanan
    tindakanHtml(pem, locked) {
      let sel = []; try { const a = JSON.parse(pem.tindakan || '[]'); if (Array.isArray(a)) sel = a.map(String); } catch (e) { }
      const lama = pem.tindakan && !sel.length && !/^\[/.test(pem.tindakan) ? pem.tindakan : '';
      const lay = ((App.ref && App.ref.layanan) || []).filter(l => l.aktif !== 'tidak' && !/^(konsultasi|odc|admin|lain)$/i.test(l.kategori || ''));
      return '<div class="field"><label class="soap-h">Tindakan (ditagih otomatis)</label><input type="hidden" data-f="tindakan" value="' + E(JSON.stringify(sel)) + '"><div class="chips" id="tk">' + (lay.length ? lay.map(l => '<label class="chk"><input type="checkbox" data-tk="' + E(l.id_layanan) + '"' + (sel.indexOf(l.id_layanan) > -1 ? ' checked' : '') + (locked ? ' disabled' : '') + '> ' + E(l.nama_layanan) + ' <span class="muted small">' + U.rp(l.tarif) + '</span></label>').join('') : '<span class="muted small">Belum ada layanan tindakan di master tarif.</span>') + '</div>' + (lama ? '<div class="small muted" style="margin-top:4px">Catatan tindakan lama: ' + E(lama) + '</div>' : '') + '</div>';
    },
    async kirimResep(items, catatan, btn) {
      const body = { id_kunjungan: this.cur, items, catatan_apoteker: catatan };
      let r = await API.call('resep.simpan', body);
      if (r && r.perlu_konfirmasi) {
        const ok = await U.modal({ title: '⚠ Peringatan alergi', body: '<div class="alert err" style="margin-bottom:10px">Pasien memiliki riwayat alergi yang terkait dengan obat berikut:</div><ul class="list">' + r.peringatan.map(x => '<li>' + E(x) + '</li>').join('') + '</ul><p>Tetap lanjutkan resep ini?</p>', footer: '<button class="btn" data-x>Batal — ubah resep</button><button class="btn danger" data-ok>Saya paham, tetap resepkan</button>', onOpen: (bg, close) => bg.querySelector('[data-ok]').addEventListener('click', () => close(true)) });
        if (ok !== true) return null;
        r = await API.call('resep.simpan', Object.assign({ konfirmasi: true }, body));
      }
      return r;
    },
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    resepHtml(locked) {
      const items = this.state.resep, obat = API.peek('obat.list', {}) || [];
      if (!obat.length) API.swr('obat.list', {}, d => { if (this.state) { const r = this.root.querySelector('#rs'); if (r && !r.dataset.ok) { r.dataset.ok = 1; r.innerHTML = this.resepHtml(locked); } } }, 30000).catch(() => { });
      const rows = items.map((x, i) => '<div class="row" style="margin-bottom:8px;align-items:end"><div class="field" style="margin:0"><label>Obat</label><input class="input" value="' + E(x.nama) + '" disabled></div><div class="field" style="margin:0"><label>Dosis</label><input class="input" data-rs="dosis" data-i="' + i + '" value="' + E(x.dosis || '') + '"' + (locked ? ' disabled' : '') + '></div><div class="field" style="margin:0"><label>Aturan pakai</label><input class="input" data-rs="aturan" data-i="' + i + '" value="' + E(x.aturan || '') + '"' + (locked ? ' disabled' : '') + '></div><div class="field" style="margin:0"><label>Jumlah</label><input class="input" type="number" min="1" data-rs="jumlah" data-i="' + i + '" value="' + E(x.jumlah) + '"' + (locked ? ' disabled' : '') + '></div>' + (locked ? '' : '<button class="btn danger sm" data-act="delobat" data-i="' + i + '" aria-label="Hapus">' + U.ic('trash', 'sm') + '</button>') + '</div>').join('');
      this.root.addEventListener('input', e => { const t = e.target; if (t.dataset.rs) this.state.resep[+t.dataset.i][t.dataset.rs] = t.value; }, { once: false });
<<<<<<< HEAD
      return (rows || '<div class="muted small" style="margin-bottom:8px">Belum ada obat.</div>') + (locked ? '' : '<div class="row" style="align-items:end"><div class="field" style="margin:0"><label>Tambah obat</label><input class="input" id="ob-q" list="ob-l" placeholder="Ketik nama obat…" autocomplete="off"><datalist id="ob-l">' + obat.map(o => '<option value="' + E(o.nama) + '">stok ' + o.stok + '</option>').join('') + '</datalist></div><button class="btn" data-act="addobat">' + U.ic('plus', 'sm') + ' Tambah</button><button class="btn primary" data-act="saveresep">Simpan resep</button></div>');
    },
    addObat() { const q = this.root.querySelector('#ob-q').value.trim().toLowerCase(), o = (API.peek('obat.list', {}) || []).find(x => x.nama.toLowerCase() === q); if (!o) return U.toast('Pilih obat dari daftar', 'warn'); if (o.stok <= 0) U.toast('Perhatian: stok ' + o.nama + ' kosong', 'warn'); this.state.resep.push({ id_obat: o.id_obat, nama: o.nama, dosis: '', aturan: '', jumlah: 1 }); this.state.dirty = true; this.root.querySelector('#rs').innerHTML = this.resepHtml(false); },
=======
      return (rows || '<div class="muted small" style="margin-bottom:8px">Belum ada obat.</div>') + '<div class="field" style="margin-top:8px"><label>Catatan untuk apoteker</label><textarea class="textarea" id="rs-cat" rows="2" maxlength="300"' + (locked ? ' disabled' : '') + '>' + E((this.state.resep_meta && this.state.resep_meta.catatan_apoteker) || '') + '</textarea></div>' + (locked ? '' : '<div class="row" style="align-items:end"><div class="field" style="margin:0"><label>Tambah obat</label><input class="input" id="ob-q" list="ob-l" placeholder="Ketik nama obat…" autocomplete="off"><datalist id="ob-l">' + obat.map(o => '<option value="' + E(o.nama) + '">stok ' + o.stok + '</option>').join('') + '</datalist></div><button class="btn" data-act="addobat">' + U.ic('plus', 'sm') + ' Tambah</button><button class="btn primary" data-act="saveresep">Simpan resep</button></div>');
    },
    addObat() { const q = this.root.querySelector('#ob-q').value.trim().toLowerCase(), o = (API.peek('obat.list', {}) || []).find(x => x.nama.toLowerCase() === q); if (!o) return U.toast('Pilih obat dari daftar', 'warn'); if (o.stok <= 0) U.toast('Perhatian: stok ' + o.nama + ' kosong', 'warn'); this.state.resep.push({ id_obat: o.id_obat, nama: o.nama, dosis: '', aturan: '', jumlah: 1 }); this.state.dirty = true; this.root.querySelector('#rs').innerHTML = this.resepHtml(false); },
    catatanApt() { const e = this.root.querySelector('#rs-cat'); return e ? e.value.trim() : ''; },
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    collect() {
      const box = this.root.querySelector('#rd'), d = {}, vital = {}; box.querySelectorAll('[data-f]').forEach(e => { d[e.dataset.f] = e.value.trim(); }); box.querySelectorAll('[data-v]').forEach(e => { vital[e.dataset.v] = e.value.trim(); }); return { d, vital };
    },
    async save(silent) {
      const id = this.cur, { d, vital } = this.collect(); const ind = this.root.querySelector('#sv');
      try { if (can('super_admin', 'dokter')) { await API.call('rme.vital', { id_kunjungan: id, vital, keluhan: d.keluhan }); await API.call('rme.simpan', Object.assign({ id_kunjungan: id }, d)); } else await API.call('rme.vital', { id_kunjungan: id, vital, keluhan: d.keluhan }); this.state.dirty = false; if (ind) ind.textContent = 'Draf tersimpan ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); if (!silent) U.toast('Tersimpan', 'ok'); } catch (e) { if (!silent || e.code !== 'LOCKED') U.toast(e.message, 'err'); }
    },
<<<<<<< HEAD
    async saveResep(btn) { const items = this.state.resep.map(x => ({ id_obat: x.id_obat, dosis: x.dosis, aturan_pakai: x.aturan, jumlah: x.jumlah })); const r = await U.act(btn, () => API.call('resep.simpan', { id_kunjungan: this.cur, items }), 'Resep tersimpan'); if (r && r.stok_kurang.length) U.toast('Stok kurang: ' + r.stok_kurang.join(', '), 'warn', 5000); },
=======
    async saveResep(btn) { const items = this.state.resep.map(x => ({ id_obat: x.id_obat, dosis: x.dosis, aturan_pakai: x.aturan, jumlah: x.jumlah })); const r = await U.act(btn, () => this.kirimResep(items, this.catatanApt()), ''); if (r) U.toast('Resep ' + (r.no_resep || '') + ' tersimpan', 'ok'); if (r && r.stok_kurang && r.stok_kurang.length) U.toast('Stok kurang: ' + r.stok_kurang.join(', '), 'warn', 5000); },
>>>>>>> e530d8a (SIM Klinik v2.2.0)
    async odc(btn) { const R = this.root; await U.act(btn, () => API.call('odc.simpan', { id_kunjungan: this.cur, jam_masuk: R.querySelector('#od-i').value, jam_keluar: R.querySelector('#od-o').value, catatan_observasi: R.querySelector('#od-c').value }), 'Data ODC tersimpan'); },
    async done(btn) {
      if (!(await U.confirm('Selesaikan pemeriksaan? Setelah dikunci, perubahan hanya bisa lewat addendum.', 'Selesai & kunci'))) return;
      const { d, vital } = this.collect(); const items = this.state.resep.map(x => ({ id_obat: x.id_obat, dosis: x.dosis, aturan_pakai: x.aturan, jumlah: x.jumlah }));
<<<<<<< HEAD
      const r = await U.act(btn, async () => { await API.call('rme.vital', { id_kunjungan: this.cur, vital, keluhan: d.keluhan }); if (items.length) await API.call('resep.simpan', { id_kunjungan: this.cur, items }); return API.call('rme.selesai', { id_kunjungan: this.cur, data: d }); }, 'Pemeriksaan selesai');
=======
      const r = await U.act(btn, async () => { await API.call('rme.vital', { id_kunjungan: this.cur, vital, keluhan: d.keluhan }); if (items.length) { const rr = await this.kirimResep(items, this.catatanApt()); if (!rr) throw new Error('Resep dibatalkan — pemeriksaan belum diselesaikan.'); } return API.call('rme.selesai', { id_kunjungan: this.cur, data: d }); }, 'Pemeriksaan selesai');
>>>>>>> e530d8a (SIM Klinik v2.2.0)
      if (r) { this.state.dirty = false; U.toast(r.antrean_status === 'farmasi' ? 'Pasien diteruskan ke farmasi' : 'Pasien diteruskan ke kasir', 'ok'); this.load(this.cur); }
    },
    addendum() { U.formModal('Tambah Addendum', [{ k: 'isi', l: 'Isi addendum', t: 'textarea', req: 1 }, { k: 'alasan', l: 'Alasan perubahan', req: 1 }], d => API.call('rme.addendum', Object.assign({ id_kunjungan: this.cur }, d)), { ok: 'Addendum tersimpan' }).then(r => { if (r) this.load(this.cur); }); }
  };
})();
