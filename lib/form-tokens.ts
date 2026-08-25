/**
 * Design Tokens & Standarisasi Ukuran Form Field
 * POS Sea-Doo Safari Samosir Design System
 */

export const FORM_FIELD_SIZES = {
  // Ukuran default untuk form utama (36px)
  default: {
    height: "h-9",
    radius: "rounded-lg",
    padding: "px-3 py-1.5",
    text: "text-xs font-medium",
  },
  // Ukuran compact untuk repeater / sub-tabel (32px)
  compact: {
    height: "h-8",
    radius: "rounded-md",
    padding: "px-2.5 py-1",
    text: "text-xs font-medium",
  },
} as const

/**
 * Token kelas CSS standar untuk elemen Input / Trigger
 */
export const FORM_INPUT_BASE_CLASS =
  "flex h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium shadow-xs transition-colors outline-hidden placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"

/**
 * Token kelas CSS standar untuk wadah label form agar selalu sejajar vertikal
 */
export const FORM_LABEL_ROW_CLASS =
  "flex min-h-[20px] items-center justify-between gap-2 mb-1.5"

/**
 * Token kelas CSS standar untuk teks label form
 */
export const FORM_LABEL_TEXT_CLASS =
  "text-xs font-semibold text-muted-foreground select-none"

/**
 * Token kelas CSS standar untuk sub-label / catatan kecil di sebelah kanan label
 */
export const FORM_LABEL_HINT_CLASS =
  "text-[11px] text-muted-foreground italic select-none"
