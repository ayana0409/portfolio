import React, { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import LanguageToggle from './LanguageToggle'
import DocumentsModal from './DocumentsModal'
import portfolioData from '../../data/portfolioData.json'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * Header Component (SpaceX Minimal Edge-Aligned Navigation)
 *
 * - Clean wordmark on the left, untracked sentence-case links, single document action, and language switch
 * - Auto-hides subtly on downward scroll and reveals on upward scroll
 * - Zero decorative pill wrappers, zero status dots, instant keyboard focus ring
 */
export default function Header() {
  const { t, i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [activeSection, setActiveSection] = useState('hero')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const lastScrollY = useRef(0)
  const { setFullscreenModal, registerHandler } = usePortfolioUI()

  // Sync DocumentsModal state with PortfolioUIContext and register AI handler
  useEffect(() => {
    setFullscreenModal('documents', isDocsModalOpen)
  }, [isDocsModalOpen, setFullscreenModal])

  useEffect(() => {
    return () => setFullscreenModal('documents', false)
  }, [setFullscreenModal])

  useEffect(() => {
    return registerHandler('documents', {
      open: () => setIsDocsModalOpen(true),
      close: () => setIsDocsModalOpen(false),
    })
  }, [registerHandler])

  // Hide navbar whenever a fullscreen modal or drawer is open
  useEffect(() => {
    const checkModalState = () => {
      setIsModalOpen(document.body.getAttribute('data-modal-open') === 'true')
    }
    checkModalState()
    const observer = new MutationObserver(checkModalState)
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-modal-open'],
    })
    return () => observer.disconnect()
  }, [])

  const navLinks = [
    { id: 'about', href: '#about', label: t('nav.about', currentLang === 'vi' ? 'Giới thiệu' : 'About') },
    { id: 'skills', href: '#skills', label: t('ui.navItems.skills', currentLang === 'vi' ? 'Kỹ năng' : 'Skills') },
    { id: 'experience', href: '#experience', label: t('ui.navItems.experience', currentLang === 'vi' ? 'Kinh nghiệm' : 'Experience') },
    { id: 'projects', href: '#projects', label: t('nav.projects', currentLang === 'vi' ? 'Dự án' : 'Projects') },
    { id: 'contact', href: '#contact', label: t('nav.contact', currentLang === 'vi' ? 'Liên hệ' : 'Contact') },
  ]

  // Active section spy via IntersectionObserver
  useEffect(() => {
    const sectionIds = ['about', 'skills', 'experience', 'projects', 'contact']
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean)

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        })
      },
      {
        threshold: 0.2,
        rootMargin: '-80px 0px -35% 0px',
      }
    )

    sections.forEach((sec) => observer.observe(sec))
    return () => observer.disconnect()
  }, [])

  // Calm scroll-direction visibility & subtle hairline appearance
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      setIsScrolled(currentScrollY > 24)

      if (currentScrollY < 160) {
        setActiveSection('hero')
      }

      if (currentScrollY < 60 || isMobileMenuOpen) {
        setIsVisible(true)
        lastScrollY.current = currentScrollY
        return
      }

      const diff = currentScrollY - lastScrollY.current
      if (Math.abs(diff) < 12) return

      if (diff > 0 && currentScrollY > 120) {
        setIsVisible(false)
      } else if (diff < 0) {
        setIsVisible(true)
      }

      lastScrollY.current = currentScrollY
    }

    const handleMouseMove = (e) => {
      if (e.clientY < 48) {
        setIsVisible(true)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [isMobileMenuOpen])

  // Close mobile menu on desktop resize or Escape key
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setIsMobileMenuOpen(false)
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileMenuOpen) setIsMobileMenuOpen(false)
    }
    window.addEventListener('resize', handleResize)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMobileMenuOpen])

  const handleNavClick = (e, targetId) => {
    e.preventDefault()
    setActiveSection(targetId)
    setIsMobileMenuOpen(false)
    const targetEl = document.getElementById(targetId)
    if (targetEl) {
      const htmlEl = document.documentElement
      window.__headerNavigating = true
      htmlEl.classList.add('nav-jumping')
      htmlEl.classList.remove('hero-pinning')

      window.scrollTo({
        top: targetEl.offsetTop,
        behavior: 'smooth',
      })

      setTimeout(() => {
        htmlEl.classList.remove('nav-jumping')
        window.__headerNavigating = false
      }, 800)
    }
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 w-full transition-transform duration-300"
      style={{
        zIndex: 'var(--z-nav)',
        transform: isVisible && !isModalOpen ? 'translateY(0)' : 'translateY(-100%)',
        backgroundColor: isScrolled || isMobileMenuOpen ? 'var(--bg-overlay)' : 'transparent',
        borderBottom: isScrolled || isMobileMenuOpen ? '1px solid var(--border-hairline)' : '1px solid transparent',
        backdropFilter: isScrolled || isMobileMenuOpen ? 'blur(12px)' : 'none',
        WebkitBackdropFilter: isScrolled || isMobileMenuOpen ? 'blur(12px)' : 'none',
      }}
    >
      <div
        className="editorial-container flex items-center justify-between"
        style={{ height: 'var(--header-height)' }}
      >
        {/* Minimal Bold Sans Wordmark */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
            setActiveSection('hero')
            setIsMobileMenuOpen(false)
          }}
          className="font-display font-extrabold text-base sm:text-lg tracking-[-0.02em] transition-opacity duration-200 hover:opacity-80"
          style={{ color: 'var(--ink-primary)' }}
        >
          {portfolioData.about.name}
        </a>

        {/* Desktop Navigation + Quiet Controls */}
        <div className="flex items-center gap-6 lg:gap-8">
          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 lg:gap-7">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.id)}
                  className="text-sm font-sans py-1 transition-colors duration-200"
                  style={{
                    color: isActive ? 'var(--ink-primary)' : 'var(--ink-muted)',
                    borderBottom: isActive ? '1px solid var(--ink-primary)' : '1px solid transparent',
                  }}
                >
                  {link.label}
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsDocsModalOpen(true)}
              className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-sm font-sans cursor-pointer transition-colors duration-200"
              style={{
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-strong)',
              }}
            >
              {currentLang === 'vi' ? 'Hồ sơ & CV' : 'Resume'}
            </button>

            <LanguageToggle />

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="md:hidden w-9 h-9 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              style={{
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span
                className="w-4 h-px bg-current transition-transform duration-200"
                style={{
                  transform: isMobileMenuOpen ? 'translateY(3.5px) rotate(45deg)' : 'none',
                }}
              />
              <span
                className="w-4 h-px bg-current transition-transform duration-200"
                style={{
                  transform: isMobileMenuOpen ? 'translateY(-3.5px) rotate(-45deg)' : 'none',
                }}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden hairline-top"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <nav aria-label="Mobile" className="editorial-container py-6 flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.id)}
                  className="py-3 text-base font-sans hairline-bottom transition-colors duration-200"
                  style={{
                    color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  {link.label}
                </a>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false)
                setIsDocsModalOpen(true)
              }}
              className="btn-hairline mt-4 w-full"
            >
              {currentLang === 'vi' ? 'Tải Master CV & Bảng điểm' : 'Resume & Transcript'}
            </button>
          </nav>
        </div>
      )}

      {/* Documents Modal */}
      <DocumentsModal
        isOpen={isDocsModalOpen}
        onClose={() => setIsDocsModalOpen(false)}
      />
    </header>
  )
}
