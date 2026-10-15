"use client"

import { PageHeader } from "@/components/page-header"
import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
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
import {
  ApiError,
  createEquipment,
  getEquipmentTypes,
  getUOMs,
  type EquipmentType,
  type UOM,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

const defaultStatusOptions = [
  { value: "ACTIVE", label: "ACTIVE - Siap Disewakan" },
  { value: "INACTIVE", label: "INACTIVE - Tidak Aktif" },
] as const

export default function CreateEquipmentPage() {
  const router = useRouter()
  const [equipmentCode, setEquipmentCode] = useState("")
  const [equipmentName, setEquipmentName] = useState("")
  const [equipmentTypeId, setEquipmentTypeId] = useState<string>("")
  const [price, setPrice] = useState<string>("0")
  const [uomId, setUomId] = useState<string>("")
  const [status, setStatus] = useState<string>("ACTIVE")

  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([])
  const [uoms, setUoms] = useState<UOM[]>([])
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getEquipmentTypes()
      .then((data) => {
        setEquipmentTypes(data)
        if (data.length > 0) {
          setEquipmentTypeId(String(data[0].equipment_type_id))
        }
      })
      .catch(() => {})

    getUOMs()
      .then((data) => {
        setUoms(data)
        if (data.length > 0) {
          setUomId(String(data[0].uom_id))
        }
      })
      .catch(() => {})
  }, [])

  const isDirty = Boolean(equipmentCode || equipmentName || price !== "0")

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

    const selectedUomId = Number(uomId)
    if (!selectedUomId || isNaN(selectedUomId)) {
      const msg = "Satuan (UOM) wajib dipilih."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await createEquipment({
        equipment_code: equipmentCode.trim() || undefined,
        equipment_name: equipmentName.trim(),
        equipment_type_id: equipmentTypeId ? Number(equipmentTypeId) : undefined,
        rental_price: numPrice,
        uom_id: selectedUomId,
        status: status,
      })

      toast.success("Equipment baru berhasil disimpan ke database!")
      router.push("/equipment")
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan data equipment."
      setError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Tambah Equipment
        </h1>
        <p className="text-muted-foreground">
          Daftarkan perlengkapan keselamatan atau aksesoris sewa pendukung.
        </p>
      </PageHeader>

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
                <FieldLabel htmlFor="equipment_type_id">
                  Tipe / Kategori Equipment <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Select value={equipmentTypeId} onValueChange={(val) => setEquipmentTypeId(val ?? "")}>
                  <SelectTrigger id="equipment_type_id">
                    <SelectValue placeholder="Pilih tipe equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipmentTypes.map((opt) => (
                      <SelectItem key={opt.equipment_type_id} value={String(opt.equipment_type_id)}>
                        {opt.type_name} ({opt.type_code})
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
                <FieldLabel htmlFor="uom_id">
                  Satuan (UOM) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select value={uomId} onValueChange={(val) => setUomId(val ?? "")}>
                  <SelectTrigger id="uom_id">
                    <SelectValue placeholder="Pilih satuan UOM" />
                  </SelectTrigger>
                  <SelectContent>
                    {uoms.map((opt) => (
                      <SelectItem key={opt.uom_id} value={String(opt.uom_id)}>
                        {opt.uom_name} ({opt.uom_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="status">
                  Status Ketersediaan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select value={status} onValueChange={(val) => setStatus(val ?? "ACTIVE")}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    {defaultStatusOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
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
