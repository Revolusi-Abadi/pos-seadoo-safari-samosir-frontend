"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Bell,
  CalendarBlank,
  CreditCard,
  Gear,
  House,
  Package,
  Pulse,
  SignOut,
  SquaresFour,
} from "@phosphor-icons/react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  { href: "/dashboard", label: "Dashboard", icon: SquaresFour },
  { href: "/reservasi", label: "Reservasi", icon: CalendarBlank },
  { href: "/operasional", label: "Operasional", icon: Pulse },
  { href: "/pembayaran", label: "Pembayaran", icon: CreditCard },
  { href: "/inventory-bbm", label: "Inventory & BBM", icon: Package },
]

type AppShellProps = {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()

  return (
    <div className="min-h-svh bg-background">
      <div className="flex min-h-svh flex-col lg:flex-row">
        <aside className="w-full border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-svh lg:w-64 lg:shrink-0">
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
            {menus.map((menu) => {
              const active = pathname === menu.href
              const Icon = menu.icon

              return (
                <Link
                  key={menu.href}
                  href={menu.href}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-primary/15 text-primary"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="size-4" weight={active ? "fill" : "regular"} />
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
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <SignOut className="size-4" />
              Keluar
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
            <div className="flex h-16 items-center justify-end gap-2 px-4 md:px-6">
              <ThemeToggle />
              <Button variant="outline" size="icon-sm" aria-label="Notifikasi">
                <Bell className="size-4" />
              </Button>
              <Avatar size="sm" className="bg-primary/15">
                <AvatarFallback className="bg-orange-500 font-semibold text-white">
                  A
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-foreground">Admin</span>
              <Badge className="ml-2 bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                Online
              </Badge>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
