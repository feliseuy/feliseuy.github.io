import { useEffect, useRef } from 'react'

// Falling-snowflake overlay. A fixed full-screen canvas that never blocks
// clicks, pauses when the tab is hidden, and stays still for visitors who
// prefer reduced motion.

const SPRITE_SIZE = 64

// Draw one six-armed snowflake into an offscreen canvas once, then reuse it.
function makeSprite(variant) {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE_SIZE
  const g = c.getContext('2d')
  const mid = SPRITE_SIZE / 2
  const arm = SPRITE_SIZE * 0.36
  g.translate(mid, mid)
  g.lineCap = 'round'
  g.shadowColor = 'rgba(80, 100, 160, 0.7)'
  g.shadowBlur = 4
  g.strokeStyle = 'rgba(255, 255, 255, 0.95)'
  g.lineWidth = 4.5
  for (let i = 0; i < 6; i++) {
    g.save()
    g.rotate((i * Math.PI) / 3)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -arm)
    // Side branches along each arm; the variant changes their length and spot.
    const branches = variant === 0 ? [0.45, 0.72] : variant === 1 ? [0.55] : [0.35, 0.6, 0.82]
    for (const t of branches) {
      const len = arm * (variant === 1 ? 0.38 : 0.26) * (1.1 - t * 0.5)
      g.moveTo(0, -arm * t)
      g.lineTo(-len, -arm * t - len)
      g.moveTo(0, -arm * t)
      g.lineTo(len, -arm * t - len)
    }
    g.stroke()
    g.restore()
  }
  if (variant === 2) {
    g.beginPath()
    g.arc(0, 0, arm * 0.16, 0, Math.PI * 2)
    g.fillStyle = 'rgba(255, 255, 255, 0.95)'
    g.fill()
  }
  return c
}

export default function Snow() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sprites = [0, 1, 2].map(makeSprite)
    let flakes = []
    let width = 0
    let height = 0
    let frame = null
    let last = 0

    const makeFlake = (anywhere) => {
      const size = 16 + Math.random() * 20
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -size,
        size,
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
        speed: 20 + size * 1.8 + Math.random() * 20, // px per second
        drift: Math.random() * Math.PI * 2,
        sway: 10 + Math.random() * 25,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.2,
        alpha: 0.7 + Math.random() * 0.3,
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        ctx.save()
        ctx.globalAlpha = f.alpha
        ctx.translate(f.x + Math.sin(f.drift) * f.sway, f.y)
        ctx.rotate(f.angle)
        ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size)
        ctx.restore()
      }
    }

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(90, Math.round((width * height) / 18000))
      flakes = Array.from({ length: count }, () => makeFlake(true))
      draw()
    }

    const step = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      for (const f of flakes) {
        f.y += f.speed * dt
        f.drift += dt * 0.8
        f.angle += f.spin * dt
        if (f.y > height + f.size) Object.assign(f, makeFlake(false))
      }
      draw()
      frame = requestAnimationFrame(step)
    }

    const start = () => {
      if (!frame && !motion.matches && !document.hidden) {
        last = 0
        frame = requestAnimationFrame(step)
      }
    }
    const stop = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = null
    }
    const onVisibility = () => (document.hidden ? stop() : start())
    const onMotion = () => (motion.matches ? stop() : start())

    resize()
    start()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    motion.addEventListener('change', onMotion)
    return () => {
      stop()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', onMotion)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 9999,
      }}
    />
  )
}
