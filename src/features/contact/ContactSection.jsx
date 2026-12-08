import React, { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { typography } from '../../config/typography'
import Footer from '../../components/common/Footer'
import contractBg from '../../assets/images/background/contract-bg.webp'

/**
 * ContactSection Component (Inverted Daylight Earth Orbital Finale)
 *
 * Completes the orbital day/night bookend with HeroSection:
 * - Hero (00): Night-side Earth rising from the bottom (zooms in & moves up on scroll)
 * - Contact (05): Sunlit daytime Earth at the top (zooms out & moves down, then reveals contact info)
 */
export default function ContactSection() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useRef(null)
  const dayEarthRef = useRef(null)
  const bgZoomRef = useRef(null)
  const headerRef = useRef(null)
  const statementRef = useRef(null)
  const channelsRef = useRef(null)

  // Inverted scroll-driven ascent/zoom-out + delayed info reveal + 60fps pointer parallax
  useLayoutEffect(() => {
    const root = sectionRef.current
    const el = dayEarthRef.current
    if (!root || !el || typeof window === 'undefined') return

    const revealTargets = [headerRef.current, statementRef.current, channelsRef.current].filter(
      Boolean
    )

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
          if (bgZoomRef.current) {
            gsap.set(bgZoomRef.current, { scale: 1.2 })
          }
          if (revealTargets.length) {
            gsap.set(revealTargets, { opacity: 1, y: 0 })
          }
          return
        }

        // Opposite of Hero: automatically animate Earth down & zoom out, then reveal info on enter
        let observer = null
        if (bgZoomRef.current) {
          const autoTl = gsap.timeline({ paused: true })

          autoTl.fromTo(
            bgZoomRef.current,
            { scale: 1.38, yPercent: -8, force3D: true },
            { scale: 1.2, yPercent: 0, duration: 1.0, ease: 'power3.out', force3D: true },
            0
          )

          if (revealTargets.length) {
            autoTl.fromTo(
              revealTargets,
              { opacity: 0, y: 28 },
              {
                opacity: 1,
                y: 0,
                duration: 0.65,
                stagger: 0.1,
                ease: 'power2.out',
              },
              0.25
            )
          }

          // Use IntersectionObserver so it triggers reliably regardless of Hero's pin-spacer offset.
          // Only reset when Contact scrolls completely below the viewport to avoid flickering during swipes.
          let hasEntered = false
          observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0]
              if (!entry) return
              if (entry.isIntersecting && entry.intersectionRatio >= 0.15) {
                if (!hasEntered) {
                  hasEntered = true
                  autoTl.restart()
                }
              } else if (!entry.isIntersecting && entry.boundingClientRect.top >= window.innerHeight - 10) {
                hasEntered = false
                autoTl.pause(0)
              }
            },
            { threshold: [0, 0.15] }
          )
          observer.observe(root)
        }

        if (!finePointer) {
          return () => {
            observer?.disconnect()
          }
        }

        const moveX = gsap.quickTo(el, 'x', { duration: 1.0, ease: 'power3.out' })
        const moveY = gsap.quickTo(el, 'y', { duration: 1.0, ease: 'power3.out' })

        const handlePointerMove = (e) => {
          const nx = (e.clientX / window.innerWidth - 0.5) * 24
          const ny = (e.clientY / window.innerHeight - 0.5) * 10
          moveX(nx)
          moveY(ny)
        }

        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        return () => {
          observer?.disconnect()
          window.removeEventListener('pointermove', handlePointerMove)
        }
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
      {/* Real Daylight Earth Background (Inverted at top) with subtle parallax overscan */}
      <div
        ref={dayEarthRef}
        aria-hidden="true"
        className="absolute -inset-6 pointer-events-none select-none"
      >
        <div
          ref={bgZoomRef}
          className="w-full h-full origin-center will-change-transform transform-gpu"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <img
            src={contractBg}
            alt=""
            draggable={false}
            decoding="async"
            className="w-full h-full object-cover object-top transform-gpu"
            style={{ backfaceVisibility: 'hidden' }}
          />
        </div>
      </div>

      {/* Subtle Top Readability Scrim behind Header & Section Title */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.28) 24%, transparent 60%)',
        }}
      />

      {/* Top Section Header */}
      <div ref={headerRef} className="editorial-container relative z-10 shrink-0 opacity-0">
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
      <div ref={statementRef} className="editorial-container relative z-10 my-auto py-4 opacity-0">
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
        ref={channelsRef}
        className="relative z-10 w-full shrink-0 backdrop-blur-md opacity-0"
        style={{ backgroundColor: 'var(--surface-glass)' }}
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
