import React, { useState, useLayoutEffect, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useTranslation } from 'react-i18next'
import DocumentsModal from '../../components/common/DocumentsModal'
import heroBg from '../../assets/images/background/hero-bg.webp'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

gsap.registerPlugin(ScrollTrigger)

/**
 * HeroSection Component (Master-Timeline SpaceX Earth Orbital Stage)
 *
 * Built per .skills/gsap-web, .skills/60fps-animation & .skills/accessible-animation:
 * - Single coordinated GSAP master timeline with masked line-wipe headline reveal
 * - Tiered gsap.matchMedia() gating (full parallax vs 150ms opacity fade)
 * - Live 60fps mouse-steered orbital horizon parallax using gsap.quickTo
 * - Real Earth horizon photography background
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
  const horizonRef = useRef(null)
  const bgZoomRef = useRef(null)

  // Run before first browser paint to prevent FOUC on initial load
  useLayoutEffect(() => {
    const root = heroRef.current
    if (!root) return

    const mm = gsap.matchMedia(root)

    mm.add(
      {
        motionOK: '(prefers-reduced-motion: no-preference)',
        motionReduce: '(prefers-reduced-motion: reduce)',
        finePointer: '(pointer: fine)',
      },
      (context) => {
        const { motionOK, finePointer } = context.conditions

        if (!motionOK) {
          // Tier 2 reduced-motion: soft 160ms opacity reveal, zero spatial travel
          if (bgZoomRef.current) {
            gsap.set(bgZoomRef.current, { scale: 1.2 })
          }

          const targets = [
            horizonRef.current,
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

        // Scroll-driven pinned descent (desktop fine-pointer only; mobile touch relies on clean native snap)
        let cleanupPinClass = null
        let autoScrollTimer = null
        if (bgZoomRef.current && !finePointer) {
          gsap.set(bgZoomRef.current, { scale: 1.2 })
        }
        if (bgZoomRef.current && finePointer) {
          const htmlEl = document.documentElement
          htmlEl.classList.add('hero-pinning')
          let isAutoScrolling = false

          const scrollTl = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: 'top top',
              end: '+=32%',
              pin: true,
              pinSpacing: true,
              scrub: 0.25,
              anticipatePin: 1,
              onEnter: () => {
                if (!window.__headerNavigating) {
                  htmlEl.classList.add('hero-pinning')
                }
              },
              onLeave: (self) => {
                htmlEl.classList.remove('hero-pinning')
                if (window.__headerNavigating) return
                if (self.direction === 1 && !isAutoScrolling) {
                  isAutoScrolling = true
                  document.getElementById('about')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                  clearTimeout(autoScrollTimer)
                  autoScrollTimer = setTimeout(() => {
                    isAutoScrolling = false
                  }, 700)
                }
              },
              // Keep snap enabled when scrolling up from About so it glides smoothly to top (0)
              onEnterBack: () => {
                if (!isAutoScrolling && !window.__headerNavigating) {
                  htmlEl.classList.remove('hero-pinning')
                }
              },
              onLeaveBack: () => {
                if (!window.__headerNavigating) {
                  htmlEl.classList.add('hero-pinning')
                }
              },
            },
          })

          // Ensure hero-pinning is always restored once scroll settles near top (handles subpixel snap offsets)
          const syncTopPinState = () => {
            if (!window.__headerNavigating && window.scrollY <= 8) {
              htmlEl.classList.add('hero-pinning')
            }
          }
          window.addEventListener('scroll', syncTopPinState, { passive: true })

          scrollTl.fromTo(
            bgZoomRef.current,
            { scale: 1.2, yPercent: 0, force3D: true },
            { scale: 1.38, yPercent: -10, ease: 'none', force3D: true },
            0
          )

          if (contentRef.current) {
            scrollTl.fromTo(
              contentRef.current,
              { opacity: 1, y: 0 },
              { opacity: 0, y: -36, ease: 'power1.in' },
              0.15
            )
          }

          cleanupPinClass = () => {
            window.removeEventListener('scroll', syncTopPinState)
            clearTimeout(autoScrollTimer)
            htmlEl.classList.remove('hero-pinning')
          }
        }

        // Single orchestrated GSAP master timeline (per .skills/gsap-web)
        // Elements start with CSS opacity-0 to guarantee zero FOUC before timeline runs
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out', duration: 0.75 },
        })

        tl.fromTo(
          horizonRef.current,
          { y: 36, scale: 1.06, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 1.25,
            clearProps: 'scale',
          }
        )
          .fromTo(
            roleRef.current,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, clearProps: 'transform' },
            '-=0.9'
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
            '-=0.35'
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

        // Damped 60fps pointer parallax on Earth horizon (fine pointers only)
        if (finePointer && horizonRef.current) {
          const moveHorizonX = gsap.quickTo(horizonRef.current, 'x', {
            duration: 1.0,
            ease: 'power3.out',
          })
          const moveHorizonY = gsap.quickTo(horizonRef.current, 'y', {
            duration: 1.0,
            ease: 'power3.out',
          })

          const handlePointerMove = (e) => {
            const normX = (e.clientX / window.innerWidth - 0.5) * -26
            const normY = (e.clientY / window.innerHeight - 0.5) * -12
            moveHorizonX(normX)
            moveHorizonY(normY)
          }

          window.addEventListener('pointermove', handlePointerMove, { passive: true })
          return () => {
            window.removeEventListener('pointermove', handlePointerMove)
            cleanupPinClass?.()
          }
        }

        return () => {
          cleanupPinClass?.()
        }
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
      {/* Real Earth Horizon Background with subtle parallax overscan */}
      <div
        ref={horizonRef}
        aria-hidden="true"
        className="absolute -inset-6 pointer-events-none select-none opacity-0"
      >
        <div
          ref={bgZoomRef}
          className="w-full h-full origin-center will-change-transform transform-gpu"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <img
            src={heroBg}
            alt=""
            draggable={false}
            decoding="async"
            className="w-full h-full object-cover object-bottom transform-gpu"
            style={{ backfaceVisibility: 'hidden' }}
          />
        </div>
      </div>

      {/* Subtle bottom fade into canvas & contrast scrim behind hero typography */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 45%, rgba(0,0,0,0.45) 0%, transparent 100%), linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, transparent 35%, transparent 78%, var(--bg-canvas) 100%)',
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
