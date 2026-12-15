import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Panel({
  title,
  right,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode
  right?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn("flex min-h-0 flex-col border border-border bg-panel", className)}>
      {title !== undefined && (
        <header className="flex h-7 shrink-0 items-center justify-between gap-2 border-b border-border px-2.5">
          <h2 className="min-w-0 truncate text-meta font-bold uppercase tracking-widest text-primary sm:tracking-[0.18em]">
            <span className="text-muted-foreground">┌ </span>
            {title}
          </h2>
          {right && <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-label uppercase tracking-wider text-muted-foreground">{right}</div>}
        </header>
      )}
      <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
    </section>
  )
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-surface px-3 py-2 lg:h-12 lg:flex-nowrap lg:py-0">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-bold uppercase tracking-[0.22em] text-primary glow">
          <span className="text-muted-foreground">&gt; </span>
          {title}
          <span className="blink">_</span>
        </h1>
        {subtitle && <p className="truncate text-label uppercase tracking-wider text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto lg:flex-nowrap">{children}</div>}
    </div>
  )
}

/**
 * Responsive strip of <Stat>s. Cells are separated by 1px gaps over a border-coloured
 * background, so they wrap into rows cleanly. Pass column classes via className.
 * An odd last cell spans both columns below xl (odd-count strips stay 2 wide until xl).
 */
export function StatGrid({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("grid shrink-0 grid-cols-2 gap-px border-b border-border bg-border max-xl:[&>*:last-child:nth-child(odd)]:col-span-2", className)}>
      {children}
    </div>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "pos" | "neg" | "cyan" }) {
  return (
    <div className="flex min-w-0 flex-col justify-center bg-panel px-3 py-2">
      <div className="truncate text-label uppercase tracking-wider text-muted-foreground sm:tracking-[0.18em]">{label}</div>
      <div className={cn("truncate text-lg font-bold tabular-nums", tone === "pos" && "text-positive", tone === "neg" && "text-negative", tone === "cyan" && "text-cyan")}>
        {value}
      </div>
      {sub && <div className="truncate text-label text-muted-foreground">{sub}</div>}
    </div>
  )
}

export function PnL({ value, digits = 1 }: { value: number; digits?: number }) {
  return (
    <span className={cn("tabular-nums", value > 0 ? "text-positive" : value < 0 ? "text-negative" : "text-muted-foreground")}>
      {value > 0 ? "+" : ""}
      {value.toFixed(digits)}%
    </span>
  )
}

export function StatusDot({ status }: { status: string }) {
  const color =
    status === "LIVE" ? "bg-positive" : status === "PAUSED" ? "bg-primary" : status === "HALTED" ? "bg-negative" : "bg-cyan"
  return (
    <span className="inline-flex items-center gap-1.5 text-label uppercase tracking-wider">
      <span className={cn("size-1.5", color, status === "LIVE" && "animate-pulse")} />
      {status}
    </span>
  )
}
