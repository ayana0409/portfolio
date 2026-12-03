import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'

/**
 * use3DTilt Hook (Hardware-Accelerated 3D Perspective Card Tilt)
 *
 * Applies smooth, damped 3D rotateX/rotateY perspective tilt following
 * cursor coordinates on fine-pointer desktop devices.
 * Respects prefers-reduced-motion: reduce.
 */
export function use3DTilt({ maxTilt = 6, perspective = 1100 } = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isFinePointer = window.matchMedia('(pointer: fine)').matches
    if (prefersReducedMotion || !isFinePointer) return

    gsap.set(el, {
      transformPerspective: perspective,
      transformStyle: 'preserve-3d',
    })

    const rotateXTo = gsap.quickTo(el, 'rotationX', { duration: 0.45, ease: 'power3.out' })
    const rotateYTo = gsap.quickTo(el, 'rotationY', { duration: 0.45, ease: 'power3.out' })

    const handleMouseMove = (e) => {
      const rect = el.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width - 0.5
      const py = (e.clientY - rect.top) / rect.height - 0.5
      rotateYTo(px * maxTilt * 2)
      rotateXTo(-py * maxTilt * 2)
    }

    const handleMouseLeave = () => {
      rotateXTo(0)
      rotateYTo(0)
    }

    el.addEventListener('mousemove', handleMouseMove, { passive: true })
    el.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      el.removeEventListener('mousemove', handleMouseMove)
      el.removeEventListener('mouseleave', handleMouseLeave)
      gsap.set(el, { clearProps: 'transform' })
    }
  }, [maxTilt, perspective])

  return ref
}
