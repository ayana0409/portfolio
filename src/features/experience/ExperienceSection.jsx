import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { resolveProjectImage } from '../../utils/helpers'
import useModalHistory from '../../hooks/useModalHistory'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'

/**
 * ExperienceSection Component (Fullscreen Interactive Hover-Preview Split + Deep-Dive Drawer)
 *
 * Fits strictly within 100dvh on desktop:
 * - Left column: bold interactive list of career roles (hover/focus switches preview, click opens drawer)
 * - Right column: large high-contrast visual cover, summary, and technologies for the active role
 */
export default function ExperienceSection() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })

  const experiences = portfolioData.experiences || []
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedExperience, setSelectedExperience] = useState(null)
  const [isClosingDrawer, setIsClosingDrawer] = useState(false)

  const handleOpenDetail = (exp) => {
    setIsClosingDrawer(false)
    setSelectedExperience(exp)
  }

  const handleCloseDetail = useCallback(() => {
    if (isClosingDrawer || !selectedExperience) return
    setIsClosingDrawer(true)
    setTimeout(() => {
      setSelectedExperience(null)
      setIsClosingDrawer(false)
    }, 220)
  }, [isClosingDrawer, selectedExperience])

  useModalHistory(Boolean(selectedExperience), handleCloseDetail, 'experience')

  if (!experiences.length) return null

  const activeExp = experiences[activeIndex] || experiences[0]
  const activeRole = activeExp.role?.[currentLang] || activeExp.role?.vi || ''
  const activeCompany = activeExp.company?.[currentLang] || activeExp.company?.vi || ''
  const activePeriod = activeExp.period?.[currentLang] || activeExp.period?.vi || ''
  const activeLocation = activeExp.location?.[currentLang] || activeExp.location?.vi || ''
  const activeSummary = activeExp.summary?.[currentLang] || activeExp.summary?.vi || ''
  const activeCoverUrl = resolveProjectImage(activeExp.coverImage)

  const selectedResponsibilities =
    selectedExperience?.responsibilities?.[currentLang] ||
    selectedExperience?.responsibilities?.vi ||
    []
  const selectedAchievements =
    selectedExperience?.achievements?.[currentLang] ||
    selectedExperience?.achievements?.vi ||
    []

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex flex-col justify-start hairline-top pb-10"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      <div className="editorial-container">
        {/* Section Header */}
        <div className="mb-8 lg:mb-10 space-y-2" data-animate>
          <span className={typography.section.index}>03</span>
          <h2 className={typography.section.title}>
            {currentLang === 'vi' ? 'Kinh nghiệm làm việc' : 'Work Experience'}
          </h2>
        </div>

        {/* Full-Bleed Interactive Split */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-start"
          style={{ gap: 'clamp(2rem, 4.5vw, 4.5rem)' }}
          data-animate
        >
          {/* Left Column: Interactive Role Index (Inner scroll if tall; chains to page at edges) */}
          <div
            className="lg:col-span-5 hairline-top min-w-0 max-h-[64dvh] lg:max-h-[60dvh] overflow-y-auto overscroll-auto custom-scrollbar pr-1"
            onWheel={(e) => {
              const el = e.currentTarget
              const canScrollUp = e.deltaY < 0 && el.scrollTop > 0
              const canScrollDown =
                e.deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1
              if (canScrollUp || canScrollDown) {
                e.stopPropagation()
              }
            }}
          >
            {experiences.map((exp, idx) => {
              const role = exp.role?.[currentLang] || exp.role?.vi || ''
              const company = exp.company?.[currentLang] || exp.company?.vi || ''
              const period = exp.period?.[currentLang] || exp.period?.vi || ''
              const isActive = idx === activeIndex

              return (
                <button
                  key={exp.id || idx}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => {
                    setActiveIndex(idx)
                    handleOpenDetail(exp)
                  }}
                  className={`w-full text-left py-4 sm:py-5 hairline-bottom cursor-pointer transition-opacity duration-200 flex flex-col gap-1.5 opacity-100 ${
                    isActive ? 'lg:opacity-100' : 'lg:opacity-45'
                  }`}
                  style={{
                    borderLeft: isActive
                      ? '2px solid var(--ink-primary)'
                      : '2px solid transparent',
                    paddingLeft: 'var(--space-4)',
                  }}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className={typography.experience.meta}>{period}</span>
                    <span className="hidden sm:inline text-xs font-sans" style={{ color: 'var(--ink-muted)' }}>
                      {exp.type === 'fulltime'
                        ? currentLang === 'vi'
                          ? 'Toàn thời gian'
                          : 'Full-time'
                        : currentLang === 'vi'
                          ? 'Thực tập'
                          : 'Internship'}
                    </span>
                  </div>

                  <h3 className={typography.experience.role}>{role}</h3>
                  <p className={typography.experience.company}>{company}</p>
                </button>
              )
            })}
          </div>

          {/* Right Column: Desktop-Only Live Visual Preview & Details (Hidden on mobile) */}
          <div
            className="hidden lg:block lg:col-span-7 min-w-0 space-y-5"
            style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}
          >
            {activeCoverUrl && (
              <button
                type="button"
                onClick={() => handleOpenDetail(activeExp)}
                aria-label={
                  currentLang === 'vi'
                    ? `Xem chi tiết kinh nghiệm tại ${activeCompany}`
                    : `View experience details at ${activeCompany}`
                }
                className="group block w-full cursor-pointer text-left"
              >
                <div
                  className="relative w-full aspect-[16/9] max-h-[38dvh] overflow-hidden transition-colors duration-300 group-hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <img
                    key={activeCoverUrl}
                    src={activeCoverUrl}
                    alt={`${activeRole}, ${activeCompany}`}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover object-center grayscale contrast-110 brightness-[0.86] group-hover:grayscale-0 group-hover:brightness-100 transition-[filter] duration-500 animate-fade-in"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'var(--scrim-frame)' }}
                  />
                </div>
              </button>
            )}

            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                  {activeCompany}, {activeLocation}
                </span>
                <span className={typography.experience.meta}>{activePeriod}</span>
              </div>

              <p className={`${typography.experience.summary} line-clamp-3`}>
                {activeSummary}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {activeExp.technologies?.map((tech) => (
                    <span
                      key={tech}
                      className="text-xs sm:text-sm font-mono"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenDetail(activeExp)}
                  className="btn-solid !py-2.5 !px-5 shrink-0"
                >
                  {currentLang === 'vi' ? 'Xem chi tiết' : 'View details'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Experience Deep-Dive Drawer ───────────────────────────────────── */}
      {selectedExperience && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedExperience.role?.[currentLang] || 'Experience Details'}
          onClick={handleCloseDetail}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className={`fixed inset-0 flex justify-end ${
            isClosingDrawer ? 'animate-fade-out pointer-events-none' : 'animate-fade-in'
          }`}
          style={{
            zIndex: 'var(--z-drawer)',
            backgroundColor: 'var(--bg-overlay)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            className={`relative w-full md:w-[68%] lg:w-[58%] h-full overflow-y-auto overscroll-contain flex flex-col justify-between p-6 sm:p-10 md:p-12 custom-scrollbar gpu-accelerated ${
              isClosingDrawer ? 'animate-slide-out-right' : 'animate-slide-in-right'
            }`}
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderLeft: '1px solid var(--border-hairline)',
            }}
          >
            {/* Drawer Header */}
            <div
              className="flex items-center justify-between pb-5 hairline-bottom sticky top-0 z-20"
              style={{ backgroundColor: 'var(--bg-canvas)' }}
            >
              <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                {currentLang === 'vi' ? 'Chi tiết kinh nghiệm' : 'Career Deep Dive'}
              </span>

              <button
                type="button"
                onClick={handleCloseDetail}
                className="btn-hairline !py-2 !px-4"
              >
                {currentLang === 'vi' ? 'Đóng' : 'Close'}
              </button>
            </div>

            {/* Drawer Body */}
            <div className="py-8 space-y-10 flex-1">
              <div className="space-y-3 hairline-bottom pb-8">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className={typography.experience.drawer.meta}>
                    {selectedExperience.period?.[currentLang] || selectedExperience.period?.vi}
                  </span>
                  <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                    {selectedExperience.location?.[currentLang] || selectedExperience.location?.vi}
                  </span>
                </div>

                <h2 className={typography.experience.drawer.role}>
                  {selectedExperience.role?.[currentLang] || selectedExperience.role?.vi}
                </h2>
                <p className={typography.experience.drawer.company}>
                  {selectedExperience.company?.[currentLang] || selectedExperience.company?.vi}
                </p>
              </div>

              <p className={typography.experience.drawer.summary}>
                {selectedExperience.summary?.[currentLang] || selectedExperience.summary?.vi}
              </p>

              {selectedExperience.technologies?.length > 0 && (
                <div className="space-y-3">
                  <h3 className={typography.experience.drawer.sectionHeading}>
                    {currentLang === 'vi' ? 'Công nghệ áp dụng' : 'Technologies'}
                  </h3>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {selectedExperience.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="text-sm font-mono"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedResponsibilities.length > 0 && (
                <div className="space-y-4 pt-2 hairline-top">
                  <h3 className={`${typography.experience.drawer.sectionHeading} pt-6`}>
                    {currentLang === 'vi' ? 'Trách nhiệm cốt lõi' : 'Key Responsibilities'}
                  </h3>
                  <ul className="space-y-3 list-none p-0 m-0">
                    {selectedResponsibilities.map((resp, idx) => (
                      <li key={idx} className="flex items-start gap-4 pb-3 hairline-bottom">
                        <span
                          className="text-xs font-mono pt-1 shrink-0"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                        <span className={typography.experience.drawer.itemText}>{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedAchievements.length > 0 && (
                <div className="space-y-4 pt-2">
                  <h3 className={typography.experience.drawer.sectionHeading}>
                    {currentLang === 'vi' ? 'Thành tựu nổi bật' : 'Key Achievements'}
                  </h3>
                  <ul className="space-y-3 list-none p-0 m-0">
                    {selectedAchievements.map((ach, idx) => (
                      <li key={idx} className="flex items-start gap-4 pb-3 hairline-bottom">
                        <span
                          className="text-xs font-mono pt-1 shrink-0"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                        <span className={typography.experience.drawer.itemText}>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="pt-5 hairline-top flex items-center justify-between text-sm">
              <span className="hidden sm:inline font-sans" style={{ color: 'var(--ink-muted)' }}>
                {currentLang === 'vi' ? 'Nhấn Esc để đóng' : 'Press Esc to close'}
              </span>
              <button type="button" onClick={handleCloseDetail} className="link-editorial">
                {currentLang === 'vi' ? 'Quay lại' : 'Back to timeline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
