import { useMemo, useState } from "react"
import { AnimatePresence } from "motion/react"
import { Search, SlidersHorizontal, Zap } from "lucide-react"
import { TokenCard, type BuyState } from "@/components/launch/TokenCard"
import type { Token } from "@/lib/launch-sim"
import { countActive, matchesFilter, type ColumnFilter } from "@/lib/pulse-filters"
import { cn } from "@/lib/utils"

const PRESETS = [
  { id: "P1", sol: 0.1 },
  { id: "P2", sol: 0.5 },
  { id: "P3", sol: 1 },
] as const

type Props = {
  title: string
  icon?: React.ReactNode
  tokens: Token[]
  filter: ColumnFilter
  onOpenFilters: () => void
  paused?: boolean
  className?: string
  buyStateFor: (token: Token, amount: number) => BuyState
  onBuy: (token: Token, amount: number) => void
}

export function PulseColumn({ title, icon, tokens, filter, onOpenFilters, paused, className, buyStateFor, onBuy }: Props) {
  const [query, setQuery] = useState("")
  const [amount, setAmount] = useState("0.1")
  const amountSol = Math.max(0, parseFloat(amount) || 0)
  const activeFilters = countActive(filter)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    return tokens.filter(
      (t) => (!q || t.ticker.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)) && matchesFilter(t, filter, now)
    )
  }, [tokens, query, filter])

  return (
    <section className={cn("flex min-h-0 min-w-0 flex-col border border-border bg-panel", className)}>
      <header className="shrink-0 space-y-2 border-b border-border px-2.5 py-2">
        <div className="flex items-center gap-2">
          <h2 className="truncate text-sm font-bold uppercase tracking-widest text-primary">{title}</h2>
          {icon}
          <span className="text-label tabular-nums text-muted-foreground">{visible.length}</span>
          {paused && <span className="text-label uppercase tracking-wider text-muted-foreground">· paused</span>}
          <button
            onClick={onOpenFilters}
            className={cn(
              "ml-auto flex h-7 cursor-pointer items-center gap-1 border px-1.5 text-label font-bold tabular-nums transition-colors hover:border-primary hover:text-primary",
              activeFilters ? "border-primary text-primary" : "border-border text-muted-foreground"
            )}
            aria-label={`${title} filters${activeFilters ? ` (${activeFilters} active)` : ""}`}
            title="Pulse filters"
          >
            <SlidersHorizontal className="size-3.5" />
            {activeFilters > 0 && activeFilters}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ticker or name"
              aria-label={`Search ${title}`}
              className="h-7 w-full border border-border bg-surface pr-2 pl-7 text-meta text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary"
            />
          </label>
          <label className="relative w-[4.5rem] shrink-0" title="Quick-buy amount (SOL)">
            <Zap className="pointer-events-none absolute top-1/2 left-1.5 size-3 -translate-y-1/2 text-primary" />
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="decimal"
              aria-label={`${title} quick-buy amount in SOL`}
              className="h-7 w-full border border-border bg-surface pr-1.5 pl-5 text-meta tabular-nums text-foreground outline-none focus-visible:border-primary"
            />
          </label>
          <div className="flex h-7 shrink-0 border border-border" role="group" aria-label="Quick-buy presets">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setAmount(String(p.sol))}
                title={`${p.sol} SOL`}
                className={cn(
                  "cursor-pointer border-r border-border px-1.5 text-label font-bold last:border-r-0 transition-colors",
                  amountSol === p.sol ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"
                )}
              >
                {p.id}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        {visible.length === 0 ? (
          <p className="p-4 text-center text-meta text-muted-foreground">
            No tokens match{activeFilters ? " your filters" : ""}.
            {activeFilters > 0 && (
              <button onClick={onOpenFilters} className="ml-1 cursor-pointer text-primary underline-offset-2 hover:underline">Edit filters</button>
            )}
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {visible.map((t) => (
              <TokenCard key={t.id} token={t} amount={amountSol} buyState={buyStateFor(t, amountSol)} onBuy={onBuy} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </section>
  )
}
