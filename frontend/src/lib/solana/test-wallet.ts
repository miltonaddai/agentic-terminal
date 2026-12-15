/**
 * Test mode: a built-in wallet for trying the terminal without a browser extension.
 *
 * It plugs into the wallet adapter like any other wallet, so every page sees a normal
 * connection. It has a random public address and no private key (the key is discarded at
 * creation), so it cannot sign or send anything. Its balance is simulated test SOL kept in
 * localStorage: simulated buys and deploys spend from it, and it can be reset at any time.
 */
import { useSyncExternalStore } from "react"
import {
  BaseWalletAdapter,
  WalletNotConnectedError,
  WalletReadyState,
  WalletSendTransactionError,
  type SupportedTransactionVersions,
  type WalletName,
} from "@solana/wallet-adapter-base"
import { Keypair, PublicKey } from "@solana/web3.js"

export const TEST_WALLET_NAME = "Test Wallet" as WalletName<"Test Wallet">
export const TEST_WALLET_START_SOL = 100

const STORAGE_KEY = "agentic-terminal:test-wallet"

// Amber flask on black, as a data URI so it needs no extra request.
const ICON =
  "data:image/svg+xml;base64," +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#0a0a0a"/><path d="M12.5 6.5h7M14 6.5v7L8.5 23.4A2 2 0 0 0 10.3 26.5h11.4a2 2 0 0 0 1.8-3.1L18 13.5v-7" fill="none" stroke="#ffb000" stroke-width="2.2" stroke-linejoin="round"/><path d="M11.2 20h9.6l2 3.6H9.2z" fill="#ffb000"/></svg>`
  )

/* ---------------- simulated account (address + test SOL) ---------------- */

type TestAccount = { address: string; sol: number }

function freshAccount(): TestAccount {
  // Only the public half is kept: there is never a key that could sign.
  return { address: Keypair.generate().publicKey.toBase58(), sol: TEST_WALLET_START_SOL }
}

function load(): TestAccount {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<TestAccount> | null
    if (raw && typeof raw.address === "string" && typeof raw.sol === "number" && Number.isFinite(raw.sol)) {
      new PublicKey(raw.address) // throws on a corrupt address
      return { address: raw.address, sol: Math.max(0, raw.sol) }
    }
  } catch {
    // Corrupt or unavailable storage: make a new account.
  }
  return freshAccount()
}

let account: TestAccount = load()
const listeners = new Set<() => void>()

function save(next: TestAccount) {
  account = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account))
  } catch {
    // Keep the in-memory copy.
  }
  listeners.forEach((l) => l())
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      account = load()
      listeners.forEach((l) => l())
    }
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useTestAccount = () => useSyncExternalStore(subscribe, () => account)

/** Spends simulated test SOL. Returns false (and spends nothing) when the balance is too low. */
export function spendTestSol(amount: number) {
  if (!(amount > 0) || amount > account.sol + 1e-9) return false
  save({ ...account, sol: Math.round((account.sol - amount) * 1e9) / 1e9 })
  return true
}

/** Refills the test balance; the address stays the same. */
export const resetTestBalance = () => save({ ...account, sol: TEST_WALLET_START_SOL })

/* ---------------- adapter ---------------- */

class TestWalletAdapter extends BaseWalletAdapter<"Test Wallet"> {
  name = TEST_WALLET_NAME
  url = "https://solana.com/developers"
  icon = ICON
  readyState = WalletReadyState.Loadable
  supportedTransactionVersions: SupportedTransactionVersions = null
  publicKey: PublicKey | null = null
  connecting = false

  async connect() {
    if (this.connected || this.connecting) return
    this.connecting = true
    try {
      await new Promise((r) => setTimeout(r, 250)) // feels like a wallet, keeps UI states honest
      this.publicKey = new PublicKey(account.address)
      this.emit("connect", this.publicKey)
    } finally {
      this.connecting = false
    }
  }

  async disconnect() {
    if (!this.publicKey) return
    this.publicKey = null
    this.emit("disconnect")
  }

  async sendTransaction(): Promise<never> {
    const err = this.publicKey ? new WalletSendTransactionError("The test wallet cannot sign or send transactions.") : new WalletNotConnectedError()
    this.emit("error", err)
    throw err
  }
}

/** One adapter for the whole app, passed to WalletProvider. */
export const testWalletAdapter = new TestWalletAdapter()
