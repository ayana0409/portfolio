import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { resolveProjectImage } from '../../utils/helpers'
import useModalHistory from '../../hooks/useModalHistory'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { use3DTilt } from '../../hooks/use3DTilt'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * ExperienceSection Component (Full-Color SpaceX Full-Bleed Backdrop + Flight-Deck Overlay)
 *
 * - Desktop (lg+): Full-color crossfading backdrop across 100% of the viewport with
 *   Earth Limb Blue active indicator and translucent dark-steel telemetry plate on the lower-right.
 * - Mobile (< lg): Background preview hidden; crisp tappable role list opens the Deep-Dive Drawer.
 */
export default function ExperienceSection() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })
  const plateTiltRef = use3DTilt({ maxTilt: 5, perspective: 1100 })

  const experiences = useMemo(() => portfolioData.experiences || [], [])
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedExperience, setSelectedExperience] = useState(null)
  const [isClosingDrawer, setIsClosingDrawer] = useState(false)
  const { setActiveDrawer, registerHandler } = usePortfolioUI()

  const handleOpenDetail = useCallback((exp) => {
    setIsClosingDrawer(false)
    setSelectedExperience(exp)
  }, [])

  const handleCloseDetail = useCallback(() => {
    if (isClosingDrawer || !selectedExperience) return
    setIsClosingDrawer(true)
    setTimeout(() => {
      setSelectedExperience(null)
      setIsClosingDrawer(false)
    }, 220)
  }, [isClosingDrawer, selectedExperience])

  useModalHistory(Boolean(selectedExperience), handleCloseDetail, 'experience')

  // Sync drawer state with PortfolioUIContext for desktop left-side ChatBot docking
  useEffect(() => {
    if (selectedExperience) {
      setActiveDrawer({ type: 'experience', targetId: selectedExperience.id })
    } else {
      setActiveDrawer((prev) => (prev?.type === 'experience' ? null : prev))
    }
  }, [selectedExperience, setActiveDrawer])

  useEffect(() => {
    return () => setActiveDrawer((prev) => (prev?.type === 'experience' ? null : prev))
  }, [setActiveDrawer])

  // Register imperative AI navigation handlers
  useEffect(() => {
    return registerHandler('experience', {
      selectAndOpen: (experienceId, shouldOpenDrawer) => {
        const idx = experiences.findIndex((e) => e.id === experienceId)
        if (idx === -1) return
        setActiveIndex(idx)
        if (shouldOpenDrawer) {
          handleOpenDetail(experiences[idx])
        }
      },
      close: handleCloseDetail,
    })
  }, [experiences, registerHandler, handleOpenDetail, handleCloseDetail])

  if (!experiences.length) return null

  const activeExp = experiences[activeIndex] || experiences[0]
  const activeCompany = activeExp.company?.[currentLang] || activeExp.company?.vi || ''
  const activePeriod = activeExp.period?.[currentLang] || activeExp.period?.vi || ''
  const activeLocation = activeExp.location?.[currentLang] || activeExp.location?.vi || ''
  const activeSummary = activeExp.summary?.[currentLang] || activeExp.summary?.vi || ''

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
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-between hairline-top overflow-hidden"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      {/* ── 100% Full-Bleed Full-Color Crossfading Backdrop (Desktop Only) ── */}
      <div aria-hidden="true" className="hidden lg:block absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {experiences.map((exp, idx) => {
          const url = resolveProjectImage(exp.coverImage)
          if (!url) return null
          const isCurrent = idx === activeIndex
          return (
            <img
              key={exp.id || idx}
              src={url}
              alt=""
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center saturate-[0.9] contrast-105 brightness-[0.64] transition-[opacity,transform] duration-700 motion-reduce:transition-none"
              style={{
                opacity: isCurrent ? 1 : 0,
                transform: isCurrent ? 'scale(1)' : 'scale(1.04)',
              }}
            />
          )
        })}
        <div className="absolute inset-0" style={{ background: 'var(--scrim-stage-full)' }} />
        <div className="absolute inset-0" style={{ background: 'var(--scrim-stage-vertical)' }} />
      </div>

      {/* Top Section Header */}
      <div className="editorial-container relative z-10 pb-6 shrink-0" data-animate>
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-medium" style={{ color: 'var(--accent-limb)' }}>
            03
          </span>
          <h2 className={typography.section.title}>
            {currentLang === 'vi' ? 'Kinh nghiệm làm việc' : 'Work Experience'}
          </h2>
        </div>
      </div>

      {/* Full-Bleed Foreground Stage */}
      <div className="editorial-container relative z-10 flex-1 flex flex-col justify-between pb-10 sm:pb-14">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-end flex-1"
          style={{ gap: 'clamp(2rem, 5vw, 5rem)' }}
          data-animate
        >
          {/* Left Column: Scrollable Role Index */}
          <div
            className="lg:col-span-5 self-start hairline-top min-w-0 max-h-[64dvh] lg:max-h-[58dvh] overflow-y-auto overscroll-auto custom-scrollbar pr-1"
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
                  className={`w-full text-left py-4 sm:py-5 hairline-bottom cursor-pointer transition-[opacity,transform,border-color] duration-200 flex flex-col gap-1.5 opacity-100 ${
                    isActive ? 'lg:opacity-100 lg:translate-x-1' : 'lg:opacity-45'
                  }`}
                  style={{
                    borderLeft: isActive
                      ? '2px solid var(--accent-limb)'
                      : '2px solid transparent',
                    paddingLeft: 'var(--space-4)',
                  }}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span
                      className="text-xs sm:text-sm font-mono"
                      style={{ color: isActive ? 'var(--accent-limb)' : 'var(--ink-muted)' }}
                    >
                      {period}
                    </span>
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

          {/* Right Column: 3D-Tilting Flight-Deck Translucent Telemetry Plate (Desktop Only) */}
          <div
            ref={plateTiltRef}
            className="hidden lg:block lg:col-span-7 min-w-0 max-w-2xl lg:ml-auto hover:will-change-transform"
          >
            <div
              key={activeExp.id || activeIndex}
              className="hud-brackets flex flex-col items-start justify-end space-y-5 p-7 backdrop-blur-md motion-safe:animate-plate-reveal"
              style={{
                backgroundColor: 'var(--surface-plate)',
                borderTop: '1px solid var(--accent-limb-soft)',
                borderLeft: '1px solid var(--border-hairline)',
                borderRight: '1px solid var(--border-hairline)',
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
            <div className="w-full flex items-baseline justify-between gap-4">
              <span className="text-sm font-sans font-medium" style={{ color: 'var(--ink-primary)' }}>
                {activeCompany}, {activeLocation}
              </span>
              <span className="text-xs font-mono" style={{ color: 'var(--accent-limb)' }}>
                {activePeriod}
              </span>
            </div>

            <p className="text-base font-sans leading-relaxed line-clamp-3" style={{ color: 'var(--ink-secondary)' }}>
              {activeSummary}
            </p>

            <div className="w-full flex flex-wrap items-center justify-between gap-4 pt-2 hairline-top">
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3">
                {activeExp.technologies?.map((tech) => (
                  <span key={tech} className="text-xs sm:text-sm font-mono" style={{ color: 'var(--ink-primary)' }}>
                    {tech}
                  </span>
                ))}
              </div>

                <button
                  type="button"
                  onClick={() => handleOpenDetail(activeExp)}
                  className="btn-solid !py-2.5 !px-6 mt-3 shrink-0"
                >
                  {currentLang === 'vi' ? 'Xem chi tiết' : 'View details'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Experience Deep-Dive Drawer ───────────────────────────────────── */}
      {selectedExperience &&
        typeof document !== 'undefined' &&
        createPortal(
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
              <div
                className="flex items-center justify-between pb-5 hairline-bottom sticky top-0 z-20"
                style={{ backgroundColor: 'var(--bg-canvas)' }}
              >
                <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'vi' ? 'Chi tiết kinh nghiệm' : 'Career Deep Dive'}
                </span>

                <button type="button" onClick={handleCloseDetail} className="btn-hairline !py-2 !px-4">
                  {currentLang === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>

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
                        <span key={tech} className="text-sm font-mono" style={{ color: 'var(--ink-primary)' }}>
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
                          <span className="text-xs font-mono pt-1 shrink-0" style={{ color: 'var(--ink-muted)' }}>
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
                          <span className="text-xs font-mono pt-1 shrink-0" style={{ color: 'var(--ink-muted)' }}>
                            {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                          </span>
                          <span className={typography.experience.drawer.itemText}>{ach}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-5 hairline-top flex items-center justify-between text-sm">
                <span className="hidden sm:inline font-sans" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'vi' ? 'Nhấn Esc để đóng' : 'Press Esc to close'}
                </span>
                <button type="button" onClick={handleCloseDetail} className="link-editorial">
                  {currentLang === 'vi' ? 'Quay lại' : 'Back to timeline'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
