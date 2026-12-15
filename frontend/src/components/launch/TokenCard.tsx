import { memo, useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { AtSign, Boxes, Check, ChefHat, Copy, Crosshair, Gem, Ghost, Globe, Search, Send, Trophy, Users, Zap } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PixelAvatar } from "@/components/launch/PixelAvatar"
import { formatAge, formatUsd, shortTokenAddress, type Token } from "@/lib/launch-sim"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

export type BuyState = "idle" | "queued" | "insufficient"

function Age({ since, className }: { since: number; className?: string }) {
  const now = useNow()
  const ms = now - since
  return <span className={cn("tabular-nums", ms < 60_000 ? "text-positive" : "text-cyan", className)}>{formatAge(ms)}</span>
}

function Tip({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

/** One risk metric. Green when healthy, red past the threshold. */
function RiskBadge({ icon: Icon, value, bad, label }: { icon: typeof Users; value: number; bad: number; label: string }) {
  const danger = value >= bad
  return (
    <Tip label={`${label}: ${value.toFixed(1)}%`}>
      <span className={cn("inline-flex items-center gap-1 tabular-nums", danger ? "text-negative" : "text-positive")}>
        <Icon className="size-3" />
        {Math.round(value)}%
      </span>
    </Tip>
  )
}

type Props = {
  token: Token
  amount: number
  buyState: BuyState
  onBuy: (token: Token, amount: number) => void
}

export const TokenCard = memo(function TokenCard({ token: t, amount, buyState, onBuy }: Props) {
  const [copied, setCopied] = useState(false)
  const tx = t.buys + t.sells
  const buyShare = tx ? (t.buys / tx) * 100 : 50

  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    await navigator.clipboard?.writeText(t.address).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: -10, backgroundColor: "var(--flash)" }}
      animate={{ opacity: 1, y: 0, backgroundColor: "rgba(0,0,0,0)" }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", backgroundColor: { duration: 1.2 } }}
      className="group border-b border-border/50 px-2.5 py-2 transition-colors hover:bg-accent/60"
    >
      <div className="flex gap-2.5">
        {/* Avatar + bonding progress + address */}
        <div className="flex w-16 shrink-0 flex-col items-center gap-1">
          <Tip label={t.stage === "migrated" ? "Migrated" : `Bonding: ${t.bondingPct.toFixed(2)}%`}>
            <div className="relative size-14 border border-border">
              <PixelAvatar seed={t.id} className="size-full" />
              {t.stage !== "migrated" && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
                  <span className={cn("block h-full", t.stage === "final" ? "bg-primary" : "bg-positive")} style={{ width: `${t.bondingPct}%` }} />
                </span>
              )}
            </div>
          </Tip>
          <button
            onClick={copy}
            className="flex cursor-pointer items-center gap-0.5 whitespace-nowrap text-tiny tracking-tight text-muted-foreground transition-colors hover:text-primary"
            title="Copy address"
          >
            {shortTokenAddress(t.address)}
            {copied ? <Check className="size-2.5" /> : null}
          </button>
        </div>

        <div className="min-w-0 flex-1">
          {/* Row 1: identity + volume / market cap */}
          <div className="flex items-baseline gap-2">
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span className="shrink-0 font-bold text-foreground">{t.ticker}</span>
              <span className="truncate text-meta text-muted-foreground">{t.name}</span>
              <button onClick={copy} className="shrink-0 cursor-pointer text-muted-foreground hover:text-primary" aria-label={`Copy ${t.ticker} address`}>
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
              </button>
            </div>
            <div className="ml-auto flex shrink-0 items-baseline gap-2 text-meta tabular-nums">
              <span><span className="text-label text-muted-foreground">V </span><span className="text-foreground">{formatUsd(t.volUsd)}</span></span>
              <span><span className="text-label text-muted-foreground">MC </span><span className="font-bold text-cyan">{formatUsd(t.mcUsd)}</span></span>
            </div>
          </div>

          {/* Row 2: age, socials, holders + fees / tx */}
          <div className="mt-1 flex items-center gap-2 text-meta">
            <div className="flex min-w-0 items-center gap-2 overflow-hidden text-muted-foreground">
              <Age since={t.createdAt} className="font-medium" />
              <span className="flex items-center gap-1.5 [&_svg]:size-3">
                {t.socials.website && <Tip label="Website"><Globe /></Tip>}
                {t.socials.x && <Tip label="X account"><AtSign /></Tip>}
                {t.socials.telegram && <Tip label="Telegram"><Send /></Tip>}
                <Tip label="Search on X"><Search className="xl:max-2xl:hidden" /></Tip>
              </span>
              <Tip label="Holders">
                <span className="flex items-center gap-0.5 tabular-nums text-foreground"><Users className="size-3 text-muted-foreground" />{t.holders.toLocaleString()}</span>
              </Tip>
              <Tip label="Pro traders">
                <span className="hidden items-center gap-0.5 tabular-nums text-foreground sm:flex xl:max-2xl:hidden"><Gem className="size-3 text-muted-foreground" />{t.proTraders}</span>
              </Tip>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2 tabular-nums">
              <Tip label="Fees paid (SOL)">
                <span><span className="text-label text-muted-foreground">F </span>{t.feesSol < 1 ? t.feesSol.toFixed(3) : t.feesSol.toFixed(2)}</span>
              </Tip>
              <Tip label={`${t.buys} buys / ${t.sells} sells`}>
                <span className="flex items-center gap-1">
                  <span className="text-label text-muted-foreground">TX</span>
                  {tx.toLocaleString()}
                  <span className="flex h-1 w-6 overflow-hidden bg-negative">
                    <span className="h-full bg-positive" style={{ width: `${buyShare}%` }} />
                  </span>
                </span>
              </Tip>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: risk badges + quick buy */}
      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-label">
          <RiskBadge icon={Trophy} value={t.top10Pct} bad={30} label="Top 10 holders" />
          <RiskBadge icon={ChefHat} value={t.devPct} bad={10} label="Dev holdings" />
          <RiskBadge icon={Crosshair} value={t.snipersPct} bad={10} label="Snipers" />
          <RiskBadge icon={Ghost} value={t.insidersPct} bad={10} label="Insiders" />
          <RiskBadge icon={Boxes} value={t.bundlersPct} bad={20} label="Bundlers" />
          {t.dexPaid && <span className="border border-positive/60 px-1 text-tiny uppercase text-positive">dex paid</span>}
          {t.stage === "migrated" && (
            <span className="text-muted-foreground">
              migrated <Age since={t.stageAt} className="text-muted-foreground" /> ago
            </span>
          )}
        </div>
        <button
          onClick={() => onBuy(t, amount)}
          disabled={buyState === "queued"}
          title={buyState === "insufficient" ? "Amount exceeds your wallet balance" : `Quick buy ${amount} SOL of ${t.ticker} (simulated)`}
          className={cn(
            "ml-auto flex h-7 shrink-0 cursor-pointer items-center gap-1 border px-2 text-label font-bold uppercase tracking-wider tabular-nums transition-colors disabled:cursor-default",
            buyState === "queued"
              ? "border-positive text-positive"
              : buyState === "insufficient"
                ? "border-negative/70 text-negative"
                : "border-primary bg-primary text-primary-foreground hover:bg-primary/85"
          )}
        >
          {buyState === "queued" ? <Check className="size-3" /> : <Zap className="size-3" />}
          {buyState === "queued" ? "queued" : `${amount} SOL`}
        </button>
      </div>
    </motion.article>
  )
})
