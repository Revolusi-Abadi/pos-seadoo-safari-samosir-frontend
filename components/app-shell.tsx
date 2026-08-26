"use client"

import dynamic from "next/dynamic"
import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Bell,
  Buildings,
  CalendarBlank,
  CalendarCheck,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  Drop,
  FileText,
  Gauge,
  IdentificationBadge,
  Lifebuoy,
  Parachute,
  Pulse,
  ShieldCheck,
  SignOut,
  Sparkle,
  SquaresFour,
  Tag,
  UserGear,
  Users,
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
import { clearSession, getSessionUser, getToken } from "@/lib/api-client"
import { getDefaultRoute, hasPermission, routePermissions, type Permission } from "@/lib/rbac"
import { cn } from "@/lib/utils"

function ThemeToggleSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-8 animate-pulse rounded-[min(var(--radius-md),10px)] border border-input bg-muted"
    />
  )
}

const ThemeToggle = dynamic(
  () => import("@/components/theme-toggle").then((module) => module.ThemeToggle),
  { ssr: false, loading: () => <ThemeToggleSkeleton /> }
)

type MenuItem = {
  href: string
  label: string
  icon: typeof SquaresFour
  permission: Permission
}

type MenuGroup = {
  groupLabel: string
  items: MenuItem[]
}

const menuGroups: MenuGroup[] = [
  {
    groupLabel: "Transaksi",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: SquaresFour, permission: "REPORT_VIEW" },
      { href: "/reservasi", label: "Reservasi", icon: CalendarBlank, permission: "BOOKING_VIEW" },
      { href: "/pembayaran", label: "Pembayaran", icon: CreditCard, permission: "PAYMENT_VIEW" },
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
    groupLabel: "Antrean Global",
    items: [
      { href: "/antrean", label: "Antrean Booking", icon: CalendarCheck, permission: "OPERATION_VIEW" },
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
    groupLabel: "Reporting",
    items: [
      { href: "/reports/reservasi", label: "Lap. Reservasi", icon: FileText, permission: "REPORT_VIEW" },
      { href: "/reports/pendapatan", label: "Lap. Pendapatan", icon: CurrencyCircleDollar, permission: "REPORT_VIEW" },
      { href: "/reports/utilisasi", label: "Lap. Utilisasi Jetski", icon: Gauge, permission: "REPORT_VIEW" },
      { href: "/reports/bbm", label: "Lap. BBM", icon: Drop, permission: "REPORT_VIEW" },
      { href: "/reports/audit", label: "Audit Activity Log", icon: ShieldCheck, permission: "REPORT_VIEW" },
    ],
  },
]

const breadcrumbLabels: Record<string, string[]> = {
  "/dashboard": ["Dashboard"],
  "/reservasi": ["Transaksi", "Reservasi & Penjadwalan"],
  "/pembayaran": ["Transaksi", "Pembayaran Kasir POS"],
  "/update-paket": ["Transaksi", "Update Paket"],
  "/antrean": ["Operasional", "Antrean Booking Global"],
  "/operasional-jetski": ["Operasional", "Jetski"],
  "/operasional-jetski/antrean": ["Operasional", "Jetski", "Antrean Booking"],
  "/operasional-jetski/sesi-aktif": ["Operasional", "Jetski", "Sesi Aktif"],
  "/operasional-jetski/armada": ["Operasional", "Jetski", "Status Armada Jetski"],
  "/operasional-parasailing": ["Operasional", "Parasailing"],
  "/operasional-parasailing/antrean": ["Operasional", "Parasailing", "Antrean Parasailing"],
  "/operasional-parasailing/sesi-aktif": ["Operasional", "Parasailing", "Sesi Aktif"],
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
  "/customers": ["Master Data", "Pelanggan"],
  "/customers/create": ["Master Data", "Pelanggan", "Tambah Pelanggan"],
  "/users": ["Master Data", "Pengguna"],
  "/users/create": ["Master Data", "Pengguna", "Tambah Pengguna"],
  "/roles": ["Master Data", "Role & Hak Akses"],
  "/outlets": ["Master Data", "Outlet"],
  "/outlets/create": ["Master Data", "Outlet", "Tambah Outlet"],
  "/inventory/fuel": ["Inventory", "Transaksi BBM"],
  "/reports/reservasi": ["Laporan & Rekapan", "Laporan Reservasi & Booking"],
  "/reports/pendapatan": ["Laporan & Rekapan", "Laporan Pendapatan & Kasir"],
  "/reports/utilisasi": ["Laporan & Rekapan", "Laporan Utilisasi Armada Jetski"],
  "/reports/bbm": ["Laporan & Rekapan", "Laporan BBM & Bahan Bakar"],
  "/reports/audit": ["Laporan & Rekapan", "Audit Activity Log"],
}

function getPageInfo(pathname: string): { trail: string[]; title: string } {
  if (breadcrumbLabels[pathname]) {
    const trail = breadcrumbLabels[pathname]
    const currentName = trail[trail.length - 1]
    return { trail, title: `${currentName} | Seadoo Safari Samosir` }
  }

  if (/^\/jetski\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Armada Jetski", "Edit Jetski"],
      title: "Edit Jetski | Seadoo Safari Samosir",
    }
  }
  if (/^\/equipment\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Equipment", "Edit Equipment"],
      title: "Edit Equipment | Seadoo Safari Samosir",
    }
  }
  if (/^\/customers\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Pelanggan", "Edit Pelanggan"],
      title: "Edit Pelanggan | Seadoo Safari Samosir",
    }
  }
  if (/^\/outlets\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Outlet", "Edit Outlet"],
      title: "Edit Outlet | Seadoo Safari Samosir",
    }
  }
  if (/^\/users\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Pengguna", "Edit Pengguna"],
      title: "Edit Pengguna | Seadoo Safari Samosir",
    }
  }
  if (/^\/payment-method\/\d+\/edit$/.test(pathname)) {
    return {
      trail: ["Master Data", "Metode Pembayaran", "Edit Metode Pembayaran"],
      title: "Edit Metode Pembayaran | Seadoo Safari Samosir",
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

  useEffect(() => {
    document.title = pageInfo.title
  }, [pageInfo.title])

  useEffect(() => {
    const requiredPermission = routePermissions[pathname]
    const token = getToken()
    const sessionUser = getSessionUser()

    if (!token || !sessionUser) {
      router.replace("/login")
      return
    }

    if (requiredPermission && !hasPermission(sessionUser, requiredPermission)) {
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
              hasPermission(user, item.permission)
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
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/90 px-4 backdrop-blur md:px-6">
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
            <Button variant="outline" size="icon-sm" aria-label="Notifikasi">
              <Bell className="size-4" />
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

        <main className="flex-1 p-4 md:p-6 min-w-0 max-w-full">
          <div className="mx-auto w-full max-w-7xl">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

