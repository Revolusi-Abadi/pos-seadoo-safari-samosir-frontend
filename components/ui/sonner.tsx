"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckCircle, Info, WarningCircle, XCircle, SpinnerGap } from "@phosphor-icons/react"

const Toaster = ({ closeButton = true, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      closeButton={closeButton}
      icons={{
        success: (
          <CheckCircle className="size-4" weight="fill" />
        ),
        info: (
          <Info className="size-4" weight="fill" />
        ),
        warning: (
          <WarningCircle className="size-4" weight="fill" />
        ),
        error: (
          <XCircle className="size-4" weight="fill" />
        ),
        loading: (
          <SpinnerGap className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast group",
          closeButton: "!border-border !bg-background/90 !text-foreground hover:!bg-muted !transition-colors !cursor-pointer",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
