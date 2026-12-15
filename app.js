// Alat PDF: semua proses berjalan di browser, tidak ada file yang dikirim ke server.
import * as pdfjsLib from './vendor/pdfjs/pdf.min.mjs';

const PL = window.PDFLib;
const {PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFRawStream, PDFArray, PDFNumber, LineCapStyle} = PL;
const VENDOR = new URL('./vendor/pdfjs/', import.meta.url).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = VENDOR + 'pdf.worker.min.mjs';
const bukaPdfjs = data => pdfjsLib.getDocument({
  data, cMapUrl: VENDOR + 'cmaps/', cMapPacked: true, standardFontDataUrl: VENDOR + 'standard_fonts/',
  wasmUrl: VENDOR + 'wasm/', iccUrl: VENDOR + 'iccs/', isEvalSupported: false, enableXfa: false,
}).promise;
const tutupPdfjs = doc => { try { doc?.loadingTask?.destroy(); } catch (e) { /* sudah ditutup */ } };

// ---------- util ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const N = n => PDFName.of(n);
const nf1 = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 1});
const nf2 = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 2});
const ukuran = b => b < 1024 ? b + ' B' : b < 1048576 ? nf1.format(b / 1024) + ' KB' : nf2.format(b / 1048576) + ' MB';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const klem = (v, a, b) => Math.min(b, Math.max(a, v));
const f2 = v => Math.round(v * 100) / 100;
const jeda = () => new Promise(r => setTimeout(r, 0));
const kol = new Intl.Collator('id', {numeric: true, sensitivity: 'base'});
let idUrut = 0;
const idBaru = p => p + (++idUrut).toString(36) + Math.random().toString(36).slice(2, 5);
const WARNA_FILE = ['#e0322b', '#2563eb', '#0f7b48', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d'];
const KERTAS = {a4: [595.28, 841.89], f4: [609.45, 935.43], letter: [612, 792], legal: [612, 1008]};
const MARGIN = {tanpa: 0, tipis: 28.35, lebar: 56.7};
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const WARNA_AIR = {abu: [0.42, 0.43, 0.47], merah: [0.82, 0.12, 0.1], biru: [0.1, 0.27, 0.72]};
const WARNA_TINTA = {hitam: [0.07, 0.09, 0.15], biru: [0.11, 0.23, 0.62]};
const cssWarna = a => `rgb(${a.map(v => Math.round(v * 255)).join(',')})`;
const JALUR = {centang: 'M4 12.5 9.5 18 20 6', silang: 'M6 6 18 18M18 6 6 18'};
const BASELINE = 0.8465; // posisi garis dasar huruf Helvetica/Arial dari atas kotak setinggi 1 em
const BATAL = Symbol('batal');
const IKON = {
  kiri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  kanan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  hapus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
const namaDasar = n => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) || 'dokumen';

let tTimer;
function toast(teks, aksi) {
  const t = $('#toast');
  $('#toastTeks').textContent = teks;
  const b = $('#toastAksi');
  b.hidden = !aksi;
  if (aksi) { b.textContent = aksi.label; b.onclick = () => { t.classList.remove('on'); aksi.fn(); }; }
  t.classList.add('on');
  clearTimeout(tTimer);
  tTimer = setTimeout(() => t.classList.remove('on'), aksi ? 6500 : 3400);
}
function unduh(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}

// ---------- pengaturan (disimpan di browser) ----------
const KUNCI = 'alat-pdf-v1', KUNCI_TTD = 'alat-pdf-ttd';
const BAWAAN = {
  foto: {kertas: 'a4', arah: 'auto', margin: 'tipis', kualitas: 'seimbang', warna: 'asli'},
  kompres: {mode: 'target', target: 1000, tingkat: 'sedang', abu: false, bolehGambar: true},
  pisah: {mode: 'tiap', rentang: '', n: 2},
  gambar: {format: 'jpg', dpi: 150, halaman: 'semua'},
  nomor: {aktif: false, posisi: 'bc', format: 'n', mulai: 1, lewati: false, ukuran: 11},
  air: {aktif: false, teks: 'Hanya untuk keperluan pendaftaran', pola: 'tengah', sudut: 'miring', warna: 'abu', ukuran: 56, opasitas: 22},
};
function gabungDalam(a, b) {
  const o = {...a};
  if (b && typeof b === 'object') for (const k in a) {
    if (!(k in b)) continue;
    if (a[k] && typeof a[k] === 'object') o[k] = gabungDalam(a[k], b[k]);
    else if (typeof b[k] === typeof a[k]) o[k] = b[k];
  }
  return o;
}
let O = gabungDalam(BAWAAN, (() => { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) { return {}; } })());
O.nomor.aktif = false; O.air.aktif = false; // tambahan di halaman tidak ikut terbawa ke sesi berikutnya
const simpanO = () => { try { localStorage.setItem(KUNCI, JSON.stringify(O)); } catch (e) { /* mode privat */ } };
const ambilO = path => path.split('.').reduce((o, k) => o[k], O);
const setO = (path, v) => { const ks = path.split('.'), akhir = ks.pop(); ks.reduce((o, k) => o[k], O)[akhir] = v; };

// ---------- state ----------
const S = {
  sumber: new Map(),   // file yang dimuat
  halaman: [],         // urutan halaman: {id, src, idx, rot}
  item: [],            // isian di halaman: tanda tangan, teks, centang
  ttd: new Map(),      // tanda tangan: {id, data, w, h, simpan}
  pilih: new Set(),
  alat: 'atur',
  riwayat: [],
  namaDiubah: false,
  memuat: 0,
  noSumber: 0,
  alatAwal: null,
};
const cariHal = id => S.halaman.find(h => h.id === id);

// ---------- huruf untuk mengukur teks (sama persis dengan yang dipakai di PDF) ----------
const FONT = {};
const siapFont = (async () => {
  const d = await PDFDocument.create();
  FONT.reg = await d.embedFont(StandardFonts.Helvetica);
  FONT.bold = await d.embedFont(StandardFonts.HelveticaBold);
})();
const cacheHuruf = new Map();
function amankan(t) {
  // Huruf standar PDF hanya mengenal huruf Latin (WinAnsi). Huruf lain diganti "?" supaya tidak gagal.
  let o = '';
  for (const ch of String(t).replace(/[\r\n\t]+/g, ' ')) {
    let ok = cacheHuruf.get(ch);
    if (ok === undefined) { try { FONT.reg.encodeText(ch); ok = true; } catch (e) { ok = false; } cacheHuruf.set(ch, ok); }
    o += ok ? ch : '?';
  }
  return o;
}
const lebarTeks = (t, size, bold) => (bold ? FONT.bold : FONT.reg).widthOfTextAtSize(t, size);

// ---------- ukuran dan tata letak halaman ----------
function tataFoto(s, rot) {
  const iw0 = rot % 180 ? s.ih : s.iw, ih0 = rot % 180 ? s.iw : s.ih;
  const m = MARGIN[O.foto.margin] ?? 0;
  let pw, ph;
  if (O.foto.kertas === 'foto') {
    const k = 842 / Math.max(iw0, ih0);
    pw = iw0 * k + 2 * m; ph = ih0 * k + 2 * m;
  } else {
    const [a, b] = KERTAS[O.foto.kertas] || KERTAS.a4;
    const datar = O.foto.arah === 'mendatar' || (O.foto.arah === 'auto' && iw0 > ih0);
    pw = datar ? b : a; ph = datar ? a : b;
  }
  const k = Math.min((pw - 2 * m) / iw0, (ph - 2 * m) / ih0);
  const iw = iw0 * k, ih = ih0 * k;
  return {pw, ph, iw, ih, ix: (pw - iw) / 2, iy: (ph - ih) / 2};
}
function dimensi(h) {
  const s = S.sumber.get(h.src);
  if (s.jenis === 'pdf') { const d = s.dim[h.idx]; return h.rot % 180 ? {w: d.h, h: d.w} : {w: d.w, h: d.h}; }
  const t = tataFoto(s, h.rot);
  return {w: t.pw, h: t.ph};
}
function teksNomor(i, n) {
  const o = O.nomor;
  if (o.lewati && i === 0) return '';
  const no = (o.lewati ? i : i + 1) + (Number(o.mulai) || 0) - 1;
  const total = (o.lewati ? n - 1 : n) + (Number(o.mulai) || 0) - 1;
  return {n: `${no}`, nt: `${no} / ${total}`, hal: `Halaman ${no}`, halt: `Halaman ${no} dari ${total}`, strip: `– ${no} –`}[o.format] || `${no}`;
}
function tataNomor(t, d) {
  const s = Number(O.nomor.ukuran) || 11, tw = lebarTeks(t, s, false), p = O.nomor.posisi;
  const mx = Math.min(40, d.w * 0.07), my = Math.min(28, d.h * 0.045);
  const x = p[1] === 'l' ? mx : p[1] === 'r' ? d.w - mx - tw : (d.w - tw) / 2;
  const y = p[0] === 'a' ? my + s * 0.718 : d.h - my;
  return {x, y, size: s};
}
function tataAir(d) {
  const a = O.air, teks = amankan(a.teks.trim());
  if (!teks) return null;
  const sudut = a.sudut === 'miring' ? 45 : 0, rad = sudut * Math.PI / 180;
  let size = Number(a.ukuran) || 48, tw = lebarTeks(teks, size, true);
  const ux = Math.cos(rad), uy = -Math.sin(rad), vx = Math.sin(rad), vy = Math.cos(rad);
  const titik = [];
  // titik awal tulisan supaya pusat tulisan jatuh di (cx, cy)
  const awal = (cx, cy) => ({x: cx - ux * tw / 2 + vx * size * 0.359, y: cy - uy * tw / 2 + vy * size * 0.359});
  if (a.pola === 'tengah') {
    const maks = (sudut ? Math.min(d.w, d.h) * Math.SQRT2 : d.w) * 0.86;
    if (tw > maks) { size *= maks / tw; tw = maks; }
    titik.push(awal(d.w / 2, d.h / 2));
  } else {
    size = Math.min(size, 40 + size * 0.25);
    tw = lebarTeks(teks, size, true);
    const su = tw + size * 1.8, sv = size * 3.6, R = Math.hypot(d.w, d.h);
    const ni = Math.ceil(R / su) + 1, nj = Math.ceil(R / sv) + 1;
    for (let j = -nj; j <= nj && titik.length < 400; j++) for (let i = -ni; i <= ni; i++) {
      const o = i * su + (j & 1 ? su / 2 : 0);
      const cx = d.w / 2 + ux * o + vx * j * sv, cy = d.h / 2 + uy * o + vy * j * sv;
      if (cx < -tw / 2 || cx > d.w + tw / 2 || cy < -tw / 2 || cy > d.h + tw / 2) continue;
      titik.push(awal(cx, cy));
    }
  }
  return {teks, size, sudut, titik, warna: WARNA_AIR[a.warna] || WARNA_AIR.abu, opasitas: klem(a.opasitas / 100, 0.03, 1)};
}
function kotakItem(it, d) {
  if (it.jenis === 'ttd') {
    const t = S.ttd.get(it.ttd) || {w: 3, h: 1};
    const w = it.w * d.w;
    return {x: it.x * d.w, y: it.y * d.h, w, h: w * t.h / t.w};
  }
  if (it.jenis === 'teks') return {x: it.x * d.w, y: it.y * d.h, w: Math.max(4, lebarTeks(amankan(it.teks), it.ukuran)), h: it.ukuran};
  return {x: it.x * d.w, y: it.y * d.h, w: it.ukuran, h: it.ukuran};
}
function svgItem(it, d) {
  const k = kotakItem(it, d), c = cssWarna(WARNA_TINTA[it.warna] || WARNA_TINTA.hitam);
  if (it.jenis === 'ttd') {
    const t = S.ttd.get(it.ttd);
    return t ? `<image href="${t.data}" x="${f2(k.x)}" y="${f2(k.y)}" width="${f2(k.w)}" height="${f2(k.h)}" preserveAspectRatio="none"/>` : '';
  }
  if (it.jenis === 'teks') return `<text x="${f2(k.x)}" y="${f2(k.y + BASELINE * it.ukuran)}" font-size="${it.ukuran}" fill="${c}" style="white-space:pre">${esc(amankan(it.teks))}</text>`;
  return `<path d="${JALUR[it.jenis]}" transform="translate(${f2(k.x)} ${f2(k.y)}) scale(${f2(it.ukuran / 24)})" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function svgOverlay(h, i, n, d) {
  let s = svgLatar(i, n, d);
  for (const it of S.item) if (it.hal === h.id) s += svgItem(it, d);
  return s;
}
// tanda air dan nomor halaman
function svgLatar(i, n, d) {
  let s = '';
  if (O.air.aktif) {
    const a = tataAir(d);
    if (a) {
      const c = cssWarna(a.warna);
      for (const p of a.titik) s += `<text x="${f2(p.x)}" y="${f2(p.y)}" font-size="${f2(a.size)}" font-weight="700" fill="${c}" fill-opacity="${a.opasitas}"${a.sudut ? ` transform="rotate(${-a.sudut} ${f2(p.x)} ${f2(p.y)})"` : ''} style="white-space:pre">${esc(a.teks)}</text>`;
    }
  }
  if (O.nomor.aktif) {
    const t = amankan(teksNomor(i, n));
    if (t) { const p = tataNomor(t, d); s += `<text x="${f2(p.x)}" y="${f2(p.y)}" font-size="${p.size}" fill="#333" style="white-space:pre">${esc(t)}</text>`; }
  }
  return s;
}

// ---------- membaca file ----------
const RE_OFFICE = /\.(docx|docm|xlsx|xlsm|csv|pptx|pptm)$/i;
const RE_OFFICE_LAMA = /\.(doc|xls|ppt|odt|ods|odp|rtf|pages|numbers|key)$/i;
async function jenisFile(file) {
  const kepala = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const teks = String.fromCharCode(...kepala);
  if (teks.includes('%PDF-')) return 'pdf';
  if (RE_OFFICE.test(file.name)) return 'office';
  if (RE_OFFICE_LAMA.test(file.name)) {
    const ext = file.name.split('.').pop().toLowerCase();
    const baru = {doc: '.docx', rtf: '.docx', odt: '.docx', pages: '.docx', xls: '.xlsx', ods: '.xlsx', numbers: '.xlsx', ppt: '.pptx', odp: '.pptx', key: '.pptx'}[ext];
    throw gagalBaca(`format .${ext} belum didukung. Buka di aplikasinya lalu simpan ulang sebagai ${baru} (File > Save As), lalu coba lagi.`);
  }
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|jfif)$/i.test(file.name)) return 'gambar';
  if (sniffMime(kepala)) return 'gambar';
  return null;
}
function sniffMime(u) {
  if (u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF) return 'image/jpeg';
  if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return 'image/png';
  if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45) return 'image/webp';
  if (u[0] === 0x47 && u[1] === 0x49 && u[2] === 0x46) return 'image/gif';
  return '';
}
function orientasiExif(u8) {
  if (u8[0] !== 0xFF || u8[1] !== 0xD8) return 1;
  let i = 2;
  while (i + 10 < u8.length) {
    if (u8[i] !== 0xFF) return 1;
    const m = u8[i + 1], len = (u8[i + 2] << 8) | u8[i + 3];
    if (m === 0xE1 && u8[i + 4] === 0x45 && u8[i + 5] === 0x78 && u8[i + 6] === 0x69 && u8[i + 7] === 0x66) {
      const t = i + 10, le = u8[t] === 0x49;
      const r16 = o => le ? u8[o] | (u8[o + 1] << 8) : (u8[o] << 8) | u8[o + 1];
      const r32 = o => le ? (u8[o] | (u8[o + 1] << 8) | (u8[o + 2] << 16) | (u8[o + 3] << 24)) >>> 0 : ((u8[o] << 24) | (u8[o + 1] << 16) | (u8[o + 2] << 8) | u8[o + 3]) >>> 0;
      const ifd = t + r32(t + 4);
      if (ifd + 2 > u8.length) return 1;
      const n = r16(ifd);
      for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (e + 10 > u8.length) break; if (r16(e) === 0x112) return r16(e + 8) || 1; }
      return 1;
    }
    if (m === 0xDA || m === 0xD9) return 1;
    i += 2 + len;
  }
  return 1;
}
const gagalBaca = pesan => Object.assign(new Error(pesan), {pesan});
async function muatPdf(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let lib;
  try { lib = await PDFDocument.load(bytes, {updateMetadata: false}); }
  catch (e) {
    if (e.name === 'EncryptedPDFError' || /encrypt/i.test(e.message || '')) throw gagalBaca('PDF ini dikunci (terenkripsi). Buka kuncinya dulu di aplikasi asalnya, lalu coba lagi.');
    throw gagalBaca('PDF rusak atau formatnya tidak didukung.');
  }
  let doc;
  try { doc = await bukaPdfjs(bytes.slice()); }
  catch (e) { throw gagalBaca(e.name === 'PasswordException' ? 'PDF ini dikunci password.' : 'PDF rusak atau formatnya tidak didukung.'); }
  const n = Math.min(doc.numPages, lib.getPageCount());
  if (!n) throw gagalBaca('PDF ini tidak punya halaman.');
  const dim = [];
  for (let i = 1; i <= n; i++) {
    const pg = await doc.getPage(i);
    const vp = pg.getViewport({scale: 1, rotation: pg.rotate});
    dim.push({w: vp.width, h: vp.height});
    if (i % 20 === 0) { perbaruiInfo(`Membaca ${file.name}: halaman ${i} dari ${n}`); await jeda(); }
  }
  const s = {id: idBaru('s'), no: S.noSumber, jenis: 'pdf', nama: file.name, ukuran: file.size, warna: WARNA_FILE[S.noSumber % WARNA_FILE.length], bytes, lib, doc, dim, jumlah: n};
  S.noSumber++;
  S.sumber.set(s.id, s);
  return Array.from({length: n}, (_, i) => ({id: idBaru('h'), src: s.id, idx: i, rot: 0}));
}
// Word, Excel, PowerPoint diubah dulu jadi PDF (modulnya baru dimuat saat dibutuhkan)
let modulOffice = null;
async function muatOffice(file, catatan) {
  const label = /\.(pptx|pptm)$/i.test(file.name) ? 'PowerPoint' : /\.(xlsx|xlsm|csv)$/i.test(file.name) ? 'Excel' : 'Word';
  perbaruiInfo(`Menyiapkan pengubah ${label}…`);
  if (!modulOffice) modulOffice = import('./office.js').catch(e => { modulOffice = null; throw gagalBaca('komponen pengubah gagal dimuat. Periksa koneksi lalu coba lagi.'); });
  const m = await modulOffice;
  let hasil;
  try {
    hasil = await m.keOfficePdf(file, (t, fr) => perbaruiInfo(`${file.name}: ${t}${fr != null ? ` ${Math.round(fr * 100)}%` : ''}`));
  } catch (e) {
    console.warn(e);
    throw gagalBaca(e.pesan || `gagal diubah ke PDF (${e.message || e}).`);
  }
  catatan.push(...hasil.catatan);
  const baru = await muatPdf(new File([hasil.bytes], namaDasar(file.name) + '.pdf', {type: 'application/pdf'}));
  const s = S.sumber.get(baru[0].src);
  s.nama = file.name;
  s.dariOffice = label;
  return baru;
}
async function dekodeGambar(blob) {
  try { return await createImageBitmap(blob, {imageOrientation: 'from-image'}); }
  catch (e) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image(); img.src = url; await img.decode();
      return await createImageBitmap(img);
    } finally { URL.revokeObjectURL(url); }
  }
}
async function muatGambar(file) {
  let bmp;
  try { bmp = await dekodeGambar(file); }
  catch (e) {
    const heic = /\.hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type);
    throw gagalBaca(heic ? 'Format HEIC belum bisa dibaca browser ini. Ubah dulu ke JPG (di iPhone: Pengaturan > Kamera > Format > Paling Kompatibel).' : 'Gambar tidak bisa dibaca.');
  }
  const iw = bmp.width, ih = bmp.height;
  const k = Math.min(1, 520 / Math.max(iw, ih));
  const thumb = document.createElement('canvas');
  thumb.width = Math.max(1, Math.round(iw * k)); thumb.height = Math.max(1, Math.round(ih * k));
  const tx = thumb.getContext('2d');
  tx.imageSmoothingQuality = 'high';
  tx.drawImage(bmp, 0, 0, thumb.width, thumb.height);
  bmp.close?.();
  const kepala = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
  const mime = sniffMime(kepala) || file.type;
  const s = {id: idBaru('s'), no: S.noSumber, jenis: 'gambar', nama: file.name || 'gambar.png', ukuran: file.size, warna: WARNA_FILE[S.noSumber % WARNA_FILE.length],
    file, iw, ih, thumb, mime, orient: mime === 'image/jpeg' ? orientasiExif(kepala) : 1, siap: new Map()};
  S.noSumber++;
  S.sumber.set(s.id, s);
  return [{id: idBaru('h'), src: s.id, idx: 0, rot: 0}];
}
async function tambahFile(daftar) {
  const files = [...(daftar || [])].filter(Boolean);
  if (!files.length) return;
  await siapFont;
  const pertama = !S.halaman.length;
  masukKerja();
  S.memuat += files.length;
  perbaruiInfo();
  const gagal = [], catatanOffice = [];
  let adaPdf = false, sudahCatat = false;
  for (const file of files) {
    try {
      const jenis = await jenisFile(file);
      if (!jenis) throw gagalBaca('bukan PDF atau gambar.');
      const baru = jenis === 'pdf' ? await muatPdf(file) : jenis === 'office' ? await muatOffice(file, catatanOffice) : await muatGambar(file);
      if (jenis !== 'gambar') adaPdf = true;
      if (!sudahCatat) { simpanRiwayat(); sudahCatat = true; }
      S.halaman.push(...baru);
      S.memuat--;
      renderGrid();
    } catch (e) {
      console.warn(file.name, e);
      gagal.push(`${file.name}: ${e.pesan || 'tidak bisa dibaca.'}`);
      S.memuat--;
      perbaruiInfo();
    }
  }
  if (gagal.length) toast(gagal.join(' · '));
  else if (catatanOffice.length) toast(catatanOffice.join(' '));
  if (!S.halaman.length) { keluarKerja(); return; }
  if (pertama) {
    const alat = S.alatAwal || (!adaPdf ? 'foto' : 'atur');
    S.alatAwal = null;
    pilihAlat(alat);
  } else renderGrid();
}

// ---------- grid halaman ----------
const grid = $('#grid');
const kartuTambah = document.createElement('button');
kartuTambah.type = 'button';
kartuTambah.className = 'tambah-kartu';
kartuTambah.innerHTML = `${IKON.plus}<span>Tambah file</span>`;
kartuTambah.addEventListener('click', () => bukaPemilih());

const obs = new IntersectionObserver(es => {
  for (const x of es) { x.target._terlihat = x.isIntersecting; if (x.isIntersecting) minta(x.target); }
}, {rootMargin: '500px 0px'});

function buatKartu(h) {
  const e = document.createElement('div');
  e.className = 'hal';
  e.dataset.id = h.id;
  e.tabIndex = 0;
  e.innerHTML = `<div class="th"><div class="tunggu"><span class="putar"></span></div><canvas style="visibility:hidden"></canvas><svg class="ov" preserveAspectRatio="none"></svg><label class="pilih" title="Pilih"><input type="checkbox" aria-label="Pilih halaman"></label></div>
    <div class="ket"><span class="no"></span><span class="dot"></span><span class="asal"></span></div>
    <div class="aksi-hal"><button type="button" data-aksi="putar-kiri" title="Putar kiri" aria-label="Putar kiri">${IKON.kiri}</button><button type="button" data-aksi="putar-kanan" title="Putar kanan" aria-label="Putar kanan">${IKON.kanan}</button><button type="button" data-aksi="hapus" class="hapus" title="Hapus halaman" aria-label="Hapus halaman">${IKON.hapus}</button></div>`;
  obs.observe(e);
  return e;
}
function perbaruiKartu(e, h, i, n) {
  const s = S.sumber.get(h.src), d = dimensi(h);
  const th = e.firstElementChild;
  const ca = 0.78; // semua kartu sama tinggi, halaman ditaruh di tengah
  th.style.aspectRatio = String(ca);
  // kotak halaman yang terlihat di dalam wadah (lebar wadah = 1)
  const Ch = 1 / ca, sk = Math.min(1 / d.w, Ch / d.h), vw = d.w * sk, vh = d.h * sk;
  const ov = th.querySelector('.ov');
  ov.style.left = (1 - vw) / 2 * 100 + '%';
  ov.style.top = (Ch - vh) / 2 / Ch * 100 + '%';
  ov.style.width = vw * 100 + '%';
  ov.style.height = vh / Ch * 100 + '%';
  ov.setAttribute('viewBox', `0 0 ${f2(d.w)} ${f2(d.h)}`);
  ov.innerHTML = svgOverlay(h, i, n, d);
  const rot = s.jenis === 'pdf' ? h.rot : 0;
  const cv = th.querySelector('canvas');
  cv.style.width = (rot % 180 ? vh : vw) * 100 + '%';
  cv.style.height = 'auto';
  cv.style.transform = `translate(-50%,-50%) rotate(${rot}deg)`;
  e.querySelector('.no').textContent = i + 1;
  e.querySelector('.dot').style.setProperty('--c', s.warna);
  const asal = e.querySelector('.asal');
  asal.textContent = s.nama + (s.jenis === 'pdf' && s.jumlah > 1 ? ` · hal ${h.idx + 1}` : '');
  asal.title = s.nama;
  e.setAttribute('aria-label', `Halaman ${i + 1}, ${s.nama}`);
  const dipilih = S.pilih.has(h.id);
  e.classList.toggle('dipilih', dipilih);
  e.querySelector('.pilih input').checked = dipilih;
  if (e._terlihat) minta(e);
}
function renderGrid() {
  const ids = new Set(S.halaman.map(h => h.id));
  for (const e of [...grid.querySelectorAll('.hal')]) if (!ids.has(e.dataset.id)) { obs.unobserve(e); e.remove(); }
  const ada = new Map([...grid.querySelectorAll('.hal')].map(e => [e.dataset.id, e]));
  const n = S.halaman.length;
  S.halaman.forEach((h, i) => {
    const e = ada.get(h.id) || buatKartu(h);
    const ref = grid.children[i];
    if (ref !== e) grid.insertBefore(e, ref || null);
    perbaruiKartu(e, h, i, n);
  });
  if (grid.lastElementChild !== kartuTambah) grid.append(kartuTambah);
  for (const id of [...S.pilih]) if (!ids.has(id)) S.pilih.delete(id);
  grid.classList.toggle('ada-pilih', S.pilih.size > 0);
  perbaruiInfo();
  perbaruiPilihBar();
  perbaruiPanel();
}
function perbaruiOverlay() {
  const n = S.halaman.length;
  for (const e of grid.querySelectorAll('.hal')) {
    const i = S.halaman.findIndex(h => h.id === e.dataset.id);
    if (i < 0) continue;
    const h = S.halaman[i];
    e.querySelector('.ov').innerHTML = svgOverlay(h, i, n, dimensi(h));
  }
}

// antrean gambar mini
const antre = [];
let jalanThumb = 0;
const kunciThumb = h => {
  const s = S.sumber.get(h.src);
  if (!s) return '';
  return s.jenis === 'pdf' ? 'p' : [h.rot, O.foto.kertas, O.foto.arah, O.foto.margin, O.foto.warna].join('|');
};
function minta(e) {
  const h = cariHal(e.dataset.id);
  if (!h || e._antre || e._kunci === kunciThumb(h)) return;
  e._antre = true;
  antre.push(e);
  pompa();
}
function pompa() {
  while (jalanThumb < 2 && antre.length) {
    const e = antre.shift();
    jalanThumb++;
    gambarThumb(e).catch(err => console.warn('thumb', err)).finally(() => {
      e._antre = false;
      jalanThumb--;
      const h = cariHal(e.dataset.id);
      if (h && e.isConnected && e._terlihat && e._kunci !== kunciThumb(h)) minta(e);
      pompa();
    });
  }
}
async function gambarThumb(e) {
  const h = cariHal(e.dataset.id);
  if (!h || !e.isConnected) return;
  const s = S.sumber.get(h.src), key = kunciThumb(h);
  const lebar = Math.round(Math.min(460, Math.max(120, e.clientWidth) * Math.min(2, window.devicePixelRatio || 1)));
  let cv;
  if (s.jenis === 'pdf') {
    const pg = await s.doc.getPage(h.idx + 1);
    const vp0 = pg.getViewport({scale: 1, rotation: pg.rotate});
    const sk = Math.min(lebar / vp0.width, (lebar * 1.8) / vp0.height);
    const vp = pg.getViewport({scale: sk, rotation: pg.rotate});
    cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.floor(vp.width)); cv.height = Math.max(1, Math.floor(vp.height));
    await pg.render({canvasContext: cv.getContext('2d'), viewport: vp, background: 'rgb(255,255,255)'}).promise;
  } else {
    cv = kanvasFoto(s, h.rot, lebar, s.thumb);
  }
  const lama = e.querySelector('.th canvas');
  if (!lama || !e.isConnected) return;
  cv.style.cssText = lama.style.cssText;
  cv.style.visibility = '';
  lama.replaceWith(cv);
  e.querySelector('.tunggu')?.remove();
  e._kunci = key;
}
// gambar diputar searah jarum jam lalu diskalakan pas ke w x h
function gambarDiputar(img, rot, w, h, latar) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  const c = cv.getContext('2d');
  if (latar) { c.fillStyle = latar; c.fillRect(0, 0, cv.width, cv.height); }
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.translate(cv.width / 2, cv.height / 2);
  c.rotate(rot * Math.PI / 180);
  const dw = rot % 180 ? cv.height : cv.width, dh = rot % 180 ? cv.width : cv.height;
  c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  return cv;
}
// perkecil bertahap supaya hasil tetap halus
function perkecil(img, w, h) {
  let src = img, sw = img.width, sh = img.height;
  while (sw / 2 >= w * 1.05 && sh / 2 >= h * 1.05) {
    const c = document.createElement('canvas');
    c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    if (src !== img && src.close) src.close?.();
    src = c; sw = c.width; sh = c.height;
  }
  return src;
}
function kanvasFoto(s, rot, lebar, img) {
  const t = tataFoto(s, rot), k = lebar / t.pw;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(t.pw * k)); cv.height = Math.max(1, Math.round(t.ph * k));
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
  const w = Math.max(1, Math.round(t.iw * k)), hh = Math.max(1, Math.round(t.ih * k));
  const tmp = gambarDiputar(perkecil(img, rot % 180 ? hh : w, rot % 180 ? w : hh), rot, w, hh, '#fff');
  filterWarna(tmp, O.foto.warna);
  c.drawImage(tmp, Math.round(t.ix * k), Math.round(t.iy * k), w, hh);
  return cv;
}

// ---------- filter warna foto ----------
function maks3(L, w, h) {
  const o = new Float32Array(L.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0;
    for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const v = L[yy * w + xx]; if (v > m) m = v; } }
    o[y * w + x] = m;
  }
  return o;
}
function blur3(L, w, h) {
  const o = new Float32Array(L.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let t = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; t += L[yy * w + xx]; c++; } }
    o[y * w + x] = t / c;
  }
  return o;
}
// Terang tiap piksel dibagi terang kertas di sekitarnya: kertas jadi sekitar 255, bayangan hilang.
function terangRata(cv, p) {
  const w = cv.width, h = cv.height;
  const sw = Math.max(6, Math.round(w / 20)), sh = Math.max(6, Math.round(h / 20));
  const kc = document.createElement('canvas'); kc.width = sw; kc.height = sh;
  const kx = kc.getContext('2d', {willReadFrequently: true});
  kx.imageSmoothingQuality = 'high';
  kx.drawImage(cv, 0, 0, sw, sh);
  const kd = kx.getImageData(0, 0, sw, sh);
  let L = new Float32Array(sw * sh);
  for (let i = 0; i < L.length; i++) L[i] = kd.data[i * 4] * 0.299 + kd.data[i * 4 + 1] * 0.587 + kd.data[i * 4 + 2] * 0.114;
  for (let k = 0; k < 3; k++) L = maks3(L, sw, sh);
  L = blur3(blur3(L, sw, sh), sw, sh);
  for (let i = 0; i < L.length; i++) { kd.data[i * 4] = kd.data[i * 4 + 1] = kd.data[i * 4 + 2] = L[i]; kd.data[i * 4 + 3] = 255; }
  kx.putImageData(kd, 0, 0);
  const bc = document.createElement('canvas'); bc.width = w; bc.height = h;
  const bx = bc.getContext('2d', {willReadFrequently: true});
  bx.imageSmoothingQuality = 'high';
  bx.drawImage(kc, 0, 0, w, h);
  const bg = bx.getImageData(0, 0, w, h).data;
  const v = new Float32Array(w * h);
  for (let i = 0, j = 0; j < v.length; i += 4, j++) v[j] = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) / Math.max(bg[i], 24) * 255;
  return v;
}
function filterWarna(cv, mode) {
  if (mode !== 'abu' && mode !== 'dokumen') return;
  const w = cv.width, h = cv.height;
  const ctx = cv.getContext('2d', {willReadFrequently: true});
  const im = ctx.getImageData(0, 0, w, h), p = im.data;
  if (mode === 'abu') {
    for (let i = 0; i < p.length; i += 4) { const l = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114; p[i] = p[i + 1] = p[i + 2] = l; }
  } else {
    // Scan dokumen: ratakan cahaya, lalu pertegas: tulisan makin hitam, kertas jadi putih.
    const v = terangRata(cv, p);
    for (let i = 0, j = 0; j < v.length; i += 4, j++) {
      let x = (v[j] - 95) * 255 / 135;
      x = x < 0 ? 0 : x > 255 ? 255 : x;
      p[i] = p[i + 1] = p[i + 2] = x;
    }
  }
  ctx.putImageData(im, 0, 0);
}

// ---------- info, pilihan, riwayat ----------
function ukuranAsal(list) {
  return [...new Set(list.map(h => h.src))].reduce((a, id) => a + (S.sumber.get(id)?.ukuran || 0), 0);
}
function perbaruiInfo(pesan) {
  const el = $('#info');
  if (S.memuat) el.innerHTML = `<span class="memuat"><span class="putar"></span>${esc(pesan || `Membaca ${S.memuat} file…`)}</span>`;
  else {
    const n = new Set(S.halaman.map(h => h.src)).size;
    el.innerHTML = `${n} file · ${S.halaman.length} halaman <small>· ${ukuran(ukuranAsal(S.halaman))}</small>`;
  }
  $('#urungkan').disabled = !S.riwayat.length;
  const kosong = !S.halaman.length || S.memuat > 0;
  $('#jalan').disabled = kosong;
  $('#jalanHp').disabled = kosong;
}
function perbaruiPilihBar() {
  const n = S.pilih.size;
  $('#pilihbar').hidden = !n;
  $('#pilihInfo').textContent = `${n} halaman dipilih`;
  $('#pilihSemua').textContent = n && n === S.halaman.length ? 'Batal pilih' : 'Pilih semua';
  grid.classList.toggle('ada-pilih', n > 0);
}
function setPilih(id, ya) {
  if (ya) S.pilih.add(id); else S.pilih.delete(id);
  const e = grid.querySelector(`.hal[data-id="${id}"]`);
  if (e) { e.classList.toggle('dipilih', ya); e.querySelector('.pilih input').checked = ya; }
  perbaruiPilihBar();
  perbaruiPanel();
}
function pilihSemua(ya) {
  S.pilih = new Set(ya ? S.halaman.map(h => h.id) : []);
  for (const e of grid.querySelectorAll('.hal')) { const p = S.pilih.has(e.dataset.id); e.classList.toggle('dipilih', p); e.querySelector('.pilih input').checked = p; }
  perbaruiPilihBar();
  perbaruiPanel();
}
const terpilih = () => S.halaman.filter(h => S.pilih.has(h.id));
function simpanRiwayat() {
  S.riwayat.push(JSON.stringify({h: S.halaman, i: S.item}));
  if (S.riwayat.length > 60) S.riwayat.shift();
  $('#urungkan').disabled = false;
}
function urungkan() {
  const r = S.riwayat.pop();
  if (!r) return;
  const o = JSON.parse(r);
  S.halaman = o.h; S.item = o.i;
  if (!S.halaman.length) { keluarKerja(); return; }
  masukKerja();
  renderGrid();
  if ($('#dlgLihat').open) { L.i = Math.min(L.i, S.halaman.length - 1); gambarLihat(); }
  toast('Diurungkan');
}

// ---------- putar, hapus, geser ----------
function putarItem(h, arah, a, b) {
  for (const it of S.item) {
    if (it.hal !== h.id) continue;
    const k = kotakItem(it, a);
    const cx = (k.x + k.w / 2) / a.w, cy = (k.y + k.h / 2) / a.h;
    const nx = arah > 0 ? 1 - cy : cy, ny = arah > 0 ? cx : 1 - cx;
    if (it.jenis === 'ttd') it.w = Math.min(1, k.w / b.w);
    const k2 = kotakItem({...it, x: 0, y: 0}, b);
    it.x = klem(nx - k2.w / 2 / b.w, 0, Math.max(0, 1 - k2.w / b.w));
    it.y = klem(ny - k2.h / 2 / b.h, 0, Math.max(0, 1 - k2.h / b.h));
  }
}
function putarHal(ids, arah) {
  if (!ids.length) return;
  simpanRiwayat();
  for (const id of ids) {
    const h = cariHal(id);
    if (!h) continue;
    const a = dimensi(h);
    h.rot = (h.rot + arah + 360) % 360;
    putarItem(h, arah, a, dimensi(h));
  }
  renderGrid();
}
function hapusHal(ids) {
  if (!ids.length) return;
  simpanRiwayat();
  const set = new Set(ids);
  S.halaman = S.halaman.filter(h => !set.has(h.id));
  ids.forEach(id => S.pilih.delete(id));
  const undo = {label: 'Urungkan', fn: urungkan};
  if (!S.halaman.length) { keluarKerja(); toast('Semua halaman dihapus', undo); return; }
  renderGrid();
  toast(ids.length === 1 ? 'Halaman dihapus' : `${ids.length} halaman dihapus`, undo);
}
function geser(i, d) {
  const j = i + d;
  if (j < 0 || j >= S.halaman.length) return;
  simpanRiwayat();
  const [h] = S.halaman.splice(i, 1);
  S.halaman.splice(j, 0, h);
  renderGrid();
  grid.children[j]?.focus();
}
function urutkan(cara) {
  simpanRiwayat();
  const s = id => S.sumber.get(id);
  if (cara === 'nama') S.halaman.sort((a, b) => kol.compare(s(a.src).nama, s(b.src).nama) || s(a.src).no - s(b.src).no || a.idx - b.idx);
  else if (cara === 'asli') S.halaman.sort((a, b) => s(a.src).no - s(b.src).no || a.idx - b.idx);
  else S.halaman.reverse();
  renderGrid();
}
function hapusFile(id) {
  simpanRiwayat();
  const s = S.sumber.get(id);
  S.halaman = S.halaman.filter(h => h.src !== id);
  const undo = {label: 'Urungkan', fn: urungkan};
  if (!S.halaman.length) { keluarKerja(); toast(`${s.nama} dihapus`, undo); return; }
  renderGrid();
  toast(`${s.nama} dihapus`, undo);
}

// klik, centang, keyboard di grid
let abaikanKlik = false;
grid.addEventListener('click', e => {
  if (abaikanKlik) return;
  const kartu = e.target.closest('.hal');
  if (!kartu) return;
  const id = kartu.dataset.id;
  const b = e.target.closest('[data-aksi]');
  if (b) {
    const a = b.dataset.aksi;
    if (a === 'putar-kiri') putarHal([id], -90);
    else if (a === 'putar-kanan') putarHal([id], 90);
    else if (a === 'hapus') hapusHal([id]);
    return;
  }
  if (e.target.closest('.pilih')) return;
  if (e.shiftKey || e.ctrlKey || e.metaKey || S.pilih.size) { setPilih(id, !S.pilih.has(id)); return; }
  bukaLihat(S.halaman.findIndex(h => h.id === id));
});
grid.addEventListener('change', e => {
  if (e.target.matches('.pilih input')) setPilih(e.target.closest('.hal').dataset.id, e.target.checked);
});
grid.addEventListener('keydown', e => {
  const kartu = e.target.closest('.hal');
  if (!kartu || e.target !== kartu) return;
  const id = kartu.dataset.id, i = S.halaman.findIndex(h => h.id === id);
  const kiri = e.key === 'ArrowLeft', kanan = e.key === 'ArrowRight';
  if (e.key === 'Enter') { e.preventDefault(); bukaLihat(i); }
  else if (e.key === ' ') { e.preventDefault(); setPilih(id, !S.pilih.has(id)); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); hapusHal(S.pilih.size ? [...S.pilih] : [id]); }
  else if ((kiri || kanan) && (e.altKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); geser(i, kiri ? -1 : 1); }
  else if (kiri || kanan) { e.preventDefault(); const t = grid.children[i + (kiri ? -1 : 1)]; if (t?.classList.contains('hal')) t.focus(); }
  else if (e.key === 'r' || e.key === 'R') putarHal([id], e.shiftKey ? -90 : 90);
});

// seret untuk mengurutkan (mouse: langsung geser, layar sentuh: tekan lama)
let seret = null;
grid.addEventListener('pointerdown', e => {
  const kartu = e.target.closest('.hal');
  if (!kartu || e.button > 0 || e.target.closest('button, .pilih')) return;
  seret = {kartu, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, mulai: false, pid: e.pointerId, tipe: e.pointerType};
  if (e.pointerType !== 'mouse') seret.timer = setTimeout(() => { if (seret && !seret.mulai) mulaiSeret(); }, 320);
});
window.addEventListener('pointermove', e => {
  if (!seret || e.pointerId !== seret.pid) return;
  seret.x = e.clientX; seret.y = e.clientY;
  if (!seret.mulai) {
    const jarak = Math.hypot(e.clientX - seret.x0, e.clientY - seret.y0);
    if (seret.tipe === 'mouse') { if (jarak > 6) mulaiSeret(); }
    else if (jarak > 10) { clearTimeout(seret.timer); seret = null; }
    return;
  }
  e.preventDefault();
  gerakSeret();
}, {passive: false});
function selesaiPointer(e) {
  if (!seret || (e && e.pointerId !== seret.pid)) return;
  clearTimeout(seret.timer);
  if (seret.mulai) akhiriSeret();
  seret = null;
}
window.addEventListener('pointerup', selesaiPointer);
window.addEventListener('pointercancel', selesaiPointer);
grid.addEventListener('touchmove', e => { if (seret?.mulai) e.preventDefault(); }, {passive: false});
grid.addEventListener('contextmenu', e => { if (e.target.closest('.hal') && (seret || matchMedia('(hover: none)').matches)) e.preventDefault(); });
function mulaiSeret() {
  seret.mulai = true;
  abaikanKlik = true;
  seret.urutAwal = S.halaman.map(h => h.id).join();
  seret.kartu.classList.add('diangkat');
  document.body.classList.add('menyeret');
  const g = document.createElement('div');
  g.className = 'hantu';
  const sc = seret.kartu.querySelector('.th canvas'), h = cariHal(seret.kartu.dataset.id);
  if (sc && sc.width > 1 && h) {
    const rot = S.sumber.get(h.src).jenis === 'pdf' ? h.rot : 0;
    g.append(gambarDiputar(sc, rot, rot % 180 ? sc.height : sc.width, rot % 180 ? sc.width : sc.height, '#fff'));
  }
  document.body.append(g);
  seret.hantu = g;
  navigator.vibrate?.(12);
  gerakSeret();
  gulirOtomatis();
}
function gerakSeret() {
  const {x, y, hantu, kartu} = seret;
  hantu.style.left = x - 60 + 'px';
  hantu.style.top = y - 50 + 'px';
  const el = document.elementFromPoint(x, y);
  const t = el?.closest?.('.hal');
  if (t && t !== kartu && t.parentNode === grid) {
    const r = t.getBoundingClientRect();
    const ref = x < r.left + r.width / 2 ? t : t.nextSibling;
    if (ref !== kartu && kartu.nextSibling !== ref) grid.insertBefore(kartu, ref);
  } else if (el?.closest?.('.tambah-kartu') && kartu.nextSibling !== kartuTambah) grid.insertBefore(kartu, kartuTambah);
}
function gulirOtomatis() {
  if (!seret?.mulai) return;
  const bawah = window.innerHeight - (window.innerWidth <= 960 ? 90 : 0);
  let dy = 0;
  if (seret.y < 90) dy = -Math.ceil((90 - seret.y) / 5);
  else if (seret.y > bawah - 90) dy = Math.ceil((seret.y - (bawah - 90)) / 5);
  if (dy) { window.scrollBy(0, dy); gerakSeret(); }
  requestAnimationFrame(gulirOtomatis);
}
function akhiriSeret() {
  const {kartu, hantu, urutAwal} = seret;
  kartu.classList.remove('diangkat');
  hantu?.remove();
  document.body.classList.remove('menyeret');
  seret.mulai = false;
  const ids = [...grid.querySelectorAll('.hal')].map(e => e.dataset.id);
  if (ids.join() !== urutAwal) {
    simpanRiwayat();
    const peta = new Map(S.halaman.map(h => [h.id, h]));
    S.halaman = ids.map(id => peta.get(id));
    renderGrid();
  }
  setTimeout(() => { abaikanKlik = false; }, 60);
}

// ---------- alat dan panel ----------
const ALAT = {
  atur: 'Simpan PDF', foto: 'Buat PDF', kompres: 'Kompres PDF', pisah: 'Pisah PDF', gambar: 'Ubah jadi gambar',
  ttd: 'Simpan PDF', air: 'Simpan PDF', nomor: 'Simpan PDF', teks: 'Ambil teks',
};
const adaFoto = () => S.halaman.some(h => S.sumber.get(h.src)?.jenis === 'gambar');
function pilihAlat(a) {
  if (!ALAT[a]) a = 'atur';
  if (a === 'foto' && !adaFoto()) a = 'atur';
  S.alat = a;
  document.body.dataset.alat = a;
  if (a === 'nomor' && !S.pernahNomor) { S.pernahNomor = true; O.nomor.aktif = true; }
  if (a === 'air' && !S.pernahAir) { S.pernahAir = true; O.air.aktif = true; }
  $$('#tabs .tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.alat === a)));
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== a; });
  if (!S.namaDiubah) $('#namaFile').value = namaUsulan();
  sinkronKontrol();
  perbaruiPanel();
  perbaruiOverlay();
  const tab = $(`#tabs .tab[data-alat="${a}"]`);
  if (tab) { const w = tab.parentElement; w.scrollTo({left: tab.offsetLeft - w.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth'}); }
}
function namaDasarKerja() {
  const src = [...new Set(S.halaman.map(h => h.src))].map(id => S.sumber.get(id));
  if (src.length === 1) return namaDasar(src[0].nama);
  if (src.length && src.every(s => s.jenis === 'gambar')) return 'foto';
  return 'gabungan';
}
function namaUsulan() {
  const b = namaDasarKerja();
  const src = [...new Set(S.halaman.map(h => h.src))].map(id => S.sumber.get(id));
  const semuaFoto = src.length > 0 && src.every(s => s.jenis === 'gambar');
  const akhiran = {
    atur: semuaFoto || src.length > 1 || src[0]?.dariOffice ? '' : '-diatur', foto: '', kompres: '-kecil', pisah: O.pisah.mode === 'pilih' ? '-terpilih' : '',
    gambar: '', ttd: '-ditandatangani', air: '-tanda-air', nomor: '-bernomor', teks: '',
  }[S.alat] ?? '';
  return b + akhiran;
}
const namaFileHasil = () => namaDasar($('#namaFile').value.trim() || namaUsulan());
function sinkronKontrol() {
  $$('[data-set]').forEach(g => {
    const v = String(ambilO(g.dataset.set));
    g.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  });
  $$('[data-o]').forEach(el => {
    if (el === document.activeElement && el.type !== 'checkbox' && el.type !== 'range') return;
    const v = ambilO(el.dataset.o);
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
  });
}
function setelahUbah(path) {
  sinkronKontrol();
  if (path.startsWith('foto.')) renderGrid();
  else if (path.startsWith('nomor.') || path.startsWith('air.')) { perbaruiOverlay(); perbaruiPanel(); }
  else perbaruiPanel();
  if (path === 'pisah.mode' && !S.namaDiubah) $('#namaFile').value = namaUsulan();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set] [data-v]');
  if (!b) return;
  const path = b.closest('[data-set]').dataset.set;
  const v = typeof ambilO(path) === 'number' ? Number(b.dataset.v) : b.dataset.v;
  setO(path, v);
  simpanO();
  setelahUbah(path);
});
function dariInput(e) {
  const el = e.target.closest?.('[data-o]');
  if (!el) return;
  const path = el.dataset.o, lama = ambilO(path);
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (typeof lama === 'number') { v = Number(String(v).replace(',', '.')); if (!isFinite(v)) return; }
  if (v === lama) return;
  setO(path, v);
  simpanO();
  setelahUbah(path);
}
document.addEventListener('input', dariInput);
document.addEventListener('change', dariInput);

function ringkasRentang(idx) {
  const a = [...idx].sort((x, y) => x - y), o = [];
  for (let i = 0; i < a.length; i++) {
    let j = i;
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
    o.push(j > i ? `${a[i] + 1}-${a[j] + 1}` : `${a[i] + 1}`);
    i = j;
  }
  return o.join(', ');
}
function parseRentang(str, n) {
  const grup = [];
  for (const bag of String(str).split(/[,;]+/)) {
    const t = bag.trim().replace(/\s+/g, '');
    if (!t) continue;
    const m = t.match(/^(\d*)(?:[-–—](\d*))?$/);
    if (!m || (m[1] === '' && m[2] === undefined) || (m[1] === '' && m[2] === '')) return {galat: `"${bag.trim()}" tidak dikenali. Tulis seperti 1-3, 5, 8-.`};
    let a, b;
    if (m[2] === undefined) a = b = +m[1];
    else { a = m[1] === '' ? 1 : +m[1]; b = m[2] === '' ? n : +m[2]; }
    const salah = [a, b].find(x => x < 1 || x > n);
    if (salah !== undefined) return {galat: `Halaman ${salah} tidak ada. Dokumen ini punya ${n} halaman.`};
    const g = [];
    if (a <= b) for (let i = a; i <= b; i++) g.push(i - 1); else for (let i = a; i >= b; i--) g.push(i - 1);
    grup.push(g);
  }
  return {grup};
}
function grupPisah() {
  const n = S.halaman.length, o = O.pisah;
  if (o.mode === 'tiap') return {grup: S.halaman.map((_, i) => [i])};
  if (o.mode === 'n') {
    const k = Math.max(1, Math.floor(o.n) || 1), g = [];
    for (let i = 0; i < n; i += k) g.push(Array.from({length: Math.min(k, n - i)}, (_, j) => i + j));
    return {grup: g};
  }
  const r = parseRentang(o.rentang, n);
  if (r.galat) return r;
  if (!r.grup.length) return {galat: 'Tulis nomor halaman yang mau diambil, misalnya 1-3, 5. Atau centang halamannya lalu tekan tombol di bawah.'};
  return {grup: o.mode === 'pilih' ? [r.grup.flat()] : r.grup};
}
function labelGrup(g) {
  if (g.length === 1) return `hal ${g[0] + 1}`;
  const urut = g.every((v, i) => !i || v === g[i - 1] + 1);
  return urut ? `hal ${g[0] + 1}–${g[g.length - 1] + 1}` : `${g.length} halaman`;
}
const ukuranTarget = kb => kb >= 1000 && kb % 100 === 0 ? nf1.format(kb / 1000) + ' MB' : nf1.format(kb) + ' KB';
const HINT = {
  kualitas: {asli: 'Foto dimasukkan apa adanya. Paling tajam, tapi file bisa besar.', seimbang: 'Sekitar 200 dpi. Tetap tajam untuk dibaca dan dicetak, ukuran jauh lebih kecil.', hemat: 'Sekitar 130 dpi. Paling ringan, cocok untuk formulir online dan chat.'},
  warna: {asli: 'Warna sesuai foto.', abu: 'Hitam putih, ukuran sedikit lebih kecil.', dokumen: 'Kertas jadi putih bersih dan tulisan lebih tegas. Cocok untuk foto surat, formulir, atau catatan.'},
  format: {jpg: 'Ukuran kecil, cocok untuk dikirim lewat chat.', png: 'Lebih tajam untuk teks dan garis, ukuran lebih besar.'},
};
function perbaruiPanel() {
  const a = S.alat, foto = adaFoto();
  // tab
  $('#tabs .tab[data-alat="foto"]').hidden = !foto;
  if (a === 'foto' && !foto) { pilihAlat('atur'); return; }
  const adaItem = S.item.some(it => S.halaman.some(h => h.id === it.hal));
  const titik = {nomor: O.nomor.aktif, air: O.air.aktif && !!O.air.teks.trim(), ttd: adaItem};
  $$('#tabs .tab').forEach(t => {
    const on = !!titik[t.dataset.alat];
    let d = t.querySelector('.titik');
    if (on && !d) { d = document.createElement('span'); d.className = 'titik'; d.title = 'Aktif'; t.append(d); }
    if (!on && d) d.remove();
  });
  $('#jalan').textContent = ALAT[a];
  $('#jalanHp').textContent = ALAT[a];
  if (!S.namaDiubah && document.activeElement !== $('#namaFile')) $('#namaFile').value = namaUsulan();
  let ext = '.pdf';
  if (a === 'teks') ext = '.txt';
  if (a === 'pisah') { const g = grupPisah(); ext = !g.galat && g.grup.length === 1 ? '.pdf' : '.zip'; }
  const nGambar = O.gambar.halaman === 'pilih' && S.pilih.size ? S.pilih.size : S.halaman.length;
  if (a === 'gambar') ext = nGambar === 1 ? '.' + O.gambar.format : '.zip';
  $('#namaExt').textContent = ext;

  if (a === 'atur') {
    const src = [...new Set(S.halaman.map(h => h.src))].map(id => S.sumber.get(id));
    $('#daftarBerkas').innerHTML = src.map(s => {
      const n = S.halaman.filter(h => h.src === s.id).length;
      const ket = s.jenis === 'pdf' ? `${s.dariOffice ? s.dariOffice + ' · ' : ''}${n}${n !== s.jumlah ? ` dari ${s.jumlah}` : ''} halaman` : `foto ${s.iw}×${s.ih}`;
      return `<li><span class="dot" style="--c:${s.warna}"></span><span class="nm"><b title="${esc(s.nama)}">${esc(s.nama)}</b><small>${ket} · ${ukuran(s.ukuran)}</small></span><button type="button" data-hapus-file="${s.id}" aria-label="Hapus ${esc(s.nama)}" title="Hapus file ini">${IKON.x}</button></li>`;
    }).join('');
    const k = S.halaman.filter(h => S.sumber.get(h.src).jenis === 'gambar').length;
    $('#aturFoto').hidden = !k;
    if (k) $('#aturFoto').innerHTML = `Ada ${k} halaman foto. Ukuran kertas, margin, dan kualitasnya diatur di tab <b>JPG/PNG ke PDF</b>. <button class="btn kecil" type="button" data-ke-alat="foto" style="margin-top:8px">Atur foto</button>`;
  }
  if (a === 'foto') {
    $('#hintKualitas').textContent = HINT.kualitas[O.foto.kualitas] || '';
    $('#hintWarna').textContent = HINT.warna[O.foto.warna] || '';
    $('#fArah').classList.toggle('mati', O.foto.kertas === 'foto');
  }
  if (a === 'kompres') {
    const asal = ukuranAsal(S.halaman), t = O.kompres.mode === 'target';
    $('#kompresUkuran').textContent = `Ukuran sekarang ${ukuran(asal)}.` + (t && asal <= O.kompres.target * 1000 ? ' Sudah di bawah target.' : '');
    $('#kTarget').hidden = !t;
    $('#kTingkat').hidden = t;
    const lain = $('#targetLain').value.trim() !== '';
    $$('#chipTarget .chip').forEach(c => c.setAttribute('aria-pressed', String(!lain && Number(c.dataset.target) === O.kompres.target)));
  }
  if (a === 'pisah') {
    const m = O.pisah.mode;
    $('#fRentang').hidden = m !== 'pilih' && m !== 'rentang';
    $('#fN').hidden = m !== 'n';
    const g = grupPisah(), box = $('#pisahHasil');
    if (g.galat) { box.className = 'kotak warn'; box.textContent = g.galat; }
    else {
      box.className = 'kotak';
      const tampil = g.grup.slice(0, 14).map((x, i) => `<span>${g.grup.length > 1 ? `File ${i + 1}: ` : ''}${labelGrup(x)}</span>`).join('');
      box.innerHTML = `<b>Hasil: ${g.grup.length} file PDF${g.grup.length > 1 ? ' dalam ZIP' : ''}</b><div class="grup">${tampil}${g.grup.length > 14 ? `<span>+${g.grup.length - 14} lainnya</span>` : ''}</div>`;
    }
  }
  if (a === 'gambar') {
    $('#hintFormat').textContent = HINT.format[O.gambar.format];
    const gp = $('#gambarPilih');
    gp.textContent = S.pilih.size ? `Yang dicentang (${S.pilih.size})` : 'Yang dicentang';
    gp.disabled = !S.pilih.size;
    const fmt = O.gambar.format.toUpperCase();
    $('#gambarInfo').innerHTML = `<b>${nGambar} gambar ${fmt}</b>${nGambar > 1 ? ', dikemas dalam ZIP' : ''}.` + (O.gambar.halaman === 'pilih' && !S.pilih.size ? ' Belum ada halaman yang dicentang, jadi semua halaman diubah.' : '');
  }
  if (a === 'ttd') {
    const dipakai = new Set(S.item.map(it => it.ttd));
    const daftar = [...S.ttd.values()].filter(t => t.simpan || dipakai.has(t.id));
    $('#ttdList').innerHTML = daftar.map(t => `<div class="t"><img src="${t.data}" alt="Tanda tangan"><button type="button" data-hapus-ttd="${t.id}" aria-label="Hapus tanda tangan" title="Hapus dari daftar">${IKON.x}</button></div>`).join('');
    const items = S.item.filter(it => S.halaman.some(h => h.id === it.hal));
    $('#itemWrap').hidden = !items.length;
    const nama = {ttd: 'Tanda tangan', centang: 'Centang', silang: 'Silang'};
    $('#itemList').innerHTML = items.map(it => {
      const i = S.halaman.findIndex(h => h.id === it.hal);
      return `<li><span>Hal ${i + 1} · ${it.jenis === 'teks' ? `"${esc(it.teks)}"` : nama[it.jenis]}</span><button class="btn kecil" type="button" data-lihat-item="${it.id}">Lihat</button><button class="btn kecil polos" type="button" data-hapus-item="${it.id}" aria-label="Hapus">${IKON.x}</button></li>`;
    }).join('');
  }
  if (a === 'air') {
    $('#airIsi').classList.toggle('mati', !O.air.aktif);
    $('#oAirUkuran').textContent = O.air.ukuran + ' pt';
    $('#oAirOpasitas').textContent = O.air.opasitas + '%';
  }
  if (a === 'nomor') {
    $('#nomorIsi').classList.toggle('mati', !O.nomor.aktif);
    $('#oNomorUkuran').textContent = O.nomor.ukuran + ' pt';
  }
}

// tombol di panel dan bilah pilihan
document.addEventListener('click', e => {
  const t = e.target.closest('[data-aksi], [data-hapus-file], [data-ke-alat], [data-hapus-ttd], [data-hapus-item], [data-lihat-item], [data-target], [data-air], [data-mulai]');
  if (!t || grid.contains(t)) return;
  if (t.dataset.hapusFile) return hapusFile(t.dataset.hapusFile);
  if (t.dataset.keAlat) return pilihAlat(t.dataset.keAlat);
  if (t.dataset.hapusTtd) { const x = S.ttd.get(t.dataset.hapusTtd); if (x) { x.simpan = false; simpanTtd(); perbaruiPanel(); toast('Tanda tangan dihapus dari daftar'); } return; }
  if (t.dataset.hapusItem) { hapusItem(t.dataset.hapusItem); return; }
  if (t.dataset.lihatItem) { const it = S.item.find(x => x.id === t.dataset.lihatItem); if (it) { L.pilih = it.id; bukaLihat(S.halaman.findIndex(h => h.id === it.hal), true); } return; }
  if (t.dataset.target) { O.kompres.target = Number(t.dataset.target); $('#targetLain').value = ''; simpanO(); perbaruiPanel(); return; }
  if (t.dataset.air) {
    const tgl = new Date();
    O.air.teks = t.dataset.air === 'ktp' ? `Hanya untuk keperluan pendaftaran, ${String(tgl.getDate()).padStart(2, '0')}/${String(tgl.getMonth() + 1).padStart(2, '0')}/${tgl.getFullYear()}` : t.dataset.air;
    O.air.aktif = true;
    if (t.dataset.air === 'ktp') { O.air.pola = 'ulang'; O.air.sudut = 'miring'; }
    simpanO(); setelahUbah('air.teks');
    if (t.dataset.air === 'ktp') { const i = $('#airTeks'); i.focus(); i.setSelectionRange(22, 33); }
    return;
  }
  if (t.dataset.mulai) {
    S.alatAwal = t.dataset.mulai;
    if (t.dataset.format) { O.gambar.format = t.dataset.format; simpanO(); }
    bukaPemilih(t.dataset.terima);
    return;
  }
  const a = t.dataset.aksi;
  if (a === 'urut-nama') urutkan('nama');
  else if (a === 'urut-balik') urutkan('balik');
  else if (a === 'urut-asli') urutkan('asli');
  else if (a === 'putar-semua-kiri') putarHal(S.halaman.map(h => h.id), -90);
  else if (a === 'putar-semua-kanan') putarHal(S.halaman.map(h => h.id), 90);
  else if (a === 'putar-kiri-pilih') putarHal([...S.pilih], -90);
  else if (a === 'putar-kanan-pilih') putarHal([...S.pilih], 90);
  else if (a === 'hapus-pilih') hapusHal([...S.pilih]);
  else if (a === 'batal-pilih') pilihSemua(false);
  else if (a === 'ekstrak-pilih') {
    const list = terpilih();
    if (list.length) proses('Membuat PDF dari halaman terpilih', lapor => kerjaSimpan(lapor, list, namaDasarKerja() + '-terpilih'));
  }
});
$('#targetLain').addEventListener('input', () => {
  const v = Number($('#targetLain').value.replace(',', '.'));
  if (v > 0) { O.kompres.target = Math.max(10, Math.round(v * Number($('#targetSatuan').value))); simpanO(); }
  perbaruiPanel();
});
$('#targetSatuan').addEventListener('change', () => $('#targetLain').dispatchEvent(new Event('input')));
$('#pakaiPilihan').addEventListener('click', () => {
  if (!S.pilih.size) { toast('Centang dulu halaman yang mau diambil.'); return; }
  const idx = S.halaman.map((h, i) => S.pilih.has(h.id) ? i : -1).filter(i => i >= 0);
  O.pisah.rentang = O.pisah.mode === 'rentang' ? idx.map(i => i + 1).join(', ') : ringkasRentang(idx);
  simpanO(); setelahUbah('pisah.rentang');
});
$('#namaFile').addEventListener('input', e => { S.namaDiubah = e.target.value.trim() !== ''; });
$('#tabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) pilihAlat(t.dataset.alat); });
$('#pilihSemua').addEventListener('click', () => pilihSemua(!(S.pilih.size && S.pilih.size === S.halaman.length)));
$('#urungkan').addEventListener('click', urungkan);

// ---------- masuk dan keluar ruang kerja ----------
function masukKerja() {
  $('#awal').hidden = true;
  $('#kerja').hidden = false;
  $('#aksibar').hidden = false;
  $('#tambah').hidden = false;
  $('#ulang').hidden = false;
  document.body.classList.add('kerja');
}
function keluarKerja() {
  $('#awal').hidden = false;
  $('#kerja').hidden = true;
  $('#aksibar').hidden = true;
  $('#tambah').hidden = true;
  $('#ulang').hidden = !S.riwayat.length;
  document.body.classList.remove('kerja');
}
function mulaiUlang() {
  for (const s of S.sumber.values()) tutupPdfjs(s.doc);
  S.sumber.clear();
  S.halaman = []; S.item = []; S.pilih.clear(); S.riwayat = [];
  S.namaDiubah = false; S.pernahNomor = S.pernahAir = false;
  O.nomor.aktif = O.air.aktif = false;
  for (const e of [...grid.querySelectorAll('.hal')]) { obs.unobserve(e); e.remove(); }
  $('#namaFile').value = '';
  keluarKerja();
  $('#ulang').hidden = true;
  sinkronKontrol();
  window.scrollTo({top: 0});
}
const TERIMA_SEMUA = 'application/pdf,.pdf,image/*,.docx,.docm,.xlsx,.xlsm,.csv,.pptx,.pptm';
function bukaPemilih(terima) {
  const inp = $('#pilihFile');
  inp.accept = {
    gambar: 'image/*', pdf: 'application/pdf,.pdf',
    word: '.docx,.docm,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    excel: '.xlsx,.xlsm,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv',
    ppt: '.pptx,.pptm,application/vnd.openxmlformats-officedocument.presentationml.presentation',
  }[terima] || TERIMA_SEMUA;
  inp.value = '';
  inp.click();
}

// ---------- menyusun PDF ----------
const keBlob = (cv, type, q) => new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(gagalBaca('Browser kehabisan memori saat membuat gambar. Coba kurangi jumlah atau resolusi.')), type, q));
const keBytes = async b => new Uint8Array(await b.arrayBuffer());
const dataUrlKeBytes = u => Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0));
function cekBatal() { if (S.batal) throw BATAL; }

async function siapkanFoto(s, rot, t) {
  const fo = O.foto;
  const key = [rot, fo.kualitas, fo.warna, Math.round(t.iw), Math.round(t.ih)].join('|');
  if (s.siap.has(key)) return s.siap.get(key);
  let hasil;
  const bisaAsli = fo.kualitas === 'asli' && fo.warna === 'asli' && rot === 0 && ((s.mime === 'image/jpeg' && s.orient === 1) || s.mime === 'image/png');
  if (bisaAsli) hasil = {bytes: new Uint8Array(await s.file.arrayBuffer()), jenis: s.mime === 'image/png' ? 'png' : 'jpg'};
  else {
    const dpi = {asli: 0, seimbang: 200, hemat: 130}[fo.kualitas] ?? 200;
    const iw0 = rot % 180 ? s.ih : s.iw, ih0 = rot % 180 ? s.iw : s.ih;
    let k = dpi ? Math.min(1, (t.iw / 72 * dpi) / iw0) : 1;
    k = Math.min(k, Math.sqrt(16e6 / (iw0 * ih0)), 8000 / Math.max(iw0, ih0));
    const w = Math.max(1, Math.round(iw0 * k)), h = Math.max(1, Math.round(ih0 * k));
    const bmp = await dekodeGambar(s.file);
    const kecil = perkecil(bmp, rot % 180 ? h : w, rot % 180 ? w : h);
    const png = s.mime === 'image/png' || s.mime === 'image/gif';
    const q = {asli: 0.92, seimbang: 0.85, hemat: 0.72}[fo.kualitas] ?? 0.85;
    const putih = gambarDiputar(kecil, rot, w, h, '#fff');
    filterWarna(putih, fo.warna);
    const jpg = await keBytes(await keBlob(putih, 'image/jpeg', q));
    hasil = {bytes: jpg, jenis: 'jpg', kecil: k < 0.97};
    if (png && fo.warna === 'asli') {
      // PNG (misalnya screenshot) sering lebih kecil dan lebih tajam kalau tetap PNG
      const alfa = gambarDiputar(kecil, rot, w, h, null);
      const pb = await keBytes(await keBlob(alfa, 'image/png'));
      if (fo.kualitas === 'asli' || pb.length < jpg.length * 1.15) hasil = {bytes: pb, jenis: 'png', kecil: k < 0.97};
    }
    bmp.close?.();
  }
  s.siap.set(key, hasil);
  return hasil;
}
// koordinat tampilan (pt, dari kiri atas halaman yang terlihat) ke koordinat PDF
function peta(box, R) {
  const {x: x0, y: y0, width: W, height: H} = box;
  if (R === 90) return (px, py) => [x0 + py, y0 + px];
  if (R === 180) return (px, py) => [x0 + W - px, y0 + py];
  if (R === 270) return (px, py) => [x0 + W - py, y0 + H - px];
  return (px, py) => [x0 + px, y0 + H - py];
}
async function bangun(list = S.halaman, {lapor, tambahan = true} = {}) {
  await siapFont;
  const out = await PDFDocument.create();
  out.setProducer('Alat PDF');
  out.setCreator('Alat PDF');
  // halaman dari PDF yang sama disalin sekaligus supaya huruf dan gambarnya tidak dobel
  const perSumber = new Map();
  for (const h of list) {
    if (S.sumber.get(h.src).jenis !== 'pdf') continue;
    if (!perSumber.has(h.src)) perSumber.set(h.src, []);
    perSumber.get(h.src).push(h);
  }
  const salinan = new Map();
  for (const [id, hs] of perSumber) {
    const s = S.sumber.get(id);
    const unik = [...new Set(hs.map(h => h.idx))];
    const pages = await out.copyPages(s.lib, unik);
    const petaIdx = new Map(unik.map((idx, j) => [idx, pages[j]]));
    const dipakai = new Set();
    for (const h of hs) {
      if (!dipakai.has(h.idx)) { salinan.set(h.id, petaIdx.get(h.idx)); dipakai.add(h.idx); }
      else salinan.set(h.id, (await out.copyPages(s.lib, [h.idx]))[0]);
    }
    cekBatal();
    await jeda();
  }
  const hasil = [];
  S.fotoDikecilkan = 0;
  for (let i = 0; i < list.length; i++) {
    const h = list[i], s = S.sumber.get(h.src);
    let page, R;
    if (s.jenis === 'pdf') {
      page = salinan.get(h.id);
      out.addPage(page);
      const r0 = Math.round((((page.getRotation().angle % 360) + 360) % 360) / 90) * 90 % 360;
      R = (r0 + h.rot) % 360;
      if (h.rot || r0 !== page.getRotation().angle) page.setRotation(degrees(R));
    } else {
      const t = tataFoto(s, h.rot);
      const g = await siapkanFoto(s, h.rot, t);
      if (g.kecil) S.fotoDikecilkan++;
      const img = g.jenis === 'png' ? await out.embedPng(g.bytes) : await out.embedJpg(g.bytes);
      page = out.addPage([t.pw, t.ph]);
      page.drawImage(img, {x: t.ix, y: t.ph - t.iy - t.ih, width: t.iw, height: t.ih});
      R = 0;
    }
    hasil.push({page, R, h, pdf: s.jenis === 'pdf'});
    lapor?.(`Menyusun halaman ${i + 1} dari ${list.length}`, (i + 1) / list.length);
    if (i % 4 === 3) await jeda();
    cekBatal();
  }
  if (tambahan) await gambarTambahan(out, hasil);
  return out.save({useObjectStreams: true});
}
async function gambarTambahan(out, hasil) {
  const n = hasil.length;
  const perluAir = O.air.aktif && !!O.air.teks.trim(), perluNomor = O.nomor.aktif;
  const ids = new Set(hasil.map(x => x.h.id));
  const items = S.item.filter(it => ids.has(it.hal));
  if (!perluAir && !perluNomor && !items.length) return;
  const reg = await out.embedFont(StandardFonts.Helvetica);
  const bold = perluAir ? await out.embedFont(StandardFonts.HelveticaBold) : null;
  const ttdPdf = new Map(), ctx = out.context;
  for (let i = 0; i < n; i++) {
    const {page, R, h, pdf} = hasil[i];
    const punya = items.filter(it => it.hal === h.id);
    const nomor = perluNomor ? amankan(teksNomor(i, n)) : '';
    if (!perluAir && !nomor && !punya.length) continue;
    if (pdf) {
      // bungkus isi halaman asli dengan q/Q supaya pengaturan grafisnya tidak menggeser tambahan kita
      const q = ctx.register(ctx.contentStream([PL.pushGraphicsState()]));
      const Q = ctx.register(ctx.contentStream([PL.popGraphicsState()]));
      page.node.wrapContentStreams(q, Q);
    }
    const box = page.getCropBox();
    const d = R % 180 ? {w: box.height, h: box.width} : {w: box.width, h: box.height};
    const ke = peta(box, R);
    if (perluAir) {
      const a = tataAir(d);
      if (a) for (const p of a.titik) {
        const [x, y] = ke(p.x, p.y);
        page.drawText(a.teks, {x, y, size: a.size, font: bold, color: rgb(...a.warna), opacity: a.opasitas, rotate: degrees(R + a.sudut)});
      }
    }
    if (nomor) {
      const p = tataNomor(nomor, d), [x, y] = ke(p.x, p.y);
      page.drawText(nomor, {x, y, size: p.size, font: reg, color: rgb(0.2, 0.2, 0.2), rotate: degrees(R)});
    }
    for (const it of punya) {
      const k = kotakItem(it, d), warna = rgb(...(WARNA_TINTA[it.warna] || WARNA_TINTA.hitam));
      if (it.jenis === 'ttd') {
        const t = S.ttd.get(it.ttd);
        if (!t) continue;
        let img = ttdPdf.get(it.ttd);
        if (!img) { img = await out.embedPng(dataUrlKeBytes(t.data)); ttdPdf.set(it.ttd, img); }
        const [x, y] = ke(k.x, k.y + k.h);
        page.drawImage(img, {x, y, width: k.w, height: k.h, rotate: degrees(R)});
      } else if (it.jenis === 'teks') {
        const t = amankan(it.teks);
        if (!t.trim()) continue;
        const [x, y] = ke(k.x, k.y + BASELINE * it.ukuran);
        page.drawText(t, {x, y, size: it.ukuran, font: reg, color: warna, rotate: degrees(R)});
      } else {
        const [x, y] = ke(k.x, k.y);
        page.drawSvgPath(JALUR[it.jenis], {x, y, scale: it.ukuran / 24, borderColor: warna, borderWidth: 2.6, borderLineCap: LineCapStyle.Round, rotate: degrees(R)});
      }
    }
  }
}

// ---------- kompres ----------
const LEVEL_GAMBAR = [{L: 2400, q: 0.82}, {L: 2000, q: 0.76}, {L: 1700, q: 0.7}, {L: 1400, q: 0.64}, {L: 1150, q: 0.57}, {L: 950, q: 0.5}, {L: 780, q: 0.44}, {L: 640, q: 0.38}];
const LEVEL_RASTER = [{dpi: 150, q: 0.8}, {dpi: 130, q: 0.72}, {dpi: 110, q: 0.65}, {dpi: 96, q: 0.58}, {dpi: 85, q: 0.52}, {dpi: 72, q: 0.46}, {dpi: 60, q: 0.4}, {dpi: 50, q: 0.34}];
const angka = o => (o && typeof o.asNumber === 'function') ? o.asNumber() : 0;
function infoGambar(obj) {
  if (!(obj instanceof PDFRawStream)) return null;
  const d = obj.dict;
  if (String(d.get(N('Subtype'))) !== '/Image') return null;
  if (String(d.lookup(N('ImageMask'))) === 'true' || d.get(N('Decode')) || d.lookup(N('Mask')) instanceof PDFArray) return null;
  const w = angka(d.lookup(N('Width'))), h = angka(d.lookup(N('Height'))), bpc = angka(d.lookup(N('BitsPerComponent')));
  if (!w || !h || w * h < 90000 || obj.contents.length < 24000) return null;
  let filter = d.lookup(N('Filter'));
  if (filter instanceof PDFArray) { if (filter.size() !== 1) return null; filter = filter.lookup(0); }
  const f = String(filter || '');
  const cs = d.lookup(N('ColorSpace'));
  let n = 0;
  const csn = String(cs || '');
  if (csn === '/DeviceRGB') n = 3;
  else if (csn === '/DeviceGray') n = 1;
  else if (cs instanceof PDFArray) {
    const jenis = String(cs.lookup(0));
    if (jenis === '/ICCBased') { const st = cs.lookup(1); n = angka(st?.dict?.lookup(N('N'))); }
    else if (jenis === '/CalRGB') n = 3;
    else if (jenis === '/CalGray') n = 1;
  }
  if (n !== 1 && n !== 3) return null;
  if (f === '/DCTDecode') return {w, h, n, jenis: 'dct'};
  if (f === '/FlateDecode' && bpc === 8 && w * h <= 30e6) {
    let dp = d.lookup(N('DecodeParms'));
    if (dp instanceof PDFArray) dp = dp.lookup(0);
    const pred = dp && dp.lookup ? angka(dp.lookup(N('Predictor'))) || 1 : 1;
    if (pred !== 1 && pred < 10) return null;
    return {w, h, n, jenis: 'flate', pred};
  }
  return null;
}
async function inflate(u8) {
  const ds = new DecompressionStream('deflate');
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(ds)).arrayBuffer());
}
function tanpaPrediktor(raw, w, h, n) {
  const rb = w * n, out = new Uint8Array(rb * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const ft = raw[p++], o = y * rb, prev = o - rb;
    for (let x = 0; x < rb; x++) {
      const a = x >= n ? out[o + x - n] : 0, b = y ? out[prev + x] : 0, c = x >= n && y ? out[prev + x - n] : 0;
      let v = raw[p++];
      if (ft === 1) v += a;
      else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[o + x] = v & 255;
    }
  }
  return out;
}
async function dekodeGambarPdf(obj, info) {
  if (info.jenis === 'dct') return createImageBitmap(new Blob([obj.contents], {type: 'image/jpeg'}));
  const {w, h, n} = info;
  let px = await inflate(obj.contents);
  if (info.pred >= 10) px = tanpaPrediktor(px, w, h, n);
  if (px.length < w * h * n) throw new Error('data gambar kurang');
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0, o = 0; i < w * h; i++, j += n, o += 4) {
    if (n === 3) { rgba[o] = px[j]; rgba[o + 1] = px[j + 1]; rgba[o + 2] = px[j + 2]; }
    else rgba[o] = rgba[o + 1] = rgba[o + 2] = px[j];
    rgba[o + 3] = 255;
  }
  return createImageBitmap(new ImageData(rgba, w, h));
}
async function kodeUlang(src, lv, abu) {
  const k = Math.min(1, lv.L / Math.max(src.width, src.height));
  const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  c.imageSmoothingQuality = 'high';
  c.drawImage(perkecil(src, w, h), 0, 0, w, h);
  if (abu) filterWarna(cv, 'abu');
  return {bytes: await keBytes(await keBlob(cv, 'image/jpeg', lv.q)), w, h};
}
function streamBaru(ctx, g, r, abu) {
  const d = g.obj.dict.clone(ctx);
  for (const k of ['Filter', 'DecodeParms', 'Length', 'BitsPerComponent', 'Width', 'Height', 'ColorSpace', 'Decode']) d.delete(N(k));
  d.set(N('Filter'), N('DCTDecode'));
  d.set(N('Width'), PDFNumber.of(r.w));
  d.set(N('Height'), PDFNumber.of(r.h));
  d.set(N('BitsPerComponent'), PDFNumber.of(8));
  d.set(N('ColorSpace'), g.info.n === 3 && !abu ? g.obj.dict.get(N('ColorSpace')) : N('DeviceRGB'));
  return PDFRawStream.of(d, r.bytes);
}
// Kecilkan foto di dalam PDF. Teks dan garis tetap vektor, jadi tetap tajam dan bisa disalin.
async function kecilkanGambar(bytes, levels, target, lapor, p0, p1) {
  const doc = await PDFDocument.load(bytes, {updateMetadata: false});
  const ctx = doc.context, abu = O.kompres.abu, daftar = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) { const info = infoGambar(obj); if (info) daftar.push({ref, obj, info}); }
  if (!daftar.length) return null;
  const totalAsli = daftar.reduce((a, g) => a + g.obj.contents.length, 0), tetap = bytes.length - totalAsli;
  const hasil = levels.map(() => []), jumlah = levels.map(() => 0), aktif = levels.map(() => true), akhir = levels.length - 1;
  for (let j = 0; j < daftar.length; j++) {
    cekBatal();
    const g = daftar[j];
    let src = null;
    try { src = await dekodeGambarPdf(g.obj, g.info); } catch (e) { console.warn('gambar dilewati', e); }
    const dasar = src ? perkecil(src, Math.min(src.width, levels[0].L), Math.min(src.height, levels[0].L)) : null;
    for (let k = 0; k < levels.length; k++) {
      let r = null;
      if (src && (aktif[k] || k === akhir)) r = await kodeUlang(dasar.width ? dasar : src, levels[k], abu || g.info.n === 1);
      const pakai = r && r.bytes.length < g.obj.contents.length * 0.92 ? r : null;
      hasil[k][j] = pakai;
      jumlah[k] += pakai ? pakai.bytes.length : g.obj.contents.length;
      if (target && tetap + jumlah[k] > target && k < akhir) aktif[k] = false;
    }
    src?.close?.();
    lapor(`Mengecilkan foto di dalam PDF (${j + 1} dari ${daftar.length})`, p0 + (p1 - p0) * (j + 1) / daftar.length);
  }
  let mulai = target ? levels.findIndex((_, k) => aktif[k] && tetap + jumlah[k] <= target * 0.98) : 0;
  if (mulai < 0) mulai = akhir;
  let out;
  for (let k = mulai; k <= akhir; k++) {
    if (k !== mulai && k !== akhir && !aktif[k]) continue;
    daftar.forEach((g, j) => { const r = hasil[k][j]; ctx.assign(g.ref, r ? streamBaru(ctx, g, r, abu) : g.obj); });
    out = await doc.save({useObjectStreams: true});
    if (!target || out.length <= target || k === akhir) return {bytes: out, level: levels[k], jumlahGambar: daftar.length};
  }
  return {bytes: out, level: levels[akhir], jumlahGambar: daftar.length};
}
// Ubah setiap halaman jadi gambar JPEG.
async function rasterkan(bytes, levels, target, lapor, p0, p1) {
  const doc = await bukaPdfjs(bytes.slice());
  const abu = O.kompres.abu, n = doc.numPages, maxDpi = Math.max(...levels.map(l => l.dpi)), akhir = levels.length - 1;
  const hasil = levels.map(() => []), jumlah = levels.map(() => 0), aktif = levels.map(() => true), ukuranHal = [];
  try {
    for (let i = 1; i <= n; i++) {
      cekBatal();
      const pg = await doc.getPage(i);
      const vp1 = pg.getViewport({scale: 1});
      ukuranHal.push([vp1.width, vp1.height]);
      let sk = maxDpi / 72;
      const px = vp1.width * vp1.height * sk * sk;
      if (px > 16e6) sk *= Math.sqrt(16e6 / px);
      const vp = pg.getViewport({scale: sk});
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
      await pg.render({canvasContext: cv.getContext('2d'), viewport: vp, background: 'rgb(255,255,255)'}).promise;
      pg.cleanup();
      if (abu) filterWarna(cv, 'abu');
      for (let k = 0; k <= akhir; k++) {
        if (!aktif[k] && k !== akhir) { hasil[k].push(null); continue; }
        const f = Math.min(1, levels[k].dpi / 72 / sk);
        let kc = cv;
        if (f < 1) {
          const w = Math.max(1, Math.round(cv.width * f)), h = Math.max(1, Math.round(cv.height * f));
          kc = document.createElement('canvas'); kc.width = w; kc.height = h;
          const x = kc.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(perkecil(cv, w, h), 0, 0, w, h);
        }
        const b = await keBytes(await keBlob(kc, 'image/jpeg', levels[k].q));
        hasil[k].push(b);
        jumlah[k] += b.length + 700;
        if (target && jumlah[k] > target && k < akhir) aktif[k] = false;
      }
      cv.width = cv.height = 0;
      lapor(`Mengubah halaman ${i} dari ${n} jadi gambar`, p0 + (p1 - p0) * i / n);
    }
  } finally { tutupPdfjs(doc); }
  let mulai = target ? levels.findIndex((_, k) => aktif[k] && jumlah[k] <= target * 0.98) : 0;
  if (mulai < 0) mulai = akhir;
  let out;
  for (let k = mulai; k <= akhir; k++) {
    if (hasil[k].some(b => !b)) continue;
    const pdf = await PDFDocument.create();
    pdf.setProducer('Alat PDF');
    for (let i = 0; i < n; i++) {
      const img = await pdf.embedJpg(hasil[k][i]), [w, h] = ukuranHal[i];
      pdf.addPage([w, h]).drawImage(img, {x: 0, y: 0, width: w, height: h});
    }
    out = await pdf.save({useObjectStreams: true});
    if (!target || out.length <= target || k === akhir) return {bytes: out, level: levels[k]};
  }
  return {bytes: out, level: levels[akhir]};
}
function tanpaPerubahan() {
  // satu PDF utuh, urutan asli, tanpa putaran dan tambahan
  const src = new Set(S.halaman.map(h => h.src));
  if (src.size !== 1) return null;
  const s = S.sumber.get([...src][0]);
  if (s.jenis !== 'pdf' || S.halaman.length !== s.jumlah) return null;
  if (S.halaman.some((h, i) => h.idx !== i || h.rot)) return null;
  if (O.nomor.aktif || (O.air.aktif && O.air.teks.trim()) || S.item.some(it => S.halaman.some(h => h.id === it.hal))) return null;
  return s;
}
async function kerjaKompres(lapor) {
  const ko = O.kompres, asal = ukuranAsal(S.halaman), nama = namaFileHasil() + '.pdf';
  const target = ko.mode === 'target' ? Math.round(ko.target * 1000) : 0;
  const tingkat = ko.mode === 'tingkat' ? ko.tingkat : null;
  const catatan = [];
  const bytes0 = await bangun(S.halaman, {lapor: (t, fr) => lapor('Menyiapkan PDF', fr * 0.1)});
  let hasil = bytes0, cara = 'rapikan', level = null, adaGambar = false;
  if (tingkat === 'ekstrem') {
    const r = await rasterkan(bytes0, [{dpi: 110, q: 0.62}], 0, lapor, 0.1, 1);
    hasil = r.bytes; cara = 'raster'; level = r.level;
  } else if (!(target && bytes0.length <= target && !ko.abu)) {
    const levels = tingkat ? [{ringan: {L: 2400, q: 0.8}, sedang: {L: 1700, q: 0.68}, kuat: {L: 1150, q: 0.52}}[tingkat]] : LEVEL_GAMBAR;
    const r = await kecilkanGambar(bytes0, levels, target, lapor, 0.1, target && ko.bolehGambar ? 0.5 : 1);
    if (r) { adaGambar = true; if (r.bytes.length < hasil.length) { hasil = r.bytes; cara = 'gambar'; level = r.level; } }
    if (target && hasil.length > target && ko.bolehGambar) {
      const r2 = await rasterkan(bytes0, LEVEL_RASTER, target, lapor, 0.5, 1);
      if (r2.bytes.length < hasil.length) { hasil = r2.bytes; cara = 'raster'; level = r2.level; }
    }
  }
  const asli = tanpaPerubahan();
  if (asli && hasil.length >= asli.ukuran) {
    hasil = asli.bytes; cara = 'asli';
  }
  if (cara === 'asli') catatan.push({j: '', t: 'PDF ini sudah efisien. Hasil kompres tidak lebih kecil, jadi yang diberikan tetap file aslinya.'});
  else if (cara === 'rapikan') catatan.push({j: '', t: target && bytes0.length <= target ? 'Sudah di bawah target, jadi isinya tidak diubah. Hanya struktur file yang dirapikan.' : 'Struktur file dirapikan. Isi halaman tidak berubah.'});
  else if (cara === 'gambar') catatan.push({j: '', t: `Foto di dalam PDF dikecilkan (sisi terpanjang maksimal ${nf1.format(level.L)} px, kualitas ${Math.round(level.q * 100)}%). Teks tetap tajam dan bisa disalin.`});
  else if (cara === 'raster') catatan.push({j: 'warn', t: `Setiap halaman diubah jadi gambar ${level.dpi} dpi supaya ukurannya turun. Teks tidak bisa diblok atau dicari lagi.`});
  if (!adaGambar && tingkat && tingkat !== 'ekstrem') catatan.push({j: 'warn', t: 'PDF ini hampir tidak berisi foto, jadi tidak banyak yang bisa dikecilkan. Pilih tingkat Ekstrem kalau tetap perlu jauh lebih kecil.'});
  if (target) {
    if (hasil.length <= target) catatan.unshift({j: 'ok', t: `Ukuran di bawah ${ukuranTarget(ko.target)}.`});
    else catatan.unshift({j: 'warn', t: `Belum bisa di bawah ${ukuranTarget(ko.target)}. Paling kecil yang bisa dicapai ${ukuran(hasil.length)}. ` + (ko.bolehGambar ? 'Coba centang "Jadikan hitam putih", atau pisah PDF jadi beberapa file.' : 'Centang "Boleh ubah halaman jadi gambar" untuk hasil yang jauh lebih kecil.')});
  }
  return {berkas: [{nama, blob: new Blob([hasil], {type: 'application/pdf'})}], asal, catatan};
}

// ---------- alat lain ----------
async function kerjaSimpan(lapor, list = S.halaman, nama = namaFileHasil()) {
  const bytes = await bangun(list, {lapor});
  const catatan = [];
  const nFoto = S.fotoDikecilkan;
  if (nFoto && O.foto.kualitas !== 'asli') catatan.push({j: '', t: `${nFoto} foto dikecilkan ke sekitar ${O.foto.kualitas === 'hemat' ? 130 : 200} dpi supaya file ringan. Pilih kualitas Asli di tab JPG/PNG ke PDF kalau butuh resolusi penuh.`});
  if (S.alat === 'ttd' && !S.item.some(it => list.some(h => h.id === it.hal))) catatan.push({j: 'warn', t: 'Belum ada tanda tangan atau teks yang ditempel. Klik halaman untuk menambahkannya.'});
  return {berkas: [{nama: nama + '.pdf', blob: new Blob([bytes], {type: 'application/pdf'})}], catatan};
}
async function kerjaPisah(lapor) {
  const {grup, galat} = grupPisah();
  if (galat) throw gagalBaca(galat);
  const base = namaFileHasil(), pad = Math.max(2, String(S.halaman.length).length), berkas = [];
  for (let g = 0; g < grup.length; g++) {
    const list = grup[g].map(i => S.halaman[i]);
    const bytes = await bangun(list, {lapor: (t, fr) => lapor(grup.length > 1 ? `Membuat file ${g + 1} dari ${grup.length}` : t, (g + fr) / grup.length)});
    let nama;
    if (grup.length === 1) nama = `${base}.pdf`;
    else if (grup[g].length === 1) nama = `${base}-hal-${String(grup[g][0] + 1).padStart(pad, '0')}.pdf`;
    else {
      const x = grup[g], urut = x.every((v, i) => !i || v === x[i - 1] + 1);
      nama = urut ? `${base}-hal-${x[0] + 1}-${x[x.length - 1] + 1}.pdf` : `${base}-bagian-${g + 1}.pdf`;
    }
    berkas.push({nama, blob: new Blob([bytes], {type: 'application/pdf'})});
  }
  return {berkas, zipNama: `${base}.zip`};
}
async function kerjaGambar(lapor) {
  const list = O.gambar.halaman === 'pilih' && S.pilih.size ? terpilih() : S.halaman;
  const bytes = await bangun(list, {lapor: (t, fr) => lapor('Menyiapkan halaman', fr * 0.15)});
  const doc = await bukaPdfjs(bytes);
  const fmt = O.gambar.format, type = fmt === 'png' ? 'image/png' : 'image/jpeg', dpi = Number(O.gambar.dpi) || 150;
  const base = namaFileHasil(), pad = Math.max(2, String(list.length).length), berkas = [];
  let dikecilkan = false;
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      cekBatal();
      const pg = await doc.getPage(i);
      const vp1 = pg.getViewport({scale: 1});
      let sk = dpi / 72;
      const px = vp1.width * vp1.height * sk * sk;
      if (px > 16.7e6) { sk *= Math.sqrt(16.7e6 / px); dikecilkan = true; }
      const vp = pg.getViewport({scale: sk});
      const cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
      await pg.render({canvasContext: cv.getContext('2d'), viewport: vp, background: 'rgb(255,255,255)'}).promise;
      pg.cleanup();
      const blob = await keBlob(cv, type, 0.92);
      berkas.push({nama: `${base}-hal-${String(i).padStart(pad, '0')}.${fmt}`, blob, gambar: true, w: cv.width, h: cv.height});
      cv.width = cv.height = 0;
      lapor(`Mengubah halaman ${i} dari ${doc.numPages}`, 0.15 + 0.85 * i / doc.numPages);
    }
  } finally { tutupPdfjs(doc); }
  if (berkas.length === 1) berkas[0].nama = `${base}.${fmt}`;
  const catatan = [{j: '', t: `Resolusi ${dpi} dpi. Halaman A4 jadi sekitar ${Math.round(8.27 * dpi)} × ${Math.round(11.69 * dpi)} piksel.`}];
  if (dikecilkan) catatan.push({j: 'warn', t: 'Beberapa halaman sangat besar, jadi resolusinya diturunkan sedikit supaya browser tidak kehabisan memori.'});
  return {berkas, zipNama: `${base}.zip`, catatan};
}
function susunTeks(items) {
  let o = '', lastY = null, lastEnd = null, lastH = 0;
  for (const it of items) {
    if (!('str' in it)) continue;
    const x = it.transform[4], y = it.transform[5], h = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
    if (lastY !== null && it.str) {
      if (Math.abs(y - lastY) > Math.max(h, lastH) * 0.6) { if (!o.endsWith('\n')) o += '\n'; }
      else if (lastEnd !== null && x - lastEnd > h * 0.18 && !/\s$/.test(o) && !/^\s/.test(it.str)) o += ' ';
    }
    o += it.str;
    if (it.hasEOL) o += '\n';
    if (it.str) { lastY = y; lastEnd = x + (it.width || 0); lastH = h; }
  }
  return o.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
async function kerjaTeks(lapor) {
  const out = [];
  let adaTeks = false;
  for (let i = 0; i < S.halaman.length; i++) {
    cekBatal();
    const h = S.halaman[i], s = S.sumber.get(h.src);
    let t = '';
    if (s.jenis === 'pdf') {
      const pg = await s.doc.getPage(h.idx + 1);
      t = susunTeks((await pg.getTextContent()).items);
    }
    if (t) adaTeks = true;
    out.push(`--- Halaman ${i + 1} ---\n${t || (s.jenis === 'pdf' ? '(tidak ada teks)' : '(halaman foto)')}`);
    lapor(`Membaca halaman ${i + 1} dari ${S.halaman.length}`, (i + 1) / S.halaman.length);
    if (i % 10 === 9) await jeda();
  }
  const teks = out.join('\n\n') + '\n';
  return {teks, adaTeks, berkas: [{nama: namaFileHasil() + '.txt', blob: new Blob([teks], {type: 'text/plain;charset=utf-8'})}]};
}
async function jalankan() {
  if (!S.halaman.length || S.memuat) return;
  const a = S.alat;
  if (a === 'nomor' && !O.nomor.aktif) { toast('Nyalakan dulu "Tambahkan nomor halaman".'); return; }
  if (a === 'air' && (!O.air.aktif || !O.air.teks.trim())) { toast(O.air.aktif ? 'Tulis dulu teks tanda airnya.' : 'Nyalakan dulu "Tambahkan tanda air".'); return; }
  if (a === 'pisah') { const g = grupPisah(); if (g.galat) { toast(g.galat); $('#rentang')?.focus(); return; } }
  if (a === 'kompres') return proses('Mengompres PDF', kerjaKompres);
  if (a === 'pisah') return proses('Memisah PDF', kerjaPisah);
  if (a === 'gambar') return proses('Mengubah PDF jadi gambar', kerjaGambar);
  if (a === 'teks') return proses('Mengambil teks', kerjaTeks);
  return proses(a === 'foto' ? 'Membuat PDF' : 'Menyimpan PDF', l => kerjaSimpan(l));
}
$('#jalan').addEventListener('click', jalankan);
$('#jalanHp').addEventListener('click', jalankan);

// ---------- jendela proses dan hasil ----------
const dlgHasil = $('#dlgHasil');
let urlHasil = [];
const bukaDialog = d => { if (!d.open) d.showModal(); };
function bersihkanUrl() { urlHasil.forEach(u => URL.revokeObjectURL(u)); urlHasil = []; }
const buatUrl = b => { const u = URL.createObjectURL(b); urlHasil.push(u); return u; };
dlgHasil.addEventListener('close', () => { S.batal = true; setTimeout(bersihkanUrl, 60000); });
async function proses(judul, kerja) {
  S.batal = false;
  $('#hJudul').textContent = judul;
  $('#hProses').hidden = false;
  $('#hIsi').hidden = true;
  $('#hIsi').innerHTML = '';
  $('#pTeks').textContent = 'Menyiapkan…';
  $('#pBar').style.width = '0%';
  $('#hKaki').innerHTML = '<button class="btn" type="button" id="hBatal">Batal</button>';
  $('#hBatal').onclick = () => { S.batal = true; $('#pTeks').textContent = 'Membatalkan…'; };
  bukaDialog(dlgHasil);
  const lapor = (teks, fr) => {
    if (teks) $('#pTeks').textContent = teks;
    if (fr != null) $('#pBar').style.width = Math.round(klem(fr, 0, 1) * 100) + '%';
  };
  try {
    await jeda();
    const h = await kerja(lapor);
    if (!dlgHasil.open) return;
    tampilHasil(h);
  } catch (e) {
    if (e === BATAL) { dlgHasil.close(); toast('Dibatalkan'); return; }
    console.error(e);
    tampilGagal(e);
  }
}
function tampilGagal(e) {
  $('#hJudul').textContent = 'Gagal';
  $('#hProses').hidden = true;
  const isi = $('#hIsi');
  isi.hidden = false;
  isi.innerHTML = `<ul class="catatan"><li class="warn">${esc(e?.pesan || 'Terjadi kesalahan saat memproses file. Coba lagi, atau coba dengan file yang lebih sedikit.')}</li></ul>${e?.pesan ? '' : `<p class="hint">Detail: ${esc(e?.message || e)}</p>`}`;
  $('#hKaki').innerHTML = '<button class="btn pri" type="button" data-tutup>Tutup</button>';
}
async function bagikan(berkas) {
  try {
    const files = berkas.map(b => new File([b.blob], b.nama, {type: b.blob.type}));
    await navigator.share({files, title: berkas.length === 1 ? berkas[0].nama : `${berkas.length} file`});
  } catch (e) { if (e.name !== 'AbortError') toast('Tidak bisa membagikan dari browser ini. Unduh dulu filenya.'); }
}
const bisaBagikan = berkas => {
  try { return !!navigator.canShare?.({files: berkas.map(b => new File([b.blob], b.nama, {type: b.blob.type}))}); } catch (e) { return false; }
};
function ikonFile(nama) {
  const ext = nama.split('.').pop().toLowerCase();
  const kelas = ext === 'zip' ? 'zip' : ext === 'txt' ? 'txt' : ext === 'pdf' ? '' : 'img';
  return `<div class="fi ${kelas}">${esc(ext.toUpperCase())}</div>`;
}
function tampilHasil(h) {
  bersihkanUrl();
  const isi = $('#hIsi'), kaki = $('#hKaki');
  $('#hProses').hidden = true;
  isi.hidden = false;
  let html = '';
  let tombol = '';
  const catatan = h.catatan?.length ? `<ul class="catatan">${h.catatan.map(c => `<li class="${c.j || ''}">${esc(c.t)}</li>`).join('')}</ul>` : '';
  if (h.teks !== undefined) {
    $('#hJudul').textContent = h.adaTeks ? 'Teks berhasil diambil' : 'Tidak ada teks';
    if (!h.adaTeks) html += '<ul class="catatan" style="margin-bottom:12px"><li class="warn">PDF ini tidak berisi teks yang bisa diambil. Biasanya karena isinya hasil scan atau foto.</li></ul>';
    html += `<textarea class="teks-hasil" readonly id="teksHasil" aria-label="Teks dari PDF">${esc(h.teks)}</textarea>`;
    const b = h.berkas[0];
    tombol = `<button class="btn" type="button" data-tutup>Tutup</button><a class="btn" href="${buatUrl(b.blob)}" download="${esc(b.nama)}">Unduh .txt</a><button class="btn pri" type="button" id="hSalin">Salin semua</button>`;
  } else if (h.berkas.length === 1) {
    const b = h.berkas[0], url = buatUrl(b.blob);
    $('#hJudul').textContent = 'Selesai';
    const hemat = h.asal && b.blob.size < h.asal ? `<span class="hemat">−${Math.round((1 - b.blob.size / h.asal) * 100)}%</span>` : '';
    html += `<div class="hasil1">${ikonFile(b.nama)}<div><b>${esc(b.nama)}</b><small>${ukuran(b.blob.size)}${h.asal ? ` · dari ${ukuran(h.asal)}` : ''} ${hemat}${b.w ? ` · ${b.w}×${b.h} px` : ''}</small></div></div>`;
    if (b.gambar) html += `<div class="pratinjau" style="grid-template-columns:1fr"><a href="${url}" target="_blank" rel="noopener"><img src="${url}" alt="" style="height:220px"></a></div>`;
    tombol = `${bisaBagikan([b]) ? '<button class="btn" type="button" id="hBagikan">Bagikan</button>' : ''}<a class="btn" href="${url}" target="_blank" rel="noopener">Buka</a><a class="btn pri" href="${url}" download="${esc(b.nama)}" id="hUnduh">Unduh</a>`;
  } else {
    const total = h.berkas.reduce((a, b) => a + b.blob.size, 0);
    $('#hJudul').textContent = `${h.berkas.length} file siap`;
    html += `<div class="hasil1">${ikonFile(h.zipNama)}<div><b>${esc(h.zipNama)}</b><small>${h.berkas.length} file · ${ukuran(total)}</small></div></div>`;
    if (h.berkas.every(b => b.gambar) && h.berkas.length <= 60) html += `<div class="pratinjau">${h.berkas.map(b => { const u = buatUrl(b.blob); return `<a href="${u}" download="${esc(b.nama)}" title="Unduh ${esc(b.nama)}"><img src="${u}" alt="${esc(b.nama)}" loading="lazy"></a>`; }).join('')}</div>`;
    html += `<ul class="daftar-hasil">${h.berkas.map(b => `<li><span>${esc(b.nama)}</span><small>${ukuran(b.blob.size)}</small><a class="btn kecil" href="${buatUrl(b.blob)}" download="${esc(b.nama)}">Unduh</a></li>`).join('')}</ul>`;
    tombol = `${bisaBagikan(h.berkas) ? '<button class="btn" type="button" id="hBagikan">Bagikan</button>' : ''}<button class="btn pri" type="button" id="hZip">Unduh semua (ZIP)</button>`;
  }
  isi.innerHTML = html + catatan;
  kaki.innerHTML = tombol;
  $('#hBagikan')?.addEventListener('click', () => bagikan(h.berkas));
  $('#hSalin')?.addEventListener('click', async () => {
    const ta = $('#teksHasil');
    try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.select(); document.execCommand('copy'); }
    toast('Teks disalin');
  });
  $('#hZip')?.addEventListener('click', async e => {
    const b = e.currentTarget;
    b.disabled = true; b.textContent = 'Membuat ZIP…';
    try { unduh(await buatZip(h.berkas), h.zipNama); } finally { b.disabled = false; b.textContent = 'Unduh semua (ZIP)'; }
  });
  (kaki.querySelector('#hUnduh, #hZip, #hSalin') || kaki.querySelector('a, button'))?.focus();
}
document.addEventListener('click', e => { const t = e.target.closest('[data-tutup]'); if (t) t.closest('dialog')?.close(); });

// ZIP sederhana tanpa kompresi (PDF dan gambar sudah terkompresi)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function buatZip(isi) {
  const enc = new TextEncoder(), bagian = [], pusat = [], pakai = new Set();
  const d = new Date();
  const jam = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const tgl = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0;
  for (const e of isi) {
    let nm = e.nama, k = 2;
    while (pakai.has(nm.toLowerCase())) nm = e.nama.replace(/(\.[^.]+)?$/, ` (${k++})$1`);
    pakai.add(nm.toLowerCase());
    const data = new Uint8Array(await e.blob.arrayBuffer()), nama = enc.encode(nm), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, jam, true); h.setUint16(12, tgl, true); h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true); h.setUint16(28, 0, true);
    bagian.push(h, nama, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, jam, true); c.setUint16(14, tgl, true); c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nama.length, true);
    c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, offset, true);
    pusat.push(c, nama);
    offset += 30 + nama.length + data.length;
  }
  const besarPusat = pusat.reduce((a, p) => a + p.byteLength, 0);
  const akhir = new DataView(new ArrayBuffer(22));
  akhir.setUint32(0, 0x06054b50, true); akhir.setUint16(4, 0, true); akhir.setUint16(6, 0, true);
  akhir.setUint16(8, isi.length, true); akhir.setUint16(10, isi.length, true);
  akhir.setUint32(12, besarPusat, true); akhir.setUint32(16, offset, true); akhir.setUint16(20, 0, true);
  return new Blob([...bagian, ...pusat, akhir], {type: 'application/zip'});
}

// ---------- lihat halaman, tempel tanda tangan / teks / centang ----------
const dlgLihat = $('#dlgLihat');
const L = {i: 0, pilih: null, token: 0, besar: null, d: {w: 1, h: 1}, skala: 1, ketik: null, nudge: 0};
const itemAktif = () => S.item.find(x => x.id === L.pilih && x.hal === S.halaman[L.i]?.id) || null;
const elItem = id => $(`#lItem .item[data-id="${id}"]`);

function bukaLihat(i, pertahankanPilih) {
  if (i < 0 || i >= S.halaman.length) return;
  L.i = i;
  if (!pertahankanPilih) L.pilih = null;
  $('#menuTtd').hidden = true;
  bukaDialog(dlgLihat);
  gambarLihat();
}
async function gambarLihat() {
  const tok = ++L.token;
  const h = S.halaman[L.i];
  if (!h) { if (dlgLihat.open) dlgLihat.close(); return; }
  const s = S.sumber.get(h.src), d = dimensi(h), n = S.halaman.length;
  L.d = d;
  $('#lJudul').innerHTML = `Halaman ${L.i + 1} dari ${n}<small title="${esc(s.nama)}">${esc(s.nama)}${s.jenis === 'pdf' && s.jumlah > 1 ? ` · hal ${h.idx + 1}` : ''}</small>`;
  $('#lSebelum').disabled = L.i === 0;
  $('#lSesudah').disabled = L.i >= n - 1;
  const pg = $('#lPanggung');
  const aw = Math.max(160, pg.clientWidth - 24), ah = Math.max(160, pg.clientHeight - 24);
  // layar sempit: pas lebar (halaman bisa digulir), layar lebar: seluruh halaman terlihat
  const sk = pg.clientWidth < 700 ? Math.min(aw / d.w, Math.max(ah / d.h, aw / d.w)) : Math.min(aw / d.w, ah / d.h);
  L.skala = sk;
  const cw = d.w * sk, ch = d.h * sk, hal = $('#lHal');
  hal.style.width = cw + 'px';
  hal.style.height = ch + 'px';
  const ov = $('#lOv');
  ov.setAttribute('viewBox', `0 0 ${f2(d.w)} ${f2(d.h)}`);
  ov.innerHTML = svgLatar(L.i, n, d);
  renderItem();
  perbaruiEditBar();
  // gambar halamannya setajam layar
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let px = Math.round(cw * dpr);
  px = Math.min(px, Math.round(Math.sqrt(9e6 * d.w / d.h)));
  try {
    let cv;
    if (s.jenis === 'pdf') {
      const p = await s.doc.getPage(h.idx + 1);
      if (tok !== L.token) return;
      const rot = (p.rotate + h.rot) % 360;
      const vp0 = p.getViewport({scale: 1, rotation: rot});
      const vp = p.getViewport({scale: px / vp0.width, rotation: rot});
      cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.floor(vp.width)); cv.height = Math.max(1, Math.floor(vp.height));
      await p.render({canvasContext: cv.getContext('2d'), viewport: vp, background: 'rgb(255,255,255)'}).promise;
    } else {
      if (!L.besar || L.besar.src !== s.id) {
        L.besar?.bmp.close?.();
        L.besar = null;
        const bmp = await dekodeGambar(s.file);
        if (tok !== L.token) { bmp.close?.(); return; }
        L.besar = {src: s.id, bmp};
      }
      cv = kanvasFoto(s, h.rot, px, L.besar.bmp);
    }
    if (tok !== L.token) return;
    cv.id = 'lKanvas';
    $('#lKanvas').replaceWith(cv);
  } catch (e) {
    console.warn('lihat', e);
    if (tok === L.token) toast('Halaman ini tidak bisa ditampilkan.');
  }
}
function renderItem() {
  const h = S.halaman[L.i], box = $('#lItem');
  box.innerHTML = '';
  if (!h) return;
  const items = S.item.filter(it => it.hal === h.id);
  for (const it of items) {
    const el = document.createElement('div');
    el.className = 'item' + (it.id === L.pilih ? ' aktif' : '');
    el.dataset.id = it.id;
    el.tabIndex = 0;
    if (it.jenis === 'ttd') {
      const t = S.ttd.get(it.ttd);
      el.innerHTML = t ? `<img src="${t.data}" alt="">` : '';
      el.setAttribute('aria-label', 'Tanda tangan');
    } else if (it.jenis === 'teks') {
      el.innerHTML = '<span class="tx"></span>';
      el.firstChild.textContent = amankan(it.teks) || ' ';
      el.setAttribute('aria-label', 'Teks: ' + it.teks);
    } else {
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" overflow="visible"><path d="${JALUR[it.jenis]}"/></svg>`;
      el.setAttribute('aria-label', it.jenis === 'centang' ? 'Tanda centang' : 'Tanda silang');
    }
    el.insertAdjacentHTML('beforeend', `<button type="button" class="del" tabindex="-1" aria-label="Hapus isian" title="Hapus">${IKON.x}</button><span class="gagang" aria-hidden="true"></span>`);
    posisikan(el, it);
    box.append(el);
  }
  $('#lKaki').textContent = items.length
    ? 'Geser untuk memindahkan. Tarik bulatan di pojok untuk mengubah ukuran.'
    : 'Tempel tanda tangan, teks, tanggal, atau centang lewat tombol di atas.';
}
function posisikan(el, it) {
  const k = kotakItem(it, L.d), sk = L.skala;
  el.style.left = k.x * sk + 'px';
  el.style.top = k.y * sk + 'px';
  el.style.width = k.w * sk + 'px';
  el.style.height = k.h * sk + 'px';
  const warna = cssWarna(WARNA_TINTA[it.warna] || WARNA_TINTA.hitam);
  if (it.jenis === 'teks') { const tx = el.querySelector('.tx'); tx.style.fontSize = it.ukuran * sk + 'px'; tx.style.color = warna; }
  else if (it.jenis !== 'ttd') el.style.color = warna;
}
function jagaDalam(it) {
  const d = L.d, k = kotakItem(it, d);
  it.x = klem(it.x, 0, Math.max(0, 1 - k.w / d.w));
  it.y = klem(it.y, 0, Math.max(0, 1 - k.h / d.h));
}
function pilihItem(id) {
  const lama = L.pilih;
  if (lama && lama !== id) {
    const it = S.item.find(x => x.id === lama);
    if (it && it.jenis === 'teks' && !it.teks.trim()) { S.item = S.item.filter(x => x !== it); elItem(lama)?.remove(); }
  }
  L.pilih = id;
  L.ketik = null;
  $$('#lItem .item').forEach(e => e.classList.toggle('aktif', e.dataset.id === id));
  perbaruiEditBar();
}
function perbaruiEditBar() {
  const it = itemAktif();
  $('#lEdit').hidden = !it;
  $('#lSep').hidden = !it;
  if (!it) return;
  const teks = it.jenis === 'teks';
  const inp = $('#eTeks');
  inp.hidden = !teks;
  if (teks && document.activeElement !== inp) inp.value = it.teks;
  $('#eKecil').textContent = teks ? 'A−' : '−';
  $('#eBesar').textContent = teks ? 'A+' : '+';
  $('#eWarna').hidden = it.jenis === 'ttd';
  $$('#eWarna [data-w]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === (it.warna || 'hitam'))));
}
function hapusItem(id) {
  const i = S.item.findIndex(x => x.id === id);
  if (i < 0) return;
  simpanRiwayat();
  S.item.splice(i, 1);
  if (L.pilih === id) L.pilih = null;
  if (dlgLihat.open) { renderItem(); perbaruiEditBar(); }
  perbaruiOverlay();
  perbaruiPanel();
  toast('Isian dihapus', {label: 'Urungkan', fn: urungkan});
}
function tambahItem(isi) {
  const h = S.halaman[L.i], d = L.d;
  if (!h) return null;
  simpanRiwayat();
  const it = {id: idBaru('i'), hal: h.id, x: 0, y: 0, warna: 'hitam', ...isi};
  const k = kotakItem(it, d);
  const geserN = S.item.filter(x => x.hal === h.id).length % 6;
  // tengah bagian halaman yang sedang terlihat di layar
  const pg = $('#lPanggung'), hal = $('#lHal');
  const atas = Math.max(0, pg.scrollTop - hal.offsetTop), bawah = Math.min(hal.offsetHeight, pg.scrollTop + pg.clientHeight - hal.offsetTop);
  const cy = bawah > atas ? (atas + bawah) / 2 / L.skala : d.h / 2;
  it.x = (d.w / 2 - k.w / 2 + geserN * 14) / d.w;
  it.y = (cy - k.h / 2 + geserN * 18) / d.h;
  jagaDalam(it);
  S.item.push(it);
  L.pilih = it.id;
  L.ketik = null;
  renderItem();
  perbaruiEditBar();
  perbaruiOverlay();
  return it;
}
function tambahTtd(t) {
  if (!dlgLihat.open || !t) return;
  const d = L.d;
  tambahItem({jenis: 'ttd', ttd: t.id, w: Math.min(170, d.w * 0.32) / d.w});
}
function ubahUkuran(it, f) {
  const d = L.d, k = kotakItem(it, d);
  const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
  if (it.jenis === 'ttd') it.w = klem(it.w * f, 0.04, 1);
  else if (it.jenis === 'teks') it.ukuran = klem(Math.round(it.ukuran * f * 2) / 2, 6, 96);
  else it.ukuran = klem(Math.round(it.ukuran * f), 8, 120);
  const k2 = kotakItem(it, d);
  it.x = (cx - k2.w / 2) / d.w;
  it.y = (cy - k2.h / 2) / d.h;
  jagaDalam(it);
}
let sudahPeringatHuruf = false;
function cekHuruf(t) {
  if (sudahPeringatHuruf) return;
  if (amankan(t) !== String(t).replace(/[\r\n\t]+/g, ' ')) { sudahPeringatHuruf = true; toast('Emoji dan huruf di luar abjad Latin belum didukung, akan tampil sebagai "?".'); }
}

// tombol alat di penampil
$('#tTeks').addEventListener('click', () => {
  if (!tambahItem({jenis: 'teks', teks: 'Ketik di sini', ukuran: 12})) return;
  const inp = $('#eTeks');
  inp.focus();
  inp.select();
});
$('#tTanggal').addEventListener('click', () => {
  const t = new Date();
  tambahItem({jenis: 'teks', teks: `${t.getDate()} ${BULAN[t.getMonth()]} ${t.getFullYear()}`, ukuran: 11});
});
$('#tCentang').addEventListener('click', () => tambahItem({jenis: 'centang', ukuran: 16}));
$('#tSilang').addEventListener('click', () => tambahItem({jenis: 'silang', ukuran: 16}));
$('#tTtd').addEventListener('click', e => {
  const m = $('#menuTtd');
  if (!m.hidden) { m.hidden = true; return; }
  const daftar = [...S.ttd.values()].filter(t => t.simpan);
  if (!daftar.length) { bukaTtd(tambahTtd); return; }
  m.innerHTML = daftar.map(t => `<button type="button" class="t" data-pakai-ttd="${t.id}" aria-label="Pakai tanda tangan ini"><img src="${t.data}" alt=""></button>`).join('') +
    `<button type="button" class="btn kecil" data-ttd-baru style="width:100%">${IKON.plus}Buat tanda tangan baru</button>`;
  const b = e.currentTarget;
  m.style.left = Math.max(8, Math.min(b.offsetLeft, dlgLihat.clientWidth - 250)) + 'px';
  m.style.top = b.offsetTop + b.offsetHeight + 6 + 'px';
  m.hidden = false;
});
$('#menuTtd').addEventListener('click', e => {
  const p = e.target.closest('[data-pakai-ttd]');
  if (p) { $('#menuTtd').hidden = true; tambahTtd(S.ttd.get(p.dataset.pakaiTtd)); return; }
  if (e.target.closest('[data-ttd-baru]')) { $('#menuTtd').hidden = true; bukaTtd(tambahTtd); }
});
document.addEventListener('pointerdown', e => {
  const m = $('#menuTtd');
  if (!m.hidden && !e.target.closest('#menuTtd, #tTtd')) m.hidden = true;
});

// ubah isian yang dipilih
$('#eTeks').addEventListener('input', e => {
  const it = itemAktif();
  if (!it || it.jenis !== 'teks') return;
  if (L.ketik !== it.id) { simpanRiwayat(); L.ketik = it.id; }
  it.teks = e.target.value.slice(0, 300);
  cekHuruf(it.teks);
  const el = elItem(it.id);
  if (el) { el.querySelector('.tx').textContent = amankan(it.teks) || ' '; jagaDalam(it); posisikan(el, it); }
});
$('#eTeks').addEventListener('blur', () => { L.ketik = null; perbaruiOverlay(); });
$('#eTeks').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
function ubahDipilih(fn) {
  const it = itemAktif();
  if (!it) return;
  simpanRiwayat();
  fn(it);
  const el = elItem(it.id);
  if (el) posisikan(el, it);
  perbaruiEditBar();
  perbaruiOverlay();
}
$('#eKecil').addEventListener('click', () => ubahDipilih(it => ubahUkuran(it, 1 / 1.15)));
$('#eBesar').addEventListener('click', () => ubahDipilih(it => ubahUkuran(it, 1.15)));
$('#eWarna').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) ubahDipilih(it => { it.warna = b.dataset.w; }); });
$('#eHapus').addEventListener('click', () => { if (L.pilih) hapusItem(L.pilih); });

// geser dan ubah ukuran dengan mouse atau jari
let gi = null;
$('#lPanggung').addEventListener('pointerdown', e => {
  const el = e.target.closest('.item');
  if (!el) { pilihItem(null); return; }
  if (e.button > 0) return;
  if (e.target.closest('.del')) { e.preventDefault(); hapusItem(el.dataset.id); return; }
  const it = S.item.find(x => x.id === el.dataset.id);
  if (!it) return;
  e.preventDefault();
  if (L.pilih !== it.id) pilihItem(it.id);
  el.focus({preventScroll: true});
  el.setPointerCapture(e.pointerId);
  gi = {it, el, pid: e.pointerId, x0: e.clientX, y0: e.clientY, k: kotakItem(it, L.d), ukuranAwal: it.ukuran, mode: e.target.closest('.gagang') ? 'ukuran' : 'posisi', jalan: false};
});
$('#lPanggung').addEventListener('pointermove', e => {
  if (!gi || e.pointerId !== gi.pid) return;
  const mx = e.clientX - gi.x0, my = e.clientY - gi.y0;
  if (!gi.jalan) { if (Math.hypot(mx, my) < 3) return; gi.jalan = true; simpanRiwayat(); }
  const dx = mx / L.skala, dy = my / L.skala, d = L.d, it = gi.it, k = gi.k;
  if (gi.mode === 'posisi') {
    it.x = klem((k.x + dx) / d.w, 0, Math.max(0, 1 - k.w / d.w));
    it.y = klem((k.y + dy) / d.h, 0, Math.max(0, 1 - k.h / d.h));
  } else {
    // proyeksikan pojok baru ke garis diagonal supaya perbandingan tetap
    const f = Math.max(0.05, (k.w * (k.w + dx) + k.h * (k.h + dy)) / (k.w * k.w + k.h * k.h));
    if (it.jenis === 'ttd') {
      const rasio = k.h / k.w;
      const maks = Math.min(d.w - k.x, (d.h - k.y) / rasio);
      it.w = klem(k.w * f, Math.min(24, maks), maks) / d.w;
    } else if (it.jenis === 'teks') it.ukuran = klem(Math.round(gi.ukuranAwal * f * 2) / 2, 6, 96);
    else it.ukuran = klem(Math.round(gi.ukuranAwal * f), 8, Math.min(120, d.w - k.x, d.h - k.y));
    jagaDalam(it);
  }
  posisikan(gi.el, it);
});
function akhiriGeserItem(e) {
  if (!gi || (e && e.pointerId !== gi.pid)) return;
  const jalan = gi.jalan;
  gi = null;
  if (jalan) perbaruiOverlay();
}
$('#lPanggung').addEventListener('pointerup', akhiriGeserItem);
$('#lPanggung').addEventListener('pointercancel', akhiriGeserItem);
$('#lPanggung').addEventListener('dblclick', e => {
  const el = e.target.closest('.item');
  const it = el && S.item.find(x => x.id === el.dataset.id);
  if (it?.jenis === 'teks') { const inp = $('#eTeks'); inp.focus(); inp.select(); }
});

// navigasi dan aksi halaman di penampil
function keHal(i) {
  if (i < 0 || i >= S.halaman.length || i === L.i) return;
  pilihItem(null);
  L.i = i;
  gambarLihat();
}
$('#lSebelum').addEventListener('click', () => keHal(L.i - 1));
$('#lSesudah').addEventListener('click', () => keHal(L.i + 1));
$('#lPutarKiri').addEventListener('click', () => { const h = S.halaman[L.i]; if (h) { putarHal([h.id], -90); gambarLihat(); } });
$('#lPutarKanan').addEventListener('click', () => { const h = S.halaman[L.i]; if (h) { putarHal([h.id], 90); gambarLihat(); } });
$('#lHapus').addEventListener('click', () => {
  const h = S.halaman[L.i];
  if (!h) return;
  L.pilih = null;
  hapusHal([h.id]);
  if (!S.halaman.length) { if (dlgLihat.open) dlgLihat.close(); return; }
  L.i = Math.min(L.i, S.halaman.length - 1);
  gambarLihat();
});
dlgLihat.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, select') || $('#dlgTtd').open) return;
  const it = itemAktif();
  if (it && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); hapusItem(it.id); return; }
  if (it && e.key.startsWith('Arrow')) {
    e.preventDefault();
    const now = Date.now();
    if (now - L.nudge > 900) simpanRiwayat();
    L.nudge = now;
    const step = e.shiftKey ? 10 : 1;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    it.x += dx / L.d.w; it.y += dy / L.d.h;
    jagaDalam(it);
    const el = elItem(it.id);
    if (el) posisikan(el, it);
    clearTimeout(L.tNudge);
    L.tNudge = setTimeout(perbaruiOverlay, 400);
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); keHal(L.i - 1); }
  else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); keHal(L.i + 1); }
});
dlgLihat.addEventListener('cancel', e => {
  if (L.pilih) { e.preventDefault(); pilihItem(null); }
});
dlgLihat.addEventListener('close', () => {
  pilihItem(null);
  L.token++;
  L.besar?.bmp.close?.();
  L.besar = null;
  $('#menuTtd').hidden = true;
  perbaruiOverlay();
  perbaruiPanel();
  const h = S.halaman[L.i];
  if (h) grid.querySelector(`.hal[data-id="${h.id}"]`)?.focus({preventScroll: false});
});
let tUkur;
window.addEventListener('resize', () => {
  clearTimeout(tUkur);
  tUkur = setTimeout(() => {
    if (dlgLihat.open) gambarLihat();
    if ($('#dlgTtd').open && T.mode === 'gambar') siapPad();
  }, 160);
});

// ---------- buat tanda tangan ----------
const T = {mode: 'gambar', garis: [], aktif: null, warna: '#111827', tebal: 3.4, setelah: null, foto: null, tinta: 'asli', hasil: null};
const pad = $('#pad');
function bukaTtd(setelah) {
  T.setelah = setelah || null;
  T.garis = []; T.aktif = null; T.foto = null; T.hasil = null;
  $('#ttdFile').value = '';
  $('#ttdPratinjau').innerHTML = '<span class="hint">Foto tanda tangan di kertas putih, terang, dan tidak miring.</span>';
  $('#oTtdPeka').textContent = $('#ttdPeka').value;
  setModeTtd('gambar');
  bukaDialog($('#dlgTtd'));
  requestAnimationFrame(siapPad);
}
function setModeTtd(m) {
  T.mode = m;
  $$('#ttdMode [data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
  $('#ttdGambar').hidden = m !== 'gambar';
  $('#ttdFoto').hidden = m !== 'foto';
  if (m === 'gambar') requestAnimationFrame(siapPad);
}
function siapPad() {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = pad.clientWidth, h = pad.clientHeight;
  if (!w || !h) return;
  pad.width = Math.round(w * dpr);
  pad.height = Math.round(h * dpr);
  pad.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  gambarPad();
}
function lukisGaris(c, p, k) {
  c.strokeStyle = T.warna; c.fillStyle = T.warna;
  c.lineWidth = T.tebal * k; c.lineCap = 'round'; c.lineJoin = 'round';
  if (p.length === 1) { c.beginPath(); c.arc(p[0][0] * k, p[0][1] * k, T.tebal * k / 2, 0, Math.PI * 2); c.fill(); return; }
  c.beginPath();
  c.moveTo(p[0][0] * k, p[0][1] * k);
  for (let i = 1; i < p.length - 1; i++) {
    const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
    c.quadraticCurveTo(p[i][0] * k, p[i][1] * k, mx * k, my * k);
  }
  const a = p[p.length - 1];
  c.lineTo(a[0] * k, a[1] * k);
  c.stroke();
}
let rafPad = 0;
function gambarPad() {
  rafPad = 0;
  const c = pad.getContext('2d');
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pad.width, pad.height); c.restore();
  for (const g of T.garis) lukisGaris(c, g, 1);
}
const mintaGambarPad = () => { if (!rafPad) rafPad = requestAnimationFrame(gambarPad); };
pad.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  e.preventDefault();
  pad.setPointerCapture(e.pointerId);
  const r = pad.getBoundingClientRect();
  T.aktif = [[e.clientX - r.left, e.clientY - r.top]];
  T.aktif.pid = e.pointerId;
  T.garis.push(T.aktif);
  mintaGambarPad();
});
pad.addEventListener('pointermove', e => {
  if (!T.aktif || e.pointerId !== T.aktif.pid) return;
  const r = pad.getBoundingClientRect();
  for (const ev of (e.getCoalescedEvents?.() || [e])) {
    const x = ev.clientX - r.left, y = ev.clientY - r.top, a = T.aktif[T.aktif.length - 1];
    if (Math.hypot(x - a[0], y - a[1]) >= 1.2) T.aktif.push([x, y]);
  }
  mintaGambarPad();
});
const selesaiGaris = e => { if (T.aktif && e.pointerId === T.aktif.pid) T.aktif = null; };
pad.addEventListener('pointerup', selesaiGaris);
pad.addEventListener('pointercancel', selesaiGaris);
$('#padUndo').addEventListener('click', () => { T.garis.pop(); gambarPad(); });
$('#padHapus').addEventListener('click', () => { T.garis = []; gambarPad(); });
$('#padWarna').addEventListener('click', e => {
  const b = e.target.closest('[data-w]'); if (!b) return;
  T.warna = b.dataset.w;
  $$('#padWarna [data-w]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  gambarPad();
});
$('#padTebal').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  T.tebal = Number(b.dataset.t);
  $$('#padTebal [data-t]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  gambarPad();
});
$('#ttdMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setModeTtd(b.dataset.m); });
// potong bagian kosong di sekeliling tanda tangan
function potong(cv, sisa = 6, maksLebar = 900) {
  const w = cv.width, h = cv.height;
  const d = cv.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    const r = y * w * 4;
    for (let x = 0; x < w; x++) if (d[r + x * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - sisa); y0 = Math.max(0, y0 - sisa);
  x1 = Math.min(w - 1, x1 + sisa); y1 = Math.min(h - 1, y1 + sisa);
  const tw = x1 - x0 + 1, th = y1 - y0 + 1, k = Math.min(1, maksLebar / tw, 500 / th);
  const o = document.createElement('canvas');
  o.width = Math.max(1, Math.round(tw * k)); o.height = Math.max(1, Math.round(th * k));
  const c = o.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(cv, x0, y0, tw, th, 0, 0, o.width, o.height);
  return {data: o.toDataURL('image/png'), w: o.width, h: o.height};
}
function eksporPad() {
  if (!T.garis.length) return null;
  const k = 3, cv = document.createElement('canvas');
  cv.width = Math.round(pad.clientWidth * k); cv.height = Math.round(pad.clientHeight * k);
  const c = cv.getContext('2d');
  for (const g of T.garis) lukisGaris(c, g, k);
  return potong(cv, 8);
}
async function muatFotoTtd(file) {
  if (!file) return;
  try {
    const bmp = await dekodeGambar(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
    const c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close?.();
    T.foto = cv;
    setModeTtd('foto');
    prosesFotoTtd();
  } catch (e) {
    toast('Foto tidak bisa dibaca. Coba foto JPG atau PNG.');
  }
}
function prosesFotoTtd() {
  if (!T.foto) return;
  const w = T.foto.width, h = T.foto.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d', {willReadFrequently: true});
  c.drawImage(T.foto, 0, 0);
  const im = c.getImageData(0, 0, w, h), p = im.data;
  const v = terangRata(cv, p);
  const batas = 255 * Number($('#ttdPeka').value) / 100;
  const tinta = T.tinta === 'asli' ? null : [1, 3, 5].map(i => parseInt(T.tinta.slice(i, i + 2), 16));
  for (let i = 0, j = 0; j < v.length; i += 4, j++) {
    const a = klem((batas - v[j]) / 40, 0, 1);
    if (tinta) { p[i] = tinta[0]; p[i + 1] = tinta[1]; p[i + 2] = tinta[2]; }
    else {
      // warna asli, tapi bayangan kertas dihilangkan supaya tinta tetap tegas
      const l = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114, f = Math.min(1.6, v[j] / Math.max(l, 1)) * 0.82;
      p[i] = Math.min(255, p[i] * f); p[i + 1] = Math.min(255, p[i + 1] * f); p[i + 2] = Math.min(255, p[i + 2] * f);
    }
    p[i + 3] = Math.round(a * 255);
  }
  c.putImageData(im, 0, 0);
  T.hasil = potong(cv, 4);
  const box = $('#ttdPratinjau');
  if (!T.hasil) { box.innerHTML = '<span class="hint">Tanda tangan tidak terdeteksi. Geser "Bersihkan latar" ke kanan, atau pakai foto yang lebih terang.</span>'; return; }
  box.innerHTML = `<img src="${T.hasil.data}" alt="Pratinjau tanda tangan" style="max-width:100%;max-height:200px">`;
}
$('#ttdFile').addEventListener('change', e => muatFotoTtd(e.target.files[0]));
let rafPeka = 0;
$('#ttdPeka').addEventListener('input', e => {
  $('#oTtdPeka').textContent = e.target.value;
  if (!rafPeka) rafPeka = requestAnimationFrame(() => { rafPeka = 0; prosesFotoTtd(); });
});
$('#ttdTinta').addEventListener('click', e => {
  const b = e.target.closest('[data-w]'); if (!b) return;
  T.tinta = b.dataset.w;
  $$('#ttdTinta [data-w]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  prosesFotoTtd();
});
$('#ttdSimpan').addEventListener('click', () => {
  const r = T.mode === 'gambar' ? eksporPad() : T.hasil;
  if (!r) { toast(T.mode === 'gambar' ? 'Gambar tanda tanganmu dulu di kotak putih.' : 'Pilih foto tanda tangan dulu.'); return; }
  const t = {id: idBaru('t'), data: r.data, w: r.w, h: r.h, simpan: true};
  S.ttd.set(t.id, t);
  const tersimpan = [...S.ttd.values()].filter(x => x.simpan);
  while (tersimpan.length > 6) tersimpan.shift().simpan = false;
  simpanTtd();
  const f = T.setelah;
  T.setelah = null;
  $('#dlgTtd').close();
  perbaruiPanel();
  if (f) f(t);
  else toast('Tanda tangan siap. Klik halaman yang mau ditandatangani.');
});
$('#dlgTtd').addEventListener('close', () => { T.aktif = null; });
$('#buatTtd').addEventListener('click', () => bukaTtd(null));
function muatTtd() {
  try {
    const a = JSON.parse(localStorage.getItem(KUNCI_TTD)) || [];
    for (const t of a) {
      if (!t || typeof t.data !== 'string' || !t.data.startsWith('data:image/png') || !(t.w > 0) || !(t.h > 0)) continue;
      const id = typeof t.id === 'string' ? t.id : idBaru('t');
      S.ttd.set(id, {id, data: t.data, w: t.w, h: t.h, simpan: true});
    }
  } catch (e) { /* data rusak, abaikan */ }
}
function simpanTtd() {
  try {
    localStorage.setItem(KUNCI_TTD, JSON.stringify([...S.ttd.values()].filter(t => t.simpan).map(({id, data, w, h}) => ({id, data, w, h}))));
  } catch (e) { toast('Penyimpanan browser penuh. Tanda tangan hanya bisa dipakai selama halaman ini terbuka.'); }
}

// ---------- tarik-lepas, tempel, tombol atas ----------
let hitungSeret = 0;
const adaFileDiseret = e => [...(e.dataTransfer?.types || [])].includes('Files');
function terimaFile(files) {
  files = [...files];
  if (!files.length) return;
  if ($('#dlgTtd').open) { muatFotoTtd(files.find(f => /^image\//.test(f.type)) || files[0]); return; }
  if (dlgHasil.open) { toast('Tunggu sampai proses selesai, lalu tambahkan file lagi.'); return; }
  if (dlgLihat.open) dlgLihat.close();
  tambahFile(files);
}
window.addEventListener('dragenter', e => {
  if (!adaFileDiseret(e)) return;
  e.preventDefault();
  hitungSeret++;
  $('#dropmask').classList.add('on');
});
window.addEventListener('dragover', e => {
  if (!adaFileDiseret(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('dragleave', e => {
  if (!adaFileDiseret(e)) return;
  hitungSeret = Math.max(0, hitungSeret - 1);
  if (!hitungSeret) $('#dropmask').classList.remove('on');
});
window.addEventListener('drop', e => {
  if (!adaFileDiseret(e)) return;
  e.preventDefault();
  hitungSeret = 0;
  $('#dropmask').classList.remove('on');
  terimaFile(e.dataTransfer.files);
});
document.addEventListener('paste', e => {
  const files = [...(e.clipboardData?.files || [])];
  if (!files.length) return;
  if (e.target.closest?.('input, textarea')) return;
  e.preventDefault();
  terimaFile(files);
});
$('#drop').addEventListener('click', () => { S.alatAwal = null; $('#pilihFile').accept = TERIMA_SEMUA; });
$('#pilihFile').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; tambahFile(f); });
$('#tambah').addEventListener('click', () => bukaPemilih());
$('#ulang').addEventListener('click', () => {
  if (S.halaman.length && !confirm('Mulai ulang? Semua file dan perubahan yang belum disimpan akan dihapus dari layar.')) return;
  mulaiUlang();
});
$('#beranda').addEventListener('click', e => {
  e.preventDefault();
  if (S.halaman.length) {
    if (!confirm('Kembali ke halaman awal? File dan perubahan yang belum disimpan akan dihapus dari layar.')) return;
    mulaiUlang();
  } else window.scrollTo({top: 0, behavior: 'smooth'});
});
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return;
  if (e.target.closest?.('input, textarea, [contenteditable]') || dlgHasil.open || $('#dlgTtd').open) return;
  if (!S.riwayat.length) return;
  e.preventDefault();
  urungkan();
});
window.addEventListener('beforeunload', e => {
  if (S.halaman.length) { e.preventDefault(); e.returnValue = ''; }
});

// ---------- mulai ----------
muatTtd();
sinkronKontrol();
window.__alatPdfSiap = true;
window.__alatPdf = {S, O, L, T, bangun, tambahFile, pilihAlat, jalankan, bukaLihat, tambahItem, tambahTtd, siapFont, buatZip, parseRentang};
