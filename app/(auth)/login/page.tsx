"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useEffect, useState } from "react"
import {
  ArrowRight,
  LockSimple,
  User,
  Waves,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, getSessionUser, getToken, login, setSession } from "@/lib/api-client"
import { useFullscreen } from "@/hooks/use-fullscreen"
import { getDefaultRoute } from "@/lib/rbac"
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
  const { enterFullscreen } = useFullscreen()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    document.title = "Masuk / Login | Seadoo Safari Samosir"

    // Periksa apakah user sudah memiliki JWT token yang valid dan belum expired
    const token = getToken()
    const sessionUser = getSessionUser()

    if (token && sessionUser) {
      const targetRoute = getDefaultRoute(sessionUser) || "/dashboard"
      router.replace(targetRoute)
      return
    }

    setIsCheckingAuth(false)
  }, [router])

  // Aktivasi Fullscreen otomatis pada interaksi/klik pertama di halaman login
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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    // User gesture: trigger fullscreen when entering POS
    enterFullscreen()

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
      const sessionUser = getSessionUser()
      const targetRoute = getDefaultRoute(sessionUser) || "/dashboard"
      router.push(targetRoute)
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Gagal terhubung ke server.")
      setIsSubmitting(false)
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg animate-pulse">
            <Waves className="size-6" weight="fill" />
          </div>
          <p className="text-xs font-medium text-muted-foreground">Memeriksa status sesi login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-svh overflow-hidden text-foreground flex flex-col justify-between transition-colors duration-500">
      {/* Background Image Jetski dengan Adaptive Dynamic Overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <Image
          src="/images/login-bg.jpg"
          alt="Seadoo Jetski Lake Toba Background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center scale-105"
        />

        {/* Dynamic Theme Overlay:
            - Mode Terang (Light): Nuansa memutih lembut/segar (white overlay + subtle backdrop blur)
            - Mode Gelap (Dark): Nuansa menghitam elegan/sinematik (black/navy gradient)
        */}
        <div className="absolute inset-0 bg-linear-to-b from-white/75 via-white/55 to-white/85 dark:from-black/75 dark:via-slate-950/60 dark:to-black/90 transition-colors duration-500" />
        <div className="absolute inset-0 bg-amber-50/15 dark:bg-orange-950/20 backdrop-blur-[1.5px] transition-colors duration-500" />
      </div>

      {/* Header Bar: Logo & Theme Toggle */}
      <header className="relative z-50 flex items-center justify-between px-6 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg backdrop-blur-md">
            <Waves className="size-5" weight="fill" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-foreground uppercase">
              Seadoo Safari
            </p>
            <p className="text-xs text-muted-foreground">Control Room & Management</p>
          </div>
        </div>

        <div>
          <ThemeToggle />
        </div>
      </header>

      {/* Centered Login Card with Adaptive Glassmorphism & High Contrast */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border border-slate-200/80 dark:border-white/15 bg-white/85 dark:bg-card/90 shadow-2xl backdrop-blur-2xl transition-all duration-300">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-orange-600 dark:text-orange-500 uppercase">
                LOGIN OPERATOR
              </p>
              <h2 className="mt-2 text-2xl font-bold text-foreground tracking-tight">
                Masuk ke Panel Admin
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Masukkan kredensial akun Anda untuk mengakses sistem backoffice.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground" htmlFor="username">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400 z-10" weight="bold" />
                  <Input
                    id="username"
                    name="username"
                    autoComplete="username"
                    placeholder="Masukkan username"
                    className={cn(
                      "h-11 border-border bg-white/90 dark:bg-background/80 pl-10 text-foreground placeholder:text-muted-foreground",
                      "focus-visible:border-orange-500 focus-visible:ring-orange-500/30 backdrop-blur-sm shadow-xs"
                    )}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <LockSimple className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400 z-10" weight="bold" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    className={cn(
                      "h-11 border-border bg-white/90 dark:bg-background/80 pl-10 text-foreground placeholder:text-muted-foreground",
                      "focus-visible:border-orange-500 focus-visible:ring-orange-500/30 backdrop-blur-sm shadow-xs"
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="size-4 rounded border-border bg-background text-orange-500 focus:ring-orange-500 accent-orange-500"
                  />
                  Ingat sesi ini
                </label>
                <Link href="#" className="text-orange-600 dark:text-orange-400 font-medium transition hover:underline">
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
                className="h-11 w-full justify-between bg-orange-500 text-white hover:bg-orange-600 font-semibold shadow-lg shadow-orange-500/25 transition-all"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Spinner className="size-4" /> Memproses...
                  </span>
                ) : (
                  <span>Masuk ke Dashboard</span>
                )}
                <ArrowRight className="size-4" weight="bold" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground transition-colors duration-500">
        © 2026 Seadoo Safari Samosir. All rights reserved.
      </footer>
    </div>
  )
}
