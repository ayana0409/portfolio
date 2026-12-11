import React, { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * SkillsSection Component (SpaceX Full-Bleed Vehicle Telemetry Spec Sheet)
 *
 * - Desktop (md+): 100% edge-to-edge translucent steel bands with Earth Limb Blue
 *   active edge indicator and item count telemetry on the far right.
 * - Mobile (< md): Smooth CSS Grid expanding hairline accordion with subtle limb accent.
 */
export default function SkillsSection() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0, duration: 0.45, stagger: 0.04 })
  const [hoveredKey, setHoveredKey] = useState(null)
  const [aiHighlightedKey, setAiHighlightedKey] = useState(null)
  const highlightTimerRef = useRef(null)
  const { registerHandler } = usePortfolioUI()

  const skillsData = portfolioData.about?.skills || {}

  const categories = Object.entries(skillsData).map(([key, data], idx) => ({
    key,
    indexNumber: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
    title: data.title?.[currentLang] || data.title?.vi || key,
    items: data.items || [],
  }))

  const [mobileActiveKey, setMobileActiveKey] = useState(categories[0]?.key || '')

  // Register AI highlight handler for desktop band & mobile accordion
  useEffect(() => {
    return registerHandler('skills', {
      highlightCategory: (categoryKey) => {
        if (!categoryKey) return
        setAiHighlightedKey(categoryKey)
        setMobileActiveKey(categoryKey)
        if (highlightTimerRef.current) {
          clearTimeout(highlightTimerRef.current)
        }
        highlightTimerRef.current = setTimeout(() => {
          setAiHighlightedKey(null)
          highlightTimerRef.current = null
        }, 3500)
      },
    })
  }, [registerHandler])

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current)
      }
    }
  }, [])

  const effectiveKey = hoveredKey ?? aiHighlightedKey

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] h-[100dvh] flex flex-col justify-between hairline-top overflow-hidden"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      {/* Subtle Top Orbital Light Sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--glow-skills-top)' }}
      />

      {/* Monumental Watermark Section Number (Desktop) */}
      <span
        aria-hidden="true"
        className="hidden lg:block absolute right-[-2vw] top-[8dvh] font-display font-extrabold leading-none select-none pointer-events-none"
        style={{
          fontSize: 'clamp(12rem, 22vw, 24rem)',
          color: 'var(--ink-primary)',
          opacity: 0.025,
        }}
      >
        02
      </span>

      {/* Top Edge-to-Edge Section Heading */}
      <div
        className="editorial-container relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 md:pb-8 shrink-0"
        data-animate
      >
        <div className="space-y-1.5">
          <span className="text-xs font-mono font-medium" style={{ color: 'var(--accent-limb)' }}>
            02
          </span>
          <h2 className={typography.section.title}>
            {currentLang === 'vi' ? 'Kỹ năng chuyên môn' : 'Capabilities & Stack'}
          </h2>
        </div>

        <p
          className="hidden md:block text-sm sm:text-base font-sans max-w-[46ch]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {currentLang === 'vi'
            ? 'Ngôn ngữ, framework, cơ sở dữ liệu và kiến trúc hệ thống ứng dụng trong sản phẩm thực tế.'
            : 'Languages, frameworks, databases, and system architectures applied in production.'}
        </p>
      </div>

      {/* ── Mobile View (< md): Smooth Expanding Hairline Accordion ─────── */}
      <div
        className="md:hidden editorial-container relative z-10 flex-1 overflow-y-auto overscroll-auto custom-scrollbar pb-8"
        data-animate
      >
        <div className="hairline-top">
          {categories.map((cat) => {
            const isOpen = mobileActiveKey === cat.key

            return (
              <div
                key={cat.key}
                className="hairline-bottom transition-colors duration-200"
                style={{
                  borderLeft: isOpen
                    ? '2px solid var(--accent-limb)'
                    : '2px solid transparent',
                  paddingLeft: 'var(--space-3)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setMobileActiveKey(isOpen ? '' : cat.key)}
                  aria-expanded={isOpen}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span
                      className="text-xs font-mono font-medium shrink-0"
                      style={{ color: isOpen ? 'var(--accent-limb)' : 'var(--ink-muted)' }}
                    >
                      {cat.indexNumber}
                    </span>
                    <span
                      className="font-display font-bold text-base tracking-[-0.02em] truncate transition-colors duration-200"
                      style={{
                        color: isOpen ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      }}
                    >
                      {cat.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                      {cat.items.length}
                    </span>
                    <svg
                      aria-hidden="true"
                      className="w-3.5 h-3.5 transition-transform duration-300 motion-reduce:transition-none"
                      style={{
                        color: isOpen ? 'var(--accent-limb)' : 'var(--ink-muted)',
                        transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                      }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>

                <div
                  aria-hidden={!isOpen}
                  className="grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                    transitionTimingFunction: 'var(--ease-cinematic)',
                  }}
                >
                  <div className="overflow-hidden min-h-0">
                    <div className="pb-4 pl-8 pr-2 flex flex-wrap gap-x-4 gap-y-2">
                      {cat.items.map((skill) => (
                        <span
                          key={skill}
                          className="text-sm font-sans"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Desktop View (md+): 100% Full-Bleed Telemetry Spec Bands ─────── */}
      <div
        data-animate
        className="hidden md:flex md:flex-col relative z-10 flex-1 w-full hairline-top overflow-y-auto overscroll-auto custom-scrollbar"
        style={{ backgroundColor: 'var(--surface-glass)' }}
        onMouseLeave={() => setHoveredKey(null)}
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
        {categories.map((cat) => {
          const isDimmed = effectiveKey !== null && effectiveKey !== cat.key
          const isHighlighted = effectiveKey === cat.key

          return (
            <div
              key={cat.key}
              onMouseEnter={() => {
                setAiHighlightedKey(null)
                setHoveredKey(cat.key)
              }}
              className="w-full flex-1 grid grid-cols-12 items-center hairline-bottom transition-[opacity,background-color,border-color] duration-200"
              style={{
                paddingInline: 'var(--gutter-x)',
                gap: 'var(--space-6)',
                opacity: isDimmed ? 0.35 : 1,
                backgroundColor: isHighlighted ? 'var(--bg-surface-elevated)' : 'transparent',
                borderLeft: isHighlighted
                  ? '3px solid var(--accent-limb)'
                  : '3px solid transparent',
              }}
            >
              {/* Category Index + Bold Title */}
              <div className="col-span-4 flex items-baseline gap-5 min-w-0">
                <span
                  className="text-xs font-mono font-medium transition-colors duration-200"
                  style={{ color: isHighlighted ? 'var(--accent-limb)' : 'var(--ink-muted)' }}
                >
                  {cat.indexNumber}
                </span>
                <h3
                  className="font-display font-extrabold text-xl lg:text-2xl tracking-[-0.025em] truncate"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {cat.title}
                </h3>
              </div>

              {/* Edge-to-Edge Clean Skill List */}
              <div className="col-span-7 flex flex-wrap items-baseline gap-x-6 gap-y-1.5">
                {cat.items.map((skill) => (
                  <span
                    key={skill}
                    className="text-sm lg:text-base font-sans transition-colors duration-200"
                    style={{
                      color: isHighlighted ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {/* Far-Right Telemetry Count */}
              <div className="col-span-1 text-right">
                <span
                  className="text-xs font-mono"
                  style={{ color: isHighlighted ? 'var(--accent-limb)' : 'var(--ink-muted)' }}
                >
                  {cat.items.length < 10 ? `0${cat.items.length}` : cat.items.length}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
