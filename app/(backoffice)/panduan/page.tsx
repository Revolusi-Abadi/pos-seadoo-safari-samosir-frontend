"use client"

import {
  AirplaneTilt,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle,
  CreditCard,
  CurrencyCircleDollar,
  Info,
  MagnifyingGlass,
  Parachute,
  Question,
  ShieldCheck,
  Sparkle,
  User,
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"

import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSessionUser } from "@/hooks/use-session-user"
import { getRole } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

import { ROLE_GUIDES, type GuideItem, type RoleGuideSection } from "./_data/guide-data"

export default function PanduanRolePage() {
  const user = useSessionUser()
  const currentRoleCode = getRole(user)

  // Tentukan default tab sesuai role yang login
  const defaultTab = useMemo(() => {
    if (currentRoleCode === "OPR") return "OPR"
    if (currentRoleCode === "KASIR") return "KASIR"
    if (currentRoleCode === "PILOT") return "PILOT"
    if (currentRoleCode === "FINANCE") return "FINANCE"
    return "OPR"
  }, [currentRoleCode])

  const [activeTab, setActiveTab] = useState<string>("OPR")
  const [searchQuery, setSearchQuery] = useState<string>("")

  // Sinkronisasi tab saat user profile selesai dimuat
  useEffect(() => {
    if (currentRoleCode) {
      if (currentRoleCode === "ADMIN" || currentRoleCode === "SPV") {
        setActiveTab("ADMIN")
      } else {
        setActiveTab(currentRoleCode)
      }
    }
  }, [currentRoleCode])

  // Filter pencarian lintas seluruh panduan
  const filteredGuidesByTab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return ROLE_GUIDES.map((section) => {
      if (!q) return section

      const matchedGuides = section.guides.filter((item) => {
        const inTitle = item.title.toLowerCase().includes(q)
        const inCategory = item.category.toLowerCase().includes(q)
        const inSummary = item.summary.toLowerCase().includes(q)
        const inSteps = item.steps.some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            (s.tips && s.tips.toLowerCase().includes(q))
        )
        const inNotes = item.importantNotes?.some((n) => n.toLowerCase().includes(q))
        return inTitle || inCategory || inSummary || inSteps || inNotes
      })

      return {
        ...section,
        guides: matchedGuides,
      }
    })
  }, [searchQuery])

  // Total hasil pencarian di seluruh role
  const totalSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return 0
    return filteredGuidesByTab.reduce((acc, sec) => acc + sec.guides.length, 0)
  }, [filteredGuidesByTab, searchQuery])

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Header */}
      <PageHeader className={sectionHeroClass}>
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          <BookOpen className="size-4" weight="bold" />
          <span>PUSAT PANDUAN & SOP OPERASIONAL</span>
        </div>
        <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-semibold text-foreground">
          Panduan Kerja & SOP Role
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm max-w-3xl">
          Instruksi langkah-demi-langkah bagi staf Operator Dermaga, Kasir POS, Pilot Drone, Finance,
          dan Supervisor dalam menjalankan alur sistem Seadoo Safari Samosir.
        </p>

        {/* Search Bar Cepat */}
        <div className="pt-3 max-w-xl">
          <div className="relative">
            <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Cari panduan (misal: 'check-in', 'checkout', 'swap', 'split payment', 'closing', 'drone')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-9 bg-card text-xs sm:text-sm h-10 rounded-xl border-border shadow-xs focus-visible:ring-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground rounded"
                title="Bersihkan pencarian"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Ditemukan <strong className="text-foreground">{totalSearchResults}</strong> panduan untuk kata kunci &ldquo;{searchQuery}&rdquo;.
            </p>
          )}
        </div>
      </PageHeader>

      {/* Tabs Navigasi Per Role */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex gap-1 min-w-max border border-border/60">
            <TabsTrigger
              value="OPR"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <Waves className="size-4" weight="bold" />
              <span>Operator Dermaga</span>
            </TabsTrigger>

            <TabsTrigger
              value="KASIR"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <CreditCard className="size-4" weight="bold" />
              <span>Kasir & Front Desk</span>
            </TabsTrigger>

            <TabsTrigger
              value="PILOT"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <AirplaneTilt className="size-4" weight="bold" />
              <span>Pilot Drone</span>
            </TabsTrigger>

            <TabsTrigger
              value="FINANCE"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <CurrencyCircleDollar className="size-4" weight="bold" />
              <span>Finance</span>
            </TabsTrigger>

            <TabsTrigger
              value="ADMIN"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <ShieldCheck className="size-4" weight="bold" />
              <span>Admin & Supervisor</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Content Render Tiap Tab */}
        {filteredGuidesByTab.map((section) => (
          <TabsContent key={section.roleCode} value={section.roleCode} className="space-y-6 focus-visible:outline-none">
            {/* Header Seksi Role */}
            <div className="flex flex-col gap-1 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-foreground">{section.roleTitle}</h2>
                <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider">
                  Role: {section.roleCode}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{section.roleSubtitle}</p>
            </div>

            {/* List Kartu Panduan */}
            {section.guides.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-3">
                <Question className="size-10 text-muted-foreground/40 mx-auto" />
                <p className="text-sm font-semibold text-foreground">
                  Tidak ada panduan yang cocok pada tab ini
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Coba gunakan kata kunci pencarian yang lain atau bersihkan kotak pencarian di atas.
                </p>
                {searchQuery && (
                  <Button variant="outline" size="sm" onClick={() => setSearchQuery("")} className="text-xs">
                    Bersihkan Pencarian
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 grid-cols-1">
                {section.guides.map((item) => (
                  <GuideCard key={item.id} guide={item} />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

function GuideCard({ guide }: { guide: GuideItem }) {
  return (
    <Card className={cn(sectionCardClass, "border-border shadow-xs overflow-hidden")}>
      <CardHeader className="border-b border-border/60 bg-muted/20 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div>
              <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                {guide.category}
              </span>
            </div>
            <CardTitle className="text-base sm:text-lg font-bold text-foreground">
              {guide.title}
            </CardTitle>
          </div>

          {guide.actionLink && (
            <Link href={guide.actionLink.href}>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 border-orange-500/40 hover:bg-orange-500/10 cursor-pointer w-full sm:w-auto"
              >
                <span>{guide.actionLink.label}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          )}
        </div>
        <p className="text-xs text-muted-foreground pt-1">{guide.summary}</p>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {/* Step-by-Step Flow */}
        <div className="space-y-3.5">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" weight="bold" />
            <span>Langkah-Langkah Eksekusi:</span>
          </span>

          <div className="grid gap-3 sm:grid-cols-1">
            {guide.steps.map((step) => (
              <div
                key={step.stepNumber}
                className="flex items-start gap-3 p-3 rounded-xl border border-border/70 bg-card hover:bg-muted/20 transition-colors"
              >
                <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white font-mono font-bold text-xs shadow-2xs mt-0.5">
                  {step.stepNumber}
                </div>
                <div className="space-y-1 text-xs min-w-0">
                  <p className="font-bold text-foreground">{step.title}</p>
                  <p className="text-muted-foreground leading-relaxed">{step.description}</p>
                  {step.tips && (
                    <div className="mt-1.5 flex items-start gap-1.5 p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-800 dark:text-orange-300 text-[11px]">
                      <Info className="size-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong>Tips:</strong> {step.tips}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Important Notes / Guardrails */}
        {guide.importantNotes && guide.importantNotes.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 uppercase tracking-wider">
              <WarningCircle className="size-4 text-amber-600 dark:text-amber-400" weight="fill" />
              <span>Hal Penting & Larangan:</span>
            </span>
            <ul className="list-disc list-inside space-y-1 text-xs text-amber-900/90 dark:text-amber-200/90 pl-1">
              {guide.importantNotes.map((note, idx) => (
                <li key={idx} className="leading-relaxed">
                  {note}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

