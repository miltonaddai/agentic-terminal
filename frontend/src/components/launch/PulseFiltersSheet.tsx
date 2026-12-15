import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { Download, RotateCcw, Search, Share2, SlidersHorizontal, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PROTOCOLS, type Protocol, type Stage, type Token } from "@/lib/launch-sim"
import {
  PRESET_SLOTS,
  RANGE_FIELDS,
  SOCIAL_FIELDS,
  STAGES,
  countActive,
  emptyFilter,
  encodeShare,
  exportFilterSet,
  importFilterSet,
  invalidRanges,
  matchesFilter,
  usePulseFilters,
  type ColumnFilter,
  type FilterCategory,
  type FilterSet,
  type PresetSlot,
  type Range,
  type RangeField,
} from "@/lib/pulse-filters"
import { cn } from "@/lib/utils"

const CATEGORIES: { id: FilterCategory; label: string }[] = [
  { id: "protocols", label: "Protocols" },
  { id: "audit", label: "Audit" },
  { id: "metrics", label: "$ Metrics" },
  { id: "socials", label: "Socials" },
]

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const field = "h-8 w-full min-w-0 border border-border bg-surface px-2 text-meta text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary"
const sectionLabel = "mb-1.5 block text-label font-medium text-foreground"

/* ---------------- small inputs ---------------- */

/** Number box that keeps what is typed ("1." / "") and reports a parsed number or undefined. */
function NumBox({ value, onChange, placeholder, invalid, label }: { value?: number; onChange: (v?: number) => void; placeholder: string; invalid?: boolean; label: string }) {
  const [text, setText] = useState(value === undefined ? "" : String(value))
  useEffect(() => {
    // Follow outside changes (reset, import, slot switch) without fighting the user's typing.
    const typed = text.trim() === "" ? undefined : parseFloat(text)
    const same = typed === value || (typed !== undefined && Number.isNaN(typed) && value === undefined)
    if (!same) setText(value === undefined ? "" : String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <input
      value={text}
      inputMode="decimal"
      placeholder={placeholder}
      aria-label={label}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        const t = e.target.value.replace(/[^0-9.\-]/g, "")
        setText(t)
        const n = parseFloat(t)
        onChange(t.trim() === "" || !Number.isFinite(n) ? undefined : n)
      }}
      className={cn(field, invalid && "border-negative focus-visible:border-negative")}
    />
  )
}

function RangeRow({ f, value, onChange, invalid }: { f: RangeField; value?: Range; onChange: (r: Range) => void; invalid: boolean }) {
  return (
    <div className="border-b border-border/50 py-2.5 last:border-b-0">
      <span className={sectionLabel}>{f.label}</span>
      <div className="grid grid-cols-2 gap-3">
        <NumBox label={`${f.label} minimum`} placeholder="Min" value={value?.min} invalid={invalid} onChange={(min) => onChange({ ...value, min })} />
        <NumBox label={`${f.label} maximum`} placeholder="Max" value={value?.max} invalid={invalid} onChange={(max) => onChange({ ...value, max })} />
      </div>
      {invalid && <p className="mt-1 text-label text-negative">Min is above max.</p>}
    </div>
  )
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 border-b border-border/50 py-2.5 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="block text-meta text-foreground">{label}</span>
        {hint && <span className="block text-label text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  )
}

function KeywordBox({ label, words, onChange, tone }: { label: string; words: string[]; onChange: (w: string[]) => void; tone: "pos" | "neg" }) {
  const [text, setText] = useState("")
  const add = () => {
    const w = text.trim().slice(0, 40)
    if (w && !words.some((x) => x.toLowerCase() === w.toLowerCase()) && words.length < 20) onChange([...words, w])
    setText("")
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      add()
    } else if (e.key === "Backspace" && !text && words.length) onChange(words.slice(0, -1))
  }
  return (
    <div className="min-w-0">
      <span className={sectionLabel}>{label}</span>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} onBlur={add} placeholder="Type a keyword, press Enter" aria-label={label} className={field} />
      {words.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {words.map((w) => (
            <span key={w} className={cn("inline-flex items-center gap-1 border px-1.5 text-label", tone === "pos" ? "border-positive/60 text-positive" : "border-negative/60 text-negative")}>
              {w}
              <button onClick={() => onChange(words.filter((x) => x !== w))} className="cursor-pointer opacity-70 hover:opacity-100" aria-label={`Remove ${w}`}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-primary [&_svg]:size-4">
      {children}
    </button>
  )
}

/* ---------------- the sheet ---------------- */

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialStage: Stage
  tokens: Token[]
  /** A filter set arriving from a share link: loaded into the draft for review, not applied. */
  incoming?: FilterSet | null
}

export function PulseFiltersSheet({ open, onOpenChange, initialStage, tokens, incoming }: Props) {
  const store = usePulseFilters()
  const [slot, setSlot] = useState<PresetSlot>(store.active)
  const [drafts, setDrafts] = useState<FilterSet[]>(() => clone(store.slots))
  const [stage, setStage] = useState<Stage>(initialStage)
  const [category, setCategory] = useState<FilterCategory>("metrics")
  const [query, setQuery] = useState("")
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "err" } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Fresh drafts from the saved presets every time the sheet opens.
  useEffect(() => {
    if (!open) return
    const d = clone(store.slots)
    if (incoming) d[store.active] = clone(incoming)
    setDrafts(d)
    setSlot(store.active)
    setStage(initialStage)
    setQuery("")
    setNotice(incoming ? { text: "Shared filters loaded into this preset. Review, then apply.", tone: "ok" } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const draft = drafts[slot]
  const current = draft[stage]
  const bad = invalidRanges(current)
  const anyInvalid = STAGES.some((s) => invalidRanges(draft[s.stage]).length > 0)
  const dirty = JSON.stringify(draft) !== JSON.stringify(store.slots[slot]) || slot !== store.active

  const updateFilter = (fn: (f: ColumnFilter) => ColumnFilter) =>
    setDrafts((ds) => ds.map((d, i) => (i === slot ? { ...d, [stage]: fn(d[stage]) } : d)))
  const setRange = (id: string, r: Range) =>
    updateFilter((f) => {
      const ranges = { ...f.ranges }
      if (r.min === undefined && r.max === undefined) delete ranges[id]
      else ranges[id] = r
      return { ...f, ranges }
    })
  const toggleProtocol = (p: Protocol, on: boolean) =>
    updateFilter((f) => ({ ...f, protocols: on ? [...f.protocols, p] : f.protocols.filter((x) => x !== p) }))

  const stageTokens = useMemo(() => tokens.filter((t) => t.stage === stage), [tokens, stage])
  const matching = useMemo(() => {
    const now = Date.now()
    return stageTokens.filter((t) => matchesFilter(t, current, now)).length
  }, [stageTokens, current])

  const flash = (text: string, tone: "ok" | "err" = "ok") => setNotice({ text, tone })

  const exportFile = () => {
    const blob = new Blob([exportFilterSet(draft)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement("a"), { href: url, download: `pulse-filters-preset-${slot + 1}.json` })
    a.click()
    URL.revokeObjectURL(url)
    flash(`Preset ${slot + 1} exported.`)
  }
  const importFile = async (file?: File) => {
    if (!file) return
    try {
      if (file.size > 64_000) throw new Error("too large")
      const set = importFilterSet(await file.text())
      setDrafts((ds) => ds.map((d, i) => (i === slot ? set : d)))
      flash(`Imported into preset ${slot + 1}. Apply to save.`)
    } catch {
      flash("That file is not a filter export.", "err")
    }
  }
  const share = async () => {
    const url = `${location.origin}/launches?filters=${encodeShare(draft)}`
    try {
      await navigator.clipboard.writeText(url)
      flash("Share link copied.")
    } catch {
      flash("Could not copy the link.", "err")
    }
  }
  const copyToAll = () => {
    setDrafts((ds) => ds.map((d, i) => (i === slot ? { new: clone(current), final: clone(current), migrated: clone(current) } : d)))
    flash(`${STAGES.find((s) => s.stage === stage)!.title} filters copied to all columns.`)
  }
  const apply = () => {
    store.save(slot, draft)
    onOpenChange(false)
  }

  const q = query.trim().toLowerCase()
  const show = (cat: FilterCategory, label: string) => (q ? label.toLowerCase().includes(q) : category === cat)
  const rangeRows = RANGE_FIELDS.filter((f) => show(f.category, f.label))
  const protocolRows = PROTOCOLS.filter((p) => show("protocols", p))
  const socialRows = SOCIAL_FIELDS.filter((s) => show("socials", s.label))
  const showDexPaid = show("audit", "DEX paid")
  const nothing = !rangeRows.length && !protocolRows.length && !socialRows.length && !showDexPaid
  const perCategory = (cat: FilterCategory) =>
    cat === "protocols"
      ? current.protocols.length
      : cat === "socials"
        ? Object.values(current.socials).filter(Boolean).length
        : RANGE_FIELDS.filter((f) => f.category === cat && current.ranges[f.id]).length + (cat === "audit" && current.dexPaid ? 1 : 0)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-full gap-0 p-0 sm:max-w-md">
        {/* Header: title, preset slots, import / export / share */}
        <div className="flex items-center gap-2 border-b border-border py-2 pr-10 pl-3">
          <SlidersHorizontal className="size-4 text-primary" />
          <SheetTitle className="mr-auto whitespace-nowrap tracking-[0.12em] sm:tracking-[0.2em]">Pulse Filters</SheetTitle>
          <div className="flex items-center gap-1" role="group" aria-label="Filter presets">
            {PRESET_SLOTS.map((s) => {
              const used = STAGES.some((st) => countActive(drafts[s][st.stage]) > 0)
              return (
                <button
                  key={s}
                  onClick={() => setSlot(s)}
                  aria-pressed={slot === s}
                  title={`Preset ${s + 1}${store.active === s ? " (in use)" : ""}`}
                  className={cn(
                    "relative flex size-6 cursor-pointer items-center justify-center border text-label tabular-nums transition-colors",
                    slot === s ? "border-primary bg-primary text-primary-foreground" : "border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary"
                  )}
                >
                  {s + 1}
                  {used && <span className={cn("absolute -top-0.5 -right-0.5 size-1.5", slot === s ? "bg-foreground" : "bg-primary")} />}
                </button>
              )
            })}
          </div>
          <span className="h-5 w-px bg-border" />
          <IconBtn label="Import filters from a file" onClick={() => fileRef.current?.click()}><Upload /></IconBtn>
          <IconBtn label="Export filters to a file" onClick={exportFile}><Download /></IconBtn>
          <IconBtn label="Copy a share link" onClick={share}><Share2 /></IconBtn>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = "" }} />
        </div>
        <SheetDescription className="sr-only">Filters decide which launches each column shows and which ones sniper agents may auto-buy.</SheetDescription>

        {/* Column tabs + reset */}
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Tabs value={stage} onValueChange={(v) => setStage(v as Stage)} className="min-w-0 flex-1">
            <TabsList className="w-full">
              {STAGES.map((s) => {
                const n = countActive(draft[s.stage])
                return (
                  <TabsTrigger key={s.stage} value={s.stage} className="flex-1 px-1.5">
                    {s.title}
                    {n > 0 && <span className="tabular-nums opacity-70">{n}</span>}
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>
          <IconBtn label="Reset this column's filters" onClick={() => updateFilter(() => emptyFilter())}><RotateCcw /></IconBtn>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Keywords */}
          <div className="m-3 grid grid-cols-1 gap-3 border border-border p-3 min-[420px]:grid-cols-2">
            <KeywordBox label="Search Keywords" tone="pos" words={current.include} onChange={(include) => updateFilter((f) => ({ ...f, include }))} />
            <KeywordBox label="Exclude Keywords" tone="neg" words={current.exclude} onChange={(exclude) => updateFilter((f) => ({ ...f, exclude }))} />
          </div>

          {/* Field search + categories */}
          <div className="sticky top-0 z-10 space-y-2 border-b border-border bg-panel px-3 pb-2">
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search filters..." aria-label="Search filters" className={cn(field, "pr-7")} />
            </label>
            {!q && (
              <Tabs value={category} onValueChange={(v) => setCategory(v as FilterCategory)}>
                <TabsList className="w-full">
                  {CATEGORIES.map((c) => (
                    <TabsTrigger key={c.id} value={c.id} className="flex-1 px-1">
                      {c.label}
                      {perCategory(c.id) > 0 && <span className="tabular-nums opacity-70">{perCategory(c.id)}</span>}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            )}
          </div>

          <div className="px-3 pb-3">
            {nothing && <p className="py-6 text-center text-meta text-muted-foreground">No filter matches “{query}”.</p>}

            {protocolRows.length > 0 && (
              <div>
                {!q && <p className="pt-2.5 text-label text-muted-foreground">None selected means every protocol.</p>}
                {protocolRows.map((p) => (
                  <ToggleRow key={p} label={p} checked={current.protocols.includes(p)} onChange={(on) => toggleProtocol(p, on)} />
                ))}
              </div>
            )}

            {showDexPaid && (
              <ToggleRow label="DEX paid" hint="Token has a paid DEX listing" checked={current.dexPaid} onChange={(dexPaid) => updateFilter((f) => ({ ...f, dexPaid }))} />
            )}

            {rangeRows.map((f) => (
              <RangeRow key={`${slot}-${stage}-${f.id}`} f={f} value={current.ranges[f.id]} invalid={bad.includes(f.id)} onChange={(r) => setRange(f.id, r)} />
            ))}

            {socialRows.map((s) => (
              <ToggleRow
                key={s.id}
                label={s.label}
                checked={!!current.socials[s.id]}
                onChange={(on) => updateFilter((f) => ({ ...f, socials: { ...f.socials, [s.id]: on || undefined } }))}
              />
            ))}
          </div>
        </div>

        {/* Footer: live match count, notices, apply */}
        <div className="space-y-2 border-t border-border p-3">
          {notice && <p className={cn("text-label", notice.tone === "ok" ? "text-positive" : "text-negative")} role="status">{notice.text}</p>}
          <div className="flex items-center gap-2">
            <p className="mr-auto text-label text-muted-foreground">
              <span className="font-bold tabular-nums text-foreground">{matching}</span> of {stageTokens.length} {STAGES.find((s) => s.stage === stage)!.title.toLowerCase()} match now
            </p>
            <Button variant="outline" size="sm" onClick={copyToAll} title="Use these filters for every column">copy to all</Button>
            <Button size="sm" onClick={apply} disabled={anyInvalid || !dirty}>apply preset {slot + 1}</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
