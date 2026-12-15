import { useMemo, useState } from "react"
import { ArrowUpDown, Copy, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { motion } from "motion/react"
import { PageHeader, Panel, PnL, Stat, StatGrid } from "@/components/terminal/Panel"
import { marketplace } from "@/data/mock"
import { cn, fmtCompact, median } from "@/lib/utils"

type SortKey = "pnl30dPct" | "sharpe" | "maxDrawdownPct" | "copiers"

const MotionRow = motion.create(TableRow)
const sm = "hidden sm:table-cell"
const md = "hidden md:table-cell"
const xl = "hidden xl:table-cell"

export default function Marketplace() {
  const [sort, setSort] = useState<SortKey>("pnl30dPct")
  const [q, setQ] = useState("")
  const [strategy, setStrategy] = useState("all")
  const [copied, setCopied] = useState<Set<string>>(new Set())

  const rows = useMemo(() => {
    const list = marketplace.filter(
      (m) =>
        (strategy === "all" || m.strategy === strategy) &&
        (q === "" || m.name.toLowerCase().includes(q.toLowerCase()) || m.creator.includes(q.toLowerCase()))
    )
    return [...list].sort((a, b) => (sort === "maxDrawdownPct" ? a[sort] - b[sort] : b[sort] - a[sort]))
  }, [sort, q, strategy])

  const medianPnl = median(marketplace.map((m) => m.pnl30dPct))
  const totalCopiers = marketplace.reduce((s, m) => s + m.copiers, 0)
  const top = [...marketplace].sort((a, b) => b.pnl30dPct - a.pnl30dPct).slice(0, 3)

  const SortBtn = ({ k, children }: { k: SortKey; children: string }) => (
    <button onClick={() => setSort(k)} className={cn("inline-flex items-center gap-1 uppercase cursor-pointer", sort === k ? "text-primary" : "hover:text-primary")}>
      {children} <ArrowUpDown className="size-3" />
    </button>
  )

  const copy = (id: string) => setCopied((s) => new Set(s).add(id))

  return (
    <>
      <PageHeader title="Agent Marketplace" subtitle={`${marketplace.length.toLocaleString()} agents ranked · one-click copy · 10% creator profit share`}>
        <div className="relative w-full sm:w-56 xl:w-64">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="agent or creator…" className="pl-7" />
        </div>
        <Tabs value={strategy} onValueChange={setStrategy}>
          <TabsList>
            <TabsTrigger value="all">all</TabsTrigger>
            <TabsTrigger value="New-Launch Sniper">sniper</TabsTrigger>
            <TabsTrigger value="Whale Copy-Trade">whale</TabsTrigger>
            <TabsTrigger value="Perp Mean Reversion">mean rev</TabsTrigger>
          </TabsList>
        </Tabs>
      </PageHeader>

      <StatGrid className="md:grid-cols-4">
        <Stat label="Listed agents" value={marketplace.length.toLocaleString()} sub="verified backtests only" tone="cyan" />
        <Stat label="Median 30d PnL" value={`${medianPnl > 0 ? "+" : ""}${medianPnl.toFixed(1)}%`} tone={medianPnl >= 0 ? "pos" : "neg"} />
        <Stat label="Total copiers" value={fmtCompact(totalCopiers)} sub="across listed agents" />
        <Stat label="Creator profit share" value="10%" sub="of copied profits" />
      </StatGrid>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-rows-[auto_1fr]">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {top.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.05 * i }}
              className={cn("flex items-center gap-3 border bg-panel p-3 md:flex-col md:items-start xl:flex-row xl:items-center", i === 0 ? "border-primary" : "border-border")}
            >
              <div className="text-3xl font-bold text-muted-foreground">#{i + 1}</div>
              <div className="min-w-0">
                <div className="font-bold tracking-wider">{m.name}</div>
                <div className="truncate text-label uppercase text-muted-foreground">by {m.creator} · {m.strategy}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-meta">
                  <span>30d <PnL value={m.pnl30dPct} /></span>
                  <span>sharpe <span className="text-cyan">{m.sharpe}</span></span>
                  <span>mdd <span className="text-negative">-{m.maxDrawdownPct}%</span></span>
                </div>
              </div>
              <Button size="sm" className="ml-auto md:ml-0 xl:ml-auto" disabled={copied.has(m.id)} onClick={() => copy(m.id)}>
                <Copy /> {copied.has(m.id) ? "copied" : "copy"}
              </Button>
            </motion.div>
          ))}
        </div>

        <Panel title={`Leaderboard · sorted by ${sort}`} right={<span className="hidden sm:inline">showing {rows.length} of {marketplace.length.toLocaleString()}</span>} bodyClassName="max-h-[70vh] overflow-auto lg:max-h-none">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>rank</TableHead>
                <TableHead>agent</TableHead>
                <TableHead className={xl}>creator</TableHead>
                <TableHead className={md}>strategy</TableHead>
                <TableHead className="text-right"><SortBtn k="pnl30dPct">30d pnl</SortBtn></TableHead>
                <TableHead className={cn("text-right", sm)}><SortBtn k="sharpe">sharpe</SortBtn></TableHead>
                <TableHead className={cn("text-right", md)}><SortBtn k="maxDrawdownPct">max dd</SortBtn></TableHead>
                <TableHead className={cn("text-right", md)}><SortBtn k="copiers">copiers</SortBtn></TableHead>
                <TableHead className={cn("text-right", xl)}>aum</TableHead>
                <TableHead className={cn("text-right", xl)}>profit share</TableHead>
                <TableHead className="text-right">action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((m, i) => (
                <MotionRow key={m.id} layout="position" transition={{ duration: 0.25, ease: "easeOut" }}>
                  <TableCell className="tabular-nums text-muted-foreground">{String(i + 1).padStart(3, "0")}</TableCell>
                  <TableCell className="font-bold">
                    {m.name} <span className="ml-1 hidden text-label font-normal text-muted-foreground sm:inline">{m.id}</span>
                    <span className="block text-label font-normal text-muted-foreground xl:hidden">@{m.creator}</span>
                  </TableCell>
                  <TableCell className={cn("text-muted-foreground", xl)}>@{m.creator}</TableCell>
                  <TableCell className={md}><Badge variant="dim">{m.strategy}</Badge></TableCell>
                  <TableCell className="text-right"><PnL value={m.pnl30dPct} /></TableCell>
                  <TableCell className={cn("text-right tabular-nums text-cyan", sm)}>{m.sharpe.toFixed(2)}</TableCell>
                  <TableCell className={cn("text-right tabular-nums text-negative", md)}>-{m.maxDrawdownPct.toFixed(1)}%</TableCell>
                  <TableCell className={cn("text-right tabular-nums", md)}>{fmtCompact(m.copiers)}</TableCell>
                  <TableCell className={cn("text-right tabular-nums", xl)}>{fmtCompact(m.aumSol)} SOL</TableCell>
                  <TableCell className={cn("text-right tabular-nums", xl)}>{m.profitSharePct}%</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" aria-label={`${copied.has(m.id) ? "Copied" : "Copy"} ${m.name}`} variant={copied.has(m.id) ? "outline" : "default"} disabled={copied.has(m.id)} onClick={() => copy(m.id)}>
                      <Copy /> <span className="hidden sm:inline">{copied.has(m.id) ? "copied" : "copy"}</span>
                    </Button>
                  </TableCell>
                </MotionRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </div>
    </>
  )
}
