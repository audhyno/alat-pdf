# Alat PDF

Semua urusan PDF di satu halaman, dan semuanya diproses langsung di browser. File tidak pernah di-upload ke server.

**Demo:** https://alat-pdf-ten.vercel.app (Vercel)

## Fitur

**Konversi**
- JPG / PNG / WebP ke PDF: ukuran kertas A4, F4, Letter, Legal, atau ikuti foto. Orientasi otomatis, margin, tiga pilihan kualitas, dan mode "Scan dokumen" yang memutihkan kertas. Rotasi EXIF dari kamera HP dibaca dengan benar.
- Word (.docx), Excel (.xlsx, .csv), dan PowerPoint (.pptx) ke PDF:
  - Dokumen digambar ulang di browser, dipecah per halaman, lalu disusun jadi PDF.
  - PDF hasilnya punya lapisan teks tak terlihat, jadi isinya tetap bisa dicari dan disalin.
  - Excel: kolom otomatis dimuatkan ke lebar kertas, format angka dan tanggal Indonesia didukung, dan rumus sederhana dihitung ulang kalau file tidak menyimpan hasilnya.
- PDF ke JPG / PNG (96, 150, atau 300 dpi). Beberapa halaman otomatis dikemas jadi ZIP.
- PDF ke teks, dengan pemisah per halaman.

**Atur PDF**
- Gabung PDF dan foto, lalu urutkan halamannya dengan cara diseret (di HP: tekan lama lalu geser). Bisa juga putar, hapus, urungkan, dan ambil halaman terpilih.
- Pisah PDF: tiap halaman, rentang (contoh `1-3, 5, 8-`), halaman terpilih, atau setiap N halaman.
- Kompres PDF ke target ukuran (100 KB sampai 5 MB) atau ke tingkat tertentu. Foto di dalam PDF dikecilkan dulu supaya teks tetap tajam. Halaman baru diubah jadi gambar kalau memang perlu.

**Tambahkan ke PDF**
- Tanda tangan (digambar di layar atau dari foto, latar kertas dibersihkan otomatis), teks, tanggal, dan tanda centang/silang. Semuanya bisa digeser dan diubah ukurannya.
- Tanda air, misalnya "Hanya untuk keperluan pendaftaran" untuk fotokopi KTP. Posisinya di tengah atau berulang, bisa miring atau datar, dan warna serta transparansinya bisa diatur.
- Nomor halaman: 6 posisi, 5 format, bisa mulai dari angka tertentu dan melewati sampul.

## Teknologi

Situs statis tanpa build step. Semua pustaka disimpan di `vendor/`, tanpa CDN.

| Pustaka | Lisensi | Dipakai untuk |
| --- | --- | --- |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | MIT | membuat dan mengubah PDF |
| [PDF.js](https://github.com/mozilla/pdf.js) | Apache-2.0 | menampilkan PDF, PDF ke gambar dan teks |
| [docx-preview](https://github.com/VolodymyrBaydalka/docxjs) + [JSZip](https://github.com/Stuk/jszip) | Apache-2.0 / MIT | membaca Word |
| [ExcelJS](https://github.com/exceljs/exceljs) | MIT | membaca Excel |
| [pptx-renderer](https://github.com/aiden0z/pptx-renderer) | Apache-2.0 | membaca PowerPoint |
| [modern-screenshot](https://github.com/qq15725/modern-screenshot) | MIT | menggambar halaman Office |
| Carlito, Caladea, Tinos, Arimo, Cousine ([Fontsource](https://fontsource.org)) | OFL-1.1 | huruf pengganti Calibri, Cambria, Times New Roman, Arial, Courier New |

Pustaka Office (sekitar 4 MB) baru dimuat saat ada file Office yang dibuka.

## Struktur

```
index.html   tampilan dan gaya
app.js       logika utama (modul ES)
office.js    pengubah Word/Excel/PowerPoint ke PDF (dimuat saat dibutuhkan)
vendor/      pustaka pihak ketiga beserta lisensinya
```

## Menjalankan di komputer

Buka lewat server lokal apa saja, karena modul ES tidak bisa dibuka langsung dari `file://`. Contoh:

```bash
npx serve .
# atau
python3 -m http.server 8000
```

## Batasan

- PDF yang dikunci password tidak bisa diproses.
- Format lama .doc, .xls, dan .ppt perlu disimpan ulang sebagai .docx, .xlsx, atau .pptx.
- Grafik (chart) di Excel dan animasi PowerPoint belum ikut diubah.
- Huruf yang tidak tersedia di perangkat diganti huruf yang mirip.
- Halaman hasil Office berupa gambar beresolusi tinggi dengan lapisan teks. Tab Kompres bisa dipakai kalau ukurannya perlu dikecilkan.
