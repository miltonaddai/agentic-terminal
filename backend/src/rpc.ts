import type { Request, Response } from "express";
import { stubResponse } from "./rpcStub.js";

/**
 * Solana JSON-RPC proxy for the browser.
 *
 * The public mainnet endpoint rejects browser requests (403), and a private provider URL
 * usually embeds an API key that must not ship in the frontend bundle. So the frontend
 * talks to /api/rpc and this forwards to SOLANA_RPC_URL server-side.
 *
 * Only read-only methods are forwarded, so the proxy cannot be used as an open relay
 * (e.g. for sendTransaction spam) against your RPC quota.
 *
 * When SOLANA_RPC_URL is not set, nothing is forwarded: the stub in rpcStub.ts answers.
 */
// Read lazily so a .env file loaded at startup (see index.ts) is respected.
const upstream = () => process.env.SOLANA_RPC_URL?.trim() || null;

const ALLOWED_METHODS = new Set([
  "getBalance",
  "getSlot",
  "getGenesisHash",
  "getHealth",
  "getVersion",
  "getEpochInfo",
  "getAccountInfo",
  "getLatestBlockhash",
  "getTokenAccountsByOwner",
]);

const MAX_BATCH = 10;
const TIMEOUT_MS = 10_000;

type RpcCall = { jsonrpc?: string; id?: unknown; method?: unknown };

function rpcError(id: unknown, code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

export async function rpcProxy(req: Request, res: Response) {
  const body: unknown = req.body;
  const calls: RpcCall[] = Array.isArray(body) ? body : [body as RpcCall];

  if (!body || calls.length === 0 || calls.length > MAX_BATCH) {
    return res.status(400).json(rpcError(null, -32600, `Invalid request (batch size 1-${MAX_BATCH})`));
  }
  const blocked = calls.find((c) => typeof c?.method !== "string" || !ALLOWED_METHODS.has(c.method));
  if (blocked) {
    return res.status(403).json(rpcError(blocked?.id, -32601, `Method not allowed through proxy: ${String(blocked?.method)}`));
  }

  const url = upstream();
  if (!url) {
    return res.json(stubResponse(body, calls as { id?: unknown; method: string }[]));
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "agentic-terminal-backend" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await response.text();
    res.status(response.status).type("application/json").send(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(502).json(rpcError(calls[0]?.id, -32603, `Upstream RPC unreachable: ${message}`));
  }
}

/** Host of the upstream RPC, without path or query (which may contain an API key). */
export function upstreamHost() {
  const url = upstream();
  if (!url) return "stub (SOLANA_RPC_URL not set)";
  try {
    return new URL(url).host;
  } catch {
    return "invalid SOLANA_RPC_URL";
  }
}
