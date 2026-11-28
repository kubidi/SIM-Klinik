/* struk.js — Mesin struk/tiket thermal 58/80 mm: template direktif → baris →
   pratinjau HTML | ESC/POS (Web Bluetooth, RawBT) | dialog cetak browser | PNG | WA.
   Render terjadi di perangkat (tidak membebani kuota GAS). */
(function () {
  'use strict';
  const DEFAULT = {
    STRUK: ['// Kuitansi kasir — sunting di Administrasi → Struk & Printer',
      '[LOGO]', '[C][B]{{TOKO_NAMA}}', '[C]{{TOKO_ALAMAT}}', '[C]{{TOKO_WA}}', '[-]',
      '[LR]No||{{NOTA}}', '[LR]Tgl||{{TANGGAL}} {{JAM}}', '[LR]Kasir||{{KASIR}}', '[LR]Pasien||{{PELANGGAN}}', '[-]',
      '{{#ITEM}}', '[L]{{NAMA}}', '[LR]  {{QTY}} x {{HARGA|rp}}||{{SUB|rp}}', '{{/ITEM}}', '[-]',
      '[LR]Subtotal||{{SUBTOTAL|rp}}', '{{?DISKON}}', '[LR]Diskon||-{{DISKON|rp}}', '{{/DISKON}}',
      '[LR][B]TOTAL||{{TOTAL|rp}}', '[LR]{{METODE}}||{{DITERIMA|rp}}', '[LR]Kembali||{{KEMBALI|rp}}', '[-]',
      '{{?LUNAS}}', '[C][BOX] LUNAS ', '{{/LUNAS}}', '{{?BATAL}}', '[C][BOX] DIBATALKAN ', '{{/BATAL}}',
      '[QR]', '[C]Scan untuk verifikasi', '[C]Terima kasih, semoga lekas sembuh', '[FEED]', '[CUT]'].join('\n'),
    TIKET: ['[C][B]{{TOKO_NAMA}}', '[C]Nomor Antrean', '[C][2]{{NO_ANTREAN}}', '[C]{{DOKTER}}', '[-]', '[LR]Pasien||{{PELANGGAN}}', '[LR]No. RM||{{NO_RM}}', '[LR]Waktu||{{TANGGAL}} {{JAM}}', '[-]', '[C]Mohon menunggu dipanggil', '[FEED]', '[CUT]'].join('\n')
  };
  const SAMPLE = {
    STRUK: { TOKO_NAMA: 'Klinik Sehat Sentosa', TOKO_ALAMAT: 'Jl. Kesehatan No. 1', TOKO_WA: '0812-0000-0000', NOTA: 'KW/202611/0001', TANGGAL: '2026-11-27', JAM: '10:21', KASIR: 'Budi', PELANGGAN: 'Siti Aminah',
      ITEM: [{ NAMA: 'Konsultasi Dokter Umum', QTY: 1, HARGA: 75000, SUB: 75000 }, { NAMA: 'Paracetamol 500 mg', QTY: 10, HARGA: 1500, SUB: 15000 }], SUBTOTAL: 90000, DISKON: 5000, TOTAL: 85000, METODE: 'TUNAI', DITERIMA: 100000, KEMBALI: 15000, LUNAS: 'YA', BATAL: '', URL_VERIFIKASI: 'https://contoh.id/#/verifikasi/KW_202611_0001/abc123' },
    TIKET: { TOKO_NAMA: 'Klinik Sehat Sentosa', NO_ANTREAN: 'A012', DOKTER: 'Dr. Andi Pratama', PELANGGAN: 'Siti Aminah', NO_RM: 'RM-000123', TANGGAL: '2026-11-27', JAM: '08:15' }
  };
  const S = { DEFAULT, SAMPLE, cfg: { templates: [], server: {}, logoUrl: '', appUrl: '' }, btDev: null, btChar: null };

  // ---------- filter & terbilang ----------
  const sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Math.abs(n)); if (n < 12) return sat[n];
    if (n < 20) return terbilang(n - 10) + ' belas'; if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n - 100 ? ' ' + terbilang(n - 100) : ''); if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n - 1000 ? ' ' + terbilang(n - 1000) : ''); if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : ''); return terbilang(Math.floor(n / 1e9)) + ' miliar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
  }
  const rp = n => 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const FIL = { rp, angka: v => (Number(v) || 0).toLocaleString('id-ID'), kapital: v => String(v).toUpperCase(), kecil: v => String(v).toLowerCase(),
    tgl: v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); return m ? (+m[3]) + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] : v; }, kosong0: v => (Number(v) === 0 ? '' : v),
    terbilang: (v, a) => { const t = terbilang(Number(v) || 0); return t.charAt(0).toUpperCase() + t.slice(1) + (a === 'rupiah' ? ' rupiah' : ''); } };
  function expand(t, d) {
    for (let pass = 0; pass < 3; pass++) {
      t = t.replace(/\{\{\?(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (m, k, b) => { const v = d[k]; return v && v !== '0' && v !== 0 ? b : ''; });
      t = t.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (m, k, b) => (d[k] || []).map(it => expand(b, Object.assign({}, d, it))).join(''));
    }
    return t.replace(/\{\{(\w+)((?:\|[^}|]+)*)\}\}/g, (m, k, f) => {
      let v = d[k] === undefined || d[k] === null ? '' : d[k];
      (f ? f.slice(1).split('|') : []).forEach(x => { const [n, a] = x.split(':'); if (FIL[n]) v = FIL[n](v, a); });
      return v;
    });
  }
  function wrap(s, w) { const out = []; s = String(s); if (!s) return ['']; while (s.length > w) { let i = s.lastIndexOf(' ', w); if (i < 1) i = w; out.push(s.slice(0, i)); s = s.slice(i).replace(/^ /, ''); } out.push(s); return out; }
  // ---------- template → baris ----------
  S.render = function (tpl, data, cols) {
    const lines = [], text = expand(tpl, data || {});
    text.split('\n').forEach(raw => {
      let l = raw.replace(/\s+$/, ''); if (!l.trim() || /^\s*\/\//.test(l)) return;
      const st = { al: 'L', b: false, sz: 1, box: false, lr: false, kind: 't' }; let m;
      while ((m = /^\[(C|L|R|B|2|H|LR|BOX|-|=|QR|BAR|LOGO|FEED|CUT)\]/.exec(l))) {
        const k = m[1]; l = l.slice(m[0].length);
        if (k === 'C' || k === 'L' || k === 'R') st.al = k; else if (k === 'B') st.b = true; else if (k === '2') st.sz = 2; else if (k === 'H') st.sz = 3; else if (k === 'LR') st.lr = true; else if (k === 'BOX') st.box = true; else st.kind = k;
      }
      const w = st.sz === 2 ? Math.floor(cols / 2) : cols;
      if (st.kind === '-') return lines.push({ k: 't', text: '-'.repeat(cols) });
      if (st.kind === '=') return lines.push({ k: 't', text: '='.repeat(cols) });
      if (st.kind === 'QR') return lines.push({ k: 'qr', v: l.trim() || (data && data.URL_VERIFIKASI) || '' });
      if (st.kind === 'BAR') return lines.push({ k: 'bar', v: l.trim() });
      if (st.kind === 'LOGO') return lines.push({ k: 'logo' });
      if (st.kind === 'FEED') return lines.push({ k: 'feed', n: Number(l) || 2 });
      if (st.kind === 'CUT') return lines.push({ k: 'cut' });
      if (st.lr) {
        const [a, b] = l.split('||'), L = (a || '').replace(/\s+$/, ''), R = (b || '').trim();
        if (L.length + R.length + 1 <= w) lines.push({ k: 't', text: L + ' '.repeat(w - L.length - R.length) + R, b: st.b, sz: st.sz });
        else { const ws = wrap(L, w - R.length - 1); ws.forEach((x, i) => lines.push({ k: 't', text: i === ws.length - 1 ? x + ' '.repeat(Math.max(1, w - x.length - R.length)) + R : x, b: st.b, sz: st.sz })); }
        return;
      }
      wrap(l, w).forEach(x => { const pad = st.al === 'C' ? Math.floor((w - x.length) / 2) : st.al === 'R' ? w - x.length : 0; lines.push({ k: 't', text: ' '.repeat(Math.max(0, pad)) + x, b: st.b, sz: st.sz, box: st.box, raw: x, al: st.al }); });
    });
    return lines;
  };
  S.plain = lines => lines.filter(x => x.k === 't').map(x => x.text.replace(/\s+$/, '')).join('\n');
  S.html = function (lines, cols) {
    const esc = U.esc; let h = '';
    lines.forEach(x => {
      if (x.k === 't') { const s = (x.box ? esc(' '.repeat(x.text.length - x.text.trimStart().length)) + '<span class="box">' + esc(x.raw) + '</span>' : esc(x.text)); h += '<div style="' + (x.b ? 'font-weight:700;' : '') + (x.sz === 2 ? 'font-size:2em;line-height:1.1;' : '') + '">' + (s || ' ') + '</div>'; }
      else if (x.k === 'qr') h += '<canvas data-qr="' + esc(x.v) + '" width="120" height="120"></canvas>';
      else if (x.k === 'bar') h += '<div style="text-align:center;letter-spacing:2px">║│║║│║│║║│║║│<br>' + esc(x.v) + '</div>';
      else if (x.k === 'logo' && S.cfg.logoUrl) h += '<img src="' + esc(S.cfg.logoUrl) + '" style="display:block;margin:0 auto;max-width:60%;filter:grayscale(1)" alt="">';
      else if (x.k === 'feed') h += '<div>&nbsp;</div>'.repeat(Math.min(x.n, 4)); else if (x.k === 'cut') h += '<div style="border-top:1px dashed #999;margin-top:6px;text-align:center;font-size:9px;color:#999">✂</div>';
    });
    return h;
  };
  function paintQR(root) {
    root.querySelectorAll('canvas[data-qr]').forEach(c => {
      try { if (typeof qrcode !== 'function' || !c.dataset.qr) { c.remove(); return; } const q = qrcode(0, 'M'); q.addData(c.dataset.qr); q.make(); const n = q.getModuleCount(), s = Math.floor(120 / n), g = c.getContext('2d'); c.width = c.height = n * s; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(k * s, r * s, s, s); } catch (e) { c.remove(); }
    });
  }
  // ---------- ESC/POS ----------
  const ascii = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '?');
  const enc = s => Array.from(ascii(s)).map(c => c.charCodeAt(0));
  function code128(v) { v = String(v); if (/^\d+$/.test(v) && v.length % 2 === 0) { const o = [0x7b, 0x43]; for (let i = 0; i < v.length; i += 2) o.push(parseInt(v.substr(i, 2), 10)); return o; } return [0x7b, 0x42].concat(enc(v)); }
  S.escpos = function (lines, o) {
    o = o || {}; const b = [0x1b, 0x40]; const push = a => { for (let i = 0; i < a.length; i++) b.push(a[i]); };
    lines.forEach(x => {
      if (x.k === 't') { if (x.box) push([0x1d, 0x42, 1]); push([0x1b, 0x45, x.b ? 1 : 0, 0x1d, 0x21, x.sz === 2 ? 0x11 : 0]); push(enc(x.text)); push([0x0a, 0x1d, 0x21, 0, 0x1b, 0x45, 0]); if (x.box) push([0x1d, 0x42, 0]); }
      else if (x.k === 'qr' && x.v) { const d = enc(x.v), n = d.length + 3; push([0x1b, 0x61, 1, 0x1d, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x43, 6, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31, 0x1d, 0x28, 0x6b, n & 255, n >> 8, 0x31, 0x50, 0x30]); push(d); push([0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30, 0x0a, 0x1b, 0x61, 0]); }
      else if (x.k === 'bar' && x.v) { const d = code128(x.v); push([0x1b, 0x61, 1, 0x1d, 0x68, 60, 0x1d, 0x77, 2, 0x1d, 0x48, 2, 0x1d, 0x6b, 73, d.length]); push(d); push([0x0a, 0x1b, 0x61, 0]); }
      else if (x.k === 'logo' && o.logoRaster) push(o.logoRaster); else if (x.k === 'feed') push(Array(x.n).fill(0x0a)); else if (x.k === 'cut') { push([0x0a, 0x0a, 0x0a]); if (o.potong !== false) push([0x1d, 0x56, 0x42, 0]); }
    });
    if (o.beep) push([0x1b, 0x42, 2, 2]);
    return new Uint8Array(b);
  };
  async function logoRaster(url, cols) { // logo → raster bit (GS v 0), best effort
    try { const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; await img.decode(); const W = (cols === 48 ? 576 : 384) / 2, H = Math.round(img.height * W / img.width), c = document.createElement('canvas'); c.width = Math.ceil(W / 8) * 8; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, H); g.drawImage(img, 0, 0, W, H); const px = g.getImageData(0, 0, c.width, H).data, wb = c.width / 8, out = [0x1b, 0x61, 1, 0x1d, 0x76, 0x30, 0, wb & 255, wb >> 8, H & 255, H >> 8];
      for (let y = 0; y < H; y++) for (let xb = 0; xb < wb; xb++) { let v = 0; for (let k = 0; k < 8; k++) { const i = (y * c.width + xb * 8 + k) * 4; if ((px[i] + px[i + 1] + px[i + 2]) / 3 < 128) v |= 0x80 >> k; } out.push(v); } out.push(0x1b, 0x61, 0); return out; } catch (e) { return null; }
  }
  // ---------- pengiriman ----------
  const BT_SVC = ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ffe0-0000-1000-8000-00805f9b34fb'];
  S.btSupported = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  S.btConnect = async function (force) {
    if (!S.btSupported()) throw new Error('Browser ini tidak mendukung Web Bluetooth (pakai Chrome/Edge di Android atau desktop).');
    if (!force && S.btChar && S.btDev && S.btDev.gatt.connected) return S.btChar;
    const dev = (!force && S.btDev) || await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BT_SVC });
    const srv = await dev.gatt.connect(), svcs = await srv.getPrimaryServices();
    for (const s of svcs) { for (const c of await s.getCharacteristics()) { if (c.properties.write || c.properties.writeWithoutResponse) { S.btDev = dev; S.btChar = c; return c; } } }
    throw new Error('Karakteristik tulis printer tidak ditemukan.');
  };
  S.btSend = async function (bytes) { const c = await S.btConnect(); for (let i = 0; i < bytes.length; i += 100) { const ch = bytes.slice(i, i + 100); c.properties.writeWithoutResponse ? await c.writeValueWithoutResponse(ch) : await c.writeValue(ch); await new Promise(r => setTimeout(r, 25)); } };
  S.rawbt = bytes => { let s = ''; bytes.forEach(v => { s += String.fromCharCode(v); }); location.href = 'intent:base64,' + btoa(s) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; };
  S.browserPrint = function (lines, cols) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:' + (cols === 48 ? 80 : 58) + 'mm auto;margin:0}body{margin:0;padding:2mm;width:' + (cols === 48 ? 76 : 54) + 'mm;font:11px/1.25 "Courier New",monospace;color:#000;white-space:pre}.box{background:#000;color:#fff}canvas{display:block;margin:2px auto}</style></head><body>' + S.html(lines, cols) + '</body></html>'); d.close();
    paintQR(d); setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 250);
  };
  S.png = function (lines, cols) {
    const cw = 10, lh = 20, W = cols * cw + 20; let H = 20; lines.forEach(x => { H += x.k === 't' ? lh * (x.sz === 2 ? 2 : 1) : x.k === 'qr' ? 150 : x.k === 'feed' ? lh * x.n : x.k === 'bar' ? 40 : 0; });
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; let y = 10;
    lines.forEach(x => { if (x.k === 't') { const big = x.sz === 2; g.font = (x.b ? 'bold ' : '') + (big ? 32 : 16) + 'px "Courier New",monospace'; if (x.box) { g.fillRect(10, y, x.text.length * cw * (big ? 2 : 1), lh * (big ? 2 : 1)); g.fillStyle = '#fff'; } g.textBaseline = 'top'; g.fillText(x.text, 10, y + 1); g.fillStyle = '#000'; y += lh * (big ? 2 : 1); }
      else if (x.k === 'qr' && x.v && typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(x.v); q.make(); const n = q.getModuleCount(), s = Math.floor(140 / n), o = (W - n * s) / 2; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(o + k * s, y + r * s, s, s); y += 150; } else if (x.k === 'feed') y += lh * x.n; });
    return c;
  };
  // ---------- konfigurasi bertingkat ----------
  S.pasang = function (o) { S.cfg = Object.assign(S.cfg, o || {}); };
  S.pref = function () { let loc = {}; try { loc = JSON.parse(localStorage.getItem('sk_printer') || '{}'); } catch (e) { } return Object.assign({ lebar: 58, metode: 'browser', rangkap: 1, potong: true, beep: false, hemat: false }, S.cfg.server || {}, loc); };
  S.tpl = jenis => { const t = (S.cfg.templates || []).find(x => x.jenis === jenis); return t ? t.isi : DEFAULT[jenis]; };
  async function cetak(lines, p) {
    const cols = p.lebar === 80 ? 48 : 32; let bytes;
    let lg = null; if (S.cfg.logoUrl && lines.some(x => x.k === 'logo')) lg = await logoRaster(S.cfg.logoUrl, cols);
    const hemat = p.hemat ? lines.filter(x => x.k !== 'logo' && x.k !== 'qr' && x.k !== 'feed') : lines;
    const one = S.escpos(hemat.concat(p.hemat ? [{ k: 'cut' }] : []), { potong: p.potong, beep: p.beep, logoRaster: lg }); const all = []; for (let i = 0; i < (p.rangkap || 1); i++) one.forEach(v => all.push(v)); bytes = new Uint8Array(all);
    if (p.metode === 'bluetooth') { try { await S.btSend(bytes); return 'Dicetak via Bluetooth'; } catch (e) { U.toast('Bluetooth gagal (' + e.message + '). Beralih ke dialog cetak.', 'warn'); } }
    else if (p.metode === 'rawbt') { try { S.rawbt(bytes); return 'Dikirim ke RawBT'; } catch (e) { U.toast('RawBT gagal. Beralih ke dialog cetak.', 'warn'); } }
    S.browserPrint(hemat, cols); return 'Membuka dialog cetak';
  }
  // ---------- UI pratinjau ----------
  S.pratinjau = function (o) {
    const jenis = o.jenis || 'STRUK', pref = S.pref(); let p = Object.assign({}, pref);
    const draw = bg => { const cols = p.lebar === 80 ? 48 : 32, lines = S.render(S.tpl(jenis), o.data, cols), pa = bg.querySelector('#st-paper'); pa.className = 'paper w' + p.lebar; pa.innerHTML = S.html(lines, cols); paintQR(pa); bg._lines = lines; };
    return U.modal({ title: (jenis === 'TIKET' ? 'Tiket Antrean ' : 'Struk ') + (o.nomor || ''), size: '',
      body: '<div class="inline" style="margin-bottom:12px"><div class="field" style="margin:0"><label>Kertas</label><select class="select" id="st-w"><option value="58">58 mm</option><option value="80">80 mm</option></select></div><div class="field" style="margin:0"><label>Metode</label><select class="select" id="st-m"><option value="browser">Dialog cetak</option><option value="bluetooth">Bluetooth langsung</option><option value="rawbt">RawBT (Android)</option></select></div><div class="field" style="margin:0"><label>Rangkap</label><select class="select" id="st-r"><option>1</option><option>2</option><option>3</option></select></div></div><div style="overflow:auto;background:var(--surface-2);padding:12px;border-radius:var(--r-md)"><div id="st-paper" class="paper"></div></div>',
      footer: '<button class="btn" data-png>' + U.ic('download', 'sm') + ' PNG</button>' + (o.waNomor ? '<button class="btn" data-wa>' + U.ic('wa', 'sm') + ' WhatsApp</button>' : '') + '<button class="btn primary" data-print>' + U.ic('print', 'sm') + ' Cetak</button>',
      onOpen: (bg, close) => {
        const $ = s => bg.querySelector(s); $('#st-w').value = p.lebar; $('#st-m').value = p.metode; $('#st-r').value = p.rangkap; draw(bg);
        const keep = () => { p.lebar = +$('#st-w').value; p.metode = $('#st-m').value; p.rangkap = +$('#st-r').value; try { localStorage.setItem('sk_printer', JSON.stringify({ lebar: p.lebar, metode: p.metode, rangkap: p.rangkap })); } catch (e) { } draw(bg); };
        ['#st-w', '#st-m', '#st-r'].forEach(s => $(s).addEventListener('change', keep));
        $('[data-print]').addEventListener('click', e => U.act(e.currentTarget, async () => { const m = await cetak(bg._lines, p); U.toast(m, 'ok'); }));
        $('[data-png]').addEventListener('click', () => { const c = S.png(bg._lines, p.lebar === 80 ? 48 : 32), a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = (o.nomor || 'struk').replace(/\W+/g, '_') + '.png'; a.click(); });
        const wa = $('[data-wa]'); if (wa) wa.addEventListener('click', () => { const hp = String(o.waNomor).replace(/\D/g, '').replace(/^0/, '62'); window.open('https://wa.me/' + hp + '?text=' + encodeURIComponent(S.plain(bg._lines)), '_blank', 'noopener'); });
      } });
  };
  S.sampleLines = (tpl, jenis, lebar) => S.render(tpl, SAMPLE[jenis], lebar === 80 ? 48 : 32);
  S.paintQR = paintQR;
  window.Struk = S;
})();
