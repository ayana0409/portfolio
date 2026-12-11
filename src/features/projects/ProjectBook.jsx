import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import InfoTemplate from './ProjectDetails/InfoTemplate'
import portfolioData from '../../data/portfolioData.json'
import { resolveProjectImage } from '../../utils/helpers'
import useModalHistory from '../../hooks/useModalHistory'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { use3DTilt } from '../../hooks/use3DTilt'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * ProjectBook Component (Full-Color SpaceX Full-Bleed Cinema + Flight-Deck Overlay)
 *
 * - Left column: ONLY the bold project names with Earth Limb Blue active bar
 * - Hovering a project name blooms its full-color cover across 100% of the viewport
 *   with a crisp translucent telemetry plate on the lower-right
 * - Clicking any project name opens the full Deep-Dive Drawer (InfoTemplate)
 */
export default function ProjectBook() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })
  const plateTiltRef = use3DTilt({ maxTilt: 5, perspective: 1100 })

  const projects = useMemo(() => portfolioData.projects || [], [])
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedProject, setSelectedProject] = useState(null)
  const [isClosingDrawer, setIsClosingDrawer] = useState(false)
  const { setActiveDrawer, registerHandler } = usePortfolioUI()

  const handleOpenDetail = useCallback((project) => {
    setIsClosingDrawer(false)
    setSelectedProject(project)
  }, [])

  const handleCloseDetail = useCallback(() => {
    if (isClosingDrawer || !selectedProject) return
    setIsClosingDrawer(true)
    setTimeout(() => {
      setSelectedProject(null)
      setIsClosingDrawer(false)
    }, 220)
  }, [isClosingDrawer, selectedProject])

  useModalHistory(Boolean(selectedProject), handleCloseDetail, 'project')

  // Sync drawer state with PortfolioUIContext for desktop left-side ChatBot docking
  useEffect(() => {
    if (selectedProject) {
      setActiveDrawer({ type: 'project', targetId: selectedProject.id })
    } else {
      setActiveDrawer((prev) => (prev?.type === 'project' ? null : prev))
    }
  }, [selectedProject, setActiveDrawer])

  useEffect(() => {
    return () => setActiveDrawer((prev) => (prev?.type === 'project' ? null : prev))
  }, [setActiveDrawer])

  // Register imperative AI navigation handlers
  useEffect(() => {
    return registerHandler('project', {
      selectAndOpen: (projectId, shouldOpenDrawer) => {
        const idx = projects.findIndex((p) => p.id === projectId)
        if (idx === -1) return
        setActiveIndex(idx)
        if (shouldOpenDrawer) {
          handleOpenDetail(projects[idx])
        }
      },
      close: handleCloseDetail,
    })
  }, [projects, registerHandler, handleOpenDetail, handleCloseDetail])

  if (!projects.length) return null

  const activeProject = projects[activeIndex] || projects[0]
  const activeSummary = activeProject.summary?.[currentLang] || activeProject.summary?.vi || ''
  const activeSourceUrl = Array.isArray(activeProject.links)
    ? activeProject.links.find((l) => l.url?.includes('github.com'))?.url
    : activeProject.links?.source

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-between hairline-top overflow-hidden"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      {/* ── 100% Full-Bleed Full-Color Crossfading Project Cover (Desktop Only) ── */}
      <div aria-hidden="true" className="hidden lg:block absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {projects.map((project, idx) => {
          const url = resolveProjectImage(project.coverImage)
          if (!url) return null
          const isCurrent = idx === activeIndex
          return (
            <img
              key={project.id}
              src={url}
              alt=""
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center saturate-[0.92] contrast-105 brightness-[0.66] transition-[opacity,transform] duration-700 motion-reduce:transition-none"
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
      <div
        className="editorial-container relative z-10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 shrink-0"
        data-animate
      >
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-medium" style={{ color: 'var(--accent-limb)' }}>
            04
          </span>
          <h2 className={typography.section.title}>
            {currentLang === 'vi' ? 'Dự án cá nhân' : 'Selected Projects'}
          </h2>
        </div>

        <p className="hidden lg:block text-sm font-sans" style={{ color: 'var(--ink-secondary)' }}>
          {currentLang === 'vi'
            ? 'Di chuột vào tên để xem toàn màn hình, bấm để mở chi tiết'
            : 'Hover a title for fullscreen preview, click for details'}
        </p>
      </div>

      {/* Full-Bleed Foreground Stage */}
      <div className="editorial-container relative z-10 flex-1 flex flex-col justify-between pb-10 sm:pb-14">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-end flex-1"
          style={{ gap: 'clamp(2rem, 5vw, 5rem)' }}
          data-animate
        >
          {/* Left Column: Project Names Only */}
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
                  className={`w-full text-left py-4 sm:py-5 hairline-bottom cursor-pointer transition-[opacity,transform,border-color] duration-200 flex items-baseline gap-3.5 opacity-100 ${
                    isActive ? 'lg:opacity-100 lg:translate-x-1' : 'lg:opacity-45'
                  }`}
                  style={{
                    borderLeft: isActive
                      ? '2px solid var(--accent-limb)'
                      : '2px solid transparent',
                    paddingLeft: 'var(--space-4)',
                  }}
                >
                  <span
                    className="text-xs sm:text-sm font-mono shrink-0"
                    style={{ color: isActive ? 'var(--accent-limb)' : 'var(--ink-muted)' }}
                  >
                    {indexLabel}
                  </span>
                  <span className={typography.projects.listName}>{title}</span>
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
              key={activeProject.id || activeIndex}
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
              {activeProject.category && (
                <span className="text-sm font-sans font-medium" style={{ color: 'var(--ink-primary)' }}>
                  {activeProject.category}
                </span>
              )}
              {activeProject.year && (
                <span className="text-xs font-mono" style={{ color: 'var(--accent-limb)' }}>
                  {activeProject.year}
                </span>
              )}
            </div>

            <p className="text-base font-sans leading-relaxed line-clamp-3" style={{ color: 'var(--ink-secondary)' }}>
              {activeSummary}
            </p>

            {activeProject.technologies?.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {activeProject.technologies.slice(0, 7).map((tech) => (
                  <span key={tech} className="text-xs sm:text-sm font-mono" style={{ color: 'var(--ink-primary)' }}>
                    {tech}
                  </span>
                ))}
                {activeProject.technologies.length > 7 && (
                  <span className="text-xs sm:text-sm font-mono" style={{ color: 'var(--ink-muted)' }}>
                    +{activeProject.technologies.length - 7}
                  </span>
                )}
              </div>
            )}

            <div className="w-full pt-4 hairline-top flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => handleOpenDetail(activeProject)}
                className="btn-solid !py-2.5 !px-6"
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
      {selectedProject &&
        typeof document !== 'undefined' &&
        createPortal(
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
              <div
                className="flex items-center justify-between pb-5 hairline-bottom sticky top-0 z-30"
                style={{ backgroundColor: 'var(--bg-canvas)' }}
              >
                <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'vi' ? 'Chi tiết dự án' : 'Project Deep Dive'}
                </span>

                <button type="button" onClick={handleCloseDetail} className="btn-hairline !py-2 !px-4">
                  {currentLang === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>

              <div className="py-8 flex-1">
                <InfoTemplate project={selectedProject} />
              </div>

              <div className="pt-5 hairline-top flex items-center justify-between text-sm">
                <span className="hidden sm:inline font-sans" style={{ color: 'var(--ink-muted)' }}>
                  {currentLang === 'vi' ? 'Nhấn Esc để đóng' : 'Press Esc to close'}
                </span>
                <button type="button" onClick={handleCloseDetail} className="link-editorial">
                  {currentLang === 'vi' ? 'Quay lại danh sách' : 'Back to projects'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
