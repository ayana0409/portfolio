import React, { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'
import Footer from '../../components/common/Footer'
import OrbitalTrajectory from '../../components/common/OrbitalTrajectory'

/**
 * ContactSection Component (Inverted Daylight Earth Orbital Finale)
 *
 * Completes the orbital day/night bookend with HeroSection:
 * - Hero (00): Night-side Earth rising from the bottom
 * - Contact (05): Sunlit daytime Earth inverted at the top with radiant sky-blue
 *   atmosphere, soft cloud bands, subtle pointer parallax, and inverted orbital trajectory
 */
export default function ContactSection() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })
  const dayEarthRef = useRef(null)

  // Subtle 60fps pointer parallax on the inverted daylight Earth (fine pointers only)
  useEffect(() => {
    const el = dayEarthRef.current
    if (!el || typeof window === 'undefined') return

    const mm = gsap.matchMedia()
    mm.add(
      {
        motionOK: '(prefers-reduced-motion: no-preference)',
        finePointer: '(pointer: fine)',
      },
      (context) => {
        const { motionOK, finePointer } = context.conditions
        if (!motionOK || !finePointer) return

        const moveX = gsap.quickTo(el, 'x', { duration: 1.0, ease: 'power3.out' })
        const moveY = gsap.quickTo(el, 'y', { duration: 1.0, ease: 'power3.out' })

        const handlePointerMove = (e) => {
          const nx = (e.clientX / window.innerWidth - 0.5) * 24
          const ny = (e.clientY / window.innerHeight - 0.5) * 10
          moveX(nx)
          moveY(ny)
        }

        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        return () => window.removeEventListener('pointermove', handlePointerMove)
      }
    )

    return () => mm.revert()
  }, [])

  const email = portfolioData.contact?.email || 'duongdoanthuan2003@gmail.com'
  const githubUrl = portfolioData.contact?.github || 'https://github.com/ayana0409'
  const linkedinUrl = portfolioData.contact?.linkedin || 'https://www.linkedin.com/in/thuanduongdev/'

  const channels = [
    {
      index: '01',
      label: 'Email',
      value: email,
      href: `mailto:${email}`,
      external: false,
    },
    {
      index: '02',
      label: 'GitHub',
      value: '@ayana0409',
      href: githubUrl,
      external: true,
    },
    {
      index: '03',
      label: 'LinkedIn',
      value: '@thuanduongdev',
      href: linkedinUrl,
      external: true,
    },
  ]

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-between overflow-hidden"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      {/* ── Inverted Daylight Earth Atmosphere (Shining downward from top) ── */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0 motion-safe:animate-horizon-breathe"
          style={{ background: 'var(--earth-day-atmosphere-outer)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'var(--earth-day-atmosphere-core)' }}
        />
      </div>

      {/* Inverted Sunlit Earth Hemisphere Curvature with Oceanic Blue & Cloud Wisps */}
      <div
        ref={dayEarthRef}
        aria-hidden="true"
        className="absolute left-[-42%] right-[-42%] sm:left-[-26%] sm:right-[-26%] lg:left-[-18%] lg:right-[-18%] top-[-55dvh] sm:top-[-57dvh] h-[66dvh] sm:h-[70dvh] rounded-[50%] pointer-events-none overflow-hidden"
        style={{
          background: 'var(--earth-day-planet-body)',
          boxShadow: 'var(--earth-day-rim-shadow)',
        }}
      >
        {/* High-altitude sunlit cloud wisps along the daytime hemisphere */}
        <div
          className="absolute inset-0"
          style={{ background: 'var(--earth-day-clouds)' }}
        />
      </div>

      {/* Inverted Daytime Orbital Trajectory Arc & Sunlit Spacecraft Beacon */}
      <OrbitalTrajectory inverted daylight />

      {/* Subtle Top Readability Scrim behind Header & Section Title */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--scrim-contact-top)' }}
      />

      {/* Top Section Header */}
      <div className="editorial-container relative z-10 shrink-0" data-animate>
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-medium" style={{ color: 'var(--ink-primary)' }}>
            05
          </span>
          <h2 className={typography.contact.sectionTitle}>
            {t('contact.title', currentLang === 'vi' ? 'Liên hệ & Hợp tác' : 'Get in Touch')}
          </h2>
        </div>
      </div>

      {/* Center: Monumental Closing Statement */}
      <div className="editorial-container relative z-10 my-auto py-4" data-animate>
        <p
          className="font-display font-extrabold tracking-[-0.035em] leading-[1.08] max-w-[26ch]"
          style={{
            fontSize: 'clamp(1.75rem, 4.2vw, 4rem)',
            color: 'var(--ink-primary)',
          }}
        >
          {currentLang === 'vi'
            ? 'Sẵn sàng đồng hành cùng hệ thống và sản phẩm tiếp theo của bạn.'
            : 'Ready to engineer your next distributed system and web platform.'}
        </p>
      </div>

      {/* Bottom: 100% Full-Bleed Translucent Steel Channel Grid + Footer */}
      <div
        className="relative z-10 w-full shrink-0 backdrop-blur-md"
        style={{ backgroundColor: 'var(--surface-glass)' }}
        data-animate
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 hairline-top divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
          {channels.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noreferrer' : undefined}
              className="group py-5 sm:py-8 flex flex-col justify-between gap-2 transition-colors duration-200 hover:bg-[var(--bg-surface-elevated)]"
              style={{ paddingInline: 'var(--gutter-x)' }}
            >
              <div className="flex items-center justify-between">
                <span className={typography.contact.rowLabel}>{item.label}</span>
                <span
                  className="text-xs font-mono transition-colors duration-200 group-hover:text-[var(--accent-limb)]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {item.index}
                </span>
              </div>
              <span
                className="font-display font-bold text-base sm:text-xl lg:text-2xl tracking-[-0.02em] break-all sm:break-normal transition-colors duration-200 group-hover:text-[var(--accent-limb)]"
                style={{ color: 'var(--ink-primary)' }}
              >
                {item.value}
              </span>
            </a>
          ))}
        </div>

        <div className="editorial-container pb-5 sm:pb-6">
          <Footer />
        </div>
      </div>
    </section>
  )
}
