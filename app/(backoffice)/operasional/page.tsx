import { Info } from "@phosphor-icons/react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PermissionGate } from "@/components/permission-gate"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getOperationalResponse } from "@/lib/mock-api"
import {
  getStatusBadgeClass,
  panelCardClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function OperasionalPage() {
  const response = getOperationalResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Status Integrasi API: Mock Data Mode
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            REST API untuk Kontrol Operasional Lapangan (Start, Finish, Check-in/out & Ekstensi Sewa) belum dibuat di server backend. Halaman ini dibangun mengacu pada alur TSD v0.1 (Section 4.6 & 4.7).
          </AlertDescription>
        </div>
      </Alert>

      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">{data.dateLabel}</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">{data.title}</h1>
        <p className="text-muted-foreground">{data.subtitle}</p>
      </div>

      <Card className={cn(sectionCardClass, "overflow-hidden border-blue-500/45") }>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border">
          <div>
            <CardTitle>Status Unit</CardTitle>
            <p className="text-sm text-muted-foreground">8 unit · 4 sedang beroperasi</p>
          </div>
          <Badge className="bg-muted text-foreground">diperbarui {data.systemUpdateAt}</Badge>
        </CardHeader>
        <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          {data.units.map((unit) => {
            const canCheckin = unit.status === "Tersedia"
            const unavailable = unit.status === "Maintenance"

            return (
              <div key={unit.id} className="space-y-4 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-3xl font-semibold">{unit.id}</p>
                  <Badge className={cn("border-none", getStatusBadgeClass(unit.status))}>{unit.status}</Badge>
                </div>

                <div>
                  <p className={cn("font-semibold", unit.status === "Tersedia" && "text-emerald-700")}>{unit.captain}</p>
                  <div className="mt-1 flex justify-between text-sm text-muted-foreground">
                    <span>Mulai {unit.startAt}</span>
                    <span className={cn("font-semibold", unit.status === "Melebihi Waktu" && "text-rose-600 dark:text-rose-400")}>{unit.elapsed}</span>
                  </div>
                </div>

                <PermissionGate permission="OPERATION_EXECUTE">
                  <div className="grid grid-cols-2 gap-2">
                    <Button disabled={unavailable} variant={canCheckin ? "outline" : "default"} className={cn(canCheckin ? "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/60" : "bg-primary text-primary-foreground hover:bg-primary/90") }>
                      {canCheckin ? "Check-In" : "Check-Out"}
                    </Button>
                    <Button disabled={canCheckin || unavailable} variant="outline" className="border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/60">
                      Extend
                    </Button>
                  </div>
                </PermissionGate>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className={panelCardClass}>
          <CardHeader>
            <CardTitle>Proses Cepat Unit</CardTitle>
          </CardHeader>
          <CardContent>
              <PermissionGate permission="OPERATION_EXECUTE">
                <Tabs defaultValue="checkin">
                  <TabsList variant="line">
                    <TabsTrigger value="checkin">Check-In</TabsTrigger>
                    <TabsTrigger value="checkout">Check-Out</TabsTrigger>
                  </TabsList>
                  <TabsContent value="checkin" className="mt-3 space-y-2 text-sm text-muted-foreground">
                    <p>Pilih reservasi aktif dan verifikasi identitas pelanggan sebelum serah unit.</p>
                    <Button className="bg-orange-500 text-white hover:bg-orange-600">Mulai Check-In</Button>
                  </TabsContent>
                  <TabsContent value="checkout" className="mt-3 space-y-2 text-sm text-muted-foreground">
                    <p>Tutup sesi perjalanan, hitung denda jika perlu, lalu kirim ke pembayaran.</p>
                    <Button className="bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">Mulai Check-Out</Button>
                  </TabsContent>
                </Tabs>
              </PermissionGate>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
