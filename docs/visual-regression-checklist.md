# Visual Regression Checklist

Dokumen ini dipakai untuk menjaga konsistensi visual antar halaman backoffice saat ada perubahan UI.

## Global Checks

- Theme toggle:
  - Light mode dan dark mode harus konsisten untuk background, card, border, text.
  - Tidak ada hydration mismatch saat refresh halaman.
- Design tokens:
  - Section hero memakai class `sectionHeroClass`.
  - Section card utama memakai class `sectionCardClass`.
  - Metric cards memakai class `metricCardClass`.
  - Panel sekunder memakai class `panelCardClass`.
- Border, radius, shadow:
  - Hero: `rounded-3xl`, `shadow-sm`, `border-border`.
  - Card section: `rounded-3xl`, `shadow-sm`.
  - Metric/panel: `rounded-2xl`, `shadow-sm/shadow-xs`.
- Status badge:
  - Semua badge status pakai utility `getStatusBadgeClass()`.
  - Tidak ada hardcoded status color langsung di halaman.

## Dashboard

- Hero text dan subtitle terbaca jelas di light/dark.
- 4 metric cards tampil dengan aksen border (orange/blue/emerald/violet).
- Ketersediaan unit panel:
  - Progress bar warna sesuai status.
  - Badge status mengambil style dari utility status.
- Aksi Cepat:
  - Tombol primer (orange) dominan.
  - Tombol sekunder kontras dengan background card.

## Reservasi

- Form card dan jadwal card memakai `sectionCardClass`.
- Header status sistem memakai `getStatusBadgeClass`.
- Grid jadwal:
  - Garis table konsisten (`border-border`).
  - Slot booking strong/soft/muted tetap terbaca di dark mode.

## Operasional

- Hero dan status unit panel konsisten dengan Dashboard.
- Card unit per jetski:
  - Border, radius, shadow konsisten.
  - Badge status dari utility status.
- Tombol Check-In/Check-Out/Extend:
  - State disabled tetap jelas.
  - Variasi primer/sekunder tidak bentrok.

## Pembayaran

- Ringkasan pembayaran menonjol dengan aksen orange.
- Tabel transaksi:
  - Header dan row kontras baik di light/dark.
  - Badge status transaksi dari utility status.
- CTA Lunas sebagai aksi primer.

## Inventory & BBM

- 4 metric cards punya hierarki warna status yang konsisten.
- Table unit:
  - Badge kondisi dan status dari utility status.
  - Teks dan border tetap terbaca di dark mode.
- Tab BBM/Stock placeholder tetap ikut style token.

## Quick QA Steps

1. Jalankan `npm run dev`.
2. Cek halaman: `/dashboard`, `/reservasi`, `/operasional`, `/pembayaran`, `/inventory-bbm`.
3. Toggle tema minimal 2 kali di tiap halaman.
4. Bandingkan screenshot sebelum/sesudah perubahan UI.
5. Jalankan `npm run lint` dan `npm run typecheck`.
