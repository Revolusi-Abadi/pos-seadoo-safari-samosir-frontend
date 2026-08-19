"use client"

import { ArrowLeft, Check, Info, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CancelConfirmDialog } from "@/components/ui/cancel-confirm-dialog"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { getOutlets, type Outlet } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

const equipmentTypeOptions = [
  { value: "VEST", label: "Life Jacket / Rompi Pelampung" },
  { value: "GOGGLES", label: "Kacamata / Goggles Air" },
  { value: "SUIT", label: "Wetsuit / Pakaian Selam" },
  { value: "HELMET", label: "Helm Pengaman" },
  { value: "ACC", label: "Aksesoris & Action Cam Mount" },
  { value: "OTHER", label: "Lainnya" },
] as const

const uomOptions = [
  { value: "PCS", label: "PCS (Satuan Buah)" },
  { value: "SET", label: "SET (Perangkat Komplit)" },
  { value: "PAIR", label: "PAIR (Pasang)" },
] as const

const statusOptions = [
  { value: "ACTIVE", label: "ACTIVE - Siap Disewakan" },
  { value: "INACTIVE", label: "INACTIVE - Tidak Aktif" },
] as const

export default function CreateEquipmentPage() {
  const router = useRouter()
  const [equipmentCode, setEquipmentCode] = useState("")
  const [equipmentName, setEquipmentName] = useState("")
  const [equipmentType, setEquipmentType] = useState<string>("VEST")
  const [price, setPrice] = useState<string>("0")
  const [uom, setUom] = useState<string>("PCS")
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE")
  const [outletId, setOutletId] = useState<string>("")
  const [outlets, setOutlets] = useState<Outlet[]>([])

  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getOutlets()
      .then(setOutlets)
      .catch(() => {
        // Fallback for outlets
      })
  }, [])

  const isDirty = Boolean(equipmentCode || equipmentName || price !== "0" || outletId)

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/equipment")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!equipmentName.trim()) {
      const msg = "Nama equipment wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    const numPrice = Number(price)
    if (isNaN(numPrice) || numPrice < 0) {
      const msg = "Harga sewa/beli tidak boleh bernilai negatif."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    // Simulate API submission
    setTimeout(() => {
      setIsSubmitting(false)
      toast.success("Equipment baru berhasil disimpan (Simulasi Mode)!")
      router.push("/equipment")
    }, 600)
  }

  return (
    <div className="space-y-5">
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Endpoint API Backend Sedang Disiapkan
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            Form ini telah disesuaikan dengan skema PostgreSQL <code className="font-mono text-xs">app.mst_equipment</code> sesuai Dokumen Teknis TSD v0.1 (Section 3.1).
          </AlertDescription>
        </div>
      </Alert>

      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Equipment</h1>
        <p className="text-muted-foreground">Daftarkan perlengkapan keselamatan atau aksesoris sewa pendukung.</p>
      </div>

      <Card className={sectionCardClass}>
        <CardHeader className="gap-3 border-b border-border/80">
          <div>
            <CardTitle className="text-lg font-semibold text-foreground">Formulir Data Equipment</CardTitle>
            <p className="text-xs text-muted-foreground">
              Lengkapi data informasi equipment. Tanda bintang (<span className="text-rose-500">*</span>) menandakan kolom wajib diisi.
            </p>
          </div>
          <CardAction>
            <Button variant="outline" onClick={handleCancel}>
              <ArrowLeft className="size-4" /> Kembali
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          {error && (
            <Alert variant="destructive">
              <WarningCircle className="size-4" />
              <div>
                <AlertTitle>Validasi Gagal</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="equipment_code">
                  Kode Equipment <span className="text-xs font-normal text-muted-foreground">(Otomatis/Manual)</span>
                </FieldLabel>
                <Input
                  id="equipment_code"
                  name="equipment_code"
                  value={equipmentCode}
                  onChange={(e) => setEquipmentCode(e.target.value)}
                  placeholder="contoh: EQ-005 (Kosongkan untuk auto-generate)"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="equipment_name">
                  Nama Equipment <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="equipment_name"
                  name="equipment_name"
                  value={equipmentName}
                  onChange={(e) => setEquipmentName(e.target.value)}
                  placeholder="contoh: Life Jacket Sea-Doo Adult (XL)"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="equipment_type">
                  Tipe / Kategori Equipment <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Select value={equipmentType} onValueChange={(val) => setEquipmentType(val ?? "VEST")}>
                  <SelectTrigger id="equipment_type">
                    <SelectValue placeholder="Pilih tipe equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipmentTypeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="price">
                  Harga Sewa / Add-on (Rp) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="1000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="contoh: 35000"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="uom">
                  Satuan (UOM) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select value={uom} onValueChange={(val) => setUom(val ?? "PCS")}>
                  <SelectTrigger id="uom">
                    <SelectValue placeholder="Pilih satuan" />
                  </SelectTrigger>
                  <SelectContent>
                    {uomOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="status">
                  Status Ketersediaan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select value={status} onValueChange={(val) => setStatus((val as "ACTIVE" | "INACTIVE") ?? "ACTIVE")}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field className="md:col-span-2">
                <FieldLabel htmlFor="outlet_id">
                  Penempatan Outlet <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Select value={outletId} onValueChange={(val) => setOutletId(val ?? "")}>
                  <SelectTrigger id="outlet_id">
                    <SelectValue placeholder="Pilih outlet penempatan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Outlet / Sentral</SelectItem>
                    {outlets.map((o) => (
                      <SelectItem key={o.outlet_id} value={String(o.outlet_id)}>
                        {o.outlet_name} ({o.outlet_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={handleCancel}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Check className="size-4" weight="bold" /> Tambah Equipment
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <CancelConfirmDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={() => router.push("/equipment")}
      />
    </div>
  )
}
