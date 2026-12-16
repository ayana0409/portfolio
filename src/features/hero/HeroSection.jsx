import React, { useState, useLayoutEffect, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import DocumentsModal from '../../components/common/DocumentsModal'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * HeroSection Component (Master-Timeline SpaceX Earth Orbital Stage)
 *
 * Layered directly over the persistent WebGL EarthOrbitalCanvas (night-side hemisphere):
 * - Single coordinated GSAP master timeline with masked line-wipe headline reveal
 * - Tiered gsap.matchMedia() gating (full motion vs 160ms opacity fade)
 */
export default function HeroSection({ onExploreClick }) {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)
  const { jumpToSection, setFullscreenModal } = usePortfolioUI()

  // Keep DocumentsModal state synced with PortfolioUIContext for desktop split-screen with ChatBot
  useEffect(() => {
    setFullscreenModal('documents', isDocsModalOpen)
  }, [isDocsModalOpen, setFullscreenModal])

  useEffect(() => {
    return () => setFullscreenModal('documents', false)
  }, [setFullscreenModal])

  const heroRef = useRef(null)
  const contentRef = useRef(null)
  const roleRef = useRef(null)
  const titleRef = useRef(null)
  const sloganRef = useRef(null)
  const actionsRef = useRef(null)

  // Run before first browser paint to prevent FOUC on initial load
  useLayoutEffect(() => {
    const root = heroRef.current
    if (!root) return

    const mm = gsap.matchMedia(root)

    mm.add(
      {
        motionOK: '(prefers-reduced-motion: no-preference)',
        motionReduce: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { motionOK } = context.conditions

        if (!motionOK) {
          // Tier 2 reduced-motion: soft 160ms opacity reveal, zero spatial travel
          const targets = [
            roleRef.current,
            titleRef.current,
            sloganRef.current,
            ...(actionsRef.current?.children ? Array.from(actionsRef.current.children) : []),
          ].filter(Boolean)

          gsap.fromTo(
            targets,
            { opacity: 0 },
            { opacity: 1, duration: 0.16, stagger: 0.04, ease: 'power1.out' }
          )
          return
        }

        // Single orchestrated GSAP master timeline (zero FOUC via initial CSS opacity-0)
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out', duration: 0.75 },
        })

        tl.fromTo(
          roleRef.current,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, clearProps: 'transform' }
        )
          .fromTo(
            titleRef.current,
            { yPercent: 130, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.9,
              ease: 'power4.out',
              clearProps: 'transform',
            },
            '-=0.3'
          )
          .fromTo(
            sloganRef.current,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.65, clearProps: 'transform' },
            '-=0.55'
          )
          .fromTo(
            actionsRef.current?.children ? Array.from(actionsRef.current.children) : [],
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.1,
              duration: 0.5,
              clearProps: 'transform',
            },
            '-=0.4'
          )
      }
    )

    return () => mm.revert()
  }, [])

  const handleExplore = () => {
    if (onExploreClick) {
      onExploreClick()
      return
    }
    jumpToSection('projects')
  }

  const roleText =
    currentLang === 'vi'
      ? 'Kỹ sư Phần mềm, Cần Thơ, Việt Nam'
      : 'Software Engineer, Can Tho, Vietnam'

  const heroHeading =
    currentLang === 'vi' ? 'DƯƠNG ĐOÀN THUẬN' : 'DUONG DOAN THUAN'

  const positioningText =
    currentLang === 'vi'
      ? 'Làm phần mềm gọn gàng, chạy ổn định và dễ dùng.'
      : 'Building clean, reliable software that is easy to use.'

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-center items-center overflow-hidden bg-transparent"
      style={{
        paddingTop: 'var(--header-height)',
        paddingBottom: '10dvh',
      }}
    >
      {/* Subtle typography contrast scrim over the live 3D Night Earth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 46% at 50% 44%, rgba(2,4,8,0.48) 0%, transparent 100%)',
        }}
      />

      {/* Centered Monumental SpaceX Content */}
      <div ref={contentRef} className="editorial-container relative z-10">
        <div
          className="w-full flex flex-col items-center text-center min-w-0"
          style={{ gap: 'var(--space-5)' }}
        >
          <p ref={roleRef} className={`${typography.hero.role} opacity-0`}>
            {roleText}
          </p>

          {/* Masked line-wipe container with generous vertical clearance for Vietnamese diacritics */}
          <div className="overflow-hidden w-full py-3 sm:py-4">
            <h1
              ref={titleRef}
              className="font-display font-extrabold uppercase tracking-[-0.025em] leading-[1.12] w-full opacity-0"
              style={{
                fontSize: 'var(--text-hero)',
                color: 'var(--ink-primary)',
              }}
            >
              {heroHeading}
            </h1>
          </div>

          <p
            ref={sloganRef}
            className={`${typography.hero.slogan} mx-auto opacity-0`}
            style={{ maxWidth: '46ch' }}
          >
            {positioningText}
          </p>

          <div
            ref={actionsRef}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
            style={{ paddingTop: 'var(--space-4)' }}
          >
            <button type="button" onClick={handleExplore} className="btn-solid opacity-0">
              {currentLang === 'vi' ? 'Khám phá dự án' : 'Explore projects'}
            </button>

            <button
              type="button"
              onClick={() => setIsDocsModalOpen(true)}
              className="btn-hairline opacity-0"
            >
              {currentLang === 'vi' ? 'Hồ sơ & Bảng điểm' : 'Resume & Transcript'}
            </button>
          </div>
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
