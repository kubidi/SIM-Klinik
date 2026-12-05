/* lab.js — Laboratorium: antrean, input hasil, master tes, dan kartu order di RME. */
(function () {
  'use strict';
  const E = U.esc, P = (window.Pages = window.Pages || {});
  const role = () => App.user.role, can = (...r) => r.indexOf(role()) > -1;
  const STATUS = { dipesan: 'Dipesan', sampel: 'Sampel diambil', selesai: 'Selesai', batal: 'Batal' };
  const FLAG = { N: '', L: '<b class="lab-f lo">L ↓</b>', H: '<b class="lab-f hi">H ↑</b>', A: '<b class="lab-f hi">Abnormal</b>' };
  const flagHtml = f => FLAG[f] || '';
  const KEL = ['Hematologi', 'Hemostasis', 'Kimia Klinik', 'Urinalisis', 'Tinja', 'Mikrobiologi', 'Imunologi'];

  // Pratinjau penanda di sisi klien dari teks rujukan (server tetap menghitung ulang saat simpan)
  function flagLokal(h, v) {
    v = String(v).trim(); if (v === '') return '';
    if (h.tipe === 'pilihan') return h.rujukan ? (v === h.rujukan ? 'N' : 'A') : '';
    if (h.tipe !== 'angka') return '';
    const n = parseFloat(v.replace(',', '.')); if (isNaN(n)) return '';
    let m;
    if ((m = /^(-?[\d.]+)\s*-\s*(-?[\d.]+)$/.exec(h.rujukan || ''))) return n < +m[1] ? 'L' : n > +m[2] ? 'H' : 'N';
    if ((m = /^<\s*(-?[\d.]+)$/.exec(h.rujukan || ''))) return n > +m[1] ? 'H' : 'N';
    if ((m = /^>\s*(-?[\d.]+)$/.exec(h.rujukan || ''))) return n < +m[1] ? 'L' : 'N';
    return '';
  }
  const kelompokkan = hs => { const g = {}; hs.forEach(h => (g[h.kelompok] = g[h.kelompok] || []).push(h)); return Object.keys(g).sort((a, b) => KEL.indexOf(a) - KEL.indexOf(b)).map(k => ({ k, rows: g[k] })); };
  const umur = o => o.tgl_lahir ? U.umur(o.tgl_lahir) : '';

  // Tabel hasil (baca saja)
  function hasilTabel(o) {
    return kelompokkan(o.hasil).map(g => '<h4 style="margin:12px 0 4px">' + E(g.k) + '</h4>' + U.table([
      { l: 'Pemeriksaan', f: h => E(h.nama_tes) },
      { l: 'Hasil', f: h => '<b>' + E(h.nilai || '-') + '</b> ' + E(h.satuan || '') + ' ' + flagHtml(h.flag) },
      { l: 'Nilai rujukan', f: h => E(h.rujukan || '-') }
    ], g.rows)).join('');
  }

  const LabUI = window.LabUI = {
    // Lihat hasil + PDF
    lihat(id) {
      return API.call('lab.get', { id_order: id }).then(o => {
        U.modal({
          title: o.no_lab + ' · ' + o.nama, size: 'lg',
          body: '<div class="small muted" style="margin-bottom:6px">' + E(o.no_rm) + ' · ' + (o.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki') + ' ' + E(umur(o)) + ' · Dokter ' + E(o.dokter || '-') + ' · ' + U.badge(o.status, STATUS[o.status]) + (o.dikoreksi ? ' <span class="chip">dikoreksi</span>' : '') + '</div>' +
            (o.catatan_klinis ? '<div class="alert info" style="margin-bottom:8px">Catatan klinis: ' + E(o.catatan_klinis) + '</div>' : '') + (o.alasan_batal ? '<div class="alert err">Dibatalkan: ' + E(o.alasan_batal) + '</div>' : '') + hasilTabel(o),
          footer: (o.status !== 'batal' ? '<button class="btn" data-pdf>' + U.ic('doc', 'sm') + ' PDF</button>' : '') + '<button class="btn" data-x>Tutup</button>',
          onOpen: bg => { const b = bg.querySelector('[data-pdf]'); if (b) b.addEventListener('click', () => U.pdf(b, 'dok.pdf', { tipe: 'lab', id })); }
        });
      }).catch(e => U.toast(e.message, 'err'));
    },
    // Editor hasil (perawat/apoteker/SA)
    async isi(id, after) {
      let o; try { o = await API.call('lab.get', { id_order: id }); } catch (e) { return U.toast(e.message, 'err'); }
      const sel = o.status === 'selesai';
      const row = h => {
        const nm = 'h-' + h.id_hasil;
        let inp;
        if (h.tipe === 'pilihan') inp = '<select class="select" data-h="' + h.id_hasil + '"><option value="">—</option>' + h.opsi.map(x => '<option' + (x === h.nilai ? ' selected' : '') + '>' + E(x) + '</option>').join('') + '</select>';
        else inp = '<input class="input" data-h="' + h.id_hasil + '" value="' + E(h.nilai) + '"' + (h.tipe === 'angka' ? ' inputmode="decimal"' : ' maxlength="300"') + ' autocomplete="off">';
        return '<div class="lab-row" data-r="' + h.id_hasil + '"><div class="lab-n"><b>' + E(h.nama_tes) + '</b><div class="small muted">Rujukan: ' + E(h.rujukan || '-') + ' ' + E(h.satuan || '') + '</div></div><div class="lab-i">' + inp + '</div><div class="lab-fl" id="' + nm + '">' + flagHtml(h.flag) + '</div></div>';
      };
      U.modal({
        title: (sel ? 'Koreksi hasil · ' : 'Input hasil · ') + o.no_lab + ' · ' + o.nama, size: 'lg',
        body: '<div class="small muted" style="margin-bottom:6px">' + E(o.no_rm) + ' · ' + (o.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki') + ' ' + E(umur(o)) + (o.catatan_klinis ? ' · Catatan klinis: ' + E(o.catatan_klinis) : '') + '</div>' +
          (sel ? '<div class="alert warn" style="margin-bottom:8px">Order sudah selesai. Perubahan dicatat sebagai koreksi di log audit.</div>' : '') +
          kelompokkan(o.hasil).map(g => '<h4 style="margin:12px 0 4px">' + E(g.k) + '</h4>' + g.rows.map(row).join('')).join('') + '<div class="errmsg hidden" id="lb-e"></div>',
        footer: '<button class="btn" data-x>Batal</button>' + (sel ? '' : '<button class="btn" data-draf>Simpan draf</button>') + '<button class="btn primary" data-ok>' + (sel ? 'Simpan koreksi' : 'Simpan & selesai') + '</button>',
        onOpen: (bg, close) => {
          const by = {}; o.hasil.forEach(h => by[h.id_hasil] = h);
          bg.addEventListener('input', e => { const t = e.target; if (!t.dataset.h) return; bg.querySelector('#h-' + t.dataset.h).innerHTML = flagHtml(flagLokal(by[t.dataset.h], t.value)); });
          bg.addEventListener('change', e => { const t = e.target; if (t.dataset.h && t.tagName === 'SELECT') bg.querySelector('#h-' + t.dataset.h).innerHTML = flagHtml(flagLokal(by[t.dataset.h], t.value)); });
          const kirim = async (btn, selesai) => {
            const hasil = Array.from(bg.querySelectorAll('[data-h]')).map(el => ({ id_hasil: el.dataset.h, nilai: el.value.trim() }));
            const er = bg.querySelector('#lb-e'); er.classList.add('hidden');
            try {
              const r = await U.act(btn, () => API.call('lab.hasil', { id_order: id, hasil, selesai }), selesai ? 'Hasil laboratorium selesai' : 'Draf tersimpan');
              if (r !== undefined) { close(); if (after) after(); }
            } catch (x) { er.textContent = x.message; er.classList.remove('hidden'); }
          };
          bg.querySelector('[data-ok]').addEventListener('click', e => kirim(e.currentTarget, true));
          const d = bg.querySelector('[data-draf]'); if (d) d.addEventListener('click', e => kirim(e.currentTarget, false));
        }
      });
    },
    async batal(id, after) {
      const alasan = await U.prompt('Batalkan order lab', 'Alasan pembatalan (min. 3 karakter)'); if (!alasan) return;
      try { await API.call('lab.batal', { id_order: id, alasan }); U.toast('Order dibatalkan', 'ok'); if (after) after(); } catch (e) { U.toast(e.message, 'err'); }
    },
    // Order baru dari RME (dokter/super_admin)
    async order(idKunjungan, after) {
      let m; try { m = await API.call('lab.master', {}); } catch (e) { return U.toast(e.message, 'err'); }
      if (!m.length) return U.toast('Daftar pemeriksaan laboratorium masih kosong. Jalankan setup atau isi Master tes.', 'err');
      const grup = kelompokkan(m);
      U.modal({
        title: 'Order laboratorium', size: 'lg',
        body: '<input class="input" id="lo-q" placeholder="Cari pemeriksaan…" style="margin-bottom:8px"><div id="lo-l" style="max-height:48vh;overflow:auto">' +
          grup.map(g => '<div class="lo-g"><h4 style="margin:10px 0 4px">' + E(g.k) + '</h4><div class="lo-c">' + g.rows.map(t => '<label class="chk lo-i" data-n="' + E(String(t.nama).toLowerCase()) + '"><input type="checkbox" value="' + E(t.id_tes) + '"> ' + E(t.nama) + (t.harga > 0 ? ' <span class="small muted">' + U.rp(t.harga) + '</span>' : '') + '</label>').join('') + '</div></div>').join('') +
          '</div><div class="field" style="margin-top:10px"><label>Catatan klinis (opsional)</label><input class="input" id="lo-c" maxlength="300" placeholder="mis. curiga DBD, kontrol DM"></div><div class="small muted" id="lo-n" style="margin-top:6px">0 dipilih</div><div class="errmsg hidden" id="lo-e"></div>',
        footer: '<button class="btn" data-x>Batal</button><button class="btn primary" data-ok>Kirim order</button>',
        onOpen: (bg, close) => {
          const upd = () => { bg.querySelector('#lo-n').textContent = bg.querySelectorAll('#lo-l input:checked').length + ' dipilih'; };
          bg.querySelector('#lo-l').addEventListener('change', upd);
          bg.querySelector('#lo-q').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); bg.querySelectorAll('.lo-i').forEach(l => l.style.display = !q || l.dataset.n.indexOf(q) > -1 ? '' : 'none'); bg.querySelectorAll('.lo-g').forEach(g => g.style.display = Array.from(g.querySelectorAll('.lo-i')).some(l => l.style.display !== 'none') ? '' : 'none'); });
          bg.querySelector('[data-ok]').addEventListener('click', async e => {
            const tes = Array.from(bg.querySelectorAll('#lo-l input:checked')).map(x => x.value), er = bg.querySelector('#lo-e');
            if (!tes.length) { er.textContent = 'Pilih minimal satu pemeriksaan.'; er.classList.remove('hidden'); return; }
            try { const r = await U.act(e.currentTarget, () => API.call('lab.order.simpan', { id_kunjungan: idKunjungan, tes, catatan_klinis: bg.querySelector('#lo-c').value.trim() }), 'Order lab terkirim'); if (r !== undefined) { close(); if (after) after(); } }
            catch (x) { er.textContent = x.message; er.classList.remove('hidden'); }
          });
        }
      });
    },
    // Kartu di RME: daftar order kunjungan
    async muat(box, idKunjungan, locked) {
      if (!box) return;
      try {
        const l = await API.call('lab.kunjungan', { id_kunjungan: idKunjungan });
        const bisaOrder = can('dokter', 'super_admin') && !locked;
        box.innerHTML = (bisaOrder ? '<button class="btn sm primary" data-lab="order">' + U.ic('plus', 'sm') + ' Order lab</button>' : '') +
          (l.length ? l.map(o => '<div class="lab-ord"><div><b>' + E(o.no_lab) + '</b> ' + U.badge(o.status, STATUS[o.status]) + (o.dikoreksi ? ' <span class="chip">dikoreksi</span>' : '') + '<div class="small muted">' + o.n_terisi + '/' + o.n_tes + ' terisi' + (o.catatan_klinis ? ' · ' + E(o.catatan_klinis) : '') + '</div>' +
            (o.status === 'selesai' ? '<div class="small">' + o.hasil.filter(h => h.flag === 'H' || h.flag === 'L' || h.flag === 'A').map(h => E(h.nama_tes) + ' ' + E(h.nilai) + ' ' + flagHtml(h.flag)).join(' · ') + '</div>' : '') + '</div>' +
            '<div class="row-actions">' + (o.status !== 'batal' && o.n_terisi ? '<button class="btn sm" data-lab="lihat" data-id="' + o.id_order + '">Lihat</button>' : '') + (o.status === 'dipesan' || o.status === 'sampel' ? '<button class="btn sm" data-lab="batal" data-id="' + o.id_order + '">Batal</button>' : '') + '</div></div>').join('') : '<div class="small muted" style="margin-top:6px">Belum ada order laboratorium.</div>');
        box.onclick = e => {
          const b = e.target.closest('[data-lab]'); if (!b) return; const f = () => LabUI.muat(box, idKunjungan, locked);
          if (b.dataset.lab === 'order') LabUI.order(idKunjungan, f); else if (b.dataset.lab === 'lihat') LabUI.lihat(b.dataset.id); else if (b.dataset.lab === 'batal') LabUI.batal(b.dataset.id, f);
        };
      } catch (e) { box.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; }
    }
  };

  // ---------- Halaman Laboratorium ----------
  P.lab = {
    tab: 'antrean', st: 'aktif', rows: [], master: [],
    init(root) {
      const sa = role() === 'super_admin';
      root.innerHTML = '<div class="page-head"><div><h1>Laboratorium</h1><div class="sub">Order dari dokter · ambil sampel · input hasil</div></div></div>' +
        (sa ? '<div class="tabs" id="lb-t"><button data-tab="antrean" class="on">Antrean lab</button><button data-tab="master">Master tes</button></div>' : '') + '<div id="lb-b">' + U.skel(4) + '</div>';
      if (sa) root.querySelector('#lb-t').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; this.tab = b.dataset.tab; root.querySelectorAll('#lb-t button').forEach(x => x.classList.toggle('on', x === b)); this.load(root); });
      root.addEventListener('change', e => { if (e.target.id === 'lb-s') { this.st = e.target.value; this.load(root); } });
      const ref = () => this.load(root);
      U.on(root, {
        sampel: el => U.act(el, () => API.call('lab.sampel', { id_order: el.dataset.id }), 'Sampel dicatat').then(ref),
        isi: el => LabUI.isi(el.dataset.id, ref), lihat: el => LabUI.lihat(el.dataset.id), batal: el => LabUI.batal(el.dataset.id, ref),
        pdf: el => U.pdf(el, 'dok.pdf', { tipe: 'lab', id: el.dataset.id }),
        mbaru: () => this.formTes(null, root), mubah: el => this.formTes(this.master.find(t => t.id_tes === el.dataset.id), root)
      });
    },
    show(root) { this.load(root); },
    poll(root) { return !document.querySelector('#modal-root .modal-bg') ? this.load(root, true) : null; },
    async load(root, diam) {
      const b = root.querySelector('#lb-b'); if (!b) return;
      if (this.tab === 'master' && role() === 'super_admin') {
        if (diam) return;
        try { this.master = await API.call('lab.master', { semua: true }); } catch (e) { b.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; return; }
        b.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="small muted">Harga 0 = tidak ditagihkan. Verifikasi kode LOINC sebelum dipakai untuk SATUSEHAT.</div><button class="btn primary" data-act="mbaru">' + U.ic('plus', 'sm') + ' Tes baru</button></div><div class="card"><div class="card-b flush">' + U.table([
          { l: 'Kelompok', k: 'kelompok' }, { l: 'Pemeriksaan', f: t => '<b>' + E(t.nama) + '</b>' + (t.aktif === 'tidak' ? ' <span class="chip">nonaktif</span>' : '') }, { l: 'Tipe', k: 'tipe' }, { l: 'Satuan', k: 'satuan' },
          { l: 'Harga', r: 1, f: t => U.rp(t.harga) }, { l: '', f: t => '<button class="btn sm" data-act="mubah" data-id="' + E(t.id_tes) + '">Ubah</button>' }], this.master) + '</div></div>';
        return;
      }
      try { this.rows = await API.call('lab.list', { status: this.st }); } catch (e) { if (!diam) b.innerHTML = '<div class="alert err">' + E(e.message) + '</div>'; return; }
      const kerja = can('super_admin', 'perawat', 'apoteker');
      const act = o => {
        let h = '';
        if (kerja && o.status === 'dipesan') h += '<button class="btn sm" data-act="sampel" data-id="' + o.id_order + '">Ambil sampel</button>';
        if (kerja && (o.status === 'dipesan' || o.status === 'sampel')) h += '<button class="btn sm primary" data-act="isi" data-id="' + o.id_order + '">Isi hasil</button>';
        if (kerja && o.status === 'selesai') h += '<button class="btn sm" data-act="isi" data-id="' + o.id_order + '">Koreksi</button>';
        if (o.status !== 'dipesan' && o.status !== 'batal' && o.n_terisi) h += '<button class="btn sm" data-act="lihat" data-id="' + o.id_order + '">Lihat</button>';
        if (o.status === 'selesai') h += '<button class="btn sm" data-act="pdf" data-id="' + o.id_order + '">PDF</button>';
        if (o.status === 'dipesan' || o.status === 'sampel') h += '<button class="btn sm danger" data-act="batal" data-id="' + o.id_order + '">Batal</button>';
        return '<div class="row-actions">' + h + '</div>';
      };
      b.innerHTML = '<div class="row" style="margin-bottom:8px"><select class="select" id="lb-s" style="max-width:220px">' + [['aktif', 'Aktif + 7 hari terakhir'], ['dipesan', 'Dipesan'], ['sampel', 'Sampel diambil'], ['selesai', 'Selesai'], ['batal', 'Batal'], ['semua', 'Semua']].map(x => '<option value="' + x[0] + '"' + (x[0] === this.st ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div><div class="card"><div class="card-b flush">' +
        U.table([{ l: 'No. lab', f: o => '<b>' + E(o.no_lab) + '</b><div class="small muted">' + U.tgl(o.dipesan_at) + ' ' + U.jam(o.dipesan_at) + '</div>' }, { l: 'Pasien', f: o => '<b>' + E(o.nama) + '</b><div class="small muted">' + E(o.no_rm) + '</div>' }, { l: 'Dokter', f: o => E(o.dokter || '-') },
          { l: 'Terisi', f: o => o.n_terisi + '/' + o.n_tes }, { l: 'Status', f: o => U.badge(o.status, STATUS[o.status]) + (o.dikoreksi ? ' <span class="chip">dikoreksi</span>' : '') }, { l: '', f: act }], this.rows, { empty: 'Belum ada order laboratorium' }) + '</div></div>';
    },
    // Form master tes (super_admin)
    formTes(t, root) {
      const v = k => t ? t[k] : '';
      U.formModal(t ? 'Ubah pemeriksaan' : 'Pemeriksaan baru', [
        { k: 'kelompok', l: 'Kelompok', t: 'select', opts: KEL, v: v('kelompok') || KEL[0] }, { k: 'nama', l: 'Nama pemeriksaan', req: 1, v: v('nama') },
        { k: 'tipe', l: 'Tipe hasil', t: 'select', opts: [{ v: 'angka', l: 'Angka' }, { v: 'pilihan', l: 'Pilihan' }, { v: 'teks', l: 'Teks bebas' }], v: v('tipe') || 'angka' },
        { k: 'satuan', l: 'Satuan', v: v('satuan') }, { k: 'opsi', l: 'Opsi (pisah |, untuk tipe pilihan)', v: v('opsi'), ph: 'Negatif|Positif' }, { k: 'normal', l: 'Nilai normal (tipe pilihan)', v: v('normal') },
        { k: 'lo_l', l: 'Batas bawah (L)', v: v('lo_l') }, { k: 'hi_l', l: 'Batas atas (L)', v: v('hi_l') }, { k: 'lo_p', l: 'Batas bawah (P)', v: v('lo_p') }, { k: 'hi_p', l: 'Batas atas (P)', v: v('hi_p') },
        { k: 'kode_loinc', l: 'Kode LOINC', v: v('kode_loinc') }, { k: 'harga', l: 'Harga (Rp, 0 = tidak ditagih)', t: 'number', v: t ? t.harga : 0 },
        { k: 'aktif', l: 'Aktif', t: 'check', v: !t || t.aktif !== 'tidak' }
      ], d => API.call('lab.master.simpan', Object.assign({}, d, { id_tes: t ? t.id_tes : undefined, aktif: d.aktif ? 'ya' : 'tidak' })).then(() => { API.invalidate && API.invalidate('lab.master'); this.load(root); return true; }), { size: 'lg' });
    }
  };
})();
