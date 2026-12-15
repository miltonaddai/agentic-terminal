import { useCallback, useEffect, useRef, useState } from "react"
import { useWallet } from "@solana/wallet-adapter-react"
import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base"
import { Check, Copy, ExternalLink, FlaskConical, LogOut, RefreshCw, Repeat, RotateCcw, Wallet, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { REAL_WALLETS_ENABLED, WALLET_INSTALL_LINKS, clusterLabel, explorerAddressUrl, formatSol, shortAddress } from "@/lib/solana/config"
import { useChainStatus, useIsTestWallet, useWalletBalance, useWalletError } from "@/lib/solana/provider"
import { TEST_WALLET_NAME, TEST_WALLET_START_SOL, resetTestBalance } from "@/lib/solana/test-wallet"
import { cn } from "@/lib/utils"

/** Connects the built-in test wallet. Safe to call while another wallet is connected (switches). */
export function useConnectTestWallet() {
  const { select, wallet, connect, connected } = useWallet()
  return useCallback(() => {
    if (wallet?.adapter.name === TEST_WALLET_NAME) {
      if (!connected) connect().catch(() => {})
    } else select(TEST_WALLET_NAME) // autoConnect connects on select
  }, [select, wallet, connect, connected])
}

/** Small "TEST" tag shown wherever the test wallet's address or balance appears. */
export function TestBadge({ className }: { className?: string }) {
  return (
    <span className={cn("border border-cyan/70 px-1 text-tiny font-bold uppercase leading-4 tracking-wider text-cyan", className)} title="Test mode: simulated wallet and balance">
      test
    </span>
  )
}

/** Wallet picker. Lists wallets detected in this browser (links to installs when there are none) and test mode. */
export function WalletDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { wallets, select, wallet, connect, connecting, connected, publicKey } = useWallet()
  const { error, clear } = useWalletError()
  const [pending, setPending] = useState<string | null>(null)
  // Account connected when the dialog opened ("change wallet" opens it while connected).
  const openedWith = useRef<string | null>(null)
  const account = connected ? (publicKey?.toBase58() ?? null) : null

  const detected = wallets.filter(
    (w) => w.adapter.name !== TEST_WALLET_NAME && (w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable)
  )
  const testBusy = connecting && pending === TEST_WALLET_NAME
  const testActive = connected && wallet?.adapter.name === TEST_WALLET_NAME

  useEffect(() => {
    if (open) {
      openedWith.current = account
      clear()
    }
    // Only on open: `account` changing while open is what the next effect reacts to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    if (open && account && account !== openedWith.current) onOpenChange(false)
  }, [account, open, onOpenChange])
  useEffect(() => {
    if (!connecting) setPending(null)
  }, [connecting])

  const choose = (name: WalletName) => {
    if (!REAL_WALLETS_ENABLED && name !== TEST_WALLET_NAME) return
    clear()
    if (connected && wallet?.adapter.name === name) return onOpenChange(false)
    setPending(name)
    // Selecting a wallet triggers an interactive connect (autoConnect is on). If it is already
    // the selected wallet (e.g. after a rejected request), call connect directly.
    if (wallet?.adapter.name === name) connect().catch(() => {})
    else select(name)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>// connect wallet</DialogTitle>
          <DialogDescription>
            {REAL_WALLETS_ENABLED
              ? "Connect a Solana wallet. The terminal only reads your address and balance; it never asks you to sign."
              : "Only test mode is available for now. Real wallet connection is coming soon."}
          </DialogDescription>
        </DialogHeader>

        <div className="p-2">
          <div
            aria-disabled={!REAL_WALLETS_ENABLED}
            className={cn(!REAL_WALLETS_ENABLED && "pointer-events-none select-none opacity-40 grayscale")}
          >
          {!REAL_WALLETS_ENABLED && (
            <div className="mb-1.5 text-label uppercase tracking-[0.18em] text-muted-foreground">wallets · coming soon</div>
          )}
          {detected.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {detected.map((w) => {
                const busy = connecting && pending === w.adapter.name
                return (
                  <li key={w.adapter.name}>
                    <button
                      onClick={() => choose(w.adapter.name)}
                      disabled={connecting || !REAL_WALLETS_ENABLED}
                      tabIndex={REAL_WALLETS_ENABLED ? undefined : -1}
                      className="flex w-full cursor-pointer items-center gap-3 border border-border px-3 py-2.5 text-left transition-colors hover:border-primary hover:bg-accent disabled:cursor-wait disabled:opacity-60"
                    >
                      <img src={w.adapter.icon} alt="" className="size-6" />
                      <span className="text-xs uppercase tracking-wider">{w.adapter.name}</span>
                      <span className="ml-auto text-label uppercase tracking-wider text-muted-foreground">
                        {busy ? <Loader2 className="size-3.5 animate-spin text-primary" /> : REAL_WALLETS_ENABLED ? "detected" : "disabled"}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="space-y-2 p-2 text-meta">
              <p className="text-muted-foreground">
                {REAL_WALLETS_ENABLED ? "No Solana wallet was found in this browser. Install one, then reload this page:" : "Supported wallets:"}
              </p>
              <ul className="flex flex-col gap-1">
                {WALLET_INSTALL_LINKS.map((l) => (
                  <li key={l.name}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      tabIndex={REAL_WALLETS_ENABLED ? undefined : -1}
                      className="flex items-center justify-between border border-border px-3 py-2 text-xs uppercase tracking-wider transition-colors hover:border-primary hover:bg-accent"
                    >
                      {l.name} <ExternalLink className="size-3.5 text-muted-foreground" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          </div>

          <div className="mt-3 border-t border-border pt-3">
            <div className="mb-1.5 flex items-center gap-2 text-label uppercase tracking-[0.18em] text-muted-foreground">
              <FlaskConical className="size-3.5 text-cyan" /> test mode
            </div>
            <button
              onClick={() => choose(TEST_WALLET_NAME)}
              disabled={connecting}
              className="flex w-full cursor-pointer items-center gap-3 border border-dashed border-cyan/60 px-3 py-2.5 text-left transition-colors hover:border-cyan hover:bg-accent disabled:cursor-wait disabled:opacity-60"
            >
              <FlaskConical className="size-6 shrink-0 text-cyan" />
              <span className="min-w-0">
                <span className="block text-xs uppercase tracking-wider">use test wallet</span>
                <span className="block text-label text-muted-foreground">
                  {TEST_WALLET_START_SOL} simulated SOL. No extension, no private key; it cannot sign or send anything.
                </span>
              </span>
              <span className="ml-auto shrink-0 text-label uppercase tracking-wider text-muted-foreground">
                {testBusy ? <Loader2 className="size-3.5 animate-spin text-cyan" /> : testActive ? "connected" : null}
              </span>
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 border border-negative/70 px-3 py-2 text-meta text-negative">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Header control: "connect wallet" when disconnected, address + live balance menu when connected. */
export function WalletButton({ className }: { className?: string }) {
  const { publicKey, wallet, connected, connecting, disconnect } = useWallet()
  const { sol, loading, error, refresh } = useWalletBalance()
  const { cluster } = useChainStatus()
  const isTest = useIsTestWallet()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!connected || !publicKey) {
    return (
      <>
        <Button size="sm" className={cn("h-8 lg:h-7", className)} onClick={() => setDialogOpen(true)} disabled={connecting}>
          {connecting ? <Loader2 className="animate-spin" /> : <Wallet />}
          <span className="hidden sm:inline">{connecting ? "connecting…" : "connect wallet"}</span>
          <span className="sm:hidden">{connecting ? "…" : "connect"}</span>
        </Button>
        <WalletDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </>
    )
  }

  const address = publicKey.toBase58()
  const balanceText = error ? "balance n/a" : sol === null ? "…" : `${formatSol(sol)} SOL`
  const copy = async () => {
    await navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "flex h-8 cursor-pointer items-center gap-2 border border-border px-2 text-meta uppercase tracking-wider whitespace-nowrap transition-colors hover:border-primary data-[state=open]:border-primary lg:h-7",
              className
            )}
            aria-label={`Wallet ${address}`}
          >
            {isTest ? <TestBadge /> : wallet && <img src={wallet.adapter.icon} alt="" className="size-4" />}
            <span className="normal-case">{shortAddress(address)}</span>
            <span className="hidden text-muted-foreground sm:inline">|</span>
            <span className={cn("hidden tabular-nums sm:inline", error && "text-negative")} title={error ?? undefined}>
              {balanceText}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>
            {isTest ? "Test wallet · simulated" : `${wallet?.adapter.name} · ${cluster ? clusterLabel[cluster] : "…"}`}
          </DropdownMenuLabel>
          <div className="px-2 pb-2">
            <div className="break-all text-label text-foreground">{address}</div>
            <div className={cn("mt-1 text-sm font-bold tabular-nums", error ? "text-negative" : "text-primary")}>
              {error ? "Balance unavailable" : sol === null ? "loading…" : `${formatSol(sol)} SOL`}
            </div>
            {error && <div className="mt-0.5 text-label text-muted-foreground">{error}</div>}
            {isTest && <div className="mt-1 text-label text-muted-foreground">Test SOL only. This wallet cannot sign or send transactions.</div>}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); copy() }}>
            {copied ? <Check /> : <Copy />} {copied ? "copied" : "copy address"}
          </DropdownMenuItem>
          {isTest ? (
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); resetTestBalance() }}>
              <RotateCcw /> reset to {TEST_WALLET_START_SOL} test SOL
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={(e) => { e.preventDefault(); refresh() }}>
                <RefreshCw className={cn(loading && "animate-spin")} /> refresh balance
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={explorerAddressUrl(address, cluster ?? "mainnet-beta")} target="_blank" rel="noreferrer">
                  <ExternalLink /> view on explorer
                </a>
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={() => setDialogOpen(true)}>
            <Repeat /> change wallet
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => disconnect().catch(() => {})}>
            <LogOut /> disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <WalletDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}
