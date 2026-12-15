import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import { MotionConfig, motion } from "motion/react"
import {
  ArrowRight,
  Bot,
  Check,
  FlaskConical,
  History,
  Moon,
  Radar,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Sun,
  Terminal,
  Wallet,
  X,
} from "lucide-react"
import { useWallet } from "@solana/wallet-adapter-react"
import { Button } from "@/components/ui/button"
import { TokenCard } from "@/components/launch/TokenCard"
import { useConnectTestWallet } from "@/components/wallet/WalletButton"
import { seedTokens, step, type Token } from "@/lib/launch-sim"
import { clusterLabel } from "@/lib/solana/config"
import { useChainStatus, useIsTestWallet } from "@/lib/solana/provider"
import { TEST_WALLET_START_SOL } from "@/lib/solana/test-wallet"
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

const FEATURES = [
  {
    icon: Radar,
    title: "Pulse launch feed",
    body: "New pairs, final stretch and migrated tokens in three live columns, with holder, dev, sniper and bundler stats on every card.",
    to: "/launches",
  },
  {
    icon: SlidersHorizontal,
    title: "Auto-buy filters",
    body: "Min / max rules for liquidity, market cap, bonding curve, holders, fees and more. Save three presets, share them, and hand one to an agent.",
    to: "/launches",
  },
  {
    icon: Bot,
    title: "Agent wizard",
    body: "Pick a strategy, fund a dedicated wallet, set its limits and review the exact config before it goes live.",
    to: "/create",
  },
  {
    icon: ShieldCheck,
    title: "Risk caps & kill switch",
    body: "Daily spending cap, max position size, slippage and loss limits. The kill switch halts an agent the moment a limit is hit.",
    to: "/create",
  },
  {
    icon: Store,
    title: "Copy-trade marketplace",
    body: "Browse agents by return, drawdown and copiers, then mirror one with your own size and profit share.",
    to: "/marketplace",
  },
  {
    icon: History,
    title: "Backtesting",
    body: "Replay a strategy over historical ticks and compare its equity curve against a benchmark before risking anything.",
    to: "/backtest",
  },
]

const STEPS = [
  { n: "01", title: "Connect", body: "Start in test mode with simulated SOL. Phantom, Solflare and Backpack support is coming soon." },
  { n: "02", title: "Set the rules", body: "Choose which launches an agent may buy with Pulse filters, then cap its spend, position size and losses." },
  { n: "03", title: "Deploy & watch", body: "Launch the agent and follow every decision, position and PnL change live from the dashboard." },
]

const LIVE = [
  "Test mode wallet with a simulated SOL balance",
  "Network status and slot, read through a read-only RPC proxy (stubbed until an RPC URL is set)",
  "Pulse filters, presets, import / export and share links",
]
const SIMULATED = [
  "Real wallet connection (Phantom, Solflare, Backpack) is turned off for now",
  "Launch data: token names, addresses and avatars are invented",
  "Agent trading, quick buys and deploys: no transaction is ever built, signed or sent",
  "Marketplace and backtest results",
]

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
}

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2">
      <Terminal className="size-4 text-primary" />
      <span className="text-sm font-bold tracking-[0.25em] text-primary glow">AGENTIC</span>
      <span className="hidden text-sm tracking-[0.25em] text-muted-foreground sm:inline">TERMINAL</span>
    </Link>
  )
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <motion.div {...fadeUp} className="mb-8 max-w-2xl">
      <div className="mb-2 text-label uppercase tracking-[0.2em] text-primary">// {eyebrow}</div>
      <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h2>
      {children && <p className="mt-3 text-muted-foreground">{children}</p>}
    </motion.div>
  )
}

/** Network line: slot and latency from the RPC (labelled as simulated when the backend stub answers). */
function ChainLine() {
  const { state, slot, latencyMs, cluster } = useChainStatus()
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label uppercase tracking-wider text-muted-foreground">
      <span className={cn("size-1.5", state === "online" ? "animate-pulse bg-positive" : state === "offline" ? "bg-negative" : "bg-muted-foreground")} />
      {state === "online" ? (
        <>
          <span>{cluster === "stub" ? "stub rpc · simulated" : `${cluster ? clusterLabel[cluster] : "solana"} live`}</span>
          <span className="tabular-nums text-foreground">slot {slot?.toLocaleString()}</span>
          <span className="tabular-nums">rpc {latencyMs}ms</span>
        </>
      ) : (
        <span>{state === "offline" ? "rpc offline: start the backend for live chain data" : "connecting to solana…"}</span>
      )}
    </div>
  )
}

/** A small live Pulse column: the same cards and simulation as the Launch Feed. */
function LivePreview() {
  const navigate = useNavigate()
  const [tokens, setTokens] = useState<Token[]>(() => seedTokens(Date.now()))
  useEffect(() => {
    const id = setInterval(() => !document.hidden && setTokens((t) => step(t, Date.now())), 1500)
    return () => clearInterval(id)
  }, [])
  const newest = useMemo(() => tokens.filter((t) => t.stage === "new").sort((a, b) => b.stageAt - a.stageAt).slice(0, 4), [tokens])

  return (
    <div className="relative border border-border bg-panel shadow-[0_0_0_1px_var(--border),0_24px_60px_-20px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <span className="flex gap-1">
          <span className="size-2 bg-negative/80" />
          <span className="size-2 bg-primary/80" />
          <span className="size-2 bg-positive/80" />
        </span>
        <span className="text-label uppercase tracking-[0.18em] text-muted-foreground">pulse · new pairs</span>
        <span className="ml-auto flex items-center gap-1.5 text-label uppercase tracking-wider text-positive">
          <span className="size-1.5 animate-pulse bg-positive" /> live
        </span>
      </div>
      <div className="h-[372px] overflow-hidden">
        {newest.map((t) => (
          <TokenCard key={t.id} token={t} amount={0.1} buyState="idle" onBuy={() => navigate("/launches")} />
        ))}
      </div>
      <div className="border-t border-border px-3 py-1.5 text-tiny uppercase tracking-wider text-muted-foreground">demo data · invented tokens</div>
    </div>
  )
}

export default function Landing() {
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const connectTest = useConnectTestWallet()
  const isTest = useIsTestWallet()
  const { connected } = useWallet()

  const tryTestMode = () => {
    if (!isTest) connectTest()
    navigate("/launches")
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="scanlines h-dvh overflow-y-auto overflow-x-hidden scroll-smooth bg-surface text-foreground">
        {/* Nav */}
        <header className="sticky top-0 z-40 border-b border-border bg-panel/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Logo />
            <nav className="ml-6 hidden items-center gap-5 text-label uppercase tracking-[0.18em] text-muted-foreground md:flex">
              <a href="#features" className="hover:text-primary">Features</a>
              <a href="#how" className="hover:text-primary">How it works</a>
              <a href="#status" className="hover:text-primary">What's live</a>
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
                {theme === "dark" ? <Sun /> : <Moon />}
              </Button>
              <Button asChild size="sm">
                <Link to="/launches">
                  <span className="hidden sm:inline">open terminal</span>
                  <span className="sm:hidden">open</span>
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12 lg:pt-20 lg:pb-24">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <div className="mb-4 text-label uppercase tracking-[0.2em] text-primary">
              &gt; solana · ai trading agents<span className="blink">_</span>
            </div>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
              AI agents that trade new Solana launches <span className="text-primary glow">by your rules.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Watch launches as they happen, decide exactly which ones an agent may buy, cap its risk, and follow every decision from one terminal.
            </p>
            <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-11 px-5">
                <Link to="/launches">open the terminal <ArrowRight /></Link>
              </Button>
              <Button size="lg" variant="outline" className="h-11 border-cyan/70 px-5 text-cyan hover:border-cyan hover:text-cyan" onClick={tryTestMode}>
                <FlaskConical /> {isTest ? "continue in test mode" : "try test mode"}
              </Button>
            </div>
            <p className="mt-3 text-meta text-muted-foreground">
              Test mode uses a simulated wallet with {TEST_WALLET_START_SOL} test SOL. No extension needed, and nothing is ever signed.
            </p>
            <div className="mt-8 border-t border-border pt-4">
              <ChainLine />
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }} className="min-w-0">
            <LivePreview />
          </motion.div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-t border-border bg-panel/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <SectionTitle eyebrow="features" title="Everything an agent needs, in one terminal">
              From spotting a launch to capping what an agent may spend on it.
            </SectionTitle>
            <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f, i) => (
                <motion.div key={f.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.06 }} className="bg-panel">
                  <Link to={f.to} className="group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-accent">
                    <f.icon className="size-6 text-primary" />
                    <h3 className="font-bold uppercase tracking-wider text-foreground">{f.title}</h3>
                    <p className="text-meta text-muted-foreground">{f.body}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-1 text-label uppercase tracking-wider text-primary opacity-70 transition-opacity group-hover:opacity-100">
                      open <ArrowRight className="size-3" />
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <SectionTitle eyebrow="how it works" title="From wallet to working agent in three steps" />
            <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <motion.li key={s.n} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }} className="border border-border bg-panel p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center border border-primary text-label font-bold text-primary">{s.n}</span>
                    <h3 className="font-bold uppercase tracking-wider text-foreground">{s.title}</h3>
                  </div>
                  <p className="text-meta text-muted-foreground">{s.body}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* What's live */}
        <section id="status" className="scroll-mt-16 border-t border-border bg-panel/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <SectionTitle eyebrow="build status" title="What's live today, and what's simulated">
              This is an early build. Here is exactly what touches the real chain, so nothing surprises you.
            </SectionTitle>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <motion.div {...fadeUp} className="border border-positive/50 bg-panel p-5">
                <h3 className="mb-3 text-label font-bold uppercase tracking-[0.18em] text-positive">live</h3>
                <ul className="space-y-2 text-meta">
                  {LIVE.map((l) => (
                    <li key={l} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-positive" />{l}</li>
                  ))}
                </ul>
              </motion.div>
              <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="border border-border bg-panel p-5">
                <h3 className="mb-3 text-label font-bold uppercase tracking-[0.18em] text-muted-foreground">simulated</h3>
                <ul className="space-y-2 text-meta text-muted-foreground">
                  {SIMULATED.map((l) => (
                    <li key={l} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0" />{l}</li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border">
          <motion.div {...fadeUp} className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between lg:py-20">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Open the terminal.</h2>
              <p className="mt-2 text-muted-foreground">Start with test SOL, or connect your own wallet. It only reads your address and balance.</p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button size="lg" variant="outline" className="h-11 border-cyan/70 px-5 text-cyan hover:border-cyan hover:text-cyan" onClick={tryTestMode}>
                <FlaskConical /> {isTest ? "continue in test mode" : "try test mode"}
              </Button>
              <Button asChild size="lg" className="h-11 px-5">
                <Link to={connected ? "/dashboard" : "/launches"}>
                  <Wallet /> {connected ? "go to dashboard" : "open the terminal"}
                </Link>
              </Button>
            </div>
          </motion.div>
        </section>

        <footer className="border-t border-border bg-panel">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-label uppercase tracking-wider text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Logo />
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              <Link to="/launches" className="hover:text-primary">Launch feed</Link>
              <Link to="/dashboard" className="hover:text-primary">Dashboard</Link>
              <Link to="/create" className="hover:text-primary">Create agent</Link>
              <Link to="/marketplace" className="hover:text-primary">Marketplace</Link>
            </nav>
            <span>v0.9.4-beta · demo build</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
