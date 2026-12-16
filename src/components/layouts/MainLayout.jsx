import React, { useEffect, useRef } from 'react'
import Header from '../common/Header'
import EarthOrbitalCanvas from '../common/EarthOrbitalCanvas'
import { useScrollSnap } from '../../hooks/useScrollSnap'

/**
 * MainLayout Component
 *
 * Full-bleed SpaceX Earth Orbit shell:
 * - 3D forward-flight CosmicBackground starfield
 * - Top razor-thin SpaceX mission scroll progress bar (GPU scaleX)
 * - Fixed minimal edge-aligned Header
 * - Fullscreen 1-page-per-swipe snapping via useScrollSnap
 */
export default function MainLayout({ children }) {
  useScrollSnap()
  const progressBarRef = useRef(null)

  // Smooth GPU-composited scroll progress rail
  useEffect(() => {
    let rafId = null

    const updateProgress = () => {
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`
      }
      rafId = null
    }

    const handleScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateProgress)
      }
    }

    updateProgress()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  return (
    <div
      className="w-full min-h-screen relative"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--ink-primary)',
      }}
    >
      {/* Persistent 3D WebGL Earth & Counter-Rotating Starfield */}
      <EarthOrbitalCanvas />

      {/* Static subtle top orbital vignette */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none cinema-vignette"
        style={{ zIndex: 'var(--z-bg)' }}
      />

      {/* Razor-Thin SpaceX Mission Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] pointer-events-none"
        style={{ zIndex: 'var(--z-fab)' }}
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{
            backgroundColor: 'var(--accent-limb)',
            transform: 'scaleX(0)',
          }}
        />
      </div>

      {/* Minimal fixed navigation header */}
      <Header />

      {/* Main content flow */}
      <main className="w-full relative" style={{ zIndex: 'var(--z-content)' }}>
        {children}
      </main>
    </div>
  )
}
