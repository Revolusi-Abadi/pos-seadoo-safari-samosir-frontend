"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowsInSimple,
  ArrowsOut,
  Bell,
  BookOpen,
  Buildings,
  CalendarBlank,
  CalendarCheck,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  Drop,
  FileText,
  GasPump,
  Gauge,
  Handshake,
  IdentificationBadge,
  Key,
  Lifebuoy,
  Parachute,
  Pulse,
  ShieldCheck,
  SignOut,
  Sparkle,
  SquaresFour,
  SteeringWheel,
  Tag,
  Trophy,
  UserGear,
  Users,
  VideoCamera,
  Wallet,
  Waves,
  Wrench,
} from "@phosphor-icons/react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { useSessionUser } from "@/hooks/use-session-user"
import { useFullscreen } from "@/hooks/use-fullscreen"
import { clearSession, getSessionUser, getToken } from "@/lib/api-client"
import { canAccessRoute, getDefaultRoute, getRequiredPermissionForRoute, hasPermission, routePermissions, type Permission } from "@/lib/rbac"
import { cn } from "@/lib/utils"
import { ChangePasswordDialog } from "@/components/change-password-dialog"

function ThemeToggleSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-8 animate-pulse rounded-[min(var(--radius-md),10px)] border border-input bg-muted"
    />
  )
}

const ThemeToggle = dynamic(
  () => import("@/components/theme-toggle").then((mod) => mod.ThemeToggle),
  {
    ssr: false,
    loading: () => <ThemeToggleSkeleton />,
  }
)

type MenuItem = {
  href: string
  label: string
  icon: typeof SquaresFour
  permission?: Permission
}

type MenuGroup = {
  groupLabel: string
  items: MenuItem[]
}

const menuGroups: MenuGroup[] = [
  {
    groupLabel: "Dashboard",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: SquaresFour, permission: "REPORT_VIEW" },
    ],
  },
  {
    groupLabel: "Portal Pilot",
    items: [
      { href: "/pilot/dashboard", label: "Dashboard Pilot", icon: SquaresFour, permission: "PILOT_DELIVERY" },
      { href: "/pilot/deliveries", label: "Bukti Kirim Editan", icon: VideoCamera, permission: "PILOT_DELIVERY" },
    ],
  },
  {
    groupLabel: "Transaksi",
    items: [
      { href: "/reservasi", label: "Reservasi", icon: CalendarBlank, permission: "BOOKING_VIEW" },
      { href: "/reservasi-custom", label: "Reservasi Custom", icon: ShieldCheck, permission: "BOOKING_CUSTOM_MANAGE" },
      { href: "/pembayaran", label: "Pembayaran", icon: CreditCard, permission: "PAYMENT_VIEW" },
      { href: "/close-transaksi", label: "Close Transaksi", icon: Wallet, permission: "PAYMENT_MANAGE" },
      { href: "/update-paket", label: "Update Paket", icon: Sparkle, permission: "AUTH_VOID" },
    ],
  },
  {
    groupLabel: "Operasional Jetski",
    items: [
      { href: "/operasional-jetski/antrean", label: "Antrean Jetski", icon: CalendarCheck, permission: "OPERATION_VIEW" },
      { href: "/operasional-jetski/sesi-aktif", label: "Sesi Aktif", icon: Waves, permission: "OPERATION_VIEW" },
      { href: "/operasional-jetski/armada", label: "Status Armada", icon: Wrench, permission: "OPERATION_VIEW" },
    ],
  },
  {
    groupLabel: "Operasional Parasailing",
    items: [
      { href: "/operasional-parasailing/antrean", label: "Antrean Parasailing", icon: CalendarCheck, permission: "OPERATION_VIEW" },
      { href: "/operasional-parasailing/sesi-aktif", label: "Sesi Aktif", icon: Parachute, permission: "OPERATION_VIEW" },
    ],
  },
  {
    groupLabel: "Operasional Wahana Partner",
    items: [
      { href: "/operasional-partner/antrean", label: "Antrean Partner", icon: CalendarCheck, permission: "OPERATION_VIEW" },
      { href: "/operasional-partner/sesi-aktif", label: "Sesi Aktif", icon: Handshake, permission: "OPERATION_VIEW" },
    ],
  },
  {
    groupLabel: "Antrean Global",
    items: [
      { href: "/antrean", label: "Antrean Booking", icon: CalendarCheck, permission: "BOOKING_VIEW" },
    ],
  },
  {
    groupLabel: "Master Data",
    items: [
      { href: "/jetski", label: "Armada Jetski", icon: Waves, permission: "OPERATION_VIEW" },
      { href: "/rates", label: "Tarif Wisata", icon: Tag, permission: "MASTER_MANAGE" },
      { href: "/crew", label: "Captain & Pilot", icon: IdentificationBadge, permission: "MASTER_MANAGE" },
      { href: "/equipment", label: "Equipment", icon: Lifebuoy, permission: "MASTER_MANAGE" },
      { href: "/customers", label: "Pelanggan", icon: Users, permission: "CUSTOMER_VIEW" },
      { href: "/payment-method", label: "Metode Bayar", icon: Wallet, permission: "PAYMENT_VIEW" },
      { href: "/bbm", label: "Master BBM", icon: GasPump, permission: "MASTER_MANAGE" },
      { href: "/outlets", label: "Outlet", icon: Buildings, permission: "MASTER_MANAGE" },
      { href: "/users", label: "Pengguna", icon: UserGear, permission: "USER_MANAGE" },
      { href: "/roles", label: "Role & Akses", icon: ShieldCheck, permission: "USER_MANAGE" },
    ],
  },
  {
    groupLabel: "Inventory",
    items: [
      { href: "/inventory/fuel", label: "Transaksi BBM", icon: Drop, permission: "FUEL_VIEW" },
    ],
  },
  {
    groupLabel: "Reporting & Finance",
    items: [
      { href: "/closing-today", label: "Closing Today", icon: CurrencyCircleDollar, permission: "REPORT_VIEW" },
      { href: "/reports/reservasi", label: "Lap. Reservasi", icon: FileText, permission: "REPORT_VIEW" },
      { href: "/reports/pendapatan", label: "Lap. Pendapatan", icon: CurrencyCircleDollar, permission: "REPORT_VIEW" },
      { href: "/reports/top-selling", label: "Lap. Paket Terlaris", icon: Trophy, permission: "REPORT_VIEW" },
      { href: "/reports/utilisasi", label: "Lap. Utilisasi Jetski", icon: Gauge, permission: "REPORT_VIEW" },
      { href: "/reports/drone", label: "Lap. Pilot Drone", icon: VideoCamera, permission: "REPORT_VIEW" },
      { href: "/reports/captain", label: "Lap. Kinerja Kapten", icon: SteeringWheel, permission: "REPORT_VIEW" },
      { href: "/reports/customer-partner", label: "Lap. Customer Partner", icon: Handshake, permission: "REPORT_VIEW" },
      { href: "/reports/wahana-partner", label: "Lap. Wahana Partner", icon: Handshake, permission: "REPORT_VIEW" },
      { href: "/reports/bbm", label: "Lap. BBM", icon: Drop, permission: "REPORT_VIEW" },
      { href: "/reports/audit", label: "Audit Activity Log", icon: ShieldCheck, permission: "REPORT_VIEW" },
    ],
  },
  {
    groupLabel: "Bantuan & SOP",
    items: [
      { href: "/panduan", label: "Panduan & SOP Role", icon: BookOpen },
    ],
  },
]

const breadcrumbLabels: Record<string, string[]> = {
  "/dashboard": ["Dashboard"],
  "/reservasi": ["Transaksi", "Reservasi & Penjadwalan"],
  "/reservasi-custom": ["Transaksi", "Reservasi Custom Admin"],
  "/pembayaran": ["Transaksi", "Pembayaran Kasir POS"],
  "/close-transaksi": ["Transaksi", "Close Transaksi Kasir"],
  "/closing-today": ["Finance", "Closing Today"],
  "/update-paket": ["Transaksi", "Update Paket"],
  "/antrean": ["Operasional", "Antrean Booking Global"],
  "/operasional-jetski": ["Operasional", "Jetski"],
  "/operasional-jetski/antrean": ["Operasional", "Jetski", "Antrean Booking"],
  "/operasional-jetski/sesi-aktif": ["Operasional", "Jetski", "Sesi Aktif"],
  "/operasional-jetski/armada": ["Operasional", "Jetski", "Status Armada Jetski"],
  "/operasional-parasailing": ["Operasional", "Parasailing"],
  "/operasional-parasailing/antrean": ["Operasional", "Parasailing", "Antrean Parasailing"],
  "/operasional-parasailing/sesi-aktif": ["Operasional", "Parasailing", "Sesi Aktif"],
  "/operasional-partner": ["Operasional", "Wahana Partner"],
  "/operasional-partner/antrean": ["Operasional", "Wahana Partner", "Antrean Partner"],
  "/operasional-partner/sesi-aktif": ["Operasional", "Wahana Partner", "Sesi Aktif"],
  "/jetski": ["Master Data", "Armada Jetski"],
  "/jetski/create": ["Master Data", "Armada Jetski", "Tambah Jetski"],
  "/rates": ["Master Data", "Tarif Wisata"],
  "/rates/jetski": ["Master Data", "Tarif Wisata", "Tarif Jetski"],
  "/rates/parasailing": ["Master Data", "Tarif Wisata", "Tarif Parasailing"],
  "/rates/drone-jetski": ["Master Data", "Tarif Wisata", "Tarif Drone Jetski"],
  "/rates/drone-parasailing": ["Master Data", "Tarif Wisata", "Tarif Drone Parasailing"],
  "/crew": ["Master Data", "Captain & Pilot"],
  "/equipment": ["Master Data", "Equipment"],
  "/equipment/create": ["Master Data", "Equipment", "Tambah Equipment"],
  "/payment-method": ["Master Data", "Metode Pembayaran"],
  "/bbm": ["Master Data", "Master BBM"],
  "/customers": ["Master Data", "Pelanggan"],
  "/customers/create": ["Master Data", "Pelanggan", "Tambah Pelanggan"],
  "/users": ["Master Data", "Pengguna"],
  "/users/create": ["Master Data", "Pengguna", "Tambah Pengguna"],
  "/roles": ["Master Data", "Role & Hak Akses"],
  "/outlets": ["Master Data", "Outlet"],
  "/outlets/create": ["Master Data", "Outlet", "Tambah Outlet"],
  "/inventory/fuel": ["Inventory", "Bahan Bakar", "Transaksi BBM"],
  "/reports/reservasi": ["Reporting", "Laporan Reservasi"],
  "/reports/pendapatan": ["Reporting", "Laporan Pendapatan"],
  "/reports/top-selling": ["Reporting", "Laporan Paket Terlaris"],
  "/reports/utilisasi": ["Reporting", "Laporan Utilisasi Jetski"],
  "/reports/drone": ["Reporting", "Laporan Pilot Drone"],
  "/reports/captain": ["Reporting", "Laporan Kinerja Kapten"],
  "/reports/customer-partner": ["Reporting", "Laporan Customer Partner"],
  "/reports/wahana-partner": ["Reporting", "Laporan Wahana Partner"],
  "/reports/bbm": ["Reporting", "Laporan Konsumsi BBM"],
  "/reports/audit": ["Reporting", "Audit Activity Log"],
  "/pilot/dashboard": ["Portal Pilot", "Dashboard Pilot"],
  "/pilot/deliveries": ["Portal Pilot", "Bukti Kirim Editan"],
  "/panduan": ["Pusat Bantuan", "Panduan & SOP Role"],
}

function getPageInfo(pathname: string) {
  if (breadcrumbLabels[pathname]) {
    return {
      trail: breadcrumbLabels[pathname],
      title: `${breadcrumbLabels[pathname].at(-1)} - POS Seadoo Safari`,
    }
  }

  if (pathname.startsWith("/jetski/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Armada Jetski", "Edit Jetski"],
      title: "Edit Jetski - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/customers/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Pelanggan", "Edit Pelanggan"],
      title: "Edit Pelanggan - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/equipment/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Equipment", "Edit Equipment"],
      title: "Edit Equipment - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/users/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Pengguna", "Edit Pengguna"],
      title: "Edit Pengguna - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/outlets/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Outlet", "Edit Outlet"],
      title: "Edit Outlet - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/rates/jetski/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Tarif Wisata", "Tarif Jetski", "Edit"],
      title: "Edit Tarif Jetski - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/rates/parasailing/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Tarif Wisata", "Tarif Parasailing", "Edit"],
      title: "Edit Tarif Parasailing - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/rates/drone-jetski/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Tarif Wisata", "Tarif Drone Jetski", "Edit"],
      title: "Edit Tarif Drone Jetski - POS Seadoo Safari",
    }
  }

  if (pathname.startsWith("/rates/drone-parasailing/") && pathname.endsWith("/edit")) {
    return {
      trail: ["Master Data", "Tarif Wisata", "Tarif Drone Parasailing", "Edit"],
      title: "Edit Tarif Drone Parasailing - POS Seadoo Safari",
    }
  }

  const matchedPrefix = Object.keys(breadcrumbLabels)
    .sort((a, b) => b.length - a.length)
    .find((key) => pathname.startsWith(key + "/"))

  if (matchedPrefix) {
    return {
      trail: breadcrumbLabels[matchedPrefix],
      title: `${breadcrumbLabels[matchedPrefix].at(-1)} - POS Seadoo Safari`,
    }
  }

  return { trail: ["Dashboard"], title: "POS Seadoo Safari Samosir" }
}

type AppShellProps = {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const pageInfo = getPageInfo(pathname)
  const breadcrumbTrail = pageInfo.trail
  const user = useSessionUser()
  const { isFullscreen, toggleFullscreen, enterFullscreen } = useFullscreen()
  const [showChangePassword, setShowChangePassword] = useState(false)

  const requiredPermission = getRequiredPermissionForRoute(pathname)
  const isAuthorized = !user || canAccessRoute(user, pathname)

  useEffect(() => {
    document.title = pageInfo.title
  }, [pageInfo.title])

  // First interaction auto-fullscreen trigger if not already fullscreen
  useEffect(() => {
    function handleFirstUserGesture() {
      if (typeof document !== "undefined" && !document.fullscreenElement) {
        enterFullscreen()
      }
      window.removeEventListener("click", handleFirstUserGesture)
      window.removeEventListener("keydown", handleFirstUserGesture)
    }

    window.addEventListener("click", handleFirstUserGesture, { once: true })
    window.addEventListener("keydown", handleFirstUserGesture, { once: true })

    return () => {
      window.removeEventListener("click", handleFirstUserGesture)
      window.removeEventListener("keydown", handleFirstUserGesture)
    }
  }, [enterFullscreen])

  useEffect(() => {
    const token = getToken()
    const sessionUser = getSessionUser()

    if (!token || !sessionUser) {
      router.replace("/login")
      return
    }

    if (!canAccessRoute(sessionUser, pathname)) {
      router.replace(getDefaultRoute(sessionUser))
    }
  }, [pathname, router, user])

  function handleLogout() {
    clearSession()
    router.replace("/login")
  }

  if (!user) {
    return <div className="min-h-svh bg-background" />
  }

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="border-b border-sidebar-border px-4 py-5">
          <div className="flex items-center gap-2.5 font-bold tracking-wide text-sidebar-foreground">
            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500 text-white shadow-xs">
              <Waves weight="bold" className="size-4.5" />
            </div>
            <div className="flex flex-col truncate group-data-[collapsible=icon]:hidden">
              <span className="text-base font-semibold leading-none">Seadoo Safari</span>
              <span className="mt-1 text-[11px] font-normal text-muted-foreground uppercase tracking-wider">
                Operasional POS
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          {menuGroups.map((group) => {
            const authorizedItems = group.items.filter((item) =>
              canAccessRoute(user, item.href)
            )
            if (authorizedItems.length === 0) return null

            return (
              <SidebarGroup key={group.groupLabel}>
                <SidebarGroupLabel>{group.groupLabel}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {authorizedItems.map((menu) => {
                      const active =
                        pathname === menu.href ||
                        (menu.href !== "/dashboard" && pathname.startsWith(menu.href + "/"))
                      const Icon = menu.icon

                      return (
                        <SidebarMenuItem key={menu.href}>
                          <SidebarMenuButton
                            render={<Link href={menu.href} />}
                            isActive={active}
                            tooltip={menu.label}
                            className={cn(
                              "relative rounded-xl transition-all duration-150",
                              active
                                ? "!bg-orange-100/90 !text-orange-700 font-semibold shadow-xs ring-1 ring-orange-400/50 data-active:!bg-orange-100/90 data-active:!text-orange-700 dark:!bg-orange-500/20 dark:!text-orange-400 dark:ring-orange-500/30 dark:data-active:!bg-orange-500/20 dark:data-active:!text-orange-400"
                                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            )}
                          >
                            <Icon
                              className={cn(
                                "size-4 shrink-0",
                                active ? "text-orange-700 dark:text-orange-400" : "text-muted-foreground"
                              )}
                              weight={active ? "fill" : "regular"}
                            />
                            <span>{menu.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      )
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )
          })}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link href="/panduan" />}
                tooltip="Panduan & SOP Role"
                className="text-muted-foreground hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer"
              >
                <BookOpen className="size-4" />
                <span>Panduan & SOP</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => setShowChangePassword(true)}
                tooltip="Ganti Password"
                className="text-muted-foreground hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer"
              >
                <Key className="size-4" />
                <span>Ganti Password</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={handleLogout}
                tooltip="Keluar"
                className="text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <SignOut className="size-4" />
                <span>Keluar</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger />
            <p className="truncate text-sm text-muted-foreground">
              Seadoo Safari
              {breadcrumbTrail.map((segment, index) => (
                <span key={segment}>
                  <span className="mx-1">/</span>
                  <span
                    className={
                      index === breadcrumbTrail.length - 1
                        ? "font-semibold text-foreground"
                        : undefined
                    }
                  >
                    {segment}
                  </span>
                </span>
              ))}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              size="icon-sm"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Keluar Layar Penuh (Esc)" : "Mode Layar Penuh"}
              title={isFullscreen ? "Keluar Layar Penuh (Esc)" : "Mode Layar Penuh (Fullscreen)"}
              className="cursor-pointer"
            >
              {isFullscreen ? (
                <ArrowsInSimple className="size-4 text-orange-500" weight="bold" />
              ) : (
                <ArrowsOut className="size-4" />
              )}
            </Button>
            <Button variant="outline" size="icon-sm" aria-label="Notifikasi">
              <Bell className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setShowChangePassword(true)}
              aria-label="Ganti Password"
              title="Ganti Password Akun"
              className="cursor-pointer"
            >
              <Key className="size-4" />
            </Button>
            <Avatar size="sm" className="bg-primary/15">
              <AvatarFallback className="bg-orange-500 font-semibold text-white">
                {user.username.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-sm font-medium text-foreground sm:inline-block">
              {user.username}
            </span>
            <Badge variant="active" className="ml-1 hidden sm:inline-flex">
              {user.role_name}
            </Badge>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-6 min-w-0 max-w-full">
          <div className="mx-auto w-full max-w-7xl">
            {!isAuthorized ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 space-y-4">
                <div className="size-16 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 shadow-xs">
                  <ShieldCheck className="size-8" />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">Akses Tidak Diizinkan (403)</h2>
                  <p className="text-xs text-muted-foreground">
                    Role akun Anda ({user.role_name}) tidak memiliki wewenang untuk membuka halaman ini.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => router.replace(getDefaultRoute(user))}
                  className="bg-primary text-primary-foreground text-xs font-semibold gap-1.5 shadow-xs cursor-pointer"
                >
                  Kembali ke Halaman Utama
                </Button>
              </div>
            ) : (
              children
            )}
          </div>
        </div>
      </SidebarInset>
      <ChangePasswordDialog open={showChangePassword} onOpenChange={setShowChangePassword} />
    </SidebarProvider>
  )
}

