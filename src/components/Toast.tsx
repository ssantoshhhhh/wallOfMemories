import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../lib/store'

export function Toast() {
  const toast = useStore((s) => s.toast)
  const [shown, setShown] = useState<typeof toast>(null)
  useEffect(() => {
    if (!toast) return
    setShown(toast)
    const t = setTimeout(() => setShown(null), 2400)
    return () => clearTimeout(t)
  }, [toast])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[90] flex justify-center" aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.div key={shown.nonce} initial={{ y: -16, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }} className="rounded-full border-[1.5px] border-[color:var(--edge)] bg-ink px-4 py-2 text-sm font-medium text-paper shadow-[3px_3px_0_var(--accent)]">
            {shown.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
