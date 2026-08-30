"use client"

import {
  Bluetooth,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Phone,
  Printer,
  Receipt,
  Usb,
  WarningCircle,
  X,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getOutlets } from "@/lib/api-client"
import {
  type PaperProfile,
  type ReceiptData,
  printThermalReceiptBluetooth,
  printThermalReceiptUsb,
  printThermalReceiptWeb,
} from "@/lib/receipt-printer"
import { cn, formatRupiah, formatWibDateTime } from "@/lib/utils"

interface ReceiptModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ReceiptData | null
}

const DEFAULT_OUTLET_PHONE = "+6282369595172"

export function ReceiptModal({ open, onOpenChange, data }: ReceiptModalProps) {
  const [isPrintingBluetooth, setIsPrintingBluetooth] = useState(false)
  const [isPrintingUsb, setIsPrintingUsb] = useState(false)
  const [paperProfile, setPaperProfile] = useState<PaperProfile>("76mm")
  const [headerPhone, setHeaderPhone] = useState<string>(DEFAULT_OUTLET_PHONE)

  // Inisialisasi nomor kontak dari data / master outlet saat modal dibuka
  useEffect(() => {
    if (!open || !data) return

    if (data.outletPhone) {
      setHeaderPhone(data.outletPhone)
      return
    }

    // Ambil nomor dari master outlet jika belum diset
    let isMounted = true
    getOutlets()
      .then((outlets) => {
        if (!isMounted) return
        const activeOutlet = outlets.find((o) => o.is_active && o.phone_number)
        if (activeOutlet?.phone_number) {
          setHeaderPhone(activeOutlet.phone_number)
        } else {
          setHeaderPhone(DEFAULT_OUTLET_PHONE)
        }
      })
      .catch(() => {
        if (isMounted) setHeaderPhone(DEFAULT_OUTLET_PHONE)
      })

    return () => {
      isMounted = false
    }
  }, [open, data])

  if (!data) return null

  const isLunas = data.remainingBalance <= 0
  const maxChars = paperProfile === "76mm" ? 40 : paperProfile === "80mm" ? 48 : 32
  const receiptDataWithPhone: ReceiptData = {
    ...data,
    outletPhone: headerPhone || DEFAULT_OUTLET_PHONE,
  }

  async function handlePrintBluetooth() {
    if (!data) return
    setIsPrintingBluetooth(true)
    try {
      await printThermalReceiptBluetooth(receiptDataWithPhone, maxChars)
      toast.success("Struk berhasil dikirim ke printer bluetooth!")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Gagal mencetak ke printer bluetooth.")
    } finally {
      setIsPrintingBluetooth(false)
    }
  }

  async function handlePrintUsb() {
    if (!data) return
    setIsPrintingUsb(true)
    try {
      await printThermalReceiptUsb(receiptDataWithPhone, {
        paperProfile,
        isDotMatrix: paperProfile === "76mm",
        autoCut: paperProfile !== "76mm",
      })
      toast.success("Struk berhasil dikirim ke printer USB / Port COM!")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Gagal mencetak ke printer USB.")
    } finally {
      setIsPrintingUsb(false)
    }
  }

  function handlePrintDriver() {
    if (!data) return
    printThermalReceiptWeb(receiptDataWithPhone, paperProfile)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl">
        {/* Header Dialog */}
        <div className="bg-muted/40 p-4 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold">
              <Receipt className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">Struk Pembayaran Kasir</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Pratinjau struk transaksi untuk printer Dot Matrix (Epson TM-U220) & Thermal
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Pilihan Profil Printer & Kertas */}
        <div className="px-5 pt-3 pb-2 bg-muted/20 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Printer className="size-3.5 text-orange-500" />
            <span>Tipe Printer / Kertas:</span>
          </span>
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setPaperProfile("76mm")}
              className={cn(
                "flex-1 sm:flex-initial px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                paperProfile === "76mm"
                  ? "bg-orange-500 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Epson TM-U220 (76mm)
            </button>
            <button
              type="button"
              onClick={() => setPaperProfile("58mm")}
              className={cn(
                "flex-1 sm:flex-initial px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                paperProfile === "58mm"
                  ? "bg-orange-500 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Thermal 58mm
            </button>
            <button
              type="button"
              onClick={() => setPaperProfile("80mm")}
              className={cn(
                "flex-1 sm:flex-initial px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                paperProfile === "80mm"
                  ? "bg-orange-500 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Thermal 80mm
            </button>
          </div>
        </div>

        {/* Field Input Editable Nomor WA / Call Outlet */}
        <div className="px-5 py-2.5 bg-muted/10 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 shrink-0">
            <Phone className="size-3.5 text-orange-500" />
            <span>Nomor WA/Call Struk:</span>
          </label>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={headerPhone}
              onChange={(e) => setHeaderPhone(e.target.value)}
              placeholder="+6282369595172"
              className="h-8 px-2.5 text-xs font-mono rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-orange-500 w-full sm:w-48 text-foreground"
            />
            {headerPhone !== DEFAULT_OUTLET_PHONE && (
              <button
                type="button"
                onClick={() => setHeaderPhone(DEFAULT_OUTLET_PHONE)}
                className="text-[11px] text-orange-600 hover:text-orange-700 dark:text-orange-400 font-medium underline cursor-pointer shrink-0"
                title="Kembalikan ke nomor default"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Preview Struk Kasir (Visual Kertas Realistis) */}
        <div className="p-4 max-h-[50vh] overflow-y-auto bg-slate-900/70 dark:bg-black/80 flex justify-center items-center">
          <div
            className={cn(
              "bg-white text-slate-900 p-5 rounded-md shadow-2xl font-mono leading-relaxed select-none border border-slate-200 transition-all",
              paperProfile === "58mm" ? "w-[260px] text-[11px]" : "w-[320px] text-[12px]"
            )}
          >
            {/* Kop Toko */}
            <div className="text-center space-y-0.5">
              <p className="font-extrabold text-[13px] tracking-wider text-slate-950">
                {data.outletName || "SEADOO SAFARI SAMOSIR"}
              </p>
              <p className="text-[10.5px] text-slate-600">Danau Toba, Sumatera Utara</p>
              <p className="text-[10px] text-slate-500 font-semibold">
                WA/Call: {headerPhone || DEFAULT_OUTLET_PHONE}
              </p>
            </div>

            <div className="border-t border-dashed border-slate-400 my-2.5" />

            {/* Info Transaksi */}
            <div className="space-y-1 text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-bold text-slate-900">{data.receiptNumber || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. Booking</span>
                <span className="font-bold text-orange-600">{data.bookingNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waktu</span>
                <span className="text-slate-900">{formatWibDateTime(data.transactionDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Tamu</span>
                <span className="font-semibold text-slate-900">{data.customerName}</span>
              </div>
              {data.phoneNumber ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">No. HP</span>
                  <span className="text-slate-900 font-mono">{data.phoneNumber}</span>
                </div>
              ) : null}
              {data.cashierName ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">Kasir</span>
                  <span className="text-slate-800">{data.cashierName}</span>
                </div>
              ) : null}
            </div>

            <div className="border-t border-dashed border-slate-400 my-2.5" />

            {/* Daftar Layanan / Item */}
            <div className="space-y-2.5 text-[11px]">
              {data.items.map((it, idx) => (
                <div key={idx} className="space-y-0.5">
                  <p className="font-bold text-slate-950 leading-snug">{it.name}</p>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {it.qty} x {formatRupiah(it.price)}
                    </span>
                    <span className="font-bold text-slate-950">{formatRupiah(it.total)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-slate-400 my-2.5" />

            {/* Tagihan & Diskon */}
            <div className="space-y-1 text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-950">{formatRupiah(data.subtotal)}</span>
              </div>
              {(data.discountAmount || 0) > 0 ? (
                <div className="flex justify-between text-red-600 font-medium">
                  <span>Diskon</span>
                  <span>- {formatRupiah(data.discountAmount || 0)}</span>
                </div>
              ) : null}
              {(data.additionalFee || 0) > 0 ? (
                <div className="flex justify-between text-slate-700">
                  <span>Biaya Tambahan{data.additionalFeeNote ? ` (${data.additionalFeeNote})` : ""}</span>
                  <span>+ {formatRupiah(data.additionalFee || 0)}</span>
                </div>
              ) : null}
              <div className="flex justify-between font-extrabold text-[12px] text-slate-950 border-t border-slate-300 pt-1">
                <span>TOTAL TAGIHAN</span>
                <span>{formatRupiah(data.grandTotal)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-400 my-2.5" />

            {/* Rincian Pembayaran & Riwayat */}
            <div className="space-y-2 text-[11px] text-slate-700">
              {data.paymentHistory && data.paymentHistory.length > 0 ? (
                (() => {
                  const dpItems = data.paymentHistory.filter((p) => p.category === "DP")
                  const pelunasanItems = data.paymentHistory.filter(
                    (p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0])
                  )
                  const otherItems = data.paymentHistory.filter(
                    (p) => p.category !== "DP" && p.category !== "PELUNASAN"
                  )

                  return (
                    <div className="space-y-2.5 pb-1">
                      {/* 1. BAGIAN UANG MUKA (DP) */}
                      {dpItems.length > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10.5px] font-extrabold text-amber-900 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                            <span>UANG MUKA (DP)</span>
                            <span>{formatRupiah(dpItems.reduce((s, it) => s + it.amount, 0))}</span>
                          </div>
                          <div className="space-y-1">
                            {dpItems.map((ph, idx) => (
                              <div
                                key={idx}
                                className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5"
                              >
                                <div className="flex justify-between items-center font-bold text-slate-900">
                                  <span>{ph.paymentType.replace(" (DP)", "")}</span>
                                  <span className="text-emerald-700 font-extrabold">{formatRupiah(ph.amount)}</span>
                                </div>
                                <div className="flex justify-between items-center text-[10px] text-slate-700">
                                  <span className="font-semibold text-slate-800">{ph.paymentMethodName}</span>
                                  <span className="text-slate-500 font-mono">{ph.paymentNumber || ""}</span>
                                </div>
                                <div className="text-[9.5px] text-slate-400">
                                  {formatWibDateTime(ph.paymentDate).replace(" WIB", "")}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {/* 2. BAGIAN PELUNASAN */}
                      {pelunasanItems.length > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10.5px] font-extrabold text-emerald-950 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
                            <span>PELUNASAN</span>
                            <span>{formatRupiah(pelunasanItems.reduce((s, it) => s + it.amount, 0))}</span>
                          </div>
                          <div className="space-y-1">
                            {pelunasanItems.map((ph, idx) => (
                              <div
                                key={idx}
                                className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5"
                              >
                                <div className="flex justify-between items-center font-bold text-slate-900">
                                  <span>{ph.paymentType.replace(" (Pelunasan)", "")}</span>
                                  <span className="text-emerald-700 font-extrabold">{formatRupiah(ph.amount)}</span>
                                </div>
                                <div className="flex justify-between items-center text-[10px] text-slate-700">
                                  <span className="font-semibold text-slate-800">{ph.paymentMethodName}</span>
                                  <span className="text-slate-500 font-mono">{ph.paymentNumber || ""}</span>
                                </div>
                                <div className="text-[9.5px] text-slate-400">
                                  {formatWibDateTime(ph.paymentDate).replace(" WIB", "")}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {/* 3. PEMBAYARAN LAINNYA JIKA ADA */}
                      {otherItems.length > 0 && dpItems.length === 0 && pelunasanItems.length === 0 ? (
                        <div className="space-y-1">
                          {otherItems.map((ph, idx) => (
                            <div
                              key={idx}
                              className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5"
                            >
                              <div className="flex justify-between items-center font-bold text-slate-900">
                                <span>{ph.paymentType}</span>
                                <span className="text-emerald-700 font-extrabold">{formatRupiah(ph.amount)}</span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-slate-700">
                                <span className="font-semibold text-slate-800">{ph.paymentMethodName}</span>
                                <span className="text-slate-500 font-mono">{ph.paymentNumber || ""}</span>
                              </div>
                              <div className="text-[9.5px] text-slate-400">
                                {formatWibDateTime(ph.paymentDate).replace(" WIB", "")}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })()
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>Metode Bayar</span>
                    <span className="font-bold text-slate-900">{data.paymentMethodName}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-emerald-700 text-[11.5px]">
                    <span>Bayar Transaksi Ini</span>
                    <span>{formatRupiah(data.paidAmountThisTime)}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between text-slate-700 font-bold border-t border-slate-300 pt-1">
                <span>Total Diterima (Akumulasi)</span>
                <span>{formatRupiah(data.totalPaidSoFar)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-950 border-t border-dotted border-slate-300 pt-1">
                <span>Sisa Tagihan</span>
                <span className={data.remainingBalance > 0 ? "text-amber-700 font-extrabold" : "text-emerald-700"}>
                  {formatRupiah(data.remainingBalance)}
                </span>
              </div>
            </div>

            {/* Status Struk */}
            <div className="pt-2 text-center">
              <div
                className={cn(
                  "py-1 px-2 border text-[11px] font-extrabold tracking-wide",
                  isLunas
                    ? "border-emerald-600 text-emerald-800 bg-emerald-50"
                    : "border-amber-600 text-amber-900 bg-amber-50"
                )}
              >
                {isLunas ? "*** LUNAS 100% ***" : `*** DP TERBAYAR (SISA: ${formatRupiah(data.remainingBalance)}) ***`}
              </div>
            </div>

            {/* Footer Struk */}
            <div className="border-t border-double border-slate-400 mt-3 pt-2 text-center text-[10px] text-slate-500 space-y-0.5">
              <p className="font-bold text-slate-800">Terima Kasih Atas Kunjungan Anda</p>
              <p>Selamat Menikmati Liburan di Samosir</p>
            </div>
          </div>
        </div>

        {/* Footer & Tombol Aksi Cetak */}
        <div className="bg-muted/40 p-4 border-t border-border/80 flex flex-col sm:flex-row gap-2.5 items-center justify-between">
          <div className="text-[11px] text-muted-foreground w-full sm:w-auto">
            Karakter/Baris: <strong className="text-foreground">{maxChars} CPL</strong>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            {/* 1. Cetak Driver Windows / Spooler (Rekomendasi Epson TM-U220) */}
            <Button
              type="button"
              size="sm"
              onClick={handlePrintDriver}
              className="bg-orange-500 hover:bg-orange-600 text-white gap-1.5 text-xs font-semibold h-9 px-3.5 shadow-xs shrink-0 cursor-pointer"
              title="Cetak lewat driver OS / Windows Print Spooler (Epson TM-U220 & printer ber-driver)"
            >
              <Printer className="size-4" />
              <span>Cetak Driver (Windows)</span>
            </Button>

            {/* 2. Cetak Direct USB / COM Port ESC/POS */}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handlePrintUsb}
              disabled={isPrintingUsb}
              className="gap-1.5 text-xs font-semibold h-9 px-3 border-emerald-500/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 shrink-0 cursor-pointer"
              title="Cetak langsung via Web Serial / Raw USB port"
            >
              <Usb className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span>{isPrintingUsb ? "Menghubungkan..." : "Cetak USB / COM"}</span>
            </Button>

            {/* 3. Cetak Bluetooth ESC/POS */}
            <Button
              type="button"
              size="sm"
              onClick={handlePrintBluetooth}
              disabled={isPrintingBluetooth}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-xs font-semibold h-9 px-3 shadow-xs shrink-0 cursor-pointer"
              title="Cetak via Web Bluetooth API (Printer thermal portable)"
            >
              <Bluetooth className="size-4" />
              <span>{isPrintingBluetooth ? "Menghubungkan..." : "Cetak Bluetooth"}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
