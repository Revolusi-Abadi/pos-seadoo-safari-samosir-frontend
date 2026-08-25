"use client"

import React, { forwardRef, useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export interface RupiahInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value?: number | string | null
  onValueChange?: (value: number) => void
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  prefix?: string
  allowNegative?: boolean
  maxNumber?: number
  minNumber?: number
  quickPresets?: Array<{ label: string; value: number }>
}

/**
 * Format angka murni ke format ribuan Indonesia (contoh: 1500000 -> "1.500.000")
 */
function formatNumberToThousands(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === "") return ""
  const numStr = String(val).replace(/[^0-9-]/g, "")
  if (!numStr || numStr === "-") return numStr

  const isNeg = numStr.startsWith("-")
  const absStr = isNeg ? numStr.slice(1) : numStr

  // Format with thousand separator '.'
  const parts = absStr.replace(/^0+(?=\d)/, "") // remove leading zeroes unless single 0
  const formatted = parts.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return (isNeg ? "-" : "") + formatted
}

/**
 * Parse string berformat ribuan menjadi number murni
 */
function parseThousandsToNumber(str: string): number {
  if (!str) return 0
  const cleaned = str.replace(/[^0-9-]/g, "")
  const num = parseInt(cleaned, 10)
  return isNaN(num) ? 0 : num
}

export const RupiahInput = forwardRef<HTMLInputElement, RupiahInputProps>(
  (
    {
      className,
      value,
      onValueChange,
      onChange,
      prefix = "Rp",
      allowNegative = false,
      maxNumber,
      minNumber = 0,
      quickPresets,
      disabled,
      placeholder = "0",
      ...props
    },
    ref
  ) => {
    const [displayValue, setDisplayValue] = useState<string>(() =>
      formatNumberToThousands(value ?? "")
    )

    // Sinkronisasi saat value prop dari parent berubah
    useEffect(() => {
      const formatted = formatNumberToThousands(value ?? "")
      setDisplayValue(formatted)
    }, [value])

    function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
      let inputVal = e.target.value

      // Hapus prefix jika ada user ketik ulang
      if (prefix && inputVal.startsWith(prefix)) {
        inputVal = inputVal.slice(prefix.length)
      }

      // Filter hanya angka & minus jika diizinkan
      let sanitized = inputVal.replace(allowNegative ? /[^0-9-]/g : /[^0-9]/g, "")

      if (sanitized === "" || sanitized === "-") {
        setDisplayValue(sanitized)
        onValueChange?.(0)
        if (onChange) {
          e.target.value = sanitized
          onChange(e)
        }
        return
      }

      let numericVal = parseThousandsToNumber(sanitized)

      if (minNumber !== undefined && numericVal < minNumber && sanitized !== "-") {
        numericVal = minNumber
        sanitized = String(minNumber)
      }

      if (maxNumber !== undefined && numericVal > maxNumber) {
        numericVal = maxNumber
        sanitized = String(maxNumber)
      }

      const formatted = formatNumberToThousands(sanitized)
      setDisplayValue(formatted)
      onValueChange?.(numericVal)

      if (onChange) {
        e.target.value = String(numericVal)
        onChange(e)
      }
    }

    function handlePresetClick(presetVal: number) {
      if (disabled) return
      const formatted = formatNumberToThousands(presetVal)
      setDisplayValue(formatted)
      onValueChange?.(presetVal)

      if (onChange) {
        const syntheticEvent = {
          target: { value: String(presetVal) },
        } as React.ChangeEvent<HTMLInputElement>
        onChange(syntheticEvent)
      }
    }

    return (
      <div className="w-full space-y-1.5">
        <div className="relative flex items-center">
          {prefix ? (
            <span
              className={cn(
                "pointer-events-none absolute left-2.5 select-none font-mono text-xs font-bold text-muted-foreground transition-colors",
                displayValue && "text-foreground/80"
              )}
            >
              {prefix}
            </span>
          ) : null}

          <input
            ref={ref}
            type="text"
            inputMode="numeric"
            value={displayValue}
            onChange={handleInputChange}
            disabled={disabled}
            placeholder={placeholder}
            className={cn(
              "flex h-9 w-full rounded-lg border border-input bg-background font-mono text-xs font-semibold tracking-tight shadow-xs transition-colors placeholder:font-sans placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
              prefix ? "pl-8 pr-3" : "px-3",
              className
            )}
            {...props}
          />
        </div>

        {quickPresets && quickPresets.length > 0 && !disabled ? (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {quickPresets.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetClick(preset.value)}
                className="inline-flex items-center rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-orange-500/10 hover:text-orange-600 hover:border-orange-500/30 dark:hover:text-orange-400"
              >
                {preset.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    )
  }
)

RupiahInput.displayName = "RupiahInput"
