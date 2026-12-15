import { useEffect, useRef, useState } from "react"
import { Link, useLocation, useOutlet } from "react-router-dom"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import {
  LayoutGrid,
  Bot,
  PlusSquare,
  Trophy,
  Radar,
  LineChart,
  Terminal,
  Wifi,
  WifiOff,
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { useTheme } from "@/lib/theme"
import { TestBadge, WalletButton } from "@/components/wallet/WalletButton"
import { useWallet } from "@solana/wallet-adapter-react"
import { clusterLabel, formatSol, shortAddress } from "@/lib/solana/config"
import { useChainStatus, useIsTestWallet, useWalletBalance } from "@/lib/solana/provider"

type NavItem = { to: string; label: string; code: string; icon: typeof LayoutGrid; match: (path: string) => boolean }

const nav: NavItem[] = [
  { to: "/launches", label: "Launch Feed", code: "F1", icon: Radar, match: (p) => p.startsWith("/launches") },
  { to: "/dashboard", label: "Dashboard", code: "F2", icon: LayoutGrid, match: (p) => p === "/dashboard" },
  { to: "/agents/agt-001", label: "Agent Detail", code: "F3", icon: Bot, match: (p) => p.startsWith("/agents") },
  { to: "/create", label: "Create Agent", code: "F4", icon: PlusSquare, match: (p) => p.startsWith("/create") },
  { to: "/marketplace", label: "Marketplace", code: "F5", icon: Trophy, match: (p) => p.startsWith("/marketplace") },
  { to: "/backtest", label: "Backtest", code: "F6", icon: LineChart, match: (p) => p.startsWith("/backtest") },
]

const pageTransition = { duration: 0.2, ease: [0.22, 1, 0.36, 1] } as const
const indicatorSpring = { type: "spring", stiffness: 520, damping: 42 } as const

function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const utc = now.toISOString().slice(11, 19)
  const local = now.toLocaleTimeString("en-US", { hour12: false, timeZoneName: "short" })
  return (
    <span className="tabular-nums" title={`local ${local}`}>
      {utc} UTC<span className="hidden sm:inline"> · local {local}</span>
    </span>
  )
}

/** Nav links with a highlight that slides between items. `layoutId` must differ per instance. */
function NavItems({ layoutId, onNavigate }: { layoutId: string; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  return (
    <nav className="flex flex-col">
      {nav.map((n) => {
        const active = n.match(pathname)
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-2 border-b border-border/40 px-3 py-3 text-xs uppercase tracking-wider transition-colors lg:py-2",
              active ? "text-primary-foreground" : "text-foreground hover:bg-accent hover:text-primary"
            )}
          >
            {active && <motion.span layoutId={layoutId} className="absolute inset-0 bg-primary" transition={indicatorSpring} />}
            <span className={cn("relative text-label", active ? "text-primary-foreground/60" : "text-muted-foreground")}>{n.code}</span>
            <n.icon className="relative size-3.5" />
            <span className="relative">{n.label}</span>
            {active && <span className="relative ml-auto blink">▮</span>}
          </Link>
        )
      })}
    </nav>
  )
}

/** Real RPC connection state: online/offline, cluster and measured latency. */
function RpcStatus({ className }: { className?: string }) {
  const { state, cluster, latencyMs, error } = useChainStatus()
  const tone = state === "online" ? "text-positive" : state === "offline" ? "text-negative" : "text-muted-foreground"
  const label = state === "online" ? (cluster ? clusterLabel[cluster] : "online") : state === "offline" ? "rpc offline" : "connecting"
  return (
    <span className={cn("flex items-center gap-1.5", tone, className)} title={error ?? (latencyMs !== null ? `RPC ${latencyMs}ms` : undefined)}>
      {state === "offline" ? <WifiOff className="size-3.5" /> : <Wifi className={cn("size-3.5", state === "connecting" && "animate-pulse")} />}
      <span className="hidden sm:inline">{label}</span>
    </span>
  )
}

function NetworkPanel({ onNavigate }: { onNavigate?: () => void }) {
  const { state, slot, latencyMs, cluster } = useChainStatus()
  const { publicKey, connected } = useWallet()
  const { sol, error } = useWalletBalance()
  const isTest = useIsTestWallet()
  return (
    <div className="mt-auto border-t border-border p-3 text-label uppercase tracking-wider">
      <div className="mb-2 text-muted-foreground">// network</div>
      <dl className="space-y-1">
        <div className="flex justify-between"><dt className="text-muted-foreground">Cluster</dt><dd>{cluster ? clusterLabel[cluster] : "…"}</dd></div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">RPC</dt>
          <dd className={state === "online" ? "text-positive" : state === "offline" ? "text-negative" : ""}>
            {state === "online" ? `${latencyMs}ms` : state}
          </dd>
        </div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Slot</dt><dd className="tabular-nums">{slot?.toLocaleString() ?? "…"}</dd></div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Wallet</dt>
          <dd className={cn("flex items-center gap-1.5", connected ? "text-cyan normal-case" : "text-muted-foreground")}>
            {isTest && <TestBadge />}
            {connected && publicKey ? shortAddress(publicKey.toBase58()) : "not connected"}
          </dd>
        </div>
        {connected && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Balance</dt>
            <dd className="tabular-nums">{error ? "n/a" : sol === null ? "…" : `${formatSol(sol)} SOL`}</dd>
          </div>
        )}
      </dl>
      <Button asChild variant="outline" size="sm" className="mt-3 w-full">
        <Link to="/create" onClick={onNavigate}>+ new agent</Link>
      </Button>
    </div>
  )
}

export default function Shell() {
  const { theme, toggle } = useTheme()
  const location = useLocation()
  const outlet = useOutlet()
  const mainRef = useRef<HTMLElement>(null)
  const [navOpen, setNavOpen] = useState(false)
  const chain = useChainStatus()

  // On mobile the page itself scrolls: start each page at the top, and close the drawer.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
    setNavOpen(false)
  }, [location.pathname])

  const themeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode"

  return (
    <MotionConfig reducedMotion="user">
      <div className="scanlines flex h-dvh w-screen flex-col overflow-hidden bg-surface text-foreground">
        {/* Top bar */}
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-panel px-2 sm:gap-4 sm:px-3 lg:h-11">
          <Sheet open={navOpen} onOpenChange={setNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9 lg:hidden" aria-label="Open navigation">
                <Menu className="size-5!" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 max-w-[85vw] p-0">
              <SheetHeader>
                <SheetTitle>// navigation</SheetTitle>
                <SheetDescription className="sr-only">Move between terminal pages</SheetDescription>
              </SheetHeader>
              <NavItems layoutId="nav-active-mobile" onNavigate={() => setNavOpen(false)} />
              <NetworkPanel onNavigate={() => setNavOpen(false)} />
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex shrink-0 items-center gap-2" title="Home">
            <Terminal className="size-4 shrink-0 text-primary" />
            <span className="text-sm font-bold tracking-[0.25em] text-primary glow">AGENTIC</span>
            <span className="hidden text-sm tracking-[0.25em] text-muted-foreground sm:inline">TERMINAL</span>
            <Badge variant="dim" className="hidden xl:inline-flex">v0.9.4-beta</Badge>
          </Link>
          <div className="relative hidden min-w-0 flex-1 lg:block lg:max-w-60 xl:max-w-80">
            <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="search agents, tokens, wallets…  [ / ]" className="pl-7" />
          </div>
          <div className="ml-auto flex items-center gap-1 text-meta uppercase tracking-wider sm:gap-4">
            <RpcStatus />
            <Button variant="ghost" size="icon" className="size-9 lg:size-7" onClick={toggle} title={themeLabel} aria-label={themeLabel}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
            <Button variant="ghost" size="icon" className="hidden size-9 sm:inline-flex lg:size-7" aria-label="Notifications">
              <Bell />
            </Button>
            <WalletButton />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {/* Side nav (desktop) */}
          <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-panel lg:flex">
            <div className="border-b border-border px-3 py-2 text-label uppercase tracking-[0.2em] text-muted-foreground">
              // navigation
            </div>
            <NavItems layoutId="nav-active" />
            <NetworkPanel />
          </aside>

          {/* Page: scrolls as a whole on mobile, fixed-height terminal panes on desktop */}
          <main ref={mainRef} className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto lg:overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                className="flex flex-col lg:min-h-0 lg:flex-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.12, ease: "easeIn" } }}
                transition={pageTransition}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Status bar */}
        <footer className="flex h-6 shrink-0 items-center gap-4 overflow-hidden border-t border-border bg-panel px-3 text-label uppercase tracking-wider whitespace-nowrap text-muted-foreground">
          <span className="text-primary">agentic@terminal:~$</span>
          <span className="hidden sm:inline">slot <span className="tabular-nums text-primary">{chain.slot?.toLocaleString() ?? "…"}</span></span>
          <span className="hidden md:inline">rpc {chain.state === "online" ? `${chain.latencyMs}ms` : chain.state}</span>
          <span className="hidden lg:inline">{chain.cluster ? clusterLabel[chain.cluster] : ""}</span>
          <span className="ml-auto"><Clock /></span>
          <span className="blink text-primary">▮</span>
        </footer>
      </div>
    </MotionConfig>
  )
}
