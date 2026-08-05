export type ApiResponse<T> = {
  status: "success"
  code: 200
  message: "ok"
  data: T
  timestamp: string
}

function createResponse<T>(data: T): ApiResponse<T> {
  return {
    status: "success",
    code: 200,
    message: "ok",
    data,
    timestamp: new Date().toISOString(),
  }
}

type UnitAvailability = {
  id: string
  name: string
  model: string
  status: "Tersedia" | "Digunakan" | "Maintenance"
  utilization: number
}

type DashboardData = {
  dateLabel: string
  greeting: string
  subtitle: string
  totals: {
    totalUnitAktif: number
    unitSiap: number
    reservasiHariIni: number
    menungguCheckin: number
    pendapatanHariIni: number
    jumlahTransaksi: number
    unitDipakai: number
    persentaseDipakai: number
  }
  unitAvailability: UnitAvailability[]
}

const dashboardData: DashboardData = {
  dateLabel: "OPERASIONAL HARI INI · SELASA, 24 SEPTEMBER 2024",
  greeting: "Selamat pagi, Admin.",
  subtitle: "Pantau armada dan aktivitas Seadoo Safari dari satu layar.",
  totals: {
    totalUnitAktif: 8,
    unitSiap: 6,
    reservasiHariIni: 12,
    menungguCheckin: 3,
    pendapatanHariIni: 8450000,
    jumlahTransaksi: 9,
    unitDipakai: 2,
    persentaseDipakai: 25,
  },
  unitAvailability: [
    { id: "JS-01", name: "Sea Breeze", model: "Sea-Doo GTX 130", status: "Tersedia", utilization: 92 },
    { id: "JS-02", name: "Coral Rider", model: "Sea-Doo Spark", status: "Digunakan", utilization: 67 },
    { id: "JS-03", name: "Ocean Scout", model: "Sea-Doo GTX 130", status: "Tersedia", utilization: 84 },
    { id: "JS-04", name: "Wave Runner", model: "Sea-Doo FishPro", status: "Maintenance", utilization: 31 },
    { id: "JS-05", name: "Blue Marlin", model: "Sea-Doo GTX 170", status: "Digunakan", utilization: 58 },
    { id: "JS-06", name: "Sun Chaser", model: "Sea-Doo GTX 130", status: "Tersedia", utilization: 76 },
    { id: "JS-07", name: "Tide Hunter", model: "Sea-Doo Explorer", status: "Tersedia", utilization: 89 },
    { id: "JS-08", name: "Island Hopper", model: "Sea-Doo Spark", status: "Maintenance", utilization: 12 },
  ],
}

type ReservationScheduleItem = {
  unitId: string
  customer: string
  startHour: number
  durationHours: number
  level: "soft" | "strong" | "muted"
}

type ReservationData = {
  header: string
  subtitle: string
  activeSystem: {
    active: boolean
    updatedAt: string
  }
  formDefaults: {
    date: string
    phone: string
    duration: string
    packageName: string
    downPayment: number
  }
  weekDays: Array<{ dayName: string; date: number; active?: boolean }>
  units: Array<{ id: string; model: string }>
  schedule: ReservationScheduleItem[]
}

const reservationData: ReservationData = {
  header: "Reservasi & Penjadwalan",
  subtitle: "Kelola booking pelanggan dan jadwal unit jetski secara real-time.",
  activeSystem: {
    active: true,
    updatedAt: "09:42",
  },
  formDefaults: {
    date: "05/08/2026",
    phone: "08xx-xxxx-xxxx",
    duration: "1 jam",
    packageName: "Standard",
    downPayment: 500000,
  },
  weekDays: [
    { dayName: "SEN", date: 14 },
    { dayName: "SEL", date: 15 },
    { dayName: "RAB", date: 16, active: true },
    { dayName: "KAM", date: 17 },
    { dayName: "JUM", date: 18 },
    { dayName: "SAB", date: 19 },
    { dayName: "MIN", date: 20 },
  ],
  units: [
    { id: "SD-01", model: "Sea-Doo GTX 130" },
    { id: "SD-02", model: "Sea-Doo Spark" },
    { id: "SD-03", model: "Sea-Doo GTX 130" },
    { id: "SD-04", model: "Sea-Doo FishPro" },
    { id: "SD-05", model: "Sea-Doo Spark" },
    { id: "SD-06", model: "Sea-Doo GTX 170" },
    { id: "SD-07", model: "SeaDoo Explorer" },
    { id: "SD-08", model: "SeaDoo Explorer" },
  ],
  schedule: [
    { unitId: "SD-01", customer: "Rizky Pratama", startHour: 9, durationHours: 2, level: "soft" },
    { unitId: "SD-02", customer: "Nadia Salsabila", startHour: 8, durationHours: 3, level: "strong" },
    { unitId: "SD-03", customer: "Budi Santoso", startHour: 13, durationHours: 2, level: "soft" },
    { unitId: "SD-04", customer: "Keluarga Wijaya", startHour: 10, durationHours: 3, level: "strong" },
    { unitId: "SD-06", customer: "Siti Rahma", startHour: 8, durationHours: 2, level: "muted" },
    { unitId: "SD-08", customer: "Kevin Tan", startHour: 12, durationHours: 2, level: "soft" },
  ],
}

type OperationalUnit = {
  id: string
  captain: string
  startAt: string
  elapsed: string
  status: "Sedang Digunakan" | "Tersedia" | "Melebihi Waktu" | "Maintenance"
}

type OperationalData = {
  dateLabel: string
  title: string
  subtitle: string
  systemUpdateAt: string
  units: OperationalUnit[]
}

const operationalData: OperationalData = {
  dateLabel: "CONTROL ROOM · 12 JUNI 2024",
  title: "Operasional Harian",
  subtitle: "Pantau armada dan kelola aktivitas rental secara real-time.",
  systemUpdateAt: "10:48",
  units: [
    { id: "JS-01", captain: "Rizky Pratama", startAt: "09:20", elapsed: "00:42", status: "Sedang Digunakan" },
    { id: "JS-02", captain: "Nadia Putri", startAt: "09:45", elapsed: "01:07", status: "Sedang Digunakan" },
    { id: "JS-03", captain: "Siap digunakan", startAt: "-", elapsed: "-", status: "Tersedia" },
    { id: "JS-04", captain: "Bima Santoso", startAt: "08:30", elapsed: "-00:18", status: "Melebihi Waktu" },
    { id: "JS-05", captain: "Sedang dalam perawatan", startAt: "-", elapsed: "-", status: "Maintenance" },
    { id: "JS-06", captain: "Dewi Lestari", startAt: "10:05", elapsed: "01:27", status: "Sedang Digunakan" },
    { id: "JS-07", captain: "Siap digunakan", startAt: "-", elapsed: "-", status: "Tersedia" },
    { id: "JS-08", captain: "Andi Wijaya", startAt: "09:00", elapsed: "00:22", status: "Sedang Digunakan" },
  ],
}

type PaymentTransaction = {
  id: string
  customer: string
  unit: string
  type: "Lunas" | "Deposit" | "Cicilan" | "Pending"
  method: "Cash" | "QRIS" | "Transfer Bank"
  amount: number
  time: string
}

type PaymentData = {
  title: string
  subtitle: string
  todayLabel: string
  activeBooking: {
    customer: string
    bookingId: string
    unit: string
    date: string
    durationHours: number
    totalPrice: number
    paidDeposit: number
    remaining: number
    lateFee: number
  }
  transactions: PaymentTransaction[]
}

const paymentData: PaymentData = {
  title: "Pembayaran & Pencetakan Struk",
  subtitle: "Kelola pembayaran booking dan cetak bukti transaksi dengan cepat.",
  todayLabel: "Rabu, 12 Juni 2024 · 10:08 WIB",
  activeBooking: {
    customer: "Rizky Pratama",
    bookingId: "BK-240612-014",
    unit: "Sea-Doo GTX 170 · SD-014",
    date: "12 Juni 2024",
    durationHours: 2,
    totalPrice: 1200000,
    paidDeposit: 600000,
    remaining: 600000,
    lateFee: 0,
  },
  transactions: [
    { id: "TRX-240612-009", customer: "Rizky Pratama", unit: "SD-014", type: "Lunas", method: "Transfer Bank", amount: 600000, time: "09:42" },
    { id: "TRX-240612-008", customer: "Sari Wulandari", unit: "SD-003", type: "Lunas", method: "QRIS", amount: 1500000, time: "09:18" },
    { id: "TRX-240612-007", customer: "Bima Adinata", unit: "SD-021", type: "Deposit", method: "Cash", amount: 1000000, time: "08:55" },
    { id: "TRX-240612-006", customer: "Arief Nugraha", unit: "SD-011", type: "Lunas", method: "Transfer Bank", amount: 900000, time: "08:31" },
    { id: "TRX-240612-005", customer: "Melati Sari", unit: "SD-006", type: "Deposit", method: "QRIS", amount: 500000, time: "08:04" },
    { id: "TRX-240612-004", customer: "Dimas Hakim", unit: "SD-018", type: "Lunas", method: "Cash", amount: 1800000, time: "07:48" },
    { id: "TRX-240612-003", customer: "Citra Lestari", unit: "SD-009", type: "Pending", method: "Transfer Bank", amount: 400000, time: "07:22" },
  ],
}

type InventoryUnit = {
  id: string
  unit: string
  year: number
  engineHours: number
  condition: "Baik" | "Perlu Servis" | "Rusak"
  lastService: string
  nextService: string
  status: "Siap Operasi" | "Perlu Perhatian" | "Terjadwal" | "Dalam Perbaikan"
}

type InventoryData = {
  title: string
  subtitle: string
  updatedAt: string
  summary: {
    totalUnit: number
    siapOperasi: number
    perluPerhatian: number
    dalamPerbaikan: number
  }
  units: InventoryUnit[]
}

const inventoryData: InventoryData = {
  title: "Inventory & BBM",
  subtitle: "Pantau armada, suku cadang, dan kebutuhan bahan bakar.",
  updatedAt: "Hari ini, 09:24 WIB",
  summary: {
    totalUnit: 8,
    siapOperasi: 5,
    perluPerhatian: 2,
    dalamPerbaikan: 1,
  },
  units: [
    { id: "JS-01", unit: "Sea-Doo GTI 130", year: 2023, engineHours: 186, condition: "Baik", lastService: "12 Jun 2024", nextService: "12 Jul 2024", status: "Siap Operasi" },
    { id: "JS-02", unit: "Sea-Doo GTI 130", year: 2023, engineHours: 204, condition: "Baik", lastService: "08 Jun 2024", nextService: "08 Jul 2024", status: "Siap Operasi" },
    { id: "JS-03", unit: "Sea-Doo GTX 170", year: 2022, engineHours: 318, condition: "Perlu Servis", lastService: "27 Mei 2024", nextService: "27 Jun 2024", status: "Perlu Perhatian" },
    { id: "JS-04", unit: "Sea-Doo GTI 130", year: 2023, engineHours: 164, condition: "Baik", lastService: "15 Jun 2024", nextService: "15 Jul 2024", status: "Siap Operasi" },
    { id: "JS-05", unit: "Sea-Doo GTX 170", year: 2022, engineHours: 402, condition: "Perlu Servis", lastService: "02 Jun 2024", nextService: "02 Jul 2024", status: "Terjadwal" },
    { id: "JS-06", unit: "Sea-Doo GTI 130", year: 2024, engineHours: 86, condition: "Baik", lastService: "18 Jun 2024", nextService: "18 Jul 2024", status: "Siap Operasi" },
    { id: "JS-07", unit: "Sea-Doo GTX 170", year: 2022, engineHours: 476, condition: "Rusak", lastService: "21 Mei 2024", nextService: "-", status: "Dalam Perbaikan" },
  ],
}

export function getDashboardResponse() {
  return createResponse(dashboardData)
}

export function getReservationResponse() {
  return createResponse(reservationData)
}

export function getOperationalResponse() {
  return createResponse(operationalData)
}

export function getPaymentResponse() {
  return createResponse(paymentData)
}

export function getInventoryResponse() {
  return createResponse(inventoryData)
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}
