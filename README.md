# Agentic Terminal

An Axiom-style trading terminal for AI trading agents on Solana: configure agents with
precise auto-buy rules and risk limits, deploy them, and monitor or copy them instead of
trading manually. The app is in active development.

## Current status

**Connected to Solana:** wallet connection (any Wallet Standard wallet: Phantom, Solflare,
Backpack, …, plus a built-in test wallet), the connected wallet's SOL balance, and network
status (cluster, slot, RPC latency), all read through the backend's RPC proxy. Pulse filters
and their presets are fully working and are what sniper agents use as auto-buy rules.

**Not yet connected to live data:** agents, decisions, marketplace and backtests come from
`frontend/src/data/mock.ts`; stats on those pages are computed from that data. Launch Feed tokens
are simulated in `frontend/src/lib/launch-sim.ts` (invented names, fake addresses, generated
pixel-art avatars), and quick buys only mark a token as queued. Deploying,
funding and copying agents are simulated: no transaction is ever built, signed or sent.

## Test mode

The connect dialog has a **Test wallet** (also the "try test mode" button on the landing page).
It is a built-in wallet adapter with a random address and no private key, so it cannot sign
or send anything. Its balance is 100 simulated SOL kept in the browser (localStorage):
simulated quick buys and agent deploys spend from it, and "reset to 100 test SOL" in the
wallet menu refills it. A TEST tag marks it everywhere the wallet appears. Code:
`frontend/src/lib/solana/test-wallet.ts`.

## Theme: retro terminal

Dark (default) and light themes, toggled from the header and remembered per browser. Dark: black
background, gray text for readability, amber (`#FFB000`) reserved for accents (titles, active
states, actions), cyan used sparingly, green / red for PnL, subtle scanlines. Light: dark amber
ink on paper. Geist for UI text, Geist Mono for code, square corners. Colors and the type scale
live in `frontend/src/index.css`. Fully responsive: below 1024px the sidebar becomes a drawer
and pages scroll.

## Stack

- npm workspaces monorepo: `frontend/` + `backend/`
- Frontend: Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui (see `frontend/components.json`), react-router
- Backend: Express + TypeScript, mock JSON endpoints

## Solana RPC

The browser never calls an RPC directly. It calls the backend at `/api/rpc`, which forwards a
fixed list of read-only methods (`getBalance`, `getSlot`, `getGenesisHash`, …) to
`SOLANA_RPC_URL` and rejects everything else, including `sendTransaction`. This is needed
because the public mainnet endpoint refuses browser requests, and it keeps a provider's API key
on the server.

```bash
cp backend/.env.example backend/.env   # then set SOLANA_RPC_URL
```

The default is the public mainnet endpoint, which is fine for light local use but rate limited.
For anything more, use a provider URL (Helius, QuickNode, Triton, Alchemy, …). Point it at
`https://api.devnet.solana.com` to work on devnet; the UI detects the cluster from the RPC's
genesis hash. The backend must be running for balances and network status to load.

## Run

```bash
npm install
npm run dev            # frontend on http://localhost:5173, backend on http://localhost:4000
npm run dev:frontend   # frontend only
npm run dev:backend    # backend only
npm run build          # builds frontend (tsc + vite) and backend (tsc)
```

The Vite dev server (and `vite preview`) proxies `/api` to `http://localhost:4000`; set
`API_PROXY_TARGET` to use another backend URL. Pages render without the backend, but wallet
balance and network status need it.

## Pages

| Route | Page |
| --- | --- |
| `/` | Landing page: what the app does, a live Pulse preview, real network status, and what is live vs simulated |
| `/dashboard` | Dashboard: agent grid with live status, PnL sparkline, wallet balance, spending cap, kill switch, global decision stream |
| `/agents/:id` | Agent detail: streaming decision log, open positions, risk limits, equity curve |
| `/create` | Create-agent wizard: strategy, wallet funding, risk caps, review & deploy |
| `/marketplace` | Marketplace of ~10,000 agents ranked by 30d PnL, Sharpe, max drawdown; one-click copy; 10% creator profit share |
| `/launches` | Pulse-style launch feed (New Pairs / Final Stretch / Migrated) with Pulse Filters: 3 saved presets (stored in the browser), import/export and share links. Sniper agents in Create Agent use a preset as their auto-buy rules |
| `/backtest` | Backtest lab: 2-year tick replay, equity curve, stats, monthly returns |

## Backend endpoints

`POST /api/rpc` (read-only Solana RPC proxy), `GET /api/health`, `/api/agents`,
`/api/agents/:id`, `/api/decisions`, `/api/marketplace`, `/api/launches`, `/api/backtests`

## Layout

```
agentic-terminal/
├─ package.json          # workspaces + dev/build scripts
├─ frontend/
│  ├─ components.json    # shadcn/ui config
│  └─ src/
│     ├─ components/ui/        # shadcn components
│     ├─ components/terminal/  # shell, panels, charts
│     ├─ components/wallet/    # connect button, wallet picker
│     ├─ lib/solana/           # RPC config, wallet/balance/network providers
│     ├─ data/mock.ts          # mock data
│     └─ pages/                # one file per page
└─ backend/
   └─ src/               # index.ts (Express), rpc.ts (Solana RPC proxy), mockData.ts
```

## License

[MIT](LICENSE) © 2026 The Agentic Terminal developers.
