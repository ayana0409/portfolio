import React, { useState, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { scrollToElement } from '../../utils/helpers'
import DocumentsModal from '../../components/common/DocumentsModal'
import { typography } from '../../config/typography'

/**
 * HeroSection Component (SpaceX 135deg Diagonal Split & Dust Exhaust Stage)
 *
 * - Strictly 100dvh fullscreen viewport with signature 135deg diagonal slash
 * - Top-left half carries the deep obsidian scrim and bold Plus Jakarta Sans headline
 * - Bottom-right half opens directly into the live monochrome dust exhaust canvas
 */
export default function HeroSection({ onExploreClick }) {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)

  const heroRef = useRef(null)
  const contentRef = useRef(null)

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const textItems = contentRef.current?.children
        ? Array.from(contentRef.current.children)
        : []

      if (textItems.length > 0) {
        gsap.from(textItems, {
          opacity: 0,
          y: 22,
          duration: 0.75,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'opacity,transform',
        })
      }
    }, heroRef)

    return () => ctx.revert()
  }, [])

  const handleExplore = () => {
    if (onExploreClick) {
      onExploreClick()
      return
    }
    scrollToElement('projects', 0)
  }

  const roleText =
    currentLang === 'vi'
      ? 'Kỹ sư Phần mềm, Cần Thơ, Việt Nam'
      : 'Software Engineer, Can Tho, Vietnam'

  const heroHeading =
    currentLang === 'vi' ? 'Dương Đoàn Thuận' : 'Duong Doan Thuan'

  const positioningText =
    currentLang === 'vi'
      ? 'Thiết kế hệ thống backend phân tán và giao diện web hiện đại.'
      : 'Engineering distributed backend systems and modern web interfaces.'

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex items-center overflow-hidden bg-transparent"
      style={{
        paddingTop: 'var(--header-height)',
      }}
    >
      {/* 135deg Diagonal Obsidian Mask (Soft top-left contrast zone -> open dust fall) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--scrim-hero-left)' }}
      />

      {/* Edge-to-Edge Foreground Content */}
      <div className="editorial-container relative z-10 py-10 md:py-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div
            ref={contentRef}
            className="lg:col-span-7 flex flex-col items-start text-left min-w-0"
            style={{ gap: 'var(--space-5)' }}
          >
            <p className={typography.hero.role}>{roleText}</p>

            <h1 className={typography.hero.name}>{heroHeading}</h1>

            <p className={typography.hero.slogan}>{positioningText}</p>

            <div
              className="flex flex-wrap items-center"
              style={{ gap: 'var(--space-3)', paddingTop: 'var(--space-3)' }}
            >
              <button type="button" onClick={handleExplore} className="btn-solid">
                {currentLang === 'vi' ? 'Khám phá dự án' : 'Explore projects'}
              </button>

              <button
                type="button"
                onClick={() => setIsDocsModalOpen(true)}
                className="btn-hairline"
              >
                {currentLang === 'vi' ? 'Hồ sơ & Bảng điểm' : 'Resume & Transcript'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Quiet Scroll Cue */}
      <div className="hidden md:block absolute bottom-7 left-0 right-0 z-10 pointer-events-none">
        <div className="editorial-container flex items-center justify-between">
          <span className="text-xs font-mono" style={{ color: 'var(--ink-muted)' }}>
            {currentLang === 'vi' ? 'Cuộn xuống để khám phá' : 'Scroll to explore'}
          </span>
        </div>
      </div>

      {/* Documents Modal */}
      <DocumentsModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </section>
  )
}
