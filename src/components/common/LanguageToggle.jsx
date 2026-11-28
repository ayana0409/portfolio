import React from 'react'
import { useTranslation } from 'react-i18next'

/**
 * LanguageToggle Component
 *
 * Minimal flat monochrome toggle between Vietnamese ('vi') and English ('en').
 */
export default function LanguageToggle({ className = '' }) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'

  const handleToggle = () => {
    i18n.changeLanguage(isVi ? 'en' : 'vi')
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isVi ? 'Switch language to English' : 'Chuyển ngôn ngữ sang Tiếng Việt'}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-sm font-sans cursor-pointer transition-colors duration-200 ${className}`}
      style={{
        color: 'var(--ink-secondary)',
        border: '1px solid var(--border-hairline)',
      }}
    >
      <span style={{ color: isVi ? 'var(--ink-primary)' : 'var(--ink-muted)' }}>VI</span>
      <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>/</span>
      <span style={{ color: !isVi ? 'var(--ink-primary)' : 'var(--ink-muted)' }}>EN</span>
    </button>
  )
}
