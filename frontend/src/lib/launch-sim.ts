/**
 * Simulated token-launch feed (demo data). Tokens are invented: made-up names, fake
 * addresses and generated pixel-art avatars. Nothing here reflects a real token.
 *
 * Lifecycle: tokens launch in "new", move to "final" once the bonding curve is half full,
 * and to "migrated" when it completes.
 */

export type Stage = "new" | "final" | "migrated"

/** Launchpads a token can come from. Demo tags only: tokens are not read from these platforms. */
export const PROTOCOLS = ["Pump.fun", "LetsBonk", "Moonshot", "Meteora DBC", "Boop"] as const
export type Protocol = (typeof PROTOCOLS)[number]
const PROTOCOL_WEIGHTS = [0.55, 0.2, 0.1, 0.1, 0.05]
const pickProtocol = (): Protocol => {
  let r = rand()
  for (let i = 0; i < PROTOCOLS.length; i++) if ((r -= PROTOCOL_WEIGHTS[i]) < 0) return PROTOCOLS[i]
  return PROTOCOLS[0]
}

export type Token = {
  id: string
  ticker: string
  name: string
  address: string
  createdAt: number
  stageAt: number // when the token entered its current stage
  stage: Stage
  momentum: number // per-tick drift of market cap
  protocol: Protocol
  mcUsd: number
  liquidityUsd: number
  liqRatio: number // liquidity as a share of market cap
  viewers: number // people watching the token right now
  volUsd: number
  netBuyUsd: number
  feesSol: number
  buys: number
  sells: number
  holders: number
  proTraders: number
  bondingPct: number
  socials: { website: boolean; x: boolean; telegram: boolean }
  top10Pct: number
  devPct: number
  snipersPct: number
  insidersPct: number
  bundlersPct: number
  dexPaid: boolean
}

/** Market cap at which the bonding curve completes and the token migrates. */
export const GRADUATION_MC = 69_000
const FINAL_STRETCH_PCT = 50
/** Fixed demo conversion; this feed has no price oracle. */
const SOL_USD = 150
const FEE_RATE = 0.0125

export const STAGE_LIMITS: Record<Stage, number> = { new: 30, final: 24, migrated: 24 }

/* ---------------- seeded randomness (also used by the avatars) ---------------- */

export function hashString(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = Math.random
const between = (min: number, max: number) => min + rand() * (max - min)
const int = (min: number, max: number) => Math.floor(between(min, max + 1))
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)]
const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5 // cheap ~N(0, 0.5)

/* ---------------- invented names ---------------- */

const ADJECTIVES = [
  "Pixel", "Turbo", "Lunar", "Neon", "Glitch", "Cosmic", "Fuzzy", "Quantum", "Retro", "Hyper",
  "Velvet", "Solar", "Sleepy", "Grumpy", "Spicy", "Tiny", "Mega", "Jelly", "Laser", "Cyber",
  "Bubble", "Disco", "Frosty", "Wobbly", "Rusty", "Sneaky", "Crispy", "Static", "Fizzy", "Nimbus",
] as const
const NOUNS = [
  "Toad", "Moth", "Goose", "Crab", "Yeti", "Bean", "Noodle", "Pickle", "Waffle", "Cactus",
  "Otter", "Gecko", "Badger", "Lobster", "Walrus", "Turnip", "Comet", "Pebble", "Kettle", "Muffin",
  "Squid", "Parrot", "Beetle", "Mango", "Dumpling", "Robot", "Wizard", "Gnome", "Nugget", "Pretzel",
] as const

const usedTickers = new Set<string>()

function inventName() {
  for (let i = 0; i < 20; i++) {
    const adj = pick(ADJECTIVES)
    const noun = pick(NOUNS)
    const style = rand()
    const ticker =
      style < 0.4
        ? (adj[0] + noun).toUpperCase().slice(0, 6)
        : style < 0.75
          ? noun.toUpperCase().slice(0, 6)
          : (adj.slice(0, 2) + noun.slice(0, 3)).toUpperCase()
    if (usedTickers.has(ticker)) continue
    usedTickers.add(ticker)
    return { ticker, name: `${adj} ${noun}` }
  }
  const ticker = `T${int(100, 999)}`
  return { ticker, name: `Token ${ticker}` }
}

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
/** Fake pump-style address: random base58 ending in "pump". Not a real account. */
const fakeAddress = () => Array.from({ length: 40 }, () => BASE58[Math.floor(rand() * BASE58.length)]).join("") + "pump"

/* ---------------- creation ---------------- */

let counter = 0

function bonding(mc: number) {
  return Math.min(100, (mc / GRADUATION_MC) * 100)
}

export function createToken(now: number, opts: { stage?: Stage; ageMs?: number } = {}): Token {
  const stage = opts.stage ?? "new"
  const ageMs = opts.ageMs ?? 0
  const { ticker, name } = inventName()
  const mcUsd =
    stage === "new" ? between(2_500, 9_000) : stage === "final" ? between(0.52, 0.97) * GRADUATION_MC : between(1.05, 12) * GRADUATION_MC
  const volUsd = mcUsd * between(0.1, stage === "new" ? 0.6 : 2.5)
  const trades = Math.max(1, Math.round(volUsd / between(25, 140)))
  const buys = Math.round(trades * between(0.5, 0.72))
  const risky = rand() < 0.25
  const createdAt = now - ageMs
  const liqRatio = stage === "migrated" ? between(0.08, 0.3) : between(0.22, 0.34)
  return {
    id: `tok-${++counter}-${Math.floor(rand() * 1e6)}`,
    ticker,
    name,
    address: fakeAddress(),
    createdAt,
    stageAt: stage === "new" ? createdAt : now - between(0, Math.min(ageMs, 30 * 60_000)),
    stage,
    protocol: pickProtocol(),
    momentum: between(-0.012, 0.03),
    mcUsd,
    liquidityUsd: mcUsd * liqRatio,
    liqRatio,
    viewers: Math.round(between(0, stage === "new" ? 25 : 300) * (risky ? 0.6 : 1)),
    volUsd,
    netBuyUsd: volUsd * between(-0.1, 0.35),
    feesSol: (volUsd * FEE_RATE) / SOL_USD,
    buys,
    sells: trades - buys,
    holders: Math.max(1, Math.round(buys * between(0.4, 0.9))),
    proTraders: Math.round(buys * between(0, 0.15)),
    bondingPct: bonding(mcUsd),
    socials: { website: rand() < 0.45, x: rand() < 0.7, telegram: rand() < 0.35 },
    top10Pct: risky ? between(35, 80) : between(8, 30),
    devPct: risky ? between(10, 40) : between(0, 6),
    snipersPct: risky ? between(10, 45) : between(0, 8),
    insidersPct: risky ? between(10, 50) : between(0, 8),
    bundlersPct: risky ? between(20, 70) : between(0, 12),
    dexPaid: stage === "migrated" ? rand() < 0.6 : rand() < 0.1,
  }
}

export function seedTokens(now: number): Token[] {
  const tokens: Token[] = []
  for (let i = 0; i < 18; i++) tokens.push(createToken(now, { stage: "new", ageMs: between(1_000, 4 * 60_000) }))
  for (let i = 0; i < 14; i++) tokens.push(createToken(now, { stage: "final", ageMs: between(5 * 60_000, 6 * 3_600_000) }))
  for (let i = 0; i < 14; i++) tokens.push(createToken(now, { stage: "migrated", ageMs: between(10 * 60_000, 5 * 86_400_000) }))
  return tokens
}

/* ---------------- one simulation tick ---------------- */

function trade(t: Token, now: number): Token {
  const volatility = t.stage === "new" ? 0.09 : t.stage === "final" ? 0.06 : 0.03
  const change = t.momentum + gauss() * volatility
  const mcUsd = Math.max(1_200, t.mcUsd * Math.exp(change))
  const tradeUsd = Math.abs(mcUsd - t.mcUsd) * between(1.5, 4) + between(10, 120)
  const n = int(1, t.stage === "new" ? 4 : 12)
  const buyShare = change > 0 ? between(0.55, 0.85) : between(0.2, 0.5)
  const newBuys = Math.round(n * buyShare)
  // Momentum drifts so tokens pump, stall and fade instead of moving in straight lines.
  const momentum = Math.max(-0.04, Math.min(0.06, t.momentum + gauss() * 0.006 - (t.momentum > 0.02 ? 0.002 : 0)))

  let { stage, stageAt } = t
  const bondingPct = stage === "migrated" ? 100 : bonding(mcUsd)
  if (stage === "new" && bondingPct >= FINAL_STRETCH_PCT) [stage, stageAt] = ["final", now]
  if (stage === "final" && bondingPct >= 100) [stage, stageAt] = ["migrated", now]

  return {
    ...t,
    stage,
    stageAt,
    momentum,
    mcUsd,
    liquidityUsd: mcUsd * t.liqRatio,
    viewers: Math.max(0, Math.round(t.viewers * (1 + change) + gauss() * 3)),
    bondingPct,
    volUsd: t.volUsd + tradeUsd,
    netBuyUsd: t.netBuyUsd + tradeUsd * (buyShare * 2 - 1),
    feesSol: t.feesSol + (tradeUsd * FEE_RATE) / SOL_USD,
    buys: t.buys + newBuys,
    sells: t.sells + (n - newBuys),
    holders: Math.max(1, t.holders + newBuys - int(0, n - newBuys)),
    proTraders: t.proTraders + (rand() < 0.08 ? 1 : 0),
    dexPaid: t.dexPaid || (stage === "migrated" && rand() < 0.01),
  }
}

/** Advance the feed by one tick: trade a subset of tokens, launch new ones, cap each column. */
export function step(tokens: Token[], now: number): Token[] {
  let next = tokens.map((t) => {
    const activity = t.stage === "new" ? 0.45 : t.stage === "final" ? 0.35 : 0.2
    return rand() < activity ? trade(t, now) : t
  })
  const launches = rand() < 0.65 ? (rand() < 0.25 ? 2 : 1) : 0
  for (let i = 0; i < launches; i++) next.unshift(createToken(now))

  // Keep the newest tokens in each column; release tickers of dropped ones.
  const kept: Token[] = []
  const counts: Record<Stage, number> = { new: 0, final: 0, migrated: 0 }
  for (const t of [...next].sort((a, b) => b.stageAt - a.stageAt)) {
    if (counts[t.stage]++ < STAGE_LIMITS[t.stage]) kept.push(t)
    else usedTickers.delete(t.ticker)
  }
  const keep = new Set(kept.map((t) => t.id))
  next = next.filter((t) => keep.has(t.id))
  return next
}

/* ---------------- formatting ---------------- */

export function formatAge(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

export function formatUsd(v: number) {
  const abs = Math.abs(v)
  const sign = v < 0 ? "-" : ""
  if (abs < 1_000) return `${sign}$${Math.round(abs)}`
  return `${sign}$${Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: abs < 10_000 ? 2 : 1 }).format(abs)}`
}

export const shortTokenAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`
