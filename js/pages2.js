/* pages2.js — Farmasi, Kasir, Obat, Jadwal & Reservasi, Tindak Lanjut, Dokumen, Laporan, Dashboard */
(function () {
  'use strict';
  const E = U.esc, P = (window.Pages = window.Pages || {});
  const role = () => App.user.role, can = (...r) => r.indexOf(role()) > -1;
  const fail = (root, sel, e) => { const n = root.querySelector(sel); if (n) n.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; };

  // ---------- Farmasi ----------
  P.farmasi = {
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Farmasi</h1><div class="sub">Resep masuk dari dokter · stok dipotong otomatis (FEFO)' + (role() === 'perawat' ? ' · perawat hanya input/ubah resep' : '') + '</div></div>' + (this.bisaInput() ? '<button class="btn primary" data-act="kertas">' + U.ic('plus', 'sm') + ' Input resep dari kertas</button>' : '') + '</div><div id="fr">' + U.skel(3) + '</div>';
      U.on(root, { st: async el => { const r = this.rows.find(x => x.id_resep === el.dataset.id); const old = r.status; r.status = el.dataset.s; this.draw(root);
        try { const x = await API.call('resep.status', { id_resep: el.dataset.id, status: el.dataset.s }); if (x.mutasi && x.mutasi.length) U.toast('Stok terpotong dari ' + x.mutasi.length + ' batch', 'ok'); API.invalidate('obat.list'); } catch (e) { r.status = old; this.draw(root); U.toast(e.message, 'err'); } },
        kertas: () => this.pilihPasien(root), ubah: el => this.editor(root, el.dataset.k),
        det: el => { const d = this.rows.find(x => x.id_resep === el.dataset.id); if (!d) return; U.modal({ title: 'Resep ' + (d.no_resep || '') + ' · ' + d.nama_pasien, body: (d.catatan_apoteker ? '<div class="alert info" style="margin-bottom:8px">Catatan dokter: ' + E(d.catatan_apoteker) + '</div>' : '') + (d.alergi ? '<div class="alert warn">Alergi: ' + E(d.alergi) + '</div>' : '') + U.table([{ l: 'Obat', k: 'nama_obat' }, { l: 'Dosis', k: 'dosis' }, { l: 'Aturan pakai', k: 'aturan_pakai' }, { l: 'Jumlah', k: 'jumlah', r: 1 }].concat(d.status === 'diserahkan' ? [{ l: 'Batch (FEFO)', k: 'batch_info' }] : []), d.detail || []), footer: '<button class="btn" data-x>Tutup</button>' }); } });
    },
    rows: [],
    bisaInput() { return can('super_admin', 'apoteker', 'perawat') && !(App.ref && App.ref.settings && App.ref.settings.RESEP_INPUT_APOTEKER === 'tidak'); },
    async pilihPasien(root) {
      const l = await API.call('resep.kandidat', {}).catch(e => { U.toast(e.message, 'err'); return null; }); if (!l) return;
      const v = await U.modal({ title: 'Input resep dari kertas', body: '<div class="small muted" style="margin-bottom:8px">Pasien hari ini yang belum punya resep di sistem. Pilih pasien, lalu salin resep tulisan dokter.</div>' + (l.length ? '<div class="qlist">' + l.map(x => '<div class="qrow list-sel" data-pick="' + x.id_kunjungan + '"><div style="flex:1"><div class="fw6">' + E(x.nama) + '</div><div class="small muted">' + E(x.no_rm) + ' · ' + E(x.dokter) + '</div></div>' + (x.alergi ? '<span class="chip err">Alergi: ' + E(x.alergi) + '</span>' : '') + '</div>').join('') + '</div>' : '<div class="empty small">Tidak ada pasien hari ini tanpa resep. Untuk mengubah resep yang sudah ada, gunakan tombol Ubah pada kartu resep.</div>'), footer: '<button class="btn" data-x>Tutup</button>', onOpen: (bg, close) => bg.addEventListener('click', e => { const r = e.target.closest('[data-pick]'); if (r) close(r.dataset.pick); }) });
      if (v) this.editor(root, v);
    },
    async editor(root, idK) {
      let dt; try { dt = await API.call('resep.detail', { id_kunjungan: idK }); } catch (e) { return U.toast(e.message, 'err'); }
      await API.swr('obat.list', {}, () => { }, 60000).catch(() => { }); const obat = API.peek('obat.list', {}) || [];
      const st = { items: ((dt.resep && dt.resep.detail) || []).map(x => ({ id_obat: x.id_obat, nama: x.nama_obat, dosis: x.dosis || '', aturan: x.aturan_pakai || '', jumlah: x.jumlah || 1 })) };
      const rows = () => st.items.length ? '<div class="tblwrap"><table class="tbl"><thead><tr><th>Obat</th><th>Dosis</th><th>Aturan pakai</th><th style="width:80px">Jumlah</th><th></th></tr></thead><tbody>' + st.items.map((x, i) => '<tr><td class="fw6">' + E(x.nama) + '</td><td><input class="input" data-f="dosis" data-i="' + i + '" value="' + E(x.dosis) + '"></td><td><input class="input" data-f="aturan" data-i="' + i + '" value="' + E(x.aturan) + '"></td><td><input class="input" type="number" min="1" max="999" data-f="jumlah" data-i="' + i + '" value="' + E(x.jumlah) + '"></td><td><button class="btn sm ghost" data-del="' + i + '" aria-label="Hapus">' + U.ic('x', 'sm') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="muted small">Belum ada obat.</div>';
      const body = (dt.alergi ? '<div class="alert warn" style="margin-bottom:8px">Alergi pasien: ' + E(dt.alergi) + '</div>' : '') + '<div class="small muted" style="margin-bottom:8px">' + E(dt.nama) + ' · ' + E(dt.no_rm) + ' · Dokter: ' + E(dt.dokter) + (dt.resep ? ' · ' + (dt.resep.sumber === 'kertas' ? 'resep kertas' : 'resep dokter di sistem') : '') + '</div><div id="ed-r"></div><div class="row" style="align-items:end;margin-top:10px"><div class="field" style="margin:0"><label>Tambah obat</label><input class="input" id="ed-q" list="ed-l" placeholder="Ketik nama obat…" autocomplete="off"><datalist id="ed-l">' + obat.map(o => '<option value="' + E(o.nama) + '">stok ' + o.stok + '</option>').join('') + '</datalist></div><button class="btn" data-add>' + U.ic('plus', 'sm') + ' Tambah</button></div><div class="field" style="margin-top:10px"><label>Catatan</label><textarea class="textarea" id="ed-c" rows="2" maxlength="300">' + E((dt.resep && dt.resep.catatan_apoteker) || '') + '</textarea></div><div class="hint">Perubahan tercatat atas nama Anda di log audit. Resep yang sudah diserahkan tidak dapat diubah.</div>';
      await U.modal({ title: (dt.resep ? 'Ubah resep' : 'Input resep dari kertas'), size: 'lg', body, footer: '<button class="btn" data-x>Batal</button><button class="btn primary" data-ok>Simpan resep</button>', onOpen: (bg, close) => {
        const draw = () => { bg.querySelector('#ed-r').innerHTML = rows(); }; draw();
        bg.addEventListener('input', e => { const f = e.target.dataset && e.target.dataset.f; if (f) st.items[+e.target.dataset.i][f] = e.target.value; });
        bg.addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { st.items.splice(+d.dataset.del, 1); draw(); } });
        bg.querySelector('[data-add]').addEventListener('click', () => { const q = bg.querySelector('#ed-q').value.trim().toLowerCase(), c = obat.filter(x => x.nama.toLowerCase().indexOf(q) > -1), o = obat.find(x => x.nama.toLowerCase() === q) || (q && c.length === 1 ? c[0] : null);
          if (!o) return U.toast(!obat.length ? 'Daftar obat masih kosong. Tambah obat di menu Obat.' : c.length > 1 ? 'Ada ' + c.length + ' obat yang cocok. Pilih dari daftar.' : 'Obat belum ada di daftar. Tambahkan di menu Obat.', 'warn');
          if (o.stok <= 0) U.toast('Perhatian: stok ' + o.nama + ' kosong', 'warn'); st.items.push({ id_obat: o.id_obat, nama: o.nama, dosis: '', aturan: '', jumlah: 1 }); bg.querySelector('#ed-q').value = ''; draw(); });
        bg.querySelector('[data-ok]').addEventListener('click', async ev => {
          if (!st.items.length) return U.toast('Tambahkan minimal satu obat', 'warn');
          const req = { id_kunjungan: idK, items: st.items.map(x => ({ id_obat: x.id_obat, dosis: x.dosis, aturan_pakai: x.aturan, jumlah: x.jumlah })), catatan_apoteker: bg.querySelector('#ed-c').value.trim() };
          const r = await U.act(ev.currentTarget, async () => { let x = await API.call('resep.simpan', req);
            if (x && x.perlu_konfirmasi) { const ok = await U.modal({ title: '⚠ Peringatan alergi', body: '<div class="alert err" style="margin-bottom:10px">Pasien memiliki riwayat alergi yang terkait dengan obat berikut:</div><ul class="list">' + x.peringatan.map(w => '<li>' + E(w) + '</li>').join('') + '</ul><p>Konfirmasikan dengan dokter. Tetap lanjutkan?</p>', footer: '<button class="btn" data-x>Batal — ubah resep</button><button class="btn danger" data-ok>Sudah konfirmasi, lanjutkan</button>', onOpen: (b2, c2) => b2.querySelector('[data-ok]').addEventListener('click', () => c2(true)) }); if (ok !== true) return null; x = await API.call('resep.simpan', Object.assign({ konfirmasi: true }, req)); }
            return x; }, '');
          if (r) { U.toast('Resep ' + (r.no_resep || '') + ' tersimpan', 'ok'); if (r.stok_kurang && r.stok_kurang.length) U.toast('Stok kurang: ' + r.stok_kurang.join(', '), 'warn', 5000); API.invalidate('resep.list'); close(true); this.load(root); }
        });
      } });
    },
    draw(root) {
      const g = ['dibuat', 'disiapkan', 'diserahkan'], T = { dibuat: 'Baru', disiapkan: 'Disiapkan', diserahkan: 'Diserahkan' };
      root.querySelector('#fr').innerHTML = '<div class="grid g-3">' + g.map(s => { const l = this.rows.filter(r => r.status === s); return '<div class="card"><div class="card-h"><h3>' + T[s] + '</h3><span class="chip">' + l.length + '</span></div><div class="qlist">' + (l.map(r => '<div class="qrow" style="flex-wrap:wrap"><div style="flex:1;min-width:140px"><div class="fw6">' + E(r.nama_pasien) + '</div><div class="small muted">' + (r.no_resep ? '<b>' + E(r.no_resep) + '</b> · ' : '') + E(r.no_rm) + ' · ' + E(r.nama_dokter) + '</div>' + (r.sumber === 'kertas' ? '<div class="small"><span class="chip">Resep kertas</span> diinput ' + E(r.diinput_oleh || 'petugas') + '</div>' : '') + (r.diubah_oleh ? '<div class="small muted">Diubah ' + E(r.diubah_oleh) + '</div>' : '') + (r.catatan_apoteker ? '<div class="small">📝 ' + E(r.catatan_apoteker) + '</div>' : '') + (r.alergi ? '<span class="chip err">Alergi: ' + E(r.alergi) + '</span>' : '') + '</div><div class="inline"><button class="btn sm" data-act="det" data-id="' + r.id_resep + '">Lihat</button>' + (s !== 'diserahkan' && this.bisaInput() ? '<button class="btn sm" data-act="ubah" data-k="' + r.id_kunjungan + '">Ubah</button>' : '') + (s === 'dibuat' && can('super_admin', 'apoteker') ? '<button class="btn sm primary" data-act="st" data-s="disiapkan" data-id="' + r.id_resep + '">Siapkan</button>' : '') + (s === 'disiapkan' && can('super_admin', 'apoteker') ? '<button class="btn sm primary" data-act="st" data-s="diserahkan" data-id="' + r.id_resep + '">Serahkan</button>' : '') + '</div></div>').join('') || '<div class="empty small">Kosong</div>') + '</div></div>'; }).join('') + '</div>';
    },
    load(root) { return API.swr('resep.list', {}, d => { this.rows = d; this.draw(root); }, 3000).catch(e => fail(root, '#fr', e)); },
    show(root) { this.load(root); }, poll(root) { return this.load(root); }
  };

  // ---------- Kasir ----------
  const METODE = [['tunai', 'Tunai'], ['qris', 'QRIS'], ['transfer', 'Transfer'], ['kartu', 'Kartu debit/kredit'], ['klaim', 'Klaim asuransi/BPJS']];
  P.kasir = {
    cur: null, belum: [], trx: [],
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Kasir</h1><div class="sub">Tagihan kunjungan & pembayaran</div></div><div id="kr" class="chip"></div></div><div class="split"><div><div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Menunggu pembayaran</h3></div><div class="card-b flush" id="kb">' + U.skel(3) + '</div></div><div class="card"><div class="card-h"><h3>Transaksi hari ini</h3></div><div class="card-b flush" id="kt"></div></div></div><div id="kd"><div class="card"><div class="empty">' + U.ic('cash') + '<div>Pilih pasien untuk melihat tagihan</div></div></div></div></div>';
      root.addEventListener('click', e => { const r = e.target.closest('[data-kj]'); if (r) return App.go('#/kasir/' + r.dataset.kj); const t = e.target.closest('[data-trx]'); if (t) this.struk(t.dataset.trx); });
      U.on(root, { bayar: el => this.bayar(el, root), batal: el => this.batal(el), cetak: el => this.struk(el.dataset.id), pdf: el => this.pdf(el) });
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
          (!lunas && !t.terkunci ? '<div class="alert err">Dokter belum menyelesaikan & mengunci RME — pembayaran belum bisa diproses.</div>' : '') + (t.lab_belum ? '<div class="alert err">Hasil laboratorium belum selesai (' + t.lab_belum + ' order) — selesaikan atau batalkan order lab sebelum pembayaran.</div>' : '') + (t.resep_belum ? '<div class="alert warn">Resep belum diserahkan farmasi — tagihan obat mungkin belum final.</div>' : '') + U.table([{ l: 'Item', f: i => E(i.nama_item) + ' <span class="chip">' + E(i.jenis) + '</span>' }, { l: 'Qty', k: 'qty', r: 1 }, { l: 'Harga', f: i => U.rp(i.harga), r: 1 }, { l: 'Subtotal', f: i => U.rp(i.subtotal), r: 1 }], t.items) +
          '<div class="tot"><div class="inline" style="justify-content:space-between"><span>Subtotal</span><b class="mono">' + U.rp(t.subtotal) + '</b></div>' +
          (lunas ? (disc ? '<div class="inline" style="justify-content:space-between"><span>Diskon</span><b class="mono">- ' + U.rp(disc) + '</b></div>' : '') + '<div class="inline" style="justify-content:space-between;font-size:1.2em"><span>Total</span><b class="mono">' + U.rp(trx.total) + '</b></div><div class="small muted">No. kuitansi ' + E(trx.no_kuitansi) + ' · ' + E(trx.metode_bayar) + '</div>'
            : (can('super_admin', 'perawat') ? '<div class="row" style="margin-top:10px"><div class="field"><label>Diskon (Rp)</label><input class="input" id="k-dis" type="number" min="0" value="0" inputmode="numeric"></div><div class="field"><label>Metode</label><select class="select" id="k-met">' + METODE.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join('') + '</select></div><div class="field hidden" id="k-alw"><label>Alasan diskon <span style="color:var(--err)">*</span></label><input class="input" id="k-al" maxlength="200" placeholder="mis. Pasien lama / program promo"></div><div class="field" id="k-diw"><label>Diterima (Rp)</label><input class="input" id="k-dit" type="number" min="0" inputmode="numeric" placeholder="' + t.subtotal + '"></div></div><div class="inline" style="justify-content:space-between;font-size:1.2em"><span>Total bayar</span><b class="mono" id="k-tot">' + U.rp(t.subtotal) + '</b></div><div class="small muted" id="k-kem"></div>' : '')) + '</div></div>' +
          '<div class="sticky-actions">' + (lunas ? '<button class="btn primary" data-act="cetak" data-id="' + trx.id_transaksi + '">' + U.ic('print', 'sm') + ' Cetak struk</button><button class="btn" data-act="pdf" data-id="' + trx.id_transaksi + '">' + U.ic('doc', 'sm') + ' PDF kuitansi' + (+trx.cetak_ke ? ' (salinan)' : '') + '</button>' + (can('super_admin', 'perawat') ? '<button class="btn danger" data-act="batal" data-id="' + trx.id_transaksi + '">' + (role() === 'super_admin' ? 'Batalkan' : 'Ajukan pembatalan') + '</button>' : '') : (can('super_admin', 'perawat') ? '<button class="btn primary" data-act="bayar"' + (t.terkunci && !t.lab_belum ? '' : ' disabled') + '>' + U.ic('check', 'sm') + ' Bayar & cetak struk</button>' : '')) + '</div></div>';
        const dis = box.querySelector('#k-dis'), dit = box.querySelector('#k-dit'); if (dis) { const hit = () => { const tot = Math.max(0, t.subtotal - (+dis.value || 0)); box.querySelector('#k-tot').textContent = U.rp(tot); const d = +dit.value; box.querySelector('#k-kem').textContent = d ? (d >= tot ? 'Kembalian ' + U.rp(d - tot) : 'Kurang ' + U.rp(tot - d)) : ''; }; const sw = () => { const tn = box.querySelector('#k-met').value === 'tunai'; box.querySelector('#k-diw').classList.toggle('hidden', !tn); box.querySelector('#k-alw').classList.toggle('hidden', !(+dis.value > 0)); hit(); }; dis.oninput = dit.oninput = sw; box.querySelector('#k-met').onchange = sw; sw(); }
      } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
    },
    async bayar(btn, root) {
      const id = this.cur, met = root.querySelector('#k-met').value, d = { id_kunjungan: id, metode: met, diskon: +root.querySelector('#k-dis').value || 0, diterima: +root.querySelector('#k-dit').value || 0, alasan_diskon: root.querySelector('#k-al').value.trim() };
      const tot = this.t.subtotal - d.diskon;
      if (d.diskon < 0 || d.diskon > this.t.subtotal) return U.toast('Diskon tidak valid', 'warn');
      if (d.diskon > 0 && d.alasan_diskon.length < 3) return U.toast('Alasan diskon wajib diisi (min. 3 karakter)', 'warn');
      if (met === 'tunai' && d.diterima < tot) return U.toast('Uang diterima kurang dari total tagihan', 'warn');
      const r = await U.act(btn, () => API.call('kasir.bayar', d)); if (!r) return;
      U.toast('Pembayaran tercatat' + (met === 'tunai' && r.kembalian ? ' · Kembalian ' + U.rp(r.kembalian) : ''), 'ok', 4500);
      API.invalidate('kasir'); API.invalidate('antrean'); this.tagihan(root, id); this.loadList(root); this.struk(r.transaksi.id_transaksi, r.diterima);
    },
    async struk(id, diterima) { const data = await U.act(null, () => API.call('struk.data', { id_transaksi: id, diterima: diterima || 0 })); if (data) { Struk.pratinjau({ jenis: 'STRUK', nomor: data.NOTA, data, waNomor: '' }); API.call('dok.cetak', { id }).catch(() => { }); } },
    pdf(el) { return U.pdf(el, 'dok.pdf', { tipe: 'kuitansi', id: el.dataset.id }); },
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
      root.innerHTML = '<div class="page-head"><div><h1>Jadwal Dokter</h1><div class="sub">Jadwal praktik, kuota, dan reservasi</div></div><div class="inline"><button class="btn" data-act="res">' + U.ic('plus', 'sm') + ' Reservasi</button>' + (can('super_admin', 'dokter', 'perawat') ? '<button class="btn" data-act="cuti">' + U.ic('plus', 'sm') + ' Cuti / libur</button><button class="btn primary" data-act="baru">' + U.ic('plus', 'sm') + ' Jadwal</button>' : '') + '</div></div><div class="tabs" id="jd-t"><button data-tab="jadwal" class="on">Jadwal praktik</button><button data-tab="reservasi">Reservasi</button><button data-tab="cuti">Cuti / libur</button></div><div id="jd-b">' + U.skel(4) + '</div>';
      root.querySelector('#jd-t').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; this.tab = b.dataset.tab; root.querySelectorAll('#jd-t button').forEach(x => x.classList.toggle('on', x === b)); this.load(root); });
      U.on(root, { baru: () => this.form(null, root), res: () => this.resForm(root), cuti: () => this.cutiForm(root),
        hapus: async el => { if (!(await U.confirm('Hapus jadwal ini? Reservasi pada hari tersebut akan ditandai terdampak.', 'Hapus', true))) return; const r = await U.act(el, () => API.call('jadwal.hapus', { id_jadwal: el.dataset.id }), 'Jadwal dihapus'); if (r) { API.invalidate('jadwal'); if (r.reservasi_terdampak) U.toast(r.reservasi_terdampak + ' reservasi terdampak — hubungi pasien', 'warn', 6000); this.load(root); } },
        ct: async el => { if (el.dataset.a === 'hapus' && !(await U.confirm('Hapus cuti ini?', 'Hapus', true))) return; const r = await U.act(el, () => API.call('cuti.putus', { id_cuti: el.dataset.id, aksi: el.dataset.a }), el.dataset.a === 'setuju' ? 'Cuti disetujui' : 'Cuti dihapus'); if (r) { API.invalidate('cuti'); API.invalidate('reservasi'); API.invalidate('jadwal'); if (r.reservasi_terdampak) U.toast(r.reservasi_terdampak + ' reservasi terdampak — hubungi pasien', 'warn', 6000); this.load(root); } }, ubah: el => this.form(this.rows.find(j => j.id_jadwal === el.dataset.id), root),
        rs: async el => { const r = await U.act(el, () => API.call('reservasi.status', { id_reservasi: el.dataset.id, status: el.dataset.s }), 'Status diperbarui'); if (r) { API.invalidate('reservasi'); this.load(root); } } });
    },
    rows: [],
    form(j, root) {
      const dok = App.ref.dokter.filter(d => role() !== 'dokter' || d.user_id === App.user.id);
      return U.formModal(j ? 'Ubah Jadwal' : 'Jadwal Baru', [{ k: 'id_dokter', l: 'Dokter', t: 'select', opts: dok.map(d => ({ v: d.user_id, l: d.nama })), v: j && j.id_dokter }, { k: 'hari', l: 'Hari', t: 'select', opts: HARI, v: j && j.hari }, { k: 'jam_mulai', l: 'Jam mulai', t: 'time', v: j ? j.jam_mulai : '08:00' }, { k: 'jam_selesai', l: 'Jam selesai', t: 'time', v: j ? j.jam_selesai : '12:00' }, { k: 'kuota', l: 'Kuota pasien (1–500)', t: 'number', v: j ? j.kuota : 20 }, { k: 'status', l: 'Status', t: 'select', opts: [{ v: 'aktif', l: 'Aktif' }, { v: 'nonaktif', l: 'Nonaktif' }], v: j && j.status === 'nonaktif' ? 'nonaktif' : 'aktif', hint: role() === 'dokter' ? 'Perubahan dari dokter berstatus USULAN sampai disetujui admin.' : '' }], d => { if (j) d.id_jadwal = j.id_jadwal; return API.call('jadwal.simpan', d); }, { ok: 'Jadwal tersimpan' }).then(r => { if (r) { API.invalidate('jadwal'); if (r.usulan) U.toast('Usulan jadwal terkirim — menunggu persetujuan admin', 'ok', 4000); if (r.reservasi_terdampak) U.toast(r.reservasi_terdampak + ' reservasi terdampak — hubungi pasien', 'warn', 6000); this.load(root); } });
    },
    cutiForm(root) {
      const dok = App.ref.dokter.filter(d => role() !== 'dokter' || d.user_id === App.user.id);
      return U.formModal('Cuti / Libur Dokter', [{ k: 'id_dokter', l: 'Dokter', t: 'select', opts: dok.map(d => ({ v: d.user_id, l: d.nama })) }, { k: 'tgl_mulai', l: 'Mulai', t: 'date', req: 1, v: U.today() }, { k: 'tgl_selesai', l: 'Sampai (kosong = 1 hari)', t: 'date' }, { k: 'alasan', l: 'Alasan', req: 1, max: 160 }], d => API.call('cuti.simpan', d), { ok: 'Cuti tersimpan' }).then(r => { if (r) { API.invalidate('cuti'); API.invalidate('reservasi'); if (r.status === 'usulan') U.toast('Usulan cuti terkirim — menunggu persetujuan admin', 'ok', 4000); if (r.reservasi_terdampak) U.toast(r.reservasi_terdampak + ' reservasi terdampak — hubungi pasien', 'warn', 6000); this.tab = 'cuti'; root.querySelectorAll('#jd-t button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'cuti')); this.load(root); } });
    },
    resForm(root) {
      const dok = App.ref.dokter;
      return U.formModal('Reservasi Baru', [{ k: 'no_rm', l: 'No. RM pasien', req: 1, ph: 'RM-000001' }, { k: 'id_dokter', l: 'Dokter', t: 'select', opts: dok.map(d => ({ v: d.user_id, l: d.nama })) }, { k: 'tanggal', l: 'Tanggal', t: 'date', req: 1, v: U.addDays(U.today(), 1) }, { k: 'jam', l: 'Jam', t: 'time', v: '09:00' }, { k: 'catatan', l: 'Catatan', t: 'textarea' }], d => API.call('reservasi.simpan', Object.assign({ jenis: 'reservasi' }, d)), { ok: 'Reservasi tersimpan' }).then(r => { if (r) { API.invalidate('reservasi'); this.tab = 'reservasi'; this.load(root); } });
    },
    async load(root) {
      const b = root.querySelector('#jd-b');
      try {
        if (this.tab === 'jadwal') await API.swr('jadwal.list', {}, d => { this.rows = d; const adm = can('super_admin', 'dokter', 'perawat'), adm2 = can('super_admin', 'perawat'); b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Dokter', k: 'nama_dokter', cls: 'fw6' }, { l: 'Hari', k: 'hari' }, { l: 'Jam', f: j => E(j.jam_mulai) + '–' + E(j.jam_selesai) }, { l: 'Kuota', k: 'kuota', r: 1 }, { l: 'Status', f: j => j.status === 'usulan' ? '<span class="badge b-warn">usulan</span>' : j.status === 'nonaktif' ? '<span class="badge b-err">nonaktif</span>' : j.status === 'cuti' ? U.badge('batal', 'cuti ' + (j.tgl_pengecualian || '')) : U.badge('aktif', 'aktif') }, { l: '', f: j => (adm && (role() !== 'dokter' || j.id_dokter === App.user.id) ? '<button class="btn sm" data-act="ubah" data-id="' + j.id_jadwal + '">' + (role() === 'dokter' ? 'Usulkan ubah' : 'Ubah') + '</button>' : '') + (adm2 ? ' <button class="btn sm danger" data-act="hapus" data-id="' + j.id_jadwal + '">Hapus</button>' : '') }], d, { empty: 'Belum ada jadwal' }) + '</div></div>'; }, 30000);
        else if (this.tab === 'cuti') await API.swr('cuti.list', {}, d => { const adm2 = can('super_admin', 'perawat'); b.innerHTML = '<div class="card"><div class="card-b flush">' + U.table([{ l: 'Dokter', k: 'nama_dokter', cls: 'fw6' }, { l: 'Tanggal', f: c => U.tgl(c.tgl_mulai) + (c.tgl_selesai && c.tgl_selesai !== c.tgl_mulai ? ' – ' + U.tgl(c.tgl_selesai) : '') }, { l: 'Alasan', k: 'alasan' }, { l: 'Status', f: c => c.status === 'usulan' ? '<span class="badge b-warn">usulan</span>' : U.badge('aktif', 'aktif') }, { l: '', f: c => (adm2 && c.status === 'usulan' ? '<button class="btn sm primary" data-act="ct" data-a="setuju" data-id="' + c.id_cuti + '">Setujui</button> ' : '') + (adm2 ? '<button class="btn sm danger" data-act="ct" data-a="hapus" data-id="' + c.id_cuti + '">Hapus</button>' : '') }], d, { empty: 'Tidak ada cuti/libur terjadwal' }) + '</div></div>'; }, 10000);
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
  const JS = { keterangan_sakit: 'Surat Keterangan Sakit', keterangan_sehat: 'Surat Keterangan Sehat', rujukan: 'Surat Rujukan' };
  P.dokumen = {
    cur: null, rows: [],
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Dokumen</h1><div class="sub">Surat sakit/sehat, rujukan, resume medis, dan salinan resep</div></div></div><div class="split"><div class="card"><div class="card-h"><h3>Kunjungan</h3></div><div class="card-b"><input class="input" id="dk-q" placeholder="Cari nama / No. RM pasien…" autocomplete="off"></div><div class="card-b flush" id="dl">' + U.skel(3) + '</div></div><div id="dd"><div class="card"><div class="empty">' + U.ic('doc') + '<div>Pilih kunjungan</div></div></div></div></div>';
      root.querySelector('#dl').addEventListener('click', e => { const r = e.target.closest('[data-kj]'); if (r) App.go('#/dokumen/' + r.dataset.kj); });
      root.querySelector('#dk-q').addEventListener('input', U.debounce(() => this.cari(root), 350));
      U.on(root, { surat: el => this.suratForm(el.dataset.j), prev: el => this.pratinjau(el.dataset.t, el.dataset.id), pdf: el => U.pdf(el, 'dok.pdf', { tipe: el.dataset.t, id: el.dataset.id }), resep: () => this.resep() });
    },
    listHtml(rows) { return rows.length ? '<div class="qlist">' + rows.map(a => '<div class="qrow list-sel' + (a.id_kunjungan === this.cur ? ' sel' : '') + '" data-kj="' + a.id_kunjungan + '"><div class="qno">' + E(a.no_antrean || '•') + '</div><div style="flex:1"><div class="fw6">' + E(a.nama_pasien || a.nama) + '</div><div class="small muted">' + E(a.nama_dokter || a.dokter || '') + (a.tanggal ? ' · ' + U.tgl(a.tanggal) : '') + '</div></div>' + (a.status ? U.badge(a.status) : '') + '</div>').join('') + '</div>' : '<div class="empty small">Tidak ada data</div>'; },
    async cari(root) { const q = root.querySelector('#dk-q').value.trim(); if (q.length < 2) return this.show(root, [this.cur]); try { const d = await API.call('dok.cari', { q }); root.querySelector('#dl').innerHTML = this.listHtml(d); } catch (e) { U.toast(e.message, 'err'); } },
    async show(root, params) {
      this.root = root; const q = root.querySelector('#dk-q').value.trim();
      if (q.length < 2) API.swr('antrean.list', {}, d => { this.rows = d.filter(a => ['farmasi', 'kasir', 'selesai'].indexOf(a.status) > -1 && (role() !== 'dokter' || a.id_dokter === App.user.id)); root.querySelector('#dl').innerHTML = this.listHtml(this.rows); }, 4000).catch(() => { });
      const id = params && params[0]; if (!id) return; this.cur = id; const box = root.querySelector('#dd'); box.innerHTML = '<div class="card"><div class="card-b">' + U.skel(3) + '</div></div>';
      try { this.d = await API.call('dok.data', { id_kunjungan: id }); this.draw(); } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
    },
    draw() {
      const d = this.d, dok = can('super_admin', 'dokter'), tr = d.transaksi;
      const tb = U.table([{ l: 'Nomor', k: 'nomor_surat' }, { l: 'Jenis', f: s => E(JS[s.jenis] || s.jenis) }, { l: 'Terbit', f: s => U.tgl(s.tgl_terbit) }, { l: '', f: s => '<button class="btn sm" data-act="prev" data-t="surat" data-id="' + s.id_surat + '">Pratinjau / cetak</button> <button class="btn sm" data-act="pdf" data-t="surat" data-id="' + s.id_surat + '">PDF</button>' }], d.surat, { empty: 'Belum ada surat' });
      this.root.querySelector('#dd').innerHTML = '<div class="card"><div class="card-h"><h3>' + E(d.pasien.nama) + '</h3><span class="small muted">' + E(d.pasien.no_rm) + '</span></div><div class="card-b"><div class="inline" style="flex-wrap:wrap">' +
        (dok ? '<button class="btn primary" data-act="surat" data-j="keterangan_sakit">Surat sakit</button><button class="btn primary" data-act="surat" data-j="keterangan_sehat">Surat sehat</button><button class="btn primary" data-act="surat" data-j="rujukan">Surat rujukan</button>' : '') +
        (role() !== 'apoteker' ? '<button class="btn" data-act="pdf" data-t="resume" data-id="' + E(d.kunjungan.id_kunjungan) + '">' + U.ic('doc', 'sm') + ' Resume medis (PDF)</button>' : '') +
        (d.resep ? '<button class="btn" data-act="pdf" data-t="resep" data-id="' + E(d.resep.id_resep) + '">Resep (PDF)</button><button class="btn" data-act="resep">' + U.ic('print', 'sm') + ' Salinan resep</button>' : '') +
        (tr && can('super_admin', 'perawat', 'apoteker') ? '<button class="btn" data-act="pdf" data-t="kuitansi" data-id="' + E(tr.id_transaksi) + '">Kuitansi (PDF)</button>' : '') +
        '</div><h4 style="margin:16px 0 8px">Surat tercatat</h4>' + tb + '</div></div>';
    },
    async pratinjau(t, id) {
      const r = await U.act(null, () => API.call('dok.pratinjau', { tipe: t, id })); if (!r) return;
      U.modal({ title: 'Pratinjau dokumen', size: 'lg', body: '<iframe id="dk-fr" style="width:100%;height:60vh;border:1px solid var(--border);border-radius:8px;background:#fff"></iframe>', footer: '<button class="btn" data-x>Tutup</button><button class="btn" data-pdf>PDF</button><button class="btn primary" data-pr>' + U.ic('print', 'sm') + ' Cetak</button>',
        onOpen: (bg) => { const fr = bg.querySelector('#dk-fr'); fr.srcdoc = r.html; bg.querySelector('[data-pr]').onclick = () => { fr.contentWindow.focus(); fr.contentWindow.print(); }; bg.querySelector('[data-pdf]').onclick = e => U.pdf(e.currentTarget, 'dok.pdf', { tipe: t, id }); } });
    },
    suratForm(j) {
      const d = this.d, pd = (d.pem && d.pem.diagnosis) || '', F = {
        keterangan_sakit: [{ k: 'hari', l: 'Lama istirahat (hari, 1–14)', t: 'number', req: 1, v: 1 }, { k: 'mulai', l: 'Mulai tanggal', t: 'date', req: 1, v: U.today() }, { k: 'tampil_diagnosis', l: 'Cantumkan diagnosis di surat', t: 'check' }, { k: 'diagnosis', l: 'Diagnosis', v: pd }, { k: 'catatan', l: 'Catatan', t: 'textarea' }],
        keterangan_sehat: [{ k: 'keperluan', l: 'Keperluan (mis. melamar kerja)' }, { k: 'catatan', l: 'Catatan', t: 'textarea' }],
        rujukan: [{ k: 'tujuan', l: 'Tujuan rujukan (RS/faskes)', req: 1 }, { k: 'poli_tujuan', l: 'Poli/spesialis tujuan' }, { k: 'diagnosis', l: 'Diagnosis', v: pd }, { k: 'alasan', l: 'Alasan rujukan', t: 'textarea' }, { k: 'ringkasan', l: 'Ringkasan klinis', t: 'textarea', v: (d.pem && d.pem.anamnesis) || '' }, { k: 'terapi', l: 'Terapi yang sudah diberikan', t: 'textarea', v: d.resep ? d.resep.detail.map(x => x.nama_obat + ' ' + (x.dosis || '')).join(', ') : '' }] }[j];
      return U.formModal(JS[j], F, async isi => { if (j === 'keterangan_sakit') isi.hari = +isi.hari; return API.call('dok.suratSimpan', { id_kunjungan: this.cur, jenis: j, isi }); }, { ok: 'Surat terbit', size: 'lg' }).then(async r => { if (!r) return; this.d = await API.call('dok.data', { id_kunjungan: this.cur }); this.draw(); this.pratinjau('surat', r.id_surat); });
    },
    async resep() { const r = await API.call('rme.get', { id_kunjungan: this.cur }); const items = r.resep ? r.resep.detail : []; const k = this.d.klinik; U.print('<div class="doc"><div class="kop"><h2>' + E(k.nama) + '</h2><div>' + E(k.alamat) + ' · Telp ' + E(k.telp) + '</div></div><h3 style="text-align:center">SALINAN RESEP' + (r.resep && r.resep.no_resep ? ' ' + E(r.resep.no_resep) : '') + '</h3><p><b>' + E(r.pasien.nama) + '</b> (' + E(r.pasien.no_rm) + ') · ' + U.tgl(this.d.kunjungan.tanggal) + '</p>' + (items.length ? '<ol>' + items.map(x => '<li><b>' + E(x.nama_obat) + '</b> — ' + E(x.jumlah) + '<br><span>' + E(x.dosis) + ', ' + E(x.aturan_pakai) + '</span></li>').join('') + '</ol>' : '<p>Tidak ada resep.</p>') + '<div class="ttd">' + E(this.d.dokter ? this.d.dokter.nama : '') + '</div></div>'); }
  };

  // ---------- Laporan ----------
  const LJ = [['kunjungan', 'Kunjungan'], ['pendapatan', 'Pendapatan'], ['belum_lunas', 'Belum lunas'], ['rekap_kasir', 'Rekap kasir'], ['stok', 'Stok obat'], ['kedaluwarsa', 'Kedaluwarsa'], ['mutasi', 'Mutasi stok']];
  const LROLE = { kunjungan: ['super_admin'], pendapatan: ['super_admin'], belum_lunas: ['super_admin', 'perawat'], rekap_kasir: ['super_admin', 'perawat'], stok: ['super_admin', 'apoteker'], kedaluwarsa: ['super_admin', 'apoteker'], mutasi: ['super_admin', 'apoteker'] };
  P.laporan = {
    init(root) { const opts = LJ.filter(j => LROLE[j[0]].indexOf(role()) > -1); this.j = opts[0][0];
      root.innerHTML = '<div class="page-head"><div><h1>Laporan</h1><div class="sub">Pilih jenis dan periode</div></div><div class="inline"><button class="btn" data-act="xls">Excel</button><button class="btn" data-act="pdf">' + U.ic('print', 'sm') + ' Unduh PDF</button></div></div><div class="card" style="margin-bottom:14px"><div class="card-b"><div class="row"><div class="field"><label>Jenis</label><select class="select" id="lp-j">' + opts.map(j => '<option value="' + j[0] + '">' + j[1] + '</option>').join('') + '</select></div><div class="field"><label>Dari</label><input class="input" type="date" id="lp-a" value="' + U.addDays(U.today(), -6) + '"></div><div class="field"><label>Sampai</label><input class="input" type="date" id="lp-b" value="' + U.today() + '"></div></div></div></div><div class="card"><div class="card-b flush" id="lp">' + U.skel(4) + '</div></div>';
      root.querySelectorAll('select,input').forEach(e => e.addEventListener('change', () => this.load(root)));
      U.on(root, { xls: () => this.xls(), pdf: el => this.pdf(el) }); },
    async load(root) { const b = root.querySelector('#lp'); b.innerHTML = U.skel(4); try { this.r = await API.call('laporan.get', { jenis: root.querySelector('#lp-j').value, dari: root.querySelector('#lp-a').value, sampai: root.querySelector('#lp-b').value }); b.innerHTML = U.table(this.r.cols.map(c => ({ l: c.l, k: c.k })), this.r.rows, { empty: 'Tidak ada data pada periode ini' }) + '<div class="card-b small muted">' + this.r.rows.length + ' baris</div>'; } catch (e) { b.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; } },
    show(root) { this.load(root); },
    xls() { if (!this.r || !window.XLSX) return U.toast(window.XLSX ? 'Belum ada data' : 'Pustaka Excel belum termuat, coba lagi', 'warn'); const a = [this.r.cols.map(c => c.l)].concat(this.r.rows.map(x => this.r.cols.map(c => x[c.k]))), ws = XLSX.utils.aoa_to_sheet(a), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Laporan'); XLSX.writeFile(wb, 'laporan-' + this.r.jenis + '-' + this.r.dari + '_' + this.r.sampai + '.xlsx'); API.call('laporan.catat', { jenis: this.r.jenis, format: 'xlsx', dari: this.r.dari, sampai: this.r.sampai }).catch(() => { }); },
    pdf(el) { if (!this.r) return; if (role() !== 'dokter') return U.pdf(el, 'laporan.pdf', { jenis: this.r.jenis, dari: this.r.dari, sampai: this.r.sampai }); U.print('<div class="doc"><h2>Laporan ' + E(this.r.jenis) + '</h2><div>Periode ' + U.tgl(this.r.dari) + ' – ' + U.tgl(this.r.sampai) + '</div><br>' + U.table(this.r.cols.map(c => ({ l: c.l, k: c.k })), this.r.rows) + '</div>'); }
  };

  // ---------- Dashboard ----------
  P.dashboard = {
    ch: {},
    init(root) {
      root.innerHTML = '<div class="page-head"><div><h1>Dashboard</h1><div class="sub" id="db-s">Ringkasan operasional</div></div><div class="inline" style="flex-wrap:wrap"><select class="select" id="db-p"><option value="hari">Hari ini</option><option value="minggu">7 hari</option><option value="bulan">Bulan ini</option><option value="d30" selected>30 hari</option><option value="d90">90 hari</option><option value="kustom">Kustom…</option></select><input class="input hidden" type="date" id="db-a" style="width:auto"><input class="input hidden" type="date" id="db-b" style="width:auto"></div></div><div id="db-i"></div><div class="grid g-kpi" id="db-k">' + U.skel(4) + '</div><div class="grid g-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Omzet harian</h3></div><div class="card-b"><div class="chart-box"><canvas id="c1"></canvas></div></div></div><div class="card"><div class="card-h"><h3>Kunjungan harian</h3></div><div class="card-b"><div class="chart-box"><canvas id="c2"></canvas></div></div></div></div><div class="grid g-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Layanan terlaris</h3></div><div class="card-b flush" id="db-l"></div></div><div class="card"><div class="card-h"><h3>Pendapatan per kategori</h3></div><div class="card-b flush" id="db-c"></div></div></div><div class="grid g-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Dokter</h3></div><div class="card-b flush" id="db-d"></div></div><div class="card"><div class="card-h"><h3>Integrasi & aktivitas terbaru</h3></div><div class="card-b" id="db-x"></div></div></div>';
      const sel = root.querySelector('#db-p'), ka = root.querySelector('#db-a'), kb = root.querySelector('#db-b'); ka.value = U.addDays(U.today(), -6); kb.value = U.today();
      sel.addEventListener('change', () => { const k = sel.value === 'kustom'; ka.classList.toggle('hidden', !k); kb.classList.toggle('hidden', !k); this.load(root); });
      ka.addEventListener('change', () => this.load(root)); kb.addEventListener('change', () => this.load(root));
    },
    req(root) { const v = root.querySelector('#db-p').value; if (v === 'd30') return { dari: U.addDays(U.today(), -29), sampai: U.today() }; if (v === 'd90') return { dari: U.addDays(U.today(), -89), sampai: U.today() }; if (v === 'kustom') return { rentang: 'kustom', dari: root.querySelector('#db-a').value, sampai: root.querySelector('#db-b').value }; return { rentang: v }; },
    delta(x) { return x === null || x === undefined ? '' : '<span style="color:var(--' + (x >= 0 ? 'ok' : 'err') + ')">' + (x >= 0 ? '▲ ' : '▼ ') + Math.abs(x) + '%</span> vs periode lalu'; },
    load(root) {
      return API.swr('dash.get', this.req(root), d => {
        const p = d.peringatan, t = d.tunggu || {}, tg = d.kunjungan_target;
        root.querySelector('#db-s').textContent = U.tgl(d.dari) + ' – ' + U.tgl(d.sampai) + ' · ' + d.rentang.n_hari + ' hari';
        root.querySelector('#db-i').innerHTML = d.insight && d.insight.length ? '<div class="alert info" style="margin-bottom:14px"><b>Insight</b><ul style="margin:6px 0 0 18px">' + d.insight.map(x => '<li>' + E(x) + '</li>').join('') + '</ul></div>' : '';
        root.querySelector('#db-k').innerHTML = U.kpi('Omzet periode', U.rp(d.omzet), d.delta ? '' : this.delta(d.omzet_perubahan) + (d.omzet_klaim ? '<br>Klaim: ' + U.rp(d.omzet_klaim) + ' · Kasir: ' + U.rp(d.omzet_kasir) : ''), 'cash') +
          U.kpi('Kunjungan', d.kunjungan + (tg ? ' / ' + tg : ''), (tg ? 'Target ' + Math.min(100, Math.round(d.kunjungan / tg * 100)) + '% · ' : '') + this.delta(d.kunjungan_perubahan) + '<br>hari ini ' + d.hari_ini.kunjungan, 'users') +
          U.kpi('Rata-rata transaksi', U.rp(d.rata_transaksi), d.transaksi + ' transaksi', 'cash') +
          U.kpi('Waktu tunggu', t.n ? t.rata_tunggu + ' mnt' : '–', t.n ? 'Total di klinik ' + t.rata_total + ' mnt (' + t.n + ' pasien)' : 'belum ada data waktu', 'clock') +
          U.kpi('Perlu perhatian', p.stok_rendah + p.kedaluwarsa + p.belum_lunas, p.stok_rendah + ' stok rendah · ' + p.kedaluwarsa + ' ED · ' + p.belum_lunas + ' belum lunas', 'alert');
        root.querySelector('#db-l').innerHTML = U.table([{ l: 'Layanan', k: 'nama' }, { l: 'Jumlah', k: 'jumlah', r: 1 }, { l: 'Omzet', f: x => U.rp(x.omzet), r: 1 }], d.layanan_terlaris, { empty: 'Belum ada data' });
        root.querySelector('#db-c').innerHTML = U.table([{ l: 'Kategori', k: 'kategori' }, { l: 'Pendapatan', f: x => U.rp(x.rp), r: 1 }, { l: '%', f: x => x.persen + '%', r: 1 }], d.kategori || [], { empty: 'Belum ada data' });
        root.querySelector('#db-d').innerHTML = U.table([{ l: 'Dokter', f: x => '<b>' + E(x.nama) + '</b><div class="small muted">' + E(x.poli || x.sip || '') + '</div>' }, { l: 'Status', f: x => '<span class="chip">' + E(x.status) + '</span>' }, { l: 'Kunjungan', k: 'kunjungan', r: 1 }, { l: 'Rata konsul', f: x => x.rata_konsul ? x.rata_konsul + ' mnt' : '–', r: 1 }], d.dokter);
        const ig = d.integrasi || {}; root.querySelector('#db-x').innerHTML = '<div class="small" style="margin-bottom:8px">Backup terakhir: <b>' + E(ig.backup || 'belum ada') + '</b><br>SATUSEHAT: <b>' + E(ig.satusehat) + '</b> · Notifikasi WA: <b>' + E(ig.wa) + '</b></div>' + ((d.audit || []).length ? '<ul class="list small">' + d.audit.map(a => '<li><span class="muted">' + E(a.waktu) + '</span> ' + E(a.aksi) + ' ' + E(a.id) + '</li>').join('') + '</ul>' : '<div class="muted small">Belum ada aktivitas.</div>');
        if (!window.Chart) return setTimeout(() => this.load(root), 600);
        const lb = d.seri.map(s => s.tanggal.slice(5)), css = getComputedStyle(document.documentElement), pr = css.getPropertyValue('--primary').trim() || '#0f766e', mk = (id, type, data, color, fmt) => { const el = root.querySelector('#' + id); if (!el) return; if (this.ch[id]) { this.ch[id].data.labels = lb; this.ch[id].data.datasets[0].data = data; this.ch[id].update('none'); return; } this.ch[id] = new Chart(el, { type, data: { labels: lb, datasets: [{ data, backgroundColor: color + '33', borderColor: color, borderWidth: 2, fill: true, tension: .3, pointRadius: 2 }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: fmt } } } } }); };
        mk('c1', 'line', d.seri.map(s => s.omzet), pr, v => v >= 1e6 ? v / 1e6 + ' jt' : v >= 1e3 ? v / 1e3 + ' rb' : v); mk('c2', 'bar', d.seri.map(s => s.kunjungan), '#2563eb', v => v);
      }, 20000).catch(e => fail(root, '#db-k', e)); },
    show(root) { this.load(root); }, poll(root) { return this.load(root); }
  };
  const bebas = () => !document.querySelector('#modal-root .modal-bg');
  P.obat.poll = function (root) { return bebas() ? this.load(root) : null; };
  P.jadwal.poll = function (root) { return bebas() ? this.load(root) : null; };
  P.tindaklanjut.poll = function (root) { return bebas() ? this.show(root) : null; };
})();
