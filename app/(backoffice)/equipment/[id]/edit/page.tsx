"use client"

import { PageHeader } from "@/components/page-header"
import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, use, useEffect, useState } from "react"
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
  getEquipments,
  getEquipmentTypes,
  getUOMs,
  type Equipment,
  type EquipmentType,
  type UOM,
  updateEquipment,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

const defaultStatusOptions = [
  { value: "ACTIVE", label: "ACTIVE - Siap Disewakan" },
  { value: "INACTIVE", label: "INACTIVE - Tidak Aktif" },
  { value: "MAINTENANCE", label: "MAINTENANCE - Dalam Perawatan" },
] as const

export default function EditEquipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const equipmentId = Number(resolvedParams.id)
  const router = useRouter()

  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [equipmentName, setEquipmentName] = useState("")
  const [equipmentTypeId, setEquipmentTypeId] = useState<string>("")
  const [price, setPrice] = useState<string>("0")
  const [uomId, setUomId] = useState<string>("")
  const [status, setStatus] = useState<string>("ACTIVE")

  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([])
  const [uoms, setUoms] = useState<UOM[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const [types, uomList, allEquipments] = await Promise.all([
          getEquipmentTypes(),
          getUOMs(),
          getEquipments(),
        ])
        setEquipmentTypes(types)
        setUoms(uomList)

        const current = allEquipments.find((e) => e.equipment_id === equipmentId)
        if (!current) {
          toast.error(`Equipment #${equipmentId} tidak ditemukan.`)
          router.push("/equipment")
          return
        }

        setEquipment(current)
        setEquipmentName(current.equipment_name)
        setEquipmentTypeId(current.equipment_type_id ? String(current.equipment_type_id) : "")
        setPrice(String(current.rental_price ?? 0))
        setUomId(current.uom_id ? String(current.uom_id) : "")
        setStatus(current.status)
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data peralatan."
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (equipmentId) {
      loadData()
    }
  }, [equipmentId, router])

  const isDirty = Boolean(
    equipment && (
      equipmentName !== equipment.equipment_name ||
      equipmentTypeId !== (equipment.equipment_type_id ? String(equipment.equipment_type_id) : "") ||
      price !== String(equipment.rental_price ?? 0) ||
      uomId !== (equipment.uom_id ? String(equipment.uom_id) : "") ||
      status !== equipment.status
    )
  )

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
      const msg = "Nama peralatan wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!uomId) {
      const msg = "Satuan (UOM) wajib dipilih."
      setError(msg)
      toast.error(msg)
      return
    }

    const parsedPrice = Number(price)
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      const msg = "Harga sewa harus berupa angka valid (>= 0)."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await updateEquipment(equipmentId, {
        equipment_name: equipmentName.trim(),
        equipment_type_id: equipmentTypeId ? Number(equipmentTypeId) : null,
        rental_price: parsedPrice,
        uom_id: Number(uomId),
        status,
      })
      toast.success(`Peralatan ${equipment?.equipment_code || ""} berhasil diperbarui!`)
      router.push("/equipment")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal memperbarui peralatan."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Spinner className="size-8 text-orange-500" />
        <p className="text-sm text-muted-foreground">Memuat data peralatan...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Edit Peralatan:{" "}
          <span className="font-mono text-orange-500">
            {equipment?.equipment_code}
          </span>
        </h1>
        <p className="text-muted-foreground">
          Perbarui informasi add-on, peralatan keselamatan, atau fasilitas sewa.
        </p>
      </PageHeader>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Peralatan
      </Button>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Menyimpan Data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader>
          <CardTitle>Informasi Peralatan / Add-on</CardTitle>
          <CardAction>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-rose-500">*</span> Kolom wajib diisi
            </p>
          </CardAction>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="equipment_code">Kode Alat</FieldLabel>
                <Input
                  id="equipment_code"
                  name="equipment_code"
                  value={equipment?.equipment_code || ""}
                  disabled
                  className="bg-muted font-mono"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="equipment_name">
                  Nama Peralatan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="equipment_name"
                  name="equipment_name"
                  value={equipmentName}
                  onChange={(e) => setEquipmentName(e.target.value)}
                  placeholder="contoh: Life Jacket Yamaha Pro"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="equipment_type_id">Kategori / Tipe Peralatan</FieldLabel>
                <Select
                  name="equipment_type_id"
                  value={equipmentTypeId}
                  onValueChange={(val) => val && setEquipmentTypeId(val)}
                >
                  <SelectTrigger id="equipment_type_id" className="w-full">
                    <SelectValue placeholder="Pilih tipe alat" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipmentTypes.map((type) => (
                      <SelectItem key={type.equipment_type_id} value={String(type.equipment_type_id)}>
                        {type.type_name} ({type.type_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="uom_id">
                  Satuan (UOM) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select
                  name="uom_id"
                  value={uomId}
                  onValueChange={(val) => val && setUomId(val)}
                >
                  <SelectTrigger id="uom_id" className="w-full">
                    <SelectValue placeholder="Pilih satuan" />
                  </SelectTrigger>
                  <SelectContent>
                    {uoms.map((uom) => (
                      <SelectItem key={uom.uom_id} value={String(uom.uom_id)}>
                        {uom.uom_name} ({uom.uom_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="price">
                  Harga Sewa Satuan (Rp) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="status">
                  Status Peralatan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select
                  name="status"
                  value={status}
                  onValueChange={(val) => val && setStatus(val)}
                >
                  <SelectTrigger id="status" className="w-full">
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
              <Button type="submit" disabled={isSubmitting || !isDirty} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" /> Menyimpan Perubahan...
                  </>
                ) : (
                  <>
                    <Check className="size-4" weight="bold" /> Simpan Perubahan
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
