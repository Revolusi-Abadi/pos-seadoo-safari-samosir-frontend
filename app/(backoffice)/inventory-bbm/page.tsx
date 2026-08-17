"use client"

import { Funnel, Plus } from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PermissionGate } from "@/components/permission-gate"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ApiError, getJetskis, getToken, type Jetski } from "@/lib/api-client"
import {
  getStatusBadgeClass,
  metricCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusLabels: Record<Jetski["status"], string> = {
  AVAILABLE: "Tersedia",
  IN_USE: "Digunakan",
  MAINTENANCE: "Maintenance",
}

export default function InventoryPage() {
  const router = useRouter()
  const [units, setUnits] = useState<Jetski[]>([])
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login")
      return
    }

    getJetskis()
      .then(setUnits)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Gagal memuat data jetski."))
      .finally(() => setIsLoading(false))
  }, [router])

  const filteredUnits = units.filter((unit) =>
    `${unit.jetski_code} ${unit.jetski_name} ${unit.registration_number}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const summary = {
    totalUnit: units.length,
    siapOperasi: units.filter((unit) => unit.status === "AVAILABLE").length,
    digunakan: units.filter((unit) => unit.status === "IN_USE").length,
    maintenance: units.filter((unit) => unit.status === "MAINTENANCE").length,
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-sm font-medium text-muted-foreground">OPERASIONAL / INVENTORY</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Inventory & BBM</h1>
        <p className="text-muted-foreground">Pantau armada jetski secara real-time dari REST API.</p>
      </div>

      <Tabs defaultValue="inventory-unit">
        <TabsList variant="line">
          <TabsTrigger value="inventory-unit">Inventory Unit</TabsTrigger>
          <TabsTrigger value="bbm">Pengelolaan BBM</TabsTrigger>
          <TabsTrigger value="stock">Stock Opname</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory-unit" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-orange-500/70")}>
              <CardHeader><CardTitle>Total Unit</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{summary.totalUnit} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-emerald-500/70")}>
              <CardHeader><CardTitle>Siap Operasi</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{summary.siapOperasi} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-amber-500/70")}>
              <CardHeader><CardTitle>Sedang Digunakan</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{summary.digunakan} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-rose-500/70")}>
              <CardHeader><CardTitle>Maintenance</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{summary.maintenance} unit</p></CardContent>
            </Card>
          </div>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle>Daftar Unit Jetski</CardTitle>
              <div className="flex items-center gap-2">
                <Input
                  className="w-44"
                  placeholder="Cari unit..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <PermissionGate permission="MASTER_MANAGE">
                  <Button className="bg-orange-500 text-white hover:bg-orange-600">
                    <Plus className="size-4" /> Tambah Unit
                  </Button>
                </PermissionGate>
                <Button variant="outline" size="icon-sm">
                  <Funnel className="size-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {error ? (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
                  {error}
                </p>
              ) : isLoading ? (
                <p className="p-4 text-sm text-muted-foreground">Memuat data jetski...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode Unit</TableHead>
                      <TableHead>Nama Unit</TableHead>
                      <TableHead>No. Registrasi</TableHead>
                      <TableHead>Jam Mesin</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUnits.map((unit) => (
                      <TableRow key={unit.jetski_id}>
                        <TableCell className="font-semibold text-orange-600">{unit.jetski_code}</TableCell>
                        <TableCell className="font-medium">{unit.jetski_name}</TableCell>
                        <TableCell>{unit.registration_number}</TableCell>
                        <TableCell>{unit.hour_meter} jam</TableCell>
                        <TableCell>
                          <Badge className={cn("border-none", getStatusBadgeClass(statusLabels[unit.status]))}>
                            {statusLabels[unit.status]}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bbm" className="rounded-lg border border-dashed border-border bg-card p-6 text-muted-foreground">
          Modul Pengelolaan BBM belum memiliki endpoint API, masih menunggu spesifikasi backend.
        </TabsContent>

        <TabsContent value="stock" className="rounded-lg border border-dashed border-border bg-card p-6 text-muted-foreground">
          Modul Stock Opname placeholder untuk sinkronisasi stok berkala dan histori audit.
        </TabsContent>
      </Tabs>
    </div>
  )
}
