/**
 * Solana RPC configuration.
 *
 * By default the browser talks to the backend proxy at /api/rpc (see backend/src/rpc.ts),
 * because the public mainnet RPC rejects browser requests and private provider URLs carry
 * API keys. Set VITE_SOLANA_RPC_URL only for an endpoint that is safe to expose publicly.
 */
const envRpc = import.meta.env.VITE_SOLANA_RPC_URL as string | undefined

export const RPC_ENDPOINT = envRpc?.trim() || `${window.location.origin}/api/rpc`

/**
 * Real wallet extensions (Phantom, Solflare, …) are shown but disabled for now: only the
 * built-in test wallet can connect. Flip to true to turn real wallet connection back on.
 */
export const REAL_WALLETS_ENABLED = false

/** localStorage key where the wallet adapter remembers the last selected wallet. */
export const WALLET_STORAGE_KEY = "agentic-terminal:wallet"

export type Cluster = "mainnet-beta" | "devnet" | "testnet" | "stub" | "unknown"

/** The network is identified from the RPC itself, so the label can never disagree with the data. */
const GENESIS_HASHES: Record<string, Cluster> = {
  "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d": "mainnet-beta",
  EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG: "devnet",
  "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY": "testnet",
  // Reported by the backend's stub RPC (backend/src/rpcStub.ts) when no SOLANA_RPC_URL is set.
  "agentic-terminal-stub-rpc": "stub",
}

export const clusterFromGenesis = (hash: string): Cluster => GENESIS_HASHES[hash] ?? "unknown"

export const clusterLabel: Record<Cluster, string> = {
  "mainnet-beta": "mainnet",
  devnet: "devnet",
  testnet: "testnet",
  stub: "stub rpc",
  unknown: "custom",
}

export function explorerAddressUrl(address: string, cluster: Cluster) {
  const q = cluster === "devnet" || cluster === "testnet" ? `?cluster=${cluster}` : ""
  return `https://explorer.solana.com/address/${address}${q}`
}

/** Where to send people who have no Solana wallet installed. */
export const WALLET_INSTALL_LINKS = [
  { name: "Phantom", url: "https://phantom.com/download" },
  { name: "Solflare", url: "https://solflare.com/download" },
  { name: "Backpack", url: "https://backpack.app/download" },
]

export const shortAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`

export const formatSol = (sol: number) =>
  sol.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: sol < 1 ? 4 : 2 })
