import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * useGSAPFadeUp Hook (SpaceX HUD Lock-On Choreography via gsap.matchMedia)
 *
 * Applies the crisp, mechanical appearance style of SpaceX broadcast HUDs
 * directly to real Portfolio elements (zero fake telemetry copy):
 * - Headings wipe cleanly into view with clip-path + decisive power4.out settle
 * - Hairline dividers draw crisply left-to-right (scaleX: 0 -> 1)
 * - Content blocks lock in with subtle 3D pitch & tight stagger
 * - Tiered reduced-motion fallback (160ms opacity fade) via gsap.matchMedia()
 */
export function useGSAPFadeUp({
  delay = 0.04,
  duration = 0.68,
  stagger = 0.075,
  yOffset = 22,
} = {}) {
  const containerRef = useRef(null)

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const mm = gsap.matchMedia(root)

    mm.add(
      {
        motionOK: '(prefers-reduced-motion: no-preference)',
        motionReduce: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { motionOK } = context.conditions
        const targets = root.querySelectorAll('[data-animate]')
        const headings = root.querySelectorAll('h2')
        if (!targets.length) return

        if (motionOK) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: 'top 42%',
              end: 'bottom 20%',
              toggleActions: 'restart none none none',
            },
          })

          // 1. Crisp HUD clip-wipe on section heading
          if (headings.length) {
            tl.fromTo(
              headings,
              {
                clipPath: 'inset(0 100% 0 0)',
                x: -14,
              },
              {
                clipPath: 'inset(0 0% 0 0)',
                x: 0,
                duration: 0.62,
                ease: 'power4.out',
                clearProps: 'clipPath,transform',
              },
              delay
            )
          }

          // 2. Decisive aerospace lock-on for content blocks
          tl.fromTo(
            targets,
            {
              opacity: 0,
              y: yOffset,
              rotationX: 5,
              transformPerspective: 1200,
              transformOrigin: 'center top',
            },
            {
              opacity: 1,
              y: 0,
              rotationX: 0,
              duration,
              stagger,
              ease: 'power3.out',
              clearProps: 'transform',
            },
            delay
          )
        } else {
          // Tier 2 reduced-motion: gentle opacity-only fade
          gsap.fromTo(
            targets,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.16,
              stagger: 0.04,
              ease: 'power1.out',
              scrollTrigger: {
                trigger: root,
                start: 'top 85%',
                toggleActions: 'play none none none',
              },
            }
          )
        }
      }
    )

    return () => mm.revert()
  }, [delay, duration, stagger, yOffset])

  return containerRef
}
