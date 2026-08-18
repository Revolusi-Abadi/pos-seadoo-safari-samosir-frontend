"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Bell,
  Buildings,
  CalendarBlank,
  CreditCard,
  Gear,
  House,
  List,
  Pulse,
  SignOut,
  SquaresFour,
  Wallet,
  Waves,
  X,
} from "@phosphor-icons/react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useSessionUser } from "@/hooks/use-session-user"
import { clearSession, getSessionUser, getToken, type AuthUser } from "@/lib/api-client"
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

const menus = [
  { href: "/dashboard", label: "Dashboard", icon: SquaresFour, permission: "REPORT_VIEW" },
  { href: "/reservasi", label: "Reservasi", icon: CalendarBlank, permission: "BOOKING_VIEW" },
  { href: "/operasional", label: "Operasional", icon: Pulse, permission: "OPERATION_VIEW" },
  { href: "/jetski", label: "Jetski", icon: Waves, permission: "OPERATION_VIEW" },
  { href: "/pembayaran", label: "Pembayaran", icon: CreditCard, permission: "PAYMENT_VIEW" },
  { href: "/payment-method", label: "Metode Pembayaran", icon: Wallet, permission: "PAYMENT_VIEW" },
  { href: "/customers", label: "Pelanggan", icon: House, permission: "CUSTOMER_VIEW" },
  { href: "/users", label: "Pengguna", icon: Gear, permission: "USER_MANAGE" },
  { href: "/outlets", label: "Outlet", icon: Buildings, permission: "MASTER_MANAGE" },
  { href: "/reports", label: "Laporan", icon: Bell, permission: "REPORT_VIEW" },
] as const satisfies ReadonlyArray<{
  href: string
  label: string
  icon: typeof House
  permission: Permission
}>
const breadcrumbLabels: Record<string, string[]> = {
  "/dashboard": ["Dashboard"],
  "/reservasi": ["Reservasi & Penjadwalan"],
  "/operasional": ["Operasional"],
  "/jetski": ["Jetski"],
  "/jetski/create": ["Jetski", "Tambah Jetski"],
  "/pembayaran": ["Pembayaran"],
  "/payment-method": ["Metode Pembayaran"],
  "/customers": ["Pelanggan"],
  "/customers/create": ["Pelanggan", "Tambah Pelanggan"],
  "/users": ["Pengguna"],
  "/users/create": ["Pengguna", "Tambah Pengguna"],
  "/outlets": ["Outlet"],
  "/reports": ["Laporan"],
}

type AppShellProps = {
  children: React.ReactNode
}

type SidebarContentProps = {
  pathname: string
  user: AuthUser
  onNavigate?: () => void
  onLogout?: () => void
}

function SidebarContent({ pathname, user, onNavigate, onLogout }: SidebarContentProps) {
  return (
    <>
      <div className="border-b border-sidebar-border px-6 py-7">
        <div className="flex items-center gap-2 text-lg font-bold tracking-wide text-sidebar-foreground">
          <House weight="duotone" className="size-5" />
          Seadoo Safari
        </div>
        <p className="mt-2 text-xs uppercase tracking-wider text-sidebar-foreground/55">
          Sistem Manajemen Operasional
        </p>
      </div>
      <nav className="space-y-1 px-3 py-4">
        {menus.filter((menu) => hasPermission(user, menu.permission)).map((menu) => {
          const active = pathname === menu.href || (menu.href !== "/dashboard" && pathname.startsWith(menu.href + "/"))
          const Icon = menu.icon

          return (
            <Link
              key={menu.href}
              href={menu.href}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-orange-500/15 font-semibold text-orange-600 shadow-xs ring-1 ring-orange-500/20 dark:bg-orange-500/20 dark:text-orange-400 dark:ring-orange-500/30"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              {active && (
                <span className="absolute -left-1 top-2 bottom-2 w-1.5 rounded-r-full bg-orange-500 shadow-sm" />
              )}
              <Icon className={cn("size-4 shrink-0", active ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground")} weight={active ? "fill" : "regular"} />
              {menu.label}
            </Link>
          )
        })}
      </nav>
      <div className="mt-6 border-t border-sidebar-border px-3 py-4">
        <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <Gear className="size-4" />
          Pengaturan
        </button>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <SignOut className="size-4" />
          Keluar
        </button>
      </div>
    </>
  )
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const breadcrumbTrail = breadcrumbLabels[pathname] ?? ["Dashboard"]
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const user = useSessionUser()

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [mobileNavOpen])

  useEffect(() => {
    const requiredPermission = routePermissions[pathname]
    // Re-read live session state instead of the closured `user`, which is still
    // null on the very first mount before useSyncExternalStore resyncs from localStorage.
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
    <div className="min-h-svh bg-background">
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 lg:hidden",
          mobileNavOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-svh w-72 border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl transition-transform duration-200 lg:hidden",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Mobile Navigation"
      >
        <div className="flex items-center justify-end px-3 pt-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Tutup menu"
            onClick={() => setMobileNavOpen(false)}
          >
            <X className="size-4" />
          </Button>
        </div>
        <SidebarContent pathname={pathname} user={user} onNavigate={() => setMobileNavOpen(false)} onLogout={handleLogout} />
      </aside>

      <div className="flex min-h-svh flex-col lg:flex-row">
        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:block lg:h-svh">
          <SidebarContent pathname={pathname} user={user} onLogout={handleLogout} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="lg:hidden"
                  aria-label="Buka menu"
                  onClick={() => setMobileNavOpen(true)}
                >
                  <List className="size-4" />
                </Button>
                <p className="truncate text-sm text-muted-foreground">
                  Seadoo Safari
                  {breadcrumbTrail.map((segment, index) => (
                    <span key={segment}>
                      <span className="mx-1">/</span>
                      <span className={index === breadcrumbTrail.length - 1 ? "font-semibold text-foreground" : undefined}>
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
                <span className="text-sm font-medium text-foreground">{user.username}</span>
                <Badge variant="active" className="ml-2">
                  {user.role_name}
                </Badge>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
