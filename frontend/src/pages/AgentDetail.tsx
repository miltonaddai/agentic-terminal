import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Power, Pause, Play, Settings2, Download } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EquityCurve } from "@/components/terminal/charts"
import { PageHeader, Panel, PnL, Stat, StatGrid, StatusDot } from "@/components/terminal/Panel"
import { useIsDesktop } from "@/lib/use-media-query"
import { agents, backtests, decisions as seedDecisions, positions, riskLimits, type AgentStatus, type Decision } from "@/data/mock"
import { cn } from "@/lib/utils"

const kindTone: Record<Decision["kind"], string> = {
  BUY: "text-positive",
  SELL: "text-negative",
  COPY: "text-cyan",
  SKIP: "text-muted-foreground",
  SCAN: "text-primary",
  RISK: "text-negative",
}

export default function AgentDetail() {
  const { id } = useParams()
  const agent = agents.find((a) => a.id === id) ?? agents[0]
  const [status, setStatus] = useState<AgentStatus>(agent.status)
  const [logFilter, setLogFilter] = useState("all")
  const [log, setLog] = useState<Decision[]>(() => [...seedDecisions].reverse())
  const [cap, setCap] = useState([agent.spendingCapSol])

  useEffect(() => {
    setStatus(agent.status)
    setCap([agent.spendingCapSol])
  }, [agent])

  useEffect(() => {
    const t = setInterval(() => {
      setLog((prev) => {
        const src = seedDecisions[Math.floor(Math.random() * seedDecisions.length)]
        const now = new Date()
        const ts = `${now.toLocaleTimeString("en-US", { hour12: false })}.${String(now.getMilliseconds()).padStart(3, "0")}`
        return [...prev, { ...src, agentId: agent.id, t: ts }].slice(-80)
      })
    }, 1800)
    return () => clearInterval(t)
  }, [agent.id])

  const myPositions = positions.filter((p) => p.agentId === agent.id)
  const shownPos = myPositions.length ? myPositions : positions.slice(0, 3)
  const shownLog = useMemo(
    () => log.filter((d) => logFilter === "all" || (logFilter === "trades" ? ["BUY", "SELL", "COPY"].includes(d.kind) : d.kind === "RISK" || d.kind === "SKIP")),
    [log, logFilter]
  )
  const isDesktop = useIsDesktop()
  const curve = backtests.find((b) => b.strategy === agent.strategy)?.curve ?? backtests[0].curve

  return (
    <>
      <PageHeader title={`${agent.name} // ${agent.id}`} subtitle={`${agent.strategy} · wallet ${agent.wallet}`}>
        <div className="flex w-full overflow-x-auto border border-border sm:w-auto">
          {agents.map((a) => (
            <Link
              key={a.id}
              to={`/agents/${a.id}`}
              className={cn("flex-1 border-r border-border px-2 py-1.5 text-center text-label uppercase transition-colors sm:flex-none lg:py-1 last:border-r-0 hover:bg-accent", a.id === agent.id && "bg-primary text-primary-foreground")}
            >
              {a.id.replace("agt-", "")}
            </Link>
          ))}
        </div>
        <Button variant="outline" size="sm" disabled={status === "HALTED"} onClick={() => setStatus(status === "LIVE" ? "PAUSED" : "LIVE")}>
          {status === "LIVE" ? <Pause /> : <Play />} {status === "LIVE" ? "pause" : "resume"}
        </Button>
        <Button variant="destructive" size="sm" onClick={() => setStatus(status === "HALTED" ? "PAUSED" : "HALTED")}>
          <Power /> {status === "HALTED" ? "reset kill switch" : "kill switch"}
        </Button>
      </PageHeader>

      <StatGrid className="md:grid-cols-4 xl:grid-cols-7">
        <div className="flex flex-col justify-center bg-panel px-3 py-2">
          <div className="text-label uppercase tracking-[0.18em] text-muted-foreground">Status</div>
          <div className="text-base"><StatusDot status={status} /></div>
        </div>
        <Stat label="Wallet balance" value={`${agent.balanceSol.toFixed(2)} SOL`} sub={agent.wallet} />
        <Stat label="24h PnL" value={<PnL value={agent.pnl24hPct} />} tone={agent.pnl24hPct >= 0 ? "pos" : "neg"} />
        <Stat label="30d PnL" value={<PnL value={agent.pnl30dPct} />} tone={agent.pnl30dPct >= 0 ? "pos" : "neg"} />
        <Stat label="Open positions" value={agent.openPositions} sub="max 6" />
        <Stat label="Decisions / min" value={status === "LIVE" ? agent.decisionsPerMin : 0} sub="avg latency 96ms" />
        <Stat label="Spent today" value={`${agent.spentTodaySol} / ${cap[0]} SOL`} sub="daily spending cap" tone={agent.spentTodaySol >= cap[0] ? "neg" : undefined} />
      </StatGrid>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Decision log */}
        <Panel
          title="Decision Log · streaming"
          right={
            <>
              <Tabs value={logFilter} onValueChange={setLogFilter}>
                <TabsList>
                  <TabsTrigger value="all">all</TabsTrigger>
                  <TabsTrigger value="trades">trades</TabsTrigger>
                  <TabsTrigger value="risk">risk / skips</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button variant="ghost" size="sm" aria-label="Export log"><Download /> <span className="hidden sm:inline">export</span></Button>
            </>
          }
          bodyClassName="max-h-[60vh] overflow-auto bg-surface lg:max-h-none"
        >
          <div className="p-2 text-meta leading-relaxed">
            {shownLog.map((d, i) => (
              <div key={`${d.t}-${i}`} className={cn("border-l-2 py-1 pl-2", d.kind === "RISK" ? "border-negative" : d.kind === "BUY" || d.kind === "COPY" ? "border-positive" : d.kind === "SELL" ? "border-primary" : "border-border", i === shownLog.length - 1 && "row-flash")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-muted-foreground">[{d.t}]</span>
                  <span className={cn("font-bold", kindTone[d.kind])}>{d.kind.padEnd(4, " ")}</span>
                  <span className="text-cyan">${d.token}</span>
                  {d.sizeSol !== undefined && <span>{d.sizeSol} SOL</span>}
                  <span className="ml-auto text-label text-muted-foreground">Δ{d.latencyMs}ms</span>
                </div>
                <div className="text-muted-foreground">
                  <span className="text-primary/80">reason› </span>
                  {d.reasoning}
                </div>
              </div>
            ))}
            <div className="pl-2 text-primary">
              agent@{agent.name.toLowerCase()}:~$ <span className="blink">▮</span>
            </div>
          </div>
        </Panel>

        {/* Right side */}
        <div className="grid min-h-0 grid-cols-1 gap-2 lg:grid-rows-[auto_auto_1fr]">
          <Panel title="Open Positions" right={`${shownPos.length} positions`} bodyClassName="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>token</TableHead>
                  <TableHead>side</TableHead>
                  <TableHead className="text-right">size</TableHead>
                  <TableHead className="text-right">entry</TableHead>
                  <TableHead className="text-right">mark</TableHead>
                  <TableHead className="text-right">pnl</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {shownPos.map((p) => (
                  <TableRow key={p.token}>
                    <TableCell className="text-cyan">${p.token}</TableCell>
                    <TableCell><Badge variant={p.side === "LONG" ? "positive" : "negative"}>{p.side}</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">{p.sizeSol} SOL</TableCell>
                    <TableCell className="text-right tabular-nums">{p.entry}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.mark}</TableCell>
                    <TableCell className="text-right"><PnL value={p.pnlPct} /></TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="sm">close</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>

          <Panel title="Risk Limits & Kill Switch" right={<><Settings2 className="size-3" /> editable</>}>
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 p-3 text-meta sm:grid-cols-2 sm:gap-y-2">
              {riskLimits.map((r) => {
                const pct = Math.min(100, (r.value / r.max) * 100)
                return (
                  <div key={r.label}>
                    <div className="mb-1 flex justify-between">
                      <span className="uppercase tracking-wider text-muted-foreground">{r.label}</span>
                      <span className="tabular-nums">{r.value}{r.unit && ` ${r.unit}`} / {r.max}{r.unit && ` ${r.unit}`}</span>
                    </div>
                    <Progress value={pct} indicatorClassName={pct > 85 ? "bg-negative" : "bg-primary"} />
                  </div>
                )
              })}
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="uppercase tracking-wider text-muted-foreground">Adjust daily cap</span>
                  <span className="tabular-nums">{cap[0]} SOL</span>
                </div>
                <Slider value={cap} onValueChange={setCap} min={1} max={100} step={1} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 px-3 py-2 text-label uppercase tracking-wider text-muted-foreground">
              Auto kill switch triggers when daily loss limit or spending cap is hit.
              <Badge variant={status === "HALTED" ? "negative" : "positive"} className="ml-auto">{status === "HALTED" ? "engaged" : "armed"}</Badge>
            </div>
          </Panel>

          <Panel title="Equity Curve · 2y replay" right={<><span className="text-primary">━ agent</span><span className="text-cyan">- - SOL</span></>} bodyClassName="p-2 overflow-hidden">
            <EquityCurve curve={curve} height={isDesktop ? 220 : 200} />
          </Panel>
        </div>
      </div>
    </>
  )
}
