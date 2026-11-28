/* pages2.js — Farmasi, Kasir, Obat, Jadwal & Reservasi, Tindak Lanjut, Dokumen, Laporan, Dashboard */
(function () {
  'use strict';
  const E = U.esc, P = (window.Pages = window.Pages || {});
  const role = () => App.user.role, can = (...r) => r.indexOf(role()) > -1;
  const fail = (root, sel, e) => { const n = root.querySelector(sel); if (n) n.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; };

  // ---------- Farmasi ----------
  P.farmasi = {
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Farmasi</h1><div class="sub">Resep masuk dari dokter · stok dipotong otomatis (FEFO)</div></div></div><div id="fr">' + U.skel(3) + '</div>';
      U.on(root, { st: async el => { const r = this.rows.find(x => x.id_resep === el.dataset.id); const old = r.status; r.status = el.dataset.s; this.draw(root);
        try { const x = await API.call('resep.status', { id_resep: el.dataset.id, status: el.dataset.s }); if (x.mutasi && x.mutasi.length) U.toast('Stok terpotong dari ' + x.mutasi.length + ' batch', 'ok'); API.invalidate('obat.list'); } catch (e) { r.status = old; this.draw(root); U.toast(e.message, 'err'); } },
        det: async el => { const d = await U.act(el, () => API.call('rme.get', { id_kunjungan: this.rows.find(x => x.id_resep === el.dataset.id).id_kunjungan })); if (!d) return; U.modal({ title: 'Resep · ' + d.pasien.nama, body: (d.pasien.alergi ? '<div class="alert warn">Alergi: ' + E(d.pasien.alergi) + '</div>' : '') + U.table([{ l: 'Obat', k: 'nama_obat' }, { l: 'Dosis', k: 'dosis' }, { l: 'Aturan pakai', k: 'aturan_pakai' }, { l: 'Jumlah', k: 'jumlah', r: 1 }], d.resep ? d.resep.detail : []), footer: '<button class="btn" data-x>Tutup</button>' }); } });
    },
    rows: [],
    draw(root) {
      const g = ['dibuat', 'disiapkan', 'diserahkan'], T = { dibuat: 'Baru', disiapkan: 'Disiapkan', diserahkan: 'Diserahkan' };
      root.querySelector('#fr').innerHTML = '<div class="grid g-3">' + g.map(s => { const l = this.rows.filter(r => r.status === s); return '<div class="card"><div class="card-h"><h3>' + T[s] + '</h3><span class="chip">' + l.length + '</span></div><div class="qlist">' + (l.map(r => '<div class="qrow" style="flex-wrap:wrap"><div style="flex:1;min-width:140px"><div class="fw6">' + E(r.nama_pasien) + '</div><div class="small muted">' + E(r.no_rm) + ' · ' + E(r.nama_dokter) + '</div>' + (r.alergi ? '<span class="chip err">Alergi: ' + E(r.alergi) + '</span>' : '') + '</div><div class="inline"><button class="btn sm" data-act="det" data-id="' + r.id_resep + '">Lihat</button>' + (s === 'dibuat' && can('super_admin', 'apoteker') ? '<button class="btn sm primary" data-act="st" data-s="disiapkan" data-id="' + r.id_resep + '">Siapkan</button>' : '') + (s === 'disiapkan' && can('super_admin', 'apoteker') ? '<button class="btn sm primary" data-act="st" data-s="diserahkan" data-id="' + r.id_resep + '">Serahkan</button>' : '') + '</div></div>').join('') || '<div class="empty small">Kosong</div>') + '</div></div>'; }).join('') + '</div>';
    },
    load(root) { return API.swr('resep.list', {}, d => { this.rows = d; this.draw(root); }, 3000).catch(e => fail(root, '#fr', e)); },
    show(root) { this.load(root); }, poll(root) { return this.load(root); }
  };

  // ---------- Kasir ----------
  const METODE = [['tunai', 'Tunai'], ['transfer', 'Transfer'], ['qris', 'QRIS'], ['lainnya', 'Lainnya']];
  P.kasir = {
    cur: null, belum: [], trx: [],
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Kasir</h1><div class="sub">Tagihan kunjungan & pembayaran</div></div><div id="kr" class="chip"></div></div><div class="split"><div><div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Menunggu pembayaran</h3></div><div class="card-b flush" id="kb">' + U.skel(3) + '</div></div><div class="card"><div class="card-h"><h3>Transaksi hari ini</h3></div><div class="card-b flush" id="kt"></div></div></div><div id="kd"><div class="card"><div class="empty">' + U.ic('cash') + '<div>Pilih pasien untuk melihat tagihan</div></div></div></div></div>';
      root.addEventListener('click', e => { const r = e.target.closest('[data-kj]'); if (r) return App.go('#/kasir/' + r.dataset.kj); const t = e.target.closest('[data-trx]'); if (t) this.struk(t.dataset.trx); });
      U.on(root, { bayar: el => this.bayar(el, root), batal: el => this.batal(el), cetak: el => this.struk(el.dataset.id) });
    },
    drawList(root) {
      root.querySelector('#kb').innerHTML = this.belum.length ? '<div class="qlist">' + this.belum.map(a => '<div class="qrow list-sel' + (a.id_kunjungan === this.cur ? ' sel' : '') + '" data-kj="' + a.id_kunjungan + '"><div class="qno">' + E(a.no_antrean) + '</div><div style="flex:1;min-width:0"><div class="fw6">' + E(a.nama_pasien) + '</div><div class="small muted">' + E(a.no_rm) + '</div></div>' + U.badge(a.status) + '</div>').join('') + '</div>' : '<div class="empty small">Tidak ada tagihan menunggu</div>';
      root.querySelector('#kt').innerHTML = this.trx.length ? '<div class="qlist">' + this.trx.map(t => '<div class="qrow list-sel" data-trx="' + t.id_transaksi + '"><div style="flex:1;min-width:0"><div class="fw6">' + E(t.nama_pasien) + '</div><div class="small muted">' + E(t.no_kuitansi) + ' · ' + E(t.metode_bayar) + '</div></div><div class="mono fw6">' + U.rp(t.total) + '</div>' + U.badge(t.status) + '</div>').join('') + '</div>' : '<div class="empty small">Belum ada transaksi</div>';
    },
    loadList(root) {
      API.swr('kasir.belumLunas', {}, d => { this.belum = d; this.drawList(root); }, 3000).catch(() => { });
      API.swr('kasir.list', {}, d => { this.trx = d; this.drawList(root); }, 3000).catch(() => { });
      API.swr('kasir.rekap', {}, r => { root.querySelector('#kr').textContent = 'Hari ini: ' + U.rp(r.total) + ' · ' + r.jumlah + ' transaksi'; }, 5000).catch(() => { });
    },
    async show(root, params) { this.root = root; this.loadList(root); const id = params && params[0]; if (!id) { this.cur = null; return; } this.cur = id; this.drawList(root); this.tagihan(root, id); },
    poll(root) { this.loadList(root); },
    async tagihan(root, id) {
      const box = root.querySelector('#kd'); box.innerHTML = '<div class="card"><div class="card-b">' + U.skel(4) + '</div></div>';
      try { const t = await API.call('kasir.tagihan', { id_kunjungan: id }); if (this.cur !== id) return; this.t = t;
        const lunas = t.lunas, trx = t.transaksi, disc = lunas ? trx.diskon : 0;
        box.innerHTML = '<div class="card"><div class="card-h"><div><h3>' + E(t.kunjungan.nama_pasien) + '</h3><div class="small muted">' + E(t.kunjungan.no_rm) + '</div></div>' + (lunas ? U.badge('lunas') : U.badge('menunggu')) + '</div><div class="card-b">' +
          (t.resep_belum ? '<div class="alert warn">Resep belum diserahkan farmasi — tagihan obat mungkin belum final.</div>' : '') + U.table([{ l: 'Item', f: i => E(i.nama_item) + ' <span class="chip">' + E(i.jenis) + '</span>' }, { l: 'Qty', k: 'qty', r: 1 }, { l: 'Harga', f: i => U.rp(i.harga), r: 1 }, { l: 'Subtotal', f: i => U.rp(i.subtotal), r: 1 }], t.items) +
          '<div class="tot"><div class="inline" style="justify-content:space-between"><span>Subtotal</span><b class="mono">' + U.rp(t.subtotal) + '</b></div>' +
          (lunas ? (disc ? '<div class="inline" style="justify-content:space-between"><span>Diskon</span><b class="mono">- ' + U.rp(disc) + '</b></div>' : '') + '<div class="inline" style="justify-content:space-between;font-size:1.2em"><span>Total</span><b class="mono">' + U.rp(trx.total) + '</b></div><div class="small muted">No. kuitansi ' + E(trx.no_kuitansi) + ' · ' + E(trx.metode_bayar) + '</div>'
            : (can('super_admin', 'perawat') ? '<div class="row" style="margin-top:10px"><div class="field"><label>Diskon (Rp)</label><input class="input" id="k-dis" type="number" min="0" value="0" inputmode="numeric"></div><div class="field"><label>Metode</label><select class="select" id="k-met">' + METODE.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join('') + '</select></div><div class="field"><label>Diterima (Rp)</label><input class="input" id="k-dit" type="number" min="0" inputmode="numeric" placeholder="' + t.subtotal + '"></div></div><div class="inline" style="justify-content:space-between;font-size:1.2em"><span>Total bayar</span><b class="mono" id="k-tot">' + U.rp(t.subtotal) + '</b></div><div class="small muted" id="k-kem"></div>' : '')) + '</div></div>' +
          '<div class="sticky-actions">' + (lunas ? '<button class="btn primary" data-act="cetak" data-id="' + trx.id_transaksi + '">' + U.ic('print', 'sm') + ' Cetak struk</button>' + (can('super_admin', 'perawat') ? '<button class="btn danger" data-act="batal" data-id="' + trx.id_transaksi + '">' + (role() === 'super_admin' ? 'Batalkan' : 'Ajukan pembatalan') + '</button>' : '') : (can('super_admin', 'perawat') ? '<button class="btn primary" data-act="bayar">' + U.ic('check', 'sm') + ' Bayar & cetak struk</button>' : '')) + '</div></div>';
        const dis = box.querySelector('#k-dis'), dit = box.querySelector('#k-dit'); if (dis) { const hit = () => { const tot = Math.max(0, t.subtotal - (+dis.value || 0)); box.querySelector('#k-tot').textContent = U.rp(tot); const d = +dit.value; box.querySelector('#k-kem').textContent = d ? (d >= tot ? 'Kembalian ' + U.rp(d - tot) : 'Kurang ' + U.rp(tot - d)) : ''; }; dis.oninput = dit.oninput = hit; }
      } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
    },
    async bayar(btn, root) {
      const id = this.cur, d = { id_kunjungan: id, metode: root.querySelector('#k-met').value, diskon: +root.querySelector('#k-dis').value || 0, diterima: +root.querySelector('#k-dit').value || 0 };
      if (d.diterima && d.metode === 'tunai' && d.diterima < this.t.subtotal - d.diskon) return U.toast('Uang diterima kurang dari total', 'warn');
      const r = await U.act(btn, () => API.call('kasir.bayar', d), 'Pembayaran tercatat'); if (!r) return;
      API.invalidate('kasir'); API.invalidate('antrean'); this.tagihan(root, id); this.loadList(root); this.struk(r.transaksi.id_transaksi, d.diterima || r.diterima);
    },
    async struk(id, diterima) { const data = await U.act(null, () => API.call('struk.data', { id_transaksi: id, diterima: diterima || 0 })); if (data) Struk.pratinjau({ jenis: 'STRUK', nomor: data.NOTA, data, waNomor: '' }); },
    async batal(btn) { const a = await U.prompt('Alasan pembatalan', 'Alasan', { multi: 1 }); if (!a) return; const r = await U.act(btn, () => API.call('kasir.batal', { id_transaksi: btn.dataset.id, alasan: a })); if (!r) return; U.toast(r.diajukan ? 'Permintaan dikirim ke Super Admin' : 'Transaksi dibatalkan', 'ok'); API.invalidate('kasir'); this.tagihan(this.root, this.cur); this.loadList(this.root); }
  };

  // ---------- Obat & Stok ----------
  P.obat = {
    tab: 'stok', rows: [],
    init(root) {
      const adm = can('super_admin', 'apoteker');
      root.innerHTML = '<div class="page-head"><div><h1>Obat & Stok</h1><div class="sub">Stok per batch · FEFO · peringatan kedaluwarsa</div></div>' + (adm ? '<button class="btn primary" data-act="baru">' + U.ic('plus', 'sm') + ' Obat Baru</button>' : '') + '</div><div id="ob-w"></div><div class="tabs" id="ob-t"><button data-tab="stok" class="on">Stok</button><button data-tab="mutasi">Mutasi</button>' + (adm ? '<button data-tab="setuju">Persetujuan</button>' : '') + '</div><div id="ob-b">' + U.skel(5) + '</div>';
      root.querySelector('#ob-t').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; this.tab = b.dataset.tab; root.querySelectorAll('#ob-t button').forEach(x => x.classList.toggle('on', x === b)); this.draw(root); });
      root.querySelector('#ob-b').addEventListener('click', e => { const t = e.target.closest('tr[data-i]'); if (t && this.tab === 'stok') this.detail(this.rows[+t.dataset.i], root); });
      U.on(root, { baru: () => this.form(null, root) });
    },
    form(o, root) { return U.formModal(o ? 'Ubah Obat' : 'Obat Baru', [{ k: 'nama', l: 'Nama obat', req: 1, v: o && o.nama }, { k: 'satuan', l: 'Satuan', req: 1, v: o && o.satuan, ph: 'tablet / botol' }, { k: 'kategori', l: 'Kategori', v: o && o.kategori }, { k: 'harga_jual', l: 'Harga jual', t: 'number', req: 1, v: o && o.harga_jual }, { k: 'stok_minimum', l: 'Stok minimum', t: 'number', v: o ? o.stok_minimum : 10 }], d => { if (o) d.id_obat = o.id_obat; return API.call('obat.simpan', d); }, { ok: 'Obat tersimpan' }).then(r => { if (r) { API.invalidate('obat.list'); API.invalidate('boot'); this.load(root); } return r; }); },
    detail(o, root) {
      const adm = can('super_admin', 'apoteker');
      U.modal({ title: o.nama, size: 'lg', body: '<div class="small muted" style="margin-bottom:8px">Stok total <b>' + o.stok + ' ' + E(o.satuan) + '</b> · min ' + o.stok_minimum + ' · ' + U.rp(o.harga_jual) + '</div>' + U.table([{ l: 'Batch', k: 'no_batch' }, { l: 'Kedaluwarsa', f: b => U.tgl(b.tgl_kedaluwarsa) + (b.expired ? ' <span class="badge b-err">ED</span>' : b.dekat ? ' <span class="badge b-warn">dekat</span>' : '') }, { l: 'Sisa', k: 'stok_sisa', r: 1 }, { l: '', f: b => adm ? '<button class="btn sm" data-op="' + b.id_batch + '" data-s="' + b.stok_sisa + '">Opname</button>' : '' }], o.batch, { empty: 'Belum ada batch' }),
        footer: (adm ? '<button class="btn" data-ubah>Ubah data</button><button class="btn primary" data-masuk>' + U.ic('plus', 'sm') + ' Batch masuk</button>' : '') + '<button class="btn" data-x>Tutup</button>',
        onOpen: (bg, close) => { const b = (s, f) => { const e = bg.querySelector(s); if (e) e.addEventListener('click', f); };
          b('[data-ubah]', () => { close(); this.form(o, root); });
          b('[data-masuk]', () => { close(); U.formModal('Batch Masuk · ' + o.nama, [{ k: 'no_batch', l: 'No. batch', req: 1 }, { k: 'qty', l: 'Jumlah', t: 'number', req: 1 }, { k: 'tgl_kedaluwarsa', l: 'Tanggal kedaluwarsa', t: 'date', req: 1 }, { k: 'harga_beli', l: 'Harga beli satuan', t: 'number' }], d => API.call('batch.masuk', Object.assign({ id_obat: o.id_obat }, d)), { ok: 'Stok masuk tercatat' }).then(r => { if (r) { API.invalidate('obat.list'); API.invalidate('stok'); this.load(root); } }); });
          bg.querySelectorAll('[data-op]').forEach(x => x.addEventListener('click', () => { close(); U.formModal('Opname · batch ' + x.dataset.op, [{ k: 'stok_fisik', l: 'Stok fisik (hasil hitung)', t: 'number', req: 1, v: x.dataset.s }, { k: 'alasan', l: 'Alasan selisih', req: 1 }], d => API.call('stok.opname', Object.assign({ id_batch: x.dataset.op }, d)), { ok: 'Opname diproses' }).then(r => { if (r) { U.toast(r.diajukan ? 'Menunggu persetujuan Super Admin' : 'Stok disesuaikan', 'ok'); API.invalidate('obat.list'); this.load(root); } }); })); } });
    },
    async draw(root) {
      const b = root.querySelector('#ob-b');
      if (this.tab === 'stok') b.innerHTML = '<div class="card"><div class="card-b"><input class="input" id="ob-q" placeholder="Cari obat…"></div><div class="card-b flush" id="ob-l"></div></div>', this.list(root, '');
      else if (this.tab === 'mutasi') { b.innerHTML = U.skel(4); try { const m = await API.call('stok.mutasi', {}); b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Waktu', f: x => E(String(x.tanggal).slice(0, 16)) }, { l: 'Obat', k: 'nama_obat' }, { l: 'Jenis', k: 'jenis' }, { l: 'Jumlah', k: 'jumlah', r: 1 }, { l: 'Ket.', k: 'keterangan' }], m, { empty: 'Belum ada mutasi' }) + '</div></div>'; } catch (e) { fail(root, '#ob-b', e); } }
      else { b.innerHTML = U.skel(3); try { const p = await API.call('persetujuan.list', {}); b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Jenis', k: 'jenis' }, { l: 'Diajukan', f: x => E(x.nama_pengaju || x.diajukan_oleh) }, { l: 'Alasan', k: 'alasan' }, { l: 'Status', f: x => U.badge(x.status) }, { l: '', f: x => x.status === 'menunggu' && role() === 'super_admin' ? '<button class="btn sm primary" data-pj="' + x.id_persetujuan + '" data-y="1">Setujui</button> <button class="btn sm danger" data-pj="' + x.id_persetujuan + '">Tolak</button>' : '' }], p, { empty: 'Tidak ada pengajuan' }) + '</div></div>'; b.querySelectorAll('[data-pj]').forEach(x => x.addEventListener('click', async () => { const r = await U.act(x, () => API.call('persetujuan.putus', { id_persetujuan: x.dataset.pj, setuju: !!x.dataset.y, catatan: '' }), 'Keputusan tersimpan'); if (r) { API.invalidate('obat.list'); this.draw(root); } })); } catch (e) { fail(root, '#ob-b', e); } }
    },
    list(root, q) {
      const l = root.querySelector('#ob-l'); if (!l) return; const rows = this.rows.filter(o => !q || o.nama.toLowerCase().indexOf(q) > -1); this._v = rows;
      l.innerHTML = U.table([{ l: 'Obat', f: o => '<b>' + E(o.nama) + '</b>' + (o.ada_expired ? ' <span class="badge b-err">ED</span>' : o.dekat_ed ? ' <span class="badge b-warn">ED dekat</span>' : '') }, { l: 'Kategori', k: 'kategori' }, { l: 'Stok', f: o => '<span class="' + (o.rendah ? 'txt-err fw7' : '') + '">' + o.stok + ' ' + E(o.satuan) + '</span>', r: 1 }, { l: 'Min', k: 'stok_minimum', r: 1 }, { l: 'Harga', f: o => U.rp(o.harga_jual), r: 1 }], rows, { click: 1, empty: 'Obat tidak ditemukan' });
      const qi = root.querySelector('#ob-q'); if (qi && !qi._b) { qi._b = 1; qi.addEventListener('input', U.debounce(() => { this.list(root, qi.value.trim().toLowerCase()); }, 150)); }
      l.onclick = e => { const t = e.target.closest('tr[data-i]'); if (t) this.detail(rows[+t.dataset.i], root); };
    },
    load(root) {
      API.swr('obat.list', {}, d => { this.rows = d; if (this.tab === 'stok') this.list(root, (root.querySelector('#ob-q') || {}).value ? root.querySelector('#ob-q').value.toLowerCase() : ''); const w = d.filter(o => o.rendah).length, e = d.filter(o => o.ada_expired || o.dekat_ed).length; root.querySelector('#ob-w').innerHTML = (w || e) ? '<div class="alert warn" style="margin-bottom:12px">' + U.ic('alert', 'sm') + ' ' + (w ? w + ' obat stok rendah' : '') + (w && e ? ' · ' : '') + (e ? e + ' obat ada batch kedaluwarsa / mendekati' : '') + '</div>' : ''; }, 8000).catch(e => fail(root, '#ob-b', e));
    },
    show(root) { this.load(root); if (this.tab !== 'stok') this.draw(root); else if (!root.querySelector('#ob-l')) this.draw(root); }
  };

  // ---------- Jadwal & Reservasi ----------
  const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  P.jadwal = {
    tab: 'jadwal',
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Jadwal Dokter</h1><div class="sub">Jadwal praktik, kuota, dan reservasi</div></div><div class="inline"><button class="btn" data-act="res">' + U.ic('plus', 'sm') + ' Reservasi</button>' + (can('super_admin', 'dokter') ? '<button class="btn primary" data-act="baru">' + U.ic('plus', 'sm') + ' Jadwal</button>' : '') + '</div></div><div class="tabs" id="jd-t"><button data-tab="jadwal" class="on">Jadwal praktik</button><button data-tab="reservasi">Reservasi</button></div><div id="jd-b">' + U.skel(4) + '</div>';
      root.querySelector('#jd-t').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; this.tab = b.dataset.tab; root.querySelectorAll('#jd-t button').forEach(x => x.classList.toggle('on', x === b)); this.load(root); });
      U.on(root, { baru: () => this.form(null, root), res: () => this.resForm(root), ubah: el => this.form(this.rows.find(j => j.id_jadwal === el.dataset.id), root),
        rs: async el => { const r = await U.act(el, () => API.call('reservasi.status', { id_reservasi: el.dataset.id, status: el.dataset.s }), 'Status diperbarui'); if (r) { API.invalidate('reservasi'); this.load(root); } } });
    },
    rows: [],
    form(j, root) {
      const dok = App.ref.dokter.filter(d => role() !== 'dokter' || d.user_id === App.user.id);
      return U.formModal(j ? 'Ubah Jadwal' : 'Jadwal Baru', [{ k: 'id_dokter', l: 'Dokter', t: 'select', opts: dok.map(d => ({ v: d.user_id, l: d.nama })), v: j && j.id_dokter }, { k: 'hari', l: 'Hari', t: 'select', opts: HARI, v: j && j.hari }, { k: 'jam_mulai', l: 'Jam mulai', t: 'time', v: j ? j.jam_mulai : '08:00' }, { k: 'jam_selesai', l: 'Jam selesai', t: 'time', v: j ? j.jam_selesai : '12:00' }, { k: 'kuota', l: 'Kuota pasien', t: 'number', v: j ? j.kuota : 20 }, { k: 'status', l: 'Status', t: 'select', opts: [{ v: 'aktif', l: 'Aktif' }, { v: 'cuti', l: 'Cuti (pada tanggal pengecualian)' }], v: j && j.status }, { k: 'tgl_pengecualian', l: 'Tanggal cuti (jika cuti)', t: 'date', v: j && j.tgl_pengecualian }], d => { if (j) d.id_jadwal = j.id_jadwal; return API.call('jadwal.simpan', d); }, { ok: 'Jadwal tersimpan' }).then(r => { if (r) { API.invalidate('jadwal'); if (r.reservasi_terdampak) U.toast(r.reservasi_terdampak + ' reservasi terdampak — hubungi pasien', 'warn', 6000); this.load(root); } });
    },
    resForm(root) {
      const dok = App.ref.dokter;
      return U.formModal('Reservasi Baru', [{ k: 'no_rm', l: 'No. RM pasien', req: 1, ph: 'RM-000001' }, { k: 'id_dokter', l: 'Dokter', t: 'select', opts: dok.map(d => ({ v: d.user_id, l: d.nama })) }, { k: 'tanggal', l: 'Tanggal', t: 'date', req: 1, v: U.addDays(U.today(), 1) }, { k: 'jam', l: 'Jam', t: 'time', v: '09:00' }, { k: 'catatan', l: 'Catatan', t: 'textarea' }], d => API.call('reservasi.simpan', Object.assign({ jenis: 'reservasi' }, d)), { ok: 'Reservasi tersimpan' }).then(r => { if (r) { API.invalidate('reservasi'); this.tab = 'reservasi'; this.load(root); } });
    },
    async load(root) {
      const b = root.querySelector('#jd-b');
      try {
        if (this.tab === 'jadwal') await API.swr('jadwal.list', {}, d => { this.rows = d; const adm = can('super_admin', 'dokter'); b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Dokter', k: 'nama_dokter', cls: 'fw6' }, { l: 'Hari', k: 'hari' }, { l: 'Jam', f: j => E(j.jam_mulai) + '–' + E(j.jam_selesai) }, { l: 'Kuota', k: 'kuota', r: 1 }, { l: 'Status', f: j => U.badge(j.status === 'cuti' ? 'batal' : 'aktif', j.status === 'cuti' ? 'cuti ' + (j.tgl_pengecualian || '') : 'aktif') }, { l: '', f: j => adm ? '<button class="btn sm" data-act="ubah" data-id="' + j.id_jadwal + '">Ubah</button>' : '' }], d, { empty: 'Belum ada jadwal' }) + '</div></div>'; }, 30000);
        else await API.swr('reservasi.list', { dari: U.today(), sampai: U.addDays(U.today(), 60) }, d => { b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Tanggal', f: r => U.tgl(r.tanggal) + ' ' + E(r.jam) }, { l: 'Pasien', f: r => '<b>' + E(r.nama_pasien) + '</b><div class="small muted">' + E(r.no_rm) + '</div>' }, { l: 'Dokter', k: 'nama_dokter' }, { l: 'Jenis', k: 'jenis' }, { l: 'Status', f: r => U.badge(r.status) }, { l: '', f: r => r.status === 'dijadwalkan' ? '<button class="btn sm" data-act="rs" data-s="hadir" data-id="' + r.id_reservasi + '">Hadir</button> <button class="btn sm ghost" data-act="rs" data-s="batal" data-id="' + r.id_reservasi + '">Batal</button>' : '' }], d, { empty: 'Belum ada reservasi' }) + '</div></div>'; }, 10000);
      } catch (e) { fail(root, '#jd-b', e); }
    },
    show(root) { this.load(root); }
  };

  // ---------- Tindak Lanjut ----------
  P.tindaklanjut = {
    init(root) { root.innerHTML = '<div class="page-head"><div><h1>Tindak Lanjut</h1><div class="sub">Kontrol & pengingat pasien (WhatsApp)</div></div></div><div class="card"><div class="card-b flush" id="tl">' + U.skel(4) + '</div></div>';
      U.on(root, { kirim: async el => { const r = await U.act(el, () => API.call('tl.kirim', { id_reservasi: el.dataset.id })); if (r) { U.toast(r.antri ? 'Pengingat masuk antrean WhatsApp' : 'Tidak ada yang dikirim (tanpa persetujuan WA / nomor)', r.antri ? 'ok' : 'warn'); this.show(root); } } }); },
    show(root) { API.swr('tl.list', {}, d => { root.querySelector('#tl').innerHTML = U.table([{ l: 'Tanggal', f: r => U.tgl(r.tanggal) }, { l: 'Pasien', f: r => '<b>' + E(r.nama_pasien) + '</b><div class="small muted">' + E(r.no_rm) + ' · ' + E(r.no_hp) + '</div>' }, { l: 'Dokter', k: 'nama_dokter' }, { l: 'WA', f: r => r.wa_consent === 'tidak' ? '<span class="badge b-err">tidak setuju</span>' : U.badge(r.pengingat_terkirim ? 'selesai' : 'menunggu', r.pengingat_terkirim ? 'terkirim' : 'belum') }, { l: '', f: r => '<button class="btn sm primary" data-act="kirim" data-id="' + r.id_reservasi + '">Kirim pengingat</button>' }], d, { empty: 'Tidak ada tindak lanjut' }); }, 10000).catch(e => fail(root, '#tl', e)); }
  };

  // ---------- Dokumen (kuitansi, surat, resep) ----------
  const tglPnj = s => new Date(String(s).slice(0, 10) + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  P.dokumen = {
    init(root) { root.innerHTML = '<div class="page-head"><div><h1>Dokumen</h1><div class="sub">Surat keterangan, rujukan, dan salinan resep</div></div></div><div class="split"><div class="card"><div class="card-h"><h3>Kunjungan selesai hari ini</h3></div><div class="card-b flush" id="dl">' + U.skel(3) + '</div></div><div id="dd"><div class="card"><div class="empty">' + U.ic('doc') + '<div>Pilih kunjungan</div></div></div></div></div>';
      root.querySelector('#dl').addEventListener('click', e => { const r = e.target.closest('[data-kj]'); if (r) App.go('#/dokumen/' + r.dataset.kj); });
      U.on(root, { surat: el => this.surat(el.dataset.j), cetak: el => this.cetak(el.dataset.i), resep: () => this.resep() }); },
    async show(root, params) { this.root = root; API.swr('antrean.list', {}, d => { this.rows = d.filter(a => ['farmasi', 'kasir', 'selesai'].indexOf(a.status) > -1 && (role() !== 'dokter' || a.id_dokter === App.user.id)); root.querySelector('#dl').innerHTML = this.rows.length ? '<div class="qlist">' + this.rows.map(a => '<div class="qrow list-sel' + (a.id_kunjungan === this.cur ? ' sel' : '') + '" data-kj="' + a.id_kunjungan + '"><div class="qno">' + E(a.no_antrean) + '</div><div style="flex:1"><div class="fw6">' + E(a.nama_pasien) + '</div><div class="small muted">' + E(a.nama_dokter) + '</div></div></div>').join('') + '</div>' : '<div class="empty small">Belum ada kunjungan selesai</div>'; }, 5000).catch(() => { });
      const id = params && params[0]; if (!id) return; this.cur = id; const box = root.querySelector('#dd'); box.innerHTML = '<div class="card"><div class="card-b">' + U.skel(3) + '</div></div>';
      try { this.d = await API.call('dok.data', { id_kunjungan: id }); this.draw(); } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; } },
    draw() { const d = this.d, can2 = can('super_admin', 'dokter');
      this.root.querySelector('#dd').innerHTML = '<div class="card"><div class="card-h"><h3>' + E(d.pasien.nama) + '</h3><span class="small muted">' + E(d.pasien.no_rm) + '</span></div><div class="card-b"><div class="inline">' + (can2 ? '<button class="btn primary" data-act="surat" data-j="keterangan">Surat keterangan</button><button class="btn primary" data-act="surat" data-j="rujukan">Surat rujukan</button>' : '') + '<button class="btn" data-act="resep">' + U.ic('print', 'sm') + ' Salinan resep</button></div><h4 style="margin:16px 0 8px">Surat tercatat</h4>' + U.table([{ l: 'Nomor', k: 'no_surat' }, { l: 'Jenis', k: 'jenis' }, { l: 'Tanggal', f: s => U.tgl(s.tanggal) }, { l: '', f: (s, i) => '<button class="btn sm" data-act="cetak" data-i="' + i + '">Cetak</button>' }], d.surat, { empty: 'Belum ada surat' }) + '</div></div>'; },
    kop() { const k = this.d.klinik; return '<div class="kop"><h2>' + E(k.nama) + '</h2><div>' + E(k.alamat) + ' · Telp ' + E(k.telp) + '</div></div>'; },
    async surat(j) { const ket = j === 'rujukan' ? 'Tujuan rujukan & alasan' : 'Isi surat (mis. istirahat 2 hari)'; const isi = await U.prompt('Surat ' + j, ket, { multi: 1 }); if (!isi) return; const r = await U.act(null, () => API.call('dok.suratSimpan', { id_kunjungan: this.cur, jenis: j, isi }), 'Surat tersimpan'); if (!r) return; this.d = await API.call('dok.data', { id_kunjungan: this.cur }); this.draw(); this.cetak(this.d.surat.length - 1); },
    cetak(i) { const d = this.d, s = d.surat[+i]; if (!s) return; U.print('<div class="doc">' + this.kop() + '<h3 style="text-align:center;text-decoration:underline">SURAT ' + E(String(s.jenis).toUpperCase()) + '</h3><div style="text-align:center">No. ' + E(s.no_surat) + '</div><p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p><table class="doc-t"><tr><td>Nama</td><td>: ' + E(d.pasien.nama) + '</td></tr><tr><td>No. RM</td><td>: ' + E(d.pasien.no_rm) + '</td></tr><tr><td>Umur</td><td>: ' + U.umur(d.pasien.tgl_lahir) + '</td></tr></table><p style="white-space:pre-wrap">' + E(s.isi) + '</p><div class="ttd">' + tglPnj(s.tanggal) + '<br>Dokter pemeriksa<br><br><br><b>' + E(d.dokter ? d.dokter.nama : '') + '</b></div></div>'); },
    async resep() { const r = await API.call('rme.get', { id_kunjungan: this.cur }); const items = r.resep ? r.resep.detail : []; U.print('<div class="doc">' + this.kop() + '<h3 style="text-align:center">SALINAN RESEP</h3><p><b>' + E(r.pasien.nama) + '</b> (' + E(r.pasien.no_rm) + ') · ' + U.tgl(this.d.kunjungan.tanggal) + '</p>' + (items.length ? '<ol>' + items.map(x => '<li><b>' + E(x.nama_obat) + '</b> — ' + E(x.jumlah) + '<br><span>' + E(x.dosis) + ', ' + E(x.aturan_pakai) + '</span></li>').join('') + '</ol>' : '<p>Tidak ada resep.</p>') + '<div class="ttd">' + E(this.d.dokter ? this.d.dokter.nama : '') + '</div></div>'); }
  };

  // ---------- Laporan ----------
  const LJ = [['kunjungan', 'Kunjungan'], ['pendapatan', 'Pendapatan'], ['belum_lunas', 'Belum lunas'], ['rekap_kasir', 'Rekap kasir'], ['stok', 'Stok obat'], ['kedaluwarsa', 'Kedaluwarsa'], ['mutasi', 'Mutasi stok']];
  const LROLE = { kunjungan: ['super_admin'], pendapatan: ['super_admin'], belum_lunas: ['super_admin', 'perawat'], rekap_kasir: ['super_admin', 'perawat'], stok: ['super_admin', 'apoteker'], kedaluwarsa: ['super_admin', 'apoteker'], mutasi: ['super_admin', 'apoteker'] };
  P.laporan = {
    init(root) { const opts = LJ.filter(j => LROLE[j[0]].indexOf(role()) > -1); this.j = opts[0][0];
      root.innerHTML = '<div class="page-head"><div><h1>Laporan</h1><div class="sub">Pilih jenis dan periode</div></div><div class="inline"><button class="btn" data-act="xls">Excel</button><button class="btn" data-act="pdf">' + U.ic('print', 'sm') + ' Cetak / PDF</button></div></div><div class="card" style="margin-bottom:14px"><div class="card-b"><div class="row"><div class="field"><label>Jenis</label><select class="select" id="lp-j">' + opts.map(j => '<option value="' + j[0] + '">' + j[1] + '</option>').join('') + '</select></div><div class="field"><label>Dari</label><input class="input" type="date" id="lp-a" value="' + U.addDays(U.today(), -6) + '"></div><div class="field"><label>Sampai</label><input class="input" type="date" id="lp-b" value="' + U.today() + '"></div></div></div></div><div class="card"><div class="card-b flush" id="lp">' + U.skel(4) + '</div></div>';
      root.querySelectorAll('select,input').forEach(e => e.addEventListener('change', () => this.load(root)));
      U.on(root, { xls: () => this.xls(), pdf: () => this.pdf() }); },
    async load(root) { const b = root.querySelector('#lp'); b.innerHTML = U.skel(4); try { this.r = await API.call('laporan.get', { jenis: root.querySelector('#lp-j').value, dari: root.querySelector('#lp-a').value, sampai: root.querySelector('#lp-b').value }); b.innerHTML = U.table(this.r.cols.map(c => ({ l: c.l, k: c.k })), this.r.rows, { empty: 'Tidak ada data pada periode ini' }) + '<div class="card-b small muted">' + this.r.rows.length + ' baris</div>'; } catch (e) { b.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; } },
    show(root) { this.load(root); },
    xls() { if (!this.r || !window.XLSX) return U.toast(window.XLSX ? 'Belum ada data' : 'Pustaka Excel belum termuat, coba lagi', 'warn'); const a = [this.r.cols.map(c => c.l)].concat(this.r.rows.map(x => this.r.cols.map(c => x[c.k]))), ws = XLSX.utils.aoa_to_sheet(a), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Laporan'); XLSX.writeFile(wb, 'laporan-' + this.r.jenis + '-' + this.r.dari + '_' + this.r.sampai + '.xlsx'); },
    pdf() { if (!this.r) return; U.print('<div class="doc"><h2>Laporan ' + E(this.r.jenis) + '</h2><div>Periode ' + U.tgl(this.r.dari) + ' – ' + U.tgl(this.r.sampai) + '</div><br>' + U.table(this.r.cols.map(c => ({ l: c.l, k: c.k })), this.r.rows) + '</div>'); }
  };

  // ---------- Dashboard ----------
  P.dashboard = {
    ch: {},
    init(root) { root.innerHTML = '<div class="page-head"><div><h1>Dashboard</h1><div class="sub">Ringkasan operasional</div></div><div class="inline"><select class="select" id="db-p"><option value="7">7 hari</option><option value="30">30 hari</option><option value="90">90 hari</option></select></div></div><div class="grid g-kpi" id="db-k">' + U.skel(4) + '</div><div class="grid g-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Omzet harian</h3></div><div class="card-b"><div class="chart-box"><canvas id="c1"></canvas></div></div></div><div class="card"><div class="card-h"><h3>Kunjungan harian</h3></div><div class="card-b"><div class="chart-box"><canvas id="c2"></canvas></div></div></div></div><div class="grid g-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Layanan terlaris</h3></div><div class="card-b flush" id="db-l"></div></div><div class="card"><div class="card-h"><h3>Kunjungan per dokter</h3></div><div class="card-b flush" id="db-d"></div></div></div>';
      root.querySelector('#db-p').addEventListener('change', () => this.load(root)); },
    load(root) { const n = +root.querySelector('#db-p').value;
      return API.swr('dash.get', { dari: U.addDays(U.today(), -(n - 1)), sampai: U.today() }, d => {
        const p = d.peringatan; root.querySelector('#db-k').innerHTML = U.kpi('Omzet periode', U.rp(d.omzet), d.transaksi + ' transaksi', 'cash') + U.kpi('Kunjungan', d.kunjungan, 'hari ini ' + d.hari_ini.kunjungan, 'users') + U.kpi('Rata-rata transaksi', U.rp(d.rata_transaksi), '', 'cash') + U.kpi('Perlu perhatian', p.stok_rendah + p.kedaluwarsa + p.belum_lunas, p.stok_rendah + ' stok rendah · ' + p.kedaluwarsa + ' ED · ' + p.belum_lunas + ' belum lunas', 'alert');
        root.querySelector('#db-l').innerHTML = U.table([{ l: 'Layanan', k: 'nama' }, { l: 'Jumlah', k: 'jumlah', r: 1 }, { l: 'Omzet', f: x => U.rp(x.omzet), r: 1 }], d.layanan_terlaris, { empty: 'Belum ada data' });
        root.querySelector('#db-d').innerHTML = U.table([{ l: 'Dokter', k: 'nama' }, { l: 'Kunjungan', k: 'kunjungan', r: 1 }], d.dokter);
        if (!window.Chart) return setTimeout(() => this.load(root), 600);
        const lb = d.seri.map(s => s.tanggal.slice(5)), css = getComputedStyle(document.documentElement), pr = css.getPropertyValue('--primary').trim() || '#0f766e', mk = (id, type, data, color, fmt) => { const el = root.querySelector('#' + id); if (!el) return; if (this.ch[id]) { this.ch[id].data.labels = lb; this.ch[id].data.datasets[0].data = data; this.ch[id].update('none'); return; } this.ch[id] = new Chart(el, { type, data: { labels: lb, datasets: [{ data, backgroundColor: color + '33', borderColor: color, borderWidth: 2, fill: true, tension: .3, pointRadius: 2 }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: fmt } } } } }); };
        mk('c1', 'line', d.seri.map(s => s.omzet), pr, v => v >= 1e6 ? v / 1e6 + ' jt' : v >= 1e3 ? v / 1e3 + ' rb' : v); mk('c2', 'bar', d.seri.map(s => s.kunjungan), '#2563eb', v => v);
      }, 20000).catch(e => fail(root, '#db-k', e)); },
    show(root) { this.load(root); }, poll(root) { return this.load(root); }
  };
})();
