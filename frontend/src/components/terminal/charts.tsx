import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

/** Width of an element in CSS px, kept in sync on resize. */
function useWidth<T extends Element>(fallback: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

export function Sparkline({
  data,
  className,
  stroke,
  height = 36,
}: {
  data: number[]
  className?: string
  stroke?: string
  height?: number
}) {
  if (data.length < 2) return null
  const w = 120
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${height - 2 - ((v - min) / range) * (height - 4)}`)
  const up = data[data.length - 1] >= data[0]
  const color = stroke ?? (up ? "var(--positive)" : "var(--negative)")
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={cn("w-full", className)} style={{ height }}>
      <polyline points={`0,${height} ${pts.join(" ")} ${w},${height}`} style={{ fill: color }} opacity={0.08} />
      <polyline points={pts.join(" ")} fill="none" style={{ stroke: color }} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function EquityCurve({
  curve,
  height = 320,
}: {
  curve: { i: number; equity: number; benchmark: number }[]
  height?: number
}) {
  // Draw at the real rendered width so axis labels keep their true font size.
  const [ref, w] = useWidth<SVGSVGElement>(800)
  const padL = 48
  const padB = 22
  const padT = 10
  const all = curve.flatMap((p) => [p.equity, p.benchmark])
  const min = Math.floor(Math.min(...all) / 20) * 20
  const max = Math.ceil(Math.max(...all) / 20) * 20
  const x = (i: number) => padL + (i / (curve.length - 1)) * (w - padL - 10)
  const y = (v: number) => padT + (1 - (v - min) / (max - min || 1)) * (height - padT - padB)
  const path = (key: "equity" | "benchmark") => curve.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ")
  const ticks = 5
  return (
    <svg ref={ref} viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }}>
      {Array.from({ length: ticks + 1 }, (_, k) => {
        const v = min + ((max - min) * k) / ticks
        return (
          <g key={k}>
            <line x1={padL} x2={w - 10} y1={y(v)} y2={y(v)} style={{ stroke: "var(--muted-foreground)" }} strokeOpacity={0.35} strokeDasharray="2 3" />
            <text x={padL - 6} y={y(v) + 3} textAnchor="end" fontSize={12} style={{ fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}>
              {v}
            </text>
          </g>
        )
      })}
      {["Dec '24", "Jun '25", "Dec '25", "Jun '26", "Dec '26"].map((lbl, k) => (
        <text key={lbl} x={padL + ((w - padL - 10) * k) / 4} y={height - 6} textAnchor={k === 0 ? "start" : k === 4 ? "end" : "middle"} fontSize={12} style={{ fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}>
          {lbl}
        </text>
      ))}
      <path d={`${path("equity")} L${x(curve.length - 1)},${y(min)} L${x(0)},${y(min)} Z`} style={{ fill: "var(--primary)" }} opacity={0.07} />
      <path d={path("benchmark")} fill="none" style={{ stroke: "var(--cyan)" }} strokeWidth={1.2} strokeDasharray="4 3" />
      <path d={path("equity")} fill="none" style={{ stroke: "var(--primary)" }} strokeWidth={1.6} />
    </svg>
  )
}
