import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'

/**
 * SkillsSection Component
 *
 * Responsive dual presentation:
 * - Desktop (md+): Full-bleed open architectural hairline index with hover focus
 * - Mobile (< md): Compact single-open hairline accordion so all 6 categories
 *   fit comfortably inside one phone viewport with minimal scrolling
 */
export default function SkillsSection() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.06 })
  const [hoveredKey, setHoveredKey] = useState(null)

  const skillsData = portfolioData.about?.skills || {}

  const categories = Object.entries(skillsData).map(([key, data], idx) => ({
    key,
    indexNumber: idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`,
    title: data.title?.[currentLang] || data.title?.vi || key,
    items: data.items || [],
  }))

  const [mobileActiveKey, setMobileActiveKey] = useState(categories[0]?.key || '')

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex flex-col justify-start hairline-top pb-10"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      <div className="editorial-container">
        {/* Section Heading */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-end mb-6 md:mb-10"
          style={{ gap: 'var(--space-5)' }}
          data-animate
        >
          <div className="lg:col-span-5 space-y-2">
            <span className={typography.section.index}>02</span>
            <h2 className={typography.section.title}>
              {currentLang === 'vi' ? 'Kỹ năng chuyên môn' : 'Capabilities & Stack'}
            </h2>
          </div>

          <div className="hidden md:block lg:col-span-7">
            <p className={typography.section.subtitle}>
              {currentLang === 'vi'
                ? 'Ngôn ngữ, framework, cơ sở dữ liệu và kiến trúc hệ thống ứng dụng trong sản phẩm thực tế.'
                : 'Languages, frameworks, databases, and system architectures applied in production.'}
            </p>
          </div>
        </div>

        {/* ── Mobile View (< md): Smooth Expanding Hairline Accordion ─────── */}
        <div className="md:hidden hairline-top" data-animate>
          {categories.map((cat) => {
            const isOpen = mobileActiveKey === cat.key

            return (
              <div key={cat.key} className="hairline-bottom">
                <button
                  type="button"
                  onClick={() => setMobileActiveKey(isOpen ? '' : cat.key)}
                  aria-expanded={isOpen}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className={`${typography.skills.categoryIndex} shrink-0`}>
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
                    <span
                      className="font-mono text-xs"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {cat.items.length}
                    </span>
                    <svg
                      aria-hidden="true"
                      className="w-3.5 h-3.5 transition-transform duration-300 motion-reduce:transition-none"
                      style={{
                        color: isOpen ? 'var(--ink-primary)' : 'var(--ink-muted)',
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

                {/* Smooth CSS Grid expand/collapse panel */}
                <div
                  aria-hidden={!isOpen}
                  className="grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                    transitionTimingFunction: 'var(--ease-cinematic)',
                  }}
                >
                  <div className="overflow-hidden">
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

        {/* ── Desktop View (md+): Open Full-Bleed Hairline Index ─────────── */}
        <div
          className="hidden md:block hairline-top max-h-[60dvh] overflow-y-auto overscroll-auto custom-scrollbar pr-1"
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
            const isDimmed = hoveredKey !== null && hoveredKey !== cat.key
            const isHighlighted = hoveredKey === cat.key

            return (
              <div
                key={cat.key}
                data-animate
                onMouseEnter={() => setHoveredKey(cat.key)}
                className="grid grid-cols-12 items-baseline py-5 hairline-bottom transition-opacity duration-200"
                style={{
                  gap: 'var(--space-4)',
                  opacity: isDimmed ? 0.42 : 1,
                }}
              >
                {/* Category Index + Title */}
                <div className="col-span-4 flex items-baseline gap-4 min-w-0">
                  <span className={typography.skills.categoryIndex}>
                    {cat.indexNumber}
                  </span>
                  <h3 className={typography.skills.categoryTitle}>{cat.title}</h3>
                </div>

                {/* Clean Typographic Skill List */}
                <div className="col-span-8 flex flex-wrap items-baseline gap-x-5 gap-y-1.5">
                  {cat.items.map((skill) => (
                    <span
                      key={skill}
                      className={typography.skills.item}
                      style={{
                        color: isHighlighted ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
