import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Check, Rocket, Wallet, Crosshair, Fish, Waves, ShieldCheck, SlidersHorizontal } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { AnimatePresence, motion } from "motion/react"
import { PageHeader, Panel } from "@/components/terminal/Panel"
import { strategies } from "@/data/mock"
import { cn } from "@/lib/utils"
import { useWallet } from "@solana/wallet-adapter-react"
import { WalletDialog } from "@/components/wallet/WalletButton"
import { formatSol, shortAddress } from "@/lib/solana/config"
import { useIsTestWallet, useWalletBalance } from "@/lib/solana/provider"
import { spendTestSol } from "@/lib/solana/test-wallet"
import { TestBadge } from "@/components/wallet/WalletButton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PRESET_SLOTS, STAGES, describeFilter, usePulseFilters, type PresetSlot } from "@/lib/pulse-filters"
import type { Stage } from "@/lib/launch-sim"

const steps = ["Strategy", "Wallet Funding", "Risk Caps", "Review & Launch"]
const icons = [Crosshair, Fish, Waves]
/** Solana base fee for one signature (5,000 lamports). */
const NETWORK_FEE_SOL = 0.000005

export default function CreateAgent() {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [wallet, setWallet] = useState("dedicated")
  const [walletDialog, setWalletDialog] = useState(false)
  const { publicKey, connected } = useWallet()
  const { sol: balance } = useWalletBalance()
  const address = connected && publicKey ? publicKey.toBase58() : null

  const walletOptions = [
    { id: "dedicated", title: "Dedicated embedded wallet (recommended)", desc: "New keypair, isolated from your main wallet", conf: "dedicated (new keypair)", disabled: false },
    {
      id: "existing",
      title: "Existing wallet",
      // Addresses are case-sensitive base58: keep them out of the uppercase title.
      desc: address ? `${shortAddress(address)} · ${balance === null ? "loading balance…" : `${formatSol(balance)} SOL available`}` : "Connect a wallet to use it",
      conf: address ? `existing (${shortAddress(address)})` : "existing (not connected)",
      disabled: !address,
    },
    { id: "import", title: "Import via private key", desc: "Stored encrypted in local vault", conf: "imported (encrypted vault)", disabled: false },
  ]
  // Fall back if the connected wallet goes away while "existing" is selected.
  useEffect(() => {
    if (!address && wallet === "existing") setWallet("dedicated")
  }, [address, wallet])
  const goTo = (n: number) => {
    setDir(n >= step ? 1 : -1)
    setStep(n)
  }
  const [strategy, setStrategy] = useState(strategies[0].id)
  const [name, setName] = useState("SNIPE-02")
  const [funding, setFunding] = useState("12.5")
  const [dailyCap, setDailyCap] = useState([10])
  const [maxPos, setMaxPos] = useState([1.5])
  const [slippage, setSlippage] = useState([2])
  const [lossLimit, setLossLimit] = useState([3])
  const [autoKill, setAutoKill] = useState(true)
  const [deployed, setDeployed] = useState(false)
  const isTest = useIsTestWallet()
  const pulse = usePulseFilters()
  const [buyPreset, setBuyPreset] = useState<PresetSlot>(pulse.active)
  const [watchStage, setWatchStage] = useState<Stage>("new")
  const fundingSol = parseFloat(funding) || 0
  const afterFunding = balance === null ? null : balance - fundingSol - NETWORK_FEE_SOL
  const insufficient = afterFunding !== null && afterFunding < 0
  const canDeploy = !!address && !insufficient && fundingSol > 0

  const strat = strategies.find((s) => s.id === strategy)!
  const isSniper = strategy === "sniper"
  const buyRules = describeFilter(pulse.slots[buyPreset][watchStage])
  const watchTitle = STAGES.find((s) => s.stage === watchStage)!.title
  const paramFields = isSniper
    ? [["Buy size (SOL)", "0.5"], ["Take profit %", "80"], ["Stop loss %", "30"]]
    : [["Min liquidity (USD)", "25000"], ["Take profit %", "80"], ["Stop loss %", "30"]]

  return (
    <>
      <PageHeader title="Create Agent" subtitle="wizard · strategy → funding → caps → deploy" />

      {/* Stepper */}
      <ol className="grid shrink-0 grid-cols-4 border-b border-border bg-panel">
        {steps.map((s, i) => (
          <li key={s}>
            <button
              onClick={() => goTo(i)}
              aria-current={i === step ? "step" : undefined}
              aria-label={s}
              className={cn(
                "flex w-full items-center justify-center gap-2 border-r sm:justify-start border-border px-3 py-2 text-left text-meta uppercase tracking-wider last:border-r-0 cursor-pointer",
                i === step ? "bg-primary text-primary-foreground" : i < step ? "text-primary" : "text-muted-foreground hover:bg-accent"
              )}
            >
              <span className={cn("flex size-5 items-center justify-center border text-label", i === step ? "border-primary-foreground" : "border-border")}>
                {i < step ? <Check className="size-3" /> : `0${i + 1}`}
              </span>
              <span className="hidden truncate sm:inline">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title={`Step 0${step + 1} · ${steps[step]}`} bodyClassName="overflow-x-hidden overflow-y-auto p-3 sm:p-4">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: 24 * d }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: -24 * d }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
          {step === 0 && (
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-label uppercase tracking-[0.18em] text-muted-foreground">Agent name</span>
                <Input value={name} onChange={(e) => setName(e.target.value.toUpperCase())} className="sm:max-w-xs" />
              </label>
              <div>
                <span className="mb-2 block text-label uppercase tracking-[0.18em] text-muted-foreground">Choose a strategy</span>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {strategies.map((s, i) => {
                    const Icon = icons[i]
                    const active = s.id === strategy
                    return (
                      <button
                        key={s.id}
                        onClick={() => setStrategy(s.id)}
                        className={cn(
                          "flex flex-col gap-2 border p-3 text-left transition-colors cursor-pointer",
                          active ? "border-primary bg-accent shadow-[inset_0_0_0_1px_var(--primary)]" : "border-border hover:border-primary/70"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="size-6" />
                          <Badge variant={i === 0 ? "negative" : i === 1 ? "outline" : "positive"}>{s.tag}</Badge>
                        </div>
                        <div className="font-bold uppercase tracking-wider">{active ? "[x] " : "[ ] "}{s.name}</div>
                        <p className="text-meta text-muted-foreground">{s.desc}</p>
                        <ul className="mt-auto space-y-0.5 text-label text-muted-foreground">
                          {s.params.map((p) => <li key={p}>› {p}</li>)}
                        </ul>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="border border-border/60 p-3 text-meta">
                <div className="mb-2 text-label uppercase tracking-[0.18em] text-muted-foreground">Strategy parameters · {strat.name}</div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {paramFields.map(([l, v]) => (
                    <label key={`${strategy}-${l}`}>
                      <span className="mb-1 block text-label uppercase text-muted-foreground">{l}</span>
                      <Input defaultValue={v} />
                    </label>
                  ))}
                </div>
              </div>
              {isSniper && (
                <div className="border border-border/60 p-3 text-meta">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-label uppercase tracking-[0.18em] text-muted-foreground">Auto-buy rules · Launch Feed filters</span>
                    <Link to="/launches" className="ml-auto inline-flex items-center gap-1 text-label uppercase tracking-wider text-primary hover:underline">
                      <SlidersHorizontal className="size-3" /> edit filters →
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-label uppercase text-muted-foreground">Preset</span>
                      <div className="flex" role="group" aria-label="Filter preset">
                        {PRESET_SLOTS.map((p) => (
                          <Button key={p} size="sm" variant={buyPreset === p ? "default" : "outline"} aria-pressed={buyPreset === p} onClick={() => setBuyPreset(p)}>
                            P{p + 1}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="text-label uppercase text-muted-foreground">Watch</span>
                      <Tabs value={watchStage} onValueChange={(v) => setWatchStage(v as Stage)}>
                        <TabsList>
                          {STAGES.map((s) => <TabsTrigger key={s.stage} value={s.stage}>{s.title}</TabsTrigger>)}
                        </TabsList>
                      </Tabs>
                    </div>
                  </div>
                  {buyRules.length ? (
                    <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-0.5 text-muted-foreground sm:grid-cols-2">
                      {buyRules.map((r) => <li key={r} className="truncate"><span className="text-positive">›</span> {r}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-3 text-negative">
                      Preset {buyPreset + 1} has no {watchTitle} filters: this agent would try to buy every launch in that column.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div id="wallet-label" className="text-label uppercase tracking-[0.18em] text-muted-foreground">Agent wallet</div>
                <RadioGroup value={wallet} onValueChange={setWallet} aria-labelledby="wallet-label">
                  {walletOptions.map((w) => (
                    <label
                      key={w.id}
                      className={cn(
                        "flex items-start gap-3 border p-3 transition-colors",
                        w.disabled ? "cursor-not-allowed border-border/60 opacity-70" : "cursor-pointer",
                        wallet === w.id ? "border-primary bg-accent" : !w.disabled && "border-border hover:border-primary/70"
                      )}
                    >
                      <RadioGroupItem value={w.id} disabled={w.disabled} className="mt-0.5" />
                      <span>
                        <span className="block text-xs uppercase tracking-wider">{w.title}</span>
                        <span className="text-meta text-muted-foreground">{w.desc}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1 block text-label uppercase tracking-[0.18em] text-muted-foreground">Fund amount (SOL)</span>
                  <Input value={funding} onChange={(e) => setFunding(e.target.value)} />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {["1", "5", "12.5", "25", "50"].map((v) => (
                    <Button key={v} variant={funding === v ? "default" : "outline"} size="sm" onClick={() => setFunding(v)}>{v}</Button>
                  ))}
                </div>
                <dl className="space-y-1 border border-border/60 p-3 text-meta">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Main wallet</dt>
                    <dd className="flex items-center gap-1.5">{isTest && <TestBadge />}{address ? (balance === null ? "…" : `${formatSol(balance)} SOL`) : "not connected"}</dd>
                  </div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Network fee</dt><dd>{NETWORK_FEE_SOL} SOL</dd></div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">After funding</dt>
                    <dd className={cn(insufficient && "text-negative")}>
                      {address && afterFunding !== null ? `${formatSol(Math.max(afterFunding, 0))} SOL` : "—"}
                    </dd>
                  </div>
                  {insufficient && <div className="pt-1 text-label uppercase tracking-wider text-negative">Insufficient balance for this amount</div>}
                </dl>
                {!address && (
                  <Button variant="outline" size="sm" onClick={() => setWalletDialog(true)}>
                    <Wallet /> connect wallet to fund
                  </Button>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
              {[
                { l: "Daily spending cap", v: dailyCap, s: setDailyCap, max: 100, u: "SOL" },
                { l: "Max position size", v: maxPos, s: setMaxPos, max: 10, u: "SOL" },
                { l: "Max slippage", v: slippage, s: setSlippage, max: 10, u: "%" },
                { l: "Daily loss limit", v: lossLimit, s: setLossLimit, max: 20, u: "SOL" },
              ].map((c) => (
                <div key={c.l}>
                  <div className="mb-2 flex justify-between text-meta uppercase tracking-wider">
                    <span className="text-muted-foreground">{c.l}</span>
                    <span>{c.v[0]} {c.u}</span>
                  </div>
                  <Slider value={c.v} onValueChange={c.s} min={0.5} max={c.max} step={0.5} />
                </div>
              ))}
              <div className="flex items-center gap-3 border md:col-span-2 border-border/60 p-3">
                <ShieldCheck className="size-5" />
                <div className="text-meta">
                  <div className="uppercase tracking-wider">Auto kill switch</div>
                  <div className="text-muted-foreground">Halt the agent and close positions when the daily loss limit or spending cap is hit.</div>
                </div>
                <Switch className="ml-auto" checked={autoKill} onCheckedChange={setAutoKill} />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <pre className="overflow-x-auto border border-border bg-surface p-3 text-meta leading-relaxed text-foreground">{`agent.conf
────────────────────────────────
name            = ${name}
strategy        = ${strat.name}${isSniper ? `
watch_column    = ${watchTitle}
buy_filters     = preset ${buyPreset + 1} (${buyRules.length} rules)${buyRules.map((r) => `
  rule          = ${r}`).join("")}` : ""}
wallet          = ${walletOptions.find((w) => w.id === wallet)!.conf}
funded_from     = ${address ?? "(no wallet connected)"}
funding         = ${funding} SOL
daily_cap       = ${dailyCap[0]} SOL
max_position    = ${maxPos[0]} SOL
max_slippage    = ${slippage[0]}%
daily_loss_lim  = ${lossLimit[0]} SOL
auto_kill       = ${autoKill ? "on" : "off"}
backtest_gate   = passed (2y replay, sharpe 2.91)`}</pre>
              {deployed ? (
                <div className="border border-positive p-3 text-meta text-positive">
                  ✓ Agent {name} deployed. <Link to="/dashboard" className="underline">Open dashboard →</Link>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="lg" className="w-full sm:w-auto" disabled={!canDeploy} onClick={() => {
                      if (isTest && !spendTestSol(fundingSol + NETWORK_FEE_SOL)) return
                      setDeployed(true)
                    }}>
                      <Rocket /> deploy agent
                    </Button>
                    {!address && (
                      <Button size="lg" variant="outline" className="w-full sm:w-auto" onClick={() => setWalletDialog(true)}>
                        <Wallet /> connect wallet
                      </Button>
                    )}
                  </div>
                  <p className="text-label uppercase tracking-wider text-muted-foreground">
                    {!address
                      ? "Connect the wallet that will fund this agent to deploy."
                      : insufficient
                        ? "Funding amount exceeds your wallet balance."
                        : isTest
                          ? "Test mode: funding is taken from your test SOL. No transaction is sent."
                          : "Simulated deploy: no transaction is sent and nothing is signed."}
                  </p>
                </div>
              )}
            </div>
          )}

          </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex justify-between border-t border-border/60 pt-3">
            <Button variant="outline" disabled={step === 0} onClick={() => goTo(step - 1)}>← back</Button>
            <Button disabled={step === steps.length - 1} onClick={() => goTo(step + 1)}>next →</Button>
          </div>
        </Panel>

        <WalletDialog open={walletDialog} onOpenChange={setWalletDialog} />
        <Panel title="Deployment Summary" bodyClassName="p-3 text-meta">
          <dl className="space-y-2">
            {[
              ["Name", name],
              ["Strategy", strat.name],
              ...(isSniper ? [["Buy rules", `P${buyPreset + 1} · ${watchTitle} · ${buyRules.length}`]] : []),
              ["Funding", `${funding} SOL`],
              ["Daily cap", `${dailyCap[0]} SOL`],
              ["Max position", `${maxPos[0]} SOL`],
              ["Slippage", `${slippage[0]}%`],
              ["Loss limit", `${lossLimit[0]} SOL`],
              ["Auto kill", autoKill ? "ON" : "OFF"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border/30 pb-1">
                <dt className="uppercase tracking-wider text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 border border-border/60 p-2 text-label uppercase tracking-wider text-muted-foreground">
            <div className="mb-1 text-cyan">pre-flight checks</div>
            <div className="text-positive">✓ strategy backtested on 2y tick data</div>
            {isSniper && (buyRules.length ? <div className="text-positive">✓ auto-buy filters set ({buyRules.length})</div> : <div className="text-negative">! no auto-buy filters</div>)}
            <div className="text-positive">✓ wallet isolation enabled</div>
            <div className="text-positive">✓ kill switch armed</div>
            <div>… deploy slot queued</div>
          </div>
        </Panel>
      </div>
    </>
  )
}
