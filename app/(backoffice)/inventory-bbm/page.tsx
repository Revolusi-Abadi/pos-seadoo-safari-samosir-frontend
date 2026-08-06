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
import { cn } from "@/lib/utils"

function conditionStyle(condition: "Baik" | "Perlu Servis" | "Rusak") {
  if (condition === "Baik") return "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
  if (condition === "Perlu Servis") return "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
  return "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
}

function statusStyle(status: "Siap Operasi" | "Perlu Perhatian" | "Terjadwal" | "Dalam Perbaikan") {
  if (status === "Siap Operasi") return "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
  if (status === "Perlu Perhatian") return "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
  if (status === "Terjadwal") return "bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
  return "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
}

export default function InventoryPage() {
  const response = getInventoryResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-medium text-slate-400 dark:text-slate-500">OPERASIONAL / INVENTORY</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-slate-900 dark:text-slate-100">{data.title}</h1>
        <p className="text-slate-500 dark:text-slate-400">{data.subtitle}</p>
      </div>

      <Tabs defaultValue="inventory-unit">
        <TabsList variant="line">
          <TabsTrigger value="inventory-unit">Inventory Unit</TabsTrigger>
          <TabsTrigger value="bbm">Pengelolaan BBM</TabsTrigger>
          <TabsTrigger value="stock">Stock Opname</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory-unit" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="rounded-2xl border-orange-200 dark:border-orange-900/40">
              <CardHeader><CardTitle>Total Unit</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.totalUnit} unit</p></CardContent>
            </Card>
            <Card className="rounded-2xl border-emerald-200 dark:border-emerald-900/40">
              <CardHeader><CardTitle>Siap Operasi</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.siapOperasi} unit</p></CardContent>
            </Card>
            <Card className="rounded-2xl border-amber-200 dark:border-amber-900/40">
              <CardHeader><CardTitle>Perlu Perhatian</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.perluPerhatian} unit</p></CardContent>
            </Card>
            <Card className="rounded-2xl border-rose-200 dark:border-rose-900/40">
              <CardHeader><CardTitle>Dalam Perbaikan</CardTitle></CardHeader>
              <CardContent><p className="text-4xl font-semibold">{data.summary.dalamPerbaikan} unit</p></CardContent>
            </Card>
          </div>

          <Card className="rounded-3xl">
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
                        <Badge className={cn("border-none", conditionStyle(unit.condition))}>{unit.condition}</Badge>
                      </TableCell>
                      <TableCell>{unit.lastService}</TableCell>
                      <TableCell>{unit.nextService}</TableCell>
                      <TableCell>
                        <Badge className={cn("border-none", statusStyle(unit.status))}>{unit.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bbm" className="rounded-2xl border border-dashed bg-white p-6 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Modul Pengelolaan BBM menggunakan data dummy yang sama, siap dipecah ke endpoint spesifik BBM.
        </TabsContent>

        <TabsContent value="stock" className="rounded-2xl border border-dashed bg-white p-6 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Modul Stock Opname placeholder untuk sinkronisasi stok berkala dan histori audit.
        </TabsContent>
      </Tabs>
    </div>
  )
}
