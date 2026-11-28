import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * useGSAPFadeUp Hook
 *
 * Calm, fail-safe editorial entrance animation:
 * - Content remains visible by default if scripting or ScrollTrigger is unavailable
 * - Respects prefers-reduced-motion: reduce (skips all motion)
 * - Animates only opacity and transform (y) for 60fps compositing
 */
export function useGSAPFadeUp({
  delay = 0.05,
  duration = 0.65,
  stagger = 0.1,
  yOffset = 18,
} = {}) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const targets = containerRef.current.querySelectorAll('[data-animate]')
      if (!targets.length) return

      gsap.from(targets, {
        opacity: 0,
        y: yOffset,
        duration,
        delay,
        stagger,
        ease: 'power3.out',
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 86%',
          toggleActions: 'play none none none',
        },
      })
    }, containerRef)

    return () => ctx.revert()
  }, [delay, duration, stagger, yOffset])

  return containerRef
}
