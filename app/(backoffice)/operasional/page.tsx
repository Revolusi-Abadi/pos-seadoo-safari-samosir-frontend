import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getOperationalResponse } from "@/lib/mock-api"
import { cn } from "@/lib/utils"

function badgeClass(status: string) {
  if (status === "Sedang Digunakan") {
    return "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
  }
  if (status === "Tersedia") {
    return "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
  }
  if (status === "Melebihi Waktu") {
    return "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
  }
  return "bg-slate-300 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
}

export default function OperasionalPage() {
  const response = getOperationalResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">{data.dateLabel}</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-slate-900 dark:text-slate-100">{data.title}</h1>
        <p className="text-slate-500 dark:text-slate-400">{data.subtitle}</p>
      </div>

      <Card className="overflow-hidden rounded-3xl bg-slate-900 text-slate-100">
        <CardHeader className="flex flex-row items-center justify-between border-b border-white/10">
          <div>
            <CardTitle className="text-slate-50">Status Unit</CardTitle>
            <p className="text-sm text-slate-400">8 unit · 4 sedang beroperasi</p>
          </div>
          <Badge className="bg-white/10 text-slate-100">diperbarui {data.systemUpdateAt}</Badge>
        </CardHeader>
        <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          {data.units.map((unit) => {
            const canCheckin = unit.status === "Tersedia"
            const unavailable = unit.status === "Maintenance"

            return (
              <div key={unit.id} className="space-y-4 rounded-2xl bg-white p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-3xl font-semibold">{unit.id}</p>
                  <Badge className={cn("border-none", badgeClass(unit.status))}>{unit.status}</Badge>
                </div>

                <div>
                  <p className={cn("font-semibold", unit.status === "Tersedia" && "text-emerald-700")}>{unit.captain}</p>
                  <div className="mt-1 flex justify-between text-sm text-slate-500 dark:text-slate-400">
                    <span>Mulai {unit.startAt}</span>
                    <span className={cn("font-semibold", unit.status === "Melebihi Waktu" && "text-rose-600 dark:text-rose-400")}>{unit.elapsed}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button disabled={unavailable} variant={canCheckin ? "outline" : "default"} className={cn(canCheckin ? "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/60" : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600") }>
                    {canCheckin ? "Check-In" : "Check-Out"}
                  </Button>
                  <Button disabled={canCheckin || unavailable} variant="outline" className="border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:hover:bg-orange-900/60">
                    Extend
                  </Button>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Proses Cepat Unit</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="checkin">
              <TabsList variant="line">
                <TabsTrigger value="checkin">Check-In</TabsTrigger>
                <TabsTrigger value="checkout">Check-Out</TabsTrigger>
              </TabsList>
              <TabsContent value="checkin" className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p>Pilih reservasi aktif dan verifikasi identitas pelanggan sebelum serah unit.</p>
                <Button className="bg-orange-500 text-white hover:bg-orange-600">Mulai Check-In</Button>
              </TabsContent>
              <TabsContent value="checkout" className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p>Tutup sesi perjalanan, hitung denda jika perlu, lalu kirim ke pembayaran.</p>
                <Button className="bg-slate-900 text-white hover:bg-slate-800">Mulai Check-Out</Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
