import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import DocumentsModal from '../../components/common/DocumentsModal'
import { typography } from '../../config/typography'

/**
 * AboutSection Component (SpaceX Earth Orbit Mission Brief & Telemetry Strip)
 *
 * - Subtle right-edge orbital blue rim light + monumental background numeral
 * - Refined Inter body narrative for effortless reading
 * - Edge-to-edge translucent steel 3-column telemetry strip along the bottom
 */
export default function AboutSection() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })

  const bio = portfolioData.about.bio?.[currentLang] || portfolioData.about.bio?.vi || ''
  const role = portfolioData.about.role?.[currentLang] || portfolioData.about.role?.vi || ''

  const pillars = [
    {
      index: '01',
      value: '.NET / NestJS',
      label: currentLang === 'vi' ? 'Nền tảng Backend' : 'Backend Core',
    },
    {
      index: '02',
      value: 'Microservices & EDA',
      label: currentLang === 'vi' ? 'Kiến trúc phân tán' : 'Distributed Architecture',
    },
    {
      index: '03',
      value: 'React & Next.js',
      label: currentLang === 'vi' ? 'Giao diện hiện đại' : 'Modern Frontend',
    },
  ]

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-between hairline-top overflow-hidden"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      {/* Subtle Right-Edge Orbital Rim Glow + Left Readability Scrim over 3D Earth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 78% at 18% 52%, rgba(2, 4, 8, 0.72) 0%, rgba(2, 4, 8, 0.35) 54%, transparent 82%), var(--glow-about-side)',
        }}
      />

      {/* Monumental Watermark Section Number (Desktop) */}
      <span
        aria-hidden="true"
        className="hidden lg:block absolute right-[-2vw] top-[14dvh] font-display font-extrabold leading-none select-none pointer-events-none"
        style={{
          fontSize: 'clamp(12rem, 22vw, 24rem)',
          color: 'var(--ink-primary)',
          opacity: 0.03,
        }}
      >
        01
      </span>

      {/* Top Section Header */}
      <div className="editorial-container relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2" data-animate>
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-medium" style={{ color: 'var(--accent-limb)' }}>
            01
          </span>
          <h2 className={typography.section.title}>
            {t('about.title', currentLang === 'vi' ? 'Giới thiệu' : 'About')}
          </h2>
        </div>
        <p className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
          {role}
        </p>
      </div>

      {/* Center: Refined Editorial Narrative */}
      <div className="editorial-container relative z-10 my-auto py-4" data-animate>
        <p
          className="font-sans font-normal text-base sm:text-xl lg:text-2xl leading-[1.78] tracking-[-0.005em] line-clamp-5 sm:line-clamp-none max-w-[60ch]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {bio}
        </p>

        <div className="pt-6 sm:pt-8 flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setIsDocsModalOpen(true)}
            className="btn-solid !py-3 !px-6"
          >
            {currentLang === 'vi' ? 'Xem Master CV' : 'View Master CV'}
          </button>
          <button
            type="button"
            onClick={() => setIsDocsModalOpen(true)}
            className="btn-hairline !py-3 !px-6"
          >
            {currentLang === 'vi' ? 'Xem Bảng điểm' : 'View Transcript'}
          </button>
        </div>
      </div>

      {/* Bottom: 100% Full-Bleed Translucent Steel Telemetry Strip */}
      <dl
        className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-3 hairline-top divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] m-0 backdrop-blur-md"
        style={{ backgroundColor: 'var(--surface-glass)' }}
        data-animate
      >
        {pillars.map((pillar) => (
          <div
            key={pillar.value}
            className="group py-3.5 sm:py-6 flex flex-col justify-between gap-1 transition-colors duration-200 hover:bg-[var(--bg-surface-elevated)]"
            style={{ paddingInline: 'var(--gutter-x)' }}
          >
            <div className="flex items-center justify-between">
              <dt className="text-xs sm:text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                {pillar.label}
              </dt>
              <span
                className="text-xs font-mono transition-colors duration-200 group-hover:text-[var(--accent-limb)]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {pillar.index}
              </span>
            </div>
            <dd
              className="font-display font-extrabold text-lg sm:text-2xl lg:text-3xl tracking-[-0.03em]"
              style={{ color: 'var(--ink-primary)' }}
            >
              {pillar.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Documents Modal */}
      <DocumentsModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </section>
  )
}
