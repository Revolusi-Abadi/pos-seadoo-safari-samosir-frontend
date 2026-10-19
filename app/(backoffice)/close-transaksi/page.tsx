"use client"

import {
  CalendarBlank,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Eye,
  Handshake,
  PaperPlaneTilt,
  Receipt,
  WarningCircle,
  ArrowsClockwise,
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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { Spinner } from "@/components/ui/spinner"
import { BookingDetailModal } from "@/components/booking-detail-modal"
import { useSessionUser } from "@/hooks/use-session-user"
import {
  ApiError,
  getTodayClosingCashier,
  submitClosingCashier,
  updateBookingPlanPayment,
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

export default function CloseTransaksiPage() {
  const queryClient = useQueryClient()
  const user = useSessionUser()
  const todayWib = useMemo(() => getTodayWibDateString(), [])

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayWibDateString())
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [notes, setNotes] = useState("")

  // Plan Payment State untuk Customer Partner
  const [planPaymentModalOpen, setPlanPaymentModalOpen] = useState(false)
  const [selectedPartnerBooking, setSelectedPartnerBooking] = useState<Booking | null>(null)
  const [planPaymentDate, setPlanPaymentDate] = useState("")
  const [planPaymentNotes, setPlanPaymentNotes] = useState("")
  const [isSubmittingPlan, setIsSubmittingPlan] = useState(false)

  // 1. Fetch data closing untuk kasir pada tanggal yang dipilih
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.closing.cashierByDate(selectedDate),
    queryFn: () => getTodayClosingCashier(selectedDate),
  })

  // 2. Filter booking yang belum selesai (bukan COMPLETED dan bukan CANCELLED)
  const uncompletedBookings = useMemo(() => {
    if (!data?.bookings) return []
    return data.bookings.filter(
      (b) => b.status !== "COMPLETED" && b.status !== "CANCELLED"
    )
  }, [data?.bookings])

  const { uncompletedPartnerBookings, uncompletedRegularBookings } = useMemo(() => {
    const partner: Booking[] = []
    const regular: Booking[] = []
    uncompletedBookings.forEach((b) => {
      if (b.customer?.customer_type === "CUSTOMER_PARTNER") {
        partner.push(b)
      } else {
        regular.push(b)
      }
    })
    return { uncompletedPartnerBookings: partner, uncompletedRegularBookings: regular }
  }, [uncompletedBookings])

  const hasUncompleted = uncompletedBookings.length > 0

  const handleOpenPlanPayment = (booking: Booking) => {
    setSelectedPartnerBooking(booking)
    const defaultDate = new Date()
    defaultDate.setMonth(defaultDate.getMonth() + 3)
    const yyyy = defaultDate.getFullYear()
    const mm = String(defaultDate.getMonth() + 1).padStart(2, "0")
    const dd = String(defaultDate.getDate()).padStart(2, "0")
    setPlanPaymentDate(`${yyyy}-${mm}-${dd}`)
    setPlanPaymentNotes("")
    setPlanPaymentModalOpen(true)
  }

  const handleSubmitPlanPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPartnerBooking) return
    if (!planPaymentDate) {
      toast.error("Tanggal plan payment wajib dipilih")
      return
    }

    setIsSubmittingPlan(true)
    try {
      await updateBookingPlanPayment(selectedPartnerBooking.booking_id, {
        plan_payment_date: planPaymentDate,
        notes: planPaymentNotes.trim() || undefined,
      })
      toast.success(
        `Plan payment untuk booking ${selectedPartnerBooking.booking_number} berhasil dijadwalkan ke ${planPaymentDate}!`,
        { description: "Jadwal reservasi & transaksi telah dipindahkan sesuai tanggal yang dipilih." }
      )
      setPlanPaymentModalOpen(false)
      setSelectedPartnerBooking(null)
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.cashierToday })
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.financeToday })
    } catch (err: any) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan plan payment"
      toast.error(msg)
    } finally {
      setIsSubmittingPlan(false)
    }
  }

  // 3. Mutation submit closing ke Finance
  const submitMutation = useMutation({
    mutationFn: () =>
      submitClosingCashier({
        date: selectedDate,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (res) => {
      toast.success("Berhasil submit closing transaksi ke Finance!", {
        description: `Nomor Jurnal: ${res.journal_number}`,
      })
      setConfirmModalOpen(false)
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.cashierToday })
      queryClient.invalidateQueries({ queryKey: queryKeys.closing.financeToday })
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Gagal submit closing transaksi"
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

  const handleOpenConfirm = () => {
    if (hasUncompleted) {
      toast.error(
        `Tidak dapat submit closing. Masih terdapat ${uncompletedBookings.length} booking yang belum selesai.`
      )
      return
    }
    setConfirmModalOpen(true)
  }

  // Definisi Kolom DataTable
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
        cell: (b) => {
          const isPartner = b.customer?.customer_type === "CUSTOMER_PARTNER"
          return (
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-medium text-sm text-foreground">
                  {b.customer?.customer_name || "Pelanggan Umum"}
                </span>
                {isPartner && (
                  <Badge variant="secondary" className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] py-0 px-1.5 font-semibold">
                    Partner
                  </Badge>
                )}
              </div>
              {b.customer?.phone_number && (
                <div className="text-xs text-muted-foreground font-mono">{b.customer.phone_number}</div>
              )}
            </div>
          )
        },
      },
      {
        key: "items",
        header: "Item / Paket",
        cell: (b) => (
          <div className="text-xs space-y-0.5 max-w-[220px]">
            {b.details && b.details.length > 0 ? (
              b.details.map((d, idx) => (
                <div key={idx} className="text-muted-foreground truncate">
                  • {d.rate_name_snapshot || d.item_type} ({d.quantity}x)
                </div>
              ))
            ) : (
              <span className="text-muted-foreground">-</span>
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
        className: "text-center",
        cell: (b) => {
          const isPartner = b.customer?.customer_type === "CUSTOMER_PARTNER"
          const isUncompleted = b.status !== "COMPLETED" && b.status !== "CANCELLED"
          return (
            <div className="flex items-center justify-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenDetail(b)}
                className="h-8 w-8 p-0"
                title="Lihat Detail Transaksi"
              >
                <Eye className="size-4" />
              </Button>
              {isPartner && isUncompleted && !isApproved && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenPlanPayment(b)}
                  className="h-8 gap-1 px-2 text-xs border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10"
                  title="Atur Plan Payment agar tidak menggantung"
                >
                  <Handshake className="size-3.5" />
                  <span className="hidden md:inline">Plan Payment</span>
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [isApproved]
  )

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Halaman */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Close Transaksi (Kasir)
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
            Rekapitulasi seluruh reservasi & transaksi harian untuk diserahkan ke tim Finance.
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
                  toast.error("Tidak dapat memilih tanggal masa depan untuk closing transaksi.")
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

      {/* Info Status Banner */}
      {journal ? (
        isApproved ? (
          <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200">
            <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400" />
            <AlertTitle className="font-semibold">
              Closing Tanggal {formatWibDateFull(data?.date || selectedDate)} Telah Disetujui (Closed)
            </AlertTitle>
            <AlertDescription className="text-xs sm:text-sm mt-1">
              Nomor Jurnal: <strong className="font-mono">{journal.journal_number}</strong>. Telah
              diverifikasi dan disetujui oleh Finance (
              <strong>{journal.approver?.user_name || "Tim Finance"}</strong>) pada{" "}
              {journal.approved_at ? formatWibTime(journal.approved_at) : "-"}. Transaksi pada
              tanggal ini telah terkunci.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-blue-500/30 bg-blue-500/10 text-blue-900 dark:text-blue-200">
            <Clock className="size-5 text-blue-600 dark:text-blue-400" />
            <AlertTitle className="font-semibold">Menunggu Approval Tim Finance</AlertTitle>
            <AlertDescription className="text-xs sm:text-sm mt-1">
              Nomor Jurnal: <strong className="font-mono">{journal.journal_number}</strong>. Disubmit
              oleh <strong>{journal.closer?.user_name || user?.user_name || "Kasir"}</strong> pada{" "}
              {formatWibTime(journal.closed_at)}. Sedang menunggu review dan approval dari Finance.
            </AlertDescription>
          </Alert>
        )
      ) : (
        <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <WarningCircle className="size-5 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="font-semibold">
            Belum Disubmit ke Finance ({formatWibDateFull(data?.date || selectedDate)})
          </AlertTitle>
          <AlertDescription className="text-xs sm:text-sm mt-1">
            Transaksi untuk tanggal <strong>{formatWibDateFull(data?.date || selectedDate)}</strong>{" "}
            belum ditutup (*closing*). Silakan periksa daftar reservasi di bawah, lalu klik tombol{" "}
            <strong>Submit to Finance</strong> untuk menyerahkan rekapitulasi.
          </AlertDescription>
        </Alert>
      )}

      {/* Peringatan Jika Masih Ada Booking yang Belum Selesai */}
      {hasUncompleted && !isApproved && (
        <Alert variant="destructive" className="border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-200">
          <WarningCircle className="size-5 text-rose-600 dark:text-rose-400" />
          <AlertTitle className="font-semibold">
            Terdapat {uncompletedBookings.length} Booking Belum Selesai (Memblokir Closing)
          </AlertTitle>
          <AlertDescription className="text-xs sm:text-sm mt-1 space-y-3">
            <p>
              Proses closing kasir tidak dapat dilakukan jika masih ada transaksi yang belum selesai (<strong>COMPLETED</strong>) atau belum dibatalkan (<strong>CANCELLED</strong>).
            </p>

            {uncompletedPartnerBookings.length > 0 && (
              <div className="rounded-lg border border-purple-500/40 bg-purple-500/15 p-3 space-y-2 text-purple-900 dark:text-purple-200">
                <div className="flex items-center gap-1.5 font-semibold text-xs">
                  <Handshake className="size-4 text-purple-700 dark:text-purple-300" />
                  <span>{uncompletedPartnerBookings.length} Booking Customer Partner Dapat Diatur Plan Payment:</span>
                </div>
                <p className="text-[11px] text-purple-800 dark:text-purple-300">
                  Untuk menghindari transaksi gantung, tentukan tanggal <strong>Plan Payment</strong> agar reservasi dipindahkan ke tanggal rencana bayar dan closing kasir dapat dilanjutkan.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {uncompletedPartnerBookings.map((pb) => {
                    const custName = pb.customer?.customer_name?.trim() || "Partner"
                    return (
                      <Button
                        key={pb.booking_id}
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleOpenPlanPayment(pb)}
                        className="h-7 text-xs gap-1.5 border border-purple-500/40 bg-white/80 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-900/60"
                      >
                        <Handshake className="size-3.5 text-purple-600 dark:text-purple-400" />
                        Atur Plan Payment ({custName} - {pb.booking_number})
                      </Button>
                    )
                  })}
                </div>
              </div>
            )}

            {uncompletedRegularBookings.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                  Booking Non-Partner yang Belum Selesai ({uncompletedRegularBookings.length}):
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {uncompletedRegularBookings.map((ub) => {
                    const customerName = ub.customer?.customer_name?.trim() || "Customer"
                    const customerNumber = ub.customer?.phone_number?.trim() || "N/A"
                    return (
                      <Badge
                        key={ub.booking_id}
                        variant="outline"
                        onClick={() => handleOpenDetail(ub)}
                        className="border-rose-500/40 bg-background font-mono text-[11px] text-rose-700 dark:text-rose-300 cursor-pointer hover:bg-rose-500/10 transition-colors"
                        title={`Klik untuk melihat detail ${customerName}-${customerNumber} (${ub.booking_number})`}
                      >
                        {customerName}-{customerNumber} ({ub.booking_number})
                      </Badge>
                    )
                  })}
                </div>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary Cards */}
      <MetricCardGrid className="grid-cols-1 md:grid-cols-3">
        <MetricCard
          title="Tanggal Transaksi"
          value={formatWibDateFull(data?.date || selectedDate)}
          icon={<CalendarBlank className="size-5" />}
          description={`Kasir: ${user?.user_name ?? "User"} (${user?.role_name ?? "Kasir"})`}
        />
        <MetricCard
          title="Total Transaksi"
          value={data?.total_transactions ?? 0}
          icon={<Receipt className="size-5" />}
          description={
            hasUncompleted
              ? `${uncompletedBookings.length} booking belum selesai`
              : "Semua booking telah selesai"
          }
          tone={hasUncompleted ? "rose" : "emerald"}
        />
        <MetricCard
          title="Total Akumulasi Tagihan"
          value={formatRupiah(data?.total_amount ?? 0)}
          icon={<CurrencyCircleDollar className="size-5" />}
          description="Total nominal tagihan (non-cancel)"
        />
      </MetricCardGrid>

      {/* DataTable Reservasi */}
      {isError ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" />
          <AlertTitle>Terjadi Kesalahan</AlertTitle>
          <AlertDescription>
            {error instanceof ApiError ? error.message : "Gagal memuat data reservasi"}
          </AlertDescription>
        </Alert>
      ) : (
        <DataTable<Booking>
          title={`Daftar Reservasi (${formatWibDateFull(data?.date || selectedDate)})`}
          description="Menampilkan data booking sesuai tanggal operasional yang dipilih"
          badgeCount={`${data?.bookings?.length ?? 0} Booking`}
          columns={columns}
          data={data?.bookings ?? []}
          isLoading={isLoading}
          searchPlaceholder="Cari nomor booking, pelanggan, telepon..."
          searchableKey={(b) =>
            `${b.booking_number} ${b.customer?.customer_name ?? ""} ${b.customer?.phone_number ?? ""}`
          }
          emptyTitle="Tidak ada transaksi reservasi"
          emptyDescription="Tidak ada data reservasi untuk tanggal yang dipilih."
          pageSize={10}
        />
      )}

      {/* Submission Card (Tombol Submit to Finance) */}
      <Card className="border-primary/20 bg-muted/30">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PaperPlaneTilt className="size-5 text-primary" />
            Penyerahan Closing ke Tim Finance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Catatan Penyerahan (Opsional)
            </label>
            <textarea
              className="w-full min-h-[70px] rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="Tambahkan catatan closing kasir hari ini jika ada..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isApproved}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2 border-t">
            <div className="text-xs text-muted-foreground">
              Kasir Penanggung Jawab:{" "}
              <strong className="text-foreground">{user?.user_name || "Kasir"}</strong>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <Button
                size="lg"
                onClick={handleOpenConfirm}
                disabled={isApproved || isLoading || submitMutation.isPending || hasUncompleted}
                className="gap-2 font-semibold"
              >
                {submitMutation.isPending ? (
                  <Spinner className="size-4" />
                ) : (
                  <PaperPlaneTilt className="size-4" />
                )}
                {isApproved
                  ? "Closing Telah Selesai (Closed)"
                  : hasUncompleted
                  ? "Selesaikan Booking Terlebih Dahulu"
                  : isSubmitted
                  ? "Perbarui & Submit Ulang ke Finance"
                  : "Submit to Finance"}
              </Button>

              {hasUncompleted && !isApproved && (
                <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  * Tombol dinonaktifkan karena masih ada {uncompletedBookings.length} booking belum selesai
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal Detail Booking */}
      <BookingDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        booking={selectedBooking}
      />

      {/* Dialog Konfirmasi Submit Closing */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <CheckCircle className="size-5" />
              Konfirmasi Submit Closing Transaksi
            </DialogTitle>
            <DialogDescription>
              Pastikan seluruh transaksi reservasi dan pembayaran pada tanggal yang dipilih telah
              sesuai sebelum diserahkan ke tim Finance.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 text-sm">
            <div className="rounded-lg bg-muted/60 p-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tanggal:</span>
                <span className="font-medium">
                  {formatWibDateFull(data?.date || selectedDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Transaksi:</span>
                <span className="font-semibold">{data?.total_transactions ?? 0} Booking</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>Total Tagihan:</span>
                <span className="text-primary font-mono font-bold">
                  {formatRupiah(data?.total_amount ?? 0)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground border-t pt-1">
                <span>Diserahkan oleh:</span>
                <span>{user?.user_name} ({user?.role_name})</span>
              </div>
            </div>

            {notes.trim() && (
              <div className="text-xs bg-background rounded border p-2 text-muted-foreground">
                <strong>Catatan:</strong> {notes}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setConfirmModalOpen(false)}
              disabled={submitMutation.isPending}
            >
              Batal
            </Button>
            <Button
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending}
              className="gap-2"
            >
              {submitMutation.isPending && <Spinner className="size-4" />}
              Ya, Submit ke Finance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Plan Payment Modal Dialog untuk Customer Partner */}
      <Dialog open={planPaymentModalOpen} onOpenChange={setPlanPaymentModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
              <Handshake className="size-5" />
              Atur Plan Payment Partner
            </DialogTitle>
            <DialogDescription>
              Tentukan tanggal rencana pelunasan pembayaran. Tanggal reservasi, operasional, dan payment akan diperbarui ke tanggal yang dipilih agar tidak menggantung dan closing hari ini dapat dilanjutkan.
            </DialogDescription>
          </DialogHeader>

          {selectedPartnerBooking && (
            <form onSubmit={handleSubmitPlanPayment} className="space-y-4 py-2">
              <div className="rounded-lg border border-purple-500/30 bg-purple-500/5 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">No. Reservasi:</span>
                  <span className="font-mono font-semibold text-foreground">
                    {selectedPartnerBooking.booking_number}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Customer Partner:</span>
                  <span className="font-semibold text-foreground">
                    {selectedPartnerBooking.customer?.customer_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Tagihan:</span>
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                    {formatRupiah(selectedPartnerBooking.grand_total)}
                  </span>
                </div>
              </div>

              <Field>
                <FieldLabel htmlFor="plan_date">
                  Tanggal Rencana Bayar (Plan Payment) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="plan_date"
                  type="date"
                  value={planPaymentDate}
                  onChange={(e) => setPlanPaymentDate(e.target.value)}
                  required
                  className="font-mono"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Pilih tanggal kesepakatan pelunasan dengan partner (misalnya +3 bulan ke depan).
                </p>
              </Field>

              <Field>
                <FieldLabel htmlFor="plan_notes">
                  Catatan Kesepakatan <span className="text-xs text-muted-foreground font-normal">(Opsional)</span>
                </FieldLabel>
                <Textarea
                  id="plan_notes"
                  rows={2}
                  value={planPaymentNotes}
                  onChange={(e) => setPlanPaymentNotes(e.target.value)}
                  placeholder="contoh: Pembayaran ditagihkan tempo invoice 3 bulan"
                />
              </Field>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPlanPaymentModalOpen(false)}
                  disabled={isSubmittingPlan}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingPlan}
                  className="bg-purple-600 text-white hover:bg-purple-700 gap-1.5"
                >
                  {isSubmittingPlan ? <Spinner className="size-4" /> : <Handshake className="size-4" />}
                  Simpan Plan Payment
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
