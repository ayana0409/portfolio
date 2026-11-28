import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import DocumentsModal from '../../components/common/DocumentsModal'
import { typography } from '../../config/typography'

/**
 * AboutSection Component (Fullscreen Edge-to-Edge Narrative)
 *
 * Fits strictly within 100dvh on desktop with full-bleed horizontal balance,
 * heavy geometric sans-serif headings, and crisp hairline engineering pillars.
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
      value: '.NET / NestJS',
      label: currentLang === 'vi' ? 'Nền tảng Backend' : 'Backend Core',
    },
    {
      value: 'Microservices & EDA',
      label: currentLang === 'vi' ? 'Kiến trúc phân tán' : 'Distributed Architecture',
    },
    {
      value: 'React & Next.js',
      label: currentLang === 'vi' ? 'Giao diện hiện đại' : 'Modern Frontend',
    },
  ]

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex flex-col justify-start hairline-top pb-10"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      <div className="editorial-container">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-start"
          style={{ gap: 'clamp(1.25rem, 4vw, 5rem)' }}
        >
          {/* Left Column: Heavy Display Title & Pillars */}
          <div className="lg:col-span-4 space-y-4 sm:space-y-8 min-w-0" data-animate>
            <div className="space-y-1.5 sm:space-y-2.5">
              <span className={typography.section.index}>01</span>
              <h2 className={typography.section.title}>
                {t('about.title', currentLang === 'vi' ? 'Giới thiệu' : 'About')}
              </h2>
              <p className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                {role}
              </p>
            </div>

            <dl className="divide-y divide-[var(--border-hairline)] hairline-top hairline-bottom">
              {pillars.map((pillar) => (
                <div key={pillar.value} className="py-2.5 sm:py-3.5 flex flex-col gap-0.5 sm:gap-1">
                  <dt className={typography.about.pillarLabel}>{pillar.label}</dt>
                  <dd className={typography.about.pillarValue}>{pillar.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Narrative & Credentials */}
          <div className="lg:col-span-8 lg:pt-6 space-y-5 sm:space-y-10 min-w-0" data-animate>
            <p className={`${typography.about.bio} line-clamp-4 sm:line-clamp-none`}>{bio}</p>

            <div className="pt-4 sm:pt-7 hairline-top flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
              <span className="hidden sm:inline text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                {currentLang === 'vi'
                  ? 'Hồ sơ năng lực và bảng điểm chính quy'
                  : 'Verified resume and academic records'}
              </span>

              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={() => setIsDocsModalOpen(true)}
                  className="btn-solid !py-3 !px-5"
                >
                  {currentLang === 'vi' ? 'Xem Master CV' : 'View Master CV'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsDocsModalOpen(true)}
                  className="btn-hairline !py-3 !px-5"
                >
                  {currentLang === 'vi' ? 'Xem Bảng điểm' : 'View Transcript'}
                </button>
              </div>
            </div>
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
