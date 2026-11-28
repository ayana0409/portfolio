import React from 'react'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { useGSAPFadeUp } from '../../hooks/useGSAPAnimations'
import { typography } from '../../config/typography'
import Footer from '../../components/common/Footer'

/**
 * ContactSection Component (Fullscreen Edge-to-Edge Close + Integrated Footer)
 *
 * Fits strictly within 100dvh on desktop with bold geometric sans typography
 * and hairline channel rows, keeping the Footer cleanly anchored at the bottom.
 */
export default function ContactSection() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const sectionRef = useGSAPFadeUp({ delay: 0.05, stagger: 0.08 })

  const email = portfolioData.contact?.email || 'duongdoanthuan2003@gmail.com'
  const githubUrl = portfolioData.contact?.github || 'https://github.com/ayana0409'
  const linkedinUrl = portfolioData.contact?.linkedin || 'https://www.linkedin.com/in/thuanduongdev/'

  const channels = [
    {
      label: 'Email',
      value: email,
      href: `mailto:${email}`,
      external: false,
    },
    {
      label: 'GitHub',
      value: '@ayana0409',
      href: githubUrl,
      external: true,
    },
    {
      label: 'LinkedIn',
      value: '@thuanduongdev',
      href: linkedinUrl,
      external: true,
    },
  ]

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative w-full min-h-[100dvh] md:h-[100dvh] flex flex-col justify-between hairline-top pb-6 sm:pb-8"
      style={{ paddingTop: 'calc(var(--header-height) + var(--space-8))' }}
    >
      <div className="editorial-container pb-8">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 items-start"
          style={{ gap: 'clamp(2rem, 5vw, 4.5rem)' }}
        >
          <div className="lg:col-span-5 space-y-4" data-animate>
            <span className={typography.section.index}>05</span>
            <h2 className={typography.contact.sectionTitle}>
              {t('contact.title', currentLang === 'vi' ? 'Liên hệ & Hợp tác' : 'Get in Touch')}
            </h2>
            <p className={`hidden sm:block ${typography.contact.sectionSubtitle}`}>
              {currentLang === 'vi'
                ? 'Sẵn sàng trao đổi về cơ hội kỹ sư Backend .NET, kiến trúc hệ thống phân tán và phát triển sản phẩm.'
                : 'Open to discussing .NET backend engineering, distributed architecture, and product collaboration.'}
            </p>
          </div>

          <div className="lg:col-span-7 hairline-top" data-animate>
            {channels.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noreferrer' : undefined}
                className="group flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 py-6 hairline-bottom transition-colors duration-200 hover:bg-[var(--bg-surface)] px-2"
              >
                <span className={typography.contact.rowLabel}>{item.label}</span>
                <span
                  className={`${typography.contact.rowValue} transition-opacity duration-200 group-hover:opacity-75`}
                >
                  {item.value}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Minimal Integrated Footer */}
      <div className="editorial-container">
        <Footer />
      </div>
    </section>
  )
}
