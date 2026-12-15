import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useWallet } from "@solana/wallet-adapter-react"
import { Pause, Play, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/terminal/Panel"
import { PulseColumn } from "@/components/launch/PulseColumn"
import { PulseFiltersSheet } from "@/components/launch/PulseFiltersSheet"
import type { BuyState } from "@/components/launch/TokenCard"
import { WalletDialog } from "@/components/wallet/WalletButton"
import { seedTokens, step, type Stage, type Token } from "@/lib/launch-sim"
import { useIsTestWallet, useWalletBalance } from "@/lib/solana/provider"
import { spendTestSol } from "@/lib/solana/test-wallet"
import { STAGES, countActive, decodeShare, usePulseFilters, type FilterSet } from "@/lib/pulse-filters"
import { cn } from "@/lib/utils"

const TICK_MS = 1000

const COLUMNS = STAGES

export default function LaunchFeed() {
  const [tokens, setTokens] = useState<Token[]>(() => seedTokens(Date.now()))
  const [paused, setPaused] = useState(false)
  const [tab, setTab] = useState<Stage>("new")
  const [queued, setQueued] = useState<Set<string>>(() => new Set())
  const [walletOpen, setWalletOpen] = useState(false)
  const { connected } = useWallet()
  const { sol } = useWalletBalance()
  const isTest = useIsTestWallet()
  const { filters, active } = usePulseFilters()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filtersStage, setFiltersStage] = useState<Stage>("new")
  const [incoming, setIncoming] = useState<FilterSet | null>(null)
  const [params, setParams] = useSearchParams()
  const totalActive = COLUMNS.reduce((n, c) => n + countActive(filters[c.stage]), 0)

  const openFilters = useCallback((stage: Stage) => {
    setIncoming(null)
    setFiltersStage(stage)
    setFiltersOpen(true)
  }, [])

  // A shared link (?filters=...) opens the panel with those filters loaded for review.
  useEffect(() => {
    const code = params.get("filters")
    if (!code) return
    const set = decodeShare(code)
    setParams((p) => {
      p.delete("filters")
      return p
    }, { replace: true })
    if (!set) return
    setIncoming(set)
    setFiltersStage("new")
    setFiltersOpen(true)
  }, [params, setParams])

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => !document.hidden && setTokens((t) => step(t, Date.now())), TICK_MS)
    return () => clearInterval(id)
  }, [paused])

  const byStage = useMemo(() => {
    const groups: Record<Stage, Token[]> = { new: [], final: [], migrated: [] }
    for (const t of tokens) groups[t.stage].push(t)
    for (const g of Object.values(groups)) g.sort((a, b) => b.stageAt - a.stageAt)
    return groups
  }, [tokens])

  const buyStateFor = useCallback(
    (t: Token, amount: number): BuyState =>
      queued.has(t.id) ? "queued" : connected && sol !== null && amount > sol ? "insufficient" : "idle",
    [queued, connected, sol]
  )

  // Simulated quick buy: nothing is signed or sent, the token is only marked as queued.
  const onBuy = useCallback(
    (t: Token, amount: number) => {
      if (!connected) return setWalletOpen(true)
      if (amount <= 0 || (sol !== null && amount > sol)) return
      // Test mode spends simulated test SOL; a real wallet is never charged (nothing is sent).
      if (isTest && !spendTestSol(amount)) return
      setQueued((q) => new Set(q).add(t.id))
    },
    [connected, sol, isTest]
  )

  return (
    <>
      <PageHeader title="New Token Launch Feed" subtitle="pump-style launches · demo data · quick buys are simulated">
        <span className="text-label uppercase tracking-wider text-muted-foreground tabular-nums">{queued.size} queued</span>
        <Button variant="outline" size="sm" onClick={() => openFilters(tab)}>
          <SlidersHorizontal /> filters · P{active + 1}
          {totalActive > 0 && <span className="tabular-nums text-primary">{totalActive}</span>}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setPaused((p) => !p)}>
          {paused ? <Play /> : <Pause />} {paused ? "resume" : "pause"} feed
        </Button>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-2 p-2">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Stage)} className="xl:hidden">
          <TabsList className="w-full">
            {COLUMNS.map((c) => (
              <TabsTrigger key={c.stage} value={c.stage} className="flex-1">
                {c.title} <span className="tabular-nums opacity-70">{byStage[c.stage].length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 xl:grid-cols-3">
          {COLUMNS.map((c) => (
            <PulseColumn
              key={c.stage}
              title={c.title}
              tokens={byStage[c.stage]}
              filter={filters[c.stage]}
              onOpenFilters={() => openFilters(c.stage)}
              paused={paused}
              buyStateFor={buyStateFor}
              onBuy={onBuy}
              className={cn("h-[calc(100dvh-13rem)] lg:h-auto", tab === c.stage ? "flex" : "hidden xl:flex")}
            />
          ))}
        </div>
      </div>

      <WalletDialog open={walletOpen} onOpenChange={setWalletOpen} />
      <PulseFiltersSheet open={filtersOpen} onOpenChange={setFiltersOpen} initialStage={filtersStage} tokens={tokens} incoming={incoming} />
    </>
  )
}
