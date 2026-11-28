import React from 'react'
import portfolioData from '../../data/portfolioData.json'
import { getCurrentYear } from '../../utils/helpers'
import { typography } from '../../config/typography'

/**
 * Footer Component
 *
 * Minimalist bottom bar with clean hairline separation — no decorative dots or middle-dots.
 */
export default function Footer({ className = '' }) {
  return (
    <footer
      className={`w-full hairline-top pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${typography.contact.footerText} ${className}`}
    >
      <span>
        © {getCurrentYear()} {portfolioData.about.name}
      </span>

      <span>Software Engineer, Can Tho, Vietnam</span>
    </footer>
  )
}
