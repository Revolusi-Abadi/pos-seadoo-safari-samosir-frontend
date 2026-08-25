"use client"

import * as React from "react"
import { format } from "date-fns"
import { id as idLocale } from "date-fns/locale"
import { CalendarBlank, CaretDown, X } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface DatePickerProps {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  clearable?: boolean
  minDate?: Date
  maxDate?: Date
  formatString?: string
  locale?: typeof idLocale
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  disabled = false,
  className,
  clearable = false,
  minDate,
  maxDate,
  formatString = "d MMMM yyyy",
  locale = idLocale,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const handleSelect = (selectedDate: Date | undefined) => {
    onChange?.(selectedDate)
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            data-empty={!value}
            className={cn(
              "flex h-9 w-full min-w-0 items-center justify-between rounded-lg border border-input bg-background px-3 py-1.5 text-left text-xs font-medium shadow-xs transition-colors outline-hidden hover:border-orange-500/50 hover:bg-orange-500/5 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
              "data-[empty=true]:text-muted-foreground",
              className
            )}
          >
            <div className="flex items-center gap-2 truncate">
              <CalendarBlank className="size-4 shrink-0 text-orange-500" />
              <span className="truncate">
                {value ? (
                  format(value, formatString, { locale })
                ) : (
                  <span>{placeholder}</span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0 ml-2">
              {clearable && value && !disabled ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={handleClear}
                  className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3" />
                </span>
              ) : null}
              <CaretDown className="size-3.5 text-muted-foreground transition-transform duration-200 data-[state=open]:rotate-180" />
            </div>
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0 z-50 shadow-lg border-border" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={handleSelect}
          defaultMonth={value || new Date()}
          disabled={(date) => {
            if (minDate && date < minDate) return true
            if (maxDate && date > maxDate) return true
            return false
          }}
          locale={locale}
        />
      </PopoverContent>
    </Popover>
  )
}
