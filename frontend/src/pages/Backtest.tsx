import { useEffect, useState } from "react"
import { Play, Square } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EquityCurve } from "@/components/terminal/charts"
import { PageHeader, Panel, PnL, Stat, StatGrid } from "@/components/terminal/Panel"
import { useIsDesktop } from "@/lib/use-media-query"
import { backtests } from "@/data/mock"

/** Product goal for a 2-year replay. */
const BACKTEST_TARGET_SEC = 60
import { cn } from "@/lib/utils"

export default function Backtest() {
  const [selected, setSelected] = useState(backtests[0].id)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(100)
  const [fees, setFees] = useState([0.3])
  const isDesktop = useIsDesktop()
  const bt = backtests.find((b) => b.id === selected) ?? backtests[0]

  useEffect(() => {
    if (!running) return
    setProgress(0)
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(id)
          setRunning(false)
          return 100
        }
        return p + 2.5
      })
    }, (bt.runtimeSec * 1000) / 40 / 4)
    return () => clearInterval(id)
  }, [running, bt.runtimeSec])

  return (
    <>
      <PageHeader title="Backtest Lab" subtitle={`replay 2 years of tick data in under ${BACKTEST_TARGET_SEC}s`}>
        {running ? (
          <Button variant="destructive" size="sm" onClick={() => setRunning(false)}><Square /> abort</Button>
        ) : (
          <Button size="sm" onClick={() => setRunning(true)}><Play /> run backtest</Button>
        )}
      </PageHeader>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Config */}
        <div className="grid min-h-0 grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[auto_1fr]">
          <Panel title="Configuration" bodyClassName="space-y-3 p-3 text-meta">
            <div>
              <span id="bt-agent-label" className="mb-1 block text-label uppercase tracking-wider text-muted-foreground">Agent</span>
              <Select value={selected} onValueChange={setSelected}>
                <SelectTrigger aria-labelledby="bt-agent-label">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {backtests.map((b) => <SelectItem key={b.id} value={b.id}>{b.agent}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label><span className="mb-1 block text-label uppercase text-muted-foreground">From</span><Input defaultValue="2024-12-01" /></label>
              <label><span className="mb-1 block text-label uppercase text-muted-foreground">To</span><Input defaultValue="2026-12-01" /></label>
            </div>
            <label className="block"><span className="mb-1 block text-label uppercase text-muted-foreground">Starting capital (SOL)</span><Input defaultValue="100" /></label>
            <div>
              <div className="mb-1 flex justify-between text-label uppercase text-muted-foreground"><span>Fees + slippage</span><span className="text-primary">{fees[0].toFixed(2)}%</span></div>
              <Slider value={fees} onValueChange={setFees} min={0} max={2} step={0.05} />
            </div>
            <dl className="space-y-1 border-t border-border/60 pt-2 text-label uppercase tracking-wider">
              <div className="flex justify-between"><dt className="text-muted-foreground">Strategy</dt><dd>{bt.strategy}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Ticks replayed</dt><dd>{bt.ticks}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Runtime</dt><dd className="text-cyan">{bt.runtimeSec}s</dd></div>
            </dl>
            <div>
              <div className="mb-1 flex justify-between text-label uppercase text-muted-foreground"><span>{running ? "replaying ticks…" : "complete"}</span><span>{Math.round(progress)}%</span></div>
              <Progress value={progress} />
            </div>
          </Panel>

          <Panel title="Saved Runs" bodyClassName="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>agent</TableHead>
                  <TableHead className="text-right">return</TableHead>
                  <TableHead className="text-right">sharpe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backtests.map((b) => (
                  <TableRow key={b.id} onClick={() => setSelected(b.id)} className={cn("cursor-pointer", b.id === selected && "bg-accent")}>
                    <TableCell>{b.agent}</TableCell>
                    <TableCell className="text-right"><PnL value={b.totalReturnPct} /></TableCell>
                    <TableCell className="text-right text-cyan">{b.sharpe}</TableCell>
                  </TableRow>
                ))}
                {[
                  ["ORCA-FOLLOW", 88.1, 1.64],
                  ["DELTA-NEUTRAL", 52.7, 2.02],
                  ["PUMP-SCOUT", -23.4, 0.41],
                ].map(([n, r, s]) => (
                  <TableRow key={n as string}>
                    <TableCell className="text-muted-foreground">{n}</TableCell>
                    <TableCell className="text-right"><PnL value={r as number} /></TableCell>
                    <TableCell className="text-right text-muted-foreground">{(s as number).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </div>

        {/* Results */}
        <div className="grid min-h-0 grid-cols-1 gap-2 lg:grid-rows-[auto_1fr_auto]">
          <StatGrid className="border md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Total return" value={<PnL value={bt.totalReturnPct} />} tone="pos" />
            <Stat label="Sharpe" value={bt.sharpe.toFixed(2)} tone="cyan" />
            <Stat label="Max drawdown" value={`-${bt.maxDrawdownPct}%`} tone="neg" />
            <Stat label="Win rate" value={`${bt.winRatePct}%`} />
            <Stat label="Trades" value={bt.trades.toLocaleString()} />
            <Stat label="Replay time" value={`${bt.runtimeSec}s`} sub={`target < ${BACKTEST_TARGET_SEC}s`} />
          </StatGrid>

          <Panel
            title={`Equity Curve · ${bt.agent}`}
            right={<><Badge variant="outline" className="hidden sm:inline-flex">{bt.range}</Badge><span className="text-primary">━ <span className="hidden sm:inline">strategy</span></span><span className="text-cyan">- - <span className="hidden sm:inline">buy & hold </span>SOL</span></>}
            bodyClassName="p-2"
          >
            <div className={cn("transition-opacity duration-300", running && "opacity-40")}>
              <EquityCurve curve={bt.curve} height={isDesktop ? 420 : 240} />
            </div>
          </Panel>

          <Panel title="Monthly Returns" bodyClassName="p-2">
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-12 2xl:grid-cols-24">
              {Array.from({ length: 24 }, (_, i) => {
                const v = Math.round((Math.sin(i * 1.3 + bt.sharpe) * 18 + bt.totalReturnPct / 24) * 10) / 10
                const a = Math.min(1, Math.abs(v) / 30)
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <div
                      className="flex h-12 w-full items-end justify-center border border-border/50 text-tiny"
                      style={{ background: v >= 0 ? `color-mix(in srgb, var(--positive) calc(var(--heat-strength) * ${Math.round((0.12 + a * 0.5) * 100)}%), transparent)` : `color-mix(in srgb, var(--negative) calc(var(--heat-strength) * ${Math.round((0.12 + a * 0.5) * 100)}%), transparent)` }}
                    >
                      <span className={v >= 0 ? "text-positive" : "text-negative"}>{v > 0 ? "+" : ""}{v}</span>
                    </div>
                    <span className="text-tiny text-muted-foreground">{String((i % 12) + 1).padStart(2, "0")}/{(i < 12 ? 25 : 26)}</span>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
