import React, { useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  resolveProjectImage,
  parseVideoSource,
  isVideoItem,
  getVideoMimeType,
} from '../../../utils/helpers'
import useModalHistory from '../../../hooks/useModalHistory'
import { typography } from '../../../config/typography'
import { usePortfolioUI } from '../../../context/PortfolioUIContext'

/**
 * Normalizes project links into a standardized list supporting both
 * Array format and Key-Value Object format with multilingual labels.
 */
function normalizeProjectLinks(links, currentLang) {
  if (!links) return []

  if (Array.isArray(links)) {
    return links
      .filter((item) => item && (item.url || item.href))
      .map((item) => {
        const url = item.url || item.href
        let label = ''
        if (typeof item.label === 'object' && item.label !== null) {
          label = item.label[currentLang] || item.label.vi || item.label.en || ''
        } else if (typeof item.label === 'string') {
          label = item.label
        } else if (item.title) {
          label = item.title[currentLang] || item.title.vi || item.title.en || 'Link'
        } else {
          label = 'Open link'
        }

        const isGithub = url.includes('github.com')
        const type = item.type || (isGithub ? 'github' : 'demo')
        return { label, url, type }
      })
  }

  if (typeof links === 'object' && links !== null) {
    return Object.entries(links)
      .filter(([, val]) => Boolean(val))
      .map(([key, val]) => {
        let url = ''
        let label = ''
        let type = 'default'

        if (typeof val === 'string') {
          url = val
          const keyLower = key.toLowerCase()

          if (keyLower === 'demo') {
            label = currentLang === 'vi' ? 'Trải nghiệm Demo' : 'Live Demo'
            type = 'demo'
          } else if (keyLower === 'demo2' || keyLower === 'admindemo' || keyLower === 'demomanager') {
            label = 'Admin Portal Demo'
            type = 'demo-alt'
          } else if (keyLower.startsWith('demo')) {
            label = key
            type = 'demo-alt'
          } else if (keyLower === 'customerweb') {
            label = 'Customer Web Repo'
            type = 'github'
          } else if (keyLower === 'adminportal') {
            label = 'Admin Portal Repo'
            type = 'github'
          } else if (keyLower === 'websocket') {
            label = 'WebSocket Repo'
            type = 'github'
          } else if (keyLower === 'backend' || keyLower === 'api') {
            label = 'API Repo'
            type = 'github'
          } else if (keyLower === 'frontend' || keyLower === 'fe') {
            label = 'Frontend Repo'
            type = 'github'
          } else if (keyLower === 'source') {
            label = 'GitHub Source'
            type = 'github'
          } else {
            label = key.replace(/([A-Z])/g, ' $1')
            type = url.includes('github.com') ? 'github' : 'demo'
          }
        } else if (typeof val === 'object' && val !== null) {
          url = val.url || val.href || ''
          if (typeof val.label === 'object' && val.label !== null) {
            label = val.label[currentLang] || val.label.vi || val.label.en || key
          } else if (typeof val.label === 'string') {
            label = val.label
          } else {
            label = key.replace(/([A-Z])/g, ' $1')
          }

          const isGithub = url.includes('github.com')
          type = val.type || (isGithub ? 'github' : 'demo')
        }

        return { key, label, url, type }
      })
      .filter((item) => Boolean(item.url))
  }

  return []
}

/**
 * InfoTemplate Component (Unified Project Detail Renderer)
 *
 * Minimalist editorial rendering inside the project Deep-Dive Drawer:
 * preserves full gallery, video playback, lightbox portal, and link actions
 * without decorative badges, emojis, or boxed list clutter.
 */
export default function InfoTemplate({ project }) {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'
  const [activeLightboxItem, setActiveLightboxItem] = useState(null)
  const [isClosingLightbox, setIsClosingLightbox] = useState(false)
  const { setFullscreenModal } = usePortfolioUI()

  // Ensure Lightbox sits cleanly above docked ChatBot when active
  useEffect(() => {
    setFullscreenModal('lightbox', Boolean(activeLightboxItem))
  }, [activeLightboxItem, setFullscreenModal])

  useEffect(() => {
    return () => setFullscreenModal('lightbox', false)
  }, [setFullscreenModal])

  const handleOpenLightbox = (mediaData) => {
    setIsClosingLightbox(false)
    setActiveLightboxItem(mediaData)
  }

  const handleCloseLightbox = useCallback(() => {
    if (isClosingLightbox || !activeLightboxItem) return
    setIsClosingLightbox(true)
    setTimeout(() => {
      setActiveLightboxItem(null)
      setIsClosingLightbox(false)
    }, 200)
  }, [isClosingLightbox, activeLightboxItem])

  const title = project.title?.[currentLang] || project.title?.vi || ''
  const summary = project.summary?.[currentLang] || project.summary?.vi || ''
  const description = project.description?.[currentLang] || project.description?.vi || ''
  const features = project.features?.[currentLang] || project.features?.vi || []
  const gallery = project.gallery || []
  const videos = project.videos || []
  const coverUrl = resolveProjectImage(project.coverImage)

  const projectKeys = Object.keys(project || {})
  const galleryIndex = projectKeys.indexOf('gallery')
  const videosIndex = projectKeys.indexOf('videos')
  const isVideosFirst = videosIndex !== -1 && (galleryIndex === -1 || videosIndex < galleryIndex)

  const normalizedLinks = normalizeProjectLinks(project.links, currentLang)

  useModalHistory(Boolean(activeLightboxItem), handleCloseLightbox, 'lightbox')

  const renderVideoSection = () =>
    videos && videos.length > 0 ? (
      <div key="videos-section" className="space-y-4 pt-4 hairline-top">
        <div className="flex items-baseline justify-between pt-4">
          <h3 className={typography.projects.drawer.sectionHeading}>
            {currentLang === 'vi' ? 'Video Demo' : 'Video Demos'}
          </h3>
          <span className="text-xs font-mono" style={{ color: 'var(--ink-muted)' }}>
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {videos.map((vid, idx) => {
            const caption = vid.caption?.[currentLang] || vid.caption?.vi || ''
            const videoData = parseVideoSource(vid.src, vid.poster)
            return (
              <button
                key={vid.id || idx}
                type="button"
                onClick={() => handleOpenLightbox({ ...vid, mediaType: 'video', caption, videoData })}
                className="group text-left cursor-pointer"
              >
                <div
                  className="relative aspect-video overflow-hidden transition-colors duration-300 group-hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {videoData?.poster ? (
                    <img
                      src={videoData.poster}
                      alt={caption || `Video ${idx + 1}`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="w-full h-full object-cover object-center grayscale group-hover:grayscale-0 transition-[filter] duration-500"
                    />
                  ) : videoData?.type === 'native' && videoData.src ? (
                    <video
                      src={`${videoData.src}#t=0.001`}
                      poster={coverUrl || undefined}
                      preload="metadata"
                      muted
                      playsInline
                      className="w-full h-full object-cover object-center grayscale group-hover:grayscale-0 transition-[filter] duration-500 pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="font-sans text-xs" style={{ color: 'var(--ink-muted)' }}>
                        Video {idx + 1}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span
                      className="px-3 py-1.5 text-xs font-sans transition-colors duration-200"
                      style={{
                        backgroundColor: 'var(--bg-overlay)',
                        color: 'var(--ink-primary)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      {currentLang === 'vi' ? 'Phát video' : 'Play'}
                    </span>
                  </div>
                </div>

                {caption && (
                  <p className="text-sm font-sans pt-2" style={{ color: 'var(--ink-secondary)' }}>
                    {caption}
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </div>
    ) : null

  const renderGallerySection = () =>
    gallery && gallery.length > 0 ? (
      <div key="gallery-section" className="space-y-4 pt-4 hairline-top">
        <div className="flex items-baseline justify-between pt-4">
          <h3 className={typography.projects.drawer.sectionHeading}>
            {currentLang === 'vi' ? 'Ảnh giao diện' : 'Screenshots'}
          </h3>
          <span className="text-xs font-mono" style={{ color: 'var(--ink-muted)' }}>
            {gallery.length} {currentLang === 'vi' ? 'ảnh' : 'images'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {gallery.map((img, idx) => {
            const caption = img.caption?.[currentLang] || img.caption?.vi || ''
            const isVid = isVideoItem(img)
            const videoData = isVid ? parseVideoSource(img.src, img.poster) : null
            const resolvedSrc = isVid ? videoData?.poster || '' : resolveProjectImage(img.src)

            return (
              <button
                key={img.id || idx}
                type="button"
                onClick={() =>
                  handleOpenLightbox(
                    isVid
                      ? { ...img, mediaType: 'video', caption, videoData }
                      : { ...img, mediaType: 'image', caption, resolvedSrc }
                  )
                }
                className="group text-left cursor-pointer"
              >
                <div
                  className="relative aspect-video overflow-hidden transition-colors duration-300 group-hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {resolvedSrc ? (
                    <img
                      src={resolvedSrc}
                      alt={caption || `Gallery ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center grayscale group-hover:grayscale-0 transition-[filter] duration-500"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : isVid && videoData?.type === 'native' && videoData.src ? (
                    <video
                      src={videoData.src}
                      poster={coverUrl || undefined}
                      preload="metadata"
                      muted
                      playsInline
                      className="w-full h-full object-cover object-center grayscale group-hover:grayscale-0 transition-[filter] duration-500 pointer-events-none"
                    />
                  ) : null}
                </div>

                {caption && (
                  <p className="text-sm font-sans pt-2" style={{ color: 'var(--ink-secondary)' }}>
                    {caption}
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </div>
    ) : null

  return (
    <div className="space-y-9 pb-4">
      {/* 1. Title & Metadata */}
      <div className="space-y-3 hairline-bottom pb-6">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {project.category && (
            <span className="text-sm font-sans" style={{ color: 'var(--ink-muted)' }}>
              {project.category}
            </span>
          )}
          {project.year && (
            <span className="text-sm font-mono" style={{ color: 'var(--ink-muted)' }}>
              {project.year}
            </span>
          )}
        </div>
        <h2 className={typography.projects.drawer.title}>{title}</h2>
      </div>

      {/* 2. Cover Image */}
      {coverUrl && (
        <button
          type="button"
          onClick={() =>
            handleOpenLightbox({
              id: 'cover',
              mediaType: 'image',
              resolvedSrc: coverUrl,
              caption: title,
            })
          }
          className="group block w-full text-left cursor-pointer"
        >
          <div
            className="relative w-full aspect-[16/9] overflow-hidden transition-colors duration-300 group-hover:border-[var(--border-strong)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <img
              src={coverUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center grayscale group-hover:grayscale-0 transition-[filter] duration-500"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
          <span className="block pt-2 text-xs font-sans" style={{ color: 'var(--ink-muted)' }}>
            {currentLang === 'vi' ? 'Bấm vào ảnh để phóng to' : 'Click image to enlarge'}
          </span>
        </button>
      )}

      {/* 3. Summary */}
      {summary && (
        <p className={`${typography.projects.drawer.summary} whitespace-pre-line`}>
          {summary}
        </p>
      )}

      {/* 4. Technologies */}
      {project.technologies?.length > 0 && (
        <div className="space-y-3">
          <h3 className={typography.projects.drawer.sectionHeading}>
            {currentLang === 'vi' ? 'Công nghệ sử dụng' : 'Technologies'}
          </h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="text-sm font-mono"
                style={{ color: 'var(--ink-primary)' }}
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 5. Architecture & Solution */}
      {description && (
        <div className="space-y-3 pt-4 hairline-top">
          <h3 className={`${typography.projects.drawer.sectionHeading} pt-4`}>
            {currentLang === 'vi' ? 'Kiến trúc & Giải pháp' : 'Architecture & Solution'}
          </h3>
          <div className={`${typography.projects.drawer.featureDescription} whitespace-pre-line`}>
            {description}
          </div>
        </div>
      )}

      {/* 6. Key Features */}
      {features.length > 0 && (
        <div className="space-y-4 pt-4 hairline-top">
          <h3 className={`${typography.projects.drawer.sectionHeading} pt-4`}>
            {currentLang === 'vi' ? 'Tính năng nổi bật' : 'Key Features'}
          </h3>
          <ul className="space-y-3 list-none p-0 m-0">
            {features.map((feature, idx) => (
              <li key={idx} className="flex items-start gap-4 pb-3 hairline-bottom">
                <span
                  className="text-xs font-mono pt-1 shrink-0"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </span>
                <span className={typography.projects.drawer.featureDescription}>
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 7. Media Sections (Ordered per portfolioData.json) */}
      {isVideosFirst ? (
        <>
          {renderVideoSection()}
          {renderGallerySection()}
        </>
      ) : (
        <>
          {renderGallerySection()}
          {renderVideoSection()}
        </>
      )}

      {/* 8. External Links */}
      {normalizedLinks.length > 0 && (
        <div className="pt-6 hairline-top flex flex-wrap items-center gap-3">
          {normalizedLinks.map((linkItem, idx) => {
            const isPrimary = linkItem.type === 'demo' || linkItem.type === 'link-green'
            return (
              <a
                key={idx}
                href={linkItem.url}
                target="_blank"
                rel="noreferrer"
                className={isPrimary ? 'btn-solid !py-2.5 !px-5' : 'btn-hairline !py-2.5 !px-5'}
              >
                {linkItem.label}
              </a>
            )
          })}
        </div>
      )}

      {/* Lightbox Portal */}
      {activeLightboxItem &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxItem.caption || 'Media preview'}
            onClick={(e) => {
              e.stopPropagation()
              handleCloseLightbox()
            }}
            className={`fixed inset-0 flex items-center justify-center p-4 sm:p-8 ${
              isClosingLightbox ? 'animate-fade-out pointer-events-none' : 'animate-fade-in'
            }`}
            style={{
              zIndex: 'var(--z-modal)',
              backgroundColor: 'var(--bg-overlay)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative max-w-5xl w-full p-5 sm:p-6 space-y-4 gpu-accelerated ${
                isClosingLightbox ? 'animate-zoom-out' : 'animate-zoom-in'
              }`}
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between hairline-bottom pb-3">
                <span className="text-sm font-sans" style={{ color: 'var(--ink-secondary)' }}>
                  {activeLightboxItem.caption ||
                    (activeLightboxItem.mediaType === 'video' ? 'Video' : 'Preview')}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleCloseLightbox()
                  }}
                  className="btn-hairline !py-1.5 !px-3.5"
                >
                  {currentLang === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>

              <div
                className="w-full max-h-[72vh] overflow-hidden flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {activeLightboxItem.mediaType === 'video' || activeLightboxItem.videoData ? (
                  activeLightboxItem.videoData?.type === 'native' ? (
                    <video
                      key={activeLightboxItem.videoData.src}
                      src={activeLightboxItem.videoData.src}
                      controls
                      autoPlay
                      muted
                      playsInline
                      preload="auto"
                      poster={activeLightboxItem.videoData.poster || coverUrl || undefined}
                      className="w-full max-h-[68vh] object-contain"
                    >
                      <source
                        src={activeLightboxItem.videoData.src}
                        type={getVideoMimeType(activeLightboxItem.videoData.src)}
                      />
                    </video>
                  ) : activeLightboxItem.videoData?.embedUrl ? (
                    <div className="w-full aspect-video max-h-[68vh]">
                      <iframe
                        src={activeLightboxItem.videoData.embedUrl}
                        title={activeLightboxItem.caption || 'Video Player'}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <span className="text-sm font-sans py-12" style={{ color: 'var(--ink-muted)' }}>
                      Video source not available
                    </span>
                  )
                ) : activeLightboxItem.resolvedSrc ? (
                  <img
                    src={activeLightboxItem.resolvedSrc}
                    alt={activeLightboxItem.caption || 'Preview'}
                    className="max-w-full max-h-[68vh] object-contain"
                  />
                ) : null}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
