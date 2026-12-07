import { useEffect, type ReactNode } from 'react'
import { motion, useDragControls } from 'motion/react'
import { X } from 'lucide-react'
import { easeOut, spring, useIsMobile } from '../lib/motion'

/**
 * Shared modal shell.
 * Desktop: centred dialog that fades/scales in.
 * Mobile: bottom sheet that slides up and can be flicked down to dismiss.
 */
export function Sheet({
  children,
  onClose,
  className = '',
  dark = false,
  morph = false,
  label,
}: {
  children: ReactNode
  onClose: () => void
  className?: string
  dark?: boolean
  /** opened from a card: the photo flies in on its own, so the panel only fades */
  morph?: boolean
  label: string
}) {
  const mobile = useIsMobile()
  const controls = useDragControls()

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  return (
    <motion.div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={label}>
      <motion.div
        className={`absolute inset-0 ${dark ? 'bg-black/75' : 'bg-black/35'}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: easeOut }}
        onClick={onClose}
      />
      <motion.div
        className={`relative z-10 w-full will-change-transform ${className}`}
        initial={morph ? { opacity: 0 } : mobile ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.98 }}
        animate={morph ? { opacity: 1 } : mobile ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
        exit={morph ? { opacity: 0, transition: { duration: 0.22, ease: 'easeOut' } } : mobile ? { y: '100%' } : { opacity: 0, y: 10, scale: 0.98 }}
        transition={morph ? { duration: 0.3, ease: easeOut } : mobile ? spring : { duration: 0.32, ease: easeOut }}
        drag={mobile ? 'y' : false}
        dragListener={false}
        dragControls={controls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.8 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 500) onClose()
        }}
      >
        {mobile && (
          <div className={`sheet-handle ${dark ? 'on-dark' : ''}`} onPointerDown={(e) => controls.start(e)}>
            <span />
          </div>
        )}
        <button onClick={onClose} className="sheet-close" aria-label="Close">
          <X size={17} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  )
}
