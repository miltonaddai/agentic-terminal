// Static mock data for the Agentic Terminal UI. No database, no real logic.

export type Strategy = "New-Launch Sniper" | "Whale Copy-Trade" | "Perp Mean Reversion";
export type AgentStatus = "LIVE" | "PAUSED" | "HALTED" | "BACKTESTING";

export interface Agent {
  id: string;
  name: string;
  strategy: Strategy;
  status: AgentStatus;
  wallet: string;
  balanceSol: number;
  pnl24hPct: number;
  pnl30dPct: number;
  spentTodaySol: number;
  spendingCapSol: number;
  openPositions: number;
  decisionsPerMin: number;
  sparkline: number[];
}

function spark(seed: number, trend: number): number[] {
  const out: number[] = [];
  let v = 100;
  for (let i = 0; i < 32; i++) {
    const n = Math.sin(seed * 7.13 + i * 1.7) * 3 + Math.cos(seed * 3.1 + i * 0.9) * 2;
    v += n + trend;
    out.push(Math.round(v * 100) / 100);
  }
  return out;
}

export const agents: Agent[] = [
  { id: "agt-001", name: "SNIPE-HAWK", strategy: "New-Launch Sniper", status: "LIVE", wallet: "7xKp…9QfA", balanceSol: 42.18, pnl24hPct: 12.4, pnl30dPct: 86.2, spentTodaySol: 6.2, spendingCapSol: 10, openPositions: 4, decisionsPerMin: 38, sparkline: spark(1, 0.9) },
  { id: "agt-002", name: "WHALE-MIRROR", strategy: "Whale Copy-Trade", status: "LIVE", wallet: "3nRt…Lm2C", balanceSol: 118.6, pnl24hPct: 3.1, pnl30dPct: 41.7, spentTodaySol: 14.5, spendingCapSol: 25, openPositions: 7, decisionsPerMin: 12, sparkline: spark(2, 0.4) },
  { id: "agt-003", name: "MEAN-REV-SOL", strategy: "Perp Mean Reversion", status: "LIVE", wallet: "9bWd…Kx7P", balanceSol: 76.02, pnl24hPct: -2.6, pnl30dPct: 18.9, spentTodaySol: 21.0, spendingCapSol: 40, openPositions: 2, decisionsPerMin: 54, sparkline: spark(3, -0.1) },
  { id: "agt-004", name: "PUMP-SCOUT", strategy: "New-Launch Sniper", status: "PAUSED", wallet: "Fh3Q…22Zx", balanceSol: 9.44, pnl24hPct: 0.0, pnl30dPct: -11.3, spentTodaySol: 0, spendingCapSol: 5, openPositions: 0, decisionsPerMin: 0, sparkline: spark(4, -0.3) },
  { id: "agt-005", name: "ORCA-FOLLOW", strategy: "Whale Copy-Trade", status: "LIVE", wallet: "2vCe…Q8nM", balanceSol: 55.9, pnl24hPct: 5.8, pnl30dPct: 33.0, spentTodaySol: 9.1, spendingCapSol: 20, openPositions: 3, decisionsPerMin: 9, sparkline: spark(5, 0.5) },
  { id: "agt-006", name: "BANDIT-BTC", strategy: "Perp Mean Reversion", status: "HALTED", wallet: "8pLk…T4rD", balanceSol: 31.27, pnl24hPct: -7.9, pnl30dPct: -4.2, spentTodaySol: 30, spendingCapSol: 30, openPositions: 0, decisionsPerMin: 0, sparkline: spark(6, -0.8) },
  { id: "agt-007", name: "LAUNCH-GHOST", strategy: "New-Launch Sniper", status: "BACKTESTING", wallet: "5mZa…J1vB", balanceSol: 0, pnl24hPct: 0, pnl30dPct: 0, spentTodaySol: 0, spendingCapSol: 8, openPositions: 0, decisionsPerMin: 0, sparkline: spark(7, 0.2) },
  { id: "agt-008", name: "DELTA-NEUTRAL", strategy: "Perp Mean Reversion", status: "LIVE", wallet: "4tYu…W6eS", balanceSol: 203.5, pnl24hPct: 1.2, pnl30dPct: 22.6, spentTodaySol: 33.4, spendingCapSol: 60, openPositions: 5, decisionsPerMin: 71, sparkline: spark(8, 0.3) },
];

export interface Decision {
  t: string;
  agentId: string;
  kind: "SCAN" | "BUY" | "SELL" | "SKIP" | "RISK" | "COPY";
  token: string;
  reasoning: string;
  sizeSol?: number;
  latencyMs: number;
}

export const decisions: Decision[] = [
  { t: "11:34:58.102", agentId: "agt-001", kind: "SCAN", token: "BONKX", reasoning: "New pool detected on Raydium 412ms after creation. LP $84k, mint authority revoked.", latencyMs: 412 },
  { t: "11:34:58.390", agentId: "agt-001", kind: "BUY", token: "BONKX", reasoning: "Top-10 holders 21% < 35% threshold. Dev wallet holds 3%. Entering 0.8 SOL.", sizeSol: 0.8, latencyMs: 87 },
  { t: "11:34:59.011", agentId: "agt-003", kind: "SCAN", token: "SOL-PERP", reasoning: "Z-score -2.31 vs 20-bar mean. Funding -0.012%.", latencyMs: 22 },
  { t: "11:34:59.440", agentId: "agt-002", kind: "COPY", token: "WIF", reasoning: "Wallet 9aB… copied: bought 14.2 SOL WIF. Mirroring at 5% size.", sizeSol: 0.71, latencyMs: 310 },
  { t: "11:35:00.207", agentId: "agt-001", kind: "SKIP", token: "MOONCAT", reasoning: "Honeypot check failed: sell tax 45%. Skipping.", latencyMs: 190 },
  { t: "11:35:01.552", agentId: "agt-003", kind: "BUY", token: "SOL-PERP", reasoning: "Mean reversion long 3x. Target = 20-bar VWAP. Stop 1.4% below.", sizeSol: 4.0, latencyMs: 31 },
  { t: "11:35:02.118", agentId: "agt-006", kind: "RISK", token: "BTC-PERP", reasoning: "Daily spending cap reached (30/30 SOL). Kill switch engaged.", latencyMs: 5 },
  { t: "11:35:03.004", agentId: "agt-001", kind: "SELL", token: "GIGA", reasoning: "Take profit +64% hit. Exiting 1.2 SOL position.", sizeSol: 1.2, latencyMs: 64 },
  { t: "11:35:03.870", agentId: "agt-008", kind: "SELL", token: "ETH-PERP", reasoning: "Z-score reverted to +0.1. Closing short, +1.9%.", sizeSol: 6.5, latencyMs: 18 },
  { t: "11:35:04.610", agentId: "agt-005", kind: "COPY", token: "POPCAT", reasoning: "Tracked whale 4kF… added to POPCAT. Slippage 0.6% OK.", sizeSol: 0.5, latencyMs: 280 },
];

export const positions = [
  { agentId: "agt-001", token: "BONKX", side: "LONG", sizeSol: 0.8, entry: 0.0000412, mark: 0.0000588, pnlPct: 42.7 },
  { agentId: "agt-001", token: "GIGA2", side: "LONG", sizeSol: 0.6, entry: 0.000912, mark: 0.000871, pnlPct: -4.5 },
  { agentId: "agt-001", token: "ZORB", side: "LONG", sizeSol: 1.0, entry: 0.0001205, mark: 0.0001540, pnlPct: 27.8 },
  { agentId: "agt-001", token: "NUTZ", side: "LONG", sizeSol: 0.4, entry: 0.00231, mark: 0.00219, pnlPct: -5.2 },
  { agentId: "agt-003", token: "SOL-PERP", side: "LONG", sizeSol: 4.0, entry: 182.4, mark: 184.1, pnlPct: 2.8 },
  { agentId: "agt-003", token: "ETH-PERP", side: "SHORT", sizeSol: 3.2, entry: 3410, mark: 3395, pnlPct: 1.3 },
];

const creators = ["0xquant", "sniperdao", "anon_dev", "mev.labs", "whalehunter", "gridmaster", "sol_sage", "pump_pilot"];
const strats: Strategy[] = ["New-Launch Sniper", "Whale Copy-Trade", "Perp Mean Reversion"];
const names = ["ALPHA", "NOVA", "VECTOR", "ORBIT", "PHANTOM", "RAPTOR", "CIPHER", "PULSE", "VORTEX", "ECHO"];

export const marketplace = Array.from({ length: 60 }, (_, i) => {
  const pnl = Math.round((420 - i * 6.3 + Math.sin(i * 2.2) * 25) * 10) / 10;
  return {
    rank: i + 1,
    id: `mkt-${String(i + 1).padStart(5, "0")}`,
    name: `${names[i % names.length]}-${String(100 + i * 7).slice(-3)}`,
    creator: creators[i % creators.length],
    strategy: strats[i % 3],
    pnl30dPct: pnl,
    sharpe: Math.round((3.8 - i * 0.035 + Math.cos(i) * 0.3) * 100) / 100,
    maxDrawdownPct: Math.round((6 + (i % 9) * 2.4 + Math.abs(Math.sin(i * 1.3)) * 5) * 10) / 10,
    copiers: Math.round(9800 / (1 + i * 0.21)),
    aumSol: Math.round(52000 / (1 + i * 0.17)),
    profitSharePct: 10,
  };
});

export const launches = [
  { id: "l-1", age: "0.3s", symbol: "BONKX", name: "Bonk Xtreme", chain: "SOL", dex: "Raydium", lpUsd: 84200, mcapUsd: 412000, holders: 312, top10Pct: 21, devPct: 3, risk: "LOW", detectedMs: 412 },
  { id: "l-2", age: "0.8s", symbol: "MOONCAT", name: "Moon Cat", chain: "SOL", dex: "Pump.fun", lpUsd: 12200, mcapUsd: 38000, holders: 44, top10Pct: 62, devPct: 18, risk: "HIGH", detectedMs: 380 },
  { id: "l-3", age: "1.4s", symbol: "ZORB", name: "Zorblax", chain: "BASE", dex: "Uniswap", lpUsd: 156000, mcapUsd: 980000, holders: 1204, top10Pct: 17, devPct: 1, risk: "LOW", detectedMs: 505 },
  { id: "l-4", age: "2.1s", symbol: "NUTZ", name: "Deez Nutz AI", chain: "SOL", dex: "Meteora", lpUsd: 44900, mcapUsd: 210000, holders: 520, top10Pct: 29, devPct: 6, risk: "MED", detectedMs: 290 },
  { id: "l-5", age: "3.6s", symbol: "GIGA2", name: "Giga Chad 2", chain: "SOL", dex: "Raydium", lpUsd: 67500, mcapUsd: 355000, holders: 803, top10Pct: 24, devPct: 4, risk: "LOW", detectedMs: 455 },
  { id: "l-6", age: "5.0s", symbol: "RUGME", name: "Definitely Not Rug", chain: "BASE", dex: "Aerodrome", lpUsd: 5100, mcapUsd: 14000, holders: 12, top10Pct: 88, devPct: 41, risk: "HIGH", detectedMs: 610 },
  { id: "l-7", age: "7.3s", symbol: "PIXEL", name: "Pixel Pup", chain: "SOL", dex: "Pump.fun", lpUsd: 29800, mcapUsd: 121000, holders: 377, top10Pct: 33, devPct: 7, risk: "MED", detectedMs: 333 },
  { id: "l-8", age: "9.8s", symbol: "ORBIT", name: "Orbit Protocol", chain: "SOL", dex: "Orca", lpUsd: 240000, mcapUsd: 1400000, holders: 2310, top10Pct: 14, devPct: 2, risk: "LOW", detectedMs: 488 },
  { id: "l-9", age: "12.4s", symbol: "FROGR", name: "Frogr", chain: "BASE", dex: "Uniswap", lpUsd: 18700, mcapUsd: 76000, holders: 98, top10Pct: 51, devPct: 12, risk: "MED", detectedMs: 540 },
  { id: "l-10", age: "15.1s", symbol: "AIXBT2", name: "AI XBT 2", chain: "SOL", dex: "Raydium", lpUsd: 91000, mcapUsd: 520000, holders: 1502, top10Pct: 19, devPct: 3, risk: "LOW", detectedMs: 401 },
];

function equity(seed: number, drift: number, n = 120) {
  const out: { i: number; equity: number; benchmark: number }[] = [];
  let e = 100;
  let b = 100;
  for (let i = 0; i < n; i++) {
    e += Math.sin(seed + i * 0.37) * 2.4 + Math.cos(i * 0.11) * 1.5 + drift;
    b += Math.sin(i * 0.21) * 1.8 + 0.15;
    out.push({ i, equity: Math.round(e * 10) / 10, benchmark: Math.round(b * 10) / 10 });
  }
  return out;
}

export const backtests = [
  { id: "bt-1", agent: "SNIPE-HAWK", strategy: "New-Launch Sniper", range: "2024-12-01 → 2026-12-01", ticks: "18.4B", runtimeSec: 41, totalReturnPct: 312.4, sharpe: 2.91, maxDrawdownPct: 14.2, winRatePct: 38.6, trades: 18422, curve: equity(1, 1.8) },
  { id: "bt-2", agent: "WHALE-MIRROR", strategy: "Whale Copy-Trade", range: "2024-12-01 → 2026-12-01", ticks: "18.4B", runtimeSec: 37, totalReturnPct: 141.8, sharpe: 2.14, maxDrawdownPct: 19.7, winRatePct: 55.1, trades: 6210, curve: equity(2, 0.9) },
  { id: "bt-3", agent: "MEAN-REV-SOL", strategy: "Perp Mean Reversion", range: "2024-12-01 → 2026-12-01", ticks: "18.4B", runtimeSec: 52, totalReturnPct: 67.3, sharpe: 1.72, maxDrawdownPct: 11.4, winRatePct: 61.8, trades: 41205, curve: equity(3, 0.5) },
];

