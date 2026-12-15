import { useSyncExternalStore } from "react"

/**
 * A shared 1-second clock. Components that only need "now" (like token ages) subscribe here,
 * so only their text re-renders each second instead of whole lists.
 */
let now = Date.now()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now()
      listeners.forEach((l) => l())
    }, 1000)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

export const useNow = () => useSyncExternalStore(subscribe, () => now, () => now)
