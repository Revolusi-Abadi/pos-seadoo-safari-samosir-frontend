"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useState } from "react"
import {
  ArrowRight,
  CheckCircle,
  LockSimple,
  SignIn,
  User,
  Waves,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, login, setSession } from "@/lib/api-client"
import { cn } from "@/lib/utils"

function ThemeToggleSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-8 animate-pulse rounded-[min(var(--radius-md),10px)] border border-border bg-muted"
    />
  )
}

const ThemeToggle = dynamic(
  () => import("@/components/theme-toggle").then((module) => module.ThemeToggle),
  { ssr: false, loading: () => <ThemeToggleSkeleton /> }
)

export default function LoginPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const username = String(formData.get("username") ?? "").trim()
    const password = String(formData.get("password") ?? "").trim()

    if (!username || !password) {
      setFormError("Isi username dan password terlebih dahulu.")
      setIsSubmitting(false)
      return
    }

    try {
      const result = await login(username, password)
      setSession(result.token, result.outlet_id)
      router.push("/dashboard")
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Gagal terhubung ke server.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-svh overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-1/3 -right-20 size-72 rounded-full bg-foreground/5 blur-3xl dark:bg-primary/10" />
      </div>

      <div className="relative mx-auto grid min-h-svh max-w-7xl lg:grid-cols-[1.15fr_0.85fr]">
        <section className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-sm">
                <Waves className="size-5" weight="fill" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                  Seadoo Safari
                </p>
                <p className="text-xs text-muted-foreground">Control room operations</p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <div className="max-w-xl py-10 lg:py-0">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <CheckCircle className="size-4 text-emerald-500" /> Terhubung ke REST API
            </p>
            <h1 className="font-heading text-4xl leading-tight font-semibold text-foreground sm:text-5xl lg:text-6xl">
              Masuk ke sistem operasional Seadoo Safari.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              Kelola reservasi, operasional, pembayaran, dan inventory dari satu dashboard yang konsisten di desktop maupun mobile.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
                <p className="text-xs text-muted-foreground">Akses cepat</p>
                <p className="mt-1 font-semibold text-foreground">Dashboard</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
                <p className="text-xs text-muted-foreground">Responsif</p>
                <p className="mt-1 font-semibold text-foreground">Mobile ready</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
                <p className="text-xs text-muted-foreground">Live mode</p>
                <p className="mt-1 font-semibold text-foreground">Via REST API</p>
              </div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground">
            © 2026 Seadoo Safari. Demo interface untuk backoffice internal.
          </div>
        </section>

        <section className="flex items-center justify-center px-6 pb-10 pt-0 sm:px-10 lg:px-14 lg:py-10">
          <Card className="w-full max-w-md border border-border bg-card shadow-2xl backdrop-blur-xl">
            <CardContent className="space-y-6 p-6 sm:p-8">
              <div>
                <p className="text-sm font-semibold tracking-[0.18em] text-orange-500 uppercase">
                  Login operator
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-foreground">
                  Masuk ke panel admin
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Gunakan kredensial demo untuk mengakses halaman backoffice.
                </p>
              </div>

              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="username">
                    Username
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="username"
                      name="username"
                      autoComplete="username"
                      placeholder="admin"
                      className={cn(
                        "h-11 border-border bg-background pl-10 text-foreground placeholder:text-muted-foreground",
                        "focus-visible:border-orange-500 focus-visible:ring-orange-500/30 dark:bg-card"
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="password">
                    Password
                  </label>
                  <div className="relative">
                    <LockSimple className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className={cn(
                        "h-11 border-border bg-background pl-10 text-foreground placeholder:text-muted-foreground",
                        "focus-visible:border-orange-500 focus-visible:ring-orange-500/30 dark:bg-card"
                      )}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="size-4 rounded border-border bg-background text-orange-500 focus:ring-orange-500"
                    />
                    Ingat sesi ini
                  </label>
                  <Link href="#" className="text-orange-500 transition hover:text-orange-600">
                    Lupa password?
                  </Link>
                </div>

                {formError ? (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
                    {formError}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  className="h-11 w-full justify-between bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Spinner className="size-4" /> Memproses...
                    </span>
                  ) : (
                    <span>Masuk ke Dashboard</span>
                  )}
                  <ArrowRight className="size-4" />
                </Button>
              </form>

              <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-muted-foreground shadow-sm">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <SignIn className="size-4 text-emerald-500" />
                  Kredensial demo
                </div>
                <p className="mt-2 leading-6">
                  Username: <span className="font-semibold text-foreground">superadmin</span>. Form ini mengirim request ke backend Golang lokal.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
