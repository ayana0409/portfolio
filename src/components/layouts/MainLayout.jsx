import React from 'react'
import Header from '../common/Header'
import CosmicBackground from '../common/CosmicBackground'
import { useScrollSnap } from '../../hooks/useScrollSnap'

/**
 * MainLayout Component
 *
 * Full-bleed SpaceX-minimal shell:
 * - Subtle monochrome atmospheric dust layer (CosmicBackground)
 * - Static top cinematic vignette for architectural depth
 * - Fixed minimal edge-aligned Header
 * - Smart 1-page-per-viewport scroll snapping on desktop via useScrollSnap
 */
export default function MainLayout({ children }) {
  useScrollSnap()

  return (
    <div
      className="w-full min-h-screen relative"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--ink-primary)',
      }}
    >
      {/* Subtle monochrome atmospheric dust */}
      <CosmicBackground />

      {/* Static cinematic top vignette for quiet architectural depth */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none cinema-vignette"
        style={{ zIndex: 'var(--z-bg)' }}
      />

      {/* Minimal fixed navigation header */}
      <Header />

      {/* Main content flow */}
      <main className="w-full relative" style={{ zIndex: 'var(--z-content)' }}>
        {children}
      </main>
    </div>
  )
}
