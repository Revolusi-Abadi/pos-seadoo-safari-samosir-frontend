"use client"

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
import { ThemeToggle } from "@/components/theme-toggle"
import { cn } from "@/lib/utils"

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
    <div className="min-h-svh bg-slate-100/60 dark:bg-slate-950">
      <div className="flex min-h-svh flex-col lg:flex-row">
        <aside className="w-full bg-slate-900 text-slate-200 lg:sticky lg:top-0 lg:h-svh lg:w-64 lg:shrink-0">
          <div className="border-b border-white/10 px-6 py-7">
            <div className="flex items-center gap-2 text-lg font-bold tracking-wide text-white">
              <House weight="duotone" className="size-5" />
              Seadoo Safari
            </div>
            <p className="mt-2 text-xs uppercase tracking-wider text-slate-400">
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
                      ? "bg-orange-500/15 text-orange-400"
                      : "text-slate-300 hover:bg-white/5"
                  )}
                >
                  <Icon className="size-4" weight={active ? "fill" : "regular"} />
                  {menu.label}
                </Link>
              )
            })}
          </nav>
          <div className="mt-6 border-t border-white/10 px-3 py-4">
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5">
              <Gear className="size-4" />
              Pengaturan
            </button>
            <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5">
              <SignOut className="size-4" />
              Keluar
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
            <div className="flex h-16 items-center justify-end gap-2 px-4 md:px-6">
              <ThemeToggle />
              <Button variant="outline" size="icon-sm" aria-label="Notifikasi">
                <Bell className="size-4" />
              </Button>
              <Avatar size="sm" className="bg-orange-100 dark:bg-orange-950/40">
                <AvatarFallback className="bg-orange-500 font-semibold text-white">
                  A
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Admin</span>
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
