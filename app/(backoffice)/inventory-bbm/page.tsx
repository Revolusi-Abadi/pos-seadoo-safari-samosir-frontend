import { Funnel, Plus } from "@phosphor-icons/react/dist/ssr"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getInventoryResponse } from "@/lib/mock-api"
import {
  getStatusBadgeClass,
  metricCardClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function InventoryPage() {
  const response = getInventoryResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-sm font-medium text-muted-foreground">OPERASIONAL / INVENTORY</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">{data.title}</h1>
        <p className="text-muted-foreground">{data.subtitle}</p>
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
              <CardContent><p className="text-4xl font-semibold">{data.summary.totalUnit} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-emerald-500/70")}>
              <CardHeader><CardTitle>Siap Operasi</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.siapOperasi} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-amber-500/70")}>
              <CardHeader><CardTitle>Perlu Perhatian</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.perluPerhatian} unit</p></CardContent>
            </Card>
            <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-rose-500/70")}>
              <CardHeader><CardTitle>Dalam Perbaikan</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.dalamPerbaikan} unit</p></CardContent>
            </Card>
          </div>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle>Daftar Unit Jetski</CardTitle>
              <div className="flex items-center gap-2">
                <Input className="w-44" placeholder="Cari unit..." />
                <Button className="bg-orange-500 text-white hover:bg-orange-600">
                  <Plus className="size-4" /> Tambah Unit
                </Button>
                <Button variant="outline" size="icon-sm">
                  <Funnel className="size-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit ID</TableHead>
                    <TableHead>Nama Unit</TableHead>
                    <TableHead>Tahun</TableHead>
                    <TableHead>Jam Mesin</TableHead>
                    <TableHead>Kondisi</TableHead>
                    <TableHead>Servis Terakhir</TableHead>
                    <TableHead>Servis Berikutnya</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.units.map((unit) => (
                    <TableRow key={unit.id}>
                      <TableCell className="font-semibold text-orange-600">{unit.id}</TableCell>
                      <TableCell className="font-medium">{unit.unit}</TableCell>
                      <TableCell>{unit.year}</TableCell>
                      <TableCell>{unit.engineHours} jam</TableCell>
                      <TableCell>
                        <Badge className={cn("border-none", getStatusBadgeClass(unit.condition))}>{unit.condition}</Badge>
                      </TableCell>
                      <TableCell>{unit.lastService}</TableCell>
                      <TableCell>{unit.nextService}</TableCell>
                      <TableCell>
                        <Badge className={cn("border-none", getStatusBadgeClass(unit.status))}>{unit.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bbm" className="rounded-lg border border-dashed border-border bg-card p-6 text-muted-foreground">
          Modul Pengelolaan BBM menggunakan data dummy yang sama, siap dipecah ke endpoint spesifik BBM.
        </TabsContent>

        <TabsContent value="stock" className="rounded-lg border border-dashed border-border bg-card p-6 text-muted-foreground">
          Modul Stock Opname placeholder untuk sinkronisasi stok berkala dan histori audit.
        </TabsContent>
      </Tabs>
    </div>
  )
}
