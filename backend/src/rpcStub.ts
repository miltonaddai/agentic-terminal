/**
 * Stub Solana JSON-RPC, used when SOLANA_RPC_URL is not set.
 *
 * Answers the same read-only methods the proxy allows with fixed or clock-derived values,
 * so the app runs without any RPC provider. Nothing here comes from a real chain.
 */

/** Reported by getGenesisHash so the frontend can label the network as "stub". */
export const STUB_GENESIS_HASH = "agentic-terminal-stub-rpc";

const STARTED_AT = Date.now();
const START_SLOT = 300_000_000;
const SLOT_MS = 400;
const SLOTS_PER_EPOCH = 432_000;

const currentSlot = () => START_SLOT + Math.floor((Date.now() - STARTED_AT) / SLOT_MS);

type Call = { id?: unknown; method: string };

function result(method: string): unknown {
  const slot = currentSlot();
  const context = { slot, apiVersion: "stub" };
  switch (method) {
    case "getSlot":
      return slot;
    case "getGenesisHash":
      return STUB_GENESIS_HASH;
    case "getHealth":
      return "ok";
    case "getVersion":
      return { "solana-core": "stub", "feature-set": 0 };
    case "getEpochInfo":
      return {
        absoluteSlot: slot,
        blockHeight: slot,
        epoch: Math.floor(slot / SLOTS_PER_EPOCH),
        slotIndex: slot % SLOTS_PER_EPOCH,
        slotsInEpoch: SLOTS_PER_EPOCH,
        transactionCount: 0,
      };
    case "getBalance":
      return { context, value: 0 };
    case "getAccountInfo":
      return { context, value: null };
    case "getTokenAccountsByOwner":
      return { context, value: [] };
    case "getLatestBlockhash":
      return { context, value: { blockhash: "11111111111111111111111111111111", lastValidBlockHeight: slot + 150 } };
    default:
      return null;
  }
}

/** Builds the response for a single call or a batch, mirroring the request's shape. */
export function stubResponse(body: unknown, calls: Call[]) {
  const replies = calls.map((c) => ({ jsonrpc: "2.0", id: c.id ?? null, result: result(c.method) }));
  return Array.isArray(body) ? replies : replies[0];
}
