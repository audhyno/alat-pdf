// Mengubah Word (.docx), Excel (.xlsx/.csv), dan PowerPoint (.pptx) ke PDF langsung di browser.
// Dokumen digambar ulang di halaman tersembunyi, difoto per halaman, lalu disusun jadi PDF
// dengan lapisan teks tak terlihat supaya isinya tetap bisa dicari dan disalin.
import {domToCanvas} from './vendor/office/modern-screenshot.mjs';

const BASE = new URL('./vendor/office/', import.meta.url).href;
const PDFJS = new URL('./vendor/pdfjs/', import.meta.url).href;
const {PDFDocument, StandardFonts} = window.PDFLib;
const PX = 0.75; // 1 px CSS = 0,75 pt
const DPI = 96;

const gagal = pesan => Object.assign(new Error(pesan), {pesan});
const jeda = (ms = 0) => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const klem = (v, a, b) => Math.min(b, Math.max(a, v));

const skrip = new Map();
function muatSkrip(nama) {
  if (!skrip.has(nama)) skrip.set(nama, new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = BASE + nama;
    s.onload = res;
    s.onerror = () => { skrip.delete(nama); rej(gagal('Komponen konversi gagal dimuat. Periksa koneksi internet lalu coba lagi.')); };
    document.head.append(s);
  }));
  return skrip.get(nama);
}

// Huruf pengganti yang ukurannya sama persis dengan huruf Office, dipakai kalau perangkat tidak punya hurufnya.
const PENGGANTI = [
  ['Calibri', 'carlito'], ['Calibri Light', 'carlito'], ['Carlito', 'carlito'],
  ['Cambria', 'caladea'], ['Caladea', 'caladea'],
  ['Times New Roman', 'tinos'], ['Times', 'tinos'], ['Tinos', 'tinos'],
  ['Arial', 'arimo'], ['Helvetica', 'arimo'], ['Arimo', 'arimo'], ['Liberation Sans', 'arimo'],
  ['Courier New', 'cousine'], ['Cousine', 'cousine'],
];
let hurufSiap = null;
function siapkanHuruf() {
  if (hurufSiap) return hurufSiap;
  let css = '';
  for (const [fam, f] of PENGGANTI) for (const w of [400, 700]) for (const st of ['normal', 'italic']) {
    const lokal = fam + (w === 700 ? ' Bold' : '') + (st === 'italic' ? ' Italic' : '');
    css += `@font-face{font-family:"${fam}";font-style:${st};font-weight:${w};font-display:block;src:local("${lokal}"),url("${BASE}fonts/${f}-latin-${w}-${st}.woff2") format("woff2")}\n`;
  }
  const st = document.createElement('style');
  st.dataset.office = '';
  st.textContent = css;
  document.head.append(st);
  hurufSiap = Promise.all(['carlito', 'caladea', 'tinos', 'arimo'].map(f => document.fonts.load(`16px "${{carlito: 'Calibri', caladea: 'Cambria', tinos: 'Times New Roman', arimo: 'Arial'}[f]}"`).catch(() => null)));
  return hurufSiap;
}

function panggung() {
  const d = document.createElement('div');
  d.className = 'office-panggung';
  d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;left:-30000px;top:0;pointer-events:none;z-index:-1;background:#fff;color:#000;text-align:left;line-height:normal;font:16px/normal "Calibri",sans-serif;letter-spacing:normal;';
  document.body.append(d);
  return d;
}
async function tungguGambar(el) {
  const imgs = [...el.querySelectorAll('img')];
  await Promise.all(imgs.map(i => (i.complete ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; })).then(() => i.decode?.().catch(() => null))));
}

// ---------- foto halaman + lapisan teks ----------
function kumpulkanTeks(el) {
  const r0 = el.getBoundingClientRect(), k = r0.width / (el.offsetWidth || r0.width || 1);
  const runs = [], range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.nodeValue;
    if (!t || !t.trim()) continue;
    const css = getComputedStyle(n.parentElement);
    if (css.visibility === 'hidden' || css.display === 'none' || Number(css.opacity) === 0) continue;
    const re = /\S+/g;
    let m, cur = null;
    while ((m = re.exec(t))) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      const rs = range.getClientRects();
      if (!rs.length) continue;
      const r = rs[0];
      if (r.width < 0.5 || r.height < 0.5 || r.right < r0.left || r.left > r0.right || r.bottom < r0.top || r.top > r0.bottom) continue;
      if (cur && Math.abs(r.top - cur.top) < r.height * 0.5 && r.left >= cur.right - 1 && r.left - cur.right < r.height * 1.6) {
        cur.teks += ' ' + m[0]; cur.right = r.right; cur.bottom = Math.max(cur.bottom, r.bottom);
      } else {
        if (cur) runs.push(cur);
        cur = {teks: m[0], left: r.left, right: r.right, top: r.top, bottom: r.bottom};
      }
    }
    if (cur) runs.push(cur);
  }
  return runs.map(r => ({teks: r.teks, x: (r.left - r0.left) / k, y: (r.top - r0.top) / k, w: (r.right - r.left) / k, h: (r.bottom - r.top) / k}));
}
const cacheEnc = new Map();
function amankan(font, t) {
  let o = '';
  for (const ch of t.normalize('NFC')) {
    let ok = cacheEnc.get(ch);
    if (ok === undefined) { try { font.encodeText(ch); ok = true; } catch (e) { ok = false; } cacheEnc.set(ch, ok); }
    if (ok) o += ch;
    else {
      const dasar = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      let ok2 = false;
      try { if (dasar) { font.encodeText(dasar); ok2 = true; } } catch (e) { /* tetap ganti */ }
      o += ok2 ? dasar : '?';
    }
  }
  return o;
}
async function fotoHalaman(el, w, h, skala) {
  const cv = await domToCanvas(el, {
    width: w, height: h, scale: skala, backgroundColor: '#ffffff',
    style: {margin: '0', boxShadow: 'none', transform: 'none', left: '0', top: '0'},
    font: {preferredFormat: 'woff2'},
    fetch: {placeholderImage: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='},
    timeout: 30000,
  });
  const blob = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(gagal('Halaman terlalu besar untuk digambar di perangkat ini.')), 'image/jpeg', 0.88));
  cv.width = cv.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}
class Penyusun {
  async mulai() {
    this.doc = await PDFDocument.create();
    this.doc.setProducer('Alat PDF');
    this.doc.setCreator('Alat PDF');
    this.font = await this.doc.embedFont(StandardFonts.Helvetica);
  }
  async tambah(el, w, h, skala) {
    const teks = kumpulkanTeks(el);
    const jpg = await fotoHalaman(el, w, h, skala);
    const img = await this.doc.embedJpg(jpg);
    const pw = w * PX, ph = h * PX;
    const page = this.doc.addPage([pw, ph]);
    page.drawImage(img, {x: 0, y: 0, width: pw, height: ph});
    for (const r of teks) {
      const t = amankan(this.font, r.teks);
      const w1 = this.font.widthOfTextAtSize(t, 1);
      if (!w1) continue;
      const size = klem(Math.min((r.w * PX) / w1, r.h * PX * 1.15), 1, 400);
      const y = ph - (r.y + r.h * 0.8) * PX;
      try { page.drawText(t, {x: r.x * PX, y, size, font: this.font, opacity: 0}); } catch (e) { /* lewati */ }
    }
  }
  simpan() { return this.doc.save({useObjectStreams: true}); }
}

// ---------- Word ----------
function pecahTabel(tbl, batas, offsetTabel) {
  const rows = [...tbl.rows];
  let k = rows.findIndex(r => offsetTabel + r.offsetTop + r.offsetHeight > batas + 0.5);
  if (k <= 0) return null;
  // baris judul yang diulang di tiap halaman
  const judul = rows.filter(r => r.parentElement.tagName === 'THEAD');
  if (k <= judul.length) return null;
  const baru = tbl.cloneNode(false);
  for (const c of tbl.children) if (c.tagName === 'COLGROUP' || c.tagName === 'THEAD' || c.tagName === 'CAPTION') baru.append(c.cloneNode(true));
  const badan = (rows[k].parentElement.tagName === 'TBODY' ? rows[k].parentElement : document.createElement('tbody')).cloneNode(false);
  baru.append(badan);
  for (const r of rows.slice(k)) badan.append(r);
  return baru;
}
function pecahHalaman(sec) {
  const tinggi = parseFloat(getComputedStyle(sec).minHeight) || sec.offsetHeight;
  let s = sec, jaga = 0;
  while (s && jaga++ < 2000) {
    const art = s.querySelector(':scope > article');
    if (!art || s.offsetHeight <= tinggi + 1) { s.style.height = tinggi + 'px'; break; }
    const tetap = s.offsetHeight - art.offsetHeight;
    const batas = art.offsetTop + (tinggi - tetap);
    const anak = [...art.children];
    const i = anak.findIndex(c => c.offsetTop + c.offsetHeight > batas + 0.5);
    if (i < 0) { s.style.height = tinggi + 'px'; break; }
    let pindah = anak.slice(i);
    const c = anak[i];
    if (c.tagName === 'TABLE') {
      const sisa = pecahTabel(c, batas, c.offsetTop);
      if (sisa) pindah = [sisa, ...anak.slice(i + 1)];
      else if (i === 0) pindah = anak.slice(1);
    } else if (i === 0) pindah = anak.slice(1);
    if (!pindah.length) { s.style.height = tinggi + 'px'; break; }
    const baru = s.cloneNode(false);
    for (const x of s.children) {
      if (x === art) { const a2 = art.cloneNode(false); a2.append(...pindah); baru.append(a2); }
      else if (x.tagName === 'HEADER' || x.tagName === 'FOOTER') baru.append(x.cloneNode(true));
    }
    s.style.height = tinggi + 'px';
    s.after(baru);
    s = baru;
  }
}
// Bullet Word memakai huruf Symbol/Wingdings yang jarang ada di HP: ganti dengan karakter biasa.
const BULLET = {0xF0B7: '•', 0xF0A7: '▪', 0xF0A8: '◆', 0xF0D8: '➢', 0xF0FC: '✓', 0xF0FB: '✗', 0xF076: '❖', 0xF06E: '■', 0xF06F: '□', 0xF071: '❑', 0xF0E0: '→', 0xF0E8: '➔', 0xF0F0: '⇨', 0xF02D: '–', 0xF0A1: '○', 0xF09F: '•', 0xF0B2: '◇'};
function perbaikiGayaWord(gaya, isi) {
  for (const st of gaya.querySelectorAll('style')) {
    let css = st.textContent;
    css = css.replace(/content:\s*"([^"]*)"([^}]*?)font-family:\s*(?:"?(?:Symbol|Wingdings[^;"]*)"?)\s*;/g, (m, isiTeks, tengah) => {
      const baru = [...isiTeks].map(ch => { const c = ch.codePointAt(0); return c >= 0xF000 && c <= 0xF0FF ? (BULLET[c] || '•') : ch; }).join('');
      return `content: "${baru}"${tengah}font-family: inherit;`;
    });
    css = css.replace(/[-]/g, ch => BULLET[ch.codePointAt(0)] || '•');
    st.textContent = css;
  }
  // Gaya paragraf bawaan (biasanya "Normal") hanya dipasang ke paragraf yang punya kelas, jadi pasang ke yang belum punya.
  const css = [...gaya.querySelectorAll('style')].map(s => s.textContent).join('\n');
  const m = /\.docx p,\s*p\.(docx_[\w-]+) span/.exec(css);
  if (m) for (const p of isi.querySelectorAll('p')) if (![...p.classList].some(c => c.startsWith('docx_'))) p.classList.add(m[1]);
}
async function dariWord(buf, wadah, lapor) {
  lapor('Membaca dokumen Word…');
  await muatSkrip('jszip.min.js');
  await muatSkrip('docx-preview.min.js');
  const gaya = document.createElement('div'), isi = document.createElement('div');
  wadah.append(gaya, isi);
  try {
    await window.docx.renderAsync(buf, isi, gaya, {
      className: 'docx', inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: true,
      renderHeaders: true, renderFooters: true, renderFootnotes: true, renderEndnotes: true,
      useBase64URL: true, experimental: true, ignoreWidth: false, ignoreHeight: false,
    });
  } catch (e) {
    console.warn(e);
    throw gagal('File Word ini tidak bisa dibaca. Pastikan formatnya .docx dan tidak rusak atau dikunci password.');
  }
  perbaikiGayaWord(gaya, isi);
  await document.fonts.ready;
  await tungguGambar(isi);
  lapor('Menata halaman…');
  for (const s of [...isi.querySelectorAll(':scope > section.docx')]) pecahHalaman(s);
  return [...isi.querySelectorAll(':scope > section.docx')].map(el => ({el, w: el.offsetWidth, h: el.offsetHeight}));
}

// ---------- Excel ----------
const TEMA_BAWAAN = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];
const WARNA_INDEKS = ['000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '000000', 'FFFFFF', 'FF0000', '00FF00', '0000FF', 'FFFF00', 'FF00FF', '00FFFF', '800000', '008000', '000080', '808000', '800080', '008080', 'C0C0C0', '808080', '9999FF', '993366', 'FFFFCC', 'CCFFFF', '660066', 'FF8080', '0066CC', 'CCCCFF', '000080', 'FF00FF', 'FFFF00', '00FFFF', '800080', '800000', '008080', '0000FF', '00CCFF', 'CCFFFF', 'CCFFCC', 'FFFF99', '99CCFF', 'FF99CC', 'CC99FF', 'FFCC99', '3366FF', '33CCCC', '99CC00', 'FFCC00', 'FF9900', 'FF6600', '666699', '969696', '003366', '339966', '003300', '333300', '993300', '993366', '333399', '333333'];
function bacaTema(wb) {
  const xml = wb?.model?.themes?.theme1 || wb?._themes?.theme1 || '';
  const m = /<a:clrScheme[\s\S]*?<\/a:clrScheme>/.exec(xml);
  if (!m) return TEMA_BAWAAN;
  const ambil = tag => { const r = new RegExp(`<a:${tag}>[\\s\\S]*?(?:srgbClr val="([0-9A-Fa-f]{6})"|lastClr="([0-9A-Fa-f]{6})")`).exec(m[0]); return r ? (r[1] || r[2]).toUpperCase() : null; };
  const urut = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  return urut.map((t, i) => ambil(t) || TEMA_BAWAAN[i]);
}
function tint(hex, t) {
  if (!t) return hex;
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  const o = c.map(v => t < 0 ? v * (1 + t) : v + (255 - v) * t);
  return o.map(v => Math.round(klem(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
function warnaCss(c, tema, cadangan) {
  if (!c) return cadangan;
  if (c.argb && /^[0-9A-Fa-f]{8}$/.test(c.argb)) return '#' + c.argb.slice(2);
  if (c.theme !== undefined && tema[c.theme]) return '#' + tint(tema[c.theme], c.tint || 0);
  if (c.indexed !== undefined) { if (c.indexed === 64) return cadangan; if (WARNA_INDEKS[c.indexed]) return '#' + WARNA_INDEKS[c.indexed]; }
  return cadangan;
}
const nfDesimal = (v, d, grup) => v.toLocaleString('id-ID', {minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: grup});
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const adalahFormatTanggal = f => /[dmyhs]/i.test(String(f).replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')) && !/[0#?]/.test(String(f).replace(/"[^"]*"|\\./g, ''));
function serialKeTanggal(n) { return new Date(Math.round((n - 25569) * 86400000)); }
function formatTanggal(d, f) {
  const u = {y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds()};
  const ampm = /AM\/PM|A\/P/i.test(f);
  const tok = f.match(/"[^"]*"|\\.|yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|A\/P|\.0+|./gi) || [];
  let o = '';
  tok.forEach((t, i) => {
    const l = t.toLowerCase();
    const dekatJam = () => { for (let j = i - 1; j >= 0; j--) { const x = tok[j].toLowerCase(); if (/^h/.test(x)) return true; if (/^[dmy]/.test(x)) return false; } for (let j = i + 1; j < tok.length; j++) { const x = tok[j].toLowerCase(); if (/^s/.test(x)) return true; if (/^[dmyh]/.test(x)) return false; } return false; };
    if (t[0] === '"') o += t.slice(1, -1);
    else if (t[0] === '\\') o += t[1];
    else if (l === 'yyyy') o += u.y;
    else if (l === 'yy') o += String(u.y).slice(-2);
    else if (l === 'mmmmm') o += BLN[u.m][0];
    else if (l === 'mmmm') o += BLN[u.m];
    else if (l === 'mmm') o += BLN[u.m].slice(0, 3);
    else if (l === 'mm') o += dekatJam() ? String(u.mi).padStart(2, '0') : String(u.m + 1).padStart(2, '0');
    else if (l === 'm') o += dekatJam() ? u.mi : u.m + 1;
    else if (l === 'dddd') o += HARI[u.w];
    else if (l === 'ddd') o += HARI[u.w].slice(0, 3);
    else if (l === 'dd') o += String(u.d).padStart(2, '0');
    else if (l === 'd') o += u.d;
    else if (l === 'hh') o += String(ampm ? (u.h % 12 || 12) : u.h).padStart(2, '0');
    else if (l === 'h') o += ampm ? (u.h % 12 || 12) : u.h;
    else if (l === 'ss') o += String(u.s).padStart(2, '0');
    else if (l === 's') o += u.s;
    else if (l === 'am/pm') o += u.h < 12 ? 'AM' : 'PM';
    else if (l === 'a/p') o += u.h < 12 ? 'A' : 'P';
    else if (t[0] === '.') o += '';
    else o += t;
  });
  return o;
}
function formatAngka(v, fmt) {
  // hasil: {teks, warna}
  let f = String(fmt || 'General');
  if (/^general$/i.test(f) || f === '@') {
    if (Number.isInteger(v)) return {teks: Math.abs(v) < 1e11 ? String(v) : v.toExponential(5).replace('.', ',')};
    const s = Math.abs(v) >= 1e11 || (Math.abs(v) < 1e-9 && v !== 0) ? v.toExponential(5) : String(+v.toPrecision(10));
    return {teks: s.replace('.', ',')};
  }
  const bagian = f.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  let b = bagian[0], nilai = v;
  if (v < 0 && bagian[1] !== undefined) { b = bagian[1]; nilai = -v; }
  else if (v === 0 && bagian[2] !== undefined) b = bagian[2];
  let warna;
  b = b.replace(/\[(Red|Merah|Blue|Biru|Green|Hijau|Black|Hitam|White|Putih|Yellow|Kuning|Magenta|Cyan)\]/i, (_, w) => { warna = {red: '#c00', merah: '#c00', blue: '#00c', biru: '#00c', green: '#080', hijau: '#080', black: '#000', hitam: '#000', white: '#fff', putih: '#fff', yellow: '#cc0', kuning: '#cc0', magenta: '#c0c', cyan: '#0cc'}[w.toLowerCase()]; return ''; });
  b = b.replace(/\[\$([^\]-]*)(?:-[0-9A-Fa-f]+)?\]/g, (_, s) => `"${s}"`).replace(/\[[^\]]*\]/g, '');
  if (adalahFormatTanggal(b)) return {teks: formatTanggal(serialKeTanggal(v), b), warna};
  b = b.replace(/_./g, ' ').replace(/\*./g, '');
  const tanpaLit = b.replace(/"[^"]*"|\\./g, '');
  const persen = (tanpaLit.match(/%/g) || []).length;
  nilai *= Math.pow(100, persen);
  const m = /[0#?][0#?,.\s]*(?:E[+-][0#]+)?/i.exec(tanpaLit);
  if (!m) return {teks: b.replace(/"([^"]*)"/g, '$1').replace(/\\(.)/g, '$1'), warna};
  let pola = m[0].trim();
  const ilmiah = /E[+-]/i.test(pola);
  let skala = 0;
  while (/,$/.test(pola)) { pola = pola.slice(0, -1); skala++; }
  nilai /= Math.pow(1000, skala);
  const titik = pola.indexOf('.');
  const desimal = titik < 0 ? 0 : (pola.slice(titik + 1).match(/[0#?]/g) || []).length;
  const grup = /[0#?],[0#?]/.test(pola);
  let angka;
  if (ilmiah) angka = nilai.toExponential(desimal).replace('.', ',').replace(/e\+?/, 'E+').replace('E+-', 'E-');
  else {
    angka = nfDesimal(nilai, desimal, grup);
    const wajib = (pola.split('.')[0].match(/0/g) || []).length;
    if (wajib > 1) {
      const [bulat, pec] = angka.split(','), neg = bulat.startsWith('-');
      angka = (neg ? '-' : '') + bulat.replace('-', '').padStart(wajib, '0') + (pec !== undefined ? ',' + pec : '');
    }
    if (wajib === 0 && Math.abs(nilai) < 1) angka = angka.replace(/^(-?)0(?=,|$)/, '$1');
  }
  // susun kembali: tulisan sebelum dan sesudah pola angka
  let o = '', sudah = false;
  const tk = b.match(/"[^"]*"|\\.|[0#?][0#?,.\s]*(?:E[+-][0#]+)?|./gi) || [];
  for (const t of tk) {
    if (t[0] === '"') o += t.slice(1, -1);
    else if (t[0] === '\\') o += t[1];
    else if (/^[0#?]/.test(t)) { if (!sudah) { o += angka; sudah = true; } }
    else o += t;
  }
  return {teks: o.trim() === '' ? angka : o, warna};
}
// Penghitung rumus sederhana untuk file yang tidak menyimpan hasil rumus (misalnya buatan aplikasi lain).
function hitungRumus(ws, rumus, dalam = 0) {
  if (dalam > 30) return undefined;
  const tk = String(rumus).replace(/^=/, '').match(/\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\d+(?:\.\d+)?(?:E[+-]?\d+)?|"[^"]*"|[A-Z][A-Z0-9.]*(?=\()|<=|>=|<>|[-+*/^&(),:<>=%]|\S/gi) || [];
  let i = 0;
  const lihat = () => tk[i], ambil = () => tk[i++];
  const nilaiAlamat = a => {
    const c = ws.getCell(a.replace(/\$/g, ''));
    let v = c.value;
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('formula' in v || 'sharedFormula' in v) v = v.result !== undefined ? v.result : hitungRumus(ws, c.formula, dalam + 1);
      else if (v.richText) v = v.richText.map(x => x.text).join('');
      else if ('result' in v) v = v.result;
      else v = undefined;
    }
    if (v instanceof Date) v = v.getTime() / 86400000 + 25569;
    return v;
  };
  const rentang = r => {
    const a = parseAlamat(r);
    if (!a || (a.r2 - a.r1 + 1) * (a.c2 - a.c1 + 1) > 200000) return [];
    const o = [];
    for (let rr = a.r1; rr <= a.r2; rr++) for (let cc = a.c1; cc <= a.c2; cc++) o.push(nilaiAlamat(ws.getCell(rr, cc).address));
    return o;
  };
  const angka = v => typeof v === 'number' ? v : typeof v === 'boolean' ? +v : v === undefined || v === null || v === '' ? 0 : isFinite(+v) ? +v : NaN;
  const FN = {
    SUM: a => a.flat().filter(x => typeof x === 'number').reduce((s, x) => s + x, 0),
    AVERAGE: a => { const n = a.flat().filter(x => typeof x === 'number'); return n.length ? n.reduce((s, x) => s + x, 0) / n.length : NaN; },
    MIN: a => Math.min(...a.flat().filter(x => typeof x === 'number')),
    MAX: a => Math.max(...a.flat().filter(x => typeof x === 'number')),
    COUNT: a => a.flat().filter(x => typeof x === 'number').length,
    COUNTA: a => a.flat().filter(x => x !== undefined && x !== null && x !== '').length,
    ROUND: a => { const k = Math.pow(10, angka(a[1]) || 0); return Math.round(angka(a[0]) * k) / k; },
    ROUNDUP: a => { const k = Math.pow(10, angka(a[1]) || 0); return Math.ceil(angka(a[0]) * k) / k; },
    ROUNDDOWN: a => { const k = Math.pow(10, angka(a[1]) || 0); return Math.floor(angka(a[0]) * k) / k; },
    ABS: a => Math.abs(angka(a[0])), INT: a => Math.floor(angka(a[0])),
    IF: a => (a[0] && a[0] !== 0 ? a[1] : a[2] ?? false),
    CONCATENATE: a => a.flat().map(x => x ?? '').join(''), CONCAT: a => a.flat().map(x => x ?? '').join(''),
    PRODUCT: a => a.flat().filter(x => typeof x === 'number').reduce((s, x) => s * x, 1),
  };
  const primer = () => {
    const t = ambil();
    if (t === undefined) throw 0;
    if (t === '(') { const v = banding(); ambil(); return v; }
    if (t === '-') return -angka(primer());
    if (t === '+') return angka(primer());
    if (t[0] === '"') return t.slice(1, -1);
    if (/^\d/.test(t)) return parseFloat(t);
    if (/^(TRUE|FALSE)$/i.test(t)) return /^TRUE$/i.test(t);
    if (/^\$?[A-Z]{1,3}\$?\d+:/i.test(t)) return rentang(t);
    if (/^\$?[A-Z]{1,3}\$?\d+$/i.test(t)) return nilaiAlamat(t);
    if (lihat() === '(') {
      ambil();
      const args = [];
      if (lihat() !== ')') { do { args.push(banding()); } while (lihat() === ',' && ambil()); }
      ambil();
      const f = FN[t.toUpperCase()];
      if (!f) throw 0;
      return f(args);
    }
    throw 0;
  };
  const persen = () => { let v = primer(); while (lihat() === '%') { ambil(); v = angka(v) / 100; } return v; };
  const pangkat = () => { let v = persen(); while (lihat() === '^') { ambil(); v = Math.pow(angka(v), angka(persen())); } return v; };
  const kali = () => { let v = pangkat(); while (lihat() === '*' || lihat() === '/') { const o = ambil(), w = angka(pangkat()); v = o === '*' ? angka(v) * w : angka(v) / w; } return v; };
  const tambah = () => { let v = kali(); while (lihat() === '+' || lihat() === '-') { const o = ambil(), w = angka(kali()); v = o === '+' ? angka(v) + w : angka(v) - w; } return v; };
  const sambung = () => { let v = tambah(); while (lihat() === '&') { ambil(); v = String(v ?? '') + String(tambah() ?? ''); } return v; };
  const banding = () => {
    let v = sambung();
    while (['=', '<', '>', '<=', '>=', '<>'].includes(lihat())) {
      const o = ambil(), w = sambung();
      v = {'=': v == w, '<': v < w, '>': v > w, '<=': v <= w, '>=': v >= w, '<>': v != w}[o];
    }
    return v;
  };
  try {
    const v = banding();
    if (i < tk.length) return undefined;
    if (typeof v === 'number' && !isFinite(v)) return undefined;
    return Array.isArray(v) ? undefined : v;
  } catch (e) { return undefined; }
}
function nilaiSel(cell, ws) {
  let v = cell.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v || 'formula' in v || 'sharedFormula' in v) v = v.result !== undefined ? v.result : (ws ? hitungRumus(ws, cell.formula) : undefined);
    else if (v.richText) return {rich: v.richText};
    else if ('text' in v && 'hyperlink' in v) v = v.text;
    else if ('error' in v) v = v.error;
  }
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if (v.richText) return {rich: v.richText};
    if ('error' in v) v = v.error;
    else v = '';
  }
  return {v};
}
function gayaFont(f, tema) {
  if (!f) return '';
  let s = '';
  if (f.name) s += `font-family:'${String(f.name).replace(/['"<>;]/g, '')}','Calibri',sans-serif;`;
  if (f.size) s += `font-size:${f.size}pt;`;
  if (f.bold) s += 'font-weight:700;';
  if (f.italic) s += 'font-style:italic;';
  const dec = [f.underline ? 'underline' : '', f.strike ? 'line-through' : ''].filter(Boolean).join(' ');
  if (dec) s += `text-decoration:${dec};`;
  const c = warnaCss(f.color, tema, null);
  if (c) s += `color:${c};`;
  if (f.vertAlign === 'superscript') s += 'vertical-align:super;font-size:smaller;';
  if (f.vertAlign === 'subscript') s += 'vertical-align:sub;font-size:smaller;';
  return s;
}
const GARIS = {thin: '1px solid', hair: '1px solid', medium: '2px solid', thick: '3px solid', double: '3px double', dotted: '1px dotted', dashed: '1px dashed', mediumDashed: '2px dashed', dashDot: '1px dashed', mediumDashDot: '2px dashed', dashDotDot: '1px dotted', mediumDashDotDot: '2px dotted', slantDashDot: '2px dashed'};
const kolomHuruf = s => s.toUpperCase().split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0);
function parseAlamat(a) {
  const m = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i.exec(String(a).trim().replace(/^'?[^!]*'?!/, ''));
  if (!m) return null;
  const c1 = kolomHuruf(m[1]), r1 = +m[2], c2 = m[3] ? kolomHuruf(m[3]) : c1, r2 = m[4] ? +m[4] : r1;
  return {r1: Math.min(r1, r2), r2: Math.max(r1, r2), c1: Math.min(c1, c2), c2: Math.max(c1, c2)};
}
function lembarExcel(ws, wb, tema) {
  // batas data yang dipakai
  let rMax = 0, cMax = 0;
  ws.eachRow({includeEmpty: false}, (row, r) => {
    row.eachCell({includeEmpty: false}, (cell, c) => {
      const ada = (cell.value !== null && cell.value !== undefined && cell.value !== '') || (cell.fill && cell.fill.pattern && cell.fill.pattern !== 'none') || (cell.border && Object.keys(cell.border).length);
      if (ada) { if (r > rMax) rMax = r; if (c > cMax) cMax = c; }
    });
  });
  const gabung = [];
  for (const m of (ws.model?.merges || [])) { const a = parseAlamat(m); if (a) { gabung.push(a); rMax = Math.max(rMax, a.r2); cMax = Math.max(cMax, a.c2); } }
  const gambar = [];
  for (const g of (ws.getImages?.() || [])) {
    const img = wb.getImage(Number(g.imageId));
    if (!img?.buffer && !img?.base64) continue;
    gambar.push({g, img});
    const tl = g.range?.tl; const br = g.range?.br;
    if (tl) { rMax = Math.max(rMax, Math.ceil((br?.nativeRow ?? tl.nativeRow ?? tl.row) + 1)); cMax = Math.max(cMax, Math.ceil((br?.nativeCol ?? tl.nativeCol ?? tl.col) + 1)); }
  }
  let r1 = 1, c1 = 1, r2 = rMax, c2 = cMax;
  const area = ws.pageSetup?.printArea && parseAlamat(String(ws.pageSetup.printArea).split(',')[0]);
  if (area) ({r1, r2, c1, c2} = area);
  if (!r2 || !c2) return null;
  r2 = Math.min(r2, r1 + 4999); c2 = Math.min(c2, c1 + 199);
  const lebarKol = [], tinggiBaris = [];
  for (let c = c1; c <= c2; c++) {
    const col = ws.getColumn(c);
    const w = col.hidden ? 0 : (col.width ?? ws.properties?.defaultColWidth ?? 8.43);
    lebarKol.push(w ? Math.round(w * 7 + 5) : 0);
  }
  const defH = (ws.properties?.defaultRowHeight || 15) * 4 / 3;
  const peta = new Map(), tertutup = new Set();
  for (const g of gabung) {
    if (g.r1 < r1 || g.c1 < c1 || g.r1 > r2 || g.c1 > c2) continue;
    peta.set(`${g.r1},${g.c1}`, {rs: Math.min(g.r2, r2) - g.r1 + 1, cs: Math.min(g.c2, c2) - g.c1 + 1});
    for (let r = g.r1; r <= Math.min(g.r2, r2); r++) for (let c = g.c1; c <= Math.min(g.c2, c2); c++) if (r !== g.r1 || c !== g.c1) tertutup.add(`${r},${c}`);
  }
  let html = `<table class="xl" style="border-collapse:collapse;table-layout:fixed;width:${lebarKol.reduce((a, b) => a + b, 0)}px"><colgroup>${lebarKol.map(w => `<col style="width:${w}px">`).join('')}</colgroup><tbody>`;
  for (let r = r1; r <= r2; r++) {
    const row = ws.getRow(r);
    const h = row.hidden ? 0 : (row.height ? row.height * 4 / 3 : defH);
    tinggiBaris.push(h);
    if (!h) { html += '<tr style="display:none"></tr>'; continue; }
    html += `<tr data-r="${r}" style="height:${h.toFixed(1)}px">`;
    for (let c = c1; c <= c2; c++) {
      if (tertutup.has(`${r},${c}`)) continue;
      if (!lebarKol[c - c1]) { html += '<td style="display:none"></td>'; continue; }
      const cell = row.getCell(c), g = peta.get(`${r},${c}`);
      const {v, rich} = nilaiSel(cell, ws);
      let isi = '', rata = 'left', warnaAngka;
      if (rich) isi = rich.map(x => `<span style="${gayaFont(x.font, tema)}">${esc(x.text)}</span>`).join('');
      else if (v instanceof Date) { isi = esc(formatTanggal(v, adalahFormatTanggal(cell.numFmt || '') ? cell.numFmt.replace(/\[[^\]]*\]/g, '') : 'dd/mm/yyyy')); rata = 'right'; }
      else if (typeof v === 'number') { const f = formatAngka(v, cell.numFmt); isi = esc(f.teks); warnaAngka = f.warna; rata = 'right'; }
      else if (typeof v === 'boolean') { isi = v ? 'TRUE' : 'FALSE'; rata = 'center'; }
      else if (v !== null && v !== undefined) isi = esc(String(v));
      const al = cell.alignment || {};
      if (al.horizontal && al.horizontal !== 'general') rata = {centerContinuous: 'center', distributed: 'justify', fill: 'left'}[al.horizontal] || al.horizontal;
      const va = al.vertical === 'top' ? 'top' : al.vertical === 'middle' || al.vertical === 'center' ? 'middle' : 'bottom';
      let st = `text-align:${rata};vertical-align:${va};` + gayaFont(cell.font, tema);
      if (warnaAngka) st += `color:${warnaAngka};`;
      st += al.wrapText ? 'white-space:pre-wrap;word-wrap:break-word;' : 'white-space:pre;';
      if (al.indent) st += `padding-left:${2 + al.indent * 9}px;`;
      const fill = cell.fill;
      if (fill?.type === 'pattern' && fill.pattern && fill.pattern !== 'none') {
        const bg = warnaCss(fill.pattern === 'solid' ? fill.fgColor : (fill.fgColor || fill.bgColor), tema, null);
        if (bg) st += `background:${bg};`;
      } else if (fill?.type === 'gradient' && fill.stops?.length) {
        const bg = warnaCss(fill.stops[0].color, tema, null);
        if (bg) st += `background:${bg};`;
      }
      const bd = cell.border || {};
      for (const sisi of ['top', 'right', 'bottom', 'left']) {
        const x = bd[sisi];
        if (x?.style && GARIS[x.style]) st += `border-${sisi}:${GARIS[x.style]} ${warnaCss(x.color, tema, '#000')};`;
      }
      if (al.textRotation === 'vertical' || al.textRotation === 255) st += 'writing-mode:vertical-rl;text-orientation:upright;';
      else if (al.textRotation === 90) st += 'writing-mode:vertical-rl;transform:rotate(180deg);';
      else if (al.textRotation === -90 || al.textRotation === 180) st += 'writing-mode:vertical-rl;';
      html += `<td${g ? ` rowspan="${g.rs}" colspan="${g.cs}"` : ''} style="${st}">${isi}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  const ps = ws.pageSetup || {};
  return {nama: ws.name, html, lebar: lebarKol.reduce((a, b) => a + b, 0), lebarKol, tinggiBaris, r1, c1, gambar, ps, judul: ps.printTitlesRow ? parseAlamat(String(ps.printTitlesRow).replace(/^\$?(\d+):\$?(\d+)$/, 'A$1:A$2')) : null};
}
function parseCsv(teks) {
  teks = teks.replace(/^﻿/, '');
  const baris1 = teks.slice(0, teks.indexOf('\n') >>> 0 || teks.length);
  const pemisah = [',', ';', '\t', '|'].map(p => [p, baris1.split(p).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], sel = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const ch = teks[i];
    if (kutip) {
      if (ch === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; }
      else sel += ch;
    } else if (ch === '"' && sel === '') kutip = true;
    else if (ch === pemisah) { row.push(sel); sel = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && teks[i + 1] === '\n') i++; row.push(sel); rows.push(row); row = []; sel = ''; }
    else sel += ch;
  }
  if (sel !== '' || row.length) { row.push(sel); rows.push(row); }
  while (rows.length && rows[rows.length - 1].every(x => x === '')) rows.pop();
  return rows;
}
function lembarCsv(rows, nama) {
  if (!rows.length) return null;
  rows = rows.slice(0, 5000);
  const nKol = Math.min(200, Math.max(...rows.map(r => r.length)));
  const lebarKol = [];
  for (let c = 0; c < nKol; c++) {
    const maks = Math.max(...rows.slice(0, 300).map(r => String(r[c] ?? '').length));
    lebarKol.push(Math.round(klem(maks, 6, 50) * 7.2 + 12));
  }
  const angka = s => /^-?\d{1,3}([.,]\d{3})*([.,]\d+)?$|^-?\d+([.,]\d+)?$/.test(String(s).trim());
  let html = `<table class="xl" style="border-collapse:collapse;table-layout:fixed;width:${lebarKol.reduce((a, b) => a + b, 0)}px;font:10pt Calibri,sans-serif"><colgroup>${lebarKol.map(w => `<col style="width:${w}px">`).join('')}</colgroup><tbody>`;
  const tinggiBaris = [];
  rows.forEach((r, i) => {
    tinggiBaris.push(20);
    html += `<tr data-r="${i + 1}" style="height:20px">`;
    for (let c = 0; c < nKol; c++) {
      const v = r[c] ?? '';
      const st = `border:1px solid #bfc4cc;padding:1px 4px;white-space:pre-wrap;word-wrap:break-word;vertical-align:top;text-align:${i && angka(v) ? 'right' : 'left'};${i === 0 ? 'font-weight:700;background:#eef0f3;' : ''}`;
      html += `<td style="${st}">${esc(v)}</td>`;
    }
    html += '</tr>';
  });
  html += '</tbody></table>';
  return {nama, html, lebar: lebarKol.reduce((a, b) => a + b, 0), lebarKol, tinggiBaris, r1: 1, c1: 1, gambar: [], ps: {}, judul: {r1: 1, r2: 1}};
}
const KERTAS_XL = {1: [8.5, 11], 5: [8.5, 14], 8: [11.69, 16.54], 9: [8.27, 11.69], 11: [5.83, 8.27]};
async function dariExcel(buf, wadah, lapor, nama) {
  let lembar = [];
  const catatan = [];
  if (/\.csv$/i.test(nama)) {
    let teks = new TextDecoder('utf-8').decode(buf);
    if (teks.includes('�')) teks = new TextDecoder('windows-1252').decode(buf);
    const l = lembarCsv(parseCsv(teks), nama.replace(/\.csv$/i, ''));
    if (l) lembar.push(l);
  } else {
    lapor('Membaca file Excel…');
    await muatSkrip('exceljs.min.js');
    const wb = new window.ExcelJS.Workbook();
    try { await wb.xlsx.load(buf); }
    catch (e) { console.warn(e); throw gagal('File Excel ini tidak bisa dibaca. Pastikan formatnya .xlsx dan tidak dikunci password.'); }
    const tema = bacaTema(wb);
    let adaGrafik = false;
    for (const ws of wb.worksheets) {
      if (ws.state === 'hidden' || ws.state === 'veryHidden') continue;
      const l = lembarExcel(ws, wb, tema);
      if (l) lembar.push(l);
      if (ws.model?.drawing?.anchors?.some?.(a => a.graphicFrame || a.chart)) adaGrafik = true;
      await jeda();
    }
    if (adaGrafik) catatan.push('Grafik (chart) di Excel belum bisa ikut diubah, hanya tabel dan gambarnya.');
  }
  if (!lembar.length) throw gagal('File Excel ini kosong.');
  await document.fonts.ready;
  const halaman = [];
  for (const l of lembar) {
    lapor(`Menata lembar "${l.nama}"…`);
    const ps = l.ps || {};
    const [kw, kh] = KERTAS_XL[ps.paperSize] || KERTAS_XL[9];
    const mg = ps.margins || {left: 0.7, right: 0.7, top: 0.75, bottom: 0.75};
    const ml = (mg.left ?? 0.7) * DPI, mr = (mg.right ?? 0.7) * DPI, mt = (mg.top ?? 0.75) * DPI, mb = (mg.bottom ?? 0.75) * DPI;
    let datar = ps.orientation === 'landscape';
    if (!ps.orientation && l.lebar > kw * DPI - ml - mr) datar = true;
    const pw = (datar ? kh : kw) * DPI, ph = (datar ? kw : kh) * DPI;
    const lebarIsi = pw - ml - mr, tinggiIsi = ph - mt - mb;
    let skala = Math.min(1, lebarIsi / Math.max(1, l.lebar));
    if (ps.scale && ps.scale !== 100 && !ps.fitToPage) skala = Math.min(skala, ps.scale / 100);
    skala = Math.max(skala, 0.3);
    if (skala < 0.999) catatan.push(`Lembar "${l.nama}" diperkecil ${Math.round(skala * 100)}% supaya semua kolom muat di kertas.`);
    // gambar tabel utuh dulu untuk mengukur tinggi tiap baris
    const ukur = document.createElement('div');
    ukur.style.cssText = `position:relative;width:${l.lebar}px;transform-origin:0 0;font:11pt Calibri,sans-serif;color:#000`;
    ukur.innerHTML = l.html;
    wadah.append(ukur);
    const tbl = ukur.querySelector('table');
    const trs = [...tbl.rows].filter(tr => tr.style.display !== 'none');
    const pos = trs.map(tr => ({tr, top: tr.offsetTop, h: tr.offsetHeight, r: +tr.dataset.r}));
    const judul = l.judul ? pos.filter(p => p.r >= l.judul.r1 && p.r <= l.judul.r2) : [];
    const tinggiJudul = judul.reduce((a, p) => a + p.h, 0);
    // potong per halaman
    const potongan = [];
    let mulai = 0;
    while (mulai < pos.length) {
      const ulang = potongan.length && judul.length && pos[mulai].r > l.judul.r2;
      let sisa = tinggiIsi / skala - (ulang ? tinggiJudul : 0), j = mulai;
      while (j < pos.length && (pos[j].h <= sisa || j === mulai)) { sisa -= pos[j].h; j++; }
      potongan.push({dari: mulai, sampai: j, ulang});
      mulai = j;
    }
    for (const pt of potongan) {
      const hal = document.createElement('div');
      hal.style.cssText = `position:relative;width:${pw}px;height:${ph}px;background:#fff;overflow:hidden;box-sizing:border-box`;
      const isi = document.createElement('div');
      isi.style.cssText = `position:absolute;left:${ml}px;top:${mt}px;width:${l.lebar}px;transform:scale(${skala});transform-origin:0 0;font:11pt Calibri,sans-serif;color:#000`;
      const t2 = tbl.cloneNode(false);
      t2.append(tbl.querySelector('colgroup').cloneNode(true));
      const tb = document.createElement('tbody');
      if (pt.ulang) for (const p of judul) tb.append(p.tr.cloneNode(true));
      for (let k = pt.dari; k < pt.sampai; k++) tb.append(pos[k].tr.cloneNode(true));
      t2.append(tb);
      isi.append(t2);
      // gambar yang menempel di baris halaman ini
      const atas = pos[pt.dari].top - (pt.ulang ? tinggiJudul : 0);
      const bawah = pt.sampai < pos.length ? pos[pt.sampai].top : Infinity;
      for (const {g, img} of l.gambar) {
        const tl = g.range?.tl;
        if (!tl) continue;
        const kol = (tl.nativeCol ?? Math.floor(tl.col)) + 1, bar = (tl.nativeRow ?? Math.floor(tl.row)) + 1;
        const offX = (tl.nativeColOff || 0) / 9525, offY = (tl.nativeRowOff || 0) / 9525;
        const x = l.lebarKol.slice(0, Math.max(0, kol - l.c1)).reduce((a, b) => a + b, 0) + offX;
        const baris = pos.find(p => p.r === bar) || pos.find(p => p.r > bar);
        if (!baris) continue;
        const y = baris.top + offY;
        if (y < atas || y >= bawah) continue;
        let w = g.range?.ext?.width, h = g.range?.ext?.height;
        const br = g.range?.br;
        if ((!w || !h) && br) {
          const k2 = (br.nativeCol ?? Math.floor(br.col)) + 1, b2 = (br.nativeRow ?? Math.floor(br.row)) + 1;
          w = l.lebarKol.slice(0, Math.max(0, k2 - l.c1)).reduce((a, b) => a + b, 0) + (br.nativeColOff || 0) / 9525 - x;
          const bb = pos.find(p => p.r === b2) || pos[pos.length - 1];
          h = bb.top + (br.nativeRowOff || 0) / 9525 - y;
        }
        if (!(w > 0 && h > 0)) continue;
        const el = document.createElement('img');
        const ext = img.extension === 'jpg' ? 'jpeg' : img.extension || 'png';
        el.src = img.base64 ? (img.base64.startsWith('data:') ? img.base64 : `data:image/${ext};base64,${img.base64}`) : URL.createObjectURL(new Blob([img.buffer], {type: `image/${ext}`}));
        el.style.cssText = `position:absolute;left:${x}px;top:${y - atas}px;width:${w}px;height:${h}px`;
        isi.append(el);
      }
      hal.append(isi);
      wadah.append(hal);
      halaman.push({el: hal, w: pw, h: ph});
    }
    ukur.remove();
    await tungguGambar(wadah);
  }
  return {halaman, catatan};
}

// ---------- PowerPoint ----------
async function dariPowerPoint(buf, wadah, lapor, susun, skala) {
  lapor('Membaca file PowerPoint…');
  const m = await import(BASE + 'pptx-renderer.mjs');
  let pres;
  try {
    const files = await m.parseZip(buf, m.RECOMMENDED_ZIP_LIMITS);
    pres = m.buildPresentation(files);
  } catch (e) { console.warn(e); throw gagal('File PowerPoint ini tidak bisa dibaca. Pastikan formatnya .pptx dan tidak dikunci password.'); }
  const host = document.createElement('div');
  wadah.append(host);
  const v = new m.PptxViewer(host, {fitMode: 'none', zoomPercent: 100, pdfjs: {moduleUrl: PDFJS + 'pdf.min.mjs', workerUrl: PDFJS + 'pdf.worker.min.mjs'}});
  v.load(pres);
  const n = v.slideCount, w = v.slideWidth, h = v.slideHeight;
  if (!n) throw gagal('File PowerPoint ini tidak punya slide.');
  const sk = skala || Math.min(2, 1920 / w);
  try {
    for (let i = 0; i < n; i++) {
      lapor(`Mengubah slide ${i + 1} dari ${n}…`, i / n);
      const box = document.createElement('div');
      box.style.cssText = `position:relative;width:${w}px;height:${h}px;overflow:hidden;background:#fff`;
      wadah.append(box);
      const hd = v.renderSlideToContainer(i, box, 1);
      if (!hd) { box.remove(); continue; }
      await hd.ready?.catch?.(() => null);
      await document.fonts.ready;
      await tungguGambar(box);
      if (box.querySelector('canvas, [_echarts_instance_]')) await jeda(1300); // tunggu animasi grafik selesai
      await susun(box, w, h, sk);
      hd.dispose();
      box.remove();
      await jeda();
    }
  } finally { v.destroy(); host.remove(); }
  return n;
}

// ---------- pintu masuk ----------
export const OFFICE = /\.(docx|docm|xlsx|xlsm|csv|pptx|pptm)$/i;
export const OFFICE_LAMA = /\.(doc|xls|ppt|odt|ods|odp|rtf|pages|numbers|key)$/i;
export async function keOfficePdf(file, lapor = () => {}) {
  const nama = file.name || '';
  const buf = await file.arrayBuffer();
  await siapkanHuruf();
  const wadah = panggung();
  const susunan = new Penyusun();
  await susunan.mulai();
  const catatan = [];
  try {
    if (/\.pptx|\.pptm$/i.test(nama)) {
      await dariPowerPoint(buf, wadah, lapor, (el, w, h, sk) => susunan.tambah(el, w, h, sk));
    } else {
      const {halaman, catatan: c = []} = /\.(docx|docm)$/i.test(nama)
        ? {halaman: await dariWord(buf, wadah, lapor)}
        : await dariExcel(buf, wadah, lapor, nama);
      catatan.push(...c);
      if (!halaman.length) throw gagal('Dokumen ini kosong.');
      const sk = Math.min(2.2, 2000 / Math.max(...halaman.map(x => x.w)));
      for (let i = 0; i < halaman.length; i++) {
        lapor(`Menggambar halaman ${i + 1} dari ${halaman.length}…`, i / halaman.length);
        const {el, w, h} = halaman[i];
        await susunan.tambah(el, Math.round(w), Math.round(h), sk);
        await jeda();
      }
    }
    return {bytes: await susunan.simpan(), catatan};
  } finally {
    for (const img of wadah.querySelectorAll('img[src^="blob:"]')) URL.revokeObjectURL(img.src);
    wadah.remove();
  }
}
