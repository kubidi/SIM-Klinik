/* ui.js — helper tampilan: escape, ikon, toast, modal, form, tabel, format. */
(function () {
  'use strict';
  const U = {};
  U.esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = { home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', id: 'M3 5h18v14H3zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5 17c.5-2 2-3 3-3s2.500 1 3 3M14 9h5M14 13h5', steth: 'M5 3v6a4 4 0 0 0 8 0V3M9 13v2a5 5 0 0 0 10 0v-1M19 11a2 2 0 1 0 0 0', pill: 'M10.500 20.500l-7-7a4.900 4.900 0 0 1 7-7l7 7a4.900 4.900 0 0 1-7 7zM8.500 8.500l7 7', cash: 'M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0', doc: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6', table: 'M3 4h18v16H3zM3 10h18M3 15h18M9 4v16', chart: 'M3 3v18h18M7 15l4-4 3 3 5-6', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.400 15a1.700 1.700 0 0 0 .3 1.800l.1.1a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-1.800-.3 1.700 1.700 0 0 0-1 1.500V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-1.100-1.500 1.700 1.700 0 0 0-1.800.3l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0 .3-1.800 1.700 1.700 0 0 0-1.500-1H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.500-1.100 1.700 1.700 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.1a1.700 1.700 0 0 0 1.800.3H9a1.700 1.700 0 0 0 1-1.500V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 1 1.500 1.700 1.700 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.1a1.700 1.700 0 0 0-.3 1.800V9a1.700 1.700 0 0 0 1.500 1H21a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.300-4.300', plus: 'M12 5v14M5 12h14', print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z', x: 'M18 6L6 18M6 6l12 12', check: 'M20 6L9 17l-5-5', logout: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9', menu: 'M3 6h18M3 12h18M3 18h18', moon: 'M21 12.800A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 1v2M12 21v2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M1 12h2M21 12h2M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400', refresh: 'M21 12a9 9 0 0 1-15.500 6.200M3 12A9 9 0 0 1 18.500 5.800M21 4v5h-5M3 20v-5h5', alert: 'M12 9v4M12 17h.01M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0', wa: 'M3 21l1.700-5A9 9 0 1 1 8 19.300zM9 10c0 3 3 6 6 6l1.500-1.500-2.500-1.500-1 1c-1-.5-2-1.500-2.500-2.500l1-1L10 7.500z', download: 'M12 3v12M7 11l5 5 5-5M4 21h16', edit: 'M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z', trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6', eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', tv: 'M2 7h20v13H2zM8 2l4 5 4-5', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', bt: 'M7 7l10 10-5 5V2l5 5L7 17', flask: 'M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2.200h12.400a1.500 1.500 0 0 0 1.300-2.200L14 9V3M7.500 15h9' };
  U.ic = (n, c) => '<svg class="icon ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (IC[n] || IC.alert) + '"/></svg>';
  U.rp = n => 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  U.num = n => (Number(n) || 0).toLocaleString('id-ID');
  U.tgl = s => { if (!s) return '-'; const d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); };
  U.jam = s => String(s || '').slice(11, 16);
  U.today = () => { const d = new Date(Date.now() + 7 * 3600e3 - new Date().getTimezoneOffset() * 0 ); return d.toISOString().slice(0, 10); };
  U.addDays = (t, n) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  U.umur = t => { if (!t) return ''; const l = new Date(t), n = new Date(); let a = n.getFullYear() - l.getFullYear(); if (n < new Date(n.getFullYear(), l.getMonth(), l.getDate())) a--; return a + ' th'; };
  U.inisial = n => String(n || '?').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const BADGE = { menunggu: 'b-idle', dipanggil: 'b-info', diperiksa: 'b-info', farmasi: 'b-warn', kasir: 'b-warn', selesai: 'b-ok', batal: 'b-err', lunas: 'b-ok', dibuat: 'b-idle', disiapkan: 'b-warn', diserahkan: 'b-ok', dijadwalkan: 'b-info', hadir: 'b-ok', tidak_hadir: 'b-err', aktif: 'b-ok', nonaktif: 'b-err', disetujui: 'b-ok', ditolak: 'b-err', Terkirim: 'b-ok', Gagal: 'b-err', Antri: 'b-warn', Selesai: 'b-ok', Berjalan: 'b-info', dipesan: 'b-idle', sampel: 'b-warn' };
  U.badge = (s, label) => '<span class="badge ' + (BADGE[s] || 'b-idle') + '">' + U.esc(label || String(s).replace('_', ' ')) + '</span>';

  // Toast & loader
  U.toast = (msg, type, ms) => {
    const r = document.getElementById('toasts'); if (!r) return;
    const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; r.appendChild(t);
    setTimeout(() => t.remove(), ms || (type === 'err' ? 5000 : 2600));
  };
  let busy = 0;
  U.busy = on => { busy += on ? 1 : -1; const l = document.getElementById('global-loader'); if (l) l.classList.toggle('hidden', busy <= 0); };
  // Jalankan aksi tulis dengan tombol terkunci + toast hasil
  U.act = async (btn, fn, okMsg) => {
    if (btn) { if (btn.disabled) return; btn.disabled = true; btn.dataset.h = btn.innerHTML; btn.innerHTML = '<i class="spin"></i>' + btn.innerHTML; }
    U.busy(true);
    try { const r = await fn(); if (okMsg) U.toast(okMsg, 'ok'); return r; }
    catch (e) { U.toast(e.message || 'Gagal', 'err'); return undefined; }
    finally { U.busy(false); if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.h; } }
  };

  // Modal
  U.modal = (o) => new Promise(res => {
    const root = document.getElementById('modal-root'), bg = document.createElement('div');
    bg.className = 'modal-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="modal ' + (o.size || '') + '"><div class="modal-h"><h3>' + U.esc(o.title || '') + '</h3><button class="btn ghost icon-only sm" data-x aria-label="Tutup">' + U.ic('x') + '</button></div><div class="modal-b">' + (o.body || '') + '</div>' + (o.footer === false ? '' : '<div class="modal-f">' + (o.footer || '') + '</div>') + '</div>';
    root.appendChild(bg);
    const close = v => { bg.remove(); document.removeEventListener('keydown', esc); res(v); };
    const esc = e => { if (e.key === 'Escape') close(undefined); };
    document.addEventListener('keydown', esc);
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-x]')) close(undefined); });
    bg.close = close; if (o.onOpen) o.onOpen(bg, close);
    const f = bg.querySelector('input,select,textarea'); if (f && !o.noFocus) setTimeout(() => f.focus(), 30);
  });
  U.confirm = (msg, label, danger) => U.modal({ title: 'Konfirmasi', size: '', body: '<p>' + U.esc(msg) + '</p>', footer: '<button class="btn" data-x>Batal</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" data-ok>' + U.esc(label || 'Ya, lanjut') + '</button>',
    onOpen: (bg, close) => bg.querySelector('[data-ok]').addEventListener('click', () => close(true)) }).then(v => v === true);
  U.prompt = (title, label, opt) => U.modal({ title, body: '<div class="field"><label>' + U.esc(label) + '</label>' + (opt && opt.multi ? '<textarea class="textarea" id="pr-v"></textarea>' : '<input class="input" id="pr-v" type="' + ((opt && opt.type) || 'text') + '">') + '<div class="errmsg hidden" id="pr-e"></div></div>',
    footer: '<button class="btn" data-x>Batal</button><button class="btn primary" data-ok>Simpan</button>',
    onOpen: (bg, close) => { const go = () => { const v = bg.querySelector('#pr-v').value.trim(); if (!v && !(opt && opt.optional)) { const e = bg.querySelector('#pr-e'); e.textContent = 'Wajib diisi'; e.classList.remove('hidden'); return; } close(v); }; bg.querySelector('[data-ok]').addEventListener('click', go); bg.querySelector('#pr-v').addEventListener('keydown', e => { if (e.key === 'Enter' && !(opt && opt.multi)) go(); }); } });
  // Form dari definisi: [{k,l,t,opts,req,v,hint}]
  U.field = f => {
    const id = 'f-' + f.k, v = f.v === undefined || f.v === null ? '' : f.v, req = f.req ? ' <span style="color:var(--err)">*</span>' : '';
    let inp;
    if (f.t === 'select') inp = '<select class="select" id="' + id + '" name="' + f.k + '">' + (f.opts || []).map(o => { const ov = typeof o === 'object' ? o.v : o, ol = typeof o === 'object' ? o.l : o; return '<option value="' + U.esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + U.esc(ol) + '</option>'; }).join('') + '</select>';
    else if (f.t === 'textarea') inp = '<textarea class="textarea" id="' + id + '" name="' + f.k + '" placeholder="' + U.esc(f.ph || '') + '">' + U.esc(v) + '</textarea>';
    else if (f.t === 'check') return '<label class="chk"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (v ? ' checked' : '') + '> ' + U.esc(f.l) + '</label>';
    else inp = '<input class="input" id="' + id + '" name="' + f.k + '" type="' + (f.t || 'text') + '" value="' + U.esc(v) + '" placeholder="' + U.esc(f.ph || '') + '"' + (f.inputmode ? ' inputmode="' + f.inputmode + '"' : '') + (f.max ? ' maxlength="' + f.max + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + ' autocomplete="off">';
    return '<div class="field"><label for="' + id + '">' + U.esc(f.l) + req + '</label>' + inp + (f.hint ? '<div class="hint">' + U.esc(f.hint) + '</div>' : '') + '</div>';
  };
  U.form = (root) => { const o = {}; root.querySelectorAll('[name]').forEach(e => { o[e.name] = e.type === 'checkbox' ? e.checked : e.value.trim(); }); return o; };
  U.formModal = (title, fields, onSave, opt) => U.modal({ title, size: (opt && opt.size) || '', body: '<form id="fm" novalidate><div class="row">' + fields.map(U.field).join('') + '</div><div class="errmsg hidden" id="fm-e"></div></form>' + ((opt && opt.extra) || ''),
    footer: '<button class="btn" data-x>Batal</button><button class="btn primary" data-ok>' + U.esc((opt && opt.label) || 'Simpan') + '</button>',
    onOpen: (bg, close) => { const go = async () => { const d = U.form(bg.querySelector('#fm')), miss = fields.find(f => f.req && !String(d[f.k]).trim()); const e = bg.querySelector('#fm-e'); if (miss) { e.textContent = miss.l + ' wajib diisi'; e.classList.remove('hidden'); return; } const b = bg.querySelector('[data-ok]'); const r = await U.act(b, () => onSave(d), (opt && opt.ok) || 'Tersimpan'); if (r !== undefined) close(r); };
      bg.querySelector('[data-ok]').addEventListener('click', go); bg.querySelector('#fm').addEventListener('submit', e => { e.preventDefault(); go(); }); } });
  // Tabel: cols [{k,l,f(row),cls,r}] rows; opts {stack, click, empty}
  U.table = (cols, rows, o) => {
    o = o || {}; if (!rows.length) return '<div class="empty">' + U.ic('search') + '<div>' + U.esc(o.empty || 'Tidak ada data') + '</div></div>';
    return '<div class="tbl-wrap"><table class="tbl stack"><thead><tr>' + cols.map(c => '<th class="' + (c.r ? 'right' : '') + '">' + U.esc(c.l) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r, i) => '<tr' + (o.click ? ' class="clickable" data-i="' + i + '"' : '') + '>' + cols.map(c => '<td data-l="' + U.esc(c.l) + '" class="' + (c.r ? 'right mono' : '') + ' ' + (c.cls || '') + '">' + (c.f ? c.f(r, i) : U.esc(r[c.k])) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  };
  U.skel = n => Array.from({ length: n || 3 }, () => '<div class="skel" style="height:44px;margin-bottom:8px"></div>').join('');
  U.debounce = (fn, ms) => { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); }; };
  // Delegasi klik: on(root, {act: fn(el,ev)})
  U.on = (root, map) => root.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && map[el.dataset.act]) map[el.dataset.act](el, e); });
  U.print = html => { let r = document.getElementById('print-root'); if (!r) { r = document.createElement('div'); r.id = 'print-root'; document.body.appendChild(r); } r.innerHTML = html; document.body.classList.add('print-doc'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('print-doc'), 500); }, 50); };
  // Unduh berkas dari base64 (PDF dari server)
  U.unduh = (b64, nama, mime) => { const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); const url = URL.createObjectURL(new Blob([a], { type: mime || 'application/pdf' })), l = document.createElement('a'); l.href = url; l.download = nama || 'dokumen.pdf'; document.body.appendChild(l); l.click(); setTimeout(() => { l.remove(); URL.revokeObjectURL(url); }, 1500); };
  U.pdf = async (btn, action, data) => { const r = await U.act(btn, () => API.call(action, data)); if (r) { U.unduh(r.base64, r.nama_file, r.mime); U.toast('PDF diunduh' + (r.salinan ? ' (SALINAN)' : '') + (r.arsip ? ' · diarsipkan ke Drive' : ''), 'ok'); } return r; };
  U.kpi = (label, val, sub, icon) => '<div class="card kpi"><div class="lbl">' + (icon ? U.ic(icon, 'sm') : '') + U.esc(label) + '</div><div class="val">' + val + '</div>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div>';
  window.U = U;
})();
