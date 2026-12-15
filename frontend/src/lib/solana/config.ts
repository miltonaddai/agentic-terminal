/**
 * Solana RPC configuration.
 *
 * By default the browser talks to the backend proxy at /api/rpc (see backend/src/rpc.ts),
 * because the public mainnet RPC rejects browser requests and private provider URLs carry
 * API keys. Set VITE_SOLANA_RPC_URL only for an endpoint that is safe to expose publicly.
 */
const envRpc = import.meta.env.VITE_SOLANA_RPC_URL as string | undefined

export const RPC_ENDPOINT = envRpc?.trim() || `${window.location.origin}/api/rpc`

export type Cluster = "mainnet-beta" | "devnet" | "testnet" | "unknown"

/** The network is identified from the RPC itself, so the label can never disagree with the data. */
const GENESIS_HASHES: Record<string, Cluster> = {
  "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d": "mainnet-beta",
  EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG: "devnet",
  "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY": "testnet",
}

export const clusterFromGenesis = (hash: string): Cluster => GENESIS_HASHES[hash] ?? "unknown"

export const clusterLabel: Record<Cluster, string> = {
  "mainnet-beta": "mainnet",
  devnet: "devnet",
  testnet: "testnet",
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
