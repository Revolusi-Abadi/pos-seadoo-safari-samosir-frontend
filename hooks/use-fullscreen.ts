"use client"

import { useCallback, useEffect, useState } from "react"

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)

  const checkFullscreen = useCallback(() => {
    if (typeof document === "undefined") return false
    return Boolean(
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
      (document as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement ||
      (document as unknown as { msFullscreenElement?: Element }).msFullscreenElement
    )
  }, [])

  useEffect(() => {
    setIsFullscreen(checkFullscreen())

    const handleFullscreenChange = () => {
      setIsFullscreen(checkFullscreen())
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange)
    document.addEventListener("mozfullscreenchange", handleFullscreenChange)
    document.addEventListener("MSFullscreenChange", handleFullscreenChange)

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange)
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange)
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange)
    }
  }, [checkFullscreen])

  const enterFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>
        mozRequestFullScreen?: () => Promise<void>
        msRequestFullscreen?: () => Promise<void>
      }

      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen()
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen()
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen()
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen()
      }
    } catch {
      // Browser might reject if no user gesture was present
    }
  }, [])

  const exitFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return
    try {
      const doc = document as Document & {
        webkitExitFullscreen?: () => Promise<void>
        mozCancelFullScreen?: () => Promise<void>
        msExitFullscreen?: () => Promise<void>
      }

      if (doc.exitFullscreen) {
        await doc.exitFullscreen()
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen()
      } else if (doc.mozCancelFullScreen) {
        await doc.mozCancelFullScreen()
      } else if (doc.msExitFullscreen) {
        await doc.msExitFullscreen()
      }
    } catch {
      // Ignored
    }
  }, [])

  const toggleFullscreen = useCallback(async () => {
    if (checkFullscreen()) {
      await exitFullscreen()
    } else {
      await enterFullscreen()
    }
  }, [checkFullscreen, enterFullscreen, exitFullscreen])

  return {
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  }
}
