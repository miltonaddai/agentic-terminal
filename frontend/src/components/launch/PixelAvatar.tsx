import { memo, useMemo } from "react"
import { cn } from "@/lib/utils"
import { hashString, mulberry32 } from "@/lib/launch-sim"

const GRID = 8

/**
 * Deterministic pixel-art avatar: a left-right mirrored 8×8 sprite with its own palette,
 * generated from `seed`. The same seed always draws the same picture.
 */
export const PixelAvatar = memo(function PixelAvatar({ seed, className }: { seed: string; className?: string }) {
  const { bg, cells } = useMemo(() => {
    const rand = mulberry32(hashString(seed))
    const hue = Math.floor(rand() * 360)
    const dark = rand() < 0.5
    const bg = dark ? `hsl(${hue} 45% 14%)` : `hsl(${hue} 70% 86%)`
    const palette = [
      `hsl(${hue} ${70 + rand() * 25}% ${dark ? 58 : 42}%)`,
      `hsl(${(hue + 40 + rand() * 140) % 360} ${65 + rand() * 30}% ${dark ? 66 : 36}%)`,
      `hsl(${(hue + 180) % 360} 80% ${dark ? 75 : 30}%)`,
    ]
    const half = GRID / 2
    const cells: { x: number; y: number; fill: string }[] = []
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < half; x++) {
        // Denser towards the middle so sprites read as a "body" rather than noise.
        const centerBias = 0.32 + (x / half) * 0.3 - Math.abs(y - GRID / 2 + 0.5) * 0.025
        if (rand() > centerBias) continue
        const r = rand()
        const fill = r < 0.62 ? palette[0] : r < 0.9 ? palette[1] : palette[2]
        cells.push({ x, y, fill }, { x: GRID - 1 - x, y, fill })
      }
    }
    // Eyes: a mirrored pair in the upper half, in the accent colour.
    const ey = 2 + Math.floor(rand() * 2)
    const ex = 1 + Math.floor(rand() * 2)
    cells.push({ x: ex, y: ey, fill: palette[2] }, { x: GRID - 1 - ex, y: ey, fill: palette[2] })
    return { bg, cells }
  }, [seed])

  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} shapeRendering="crispEdges" className={cn("block", className)} aria-hidden>
      <rect width={GRID} height={GRID} fill={bg} />
      {cells.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={1} height={1} fill={c.fill} />
      ))}
    </svg>
  )
})
