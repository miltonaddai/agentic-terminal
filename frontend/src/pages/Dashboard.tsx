import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Power, Pause, Play, ExternalLink, Skull, Filter } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sparkline } from "@/components/terminal/charts"
import { AnimatePresence, motion } from "motion/react"
import { PageHeader, Panel, PnL, Stat, StatGrid, StatusDot } from "@/components/terminal/Panel"
import { agents as seedAgents, decisions as seedDecisions, type Agent, type Decision } from "@/data/mock"
import { cn, fmtCompact } from "@/lib/utils"
import { useWallet } from "@solana/wallet-adapter-react"
import { formatSol, shortAddress } from "@/lib/solana/config"
import { useWalletBalance } from "@/lib/solana/provider"

const kindTone: Record<Decision["kind"], string> = {
  BUY: "text-positive",
  SELL: "text-negative",
  COPY: "text-cyan",
  SKIP: "text-muted-foreground",
  SCAN: "text-primary",
  RISK: "text-negative",
}

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>(seedAgents)
  const [filter, setFilter] = useState("all")
  const [feed, setFeed] = useState<Decision[]>(seedDecisions)
  const [tick, setTick] = useState(0)

  // Mock "live" updates: jitter sparklines and stream decisions.
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => t + 1)
      setAgents((prev) =>
        prev.map((a) =>
          a.status === "LIVE"
            ? { ...a, sparkline: [...a.sparkline.slice(1), a.sparkline[a.sparkline.length - 1] + (Math.random() - 0.45) * 2.2] }
            : a
        )
      )
      setFeed((prev) => {
        const src = seedDecisions[Math.floor(Math.random() * seedDecisions.length)]
        const now = new Date()
        const t = `${now.toLocaleTimeString("en-US", { hour12: false })}.${String(now.getMilliseconds()).padStart(3, "0")}`
        return [{ ...src, t }, ...prev].slice(0, 40)
      })
    }, 1500)
    return () => clearInterval(id)
  }, [])

  const visible = useMemo(
    () => agents.filter((a) => filter === "all" || a.status.toLowerCase() === filter),
    [agents, filter]
  )

  const kill = (id: string) =>
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, status: a.status === "HALTED" ? "PAUSED" : "HALTED", decisionsPerMin: 0 } : a)))
  const toggle = (id: string, on: boolean) =>
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, status: on ? "LIVE" : "PAUSED" } : a)))

  const liveCount = agents.filter((a) => a.status === "LIVE").length
  const totalBal = agents.reduce((s, a) => s + a.balanceSol, 0)
  const halted = agents.filter((a) => a.status === "HALTED").length
  // PnL in SOL implied by each agent's current balance and % change over the window.
  const pnl = (pct: (a: Agent) => number) => {
    const sol = agents.reduce((s, a) => s + (a.balanceSol - a.balanceSol / (1 + pct(a) / 100)), 0)
    const base = totalBal - sol
    return { sol, pct: base > 0 ? (sol / base) * 100 : 0 }
  }
  const pnl24h = pnl((a) => a.pnl24hPct)
  const pnl30d = pnl((a) => a.pnl30dPct)
  const fleetDecisions = agents.reduce((s, a) => s + (a.status === "LIVE" ? a.decisionsPerMin : 0), 0)
  const signed = (v: number, d = 2) => `${v > 0 ? "+" : ""}${v.toFixed(d)}`
  const { publicKey, connected } = useWallet()
  const wallet = useWalletBalance()

  return (
    <>
      <PageHeader title="Agent Dashboard" subtitle={`${agents.length} agents in your fleet · ${liveCount} live · streaming`}>
        <Button variant="destructive" size="sm" onClick={() => setAgents((p) => p.map((a) => ({ ...a, status: "HALTED", decisionsPerMin: 0 })))}>
          <Skull /> kill all agents
        </Button>
        <Button asChild size="sm">
          <Link to="/create">+ deploy agent</Link>
        </Button>
      </PageHeader>

      {/* Stats strip */}
      <StatGrid className="md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Fleet balance" value={`${totalBal.toFixed(2)} SOL`} sub={`across ${agents.length} agent wallets`} />
        <Stat label="24h PnL" value={`${signed(pnl24h.sol)} SOL`} sub={`${signed(pnl24h.pct, 1)}%`} tone={pnl24h.sol >= 0 ? "pos" : "neg"} />
        <Stat label="30d PnL" value={`${signed(pnl30d.sol)} SOL`} sub={`${signed(pnl30d.pct, 1)}%`} tone={pnl30d.sol >= 0 ? "pos" : "neg"} />
        <Stat label="Your live agents" value={`${liveCount} / ${agents.length}`} sub={`${halted} halted by kill switch`} />
        <Stat label="Fleet decisions" value={`${fmtCompact(fleetDecisions)}/min`} sub={`from ${liveCount} live agents`} />
        <Stat
          label="Your wallet"
          value={!connected ? "—" : wallet.error ? "n/a" : wallet.sol === null ? "…" : `${formatSol(wallet.sol)} SOL`}
          sub={connected && publicKey ? shortAddress(publicKey.toBase58()) : "not connected"}
          tone="cyan"
        />
      </StatGrid>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Agent grid */}
        <Panel
          title="Agent Fleet"
          right={
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList>
                <TabsTrigger value="all">all</TabsTrigger>
                <TabsTrigger value="live">live</TabsTrigger>
                <TabsTrigger value="paused">paused</TabsTrigger>
                <TabsTrigger value="halted">halted</TabsTrigger>
              </TabsList>
            </Tabs>
          }
          bodyClassName="overflow-auto p-2"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((a) => {
              const capPct = a.spendingCapSol ? Math.min(100, (a.spentTodaySol / a.spendingCapSol) * 100) : 0
              const haltedAgent = a.status === "HALTED"
              return (
                <motion.article
                  key={a.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className={cn(
                    "flex flex-col border bg-surface",
                    haltedAgent ? "border-negative/70" : a.status === "LIVE" ? "border-border hover:border-primary" : "border-border/70"
                  )}
                >
                  <div className="flex items-center gap-2 border-b border-border/60 px-2.5 py-1.5">
                    <StatusDot status={a.status} />
                    <Link to={`/agents/${a.id}`} className="min-w-0 truncate font-bold tracking-wider hover:underline">
                      {a.name}
                    </Link>
                    <Badge variant="dim">{a.id}</Badge>
                    <div className="ml-auto flex items-center gap-1.5">
                      <Switch
                        checked={a.status === "LIVE"}
                        disabled={haltedAgent || a.status === "BACKTESTING"}
                        onCheckedChange={(v) => toggle(a.id, v)}
                        aria-label="toggle agent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-2 px-2.5 pt-2">
                    <div className="space-y-1 text-meta">
                      <div className="text-muted-foreground uppercase tracking-wider">{a.strategy}</div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-bold tabular-nums">{a.balanceSol.toFixed(2)}</span>
                        <span className="text-label text-muted-foreground">SOL wallet</span>
                      </div>
                      <div className="text-label text-muted-foreground">{a.wallet}</div>
                    </div>
                    <div className="flex flex-col items-end">
                      <Sparkline data={a.sparkline} height={40} className="w-[120px]" />
                      <div className="flex gap-2 text-label">
                        <span className="text-muted-foreground">24h</span> <PnL value={a.pnl24hPct} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 px-2.5 py-2 text-meta">
                    <div>
                      <div className="text-label uppercase text-muted-foreground">30d pnl</div>
                      <PnL value={a.pnl30dPct} />
                    </div>
                    <div>
                      <div className="text-label uppercase text-muted-foreground">positions</div>
                      <span className="tabular-nums">{a.openPositions}</span>
                    </div>
                    <div>
                      <div className="text-label uppercase text-muted-foreground">dec/min</div>
                      <span className="tabular-nums">{a.decisionsPerMin}</span>
                    </div>
                  </div>

                  <div className="px-2.5 pb-2">
                    <div className="mb-1 flex justify-between text-label uppercase tracking-wider">
                      <span className="text-muted-foreground">spending cap today</span>
                      <span className={cn("tabular-nums", capPct >= 100 ? "text-negative" : "")}>
                        {a.spentTodaySol.toFixed(1)} / {a.spendingCapSol} SOL
                      </span>
                    </div>
                    <Progress value={capPct} indicatorClassName={capPct >= 100 ? "bg-negative" : capPct > 75 ? "bg-primary" : "bg-primary/70"} />
                  </div>

                  <div className="mt-auto flex items-center gap-1.5 border-t border-border/60 p-1.5">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to={`/agents/${a.id}`}>
                        <ExternalLink /> monitor
                      </Link>
                    </Button>
                    <Button variant="ghost" size="sm" disabled={haltedAgent || a.status === "BACKTESTING"} onClick={() => toggle(a.id, a.status !== "LIVE")}>
                      {a.status === "LIVE" ? <Pause /> : <Play />}
                      {a.status === "LIVE" ? "pause" : "resume"}
                    </Button>
                    <Button variant={haltedAgent ? "outline" : "destructive"} size="sm" onClick={() => kill(a.id)}>
                      <Power /> {haltedAgent ? "reset" : "kill"}
                    </Button>
                  </div>
                </motion.article>
              )
            })}
            </AnimatePresence>
          </div>
        </Panel>

        {/* Right column */}
        <div className="grid min-h-0 grid-cols-1 gap-2 lg:grid-rows-[1fr_auto]">
          <Panel
            title="Global Decision Stream"
            right={
              <>
                <span className="size-1.5 animate-pulse bg-positive" /> live · {tick} ticks
              </>
            }
            bodyClassName="max-h-[60vh] overflow-auto lg:max-h-none"
          >
            <ul className="divide-y divide-border/30 text-meta">
              <AnimatePresence initial={false}>
              {feed.map((d, i) => (
                <motion.li
                  key={`${d.t}-${d.agentId}`}
                  layout="position"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className={cn("overflow-hidden px-2.5 py-1.5", i === 0 && "row-flash")}
                >
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 tabular-nums text-muted-foreground">{d.t}</span>
                    <span className="min-w-0 truncate text-foreground">{agents.find((a) => a.id === d.agentId)?.name}</span>
                    <span className={cn("shrink-0 font-bold", kindTone[d.kind])}>{d.kind}</span>
                    <span className="shrink-0 whitespace-nowrap">${d.token}</span>
                    <span className="ml-auto shrink-0 text-label text-muted-foreground">{d.latencyMs}ms</span>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">{d.reasoning}</p>
                </motion.li>
              ))}
              </AnimatePresence>
            </ul>
          </Panel>

          <Panel title="Copying" right={<Filter className="size-3" />} bodyClassName="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>agent</TableHead>
                  <TableHead className="text-right">30d</TableHead>
                  <TableHead className="text-right">share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  ["ALPHA-100", 418.2],
                  ["NOVA-107", 404.6],
                  ["VECTOR-114", 386.9],
                ].map(([n, p]) => (
                  <TableRow key={n as string}>
                    <TableCell className="text-cyan">{n}</TableCell>
                    <TableCell className="text-right">
                      <PnL value={p as number} />
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">10%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t border-border/60 p-1.5">
              <Button asChild variant="cyan" size="sm" className="w-full">
                <Link to="/marketplace">browse 10,000 agents →</Link>
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
