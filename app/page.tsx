"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Waves } from "@phosphor-icons/react"

import { getSessionUser, getToken } from "@/lib/api-client"
import { getDefaultRoute } from "@/lib/rbac"

export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    const token = getToken()
    const sessionUser = getSessionUser()

    if (token && sessionUser) {
      const targetRoute = getDefaultRoute(sessionUser) || "/dashboard"
      router.replace(targetRoute)
    } else {
      router.replace("/login")
    }
  }, [router])

  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg animate-pulse">
          <Waves className="size-6" weight="fill" />
        </div>
        <p className="text-xs font-medium text-muted-foreground">Mengarahkan ke halaman kerja...</p>
      </div>
    </div>
  )
}
