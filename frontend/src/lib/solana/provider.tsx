import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ConnectionProvider, WalletProvider, useConnection, useWallet } from "@solana/wallet-adapter-react"
import type { WalletError } from "@solana/wallet-adapter-base"
import { LAMPORTS_PER_SOL, type ConnectionConfig } from "@solana/web3.js"
import { REAL_WALLETS_ENABLED, RPC_ENDPOINT, WALLET_STORAGE_KEY, clusterFromGenesis, type Cluster } from "./config"
import { TEST_WALLET_NAME, testWalletAdapter, useTestAccount } from "./test-wallet"

const connectionConfig: ConnectionConfig = { commitment: "confirmed", disableRetryOnRateLimit: true }

const SLOT_POLL_MS = 5_000
const BALANCE_POLL_MS = 20_000

/* ---------------- Network status: real slot, latency and cluster from the RPC ---------------- */

export type ChainStatus = {
  state: "connecting" | "online" | "offline"
  slot: number | null
  latencyMs: number | null
  cluster: Cluster | null
  error: string | null
}

const ChainStatusContext = createContext<ChainStatus>({ state: "connecting", slot: null, latencyMs: null, cluster: null, error: null })

function ChainStatusProvider({ children }: { children: ReactNode }) {
  const { connection } = useConnection()
  const [status, setStatus] = useState<ChainStatus>({ state: "connecting", slot: null, latencyMs: null, cluster: null, error: null })

  useEffect(() => {
    let cancelled = false
    connection
      .getGenesisHash()
      .then((hash) => !cancelled && setStatus((s) => ({ ...s, cluster: clusterFromGenesis(hash) })))
      .catch(() => {})

    const poll = async () => {
      if (document.hidden) return
      const started = performance.now()
      try {
        const slot = await connection.getSlot()
        if (!cancelled) setStatus((s) => ({ ...s, state: "online", slot, latencyMs: Math.round(performance.now() - started), error: null }))
      } catch (err) {
        if (!cancelled) setStatus((s) => ({ ...s, state: "offline", latencyMs: null, error: err instanceof Error ? err.message : String(err) }))
      }
    }
    poll()
    const id = setInterval(poll, SLOT_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [connection])

  return <ChainStatusContext.Provider value={status}>{children}</ChainStatusContext.Provider>
}

export const useChainStatus = () => useContext(ChainStatusContext)

/* ---------------- Connected wallet balance ---------------- */

export type WalletBalance = { sol: number | null; loading: boolean; error: string | null; refresh: () => void }

const BalanceContext = createContext<WalletBalance>({ sol: null, loading: false, error: null, refresh: () => {} })

/** True while the built-in test wallet (simulated balance, cannot sign) is connected. */
export function useIsTestWallet() {
  const { wallet, connected } = useWallet()
  return connected && wallet?.adapter.name === TEST_WALLET_NAME
}

function BalanceProvider({ children }: { children: ReactNode }) {
  const isTest = useIsTestWallet()
  return isTest ? <TestBalanceProvider>{children}</TestBalanceProvider> : <ChainBalanceProvider>{children}</ChainBalanceProvider>
}

/** Test mode: the balance is simulated test SOL, never read from the chain. */
function TestBalanceProvider({ children }: { children: ReactNode }) {
  const { sol } = useTestAccount()
  const value = useMemo(() => ({ sol, loading: false, error: null, refresh: () => {} }), [sol])
  return <BalanceContext.Provider value={value}>{children}</BalanceContext.Provider>
}

function ChainBalanceProvider({ children }: { children: ReactNode }) {
  const { connection } = useConnection()
  const { publicKey } = useWallet()
  const [sol, setSol] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)

  const refresh = useCallback(async () => {
    if (!publicKey) return
    const id = ++requestId.current
    setLoading(true)
    try {
      const lamports = await connection.getBalance(publicKey)
      if (id === requestId.current) {
        setSol(lamports / LAMPORTS_PER_SOL)
        setError(null)
      }
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : String(err))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [connection, publicKey])

  useEffect(() => {
    requestId.current++
    setSol(null)
    setError(null)
    if (!publicKey) return
    refresh()
    const id = setInterval(() => !document.hidden && refresh(), BALANCE_POLL_MS)
    const onFocus = () => refresh()
    window.addEventListener("focus", onFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener("focus", onFocus)
    }
  }, [publicKey, refresh])

  const value = useMemo(() => ({ sol, loading, error, refresh }), [sol, loading, error, refresh])
  return <BalanceContext.Provider value={value}>{children}</BalanceContext.Provider>
}

export const useWalletBalance = () => useContext(BalanceContext)

/* ---------------- Last wallet error, for the connect dialog ---------------- */

type WalletErrorState = { error: string | null; clear: () => void }
const WalletErrorContext = createContext<WalletErrorState>({ error: null, clear: () => {} })
export const useWalletError = () => useContext(WalletErrorContext)

function describeWalletError(err: WalletError) {
  const msg = err.message || err.name
  if (/reject|declin|cancel/i.test(msg)) return "Connection request was rejected in the wallet."
  return msg
}

/* ---------------- Root provider ---------------- */

const WALLETS = [testWalletAdapter]

// While real wallets are disabled, forget a real wallet remembered from an earlier visit so
// autoConnect cannot reconnect it. The test wallet is still remembered across reloads.
if (!REAL_WALLETS_ENABLED) {
  try {
    const saved = localStorage.getItem(WALLET_STORAGE_KEY)
    if (saved && JSON.parse(saved) !== TEST_WALLET_NAME) localStorage.removeItem(WALLET_STORAGE_KEY)
  } catch {
    localStorage.removeItem(WALLET_STORAGE_KEY)
  }
}

export function SolanaProvider({ children }: { children: ReactNode }) {
  const [error, setError] = useState<string | null>(null)
  const onError = useCallback((err: WalletError) => {
    console.warn("[wallet]", err)
    setError(describeWalletError(err))
  }, [])
  const errorValue = useMemo(() => ({ error, clear: () => setError(null) }), [error])

  // Wallets implementing the Wallet Standard (Phantom, Solflare, Backpack, …) are detected
  // automatically, and Solana Mobile Wallet Adapter is added on mobile. The only adapter listed
  // here is the built-in test wallet (test mode).
  return (
    <ConnectionProvider endpoint={RPC_ENDPOINT} config={connectionConfig}>
      <WalletProvider wallets={WALLETS} autoConnect onError={onError} localStorageKey={WALLET_STORAGE_KEY}>
        <WalletErrorContext.Provider value={errorValue}>
          <ChainStatusProvider>
            <BalanceProvider>{children}</BalanceProvider>
          </ChainStatusProvider>
        </WalletErrorContext.Provider>
      </WalletProvider>
    </ConnectionProvider>
  )
}
