"use client"

import React from "react"
import { cn } from "@/lib/utils"
import {
  FORM_LABEL_ROW_CLASS,
  FORM_LABEL_TEXT_CLASS,
  FORM_LABEL_HINT_CLASS,
} from "@/lib/form-tokens"

export interface FormFieldWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode
  hint?: React.ReactNode
  required?: boolean
  error?: string
  children: React.ReactNode
}

/**
 * Komponen pembungkus input form standar.
 * Menjamin wadah label memiliki tinggi dan posisi vertikal yang presisi (100% sejajar).
 */
export function FormFieldWrapper({
  label,
  hint,
  required = false,
  error,
  children,
  className,
  ...props
}: FormFieldWrapperProps) {
  return (
    <div className={cn("w-full space-y-0", className)} {...props}>
      {label || hint ? (
        <div className={FORM_LABEL_ROW_CLASS}>
          {label ? (
            <label className={FORM_LABEL_TEXT_CLASS}>
              {label}
              {required ? <span className="text-rose-500 ml-1">*</span> : null}
            </label>
          ) : (
            <div />
          )}
          {hint ? <span className={FORM_LABEL_HINT_CLASS}>{hint}</span> : null}
        </div>
      ) : null}

      <div>{children}</div>

      {error ? (
        <p className="mt-1 text-[11px] font-medium text-rose-500">{error}</p>
      ) : null}
    </div>
  )
}
