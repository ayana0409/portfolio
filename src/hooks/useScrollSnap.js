import { useEffect } from 'react'
import { smoothGlideToY, cancelSmoothGlide } from '../utils/helpers'

/**
 * useScrollSnap Hook (Magnetic Auto-Fix & Section Snapping Engine)
 * 
 * Features:
 * - Magnetic Auto-Fix: Automatically pulls and locks (snaps) to the nearest section
 *   when scrolling settles slightly off, preventing floating in-between states.
 * - Native 120fps CSS Scroll Snap synchronization.
 * - Clean upward glide from About -> Hero past GSAP pin-spacer without snap-back.
 * - Respects detail drawer modal state (unlocks full natural inner scrolling when open).
 * - Smooth keyboard navigation (Arrow Up/Down, Page Up/Down, Spacebar).
 */
export function useScrollSnap() {
  useEffect(() => {
    let scrollTimeout = null
    let isSnapping = false
    let lastScrollY = window.scrollY || document.documentElement.scrollTop
    const initialAboutTop = document.getElementById('about')?.offsetTop || 0
    let wasAtOrBelowAbout = initialAboutTop > 0 && lastScrollY >= initialAboutTop - 8

    const getSections = () => Array.from(document.querySelectorAll('section'))

    // Smoothly glides back to Hero top (0px), bypassing CSS scroll-snap and pin-spacer traps
    const glideToHeroTop = () => {
      wasAtOrBelowAbout = false
      isSnapping = true
      clearTimeout(scrollTimeout)

      smoothGlideToY(0, {
        duration: 0.55,
        onComplete: () => {
          isSnapping = false
          if (window.scrollY <= 8) {
            document.documentElement.classList.add('hero-pinning')
          }
        },
      })
    }

    // Check if an ancestor inside the section can still scroll in the requested direction
    const canInnerElementScrollUp = (target) => {
      let node = target instanceof Element ? target : null
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.scrollHeight > node.clientHeight + 2) {
          const style = window.getComputedStyle(node)
          if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollTop > 0) {
            return true
          }
        }
        node = node.parentElement
      }
      return false
    }

    // Get current section index based on scroll position
    const getCurrentSectionIndex = () => {
      const sections = getSections()
      if (!sections.length) return 0

      const scrollY = window.scrollY || document.documentElement.scrollTop
      let activeIdx = 0
      let minDiff = Infinity

      sections.forEach((sec, idx) => {
        const top = sec.offsetTop
        const diff = Math.abs(top - scrollY)
        if (diff < minDiff) {
          minDiff = diff
          activeIdx = idx
        }
      })

      return activeIdx
    }

    // Smoothly scroll to target section index
    const scrollToSection = (targetIndex) => {
      const sections = getSections()
      if (!sections.length || targetIndex < 0 || targetIndex >= sections.length) {
        return
      }

      if (targetIndex === 0) {
        glideToHeroTop()
        return
      }

      const targetEl = sections[targetIndex]
      if (targetEl) {
        isSnapping = true
        targetEl.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
        setTimeout(() => {
          isSnapping = false
        }, 400)
      }
    }

    // Intercept light upward wheel ticks when resting at About so CSS scroll-snap
    // does not yank the user back down to About across Hero's pin-spacer gap.
    const handleWheel = (e) => {
      if (document.body.style.overflow === 'hidden' || isSnapping || window.__headerNavigating) {
        return
      }
      if (window.matchMedia('(pointer: coarse)').matches || window.innerHeight < 540) return
      if (e.deltaY >= -4) return
      if (canInnerElementScrollUp(e.target)) return

      const aboutEl = document.getElementById('about')
      const aboutTop = aboutEl ? aboutEl.offsetTop : 0
      const scrollY = window.scrollY || document.documentElement.scrollTop

      if (aboutTop > 0 && Math.abs(scrollY - aboutTop) <= 48) {
        if (e.cancelable) e.preventDefault()
        glideToHeroTop()
      }
    }

    // ── 1. MAGNETIC AUTO-FIX TO NEAREST SECTION ─────────────────────────────
    // When the user stops scrolling slightly off a section boundary, settle cleanly.
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop
      const isScrollingUp = scrollY < lastScrollY
      lastScrollY = scrollY

      const aboutEl = document.getElementById('about')
      const aboutTop = aboutEl ? aboutEl.offsetTop : 0
      if (aboutTop > 0 && scrollY >= aboutTop - 8) {
        wasAtOrBelowAbout = true
      } else if (scrollY <= 8) {
        wasAtOrBelowAbout = false
      }

      // If modal drawer is open, header/AI is jumping, or already snapping, let scroll flow naturally
      if (
        document.body.style.overflow === 'hidden' ||
        isSnapping ||
        window.__headerNavigating
      ) {
        return
      }

      // Let native CSS scroll-snap handle touch inertia cleanly on phones/tablets;
      // use JS magnetic auto-fix only on fine-pointer desktop viewports
      if (window.matchMedia('(pointer: coarse)').matches || window.innerHeight < 540) return

      // Mid-gap recovery: prevent the viewport from ever stalling in Hero's pin-spacer gap
      if (!document.documentElement.classList.contains('hero-pinning') && aboutTop > 0) {
        if (wasAtOrBelowAbout && isScrollingUp && scrollY > 0 && scrollY < aboutTop - 24) {
          glideToHeroTop()
          return
        }
        if (!wasAtOrBelowAbout && !isScrollingUp && scrollY > 24 && scrollY < aboutTop - 24) {
          isSnapping = true
          clearTimeout(scrollTimeout)
          smoothGlideToY(aboutTop, {
            duration: 0.5,
            onComplete: () => {
              isSnapping = false
            },
          })
          return
        }
      }

      clearTimeout(scrollTimeout)
      scrollTimeout = setTimeout(() => {
        const sections = getSections()
        if (!sections.length) return

        const currentY = window.scrollY || document.documentElement.scrollTop

        // Do not snap while user is scrolling inside Hero's pinned descent sequence
        if (document.documentElement.classList.contains('hero-pinning')) {
          return
        }

        let closestSection = null
        let minDiff = Infinity

        sections.forEach((sec) => {
          const top = sec.offsetTop
          const diff = Math.abs(top - currentY)
          if (diff < minDiff) {
            minDiff = diff
            closestSection = sec
          }
        })

        // Only settle tiny drift (< 72px) so mid-scroll transitions are never yanked backward
        if (closestSection && minDiff > 4 && minDiff < 72) {
          isSnapping = true
          closestSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          })
          setTimeout(() => {
            isSnapping = false
          }, 350)
        }
      }, 220)
    }

    // ── 2. KEYBOARD NAVIGATION ───────────────────────────────────────────────
    const handleKeyDown = (e) => {
      if (document.body.style.overflow === 'hidden') return
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return

      const currentIndex = getCurrentSectionIndex()

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault()
        scrollToSection(currentIndex + 1)
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault()
        scrollToSection(currentIndex - 1)
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      clearTimeout(scrollTimeout)
      cancelSmoothGlide()
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])
}
