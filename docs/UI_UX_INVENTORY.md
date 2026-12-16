# Inventaris UI & UX — POS SeaDoo Safari Samosir

Dokumen ini memetakan seluruh **59 halaman**, **3 layout**, **47 file komponen UI**, **sistem desain (tokens & tipografi)**, serta **temuan audit UX** dari frontend saat ini (`pos-seadoo-safari-samosir-frontend`) sebagai acuan utama untuk perombakan desain di **FigCraft** dan migrasi ke **CSR (Vite + React)**.

---

## 1. Ringkasan Sistem Desain & Styling Saat Ini

### Stack UI & Library
- **Framework CSS**: Tailwind CSS v4 (`app/globals.css`, `tw-animate-css`)
- **Primitif Komponen**: `@base-ui/react` (shadcn Base UI), `class-variance-authority` (CVA), `react-day-picker`, `sonner`
- **Ikonografi**: `@phosphor-icons/react` (`regular`, `bold`, `fill`, `duotone`)
- **Dark Mode**: Class `.dark` via `next-themes` (`defaultTheme="system"`) + shortcut global tombol **`D`**

### Tipografi
| Peran | Font Family | Penggunaan |
| :--- | :--- | :--- |
| **Sans / Body (`--font-sans`)** | `Plus Jakarta Sans` | Teks umum, label, tabel, form |
| **Heading (`--font-heading`)** | `Outfit` | Judul halaman, `CardTitle`, angka KPI `MetricCard` |
| **Monospace (`--font-mono`)** | `Chivo Mono` | Kode booking, no. kwitansi, `RupiahInput`, timestamp, JSON audit |

### Palet Warna (Light & Dark)
| Token | Light Mode | Dark Mode | Fungsi |
| :--- | :--- | :--- | :--- |
| `--background` | `oklch(1 0 0)` (Putih) | `#0d1425` (Deep Navy) | Latar utama |
| `--foreground` | `oklch(0.145 0 0)` | `#e8eef8` | Teks utama |
| `--card` / `--popover` | `oklch(1 0 0)` | `#182138` (Slate Navy) | Permukaan kartu & popover |
| `--primary` | `#f97316` (Orange-500) | `#ff7a1a` (Vibrant Orange) | Aksi & identitas brand utama |
| `--secondary` | `oklch(0.97 0 0)` | `#25304a` | Aksi sekunder |
| `--muted` / `--muted-foreground` | `oklch(0.97 0 0)` / `oklch(0.556 0 0)` | `#202b44` / `#94a3be` | Latar lembut & teks sekunder |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Aksi hapus / void / error |
| `--border` / `--input` | `oklch(0.922 0 0)` | `#2e3a58` | Border & garis input |
| `--sidebar` | `oklch(0.985 0 0)` | `#0f172b` | Latar sidebar |
| **Semantic Status** | Success `#10b981`, Info `#0284c7`, Warning `#f59e0b`, Danger `#f43f5e` | Sama (foreground `#ffffff`) | Status badge & alert |
| **Service Badges (`lib/ui-style.ts`)** | Jetski (Sky), Parasailing (Indigo), Drone (Emerald) | Adaptif dark | Identitas warna layanan |

### Radius & Standar Form
- **Base Radius**: `--radius: 0.875rem` (14px), dengan skala `sm` (0.6×) hingga `4xl` (2.6×).
- **Form Tokens (`lib/form-tokens.ts`)**: Input default `h-9 rounded-lg`, compact `h-8 rounded-md`, baris label sejajar (`FORM_LABEL_ROW_CLASS`).

---

## 2. Shell Aplikasi & Struktur Navigasi (`components/app-shell.tsx`)

- **Layout**: `SidebarProvider` (`collapsible="icon"`) + `SidebarRail` + `SidebarInset` dengan container konten `max-w-7xl mx-auto p-4 md:p-6`.
- **Topbar (`h-16`, sticky, `backdrop-blur-md`)**:
  - *Kiri*: `SidebarTrigger` + Breadcrumb dinamis (`Seadoo Safari / ...`).
  - *Kanan*: `ThemeToggle`, Toggle Fullscreen (mode POS auto-fullscreen pada interaksi pertama), ikon Notifikasi (`Bell`, saat ini statis), Ganti Password (`Key`), Avatar inisial + Username + Badge `role_name`.
- **Sidebar Header & Footer**: Logo ikon `Waves` (`bg-orange-500`) + `"Seadoo Safari / OPERASIONAL POS"`. Footer berisi pintasan `Panduan & SOP`, `Ganti Password`, dan `Keluar`.
- **Struktur Menu Sidebar (11 Grup, 38 Item — difilter RBAC per permission)**:

| Grup Sidebar | Item Menu | Route | Permission |
| :--- | :--- | :--- | :--- |
| **Dashboard** | Dashboard | `/dashboard` | `REPORT_VIEW` |
| **Portal Pilot** | Dashboard Pilot, Bukti Kirim Editan | `/pilot/dashboard`, `/pilot/deliveries` | `PILOT_DELIVERY` |
| **Transaksi** | Reservasi, Reservasi Custom, Pembayaran, Close Transaksi, Update Paket | `/reservasi`, `/reservasi-custom`, `/pembayaran`, `/close-transaksi`, `/update-paket` | `BOOKING_VIEW`, `BOOKING_CUSTOM_MANAGE`, `PAYMENT_VIEW`, `PAYMENT_MANAGE`, `AUTH_VOID` |
| **Operasional Jetski** | Antrean Jetski, Sesi Aktif, Status Armada | `/operasional-jetski/antrean`, `/sesi-aktif`, `/armada` | `OPERATION_VIEW` |
| **Operasional Parasailing** | Antrean Parasailing, Sesi Aktif | `/operasional-parasailing/antrean`, `/sesi-aktif` | `OPERATION_VIEW` |
| **Operasional Wahana Partner** | Antrean Partner, Sesi Aktif | `/operasional-partner/antrean`, `/sesi-aktif` | `OPERATION_VIEW` |
| **Antrean Global** | Antrean Booking | `/antrean` | `BOOKING_VIEW` |
| **Master Data** | Armada Jetski, Tarif Wisata, Captain & Pilot, Equipment, Pelanggan, Metode Bayar, Master BBM, Outlet, Pengguna, Role & Akses | `/jetski`, `/rates`, `/crew`, `/equipment`, `/customers`, `/payment-method`, `/bbm`, `/outlets`, `/users`, `/roles` | `OPERATION_VIEW`, `MASTER_MANAGE`, `CUSTOMER_VIEW`, `PAYMENT_VIEW`, `USER_MANAGE` |
| **Inventory** | Transaksi BBM | `/inventory/fuel` | `FUEL_VIEW` |
| **Reporting & Finance** | Closing Today, Lap. Reservasi, Lap. Pendapatan, Lap. Paket Terlaris, Lap. Utilisasi Jetski, Lap. Pilot Drone, Lap. Kinerja Kapten, Lap. Customer Partner, Lap. Wahana Partner, Lap. BBM, Audit Activity Log | `/closing-today`, `/reports/*` | `REPORT_VIEW` |
| **Bantuan & SOP** | Panduan & SOP Role | `/panduan` | Semua role login |

---

## 3. Inventaris Lengkap Seluruh Halaman (59 Halaman + 3 Layout)

### A. Root, Auth & Layouts (5 File)
| Route / File | Fungsi Utama | Elemen UI & Interaksi Utama |
| :--- | :--- | :--- |
| `app/layout.tsx` | Root layout global | Setup HTML `lang="id"`, PWA metadata, 3 Google Fonts, `QueryProvider`, `ThemeProvider`, `TooltipProvider`, `Toaster` (Sonner top-right). |
| `/` (`app/page.tsx`) | Entry point | Server-side `redirect("/login")`. |
| `app/(auth)/layout.tsx` | Layout autentikasi | Wrapper full-height (`min-h-svh`) tanpa sidebar. |
| `/login` | Halaman login staf | Background foto fullscreen `/images/login-bg.jpg` + adaptive overlay, header logo & `ThemeToggle`, glassmorphism `Card` (username, password, "Ingat sesi ini", lupa password, inline error, tombol submit). Memicu auto-fullscreen POS & redirect sesuai `getDefaultRoute(user)`. |
| `app/(backoffice)/layout.tsx` | Layout backoffice | Membungkus semua halaman internal dengan `<AppShell>` (sidebar, topbar, RBAC guard, layar fallback 403). |

---

### B. Dashboard, Transaksi POS, Kasir & Closing (9 Halaman)
| Route | Fungsi Utama | Elemen UI & Fitur Utama |
| :--- | :--- | :--- |
| `/dashboard` | Ringkasan eksekutif & status armada | Hero header + tombol Segarkan. **4 KPI Cards** (Pendapatan Hari Ini, Pendapatan MTD, Booking Hari Ini, Rental Aktif). **Grid 2:1**: Panel Ketersediaan Armada Jetski (4 sub-KPI: Tersedia, Dipesan, Digunakan, Maintenance + pintasan Lihat/Tambah Unit) & Panel Aksi Cepat dinamis (role `FINANCE` melihat 6 pintasan laporan/otorisasi; role lain melihat pintasan operasional). Banner ringkasan finansial YTD/MTD/Hari Ini + badge `Uang Muka Belum Check-In`. |
| `/reservasi` | Form POS pembuatan reservasi baru | Layout 2 kolom (dilindungi `BOOKING_MANAGE`). **Kiri**: Data Pelanggan (toggle `Pilih Terdaftar` searchable combobox + quick-create vs `Baru`), Jadwal (`Jam Spesifik` vs `Open Ticket`, `DatePicker`, jam mulai), Repeater Multi-Item Paket (Jetski, Parasailing, Wahana Partner, Drone Jetski, Drone Parasailing; qty, diskon nominal/%), Biaya Tambahan. **Kanan**: Ringkasan tagihan reaktif, Status Bayar (`Bayar Nanti` / `DP` preset 50%/30%/Lunas / `Lunas`), toggle **Split Payment** (maks 5 metode + hitung MDR otomatis), catatan, modal konfirmasi sebelum submit. *Aturan otomatis*: Flyboard auto-include 1× Drone FO gratis; Paddle Board membatasi opsi drone. |
| `/reservasi-custom` | Input reservasi susulan / *backdated* khusus Admin | Dilindungi `BOOKING_CUSTOM_MANAGE`. Guardrail banner (System Time Immutable, Closing Period Lock, Isolasi Armada). **4 Card Form**: Pelanggan & Tanggal/Status Akhir (`COMPLETED`/`UNSETTLED`/`CHECKED_IN`/`CONFIRMED`) + waktu Check-In/Out; Rincian Paket (bisa override harga satuan); Kru & Armada Historis; Pembayaran Custom (kwitansi & tanggal bayar). **Sticky Sidebar Kanan**: Ringkasan finansial + wajib Alasan Custom (min 10 karakter). |
| `/update-paket` | Approval perubahan paket (*Unlock Edit*) oleh SPV/Finance | Dilindungi `AUTH_VOID`. `DataTable` daftar pengajuan ubah paket (filter tanggal & pencarian) menampilkan No Payment, Kode Booking, Tamu, Jadwal, Status Bayar, Total & Sisa Tagihan, tombol **Approve** / badge `Disetujui`. Modal konfirmasi membuka kunci edit di menu `/pembayaran`. |
| `/pembayaran` | Pusat Kasir POS & pelunasan | **4 KPI Cards** (Total Penerimaan Kas, Menunggu Pelunasan, Booking Lunas, Transaksi Sukses). `DataTable` dual-mode (**default Grid Kartu**, bisa switch ke Tabel) + filter tanggal & Status Tagihan. **7 Modal**: Proses Pembayaran (single/split + MDR), Ajukan Request Edit, Konfirmasi Edit Aktif, Formulir Ubah Paket Kasir (multi-item + koreksi/auto-refund), `BookingDetailModal`, `ReceiptModal` (cetak thermal/Bluetooth/USB), `CancelBookingDialog` (`AUTH_VOID`). |
| `/close-transaksi` | Penyerahan closing harian oleh Kasir ke Finance | Date picker Tanggal Closing (maks hari ini, badge `Backdated` jika lampau). Banner Status Closing (`Belum Disubmit` / `Menunggu Approval` / `Closed`). **Blocker Alert** jika ada booking belum selesai (memisahkan Partner dengan tombol cepat **Atur Plan Payment** vs Non-Partner). **3 Metric Cards**, `DataTable` reservasi harian, form catatan & tombol **Submit to Finance**. Modal `BookingDetailModal`, Konfirmasi Submit, dan Atur Plan Payment Partner (default +3 bulan). |
| `/closing-today` | Verifikasi & approval closing harian oleh Finance | Date picker Tanggal Closing (maks hari ini). Empty state jika kasir belum submit. Jika sudah: Status Banner, **3 Metric Cards** (Tanggal + No. Jurnal, Diserahkan Oleh, Total Akumulasi), Card Catatan Kasir, `DataTable` rincian transaksi, tombol **Close Transaction (Approve)** + modal konfirmasi (mengunci periode closing secara permanen). |
| `/antrean` | Monitoring antrean global semua booking | `DataTable` dual-mode (**default Tabel**, bisa switch Grid 3 kolom) + filter tanggal & Status Antrean (`Semua`, `Siap Check-In / Lunas`, `Belum Lunas / DP`). Kolom: No Booking, Tamu, Tanggal, Jadwal, Alokasi Armada, Status Bayar, Tagihan, Aksi (`Detail`, `Check-In` → operasional, `Kasir` → pembayaran, `Hapus`). |
| `/panduan` | Pusat dokumentasi & SOP berbasis role | `PageHeader` + Search Bar lintas konten. **5 Tabs Role** (`OPR`, `KASIR`, `PILOT`, `FINANCE`, `ADMIN`) yang otomatis memilih tab sesuai role login. Kartu SOP (`GuideCard`) berisi kategori, tautan pintasan langsung, langkah bernomor, kotak Tips, dan blok Peringatan/Larangan. |

---

### C. Operasional Lapangan: Jetski, Parasailing & Wahana Partner (10 Halaman)
Seluruh 10 route di bawah ini menggunakan mesin komponen bersama **`components/shared-operasional.tsx`** (`PermissionGate: OPERATION_EXECUTE`):

- **Operasional Jetski**: `/operasional-jetski` (default `antrean`), `/operasional-jetski/antrean`, `/operasional-jetski/sesi-aktif`, `/operasional-jetski/armada`
- **Operasional Parasailing**: `/operasional-parasailing` (default `antrean`), `/operasional-parasailing/antrean`, `/operasional-parasailing/sesi-aktif`
- **Operasional Wahana Partner**: `/operasional-partner` (default `antrean`), `/operasional-partner/antrean`, `/operasional-partner/sesi-aktif`

#### Perbedaan UI Antar Tipe Operasional
| Aspek | Jetski | Parasailing | Wahana Partner |
| :--- | :--- | :--- | :--- |
| **Tab Tersedia** | `Antrean`, `Sesi Aktif`, `Status Armada` (3 tab) | `Antrean`, `Sesi Aktif` (2 tab) | `Antrean`, `Sesi Aktif` (2 tab) |
| **KPI Cards** | 3 kartu (*Dipakai*, *Siap*, *Perawatan*) | Tidak ada | 3 kartu (*Antrean*, *Berjalan*, *Selesai Hari Ini*) |
| **Alokasi Unit Fisik** | Wajib pilih unit Jetski `AVAILABLE` (anti-duplikat) | Tidak ada | Tidak ada (vendor pihak ketiga) |
| **Penugasan Kru** | Wajib ≥1 Kapten Jetski + Pilot Drone (jika order) | Wajib ≥1 Pilot Drone Parasailing (auto-include) | Tidak ada (hanya catatan serah terima) |
| **Aksi Khusus** | Swap Unit Rusak, Ubah Hour Meter Manual, Toggle Status Armada | - | Catatan serah terima & rekanan |

#### Elemen Utama di `shared-operasional.tsx`
- **Banner Peringatan Pelunasan Pasca-Sewa**: Muncul otomatis jika ada booking DP/Partner (`PARTIAL`) yang sudah mulai/selesai sesi, dengan tombol **Lunasi di Kasir**.
- **Tab Antrean & Sesi Aktif**: `DataTable` dual-mode (**default Grid Kartu**). Pada *Sesi Aktif* menampilkan timestamp `Mulai: HH:mm` (belum ada live stopwatch/countdown), tombol **Check-Out**, **Detail**, **Extend**, dan **Batal Check-In**. Di bawahnya tampil kartu **Sesi Selesai Hari Ini** dengan tombol **Batal Check-Out** (Undo).
- **8 Modal Operasional**: Check-In (dengan *soft guardrail* beda tanggal), Check-Out, Swap Unit Rusak, Update Hour Meter Manual, Extend Durasi (`+15m / +30m / +1j`), Undo Check-In, Undo Check-Out, dan `BookingDetailModal` (`hidePricing=true`).

---

### D. Portal Pilot Drone (2 Halaman)
| Route | Fungsi Utama | Elemen UI & Fitur Utama |
| :--- | :--- | :--- |
| `/pilot/dashboard` | Dashboard kinerja & antrean upload mendesak pilot | Sapaan personal + pintasan **Lihat Semua Data**. **4 KPI Cards** (Customer Ditangani, Belum Upload Berkas, Berkas Terkirim, Tingkat Penyelesaian %). Grid 3 kolom **Antrean Mendesak** berisi badge layanan, info customer, tautan langsung **WhatsApp (`wa.me`)**, dan tombol **Upload Bukti Kirim** (`PilotDeliveryModal`). |
| `/pilot/deliveries` | Manajemen riwayat bukti pengiriman file editan | Mendukung `?status=PENDING\|DELIVERED`. **3 KPI Cards** dinamis. `DataTable` dengan filter Status Bukti, Layanan (Jetski/Parasailing), dan rentang tanggal. Aksi: **Upload Bukti**, **Lihat File** (tab baru), **Edit Bukti** (`PilotDeliveryModal`: upload JPG/PNG/WEBP/PDF maks 10MB + link cloud + tanggal kirim). |

---

### E. Master BBM & Inventory Transaksi BBM (2 Halaman)
| Route | Fungsi Utama | Elemen UI & Fitur Utama |
| :--- | :--- | :--- |
| `/bbm` | **Master Data** katalog jenis BBM & harga/liter | **3 KPI Cards** (Total Jenis BBM, Aktif Digunakan, Rata-rata Harga/L). `DataTable` + filter Status, tombol Tambah/Edit/Hapus (`MASTER_MANAGE`). Modal Tambah (auto-generate kode), Modal Edit (+ `Switch` aktif), dan Modal Hapus dengan *soft-fallback* (auto-nonaktif jika sudah dipakai di transaksi/409). |
| `/inventory/fuel` | **Log Transaksi** pengisian BBM ke armada jetski | **4 KPI Cards** (Total Pengisian Liter, Total Biaya BBM, Rata-rata Isi/Sesi, Jenis BBM Terdaftar). `DataTable` dengan filter rentang tanggal. Modal **Catat Pengisian BBM**: pilih tanggal, unit Jetski, jenis BBM aktif, liter, `RupiahInput` total biaya (auto-hitung `liter × harga/L`, bisa override), dan no. struk SPBU. *(Create & Read saja, belum ada edit/hapus).* |

---

### F. Master Data (21 Halaman Across 9 Modul)
| Modul & Route | Pola CRUD | KPI Cards | Elemen UI & Catatan Khusus |
| :--- | :--- | :--- | :--- |
| **Pelanggan** (`/customers`, `/create`, `/[id]/edit`) | Multi-page | Tidak ada | Filter Tipe (`Non-Partner`/`Partner`) & Status. Form 2 kolom (Nama, Tipe, HP, Identitas, Email, Alamat; Edit tambah Kode disabled + `Switch` aktif). Memakai `CancelConfirmDialog` & React Query. |
| **Armada Jetski** (`/jetski`, `/create`, `/[id]/edit`) | Multi-page | 4 (Tersedia, Digunakan, Maintenance, Nonaktif) | Filter Status Armada. Form: Nama Unit, No. Registrasi, Outlet, Status, Hour Meter awal. *Catatan*: Tambah pakai `OPERATION_EXECUTE`, Edit pakai `MASTER_MANAGE`. |
| **Equipment** (`/equipment`, `/create`, `/[id]/edit`) | Multi-page | 4 (Total, Aktif, Perawatan, Nonaktif) | Filter Status. Form: Kode, Nama, Tipe, Harga Sewa, Satuan UOM, Status (`ACTIVE`/`INACTIVE`/`MAINTENANCE`). *Catatan*: Belum pakai `PermissionGate`. |
| **Crew / Personil** (`/crew`) | Inline Modal | 3 (Captain, Pilot Drone Jetski, Pilot Drone Parasailing) | **3 Tabs** masing-masing berisi `DataTable` (Nama Personil, Edit, Hapus) + Modal Tambah/Edit & Modal Hapus. |
| **Outlet** (`/outlets`, `/create`, `/[id]/edit`) | Multi-page | 3 (Total, Aktif, Nonaktif) | Filter Status. Form: Nama Outlet, Telepon, Alamat; Edit tambah Kode disabled + `Switch` operasional. |
| **Metode Bayar** (`/payment-method`, `/[id]/edit`) | Inline Modal *(+ legacy page)* | 3 (Total Kanal, Aktif, Nonaktif) | Tabel menampilkan Kode, Nama Channel, **Biaya MDR/Admin (%)**, Tanggal, Status. Modal Create/Edit mendukung `fee_percentage`. Halaman `/[id]/edit` terkesan legacy (tidak tertaut dari tabel & tanpa field MDR). |
| **Pengguna** (`/users`, `/create`, `/[id]/edit`) | Multi-page + Dialog | 5 (per Role 1–5) | Filter Role. Aksi tabel: Edit, **Reset Password** (`ResetPasswordDialog`), **Hapus** (`DeleteUserDialog`). Jika Role = 6 (Pilot Drone), muncul field tautan ke master Pilot Drone Jetski & Parasailing. |
| **Role & Akses** (`/roles`) | Read-only | 3 (Total Role, 18 Permission, JWT Strict) | Split 2 kolom (`5:7`): Kiri daftar kartu Role (`ScrollArea`); Kanan **Matriks 18 Hak Akses** (Transaksi & POS, Operasional, Master Data) dengan badge `Diizinkan`/`Ditolak`. |
| **Tarif Wisata** (`/rates`, `/rates/jetski`, `/parasailing`, `/drone-jetski`, `/drone-parasailing`, `/drone` → redirect) | Inline Modal | 5 di `/rates`; 3–4 di sub-halaman | `/rates` menyatukan 5 kategori dalam **5 Tabs** + 1 modal bersama (`RupiahInput`). Sub-halaman `/rates/*` menduplikasi fungsi yang sama per kategori dengan kolom tambahan *Dibuat Oleh*. |

---

### G. Reporting & Finance (10 Halaman)
*Pola umum seluruh laporan: `PageHeader` dengan tombol **Segarkan**, **Export Excel (`.xlsx`)**, dan **Cetak Laporan/PDF**; filter rentang tanggal bawaan (default tanggal 1 bulan berjalan s/d hari ini WIB); KPI `MetricCardGrid`; dan `DataTable`.*

| Route | Tujuan | KPI Cards | Layout, Filter & Fitur Khusus |
| :--- | :--- | :--- | :--- |
| `/reports/pendapatan` | Penerimaan kasir, diskon, metode bayar & void | 4 (Sebelum Diskon, Diskon, Setelah Diskon, Void) | Grid `1:2`: Kiri ringkasan **Metode Pembayaran**; Kanan `DataTable` rincian transaksi (badge `Custom Admin`). Excel 2 sheet. |
| `/reports/reservasi` | Rekap seluruh booking & nilai tagihan | 2 (Total Reservasi, Total Nilai) | Filter Status Booking (8 status). Tabel tampilkan petugas creator/updater, diskon, aksi **Detail** (`BookingDetailModal`) & **Hapus** (`CancelBookingDialog`, `AUTH_VOID`). |
| `/reports/top-selling` | Peringkat paket wisata terlaris | 4 (Jetski Terlaris, Parasailing Terlaris, Total Pax, Total Omzet) | Filter Kategori & Urutan (`qty` vs `revenue`). Tabel dengan badge medali `#1/#2/#3` dan progress bar **Pangsa Pasar (%)**. Excel 3 sheet. |
| `/reports/utilisasi` | Produktivitas unit armada jetski | 2 (Total Sewa, Total Jam Mesin) | Tabel: Kode, Nama, Status, Hour Meter, Total Sewa, Jam Mesin Terpakai. Export mencakup ekstra KM & BBM. |
| `/reports/bbm` | Konsumsi & estimasi biaya BBM per unit | 3 (BBM Diisi, BBM Terpakai, Total Biaya) | Tabel per unit jetski: BBM Diisi, Terpakai, Konsumsi Operasi, Estimasi Biaya. |
| `/reports/captain` | Rekap kinerja & log sesi kapten jetski | 4 (Unit Ditangani, Total Sesi, Kapten Teraktif, Kapten Aktif) | Filter Kapten. **3 Tabs**: *Rekap Berjenjang* (subtotal per kapten + badge tim), *Peringkat Ringkas* (klik *Lihat Sesi* → drill-down), *Log Rincian Sesi*. Excel 3 sheet. |
| `/reports/drone` | Tugas terbang, bukti kirim & komisi pilot drone | 3 (Tugas Terbang, Pilot Bertugas, Total Komisi) | Filter Layanan & Pilot. **2 Tabs**: *Rekap per Pilot* (drill-down *Lihat Sesi*) & *Log Booking* (status + link **Bukti Kirim** & Cloud). Excel 2 sheet. |
| `/reports/customer-partner` | Rekap paket & omzet dari Customer Partner | 4 (Partner Aktif, Reservasi, Paket Dipesan, Nilai Transaksi) | Filter Partner. **2 Tabs**: *Rekap per Partner* (drill-down *Lihat Paket*) & *Rincian Paket Dipesan*. Excel 2 sheet. |
| `/reports/wahana-partner` | Rekonsiliasi tiket, hutang vendor & hak bersih | 4 (Tiket Terjual, Omzet, Komisi Rekanan/Hutang, Hak Bersih) | Filter Paket Wahana. **2 Tabs**: *Ringkasan per Paket* & *Rincian Transaksi* (termasuk status operasional). Excel 2 sheet. |
| `/reports/audit` | Jejak aktivitas sistem & diff snapshot data | 2 (Total Aktivitas, Status Keamanan) | Filter Kode Aktivitas & Entitas/Modul (badge count). Tabel menampilkan preview **Before vs After** interaktif; klik membuka `AuditLogDetailModal` (narasi, tabel diff, JSON raw). Satu-satunya laporan yang sudah memakai React Query. |

---

## 4. Inventaris Lengkap Komponen UI (47 File)

### A. Komponen Domain & Aplikasi (`components/*.tsx` — 16 File)
1. **`app-shell.tsx`** — Kerangka utama backoffice (Sidebar 11 grup, Sticky Topbar, Breadcrumb, RBAC route guard, Auto-Fullscreen).
2. **`shared-operasional.tsx`** — Mesin operasional terpadu untuk Antrean, Sesi Aktif, Armada, dan 8 modal operasional.
3. **`booking-detail-modal.tsx`** — Modal detail reservasi komprehensif (1.617 baris): info tamu, paket, pembayaran, *journey timeline*, koreksi tanggal, undo check-in/out, dan void.
4. **`receipt-modal.tsx`** — Pratinjau & cetak struk POS (profil 76mm Epson TM-U220, 58mm, 80mm; output Bluetooth, USB/COM, Web Print).
5. **`cancel-booking-dialog.tsx`** — Dialog pembatalan booking & VOID dengan 5 quick reason preset dan alasan wajib.
6. **`audit-log-detail-modal.tsx`** — Modal inspeksi Audit Log dengan narasi otomatis, tab Ringkasan Visual (diff Before/After), dan tab Mode JSON + copy.
7. **`pilot-delivery-modal.tsx`** — Modal upload/edit/hapus bukti pengiriman file editan drone (gambar/PDF maks 10MB + link cloud).
8. **`change-password-dialog.tsx`** — Dialog ganti password akun sendiri.
9. **`reset-password-dialog.tsx`** — Dialog reset password pengguna oleh Admin.
10. **`delete-user-dialog.tsx`** — Dialog hapus pengguna dengan fallback nonaktif otomatis (`409 Conflict`).
11. **`page-header.tsx`** — Wrapper hero header halaman (`sectionHeroClass`) dengan slot tombol aksi di kanan.
12. **`permission-gate.tsx`** — Guard visibilitas elemen UI berdasarkan RBAC permission.
13. **`query-provider.tsx`** — Provider TanStack React Query (`staleTime: 60s`, `gcTime: 5m`).
14. **`theme-provider.tsx`** — Provider tema Light/Dark + hotkey global `D`.
15. **`theme-toggle.tsx`** — Tombol toggle tema `Sun`/`Moon`.
16. **`metric-card.tsx`** — ⚠️ *Re-export* 1 baris dari `components/ui/metric-card.tsx` (duplikat jalur impor).

### B. Komponen Kustom / Domain-Enhanced (`components/ui/*.tsx` — 7 File)
1. **`data-table.tsx`** — Tabel data utama: search, sorting, pagination, skeleton, empty state, filter dropdown (*notched label* + badge count), date range picker, reset filter, dan **view switcher (`table` ↔ `grid`)**.
2. **`metric-card.tsx`** — Kartu KPI (`accent-left` & `icon-box`, 10 warna `tone`, loading skeleton) + `MetricCardGrid` (`cols: 2..6`).
3. **`status-badge.tsx`** — Badge status pintar (boolean/string multibahasa ID/EN otomatis dipetakan ke warna semantik).
4. **`rupiah-input.tsx`** — Input mata uang Rupiah (auto-separator titik, prefix `Rp`, validasi min/max, `quickPresets` chip nominal).
5. **`date-picker.tsx`** — Pemilih tanggal `Popover` + `Calendar` (locale Indonesia, clearable, min/max date).
6. **`cancel-confirm-dialog.tsx`** — Dialog konfirmasi pembatalan form saat *dirty*.
7. **`form-field-wrapper.tsx`** — Pembungkus field form standar (label sejajar, tanda wajib `*`, hint kanan, error bawah).

### C. Primitif UI Standar shadcn / Base UI (`components/ui/*.tsx` — 24 File)
| Kategori | Komponen |
| :--- | :--- |
| **Layout & Surface** | `card.tsx`, `separator.tsx`, `scroll-area.tsx`, `sidebar.tsx`, `tabs.tsx` (`default`, `line`) |
| **Overlay & Feedback** | `dialog.tsx`, `sheet.tsx` (`top`/`right`/`bottom`/`left`), `popover.tsx`, `tooltip.tsx`, `alert.tsx` (`default`/`destructive`/`success`/`warning`/`info`), `sonner.tsx` (toast), `skeleton.tsx`, `spinner.tsx` |
| **Form & Input** | `button.tsx` (6 variant, 8 size), `input.tsx`, `textarea.tsx`, `select.tsx`, `switch.tsx`, `label.tsx`, `field.tsx`, `calendar.tsx` |
| **Data Display** | `table.tsx`, `badge.tsx` (16 variant termasuk `jetski`, `parasailing`, `drone`), `avatar.tsx` |

---

## 5. Temuan Audit UX & Peluang Perombakan Desain (Untuk FigCraft)

Daftar poin penting ini bisa langsung dijadikan prioritas saat merancang ulang UI/UX yang lebih matang:

1. **Navigasi Sidebar Terlalu Panjang (11 Grup / 38 Item):**
   - Operasional terpecah menjadi 3 grup terpisah (Jetski, Parasailing, Partner) ditambah 1 grup *Antrean Global*, dan Reporting memiliki 11 item datar.
   - *Saran UX*: Konsolidasikan menjadi grup yang lebih ringkas (mis. **Operasional** dengan sub-switcher wahana, **Laporan** dengan halaman hub atau kategori Finance vs Operasional vs Partner) agar kasir/operator tidak perlu banyak scroll.
2. **Duplikasi & Route Legacy yang Perlu Dibersihkan:**
   - `/rates` (all-in-one 5 tab) vs `/rates/jetski`, `/rates/parasailing`, `/rates/drone-jetski`, `/rates/drone-parasailing` — cukup pertahankan 1 pola yang konsisten.
   - `/payment-method/[id]/edit` tidak dipakai (tabel sudah memakai Modal Edit yang punya field MDR) — bisa dihapus.
   - `components/metric-card.tsx` duplikat re-export dari `components/ui/metric-card.tsx`.
3. **Inkonsistensi Pola CRUD Master Data:**
   - Sebagian modul memakai halaman terpisah (`/create`, `/[id]/edit`) padahal form-nya sangat ringkas (mis. Outlet cuma 3 field), sementara modul lain (`crew`, `bbm`, `payment-method`, `rates`) memakai modal inline.
   - *Saran UX*: Gunakan **Drawer / Sheet** atau **Modal** untuk form ringan (≤6 field) dan halaman penuh hanya untuk form kompleks (seperti Reservasi & Reservasi Custom).
4. **Sesi Aktif Operasional Belum Punya Live Timer:**
   - Kartu sesi aktif saat ini hanya menampilkan teks statis `Mulai: HH:mm`. Untuk operasional dermaga/jetski yang berpatokan pada durasi (15/30/60 menit), menambahkan **live countdown / elapsed timer** dengan indikator warna (hijau → kuning mendekati habis → merah overtime) akan sangat meningkatkan UX lapangan.
5. **Kompleksitas Modal Detail & Form Kasir:**
   - `booking-detail-modal.tsx` sangat besar (1.600+ baris) menumpuk info, timeline, edit tanggal, undo, dan void dalam satu dialog. Di desain baru bisa ditata memakai **Slide-over Drawer / Sheet bertab** (*Ringkasan*, *Pembayaran*, *Operasional & Timeline*, *Aksi Admin*) agar lebih lega dan mudah dipindai.
6. **Konsistensi Visual & Input:**
   - Menyatukan seluruh input nominal harga agar konsisten memakai `RupiahInput` (sebagian sub-halaman tarif masih `<input type="number">`).
   - Memperbaiki detail minor: badge `Partner` pada tabel *Sesi Selesai Hari Ini*, tombol *Extend* yang saat ini hanya ada di mode Grid (tidak ada di mode Tabel), serta ikon lonceng notifikasi di Topbar yang masih statis.
