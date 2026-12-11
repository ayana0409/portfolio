import React, { useRef, useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import portfolioData from '../../data/portfolioData.json'
import { resolveDocumentUrl, resolveDocumentDownloadUrl } from '../../utils/helpers'
import useModalHistory from '../../hooks/useModalHistory'
import { typography } from '../../config/typography'
import { usePortfolioUI } from '../../context/PortfolioUIContext'

/**
 * DocumentsModal Component (Obsidian Monochrome Credentials Dialog)
 *
 * Clean, frictionless modal dialog for previewing and downloading
 * Master CV and Official Academic Transcript via Google Drive.
 */
export default function DocumentsModal({ isOpen, onClose }) {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const modalContentRef = useRef(null)

  const [isRendered, setIsRendered] = useState(isOpen)
  const [isClosing, setIsClosing] = useState(false)
  const { isDesktop, isChatOpen } = usePortfolioUI()

  const handleRequestClose = useCallback(() => {
    if (isClosing) return
    setIsClosing(true)
    setTimeout(() => {
      onClose()
      setIsClosing(false)
      setIsRendered(false)
    }, 220)
  }, [isClosing, onClose])

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true)
      setIsClosing(false)
    } else if (isRendered) {
      setIsClosing(true)
      const timer = setTimeout(() => {
        setIsRendered(false)
        setIsClosing(false)
      }, 220)
      return () => clearTimeout(timer)
    }
  }, [isOpen, isRendered])

  const docData = portfolioData.documents || {
    title: { vi: 'Hồ sơ & Tài liệu', en: 'Documents & Credentials' },
    subtitle: {
      vi: 'Xem và tải trực tiếp Master CV và Bảng điểm đại học trên Google Drive',
      en: 'Preview and download Master CV and verified academic transcript on Google Drive',
    },
    driveFolderUrl: '',
    items: [],
  }

  useModalHistory(isOpen, handleRequestClose, 'documents')

  if (!isRendered || typeof document === 'undefined') return null

  const handleBackdropClick = (e) => {
    if (modalContentRef.current && !modalContentRef.current.contains(e.target)) {
      handleRequestClose()
    }
  }

  const modalTitle = docData.title?.[currentLang] || docData.title?.vi || 'Hồ sơ & Tài liệu'
  const modalSubtitle = docData.subtitle?.[currentLang] || docData.subtitle?.vi || ''
  const isSplitWithChat = isDesktop && isChatOpen

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="documents-modal-title"
      onClick={handleBackdropClick}
      className={`fixed inset-0 flex items-center overflow-y-auto transition-all duration-300 ${
        isSplitWithChat ? 'justify-start' : 'justify-center p-4 sm:p-6'
      } ${isClosing ? 'animate-fade-out pointer-events-none' : 'animate-fade-in'}`}
      style={{
        zIndex: 'var(--z-modal)',
        backgroundColor: 'var(--bg-overlay)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        ...(isSplitWithChat
          ? {
              paddingLeft: '2rem',
              paddingRight: 'min(calc(38vw + 2.5rem), 480px)',
              paddingTop: '1.5rem',
              paddingBottom: '1.5rem',
            }
          : {}),
      }}
    >
      <div
        ref={modalContentRef}
        className={`relative w-full ${
          isSplitWithChat ? 'max-w-3xl' : 'max-w-4xl'
        } overflow-hidden flex flex-col my-auto gpu-accelerated transition-[max-width] duration-300 ${
          isClosing ? 'animate-zoom-out' : 'animate-zoom-in'
        }`}
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 p-6 sm:p-8 hairline-bottom">
          <div className="space-y-2">
            <h2 id="documents-modal-title" className={typography.documents.title}>
              {modalTitle}
            </h2>
            <p className={typography.documents.subtitle}>{modalSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close dialog"
            className="btn-hairline !py-2 !px-3.5 shrink-0"
          >
            {currentLang === 'vi' ? 'Đóng' : 'Close'}
          </button>
        </div>

        {/* Document Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
          {docData.items?.map((item) => {
            const title = item.title?.[currentLang] || item.title?.vi
            const description = item.description?.[currentLang] || item.description?.vi
            const rawUrl =
              item.url && !item.url.startsWith('/docs/') ? item.url : docData.driveFolderUrl
            const fileUrl = rawUrl ? resolveDocumentUrl(rawUrl) : ''
            const downloadUrl = rawUrl ? resolveDocumentDownloadUrl(rawUrl) : ''
            const highlights = Array.isArray(item.highlights)
              ? item.highlights
              : item.highlights?.[currentLang] ||
                item.highlights?.vi ||
                item.highlights?.en ||
                []

            return (
              <div key={item.id} className="p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className={typography.documents.cardTitle}>{title}</h3>
                    <span className="text-xs font-mono shrink-0" style={{ color: 'var(--ink-muted)' }}>
                      {item.updatedAt || '2026'}
                    </span>
                  </div>

                  <p className={typography.documents.cardDescription}>{description}</p>

                  {highlights.length > 0 && (
                    <ul className="space-y-2 pt-2 list-none p-0 m-0">
                      {highlights.map((h, idx) => (
                        <li
                          key={idx}
                          className="text-sm font-sans pl-3"
                          style={{
                            color: 'var(--ink-secondary)',
                            borderLeft: '1px solid var(--border-strong)',
                          }}
                        >
                          {h}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-5 hairline-top space-y-4">
                  <span className="block text-xs font-mono truncate" style={{ color: 'var(--ink-muted)' }}>
                    {item.filename || 'PDF Document'}
                  </span>

                  <div className="grid grid-cols-2 gap-3">
                    <a
                      href={fileUrl || '#'}
                      target={fileUrl ? '_blank' : '_self'}
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!fileUrl) {
                          e.preventDefault()
                          alert(
                            currentLang === 'vi'
                              ? 'Xin lỗi, tạm thời không thể tải nội dung'
                              : 'Sorry, temporarily unable to load content'
                          )
                        }
                      }}
                      className="btn-hairline !py-2.5 !px-3 w-full"
                    >
                      {currentLang === 'vi' ? 'Xem trực tiếp' : 'View'}
                    </a>

                    <a
                      href={downloadUrl || fileUrl || '#'}
                      target={downloadUrl || fileUrl ? '_blank' : '_self'}
                      download={item.filename}
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!downloadUrl && !fileUrl) {
                          e.preventDefault()
                          alert(
                            currentLang === 'vi'
                              ? 'Xin lỗi, tạm thời không thể tải nội dung'
                              : 'Sorry, temporarily unable to load content'
                          )
                        }
                      }}
                      className="btn-solid !py-2.5 !px-3 w-full"
                    >
                      {currentLang === 'vi' ? 'Tải về' : 'Download'}
                    </a>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Modal Footer */}
        <div
          className="px-6 sm:px-8 py-4 hairline-top flex items-center justify-between text-sm"
          style={{ backgroundColor: 'var(--bg-surface)' }}
        >
          {docData.driveFolderUrl ? (
            <a
              href={docData.driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-editorial"
            >
              {currentLang === 'vi' ? 'Mở thư mục Google Drive' : 'Open Google Drive folder'}
            </a>
          ) : (
            <span />
          )}

          <span className="hidden sm:inline font-sans" style={{ color: 'var(--ink-muted)' }}>
            {currentLang === 'vi' ? 'Nhấn Esc để đóng' : 'Press Esc to close'}
          </span>
        </div>
      </div>
    </div>,
    document.body
  )
}
