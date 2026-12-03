import React, { useEffect, useRef } from 'react'

/**
 * OrbitalGlobe3D Component (Real-Time 3D Projected Aerospace Wireframe Planet)
 *
 * Pure 2D-canvas 3D projection engine (zero external 3D library overhead):
 * - Renders a giant rotating 3D geodesic latitude/longitude planet rising from the lower Hero horizon
 * - Includes two inclined 3D orbital satellite rings with orbiting telemetry beacons
 * - Interactive 3D pitch/yaw tilt steered smoothly by mouse movement
 * - Pauses automatically when scrolled out of Hero, tab hidden, or modal open
 * - Respects prefers-reduced-motion (renders a single crisp 3D frame)
 */
export default function OrbitalGlobe3D() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const reduceQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    let prefersReducedMotion = reduceQuery ? reduceQuery.matches : false

    let animId = null
    let width = window.innerWidth
    let height = window.innerHeight
    let lastWidth = width

    let rotY = 0
    let targetTiltX = 0.28
    let tiltX = 0.28
    let targetYawOffset = 0
    let yawOffset = 0

    // Precompute latitude & longitude grid curves on unit sphere
    const LAT_STEPS = 9
    const LON_STEPS = 18
    const SEGMENTS = 64

    // Precompute 2 inclined orbital tracks (radius > 1.0)
    const ORBITS = [
      { radius: 1.14, tiltX: 0.42, tiltZ: -0.26, speed: 0.9, phase: 0.4 },
      { radius: 1.24, tiltX: -0.35, tiltZ: 0.32, speed: -0.65, phase: 2.6 },
    ]

    const project3D = (x, y, z, cx, cy, scale, fov) => {
      const perspective = fov / (fov + z)
      return {
        sx: cx + x * scale * perspective,
        sy: cy + y * scale * perspective,
        z,
        perspective,
      }
    }

    const rotatePoint = (x, y, z, angleY, angleX) => {
      // Rotate around Y axis
      const cosY = Math.cos(angleY)
      const sinY = Math.sin(angleY)
      const x1 = x * cosY - z * sinY
      const z1 = x * sinY + z * cosY

      // Rotate around X axis
      const cosX = Math.cos(angleX)
      const sinX = Math.sin(angleX)
      const y2 = y * cosX - z1 * sinX
      const z2 = y * sinX + z1 * cosX

      return { x: x1, y: y2, z: z2 }
    }

    const drawFrame = (advance = true) => {
      ctx.clearRect(0, 0, width, height)

      if (advance) {
        rotY += 0.0022
        tiltX += (targetTiltX - tiltX) * 0.045
        yawOffset += (targetYawOffset - yawOffset) * 0.045
      }

      const isMobile = width < 768
      const globeRadius = isMobile ? Math.min(width * 0.72, 340) : Math.min(width * 0.44, 620)
      const cx = width * 0.5
      // Center of the 3D sphere sits below the bottom edge so the upper hemisphere rises like an orbital horizon
      const cy = height + globeRadius * (isMobile ? 0.52 : 0.46)
      const fov = globeRadius * 3.2
      const activeRotY = rotY + yawOffset

      // 1. Subtle 3D Latitude Rings
      for (let i = 1; i < LAT_STEPS; i++) {
        const lat = (i / LAT_STEPS) * Math.PI - Math.PI / 2
        const r = Math.cos(lat)
        const y0 = Math.sin(lat)

        ctx.beginPath()
        let started = false
        for (let s = 0; s <= SEGMENTS; s++) {
          const lon = (s / SEGMENTS) * Math.PI * 2
          const x0 = r * Math.cos(lon)
          const z0 = r * Math.sin(lon)
          const pt = rotatePoint(x0, y0, z0, activeRotY, tiltX)

          // Cull back-facing hemisphere for clean aerospace wireframe readability
          if (pt.z < 0.08) {
            const p = project3D(pt.x, pt.y, pt.z, cx, cy, globeRadius, fov)
            if (!started) {
              ctx.moveTo(p.sx, p.sy)
              started = true
            } else {
              ctx.lineTo(p.sx, p.sy)
            }
          } else {
            started = false
          }
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)'
        ctx.lineWidth = 0.85
        ctx.stroke()
      }

      // 2. Subtle 3D Longitude Meridians
      for (let j = 0; j < LON_STEPS; j++) {
        const lon = (j / LON_STEPS) * Math.PI * 2
        ctx.beginPath()
        let started = false
        for (let s = 0; s <= SEGMENTS; s++) {
          const lat = (s / SEGMENTS) * Math.PI - Math.PI / 2
          const x0 = Math.cos(lat) * Math.cos(lon)
          const y0 = Math.sin(lat)
          const z0 = Math.cos(lat) * Math.sin(lon)
          const pt = rotatePoint(x0, y0, z0, activeRotY, tiltX)

          if (pt.z < 0.08) {
            const p = project3D(pt.x, pt.y, pt.z, cx, cy, globeRadius, fov)
            if (!started) {
              ctx.moveTo(p.sx, p.sy)
              started = true
            } else {
              ctx.lineTo(p.sx, p.sy)
            }
          } else {
            started = false
          }
        }
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.11)'
        ctx.lineWidth = 0.75
        ctx.stroke()
      }

      // 3. Inclined 3D Orbital Satellite Trajectories & Glowing Beacons
      for (let o = 0; o < ORBITS.length; o++) {
        const orbit = ORBITS[o]
        const cosZ = Math.cos(orbit.tiltZ)
        const sinZ = Math.sin(orbit.tiltZ)

        ctx.beginPath()
        let started = false
        for (let s = 0; s <= 96; s++) {
          const theta = (s / 96) * Math.PI * 2
          const ox = Math.cos(theta) * orbit.radius
          const oz = Math.sin(theta) * orbit.radius
          // Tilt orbit ring around Z
          const rx = ox * cosZ
          const ry = ox * sinZ
          const pt = rotatePoint(rx, ry, oz, activeRotY * 0.45, tiltX + orbit.tiltX)

          if (pt.z < 0.35) {
            const p = project3D(pt.x, pt.y, pt.z, cx, cy, globeRadius, fov)
            if (!started) {
              ctx.moveTo(p.sx, p.sy)
              started = true
            } else {
              ctx.lineTo(p.sx, p.sy)
            }
          } else {
            started = false
          }
        }
        ctx.strokeStyle = o === 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(244, 247, 251, 0.14)'
        ctx.lineWidth = o === 0 ? 1.1 : 0.8
        ctx.stroke()

        // Orbiting telemetry satellite beacon along the 3D ring
        const satTheta = rotY * 2.2 * orbit.speed + orbit.phase
        const sx0 = Math.cos(satTheta) * orbit.radius
        const sz0 = Math.sin(satTheta) * orbit.radius
        const srx = sx0 * cosZ
        const sry = sx0 * sinZ
        const satPt = rotatePoint(srx, sry, sz0, activeRotY * 0.45, tiltX + orbit.tiltX)

        if (satPt.z < 0.2) {
          const sp = project3D(satPt.x, satPt.y, satPt.z, cx, cy, globeRadius, fov)
          const glow = ctx.createRadialGradient(sp.sx, sp.sy, 0, sp.sx, sp.sy, 12)
          glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)')
          glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.5)')
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(sp.sx, sp.sy, 12, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = '#f4f7fb'
          ctx.beginPath()
          ctx.arc(sp.sx, sp.sy, 2.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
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

      drawFrame(false)
    }

    setupCanvas(true)

    const handleResize = () => setupCanvas(false)
    const handleMouseMove = (e) => {
      const nx = e.clientX / Math.max(1, width) - 0.5
      const ny = e.clientY / Math.max(1, height) - 0.5
      targetYawOffset = nx * 0.45
      targetTiltX = 0.28 + ny * 0.24
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    const handleReducedChange = (e) => {
      prefersReducedMotion = e.matches
      if (prefersReducedMotion) {
        drawFrame(false)
      }
    }
    reduceQuery?.addEventListener('change', handleReducedChange)

    let isPaused = document.body.getAttribute('data-modal-open') === 'true'
    const modalObserver = new MutationObserver(() => {
      isPaused = document.body.getAttribute('data-modal-open') === 'true'
    })
    modalObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-modal-open'],
    })

    const tick = () => {
      // Only animate while Hero is visible and reduced-motion is off
      const isHeroInView = (window.scrollY || 0) < height * 1.15
      if (!prefersReducedMotion && !isPaused && !document.hidden && isHeroInView) {
        drawFrame(true)
      }
      animId = requestAnimationFrame(tick)
    }

    animId = requestAnimationFrame(tick)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      reduceQuery?.removeEventListener('change', handleReducedChange)
      modalObserver.disconnect()
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}
