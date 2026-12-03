import React, { useState, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import { scrollToElement } from '../../utils/helpers'
import DocumentsModal from '../../components/common/DocumentsModal'
import OrbitalTrajectory from '../../components/common/OrbitalTrajectory'
import { typography } from '../../config/typography'

/**
 * HeroSection Component (Master-Timeline SpaceX Earth Orbital Stage)
 *
 * Built per .skills/gsap-web, .skills/60fps-animation & .skills/accessible-animation:
 * - Single coordinated GSAP master timeline with masked line-wipe headline reveal
 * - Tiered gsap.matchMedia() gating (full 3D/parallax vs 150ms opacity fade)
 * - Live 60fps mouse-steered orbital horizon parallax using gsap.quickTo
 * - 3D rotating wireframe planet & satellite trajectories (OrbitalGlobe3D)
 */
export default function HeroSection({ onExploreClick }) {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)

  const heroRef = useRef(null)
  const roleRef = useRef(null)
  const titleRef = useRef(null)
  const sloganRef = useRef(null)
  const actionsRef = useRef(null)
  const horizonRef = useRef(null)
  const atmosphereRef = useRef(null)

  useEffect(() => {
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
          gsap.fromTo(
            [roleRef.current, titleRef.current, sloganRef.current, actionsRef.current],
            { opacity: 0 },
            { opacity: 1, duration: 0.16, stagger: 0.04, ease: 'power1.out' }
          )
          return
        }

        // Single orchestrated GSAP master timeline (per .skills/gsap-web)
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out', duration: 0.75 },
        })

        tl.from(horizonRef.current, {
          y: 68,
          opacity: 0,
          duration: 1.25,
          clearProps: 'opacity',
        })
          .from(
            atmosphereRef.current,
            { opacity: 0, duration: 1.35, ease: 'power2.out' },
            '<'
          )
          .from(
            roleRef.current,
            { y: 16, opacity: 0, duration: 0.55, clearProps: 'transform' },
            '-=0.9'
          )
          .from(
            titleRef.current,
            {
              yPercent: 130,
              opacity: 0,
              duration: 0.9,
              ease: 'power4.out',
              clearProps: 'transform,opacity',
            },
            '-=0.35'
          )
          .from(
            sloganRef.current,
            { y: 18, opacity: 0, duration: 0.65, clearProps: 'transform' },
            '-=0.55'
          )
          .from(
            actionsRef.current?.children ? Array.from(actionsRef.current.children) : [],
            {
              y: 14,
              opacity: 0,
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
          }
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
    scrollToElement('projects', 0)
  }

  const roleText =
    currentLang === 'vi'
      ? 'Kỹ sư Phần mềm, Cần Thơ, Việt Nam'
      : 'Software Engineer, Can Tho, Vietnam'

  const heroHeading =
    currentLang === 'vi' ? 'DƯƠNG ĐOÀN THUẬN' : 'DUONG DOAN THUAN'

  const positioningText =
    currentLang === 'vi'
      ? 'Thiết kế hệ thống backend phân tán và giao diện web hiện đại.'
      : 'Engineering distributed backend systems and modern web interfaces.'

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
      {/* Breathing Earth Orbital Atmosphere Layers */}
      <div ref={atmosphereRef} aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0 motion-safe:animate-horizon-breathe"
          style={{ background: 'var(--earth-atmosphere-outer)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'var(--earth-atmosphere-core)' }}
        />
      </div>

      {/* Interactive Parallax Planetary Curvature Silhouette */}
      <div
        ref={horizonRef}
        aria-hidden="true"
        className="absolute left-[-42%] right-[-42%] sm:left-[-26%] sm:right-[-26%] lg:left-[-18%] lg:right-[-18%] bottom-[-55dvh] sm:bottom-[-58dvh] h-[66dvh] sm:h-[70dvh] rounded-[50%] pointer-events-none"
        style={{
          background: 'var(--earth-planet-body)',
          boxShadow: 'var(--earth-rim-shadow)',
        }}
      />

      {/* SpaceX Orbital Telemetry Trajectory Arc & MotionPath Beacon */}
      <OrbitalTrajectory />

      {/* Centered Monumental SpaceX Content */}
      <div className="editorial-container relative z-10">
        <div
          className="w-full flex flex-col items-center text-center min-w-0"
          style={{ gap: 'var(--space-5)' }}
        >
          <p ref={roleRef} className={typography.hero.role}>
            {roleText}
          </p>

          {/* Masked line-wipe container with generous vertical clearance for Vietnamese diacritics */}
          <div className="overflow-hidden w-full py-3 sm:py-4">
            <h1
              ref={titleRef}
              className="font-display font-extrabold uppercase tracking-[-0.025em] leading-[1.12] w-full"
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
            className={`${typography.hero.slogan} mx-auto`}
            style={{ maxWidth: '46ch' }}
          >
            {positioningText}
          </p>

          <div
            ref={actionsRef}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4"
            style={{ paddingTop: 'var(--space-4)' }}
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

      {/* Documents Modal */}
      <DocumentsModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </section>
  )
}
