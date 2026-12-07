/**
 * Tiny confetti burst. Spawns its own canvas, runs ~1.6s, then removes itself.
 * No dependencies, no work at all when idle.
 */
const COLORS = ['#df5530', '#f2b544', '#7fa7c9', '#8fae8b', '#e79ba6', '#1a1917']

export function confetti(x = innerWidth / 2, y = innerHeight / 2, { count = 70, spread = 1 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const dpr = Math.min(2, devicePixelRatio || 1)
  const c = document.createElement('canvas')
  c.width = innerWidth * dpr
  c.height = innerHeight * dpr
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '120' })
  document.body.appendChild(c)
  const ctx = c.getContext('2d')!
  ctx.scale(dpr, dpr)

  const parts = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1 * spread
    const v = 5 + Math.random() * 7
    return {
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      w: 5 + Math.random() * 5,
      h: 7 + Math.random() * 7,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      round: Math.random() < 0.3,
    }
  })

  const t0 = performance.now()
  let last = t0
  const tick = (t: number) => {
    const dt = Math.min(2, (t - last) / 16.67)
    last = t
    const life = (t - t0) / 1600
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (const p of parts) {
      p.vy += 0.28 * dt
      p.vx *= 0.985
      p.vy *= 0.985
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.r += p.vr * dt
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, life - 0.6) / 0.4)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.r)
      ctx.scale(1, Math.cos(p.r * 2))
      ctx.fillStyle = p.color
      if (p.round) {
        ctx.beginPath()
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
        ctx.fill()
      } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
    }
    if (life < 1) requestAnimationFrame(tick)
    else c.remove()
  }
  requestAnimationFrame(tick)
}

/** Confetti from the centre of an element. */
export function confettiFrom(el: Element | null, opts?: { count?: number; spread?: number }) {
  const r = el?.getBoundingClientRect()
  confetti(r ? r.left + r.width / 2 : undefined, r ? r.top + r.height / 2 : undefined, opts)
}
