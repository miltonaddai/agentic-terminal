import express from "express";
import cors from "cors";
import { agents, decisions, positions, marketplace, launches, backtests } from "./mockData.js";
import { rpcProxy, upstreamHost } from "./rpc.js";

// Optional backend/.env (SOLANA_RPC_URL, PORT). Real environment variables take precedence.
try {
  process.loadEnvFile();
} catch {
  // no .env file
}

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(cors());
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "agentic-terminal-backend" }));
app.post("/api/rpc", rpcProxy);
app.get("/api/agents", (_req, res) => res.json(agents));
app.get("/api/agents/:id", (req, res) => {
  const agent = agents.find((a) => a.id === req.params.id);
  if (!agent) return res.status(404).json({ error: "agent not found" });
  res.json({
    ...agent,
    positions: positions.filter((p) => p.agentId === agent.id),
    decisions: decisions.filter((d) => d.agentId === agent.id),
  });
});
app.get("/api/decisions", (_req, res) => res.json(decisions));
app.get("/api/marketplace", (_req, res) => res.json({ total: marketplace.length, items: marketplace }));
app.get("/api/launches", (_req, res) => res.json(launches));
app.get("/api/backtests", (_req, res) => res.json(backtests));

app.listen(PORT, () => {
  console.log(`[agentic-terminal] backend listening on http://localhost:${PORT} (Solana RPC upstream: ${upstreamHost()})`);
});
