import { useSyncExternalStore } from 'react'

/** Shared motion language: critically-damped springs, no bounce. */
export const spring = { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 } as const
export const springSoft = { type: 'spring', stiffness: 260, damping: 32, mass: 1 } as const
export const easeOut = [0.22, 1, 0.36, 1] as const

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

export const useIsMobile = () => useMedia('(max-width: 639px)')
