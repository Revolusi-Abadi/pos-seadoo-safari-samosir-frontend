"use client"

import {
  Bluetooth,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Printer,
  Receipt,
  Usb,
  WarningCircle,
  X,
} from "@phosphor-icons/react"
import { useState } from "react"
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
import {
  type ReceiptData,
  printThermalReceiptBluetooth,
  printThermalReceiptUsb,
  printThermalReceiptWeb,
} from "@/lib/receipt-printer"
import { formatRupiah, formatWibDateTime } from "@/lib/utils"

interface ReceiptModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ReceiptData | null
}

export function ReceiptModal({ open, onOpenChange, data }: ReceiptModalProps) {
  const [isPrintingBluetooth, setIsPrintingBluetooth] = useState(false)
  const [isPrintingUsb, setIsPrintingUsb] = useState(false)
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm">("58mm")

  if (!data) return null

  const isLunas = data.remainingBalance <= 0

  async function handlePrintBluetooth() {
    if (!data) return
    setIsPrintingBluetooth(true)
    try {
      await printThermalReceiptBluetooth(data, paperWidth === "80mm" ? 48 : 32)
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
      await printThermalReceiptUsb(data, paperWidth === "80mm" ? 48 : 32)
      toast.success("Struk berhasil dikirim ke printer USB!")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Gagal mencetak ke printer USB.")
    } finally {
      setIsPrintingUsb(false)
    }
  }

  function handlePrintWeb() {
    if (!data) return
    printThermalReceiptWeb(data, paperWidth)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-background border-border shadow-2xl rounded-2xl">
        {/* Header Dialog */}
        <div className="bg-muted/40 p-4 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold">
              <Receipt className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">Struk Pembayaran Kasir</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Pratinjau struk transaksi untuk printer thermal
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Preview Struk Thermal (Tampilan Kertas Thermal Realistis) */}
        <div className="p-5 max-h-[65vh] overflow-y-auto bg-slate-900/60 dark:bg-black/60 flex justify-center items-center">
          <div className="w-[300px] bg-white text-slate-900 p-5 rounded-md shadow-2xl text-[12px] font-mono leading-relaxed select-none border border-slate-200">
            {/* Kop Toko */}
            <div className="text-center space-y-0.5">
              <p className="font-extrabold text-[13px] tracking-wider text-slate-950">SEADOO SAFARI SAMOSIR</p>
              <p className="text-[10.5px] text-slate-600">Danau Toba, Sumatera Utara</p>
              <p className="text-[10px] text-slate-500">WA: 0812-6216-2182</p>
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
                  const pelunasanItems = data.paymentHistory.filter((p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0]))
                  const otherItems = data.paymentHistory.filter((p) => p.category !== "DP" && p.category !== "PELUNASAN")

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
                              <div key={idx} className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5">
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
                              <div key={idx} className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5">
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
                            <div key={idx} className="bg-slate-50 border border-slate-200 rounded p-2 text-[10.5px] space-y-0.5">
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
                className={`py-1 px-2 border text-[11px] font-extrabold tracking-wide ${
                  isLunas
                    ? "border-emerald-600 text-emerald-800 bg-emerald-50"
                    : "border-amber-600 text-amber-900 bg-amber-50"
                }`}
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

        {/* Footer & Pilihan Mode Cetak */}
        <div className="bg-muted/40 p-4 border-t border-border/80 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground w-full sm:w-auto">
            <span className="font-medium text-foreground">Ukuran:</span>
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setPaperWidth("58mm")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  paperWidth === "58mm"
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                58mm
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth("80mm")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  paperWidth === "80mm"
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                80mm
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrintWeb}
              className="gap-1.5 text-xs font-semibold h-9 px-3 border-border hover:bg-muted shrink-0"
            >
              <Printer className="size-4" />
              <span>Cetak Pop-up</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handlePrintUsb}
              disabled={isPrintingUsb}
              className="gap-1.5 text-xs font-semibold h-9 px-3 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 shrink-0"
            >
              <Usb className="size-4 text-emerald-600" />
              <span>{isPrintingUsb ? "Menghubungkan USB..." : "Cetak USB (ESC/POS)"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handlePrintBluetooth}
              disabled={isPrintingBluetooth}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-xs font-semibold h-9 px-3.5 shadow-xs shrink-0"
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
