import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Register the custom type-scale sizes from index.css so tailwind-merge treats
// them as font sizes, not colors (otherwise e.g. `text-meta` would drop `text-primary`).
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["tiny", "label", "meta"] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Median of a list of numbers (0 for an empty list). */
export function median(values: number[]) {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function fmtPct(v: number, digits = 1) {
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`
}

export function fmtNum(v: number, digits = 0) {
  return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function fmtCompact(v: number) {
  return Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v)
}
