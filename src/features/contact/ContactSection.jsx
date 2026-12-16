import React, { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { typography } from '../../config/typography'
import Footer from '../../components/common/Footer'

/**
 * ContactSection Component (Daylight Earth & Rising Sun Orbital Finale)
 *
 * Completes the 3D orbital day/night bookend with HeroSection:
 * - Hero (00): Night-side Earth (NASA Black Marble city lights) + backlit blue rim
 * - Contact (05): Sunlit daytime Earth + rising Solar Corona from EarthOrbitalCanvas
 */
export default function ContactSection() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useRef(null)
  const headerRef = useRef(null)
  const statementRef = useRef(null)
  const channelsRef = useRef(null)

  // Staggered editorial reveal synced with section entry
  useLayoutEffect(() => {
    const root = sectionRef.current
    if (!root || typeof window === 'undefined') return

    const revealTargets = [headerRef.current, statementRef.current, channelsRef.current].filter(
      Boolean
    )

    const mm = gsap.matchMedia(root)
    mm.add(
      {
        motionOK: '(prefers-reduced-motion: no-preference)',
        motionReduce: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { motionOK } = context.conditions

        if (!motionOK) {
          if (revealTargets.length) {
            gsap.set(revealTargets, { opacity: 1, y: 0 })
          }
          return
        }

        const autoTl = gsap.timeline({ paused: true })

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
            0.12
          )
        }

        let hasEntered = false
        const observer = new IntersectionObserver(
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

        return () => {
          observer.disconnect()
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
      {/* Subtle Readability Scrim over the sunlit 3D Daytime Earth & Rising Sun */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 24% 48%, rgba(2,4,8,0.52) 0%, transparent 78%), linear-gradient(to bottom, rgba(2,4,8,0.44) 0%, transparent 28%, rgba(2,4,8,0.32) 100%)',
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
            textShadow: '0 2px 24px rgba(2, 4, 8, 0.72)',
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
