import React, { useEffect, useRef } from 'react'

/**
 * CosmicBackground Component (Hero Falling Dust + Weightless Zero-G Drift)
 *
 * SpaceX-minimal monochrome atmospheric dust:
 * - On the Hero (scrollY near 0): gentle top-to-bottom falling dust plume.
 * - On lower sections: falling plume fades out cleanly while ambient dust
 *   remains suspended in calm, weightless zero-gravity drift.
 * - Strictly monochrome warm bone-white (#f5f4f0), respects prefers-reduced-motion.
 */
export default function CosmicBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let animationFrameId = null
    let width = window.innerWidth
    let height = window.innerHeight
    let lastWidth = width
    let time = 0

    // Scroll-driven hero presence (1 at Hero top -> 0 below first viewport)
    const computeHeroRatio = () => {
      const vh = Math.max(1, window.innerHeight)
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0
      return Math.max(0, Math.min(1, 1 - scrollY / (vh * 0.85)))
    }

    let targetHeroRatio = computeHeroRatio()
    let heroRatio = targetHeroRatio

    // 1. ambientParticles: weightless floating dust on lower pages
    // 2. fallingParticles: top-to-bottom falling dust exclusively on the Hero
    let ambientParticles = []
    let fallingParticles = []

    const spawnFallingParticle = (p, spreadInitial = false) => {
      const isMobile = width < 768
      p.x = isMobile ? Math.random() * width : width * (0.12 + Math.random() * 0.88)
      p.y = spreadInitial ? Math.random() * height : -12 - Math.random() * (height * 0.16)

      p.radius = 0.6 + Math.random() * 1.55
      p.baseAlpha = 0.11 + Math.random() * 0.27
      p.vx = (Math.random() - 0.5) * 0.24
      p.vy = 0.28 + Math.random() * 0.56
      p.life = spreadInitial ? Math.random() : 0
      p.lifeSpeed = 0.0017 + Math.random() * 0.0028
      p.isSoft = Math.random() < 0.22
    }

    const createParticles = () => {
      const isMobile = width < 768

      // Weightless suspended dust across all sections
      const ambientCount = isMobile ? 50 : Math.min(145, Math.max(105, Math.floor(width / 12.5)))
      ambientParticles = Array.from({ length: ambientCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.5 + Math.random() * 1.05,
        alpha: 0.09 + Math.random() * 0.14,
        // Gentle zero-G floating parameters
        vx: (Math.random() - 0.5) * 0.12,
        vy: (Math.random() - 0.5) * 0.12,
        phaseX: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        freqX: 0.35 + Math.random() * 0.55,
        freqY: 0.3 + Math.random() * 0.5,
        amp: 0.06 + Math.random() * 0.1,
      }))

      // Falling dust strictly for the Hero
      const fallingCount = isMobile ? 75 : Math.min(195, Math.max(135, Math.floor(width / 9)))
      fallingParticles = Array.from({ length: fallingCount }, () => {
        const p = {}
        spawnFallingParticle(p, true)
        return p
      })
    }

    const drawFrame = (advance = true) => {
      ctx.clearRect(0, 0, width, height)

      heroRatio += (targetHeroRatio - heroRatio) * 0.1
      if (advance) {
        time += 0.016
      }

      // 1. Suspended zero-G monochrome dust (floats weightlessly on lower pages)
      ctx.fillStyle = '#f5f4f0'
      for (let i = 0; i < ambientParticles.length; i++) {
        const p = ambientParticles[i]
        if (advance) {
          // Smoothly blend between gentle downward drift on Hero and zero-G floating below
          const floatDx = p.vx + Math.sin(time * p.freqX + p.phaseX) * p.amp
          const floatDy = p.vy + Math.cos(time * p.freqY + p.phaseY) * p.amp
          const heroFallBias = heroRatio * 0.18

          p.x += floatDx
          p.y += floatDy + heroFallBias

          if (p.y > height + 8) p.y = -8
          if (p.y < -8) p.y = height + 8
          if (p.x < -8) p.x = width + 8
          if (p.x > width + 8) p.x = -8
        }

        ctx.globalAlpha = p.alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      // 2. Falling Hero dust (only active on the first screen; fades to 0 below)
      if (heroRatio > 0.015) {
        for (let i = 0; i < fallingParticles.length; i++) {
          const p = fallingParticles[i]

          if (advance) {
            p.x += p.vx
            p.y += p.vy
            p.life += p.lifeSpeed

            if (p.life >= 1 || p.x < -20 || p.x > width + 20 || p.y > height + 20) {
              spawnFallingParticle(p, false)
              continue
            }
          }

          const lifeEnvelope = Math.sin(p.life * Math.PI)
          const alpha = p.baseAlpha * lifeEnvelope * heroRatio

          if (alpha <= 0.004) continue

          if (p.isSoft) {
            const r = p.radius * 3.0
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
            grad.addColorStop(0, `rgba(245, 244, 240, ${alpha * 0.72})`)
            grad.addColorStop(1, 'rgba(245, 244, 240, 0)')
            ctx.globalAlpha = 1
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#f5f4f0'
          } else {
            ctx.globalAlpha = alpha
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      ctx.globalAlpha = 1
    }

    const setupCanvas = (force = false) => {
      const newWidth = window.innerWidth
      const newHeight = window.innerHeight
      const isMobile = newWidth < 768

      if (!force && isMobile && Math.abs(newWidth - lastWidth) < 12) {
        return
      }
      lastWidth = newWidth
      width = newWidth
      height = newHeight

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)

      createParticles()
      drawFrame(false)
    }

    setupCanvas(true)

    const handleResize = () => setupCanvas(false)
    const handleScroll = () => {
      targetHeroRatio = computeHeroRatio()
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('scroll', handleScroll, { passive: true })

    if (prefersReducedMotion) {
      return () => {
        window.removeEventListener('resize', handleResize)
        window.removeEventListener('scroll', handleScroll)
      }
    }

    let isPaused = document.body.getAttribute('data-modal-open') === 'true'
    const modalObserver = new MutationObserver(() => {
      isPaused = document.body.getAttribute('data-modal-open') === 'true'
    })
    modalObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-modal-open'],
    })

    const tick = () => {
      if (!isPaused && !document.hidden) {
        drawFrame(true)
      }
      animationFrameId = requestAnimationFrame(tick)
    }

    animationFrameId = requestAnimationFrame(tick)

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
      modalObserver.disconnect()
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 'var(--z-bg)' }}
    />
  )
}
