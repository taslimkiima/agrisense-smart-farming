# Cabai Hub — Update v2: Alert, Bantuan, Logo Institusi

Paket ini adalah LANJUTAN dari redesign sebelumnya. Jika kamu sudah memasang
paket redesign pertama, paket ini MENIMPA dan MENAMBAH beberapa file.

## Yang BARU ditambahkan

```
src/
├── utils/
│   └── alertEngine.ts            (BARU — logika ambang batas kritis cabai)
├── hooks/
│   └── useAlerts.ts              (BARU — hook Firebase untuk evaluasi alert real-time)
├── components/
│   ├── AlertBanner.tsx           (BARU — banner merah kondisi kritis di atas konten)
│   ├── NotificationBell.tsx      (BARU — lonceng riwayat notifikasi)
│   ├── ConfirmDialog.tsx         (BARU — dialog konfirmasi sebelum aksi berisiko)
│   └── InstitutionBadge.tsx      (BARU — komponen logo PENS + MSECT)
├── layout/
│   └── TopBar.tsx                (BARU — status koneksi + lonceng notifikasi)
├── pages/
│   └── HelpPage.tsx              (BARU — halaman /help: panduan, WA, lapor bug)
└── assets/
    ├── logo-pens.png             (PLACEHOLDER — ganti dengan logo asli)
    └── logo-msect.png            (PLACEHOLDER — ganti dengan logo asli)
```

## Yang DIPERBARUI (menimpa file dari paket sebelumnya)

- `App.tsx` — tambah route `/help`
- `layout/Sidebar.tsx` — tambah link "Bantuan", tampilkan logo institusi
- `pages/MonitorPage.tsx` — terhubung ke sistem alert, TopBar, dan ConfirmDialog
- `pages/PredictionPage.tsx` — terhubung ke TopBar dan status koneksi
- `pages/LandingPage.tsx` — tambah logo institusi di bagian bawah

## WAJIB: Ganti logo placeholder

File `src/assets/logo-pens.png` dan `src/assets/logo-msect.png` saat ini adalah
PLACEHOLDER bertuliskan teks (kotak dengan tulisan "PENS"/"MSECT") supaya
aplikasi tidak error sebelum logo asli dipasang.

**Cara mengganti:**
1. Download logo asli PENS dan logo MSECT (link folder Drive yang kamu sebutkan
   sebelumnya — saya tidak bisa mengakses Google Drive pribadi secara langsung).
2. Simpan dengan nama PERSIS `logo-pens.png` dan `logo-msect.png`.
3. Timpa file placeholder di `src/assets/` dengan file asli tersebut.
4. Tidak perlu ubah kode apa pun — import sudah otomatis mengarah ke file ini.

Kalau logo asli formatnya bukan PNG (misal JPG atau SVG), beri tahu saya nanti,
saya sesuaikan baris import-nya di `InstitutionBadge.tsx`.

## Cara kerja sistem alert

Alert dievaluasi otomatis setiap kali data `monitoring` di Firebase berubah,
berdasarkan ambang batas dari Tabel 1.1 buku PA (suhu 16-32°C, kelembaban udara
50-90%, kelembaban tanah 40-85%). Logikanya ada di satu tempat saja:
`src/utils/alertEngine.ts` — jika kamu mau mengubah ambang batas (misalnya
menyesuaikan dengan kondisi nyata di lapangan kamu), edit angka di file itu,
tidak perlu sentuh file lain.

Tiga lapis sistem alert:
1. **Banner merah** (`AlertBanner.tsx`) — muncul otomatis di halaman Monitoring
   kalau ada kondisi kritis SAAT INI. Hilang otomatis kalau sudah normal.
2. **Lonceng notifikasi** (`NotificationBell.tsx`) — di pojok kanan atas setiap
   halaman, menyimpan riwayat alert yang pernah muncul selama sesi berjalan
   (riwayat ini hilang saat halaman di-refresh, karena disimpan di memori
   React, bukan database — ini sesuai standar artifact tapi untuk aplikasi
   produksi nyata kamu, riwayat bisa juga ditulis ke Firebase node terpisah
   jika ingin riwayat permanen).
3. **Warna kartu** — sudah ada dari redesign sebelumnya (terracotta/forest/chili
   pada kartu kelembaban tanah).

## Cara kerja konfirmasi aksi

`ConfirmDialog` muncul otomatis ketika pengguna mencoba:
- Mematikan pompa Plot 1 atau Plot 2 secara manual
- Mematikan mode otomatis (lampu, irigasi Plot 1, atau irigasi Plot 2)

Aksi lain (menyalakan pompa, menyalakan/mematikan lampu manual, mengaktifkan
mode otomatis) tetap langsung jalan tanpa konfirmasi karena risikonya rendah.
Logika ini ada di `handleControlChange` dalam `MonitorPage.tsx`.

## Status koneksi (indikator "Data langsung" di TopBar)

Sistem menganggap data "live" jika data `monitoring` terakhir diterima dalam
20 menit terakhir. Jika lebih dari itu, indikator berubah jadi "Terputus"
(titik merah). Angka 20 menit ini bisa diubah di `MonitorPage.tsx` dan
`PredictionPage.tsx`, cari konstanta `STALE_THRESHOLD_MINUTES`.

## Form lapor bug

Form di `/help` saat ini membuka WhatsApp dengan pesan terisi otomatis berisi
nama dan kendala yang diketik. Nomor WA yang dipakai: +6285282601536. Jika
nomor ini berubah, edit konstanta `WHATSAPP_NUMBER` di `src/pages/HelpPage.tsx`.

## Tidak ada dependency baru

Semua fitur baru ini dibangun hanya dengan dependency yang sudah kamu pakai
(react, react-router-dom, firebase, dayjs, react-icons). Tidak perlu
`npm install` apa pun.
