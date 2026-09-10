import type { Metadata } from "next"
import { Chivo_Mono, Outfit, Plus_Jakarta_Sans } from "next/font/google"

import "./globals.css"
import { QueryProvider } from "@/components/query-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: {
    template: "%s | Seadoo Safari Samosir",
    default: "POS Seadoo Safari Samosir - Sistem Operasional & Kasir",
  },
  description: "Sistem Point of Sales dan Manajemen Operasional Rental Jetski Seadoo Safari Samosir",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "POS Seadoo",
  },
}

const outfitHeading = Outfit({
  subsets: ["latin"],
  variable: "--font-heading",
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
})

const chivoMono = Chivo_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        chivoMono.variable,
        "font-sans",
        plusJakartaSans.variable,
        outfitHeading.variable
      )}
    >
      <body>
        <QueryProvider>
          <ThemeProvider>
            <TooltipProvider>
              {children}
              <Toaster richColors position="top-right" />
            </TooltipProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
