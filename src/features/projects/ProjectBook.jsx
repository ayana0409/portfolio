import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import InfoTemplate from './ProjectDetails/InfoTemplate'
import portfolioData from '../../data/portfolioData.json'
import { resolveProjectImage } from '../../utils/helpers'
import useModalHistory from '../../hooks/useModalHistory'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'

/**
 * ProjectBook Component (Fullscreen Hover-Preview Project Index + Deep-Dive Drawer)
 *
 * Designed strictly for SpaceX-minimal visual IX:
 * - Left column displays ONLY the bold project names (plus subtle index)
 * - Hovering or focusing a project name reveals its cover visual and key summary on the right
 * - Clicking a project name (or the preview) opens the full Deep-Dive Drawer (InfoTemplate)
 */
export default function ProjectBook() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })

  const projects = portfolioData.projects || []
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedProject, setSelectedProject] = useState(null)
  const [isClosingDrawer, setIsClosingDrawer] = useState(false)

  const handleOpenDetail = (project) => {
    setIsClosingDrawer(false)
    setSelectedProject(project)
  }

  const handleCloseDetail = useCallback(() => {
    if (isClosingDrawer || !selectedProject) return
    setIsClosingDrawer(true)
    setTimeout(() => {
      setSelectedProject(null)
      setIsClosingDrawer(false)
    }, 220)
  }, [isClosingDrawer, selectedProject])

  useModalHistory(Boolean(selectedProject), handleCloseDetail, 'project')

  if (!projects.length) return null

  const activeProject = projects[activeIndex] || projects[0]
  const activeTitle = activeProject.title?.[currentLang] || activeProject.title?.vi || ''
  const activeSummary = activeProject.summary?.[currentLang] || activeProject.summary?.vi || ''
  const activeCoverUrl = resolveProjectImage(activeProject.coverImage)
  const activeSourceUrl = Array.isArray(activeProject.links)
    ? activeProject.links.find((l) => l.url?.includes('github.com'))?.url
    : activeProject.links?.source

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex flex-col justify-start hairline-top pb-10"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      <div className="editorial-container">
        {/* Section Header */}
        <div className="mb-8 lg:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3" data-animate>
          <div className="space-y-2">
            <span className={typography.section.index}>04</span>
            <h2 className={typography.section.title}>
              {currentLang === 'vi' ? 'Dự án cá nhân' : 'Selected Projects'}
            </h2>
          </div>

          <p className="hidden lg:block text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
            {currentLang === 'vi'
              ? 'Di chuột vào tên để xem trước, bấm để mở chi tiết'
              : 'Hover a title to preview, click to open details'}
          </p>
        </div>

        {/* Full-Bleed Split: Left = Scrollable Project Names Only, Right = Desktop-Only Hover Cover + Key Info */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-start"
          style={{ gap: 'clamp(2rem, 4.5vw, 4.5rem)' }}
          data-animate
        >
          {/* Left Column: Project Names Only (Inner scroll if tall; chains to page at edges) */}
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
            {projects.map((project, idx) => {
              const title = project.title?.[currentLang] || project.title?.vi || ''
              const indexLabel = idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`
              const isActive = idx === activeIndex

              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => {
                    setActiveIndex(idx)
                    handleOpenDetail(project)
                  }}
                  className={`w-full text-left py-4 sm:py-5 hairline-bottom cursor-pointer transition-opacity duration-200 flex items-baseline gap-3.5 opacity-100 ${
                    isActive ? 'lg:opacity-100' : 'lg:opacity-40'
                  }`}
                  style={{
                    borderLeft: isActive
                      ? '2px solid var(--ink-primary)'
                      : '2px solid transparent',
                    paddingLeft: 'var(--space-4)',
                  }}
                >
                  <span className={`${typography.projects.meta} shrink-0`}>
                    {indexLabel}
                  </span>
                  <span className={typography.projects.listName}>{title}</span>
                </button>
              )
            })}
          </div>

          {/* Right Column: Desktop-Only Live Hover Cover Image & Key Info (Hidden on mobile) */}
          <div
            className="hidden lg:block lg:col-span-7 min-w-0 space-y-5"
            style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}
          >
            {activeCoverUrl && (
              <button
                type="button"
                onClick={() => handleOpenDetail(activeProject)}
                aria-label={
                  currentLang === 'vi'
                    ? `Mở chi tiết dự án ${activeTitle}`
                    : `Open details for ${activeTitle}`
                }
                className="group block w-full cursor-pointer text-left"
              >
                <div
                  className="relative w-full aspect-[16/10] max-h-[42dvh] overflow-hidden transition-colors duration-300 group-hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <img
                    key={activeCoverUrl}
                    src={activeCoverUrl}
                    alt={activeTitle}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover object-center grayscale contrast-110 brightness-[0.88] group-hover:grayscale-0 group-hover:brightness-100 transition-[filter] duration-500 animate-fade-in"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'var(--scrim-frame)' }}
                  />
                </div>
              </button>
            )}

            {/* Key Info for Active Project */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {activeProject.category && (
                  <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                    {activeProject.category}
                  </span>
                )}
                {activeProject.year && (
                  <span className={typography.projects.meta}>{activeProject.year}</span>
                )}
              </div>

              <p className={`${typography.projects.summary} line-clamp-3`}>
                {activeSummary}
              </p>

              {activeProject.technologies?.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {activeProject.technologies.slice(0, 7).map((tech) => (
                    <span
                      key={tech}
                      className="text-xs sm:text-sm font-mono"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {tech}
                    </span>
                  ))}
                  {activeProject.technologies.length > 7 && (
                    <span
                      className="text-xs sm:text-sm font-mono"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      +{activeProject.technologies.length - 7}
                    </span>
                  )}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => handleOpenDetail(activeProject)}
                  className="btn-solid !py-2.5 !px-5"
                >
                  {currentLang === 'vi' ? 'Xem chi tiết' : 'View details'}
                </button>

                {activeSourceUrl && (
                  <a
                    href={activeSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="link-editorial"
                  >
                    {currentLang === 'vi' ? 'Mã nguồn' : 'Source code'}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Project Details Deep-Dive Drawer ──────────────────────────────── */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.title?.[currentLang] || 'Project Details'}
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
            className={`relative w-full md:w-[72%] lg:w-[64%] h-full overflow-y-auto overscroll-contain flex flex-col justify-between p-6 sm:p-10 md:p-12 custom-scrollbar gpu-accelerated ${
              isClosingDrawer ? 'animate-slide-out-right' : 'animate-slide-in-right'
            }`}
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderLeft: '1px solid var(--border-hairline)',
            }}
          >
            {/* Drawer Header */}
            <div
              className="flex items-center justify-between pb-5 hairline-bottom sticky top-0 z-30"
              style={{ backgroundColor: 'var(--bg-canvas)' }}
            >
              <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                {currentLang === 'vi' ? 'Chi tiết dự án' : 'Project Deep Dive'}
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
            <div className="py-8 flex-1">
              <InfoTemplate project={selectedProject} />
            </div>

            {/* Drawer Footer */}
            <div className="pt-5 hairline-top flex items-center justify-between text-sm">
              <span className="hidden sm:inline font-sans" style={{ color: 'var(--ink-muted)' }}>
                {currentLang === 'vi' ? 'Nhấn Esc để đóng' : 'Press Esc to close'}
              </span>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="link-editorial"
              >
                {currentLang === 'vi' ? 'Quay lại danh sách' : 'Back to projects'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
