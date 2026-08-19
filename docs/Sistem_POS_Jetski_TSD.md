# SISTEM POS & MANAJEMEN PENYEWAAN JETSKI-TSD v0.1
## DOKUMEN SPESIFIKASI TEKNIS
**SISTEM POS & MANAJEMEN PENYEWAAN JETSKI**
**FASE 1 - MENU, FLOW, ACTIVITY DIAGRAM, SEQUENCE DIAGRAM & PRODUCTION READINESS**

| Atribut | Nilai |
|---|---|
| Versi | 0.1 |
| Status | Draft |
| Tujuan | Acuan implementasi developer sampai production/commercial readiness |
| Struktur Menu | Master \| Transaksi \| Report \| Inventory |
| Basis Requirement | Interview User |

**BASIS DOKUMEN**
Phase 1 ini berfokus pada:
1. **Menu Master:** Digunakan untuk management control user, equipment dan jenis transaksi
2. **Menu Transaksi:** Digunakan untuk melakukan record pada transaksi yang dilakukan oleh cashier dan user pendukung
3. **Menu Reporting:** Digunakan untuk generate report yang mendukung rekapan operasional penyewaan Jetski

---

## 1. Arsitektur Menu Produk

*(Gambar Arsitektur Menu dilewati - Sisipkan Gambar)*

**MASTER**
* Customer, Jetski, Equipment, Rental Rate, Payment Method, Item Category, UOM, User, Role & Permission
* *Notes: Item category dan UOM tidak mandatory*

**TRANSAKSI**
* Booking, Time Table Jetski, Rental Order/POS, Payment, Check-In, Check-Out, Extension Rental, Cancel/Void/Refund

**REPORT**
* Dashboard, Booking Report, Revenue & Payment Report, Rental Utilization Report, Jetski/Asset Report, Inventory Report, Fuel Report, Audit Activity Report

**INVENTORY**
* Item Master, Goods Receipt, Goods Issue, Stock Transfer, Stock Adjustment, Stock Opname, Fuel Transaction

---

## 2. Standar Umum Semua Menu

| Aspek | Standar |
|---|---|
| Authentication | Semua menu membutuhkan login kecuali halaman publik yang secara eksplisit dibuat kemudian. |
| Authorization | Permission diperiksa server-side pada setiap aksi sensitif. |
| Audit | Create/update/status change/delete/void/print transaksi dicatat pada `system_activity_log`. |
| Audit Field | Tabel transaksi minimal memiliki `created_by` dan `created_at`. |
| Master Audit | Master menggunakan `created_by`, `created_at`, `updated_by`, `updated_at`. |
| Delete | Data transaksi tidak boleh hard delete. Gunakan status (default status untuk delete adalah 25). |
| Validation | Validasi dilakukan di UI dan wajib diulang di server. |
| Error | Gunakan error code stabil agar UI dan integrasi dapat menangani error. |
| Print | Print selalu mengambil data terbaru yang sudah committed. |

---
## 3. MENU MASTER

### 3.1. Master Equipment
**Tujuan Menu**
Menangani daftar equipment yang dapat dijual/disewakan melalui POS. Equipment memiliki ID, nama, tipe, dan harga. Sesuai permintaan owner, field Type disiapkan tetapi nilai/daftar tipe belum ditentukan dan dapat kosong pada fase awal.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | MASTER EQUIPMENT VIEW, CREATE, UPDATE, STATUS CHANGE |
| Supervisor | VIEW (adjustable, bisa diadjust jika perlu, karena dilapangan supervisor terkadang bisa menjadi kasir dan administrator atau merangkap semuanya) |
| Kasir | (adjustable, bisa diadjust jika perlu, karena dilapangan kasir juga merangkap sebagai role lain) |

**Tampilan & Komponen UI**
Halaman terdiri dari list/grid data, filter, pencarian, tombol aksi, form tambah/ubah, dan detail bila diperlukan.

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Equipment ID | Otomatis | ID unik sistem |
| Equipment Code | Ya | Kode bisnis unik |
| Equipment Name | Ya | Nama equipment |
| Equipment Type | Tidak | Disiapkan; master tipe belum ditentukan |
| Price | Ya | Harga jual/sewa |
| UOM | Ya | Satuan |
| Status | Ya | ACTIVE/INACTIVE |
| Created By/At | Otomatis | Audit |
| Updated By/At | Otomatis | Audit |

**Business Rule & Validasi**
* Equipment Code harus unik.
* Price tidak boleh negatif.
* Equipment Type boleh NULL/kosong sampai master type ditentukan.
* Equipment yang sudah dipakai transaksi tidak dihapus; gunakan INACTIVE.
* Perubahan harga tidak mengubah snapshot harga transaksi lama.
* User tidak boleh mengisi `created_by` secara manual.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| MASTER_EQUIPMENT_CREATE | Master Equipment Create |
| MASTER_EQUIPMENT_UPDATE | Master Equipment Update |
| MASTER_EQUIPMENT_STATUS_CHANGE | Master Equipment Status Change |

**Acceptance Criteria**
* User dapat melihat list.
* Create menghasilkan ID unik.
* Duplicate code ditolak.
* Harga tersimpan benar.
* Status inactive mencegah pemakaian baru.
* Activity log tersedia.

### 3.2. Master User
**Tujuan Menu**
Administrator mengelola user yang dapat login ke sistem. User harus memiliki role dan status.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | USER VIEW, CREATE, UPDATE, RESET_PASSWORD, STATUS_CHANGE |
| User | CHANGE PASSWORD |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| User ID | Otomatis | Primary key |
| Username | Ya | Unik |
| Name | Ya | Nama user |
| Email | Opsional | Email |
| Phone | Opsional | Nomor telepon |
| Role | Ya | Role aktif |
| Outlet | Direkomendasikan | Scope outlet bila multi-outlet |
| Status | Ya | ACTIVE/INACTIVE |
| Password | Ya saat create | Disimpan hash |
| Created By/At | Otomatis | Audit |

**Business Rule & Validasi**
* Username harus unik.
* Password tidak disimpan plaintext.
* User inactive tidak dapat login.
* Administrator tidak boleh menonaktifkan dirinya sendiri tanpa mekanisme recovery.
* Reset password tidak boleh menampilkan password lama.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| USER_CREATE | User Create |
| USER_UPDATE | User Update |
| USER_STATUS_CHANGE | User Status Change |
| USER_RESET_PASSWORD | User Reset Password |

**Acceptance Criteria**
* User baru dapat login.
* Role diterapkan.
* Password ter-hash.
* User inactive ditolak saat login.
* Audit tercatat.

### 3.3. Master Role & Permission
**Tujuan Menu**
Mengelola role dan permission agar akses menu dapat dikontrol tanpa hard-code per user.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | ROLE MANAGE, PERMISSION_MANAGE |
| Supervisor | VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Role ID | Otomatis | ID |
| Role Code | Ya | Unik |
| Role Name | Ya | Nama role |
| Permission | Ya | Mapping permission |
| Status | Ya | ACTIVE/INACTIVE |

**Business Rule & Validasi**
* Role code unik.
* Permission sensitif seperti payment void dan user management harus dibatasi.
* Perubahan permission berlaku pada login/request berikutnya sesuai implementasi session.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| ROLE_CREATE | Role Create |
| ROLE_UPDATE | Role Update |
| ROLE_PERMISSION_UPDATE | Role Permission Update |

**Acceptance Criteria**
* Permission dapat ditambah/dikurangi.
* Akses endpoint mengikuti permission.
* Perubahan tercatat.

### 3.4. Master Customer
**Tujuan Menu**
Menyimpan data customer/renter sebagai master customer.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | CUSTOMER MANAGE |
| Kasir | CUSTOMER_VIEW, CREATE, UPDATE |
| Operator | CUSTOMER VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Customer ID | Otomatis | ID unik sistem |
| Customer Code | Ya | Kode customer unik |
| Name | Ya | Nama customer/renter |
| Phone | Tidak | Nomor HP; digunakan untuk pencarian bila tersedia |
| Identity No | Tidak | Nomor KTP/identitas; digunakan untuk pencarian bila tersedia |
| Email | Tidak | Email customer |
| Address | Tidak | Alamat customer |
| Status | Ya | ACTIVE/INACTIVE |

**Business Rule & Validasi**
* Customer dapat dicari berdasarkan customer code, nama, nomor HP, atau nomor identitas/KTP bila tersedia.
* Nomor HP dan nomor identitas/KTP bersifat opsional. Jika diisi, sistem harus mencegah duplikasi customer dan menampilkan warning sebelum membuat customer baru.
* Customer yang sudah memiliki transaksi tidak dihapus; gunakan INACTIVE bila tidak lagi digunakan.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| CUSTOMER_CREATE | Customer Create |
| CUSTOMER_UPDATE | Customer Update |
| CUSTOMER_STATUS_CHANGE | Customer Status Change |

**Acceptance Criteria**
* Customer dapat dipilih dari Booking maupun Rental Order/POS.
* Customer baru dapat dibuat dari Master Customer dan dapat digunakan kembali pada transaksi berikutnya.
* Histori transaksi tetap terkait `customer_id` untuk kebutuhan customer history dan program loyalty.

### 3.5. Master Jetski
**Tujuan Menu**
Master unit jetski yang menjadi asset utama penyewaan.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | JETSKI MANAGE |
| Operator | JETSKI VIEW, STATUS CHANGE |
| Supervisor | VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Jetski ID | Otomatis | ID |
| Jetski Code | Ya | Kode unit unik |
| Name | Ya | Nama/unit label |
| Registration No | Opsional | Nomor registrasi |
| Status | Ya | AVAILABLE/MAINTENANCE/OUT OF SERVICE |
| Hour Meter | Ya | Meter terakhir |

**Business Rule & Validasi**
* Unit tidak boleh dihapus jika pernah bertransaksi.
* Status MAINTENANCE/OUT_OF_SERVICE tidak boleh dipilih dalam booking.
* Hour meter tidak boleh turun.
* Scheduler membaca status unit.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| JETSKI_CREATE | Jetski Create |
| JETSKI_UPDATE | Jetski Update |
| JETSKI_STATUS_CHANGE | Jetski Status Change |

**Acceptance Criteria**
* Unit dapat muncul di scheduler.
* Unit maintenance tidak dapat dibooking.
* Meter tervalidasi.

### 3.6. Master Payment Method
**Tujuan Menu**
Mengelola metode pembayaran manual Fase 1.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | PAYMENT METHOD MANAGE |
| Kasir | VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| ID | Otomatis | ID |
| Code | Ya | CASH/TRANSFER/QRIS/etc. |
| Name | Ya | Nama metode |
| Status | Ya | ACTIVE/INACTIVE |

**Business Rule & Validasi**
* Metode inactive tidak muncul pada payment baru.
* Payment lama tetap mempertahankan metode.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| PAYMENT_METHOD_CREATE | Payment Method Create |
| PAYMENT_METHOD_UPDATE | Payment Method Update |
| PAYMENT_METHOD_STATUS_CHANGE | Payment Method Status Change |

**Acceptance Criteria**
* Metode tersedia di payment.
* Metode inactive tidak dapat dipilih.

---
## 4. MENU TRANSAKSI

Menu transaksi mengelola siklus customer dari booking/POS sampai rental selesai. Booking bersifat optional; walk-in customer dapat langsung masuk ke Rental Order/POS. Rental Operation menjadi satu menu operasional untuk mencatat waktu mulai dan selesai, fuel, serta kilometer awal/akhir jetski.

### 4.1. Booking
**Tujuan Menu**
Menu utama untuk membuat reservasi customer dari media sosial, telepon, atau customer datang langsung. Status transaksi mengikuti revisi owner: DRAFT → CONFIRMED → PAYMENT → CHECKED_IN → COMPLETED; CANCELLED (jika dibatalkan).

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | BOOKING_CREATE, EDIT, CONFIRM, CANCEL, EXTEND |
| Supervisor | VIEW, CONFIRM, CANCEL sesuai kebijakan |
| Administrator | FULL |
| Management | VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Booking No | Otomatis | Nomor transaksi |
| Customer | Ya | Customer |
| Tanggal | Ya | Tanggal rental |
| Jam Mulai | Ya | Waktu mulai |
| Durasi | Ya | Durasi rental |
| Jam Selesai | Otomatis | Start + duration |
| Jetski | Ya untuk confirm | Unit |
| Catatan | Opsional | Catatan |
| Status | Otomatis | Status transaksi |
| Grand Total | Otomatis | Dari pricing/order |

**Business Rule & Validasi**
* DRAFT tidak memblokir slot.
* CONFIRMED memblokir slot.
* Confirm harus re-check availability di server.
* PAYMENT berarti customer sudah membayar/diverifikasi sesuai kebijakan.
* Payment dapat parsial; status payment terpisah.
* Cancel melepaskan slot.
* Booking yang sudah memiliki histori tidak dihapus.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| BOOKING_CREATE | Booking Create |
| BOOKING_UPDATE | Booking Update |
| BOOKING_CONFIRM | Booking Confirm |
| BOOKING_CANCEL | Booking Cancel |
| BOOKING_EXTEND | Booking Extend |

**Acceptance Criteria**
* Booking dapat dibuat DRAFT.
* DRAFT tidak mengunci slot.
* Confirm hanya berhasil bila unit tersedia.
* Nomor booking unik.
* Semua perubahan tercatat.
* Double booking tidak terjadi.

### 4.2. Time Table Jetski
**Tujuan Menu**
Scheduler visual untuk melihat utilisasi setiap jetski berdasarkan waktu.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | SCHEDULER VIEW |
| Operator | SCHEDULER VIEW |
| Supervisor | SCHEDULER VIEW |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Tanggal | Ya | Tanggal scheduler |
| Range Waktu | Ya | Jam buka-operasional |
| Jetski | Otomatis | Baris unit |
| Booking | Otomatis | Slot |
| Status Unit | Otomatis | Available/maintenance/in use |

**Business Rule & Validasi**
* DRAFT tidak memblokir.
* CONFIRMED/PAYMENT/CHECKED_IN memblokir slot.
* Maintenance/out of service tidak tersedia.
* Klik slot dapat membuka detail booking sesuai permission.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| SCHEDULER_VIEW | Scheduler View |
| SCHEDULER_OPEN_BOOKING | Scheduler Open Booking |
| SCHEDULER_FILTER | Scheduler Filter |

**Acceptance Criteria**
* Timeline menampilkan semua unit aktif.
* Conflict tidak mungkin dibuat dari scheduler.
* Status unit terlihat.
* Filter tanggal bekerja.

### 4.3. Rental Order / POS
**Tujuan Menu**
Menangani order komersial setelah/bersamaan dengan booking. (Untuk Food & Bevarage akan masuk di Phase 2)

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | ORDER_CREATE, UPDATE, DISCOUNT, PRINT |
| Supervisor | VIEW, APPROVE_DISCOUNT bila diperlukan |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Order No | Otomatis | Nomor order |
| Booking No | Opsional/utama | Relasi rental |
| Items | Ya | Detail item |
| Qty | Ya | Jumlah |
| Unit Price | Otomatis | Snapshot harga |
| Discount | Opsional | Diskon |
| Tax | Otomatis | Pajak |
| Grand Total | Otomatis | Total |
| Status | Ya | OPEN/CLOSED/CANCELLED |

**Business Rule & Validasi**
* Unit price diambil dari master lalu disimpan sebagai snapshot.
* Qty > 0.
* Discount mengikuti permission.
* Grand total dihitung server.
* Order yang sudah dibayar tidak boleh diubah sembarangan; perubahan harus melalui mekanisme yang ditentukan.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| ORDER_CREATE | Order Create |
| ORDER_UPDATE | Order Update |
| ORDER_DISCOUNT | Order Discount |
| PRINT_RECEIPT | Print Receipt |

**Acceptance Criteria**
* Kalkulasi konsisten.
* Snapshot harga tersimpan.
* Diskon terotorisasi.
* Receipt sesuai total.

### 4.4. Payment
**Tujuan Menu**
Menu untuk mencatat pembayaran manual yang diverifikasi kasir, mendukung full payment dan partial payment.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | PAYMENT CREATE, PRINT |
| Supervisor | PAYMENT VIEW, VOID/REFUND sesuai kebijakan |
| Administrator | FULL |
| Management | VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Payment No | Otomatis | Nomor |
| Order No | Ya | Order |
| Payment Method | Ya | Cash/Transfer/QRIS/Debit/Credit |
| Amount | Ya | Nominal |
| Reference No | Opsional | Referensi transfer/EDC |
| Verification Status | Ya | PENDING/VERIFIED/VOID |
| Created By/At | Otomatis | Audit |

**Business Rule & Validasi**
* Amount > 0.
* Payment tidak boleh melebihi balance kecuali kebijakan bisnis mengizinkan.
* Partial payment dapat berkali-kali.
* Payment posted tidak dihapus.
* Void/refund harus punya alasan dan audit.
* Payment status: UNPAID/PARTIAL/PAID/VOID/REFUNDED.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| PAYMENT_CREATE | Payment Create |
| PAYMENT_VOID | Payment Void |
| PAYMENT_REFUND | Payment Refund |
| PRINT_RECEIPT | Print Receipt |

**Acceptance Criteria**
* Full payment balance 0.
* Partial payment balance benar.
* Payment tidak hilang.
* Void/refund teraudit.
* Receipt sesuai payment.

### 4.5. Extension Rental
**Tujuan Menu**
Menambah durasi rental, misalnya dari 1 jam menjadi 2 jam, dengan pemeriksaan availability dan penambahan biaya.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | BOOKING EXTEND |
| Operator | BOOKING_EXTEND sesuai kebijakan |
| Supervisor | APPROVE_EXTEND bila diperlukan |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Booking No | Ya | Booking aktif |
| Old End Time | Otomatis | Snapshot |
| New End Time | Ya | Jam selesai baru |
| Additional Duration | Otomatis | Menit |
| Additional Amount | Otomatis | Charge |
| Reason | Ya | Alasan |
| Created By/At | Otomatis | Audit |

**Business Rule & Validasi**
* New end harus lebih besar dari old end.
* Slot tambahan harus tersedia.
* Extension disimpan sebagai histori, bukan overwrite tanpa jejak.
* Grand total dihitung ulang.
* Balance dihitung ulang.
* Completed/Cancelled tidak dapat extension.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| BOOKING_EXTEND | Booking Extend |
| ORDER_UPDATE | Order Update |
| PRINT_RECEIPT | Print Receipt |

**Acceptance Criteria**
* Extension tidak menimbulkan conflict.
* History lama/baru tersimpan.
* Total berubah benar.
* Balance berubah benar.

### 4.6. Rental Operation (Start / Finish Rental)
**Tujuan Menu**
Satu menu operasional yang digunakan Operator untuk menjalankan dan menyelesaikan rental. Operator menginput data awal saat customer mulai menggunakan jetski dan data akhir saat customer selesai. Menu yang sama mencatat waktu mulai/selesai, fuel awal/akhir, serta kilometer awal/akhir untuk kebutuhan perhitungan konsumsi bahan bakar, pemakaian unit, inventory, dan rekomendasi perawatan.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Operator | CHECKIN_CREATE |
| Kasir | CHECKIN CREATE bila diberi akses |
| Supervisor | VIEW/override sesuai kebijakan |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Booking No | Opsional | Relasi booking; NULL untuk walk-in order |
| Order No | Ya | Rental order/POS yang menjadi transaksi komersial |
| Customer | Ya | Customer terkait transaksi; dapat dipilih dari master customer |
| Jetski | Ya | Unit jetski yang digunakan |
| Start Time | Ya | Waktu mulai rental yang diinput Operator |
| End Time | Saat selesai | Waktu selesai rental yang diinput Operator |
| Fuel Level Start | Ya | Level BBM awal |
| Fuel Level End | Ya | Level BBM akhir |
| Kilometer Start | Ya | Kilometer/odometer awal |
| Kilometer End | Saat selesai | Kilometer/odometer akhir |
| Actual Duration | Otomatis | End Time - Start Time |
| Fuel Consumption | Otomatis | Perhitungan konsumsi berdasarkan data fuel |
| Kilometer Usage | Otomatis | Kilometer End - Kilometer Start |
| Maintenance Indicator | Otomatis | Indikator berdasarkan threshold pemakaian yang dikonfigurasi |
| Status | Otomatis | IN USE saat mulai, COMPLETED saat selesai |

**Business Rule & Validasi**
* Booking harus PAYMENT sesuai kebijakan final.
* Jetski harus unit yang dialokasikan.
* Hour meter tidak boleh turun.
* Check-in hanya sekali untuk sesi aktif.
* Status booking menjadi CHECKED_IN dan jetski IN_USE.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| RENTAL_START | Customer mulai menggunakan jetski |
| RENTAL_FINISH | Customer selesai menggunakan jetski |
| JTSKI_STATUS_CHANGE | Perubahan status jetski |
| RENTAL_METER_UPDATE | Update fuel/kilometer/usage data |

**Acceptance Criteria**
* Booking CHECKED_IN.
* Jetski IN USE.
* Meter/BBM tersimpan.
* Audit tersedia.

### 4.7. Check-Out
**Tujuan Menu**
Mengakhiri rental dan menghitung durasi aktual, konsumsi BBM, engine hour usage, serta overtime.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Operator | CHECKOUT_CREATE |
| Supervisor | VIEW |

**Action / Data**
| Action | Input / System | Description |
|---|---|---|
| Start Rental | Operator input | Start Time, Fuel Level Start, Kilometer Start |
| Finish Rental | Operator input | End Time, Fuel Level End, Kilometer End |
| Calculate | System | Actual Duration, Fuel Consumption, Kilometer Usage |
| Maintenance Check | System | Compare cumulative usage against maintenance threshold |
| Complete Rental | System | Update operation COMPLETED and jetski status |

**Business Rule & Validasi**
* Meter end >= meter start.
* Fuel input harus valid.
* Actual duration dihitung server.
* Status booking menjadi COMPLETED.
* Jetski menjadi AVAILABLE kecuali status maintenance/out-of-service.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| RENTAL_FINISH | Customer selesai menggunakan jetski |
| JTSKI_STATUS_CHANGE | Jtski kembali AVAILABLE/MAINTENANCE |
| RENTAL_METER_UPDATE | Fuel dan kilometer akhir tersimpan |

**Acceptance Criteria**
* Perhitungan benar.
* Booking COMPLETED.
* Jetski kembali AVAILABLE bila layak.
* Histori tersimpan.

### 4.8. Cancel / Void / Refund
**Tujuan Menu**
Memisahkan pembatalan transaksi dengan pembatalan payment agar histori keuangan tidak hilang.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | CANCEL sesuai status |
| Supervisor | VOID/REFUND |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Reference No | Ya | Booking/order/payment |
| Action | Ya | CANCEL/VOID/REFUND |
| Reason | Ya | Alasan |
| Amount | Jika refund | Nominal |
| Created By/At | Otomatis | Audit |

**Business Rule & Validasi**
* Transaksi tidak dihapus fisik.
* CANCELLED melepaskan slot.
* Payment VOID tidak menghapus record.
* Refund harus memiliki referensi payment.
* Hak void/refund dapat dibatasi supervisor.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| BOOKING_CANCEL | Booking Cancel |
| PAYMENT_VOID | Payment Void |
| PAYMENT_REFUND | Payment Refund |

**Acceptance Criteria**
* Tidak ada hard delete.
* Slot dilepas.
* Payment history tetap ada.
* Reason wajib.
* Audit tersedia.

---
## 5. MENU REPORT
Report menggunakan data transaksi yang sudah committed. Report tidak boleh mengubah data bisnis.

### 5.1. Dashboard
**Tujuan Menu**
Dashboard manajemen untuk revenue, booking dan kondisi operasional.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | REPORT DASHBOARD |
| Kasir | REPORT DASHBOARD |
| Operator | REPORT DASHBOARD |
| Supervisor | REPORT DASHBOARD |
| Management | REPORT DASHBOARD |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Date Range | Ya | Hari/bulan/custom |
| Outlet | Opsional | Jika multi-outlet |
| Revenue Today | Otomatis | Payment valid |
| MTD | Otomatis | Month to date |
| YTD | Otomatis | Year to date |
| Booking Today | Otomatis | Booking |
| Active Rental | Otomatis | CHECKED IN |
| Available Jetski | Otomatis | Unit available |
| Maintenance | Otomatis | Unit maintenance |

**Business Rule & Validasi**
* Dashboard read-only.
* Revenue berdasarkan payment valid.
* Filter tanggal harus konsisten.
* KPI harus menggunakan query terindeks/materialized summary jika volume besar.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| REPORT_DASHBOARD_VIEW | Report Dashboard View |
| REPORT_EXPORT | Report Export |

**Acceptance Criteria**
* Angka revenue sesuai payment.
* KPI booking benar.
* Filter bekerja.
* Tidak ada perubahan transaksi.

### 5.2. Booking Report
**Tujuan Menu**
Melihat daftar booking berdasarkan periode, status, customer, jetski dan sumber booking.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | REPORT BOOKING |
| Supervisor | REPORT BOOKING |
| Management | REPORT BOOKING |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Date From/To | Ya | Periode |
| Status | Opsional | Status transaksi |
| Jetski | Opsional | Unit |
| Customer | Opsional | Customer |
| Booking No | Opsional | Pencarian |

**Business Rule & Validasi**
* Query read-only.
* Export harus menggunakan filter yang sama.
* Timezone laporan harus mengikuti konfigurasi bisnis.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| REPORT_BOOKING_VIEW | Report Booking View |
| REPORT_EXPORT | Report Export |

**Acceptance Criteria**
* Filter benar.
* Data sesuai transaksi.
* Export sesuai filter.

### 5.3. Revenue & Payment Report
**Tujuan Menu**
Analisis payment valid, payment method, outstanding balance, partial payment, void/refund.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Kasir | VIEW |
| Supervisor | VIEW |
| Management | VIEW |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Period | Ya | Periode bisnis |
| Payment Method | Opsional | Metode |
| Payment Status | Opsional | Status |
| Transaction Status | Opsional | Status transaksi |

**Business Rule & Validasi**
* Revenue bukan grand total order jika belum dibayar; revenue report menggunakan definisi finance yang disepakati.
* Void/refund ditampilkan terpisah.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| REPORT_PAYMENT_VIEW | Report Payment View |
| REPORT_EXPORT | Report Export |

**Acceptance Criteria**
* Total payment dapat direkonsiliasi.
* Void/refund terpisah.
* Filter benar.

### 5.4. Rental Utilization & Jetski Report
**Tujuan Menu**
Menilai utilisasi setiap jetski, jam penggunaan, jumlah rental dan waktu idle.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Supervisor | REPORT ASSET |
| Management | REPORT ASSET |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Period | Ya | Periode |
| Jetski | Opsional | Unit |
| Status | Opsional | Status unit |

**Business Rule & Validasi**
* Utilisasi menggunakan rental operation/booking yang valid.
* Maintenance/out-of-service dipisahkan.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| REPORT_ASSET_VIEW | Report Asset View |
| REPORT_EXPORT | Report Export |

**Acceptance Criteria**
* Utilisasi dapat dihitung per unit.
* Periode konsisten.

### 5.5. Inventory & Fuel Report
**Tujuan Menu**
Report stock, movement, stock opname, fuel added/used/cost dan konsumsi per jetski

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Operator | VIEW |
| Supervisor | VIEW |
| Management | VIEW |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Period | Ya | Periode |
| Item | Opsional | Inventory item |
| Jetski | Opsional | Fuel |
| Transaction Type | Opsional | GR/GI/Adjustment/Transfer |

**Business Rule & Validasi**
* Report read-only.
* Fuel consumption harus konsisten dengan formula sumber.
* Stock report menggunakan ledger transaksi, bukan angka manual.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| REPORT_INVENTORY_VIEW | Report Inventory View |
| REPORT_FUEL_VIEW | Report Fuel View |
| REPORT_EXPORT | Report Export |

**Acceptance Criteria**
* Stock dapat direkonsiliasi.
* Fuel dapat direkonsiliasi.
* Export benar.

### 5.6. Audit Activity Report
**Tujuan Menu**
Menampilkan histori aktivitas sistem untuk kebutuhan audit operasional.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Administrator | AUDIT VIEW |
| Supervisor | AUDIT VIEW |
| Management | AUDIT VIEW |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Date Range | Ya | Periode |
| User | Opsional | Pelaku |
| Activity Code | Opsional | Aktivitas |
| Entity | Opsional | Entity |
| Entity ID | Opsional | Record |

**Business Rule & Validasi**
* Tidak dapat edit/delete.
* before_data/after_data hanya tampil untuk role berwenang.
* Sensitive data dapat dimasking.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| AUDIT_VIEW | Audit View |
| AUDIT_DETAIL_VIEW | Audit Detail View |

**Acceptance Criteria**
* Log immutable.
* Filter bekerja.
* Detail before/after aman.

---

## 6. MENU INVENTORY
Inventory mengikuti kebutuhan sumber: item master, goods receipt, goods issue, adjustment, transfer, dan stock opname.

### 6.1. Fuel Transaction
**Tujuan Menu**
Mencatat BBM yang digunakan/ditambahkan dan menjadi dasar analisis konsumsi per jetski.

**Aktor & Permission**
| Aktor | Permission / Aksi |
|---|---|
| Operator | FUEL CREATE |
| Supervisor | FUEL VIEW |
| Management | FUEL VIEW |
| Administrator | FULL |

**Field / Data**
| Field | Wajib | Keterangan |
|---|---|---|
| Fuel Transaction No | Otomatis | Nomor |
| Date | Ya | Tanggal |
| Jetski | Ya | Unit |
| Fuel Added | Ya | BBM masuk |
| Fuel Used | Otomatis/opsional | Dari meter/operasi |
| Fuel Cost | Opsional | Biaya |
| Reference | Opsional | Nota |

**Business Rule & Validasi**
* Fuel Added >= 0.
* Fuel Used tidak boleh negatif.
* Konsumsi harus dapat direkonsiliasi dengan fuel start/end.
* `created_by`/`created_at` wajib.

*(Gambar Flow Menu dan Sequence Diagram dilewati - Sisipkan Gambar)*

**Activity Log**
| Activity Code | Kapan Dicatat |
|---|---|
| FUEL_CREATE | Fuel Create |
| FUEL_UPDATE | Fuel Update |

**Acceptance Criteria**
* Fuel dapat dilacak per jetski.
* Cost tersimpan jika digunakan.
* Report fuel konsisten.

---
**PART OF APPENDIX**
*(referensi pakai copilot untuk create table)*

## 7. STATUS TRANSAKSI FINAL
| Status | Arti | Mengunci Slot | Next |
|---|---|---|---|
| DRAFT | Transaksi persiapan; customer belum final | Tidak | CONFIRMED/CANCELLED |
| CONFIRMED | Customer sudah confirm, hampir pasti bayar dan sudah/dekat lokasi | Ya | PAYMENT/CANCELLED |
| PAYMENT | Customer sudah membayar/diverifikasi | Ya | CHECKED_IN atau proses void/cancel sesuai kebijakan |
| CHECKED_IN | Rental sedang berjalan | Ya | COMPLETED |
| COMPLETED | Rental selesai | Tidak | |
| CANCELLED | Transaksi dibatalkan | Tidak | |

## 8. Status Jetski
| Status | Makna |
|---|---|
| AVAILABLE | Unit dapat dialokasikan. |
| RESERVED | Unit memiliki slot CONFIRMED/PAYMENT. |
| IN_USE | Unit sedang CHECKED_IN. |
| MAINTENANCE | Unit tidak dapat dibooking. |
| OUT_OF_SERVICE | Unit tidak dapat digunakan. |

## 9. Aturan Double Booking
`EXISTING.start_time < NEW.end_time AND EXISTING.end_time > NEW.start_time`
* Blocking booking status: CONFIRMED, PAYMENT, CHECKED_IN
* Non-blocking: DRAFT, COMPLETED, CANCELLED

## 10. Standar Database & Audit
| Tabel | Kolom Audit |
|---|---|
| Semua transaksi | `created_by`, `created_at` |
| Master | `created_by`, `created_at`, `updated_by`, `updated_at` |
| History | `created_by`, `created_at` |
| Activity Log | `user_id`, `activity_code`, `entity_type`, `entity_id`, `before_data`, `after_data`, `created_at` |

## 11. System Activity Log
| Code | Aktivitas |
|---|---|
| LOGIN | Login |
| LOGOUT | Logout |
| BOOKING_CREATE | Buat booking |
| BOOKING_UPDATE | Ubah booking |
| BOOKING_CONFIRM | Confirm booking |
| BOOKING_CANCEL | Cancel booking |
| BOOKING_EXTEND | Extension |
| PAYMENT_CREATE | Buat payment |
| PAYMENT_VOID | Void |
| PAYMENT_REFUND | Refund |
| CHECKIN_CREATE | Check-in |
| CHECKOUT_CREATE | Check-out |
| PRINT_RECEIPT | Cetak |
| MASTER_EQUIPMENT_CREATE | Tambah equipment |
| MASTER_EQUIPMENT_UPDATE | Ubah equipment |
| USER_CREATE | Tambah user |
| USER_UPDATE | Ubah user |
| INVENTORY_ADJUST | Adjustment |
| FUEL_CREATE | Input fuel |

## 12. Production & Commercial Readiness
| Area | Requirement |
|---|---|
| Security | HTTPS, secure session, password hash, authorization server-side, parameterized query, CSRF protection untuk web form. |
| Backup | Backup database otomatis, retensi, restore test berkala. |
| Monitoring | Application error log, DB health, CPU/RAM/storage, failed jobs. |
| Audit | Activity log immutable dari UI normal. |
| Concurrency | Booking/extension/payment memakai transaction sesuai kebutuhan. |
| Data Integrity | FK, unique index, check constraints/application validation. |
| Deployment | Dev → Staging → UAT → Production; migration versioned. |
| Configuration | Harga, tax, outlet, operating hours dan permission tidak hard-code. |
| Scalability | Index query scheduler/payment/report; pagination untuk list. |
| Privacy | Data customer/payment dibatasi berdasarkan role. |
| Recovery | RPO/RTO harus ditetapkan sebelum commercial go-live. |
| Multi-outlet | Tambahkan organization/outlet_id bila produk akan digunakan multi-lokasi. |

## 13. Error Code Minimum
| Kode | Makna |
|---|---|
| AUTH_UNAUTHORIZED | Belum login |
| AUTH_FORBIDDEN | Tidak punya permission |
| VALIDATION_ERROR | Input tidak valid |
| JTSKI_TIME_CONFLICT | Bentrok jadwal jetski |
| JTSKI_UNAVAILABLE | Jetski maintenance/out of service |
| BOOKING_INVALID_STATUS | Status tidak mengizinkan aksi |
| PAYMENT_INVALID_AMOUNT | Nominal payment invalid |
| PAYMENT_ALREADY_VOID | Payment sudah void |
| EXTENSION_TIME_CONFLICT | Extension bentrok |
| INVENTORY_INSUFFICIENT | Stock tidak cukup |
| TRANSACTION_FAILED | Transaction database gagal |

## 14. QA/UAT Minimum
| TC | Skenario | Expected |
|---|---|---|
| TC-001 | Create booking | DRAFT |
| TC-002 | Confirm available | CONFIRMED + reserve |
| TC-003 | Confirm conflict | Rejected |
| TC-004 | Full payment | Payment PAID |
| TC-005 | Partial payment | Balance benar |
| TC-006 | Second payment | PAID |
| TC-007 | Extension 1 -> 2 jam | Total/balance updated |
| TC-008 | Extension conflict | Rejected |
| TC-009 | Check-in | CHECKED_IN + IN_USE |
| TC-010 | Check-out | COMPLETED + AVAILABLE |
| TC-011 | Print | Latest committed data |
| TC-012 | Concurrent booking | Only one success |
| TC-013 | Equipment CRUD | Valid + audited |
| TC-014 | User CRUD | Role enforced |
| TC-015 | Goods receipt | Stock increases |
| TC-016 | Goods issue | Stock decreases |
| TC-017 | Stock opname | Difference posted as adjustment |
| TC-018 | Fuel | Consumption report consistent |
| TC-019 | Audit | Activity recorded |
| TC-020 | Unauthorized action | 403/forbidden |

## 15. Open Business Decisions Sebelum Go-Live
| ID | Keputusan |
|---|---|
| DEC-001 | Formula harga rental berdasarkan durasi/unit. |
| DEC-002 | Apakah CHECKED_IN selalu mensyaratkan PAYMENT/PAID. |
| DEC-003 | Batas waktu CONFIRMED sebelum otomatis dibatalkan/expired. |
| DEC-004 | Kebijakan refund dan cancellation fee. |
| DEC-005 | Kebijakan overtime. |
| DEC-006 | Formula discount dan siapa yang boleh override. |
| DEC-007 | Tax rate dan rounding. |
| DEC-008 | Operating hours dan timezone. |
| DEC-009 | Apakah multi-outlet/multi-tenant masuk Phase 1. |
| DEC-010 | Printer thermal/A4/PDF. |
| DEC-011 | RPO/RTO dan SLA production. |
| DEC-012 | Approval workflow untuk void/refund/stock adjustment. |
| DEC-013 | Master Equipment Type: daftar tipe final. |

## 16. Developer Handoff Checklist
* Semua menu memiliki permission.
* Semua transaksi menggunakan transaction boundary jika mengubah beberapa tabel.
* `created_by` dan `created_at` otomatis dari authenticated user/server.
* Activity log dibuat untuk aktivitas kritikal.
* Tidak ada hard delete transaksi.
* Booking DRAFT tidak memblokir slot.
* Confirm melakukan re-check availability.
* Scheduler dan Booking menggunakan sumber data yang sama.
* Payment full/partial dapat direkonsiliasi.
* Extension menyimpan history.
* Check-in/out menyimpan meter dan BBM.
* Inventory menggunakan ledger.
* Stock opname menghasilkan adjustment.
* Report read-only.
* Print menggunakan latest committed transaction. Setiap payment sukses menghasilkan dua output: (1) Customer Payment Bill/Receipt untuk customer; (2) Operator Payment Confirmation Bill sebagai bukti internal bahwa customer telah menyelesaikan pembayaran.
* QA/UAT Section 14 lulus sebelum production.

---
## 17. DATABASE DESIGN & POSTGRESQL IMPLEMENTATION

### 17.1 Database Naming Convention
| Object | Pattern | Example | Usage |
|---|---|---|---|
| Master table | `mst_<entity>` | `mst_user` | Reference/master data |
| Transaction header | `trx_<transaction>` | `trx_booking` | Operational transaction header |
| Transaction detail | `trx_<transaction>_dtl` | `trx_order_dtl` | Transaction line/detail |
| Reference table | `ref_<entity>` | `ref_equipment_type` | Controlled reference/parameter |
| Audit/log table | `system_activity_log` | `system_activity_log` | Immutable activity audit |
| Primary key | `<entity>_id` | `user_id` | Surrogate identifier |
| Business number | `<transaction>_number` | `booking_number` | Human-readable document number |
| Foreign key | `<entity>_id` | `customer_id` | Relationship |
| Created fields | `created_at` / `created_by` | `created_at` | Audit creation |
| Updated fields | `updated_at` / `updated_by` | `updated_at` | Audit update |

### 17.2 General Database Rules
* Use BIGINT/BIGSERIAL for internal identifiers unless a later platform standard requires UUID.
* Use NUMERIC(18,2) for monetary amounts. Do not use floating-point types for money.
* Use TIMESTAMP WITH TIME ZONE for operational timestamps; DATE/TIME may be used for business-only date/time values.
* Do not use PostgreSQL ENUM for business statuses in Phase 1. Store status as VARCHAR with CHECK constraints so status changes can be managed through application rules.
* Transactions must not be hard-deleted. Use status, void, refund, cancellation, or reversal records.
* `created_by`/`updated_by` are populated by the authenticated application user; they must not be accepted as trusted client input.
* Historical transaction records store snapshots of names/prices where required so master changes do not rewrite history.
* Multi-table writes must execute inside one database transaction.
* Foreign keys and unique constraints must be enforced in PostgreSQL, not only in the UI.

### 17.3 Table Catalogue
*(Tabel katalog dilewati untuk ringkasan. Silakan merujuk ke DDL di bawah untuk struktur lengkap)*

### 17.8 PostgreSQL DDL Script
```sql
CREATE SCHEMA IF NOT EXISTS app;
-- MASTER/REFERENCE
CREATE TABLE app.mst_outlet (
    outlet_id BIGSERIAL PRIMARY KEY,
    outlet_code VARCHAR(50) NOT NULL UNIQUE,
    outlet_name VARCHAR(150) NOT NULL,
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMPTZ,
    updated_by BIGINT
);

CREATE TABLE app.mst_role (
    role_id BIGSERIAL PRIMARY KEY,
    role_code VARCHAR(50) NOT NULL UNIQUE,
    role_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMPTZ,
    updated_by BIGINT
);

CREATE TABLE app.mst_permission (
    permission_id BIGSERIAL PRIMARY KEY,
    permission_code VARCHAR(100) NOT NULL UNIQUE,
    permission_name VARCHAR(150) NOT NULL,
    module_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT
);

CREATE TABLE app.mst_role_permission (
    role_permission_id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES app.mst_role(role_id),
    permission_id BIGINT NOT NULL REFERENCES app.mst_permission(permission_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    CONSTRAINT uk_mst_role_permission UNIQUE (role_id, permission_id)
);

CREATE TABLE app.mst_user (
    user_id BIGSERIAL PRIMARY KEY,
    user_code VARCHAR(50) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL UNIQUE,
    user_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE,
    phone_number VARCHAR(30),
    role_id BIGINT NOT NULL REFERENCES app.mst_role(role_id),
    outlet_id BIGINT REFERENCES app.mst_outlet(outlet_id),
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id)
);

CREATE TABLE app.ref_equipment_type (
    equipment_type_id BIGSERIAL PRIMARY KEY,
    type_code VARCHAR(50) NOT NULL UNIQUE,
    type_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id)
);

CREATE TABLE app.mst_customer (
    customer_id BIGSERIAL PRIMARY KEY,
    customer_code VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(30),
    identity_number VARCHAR(100),
    email VARCHAR(150),
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id)
);

-- Optional customer identifiers: uniqueness only when values are provided
CREATE UNIQUE INDEX uk_mst_customer_phone ON app.mst_customer (phone_number) WHERE phone_number IS NOT NULL;
CREATE UNIQUE INDEX uk_mst_customer_identity ON app.mst_customer (identity_number) WHERE identity_number IS NOT NULL;

CREATE TABLE app.mst_equipment (
    equipment_id BIGSERIAL PRIMARY KEY,
    equipment_code VARCHAR(50) NOT NULL UNIQUE,
    equipment_name VARCHAR(150) NOT NULL,
    equipment_type_id BIGINT REFERENCES app.ref_equipment_type(equipment_type_id),
    rental_price NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (rental_price >= 0),
    uom_id BIGINT NOT NULL REFERENCES app.mst_uom(uom_id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id),
    CONSTRAINT ck_equipment_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE TABLE app.mst_jetski (
    jetski_id BIGSERIAL PRIMARY KEY,
    jetski_code VARCHAR(50) NOT NULL UNIQUE,
    jetski_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(100) UNIQUE,
    status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
    hour_meter NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (hour_meter >= 0),
    outlet_id BIGINT REFERENCES app.mst_outlet(outlet_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id),
    CONSTRAINT ck_jetski_status CHECK (
        status IN ('AVAILABLE','RESERVED', 'IN_USE','MAINTENANCE', 'OUT_OF_SERVICE')
    )
);

CREATE TABLE app.mst_payment_method (
    payment_method_id BIGSERIAL PRIMARY KEY,
    payment_method_code VARCHAR(50) NOT NULL UNIQUE,
    payment_method_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id)
);

CREATE TABLE app.mst_rental_rate (
    rental_rate_id BIGSERIAL PRIMARY KEY,
    rate_code VARCHAR(50) NOT NULL UNIQUE,
    jetski_id BIGINT REFERENCES app.mst_jetski(jetski_id),
    equipment_type_id BIGINT REFERENCES app.ref_equipment_type(equipment_type_id),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    price NUMERIC(18,2) NOT NULL CHECK (price >= 0),
    effective_from DATE NOT NULL,
    effective_to DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id),
    CONSTRAINT ck_rental_rate_date CHECK (effective_to IS NULL OR effective_to >= effective_from),
    CONSTRAINT ck_rental_rate_scope CHECK (jetski_id IS NOT NULL OR equipment_type_id IS NOT NULL),
    CONSTRAINT ck_rental_rate_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- TRANSACTIONS
CREATE TABLE app.trx_booking (
    booking_id BIGSERIAL PRIMARY KEY,
    booking_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id BIGINT NOT NULL REFERENCES app.mst_customer(customer_id),
    booking_date DATE NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    grand_total NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT REFERENCES app.mst_user(user_id),
    updated_at TIMESTAMPTZ,
    updated_by BIGINT REFERENCES app.mst_user(user_id),
    CONSTRAINT ck_booking_time CHECK (end_time > start_time),
    CONSTRAINT ck_booking_status CHECK (
        status IN ('DRAFT', 'CONFIRMED', 'PAYMENT', 'CHECKED_IN', 'COMPLETED', 'CANCELLED')
    )
);

-- Note: The rest of the transaction tables (trx_order, trx_payment, trx_rental_operation, trx_fuel_transaction, etc.)
-- follow similar structured DDL patterns based on the source document specifications.

-- INDEXES
CREATE INDEX idx_trx_booking_schedule ON app.trx_booking (start_time, end_time, status);
CREATE INDEX idx_trx_booking_customer ON app.trx_booking (customer_id, booking_date);
CREATE INDEX idx_trx_payment_order ON app.trx_payment (order_id, payment_date);
CREATE INDEX idx_trx_payment_booking ON app.trx_payment (booking_id, payment_date);
CREATE INDEX idx_trx_order_customer ON app.trx_order (customer_id, order_date);
```

### 17.9 Booking Double-Booking Constraint/Query
PostgreSQL CHECK constraint tidak cukup untuk mencegah overlap booking antar baris:
```sql
SELECT 1
FROM app.trx_booking b
JOIN app.trx_booking_dtl d ON d.booking_id = b.booking_id
WHERE d.jetski_id = :jetski_id
AND b.status IN ('CONFIRMED', 'PAYMENT', 'CHECKED_IN')
AND b.start_time < :new_end_time
AND b.end_time > :new_start_time
FOR UPDATE;
```
Jika query menghasilkan row, booking baru harus ditolak dengan error code `JTSKI_TIME_CONFLICT`.

### 17.11 Fuel Consumption Formula
```sql
-- Per rental operation
fuel_consumption = fuel_level_start + fuel_added - fuel_level_end

-- Periode/report
SELECT
    jetski_id,
    SUM(fuel_level_start) AS total_fuel_start,
    SUM(fuel_added) AS total_fuel_added,
    SUM(fuel_level_end) AS total_fuel_end,
    SUM(fuel_level_start + fuel_added - fuel_level_end) AS total_fuel_consumption
FROM app.trx_rental_operation
WHERE check_in_time >= :date_from
AND check_in_time < :date_to
GROUP BY jetski_id;
```

## 18. Database Delivery Checklist
* Semua master tables menggunakan `mst_` naming.
* Semua operational transactions menggunakan `trx_` naming.
* Reference data menggunakan `ref_` naming.
* Semua table dan column names dalam bahasa Inggris.
* Primary keys dan foreign keys explicitly defined.
* Unique business codes/numbers enforced at database level.
* Monetary fields menggunakan `NUMERIC(18,2)`.
* Booking overlap di check server-side dalam transaction.
* Payment mendukung full dan partial payment.
* Extension disimpan sebagai history.
* Check-in/out menyimpan meter dan fuel snapshots.
* SQL migration is version-controlled.
* Customer master bersifat reusable.

### 18.4 Payment Print Output & Rental Operation Revision
*(Bagian ini merupakan keputusan terbaru untuk implementasi programmer)*

**A. Customer Payment Bill / Receipt**
Tujuan: dokumen yang diberikan kepada customer sebagai bukti pembayaran.

**B. Operator Payment Confirmation Bill**
Tujuan: dokumen internal untuk Operator sebagai tanda bahwa customer telah menyelesaikan pembayaran.

**Activity Codes Tambahan**
| Activity Code | Description |
|---|---|
| RENTAL_START | Operator memulai rental |
| RENTAL_FINISH | Operator menyelesaikan rental |
| RENTAL_METER_UPDATE | Update fuel/kilometer |
| PAYMENT_CUSTOMER_BILL_PRINT | Cetak bill/receipt customer |
| PAYMENT_OPERATOR_BILL_PRINT | Cetak payment confirmation bill untuk operator |
| MAINTENANCE_INDICATOR_TRIGGER | Maintenance indicator aktif |

*(Gambar ERD dilewati - Sisipkan Gambar Relasi Entity Database)*
