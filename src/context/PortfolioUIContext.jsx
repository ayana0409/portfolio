import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react'

const PortfolioUIContext = createContext(null)

/**
 * PortfolioUIProvider
 *
 * Central orchestration layer connecting the AI assistant with page sections,
 * deep-dive drawers (Projects, Experience), skill category highlights, and DocumentsModal.
 * Also tracks desktop viewport state (>= 1024px) for left-side ChatBot docking.
 */
export function PortfolioUIProvider({ children }) {
  const [activeDrawer, setActiveDrawer] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [fullscreenModals, setFullscreenModals] = useState(() => new Set())
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  )

  const handlersRef = useRef({})
  const navTimerRef = useRef(null)
  const activeDrawerRef = useRef(activeDrawer)
  const fullscreenModalsRef = useRef(fullscreenModals)

  useEffect(() => {
    activeDrawerRef.current = activeDrawer
  }, [activeDrawer])

  useEffect(() => {
    fullscreenModalsRef.current = fullscreenModals
  }, [fullscreenModals])

  // Sync desktop breakpoint (>= 1024px)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    const handleChange = (e) => setIsDesktop(e.matches)
    setIsDesktop(mediaQuery.matches)

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }
    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }, [])

  /**
   * Registers section/modal imperative handlers without triggering re-renders.
   * Returns an unregister cleanup function.
   */
  const registerHandler = useCallback((key, handlerObj) => {
    handlersRef.current[key] = handlerObj
    return () => {
      if (handlersRef.current[key] === handlerObj) {
        delete handlersRef.current[key]
      }
    }
  }, [])

  /**
   * Tracks fullscreen overlays (DocumentsModal, Image/Video Lightbox) so docked
   * ChatBot yields cleanly when a top-layer modal is active.
   */
  const setFullscreenModal = useCallback((key, isOpen) => {
    setFullscreenModals((prev) => {
      const hasKey = prev.has(key)
      if (isOpen && hasKey) return prev
      if (!isOpen && !hasKey) return prev
      const next = new Set(prev)
      if (isOpen) {
        next.add(key)
      } else {
        next.delete(key)
      }
      return next
    })
  }, [])

  /**
   * Smoothly jumps to a page section using the same scroll-snap bypass mechanism as Header.jsx.
   */
  const jumpToSection = useCallback((sectionId) => {
    if (typeof document === 'undefined' || !sectionId) return
    const targetEl = document.getElementById(sectionId)
    if (!targetEl) return

    const htmlEl = document.documentElement
    window.__headerNavigating = true
    htmlEl.classList.add('nav-jumping')
    htmlEl.classList.remove('hero-pinning')

    window.scrollTo({
      top: targetEl.offsetTop,
      behavior: 'smooth',
    })

    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current)
    }
    navTimerRef.current = setTimeout(() => {
      htmlEl.classList.remove('nav-jumping')
      window.__headerNavigating = false
      navTimerRef.current = null
    }, 800)
  }, [])

  /**
   * Executes a structured AI navigation action.
   * Closes conflicting drawers/modals first so useModalHistory unlocks body scroll cleanly.
   */
  const dispatchAIAction = useCallback(
    async (action, { forceOpen = false } = {}) => {
      if (!action || !action.type) return

      const shouldOpenOverlay = isDesktop || forceOpen
      const currentDrawer = activeDrawerRef.current
      const isDocsOpen = fullscreenModalsRef.current.has('documents')
      let needsCloseWait = false

      // 1. Close conflicting DocumentsModal if navigating away from documents
      if (isDocsOpen && action.type !== 'open_documents') {
        handlersRef.current.documents?.close?.()
        needsCloseWait = true
      }

      // 2. Close open drawer if switching to another section/drawer type
      if (currentDrawer) {
        const targetDrawerType =
          action.type === 'open_project'
            ? 'project'
            : action.type === 'open_experience'
              ? 'experience'
              : null

        if (!targetDrawerType || currentDrawer.type !== targetDrawerType) {
          handlersRef.current[currentDrawer.type]?.close?.()
          needsCloseWait = true
        }
      }

      if (needsCloseWait) {
        await new Promise((resolve) => setTimeout(resolve, 250))
      }

      // 3. Scroll smoothly to target section (except documents modal which overlays current view)
      if (action.sectionId && action.type !== 'open_documents') {
        jumpToSection(action.sectionId)
      }

      // 4. Execute entity-specific UI state update
      switch (action.type) {
        case 'open_project':
          handlersRef.current.project?.selectAndOpen?.(action.targetId, shouldOpenOverlay)
          break
        case 'open_experience':
          handlersRef.current.experience?.selectAndOpen?.(action.targetId, shouldOpenOverlay)
          break
        case 'highlight_skill':
          handlersRef.current.skills?.highlightCategory?.(action.targetId)
          break
        case 'open_documents':
          if (shouldOpenOverlay) {
            handlersRef.current.documents?.open?.()
          }
          break
        case 'scroll_section':
        default:
          break
      }
    },
    [isDesktop, jumpToSection]
  )

  const isFullscreenModalOpen = fullscreenModals.size > 0
  const isDocumentsOpen = fullscreenModals.has('documents')
  const isLightboxOpen = fullscreenModals.has('lightbox')

  return (
    <PortfolioUIContext.Provider
      value={{
        activeDrawer,
        setActiveDrawer,
        isChatOpen,
        setIsChatOpen,
        isFullscreenModalOpen,
        isDocumentsOpen,
        isLightboxOpen,
        setFullscreenModal,
        isDesktop,
        registerHandler,
        jumpToSection,
        dispatchAIAction,
      }}
    >
      {children}
    </PortfolioUIContext.Provider>
  )
}

/**
 * Hook to access PortfolioUIContext.
 */
export function usePortfolioUI() {
  const ctx = useContext(PortfolioUIContext)
  if (!ctx) {
    throw new Error('usePortfolioUI must be used within a PortfolioUIProvider')
  }
  return ctx
}
