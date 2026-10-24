export interface GuideStep {
  stepNumber: number
  title: string
  description: string
  tips?: string
}

export interface GuideItem {
  id: string
  title: string
  category: string
  summary: string
  badgeText: string
  badgeTone?: "blue" | "emerald" | "amber" | "purple" | "rose" | "orange"
  steps: GuideStep[]
  importantNotes?: string[]
  actionLink?: {
    label: string
    href: string
  }
}

export interface RoleGuideSection {
  roleCode: "OPR" | "KASIR" | "PILOT" | "FINANCE" | "ADMIN"
  roleTitle: string
  roleSubtitle: string
  guides: GuideItem[]
}

export const ROLE_GUIDES: RoleGuideSection[] = [
  // ==========================================
  // 1. OPERATOR LAPANGAN (OPR)
  // ==========================================
  {
    roleCode: "OPR",
    roleTitle: "Operator Lapangan & Dermaga",
    roleSubtitle: "SOP check-in/out jetski, parasailing, swap armada rusak, dan pembatalan sesi di dermaga.",
    guides: [
      {
        id: "opr-checkin-jetski",
        title: "Prosedur Check-In Armada Jetski",
        category: "Operasional Jetski",
        badgeText: "Wajib di Dermaga",
        badgeTone: "orange",
        summary: "Memulai sesi berlayar jetski untuk tamu yang sudah terdaftar di daftar antrean.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Tab Antrean Jetski",
            description: "Masuk ke menu Operasional Jetski > Antrean Jetski. Pastikan nama tamu atau kode booking (misal: BKG-...) sudah muncul dengan status Lunas atau DP (atau bertanda Partner).",
            tips: "Tamu Partner otomatis Bypass Pembayaran dan dapat langsung di-check-in meskipun belum bayar.",
          },
          {
            stepNumber: 2,
            title: "Klik Tombol Check-In",
            description: "Tekan tombol 'Check-In' di baris booking tamu untuk membuka modal penugasan armada.",
          },
          {
            stepNumber: 3,
            title: "Pilih Armada Jetski & Catat Kondisi Fisik",
            description: "Pilih unit Jetski yang berstatus AVAILABLE. Masukkan angka Hour Meter Awal (HM) yang tertera di speedometer jetski dan estimasi Bahan Bakar Awal (Fuel Level).",
            tips: "Pastikan angka HM tidak lebih kecil dari angka trip sebelumnya untuk menjaga keakuratan utilisasi mesin.",
          },
          {
            stepNumber: 4,
            title: "Tugaskan Captain Jetski & Pilot Drone (Jika Ada)",
            description: "Pilih Captain Jetski yang akan mendampingi tamu. Jika paket memiliki add-on Drone Jetski, dropdown Pilot Drone Jetski wajib dipilih.",
          },
          {
            stepNumber: 5,
            title: "Konfirmasi & Mulai Sesi",
            description: "Tekan 'Mulai Sesi Operasional'. Booking otomatis berpindah ke tab 'Sesi Aktif' dan timer durasi mulai berjalan.",
          },
        ],
        importantNotes: [
          "Dilarang memilih jetski yang berstatus MAINTENANCE atau OUT_OF_SERVICE.",
          "Jika tamu memesan lebih dari 1 unit jetski, pilih unit dan isi HM untuk masing-masing unit secara lengkap.",
        ],
        actionLink: {
          label: "Buka Operasional Jetski",
          href: "/operasional-jetski/antrean",
        },
      },
      {
        id: "opr-checkout-jetski",
        title: "Prosedur Check-Out Jetski (Sesi Selesai)",
        category: "Operasional Jetski",
        badgeText: "Sesi Selesai",
        badgeTone: "emerald",
        summary: "Menutup sesi perjalanan jetski saat tamu kembali ke dermaga.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Tab Sesi Aktif",
            description: "Masuk ke menu Operasional Jetski > Sesi Aktif. Cari unit jetski atau nama tamu yang baru saja merapat ke dermaga.",
          },
          {
            stepNumber: 2,
            title: "Tekan Tombol Check-Out",
            description: "Klik tombol 'Check-Out' pada kartu sesi jetski yang bersangkutan.",
          },
          {
            stepNumber: 3,
            title: "Input Hour Meter Akhir & BBM Akhir",
            description: "Catat angka Hour Meter Akhir dari speedometer jetski. Masukkan sisa level BBM saat merapat. Jika di tengah danau ada penambahan BBM darurat, isi pada kolom 'Penambahan BBM (Liter)'.",
          },
          {
            stepNumber: 4,
            title: "Catatan Kondisi Unit / Maintenance (Opsional)",
            description: "Jika selama pemakaian ada kendala (misal: mesin brebet, lecet bodi, teritip), tuliskan pada kolom 'Catatan Kendala'.",
          },
          {
            stepNumber: 5,
            title: "Simpan Check-Out",
            description: "Tekan 'Selesaikan Sesi'. Armada otomatis kembali berstatus AVAILABLE dan siap disewa tamu berikutnya.",
          },
        ],
        importantNotes: [
          "Angka HM Akhir wajib lebih besar atau sama dengan HM Awal.",
          "Jika booking masih memiliki kekurangan pembayaran, status reservasi akan otomatis menjadi UNSETTLED (Kurang Bayar) dan harus diselesaikan di kasir.",
        ],
        actionLink: {
          label: "Buka Sesi Aktif Jetski",
          href: "/operasional-jetski/sesi-aktif",
        },
      },
      {
        id: "opr-checkin-parasailing",
        title: "Prosedur Check-In & Check-Out Parasailing",
        category: "Operasional Parasailing",
        badgeText: "Wahana Udara",
        badgeTone: "blue",
        summary: "Alur penugasan kru kapal penarik dan check-out kepulangan parasailing.",
        steps: [
          {
            stepNumber: 1,
            title: "Pilih Tamu di Antrean Parasailing",
            description: "Masuk ke menu Operasional Parasailing > Antrean Parasailing, lalu klik 'Check-In' pada tamu yang siap berlayar.",
          },
          {
            stepNumber: 2,
            title: "Tugaskan Kru Kapal & Pilot Drone Parasailing",
            description: "Pilih Pilot Parasailing (Nahkoda Boat). Jika ada dokumentasi udara, pilih kru Pilot Drone Parasailing yang bertugas di atas kapal.",
          },
          {
            stepNumber: 3,
            title: "Mulai Trip Parasailing",
            description: "Tekan tombol 'Check-In Parasailing'. Data berpindah ke tab 'Sesi Aktif Parasailing'.",
          },
          {
            stepNumber: 4,
            title: "Check-Out Saat Kapal Kembali",
            description: "Ketika boat parasailing kembali ke dermaga, klik 'Check-Out' pada tab Sesi Aktif Parasailing untuk menyelesaikan trip.",
          },
        ],
        actionLink: {
          label: "Buka Operasional Parasailing",
          href: "/operasional-parasailing/antrean",
        },
      },
      {
        id: "opr-swap-jetski",
        title: "Penanganan Jetski Mogok / Rusak (Fitur Swap)",
        category: "Penanganan Darurat",
        badgeText: "Armada Rusak",
        badgeTone: "rose",
        summary: "Prosedur penukaran armada di tengah perjalanan tanpa membatalkan transaksi tamu.",
        steps: [
          {
            stepNumber: 1,
            title: "Temukan Sesi di Sesi Aktif",
            description: "Buka tab Sesi Aktif Jetski pada sesi yang mengalami kendala teknis.",
          },
          {
            stepNumber: 2,
            title: "Klik Tombol Swap Unit (Ganti Jetski)",
            description: "Tekan tombol 'Swap / Ganti Jetski' pada kartu sesi.",
          },
          {
            stepNumber: 3,
            title: "Tutup Log Unit Lama & Masukkan Unit Pengganti",
            description: "Masukkan HM Akhir unit yang rusak beserta alasan kerusakan. Selanjutnya, pilih unit jetski baru yang tersedia dan catat HM Awal unit pengganti.",
          },
          {
            stepNumber: 4,
            title: "Simpan Pergantian",
            description: "Sistem otomatis mengubah status unit lama menjadi MAINTENANCE dan memindahkan trip tamu ke unit baru.",
          },
        ],
        importantNotes: [
          "Unit lama yang rusak akan otomatis terkunci dari daftar antrean sampai diperbaiki oleh mekanik.",
        ],
        actionLink: {
          label: "Lihat Status Armada",
          href: "/operasional-jetski/armada",
        },
      },
      {
        id: "opr-undo-operation",
        title: "Pembatalan Check-In / Check-Out (Fitur Undo)",
        category: "Koreksi Data",
        badgeText: "Fitur Proteksi",
        badgeTone: "amber",
        summary: "Membatalkan check-in atau check-out yang salah klik sebelum tanggal transaksi di-closing.",
        steps: [
          {
            stepNumber: 1,
            title: "Pastikan Transaksi Belum Di-Closing",
            description: "Fitur Undo hanya dapat dijalankan untuk transaksi hari berjalan yang belum di-closing oleh kasir/finance.",
          },
          {
            stepNumber: 2,
            title: "Klik Tombol Undo di Sesi Aktif / Riwayat",
            description: "Tekan tombol 'Batalkan Check-In' atau 'Batalkan Check-Out'.",
          },
          {
            stepNumber: 3,
            title: "Isi Alasan Pembatalan (Mandatory)",
            description: "Tuliskan alasan jelas mengapa dibatalkan (misal: 'Salah pilih armada jetski JS-02 harusnya JS-05'). Alasan ini otomatis dicatat ke Audit Trail.",
          },
          {
            stepNumber: 4,
            title: "Konfirmasi Rollback",
            description: "Status armada dan booking otomatis dikembalikan ke kondisi sebelumnya secara aman.",
          },
        ],
        importantNotes: [
          "Undo Check-In ditolak oleh sistem jika Pilot Drone sudah mengunggah file bukti pengiriman foto/video.",
          "Undo ditolak jika booking sudah memiliki perpanjangan sewa (rental extension).",
        ],
      },
    ],
  },

  // ==========================================
  // 2. KASIR & FRONT DESK (KASIR)
  // ==========================================
  {
    roleCode: "KASIR",
    roleTitle: "Kasir & Front Desk",
    roleSubtitle: "SOP pembuatan reservasi tamu, penerimaan pembayaran DP/Lunas/Split, cetak struk, dan closing kasir.",
    guides: [
      {
        id: "kasir-reservasi",
        title: "Membuat Reservasi Baru Tamu",
        category: "Reservasi",
        badgeText: "Alur Utama",
        badgeTone: "orange",
        summary: "Mendaftarkan pesanan wahana tamu perorangan maupun rombongan.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Halaman Reservasi Baru",
            description: "Klik menu Transaksi > Reservasi. Tampilan halaman terbagi 2: Form Input di sebelah kiri dan Ringkasan Tagihan di sebelah kanan.",
          },
          {
            stepNumber: 2,
            title: "Pilih Pelanggan atau Tambah Tamu Baru",
            description: "Ketik nama pelanggan, nomor WhatsApp, atau 'Partner' pada kolom pencarian. Jika tamu baru, klik tab 'Baru' lalu isi Nama dan No HP.",
          },
          {
            stepNumber: 3,
            title: "Tentukan Jadwal & Jam Main",
            description: "Pilih Tanggal Sewa. Pilih 'Jam Spesifik' jika tamu booking jam tertentu, atau 'Open Ticket (Fleksibel)' jika tamu bebas datang seharian.",
          },
          {
            stepNumber: 4,
            title: "Pilih Paket Wisata & Add-on",
            description: "Pilih Paket Jetski, Parasailing, dan Sesi Drone yang diinginkan. Anda dapat menambah beberapa paket sekaligus (+ Tambah Paket).",
            tips: "Khusus paket Flyboard, sistem otomatis menggratiskan Drone Follow Object (FO Rp 0) sesuai kuota unit Flyboard.",
          },
          {
            stepNumber: 5,
            title: "Pilih Opsi Pembayaran",
            description: "Pilih 'Bayar Nanti' (booking confirmed), 'Uang Muka (DP)', atau 'Bayar Lunas'. Jika memilih DP, masukkan nominal DP (tersedia tombol cepat 30% / 50%).",
          },
          {
            stepNumber: 6,
            title: "Simpan & Konfirmasi",
            description: "Klik 'Simpan Reservasi'. Modal re-check rincian tagihan akan muncul sebelum data tersimpan ke sistem.",
          },
        ],
        actionLink: {
          label: "Buka Formulir Reservasi",
          href: "/reservasi",
        },
      },
      {
        id: "kasir-pembayaran-split",
        title: "Penerimaan Pembayaran & Split Payment",
        category: "Kasir POS",
        badgeText: "Multi-Metode",
        badgeTone: "emerald",
        summary: "Melayani pelunasan tagihan dengan satu metode atau kombinasi metode terpisah.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Menu Pembayaran",
            description: "Masuk ke menu Transaksi > Pembayaran. Temukan nomor booking tamu yang berstatus Belum Lunas atau DP.",
          },
          {
            stepNumber: 2,
            title: "Buka Dialog Pembayaran",
            description: "Klik tombol 'Bayar / Lunasi' pada baris booking.",
          },
          {
            stepNumber: 3,
            title: "Pembayaran Tunggal vs Split Payment",
            description: "Untuk bayar pakai 1 metode: pilih metode pembayaran (misal Tunai, QRIS, EDC BRI). Untuk bayar kombinasi (misal separuh tunai separuh transfer): aktifkan tombol toggle 'Split Metode Pembayaran'.",
          },
          {
            stepNumber: 4,
            title: "Atur Pembagian Nominal Split",
            description: "Masukkan nominal pokok untuk metode pertama, lalu klik '+ Tambah Split'. Sistem akan otomatis menghitung sisa nominal untuk metode kedua hingga totalnya sesuai sisa tagihan.",
            tips: "Jika metode memiliki biaya MDR (misal Kartu Kredit 1.5%), sistem otomatis menghitung tambahan biaya MDR tanpa memotong pendapatan sewa.",
          },
          {
            stepNumber: 5,
            title: "Proses & Cetak Struk",
            description: "Tekan 'Proses Pembayaran'. Setelah berhasil, dialog cetak struk kasir otomatis siap dicetak ke printer thermal / dot-matrix.",
          },
        ],
        actionLink: {
          label: "Buka Kasir Pembayaran",
          href: "/pembayaran",
        },
      },
      {
        id: "kasir-closing",
        title: "Tutup Kasir Harian (Close Transaksi)",
        category: "Penutupan Shift",
        badgeText: "Wajib Setiap Hari",
        badgeTone: "purple",
        summary: "Menutup transaksi harian kasir untuk diserahkan ke tim Finance.",
        steps: [
          {
            stepNumber: 1,
            title: "Pastikan Seluruh Tamu Telah Selesai",
            description: "Syarat tutup kasir: Seluruh reservasi pada tanggal closing wajib sudah berstatus COMPLETED atau CANCELLED. Tidak boleh ada tamu yang masih berstatus CHECKED_IN di danau.",
          },
          {
            stepNumber: 2,
            title: "Buka Menu Close Transaksi",
            description: "Klik Transaksi > Close Transaksi. Pilih tanggal transaksi (default hari ini, atau gunakan Date Picker jika closing tanggal kemarin).",
          },
          {
            stepNumber: 3,
            title: "Periksa Rekapitulasi Pembayaran",
            description: "Periksa total penerimaan uang tunai, EDC, transfer bank, dan QRIS. Hitung fisik uang kas kasir.",
          },
          {
            stepNumber: 4,
            title: "Kirim Closing ke Finance",
            description: "Tuliskan catatan kasir jika ada selisih atau pesan khusus, lalu tekan 'Tutup Transaksi & Ajukan ke Finance'. Status transaksi berubah menjadi SUBMITTED.",
          },
        ],
        actionLink: {
          label: "Buka Close Transaksi",
          href: "/close-transaksi",
        },
      },
    ],
  },

  // ==========================================
  // 3. PILOT DRONE (PILOT)
  // ==========================================
  {
    roleCode: "PILOT",
    roleTitle: "Pilot Drone & Dokumentasi",
    roleSubtitle: "SOP pengambilan video/foto, pengiriman hasil editan ke WhatsApp tamu, dan upload bukti serah terima.",
    guides: [
      {
        id: "pilot-workflow",
        title: "Alur Kerja Pilot Drone Dari Awal Sampai Akhir",
        category: "Workflow Drone",
        badgeText: "SOP Pilot",
        badgeTone: "blue",
        summary: "Panduan lengkap mulai dari penugasan di dermaga hingga pengiriman file ke tamu.",
        steps: [
          {
            stepNumber: 1,
            title: "Penerimaan Tugas di Dermaga",
            description: "Saat operator melakukan check-in jetski/parasailing yang memiliki paket drone, nama pilot Anda dipilih sebagai kru bertugas.",
          },
          {
            stepNumber: 2,
            title: "Pengambilan Video/Foto di Udara",
            description: "Terbangkan drone mengikuti rute trip jetski atau perahu parasailing sesuai paket (Follow Object / FPV / Cinematic Reels). Utamakan keselamatan dan baterai drone.",
          },
          {
            stepNumber: 3,
            title: "Proses Editing Cepat (Quick Edit / Transfer)",
            description: "Setelah tamu merapat, pindahkan file rekaman ke ponsel/laptop untuk pemilihan foto terbaik dan perakitan video reels.",
          },
          {
            stepNumber: 4,
            title: "Kirim File ke WhatsApp Tamu",
            description: "Buka menu Bukti Kirim Editan (/pilot/deliveries). Klik icon WhatsApp di baris tamu untuk langsung membuka obrolan WA tamu dan kirimkan file foto/video atau tautan Google Drive.",
          },
          {
            stepNumber: 5,
            title: "Upload Bukti Kirim ke Sistem",
            description: "Ambil screenshot bukti chat pengiriman di WhatsApp. Klik 'Upload Bukti' pada sesi tamu, unggah screenshot tersebut, masukkan link Google Drive jika ada, lalu tekan 'Simpan Bukti Pengiriman'.",
          },
        ],
        importantNotes: [
          "Setiap sesi drone yang selesai wajib diunggah buktinya agar komisi pilot tercatat dan diverifikasi oleh SPV.",
          "Ukuran file screenshot maksimal 10 MB (format JPG, PNG, WEBP, PDF).",
        ],
        actionLink: {
          label: "Buka Dashboard Pilot",
          href: "/pilot/dashboard",
        },
      },
      {
        id: "pilot-upload-proof",
        title: "Cara Upload Bukti Pengiriman di Portal Pilot",
        category: "Portal Pilot",
        badgeText: "Upload Berkas",
        badgeTone: "emerald",
        summary: "Mengunggah bukti serah terima dokumentasi agar status berubah dari Belum Upload menjadi Terkirim.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Menu Bukti Kirim Editan",
            description: "Klik menu 'Bukti Kirim Editan' di sidebar. Daftar sesi yang Anda tangani akan ditampilkan.",
          },
          {
            stepNumber: 2,
            title: "Filter Status 'Belum Upload'",
            description: "Klik tab 'Belum Upload' untuk melihat antrean sesi yang belum selesai laporannya.",
          },
          {
            stepNumber: 3,
            title: "Klik Tombol Upload Bukti",
            description: "Tekan tombol 'Upload Bukti' pada kartu tamu.",
          },
          {
            stepNumber: 4,
            title: "Pilih File Screenshot & Masukkan Link Drive",
            description: "Pilih gambar screenshot chat WA. Jika file foto/video disimpan di Google Drive, tempelkan tautannya di kolom 'Link Google Drive / Cloud'.",
          },
          {
            stepNumber: 5,
            title: "Simpan",
            description: "Tekan tombol 'Simpan Bukti Pengiriman'. Status tugas langsung berubah menjadi Terkirim (Hijau) dan progres KPI dashboard meningkat.",
          },
        ],
        actionLink: {
          label: "Buka Bukti Kirim Editan",
          href: "/pilot/deliveries",
        },
      },
    ],
  },

  // ==========================================
  // 4. FINANCE (FINANCE)
  // ==========================================
  {
    roleCode: "FINANCE",
    roleTitle: "Finance & Rekonsiliasi",
    roleSubtitle: "SOP verifikasi penutupan kasir harian, rekonsiliasi bank/EDC, dan ekspor laporan keuangan.",
    guides: [
      {
        id: "fin-closing-today",
        title: "Verifikasi Closing Kasir Harian (Closing Today)",
        category: "Verifikasi Kasir",
        badgeText: "Approval Harian",
        badgeTone: "purple",
        summary: "Memeriksa dan menyetujui penyerahan kasir harian yang telah disubmit oleh kasir.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Halaman Closing Today",
            description: "Klik menu Reporting & Finance > Closing Today. Gunakan Date Picker jika ingin memeriksa tanggal kemarin yang belum disetujui.",
          },
          {
            stepNumber: 2,
            title: "Cek Status Jurnal",
            description: "Pastikan status jurnal kasir sudah SUBMITTED. Jika masih 'Belum Tutup Kasir', hubungi kasir yang bertugas untuk melakukan close transaksi terlebih dahulu.",
          },
          {
            stepNumber: 3,
            title: "Audit Fisik vs Mutasi Bank / EDC",
            description: "Cocokkan penerimaan tunai, settlement mesin EDC BRI/Lain, transfer BCA, dan mutasi QRIS Dinamis.",
          },
          {
            stepNumber: 4,
            title: "Setujui Closing (Approve)",
            description: "Jika seluruh angka sudah sesuai, tekan tombol 'Verifikasi & Setujui Closing (Approve)'. Jurnal otomatis terkunci permanen (status APPROVED) dan tidak dapat diubah lagi oleh kasir.",
          },
        ],
        importantNotes: [
          "Transaksi yang sudah berstatus APPROVED terkunci dari segala bentuk void atau manipulasi.",
        ],
        actionLink: {
          label: "Buka Closing Today",
          href: "/closing-today",
        },
      },
      {
        id: "fin-revenue-report",
        title: "Pemeriksaan Laporan Pendapatan & Ekspor Excel",
        category: "Laporan Keuangan",
        badgeText: "Laporan",
        badgeTone: "blue",
        summary: "Menganalisis pendapatan bersih per periode dan mengekspor ke file Excel.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Laporan Pendapatan",
            description: "Masuk ke menu Reporting & Finance > Lap. Pendapatan.",
          },
          {
            stepNumber: 2,
            title: "Atur Rentang Tanggal Filter",
            description: "Pilih tanggal awal dan akhir (misal: 1 bulan berjalan atau tanggal tertentu).",
          },
          {
            stepNumber: 3,
            title: "Lihat Breakdown Metode Pembayaran & Rincian Transaksi",
            description: "Periksa total pendapatan sebelum diskon, total potongan diskon, pendapatan bersih, dan rincian per metode bayar.",
          },
          {
            stepNumber: 4,
            title: "Ekspor ke Excel / Cetak Dokumen",
            description: "Klik tombol 'Export Excel' untuk mengunduh file spreadsheet multi-sheet, atau klik 'Cetak Laporan' untuk pratinjau cetak landscape A4.",
          },
        ],
        actionLink: {
          label: "Buka Laporan Pendapatan",
          href: "/reports/pendapatan",
        },
      },
    ],
  },

  // ==========================================
  // 5. SUPERVISOR & ADMINISTRATOR (ADMIN / SPV)
  // ==========================================
  {
    roleCode: "ADMIN",
    roleTitle: "Administrator & Supervisor",
    roleSubtitle: "SOP pengawasan sistem, persetujuan request khusus, audit trail, dan manajemen master data.",
    guides: [
      {
        id: "admin-approval-request",
        title: "Persetujuan Request Void & Update Paket",
        category: "Approval Khusus",
        badgeText: "Otoritas Penuh",
        badgeTone: "rose",
        summary: "Memberikan izin saat kasir/operator membutuhkan koreksi transaksi atau perpanjangan durasi.",
        steps: [
          {
            stepNumber: 1,
            title: "Menerima Permintaan Dari Kasir/Operator",
            description: "Kasir atau operator mengajukan permohonan pembatalan pembayaran (void) atau perubahan paket sewa di menu Update Paket.",
          },
          {
            stepNumber: 2,
            title: "Buka Halaman Update Paket / Approval",
            description: "Masuk ke menu Transaksi > Update Paket. Periksa rincian alasan dan selisih biaya.",
          },
          {
            stepNumber: 3,
            title: "Setujui atau Tolak Request",
            description: "Klik 'Setujui Permintaan' untuk membuka kuncian booking, atau 'Tolak' jika alasan tidak valid.",
          },
        ],
        actionLink: {
          label: "Buka Update Paket",
          href: "/update-paket",
        },
      },
      {
        id: "admin-audit-drone",
        title: "Pengawasan Kinerja & Komisi Pilot Drone",
        category: "Audit Operasional",
        badgeText: "Audit Kru",
        badgeTone: "blue",
        summary: "Memeriksa bukti kirim hasil editan foto/video dan rekap perolehan komisi pilot.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Laporan Pilot Drone",
            description: "Masuk ke menu Reporting & Finance > Lap. Pilot Drone.",
          },
          {
            stepNumber: 2,
            title: "Periksa Tab Rekap Per Pilot",
            description: "Lihat total sesi yang ditangani masing-masing pilot dan akumulasi komisi rupiah yang berhak diterima.",
          },
          {
            stepNumber: 3,
            title: "Periksa Tab Rincian & Bukti Kirim",
            description: "Buka tab 'Rincian Penugasan'. Cek kolom 'Bukti Kirim': jika hijau bertuliskan 'Terkirim', klik tombol 'Lihat Bukti' untuk memvalidasi screenshot chat WA dan membuka link Google Drive.",
            tips: "Jika bertuliskan 'Belum Upload', SPV dapat menegur pilot drone yang bersangkutan agar segera menyelesaikan serah terima berkas ke tamu.",
          },
        ],
        actionLink: {
          label: "Buka Laporan Pilot Drone",
          href: "/reports/drone",
        },
      },
      {
        id: "admin-audit-log",
        title: "Pemeriksaan Audit Activity Log",
        category: "Audit Keamanan",
        badgeText: "Investigasi",
        badgeTone: "purple",
        summary: "Melacak riwayat aktivitas seluruh staf jika terjadi selisih kas atau anomali data.",
        steps: [
          {
            stepNumber: 1,
            title: "Buka Menu Audit Activity Log",
            description: "Masuk ke menu Reporting & Finance > Audit Activity Log.",
          },
          {
            stepNumber: 2,
            title: "Filter Berdasarkan Modul, User, atau Tanggal",
            description: "Gunakan filter pencarian untuk menyaring aksi tertentu, misalnya: VOID, SWAP_JETSKI, UNDO_CHECKIN, atau CREATE_PAYMENT.",
          },
          {
            stepNumber: 3,
            title: "Periksa Snapshot Before-After",
            description: "Klik tombol detail pada baris audit untuk melihat snapshot data sebelum diubah dan sesudah diubah beserta identitas pengguna yang mengeksekusinya.",
          },
        ],
        actionLink: {
          label: "Buka Audit Activity Log",
          href: "/reports/audit",
        },
      },
    ],
  },
]

