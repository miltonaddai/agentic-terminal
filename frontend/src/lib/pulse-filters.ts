/**
 * Pulse filters: the rules that decide which launches a column shows, and which launches a
 * sniper agent is allowed to auto-buy. One filter set holds a filter per column (stage); there
 * are three saved preset slots, persisted in localStorage and shared across the app.
 */
import { useSyncExternalStore } from "react"
import { PROTOCOLS, formatUsd, type Protocol, type Stage, type Token } from "@/lib/launch-sim"

export type Range = { min?: number; max?: number }

export type FilterCategory = "protocols" | "audit" | "metrics" | "socials"

type FieldUnit = "usd" | "pct" | "sol" | "count" | "min"

export type RangeField = {
  id: string
  label: string
  category: Exclude<FilterCategory, "protocols" | "socials">
  unit: FieldUnit
  get: (t: Token, now: number) => number
}

export const RANGE_FIELDS: RangeField[] = [
  // $ Metrics
  { id: "liquidity", label: "Liquidity ($)", category: "metrics", unit: "usd", get: (t) => t.liquidityUsd },
  { id: "volume", label: "Volume ($)", category: "metrics", unit: "usd", get: (t) => t.volUsd },
  { id: "netBuy", label: "Net Buy ($)", category: "metrics", unit: "usd", get: (t) => t.netBuyUsd },
  { id: "marketCap", label: "Market Cap ($)", category: "metrics", unit: "usd", get: (t) => t.mcUsd },
  { id: "viewers", label: "Active Viewers", category: "metrics", unit: "count", get: (t) => t.viewers },
  { id: "bonding", label: "B. curve %", category: "metrics", unit: "pct", get: (t) => t.bondingPct },
  { id: "fees", label: "Global Fees Paid (SOL)", category: "metrics", unit: "sol", get: (t) => t.feesSol },
  { id: "txns", label: "Txns", category: "metrics", unit: "count", get: (t) => t.buys + t.sells },
  { id: "buys", label: "Num Buys", category: "metrics", unit: "count", get: (t) => t.buys },
  { id: "sells", label: "Num Sells", category: "metrics", unit: "count", get: (t) => t.sells },
  // Audit
  { id: "age", label: "Age (minutes)", category: "audit", unit: "min", get: (t, now) => (now - t.createdAt) / 60_000 },
  { id: "holders", label: "Holders", category: "audit", unit: "count", get: (t) => t.holders },
  { id: "proTraders", label: "Pro Traders", category: "audit", unit: "count", get: (t) => t.proTraders },
  { id: "top10", label: "Top 10 Holders %", category: "audit", unit: "pct", get: (t) => t.top10Pct },
  { id: "dev", label: "Dev Holding %", category: "audit", unit: "pct", get: (t) => t.devPct },
  { id: "snipers", label: "Snipers %", category: "audit", unit: "pct", get: (t) => t.snipersPct },
  { id: "insiders", label: "Insiders %", category: "audit", unit: "pct", get: (t) => t.insidersPct },
  { id: "bundlers", label: "Bundlers %", category: "audit", unit: "pct", get: (t) => t.bundlersPct },
]

export const SOCIAL_FIELDS = [
  { id: "website", label: "Has website" },
  { id: "x", label: "Has X account" },
  { id: "telegram", label: "Has Telegram" },
  { id: "any", label: "At least one social" },
] as const
export type SocialId = (typeof SOCIAL_FIELDS)[number]["id"]

export type ColumnFilter = {
  include: string[]
  exclude: string[]
  /** Empty means every protocol. */
  protocols: Protocol[]
  ranges: Record<string, Range>
  socials: Partial<Record<SocialId, boolean>>
  dexPaid: boolean
}

export type FilterSet = Record<Stage, ColumnFilter>

export const STAGES: { stage: Stage; title: string }[] = [
  { stage: "new", title: "New Pairs" },
  { stage: "final", title: "Final Stretch" },
  { stage: "migrated", title: "Migrated" },
]

export const emptyFilter = (): ColumnFilter => ({ include: [], exclude: [], protocols: [], ranges: {}, socials: {}, dexPaid: false })
export const emptyFilterSet = (): FilterSet => ({ new: emptyFilter(), final: emptyFilter(), migrated: emptyFilter() })

/* ---------------- matching ---------------- */

const has = (v: number | undefined): v is number => typeof v === "number" && Number.isFinite(v)

export function matchesFilter(t: Token, f: ColumnFilter, now: number): boolean {
  const text = `${t.ticker} ${t.name}`.toLowerCase()
  if (f.include.length && !f.include.some((k) => text.includes(k.toLowerCase()))) return false
  if (f.exclude.some((k) => text.includes(k.toLowerCase()))) return false
  if (f.protocols.length && !f.protocols.includes(t.protocol)) return false
  if (f.dexPaid && !t.dexPaid) return false
  const s = t.socials
  if (f.socials.website && !s.website) return false
  if (f.socials.x && !s.x) return false
  if (f.socials.telegram && !s.telegram) return false
  if (f.socials.any && !(s.website || s.x || s.telegram)) return false
  for (const field of RANGE_FIELDS) {
    const r = f.ranges[field.id]
    if (!r || (!has(r.min) && !has(r.max))) continue
    const v = field.get(t, now)
    if (has(r.min) && v < r.min) return false
    if (has(r.max) && v > r.max) return false
  }
  return true
}

/* ---------------- describing (for the filter UI and agent configs) ---------------- */

function fmt(v: number, unit: FieldUnit) {
  if (unit === "usd") return formatUsd(v)
  if (unit === "pct") return `${v}%`
  if (unit === "sol") return `${v} SOL`
  if (unit === "min") return `${v}m`
  return v.toLocaleString()
}

/** One short line per active rule, e.g. "Market Cap ($) 5K–20K". */
export function describeFilter(f: ColumnFilter): string[] {
  const out: string[] = []
  if (f.include.length) out.push(`Name has ${f.include.map((k) => `"${k}"`).join(" or ")}`)
  if (f.exclude.length) out.push(`Name excludes ${f.exclude.map((k) => `"${k}"`).join(", ")}`)
  if (f.protocols.length) out.push(`Protocol: ${f.protocols.join(", ")}`)
  for (const field of RANGE_FIELDS) {
    const r = f.ranges[field.id]
    if (!r) continue
    const lo = has(r.min), hi = has(r.max)
    if (lo && hi) out.push(`${field.label} ${fmt(r.min!, field.unit)} – ${fmt(r.max!, field.unit)}`)
    else if (lo) out.push(`${field.label} ≥ ${fmt(r.min!, field.unit)}`)
    else if (hi) out.push(`${field.label} ≤ ${fmt(r.max!, field.unit)}`)
  }
  for (const s of SOCIAL_FIELDS) if (f.socials[s.id]) out.push(s.label)
  if (f.dexPaid) out.push("DEX paid")
  return out
}

export const countActive = (f: ColumnFilter) => describeFilter(f).length

/** A range is invalid when min is above max. */
export const invalidRanges = (f: ColumnFilter) =>
  RANGE_FIELDS.filter((field) => {
    const r = f.ranges[field.id]
    return r && has(r.min) && has(r.max) && r.min > r.max
  }).map((field) => field.id)

/* ---------------- (de)serialising: import, export, share links ---------------- */

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined)
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 40)).slice(0, 20) : [])

/** Rebuilds a filter from untrusted JSON, keeping only known fields of the right type. */
function sanitizeFilter(raw: unknown): ColumnFilter {
  const f = emptyFilter()
  if (!raw || typeof raw !== "object") return f
  const r = raw as Record<string, unknown>
  f.include = strings(r.include)
  f.exclude = strings(r.exclude)
  f.protocols = strings(r.protocols).filter((p): p is Protocol => (PROTOCOLS as readonly string[]).includes(p))
  const ranges = (r.ranges && typeof r.ranges === "object" ? r.ranges : {}) as Record<string, unknown>
  for (const field of RANGE_FIELDS) {
    const v = ranges[field.id] as Record<string, unknown> | undefined
    if (!v || typeof v !== "object") continue
    const range = { min: num(v.min), max: num(v.max) }
    if (has(range.min) || has(range.max)) f.ranges[field.id] = range
  }
  const socials = (r.socials && typeof r.socials === "object" ? r.socials : {}) as Record<string, unknown>
  for (const s of SOCIAL_FIELDS) if (socials[s.id] === true) f.socials[s.id] = true
  f.dexPaid = r.dexPaid === true
  return f
}

export function sanitizeFilterSet(raw: unknown): FilterSet {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  return { new: sanitizeFilter(r.new), final: sanitizeFilter(r.final), migrated: sanitizeFilter(r.migrated) }
}

export const FILTER_FILE_KIND = "agentic-terminal/pulse-filters"

export function exportFilterSet(set: FilterSet) {
  return JSON.stringify({ kind: FILTER_FILE_KIND, version: 1, filters: set }, null, 2)
}

/** Accepts an exported file or a bare filter set. Throws on anything that is not JSON. */
export function importFilterSet(text: string): FilterSet {
  const parsed = JSON.parse(text) as Record<string, unknown>
  return sanitizeFilterSet(parsed?.kind === FILTER_FILE_KIND ? parsed.filters : parsed)
}

export const encodeShare = (set: FilterSet) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(set)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

export function decodeShare(code: string): FilterSet | null {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/")
    return sanitizeFilterSet(JSON.parse(decodeURIComponent(escape(atob(b64)))))
  } catch {
    return null
  }
}

/* ---------------- preset store (3 slots, localStorage) ---------------- */

export const PRESET_SLOTS = [0, 1, 2] as const
export type PresetSlot = (typeof PRESET_SLOTS)[number]
type StoreState = { active: PresetSlot; slots: [FilterSet, FilterSet, FilterSet] }

const STORAGE_KEY = "agentic-terminal:pulse-filters"

function load(): StoreState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as { active?: unknown; slots?: unknown[] } | null
    if (raw && Array.isArray(raw.slots)) {
      const slots = PRESET_SLOTS.map((i) => sanitizeFilterSet(raw.slots![i])) as StoreState["slots"]
      const active = PRESET_SLOTS.includes(raw.active as PresetSlot) ? (raw.active as PresetSlot) : 0
      return { active, slots }
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return { active: 0, slots: [emptyFilterSet(), emptyFilterSet(), emptyFilterSet()] }
}

let state: StoreState = load()
const listeners = new Set<() => void>()

function set(next: StoreState) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or quota: keep the in-memory copy.
  }
  listeners.forEach((l) => l())
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = load()
      listeners.forEach((l) => l())
    }
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function usePulseFilters() {
  const s = useSyncExternalStore(subscribe, () => state)
  return {
    active: s.active,
    slots: s.slots,
    filters: s.slots[s.active],
    /** Saves a filter set into a slot and makes it the active one. */
    save: (slot: PresetSlot, filters: FilterSet) => {
      const slots = [...state.slots] as StoreState["slots"]
      slots[slot] = filters
      set({ active: slot, slots })
    },
    setActive: (slot: PresetSlot) => set({ ...state, active: slot }),
  }
}

/** Non-hook read, for code that runs outside React (e.g. agent configs). */
export const getPreset = (slot: PresetSlot) => state.slots[slot]
