"use client"

import {
  ArrowsClockwise,
  CalendarBlank,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Eye,
  Info,
  LockKey,
  Receipt,
  User,
  WarningCircle,
} from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { Spinner } from "@/components/ui/spinner"
import { BookingDetailModal } from "@/components/booking-detail-modal"
import { useSessionUser } from "@/hooks/use-session-user"
import {
  ApiError,
  approveClosingFinance,
  getTodayClosingFinance,
  type Booking,
} from "@/lib/api-client"
import { queryKeys } from "@/lib/query-keys"
import {
  cn,
  formatRupiah,
  formatWibDate,
  formatWibDateFull,
  formatWibTime,
  getTodayWibDateString,
} from "@/lib/utils"

export default function ClosingTodayFinancePage() {
  const queryClient = useQueryClient()
  const user = useSessionUser()
  const todayWib = useMemo(() => getTodayWibDateString(), [])

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayWibDateString())
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false)

  // 1. Fetch data closing untuk finance pada tanggal yang dipilih
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.closing.financeByDate(selectedDate),
    queryFn: () => getTodayClosingFinance(selectedDate),
  })

  // 2. Mutation approve / Close Transaction oleh Finance
  const approveMutation = useMutation({
    mutationFn: (journalId: number) => approveClosingFinance(journalId),
    onSuccess: (res) => {
      toast.success("Transaksi closing harian berhasil disetujui (Closed)!", {
        description: `Nomor Jurnal: ${res.journal_number}`,
      })
      setConfirmApproveOpen(false)
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.financeToday })
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.cashierToday })
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Gagal menyetujui transaksi closing"
      toast.error(msg)
    },
  })

  const journal = data?.journal
  const isSubmitted = Boolean(data?.is_submitted && journal)
  const isApproved = journal?.status === "APPROVED"
  const isPastDate = selectedDate < todayWib

  const handleOpenDetail = (booking: Booking) => {
    setSelectedBooking(booking)
    setDetailModalOpen(true)
  }

  const handleOpenApproveModal = () => {
    if (!journal) return
    setConfirmApproveOpen(true)
  }

  // Definisi Kolom DataTable Finance
  const columns = useMemo<ColumnDef<Booking>[]>(
    () => [
      {
        key: "booking_number",
        header: "No. Booking",
        accessorKey: "booking_number",
        sortable: true,
        className: "w-[150px]",
        cell: (b) => (
          <div>
            <span className="font-mono text-xs font-semibold text-primary">{b.booking_number}</span>
            <div className="text-[10px] text-muted-foreground font-sans">
              {b.start_time ? formatWibTime(b.start_time) : "-"}
            </div>
          </div>
        ),
      },
      {
        key: "customer_name",
        header: "Pelanggan",
        sortable: true,
        cell: (b) => (
          <div>
            <div className="font-medium text-sm text-foreground">
              {b.customer?.customer_name || "Pelanggan Umum"}
            </div>
            {b.customer?.phone_number && (
              <div className="text-xs text-muted-foreground font-mono">{b.customer.phone_number}</div>
            )}
          </div>
        ),
      },
      {
        key: "booking_status",
        header: "Status Booking",
        sortable: true,
        cell: (b) => (
          <Badge
            variant={
              b.status === "COMPLETED"
                ? "default"
                : b.status === "UNSETTLED"
                ? "warning"
                : b.status === "CONFIRMED"
                ? "outline"
                : b.status === "CHECKED_IN"
                ? "secondary"
                : b.status === "CANCELLED"
                ? "destructive"
                : "outline"
            }
            className="text-[11px]"
          >
            {b.status}
          </Badge>
        ),
      },
      {
        key: "payment_status",
        header: "Status Bayar",
        sortable: true,
        cell: (b) => {
          const paymentStatus =
            b.order?.payment_status ||
            (b.payments && b.payments.length > 0 ? "PAID" : "UNPAID")

          return (
            <Badge
              variant={
                paymentStatus === "PAID"
                  ? "default"
                  : paymentStatus === "PARTIAL"
                  ? "secondary"
                  : "destructive"
              }
              className="text-[11px]"
            >
              {paymentStatus}
            </Badge>
          )
        },
      },
      {
        key: "grand_total",
        header: "Total Tagihan",
        align: "right",
        sortable: true,
        className: "text-right font-mono font-semibold text-sm",
        cell: (b) => formatRupiah(b.grand_total),
      },
      {
        key: "actions",
        header: "Aksi",
        align: "center",
        className: "text-center w-[80px]",
        cell: (b) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenDetail(b)}
            className="h-8 w-8 p-0"
            title="Lihat Detail"
          >
            <Eye className="size-4" />
          </Button>
        ),
      },
    ],
    []
  )

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Halaman */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Closing Today (Finance)
            </h1>
            {isPastDate && (
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold"
              >
                Tanggal Lampau (Backdated)
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Verifikasi dan persetujuan penyelesaian (*closing settlement*) transaksi harian dari kasir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1 shadow-xs">
            <CalendarBlank className="size-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Tanggal Closing:
            </span>
            <Input
              type="date"
              value={selectedDate}
              max={todayWib}
              onChange={(e) => {
                const val = e.target.value
                if (!val) return
                if (val > todayWib) {
                  toast.error("Tidak dapat memilih tanggal masa depan untuk verifikasi closing.")
                  return
                }
                setSelectedDate(val)
              }}
              className="h-7 w-[142px] border-0 bg-transparent px-1 py-0 font-mono text-xs font-semibold focus-visible:ring-0"
            />
            {selectedDate !== todayWib && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedDate(todayWib)}
                className="h-6 px-2 text-[11px]"
              >
                Hari Ini
              </Button>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <ArrowsClockwise className={cn("size-4", isFetching && "animate-spin")} />
            Segarkan
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-lg border bg-card">
          <Spinner className="size-6 text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">Memeriksa status closing...</span>
        </div>
      ) : isError ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" />
          <AlertTitle>Terjadi Kesalahan</AlertTitle>
          <AlertDescription>
            {error instanceof ApiError ? error.message : "Gagal memuat data closing finance."}
          </AlertDescription>
        </Alert>
      ) : !isSubmitted || !journal ? (
        /* KONDISI: Belum disubmit oleh Kasir */
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-amber-500/10 p-4 text-amber-600 dark:text-amber-400 mb-4">
              <Clock className="size-10" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              Belum Ada Pengajuan Closing untuk Tanggal Ini
            </h2>
            <p className="max-w-md text-sm text-muted-foreground mt-1 mb-6">
              Kasir belum melakukan submit closing transaksi untuk tanggal{" "}
              <strong>{formatWibDateFull(data?.date || selectedDate)}</strong>. Data
              transaksi harian akan otomatis muncul di sini setelah kasir melakukan submit di menu{" "}
              <strong>Close Transaksi</strong>.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
              <ArrowsClockwise className="size-4" />
              Cek Ulang Status
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* KONDISI: Sudah disubmit oleh Kasir */
        <div className="space-y-6">
          {/* Status Alert Banner */}
          {isApproved ? (
            <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200">
              <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400" />
              <AlertTitle className="font-semibold">Closing Transaksi Telah Disetujui (Closed)</AlertTitle>
              <AlertDescription className="text-xs sm:text-sm mt-1">
                Jurnal <strong className="font-mono">{journal.journal_number}</strong> telah disetujui
                oleh Finance (<strong>{journal.approver?.user_name || user?.user_name || "Tim Finance"}</strong>)
                pada {journal.approved_at ? formatWibTime(journal.approved_at) : "-"}. Transaksi telah
                dikunci dan buku harian telah ditutup.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-blue-500/30 bg-blue-500/10 text-blue-900 dark:text-blue-200">
              <Info className="size-5 text-blue-600 dark:text-blue-400" />
              <AlertTitle className="font-semibold">Menunggu Persetujuan Closing Finance</AlertTitle>
              <AlertDescription className="text-xs sm:text-sm mt-1">
                Jurnal <strong className="font-mono">{journal.journal_number}</strong> diserahkan oleh Kasir:{" "}
                <strong>{journal.closer?.user_name || "Kasir"}</strong> pada pukul{" "}
                {formatWibTime(journal.closed_at)}. Silakan periksa daftar transaksi di bawah dan lakukan
                persetujuan melalui tombol <strong>Close Transaction</strong>.
              </AlertDescription>
            </Alert>
          )}

          {/* Metric Cards */}
          <MetricCardGrid className="grid-cols-1 md:grid-cols-3">
            <MetricCard
              title="Tanggal Transaksi"
              value={formatWibDateFull(journal.journal_date)}
              icon={<CalendarBlank className="size-5" />}
              description={`No. Jurnal: ${journal.journal_number}`}
            />
            <MetricCard
              title="Diserahkan Oleh"
              value={journal.closer?.user_name || "Kasir"}
              icon={<User className="size-5" />}
              description={`Diserahkan pada: ${formatWibTime(journal.closed_at)}`}
            />
            <MetricCard
              title="Total Akumulasi Tagihan"
              value={formatRupiah(journal.total_amount)}
              icon={<CurrencyCircleDollar className="size-5" />}
              description={`${journal.total_transactions} Total Reservasi`}
            />
          </MetricCardGrid>

          {/* Catatan dari Kasir jika ada */}
          {journal.notes && (
            <Card className="bg-muted/40 border-muted">
              <CardContent className="p-4 text-sm">
                <span className="font-semibold text-muted-foreground">Catatan dari Kasir: </span>
                <span className="text-foreground">{journal.notes}</span>
              </CardContent>
            </Card>
          )}

          {/* DataTable Transaksi */}
          <DataTable<Booking>
            title={`Rincian Transaksi (${formatWibDateFull(journal.journal_date)})`}
            description="Daftar seluruh reservasi yang diserahkan oleh kasir"
            badgeCount={`${data.bookings?.length ?? 0} Transaksi`}
            columns={columns}
            data={data.bookings ?? []}
            isLoading={isLoading}
            searchPlaceholder="Cari nomor booking, pelanggan, telepon..."
            searchableKey={(b) =>
              `${b.booking_number} ${b.customer?.customer_name ?? ""} ${b.customer?.phone_number ?? ""}`
            }
            emptyTitle="Tidak ada data transaksi"
            emptyDescription="Belum ada transaksi reservasi yang tercatat untuk jurnal ini."
            pageSize={10}
          />

          {/* Bottom Total Amount & Approval Action Card */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                    Ringkasan Total Tagihan Hari Ini
                  </span>
                  <div className="text-3xl font-extrabold font-mono text-primary">
                    {formatRupiah(journal.total_amount)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Terdiri dari <strong>{journal.total_transactions}</strong> transaksi reservasi
                    yang telah disubmit oleh kasir.
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {isApproved ? (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-4 py-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                      <CheckCircle className="size-5" />
                      Closing Telah Disetujui & Selesai
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      onClick={handleOpenApproveModal}
                      disabled={approveMutation.isPending}
                      className="w-full sm:w-auto gap-2 bg-primary font-bold shadow-md hover:shadow-lg transition-all"
                    >
                      {approveMutation.isPending ? (
                        <Spinner className="size-4" />
                      ) : (
                        <CheckCircle className="size-5" />
                      )}
                      Close Transaction (Approve)
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Detail Booking */}
      <BookingDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        booking={selectedBooking}
      />

      {/* Dialog Konfirmasi Close Transaction / Approve oleh Finance */}
      <Dialog open={confirmApproveOpen} onOpenChange={setConfirmApproveOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <LockKey className="size-5" />
              Persetujuan Closing Transaksi Harian
            </DialogTitle>
            <DialogDescription>
              Tindakan ini akan mengunci seluruh data transaksi hari ini dan menandai penyelesaian
              buku kas (*settlement approved*).
            </DialogDescription>
          </DialogHeader>

          {journal && (
            <div className="space-y-3 py-3 text-sm">
              <div className="rounded-lg bg-muted/60 p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nomor Jurnal:</span>
                  <span className="font-mono font-semibold">{journal.journal_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tanggal Transaksi:</span>
                  <span className="font-medium">{formatWibDateFull(journal.journal_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Diserahkan Oleh:</span>
                  <span className="font-medium">{journal.closer?.user_name || "Kasir"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Transaksi:</span>
                  <span className="font-semibold">{journal.total_transactions} Booking</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-lg font-bold">
                  <span>Total Amount:</span>
                  <span className="text-primary font-mono">{formatRupiah(journal.total_amount)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground border-t pt-1">
                  <span>Finance Approver:</span>
                  <span>{user?.user_name} ({user?.role_name})</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setConfirmApproveOpen(false)}
              disabled={approveMutation.isPending}
            >
              Batal
            </Button>
            <Button
              onClick={() => journal && approveMutation.mutate(journal.journal_id)}
              disabled={approveMutation.isPending}
              className="gap-2"
            >
              {approveMutation.isPending && <Spinner className="size-4" />}
              Ya, Setujui & Close Transaction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
