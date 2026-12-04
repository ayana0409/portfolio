import React, { useEffect, useId, useRef } from 'react'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(MotionPathPlugin)

/**
 * OrbitalTrajectory Component (SpaceX Launch Telemetry SVG Animation)
 *
 * Built per .skills/svg-animation, .skills/gsap-web & .skills/accessible-animation:
 * - Normalized pathLength="1" stroke draw-on triggered when entering viewport
 * - GSAP MotionPathPlugin gliding a luminous spacecraft beacon along the trajectory
 * - Supports `inverted` (top-anchored mirrored orbit) and `daylight` (bright sunlit palette)
 * - Uses unique per-instance SVG gradient IDs via React useId()
 */
export default function OrbitalTrajectory({ inverted = false, daylight = false }) {
  const uid = useId().replace(/:/g, '')
  const primaryGradId = `orbit-arc-primary-${uid}`
  const secondaryGradId = `orbit-arc-secondary-${uid}`
  const haloGradId = `beacon-halo-${uid}`

  const containerRef = useRef(null)
  const primaryArcRef = useRef(null)
  const secondaryArcRef = useRef(null)
  const beaconRef = useRef(null)
  const nodesRef = useRef(null)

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
        const primaryArc = primaryArcRef.current
        const secondaryArc = secondaryArcRef.current
        const beacon = beaconRef.current
        const nodeDots = nodesRef.current?.children
          ? Array.from(nodesRef.current.children)
          : []

        if (!motionOK) {
          gsap.set([primaryArc, secondaryArc], { strokeDashoffset: 0, opacity: 1 })
          gsap.set(nodeDots, { opacity: 0.75 })
          if (beacon) gsap.set(beacon, { opacity: 0 })
          return
        }

        // 1. Stroke draw-on timeline (plays when section enters view; reverses direction when inverted)
        const initialOffset = inverted ? -1 : 1
        gsap.set([primaryArc, secondaryArc], { strokeDashoffset: initialOffset })
        gsap.set(nodeDots, { opacity: 0, scale: 0.5, transformOrigin: 'center' })
        gsap.set(beacon, { opacity: 0 })

        const introTl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })

        introTl
          .to(primaryArc, {
            strokeDashoffset: 0,
            duration: 1.8,
            ease: 'power2.inOut',
          })
          .to(
            secondaryArc,
            {
              strokeDashoffset: 0,
              duration: 1.6,
              ease: 'power2.inOut',
            },
            '-=1.35'
          )
          .to(
            nodeDots,
            {
              opacity: 0.85,
              scale: 1,
              stagger: 0.14,
              duration: 0.45,
            },
            '-=0.8'
          )
          .to(beacon, { opacity: 1, duration: 0.5 }, '-=0.5')

        // 2. Continuous GSAP MotionPath glide along the primary orbital trajectory
        // Hero flies left -> right (0 -> 1); inverted Contact returns right -> left (1 -> 0)
        const orbitTween = gsap.to(beacon, {
          duration: 14,
          repeat: -1,
          ease: 'none',
          paused: true,
          motionPath: {
            path: primaryArc,
            align: primaryArc,
            alignOrigin: [0.5, 0.5],
            autoRotate: true,
            start: inverted ? 1 : 0,
            end: inverted ? 0 : 1,
          },
        })

        let hasEntered = false
        let isVisibleOnScreen = false

        const syncPlayback = () => {
          if (document.hidden || !isVisibleOnScreen) {
            orbitTween.pause()
          } else {
            if (!hasEntered) {
              hasEntered = true
              introTl.play()
            }
            orbitTween.resume()
          }
        }

        const io = new IntersectionObserver(
          ([entry]) => {
            isVisibleOnScreen = entry.isIntersecting
            syncPlayback()
          },
          { threshold: 0.15 }
        )
        io.observe(root)

        document.addEventListener('visibilitychange', syncPlayback)

        return () => {
          io.disconnect()
          document.removeEventListener('visibilitychange', syncPlayback)
          introTl.kill()
          orbitTween.kill()
        }
      }
    )

    return () => mm.revert()
  }, [inverted])

  const primaryMidColor = daylight ? '#ffffff' : '#e0f2fe'
  const primaryEdgeColor = daylight ? '#bae6fd' : '#38bdf8'
  const primaryMidOpacity = daylight ? '0.9' : '0.72'
  const primaryEdgeOpacity = daylight ? '0.62' : '0.45'

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="orbital-trajectory-diagram absolute inset-0 w-full h-full pointer-events-none overflow-hidden"
      style={{
        transform: inverted ? 'scaleY(-1)' : 'none',
      }}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full"
        role="presentation"
      >
        <defs>
          <linearGradient id={primaryGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={primaryEdgeColor} stopOpacity="0" />
            <stop offset="22%" stopColor={primaryEdgeColor} stopOpacity={primaryEdgeOpacity} />
            <stop offset="50%" stopColor={primaryMidColor} stopOpacity={primaryMidOpacity} />
            <stop offset="78%" stopColor={primaryEdgeColor} stopOpacity={primaryEdgeOpacity} />
            <stop offset="100%" stopColor={primaryEdgeColor} stopOpacity="0" />
          </linearGradient>

          <linearGradient id={secondaryGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f4f7fb" stopOpacity="0" />
            <stop offset="30%" stopColor={daylight ? '#e0f2fe' : '#94a3b8'} stopOpacity={daylight ? '0.35' : '0.22'} />
            <stop offset="70%" stopColor={daylight ? '#e0f2fe' : '#94a3b8'} stopOpacity={daylight ? '0.35' : '0.22'} />
            <stop offset="100%" stopColor="#f4f7fb" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={haloGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="35%" stopColor={daylight ? '#7dd3fc' : '#38bdf8'} stopOpacity="0.65" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Primary Orbital Flight Trajectory Arc */}
        <path
          ref={primaryArcRef}
          d="M -60 810 Q 720 490 1500 810"
          fill="none"
          stroke={`url(#${primaryGradId})`}
          strokeWidth={daylight ? '1.45' : '1.25'}
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset="1"
        />

        {/* Secondary Telemetry Arc */}
        <path
          ref={secondaryArcRef}
          d="M 80 860 Q 720 570 1360 860"
          fill="none"
          stroke={`url(#${secondaryGradId})`}
          strokeWidth="0.9"
          strokeDasharray="1"
          strokeDashoffset="1"
          pathLength="1"
        />

        {/* Staging Nodes along the Orbital Arc */}
        <g ref={nodesRef}>
          <circle cx="340" cy="696" r="2.2" fill={daylight ? '#e0f2fe' : '#38bdf8'} />
          <circle cx="720" cy="650" r="2.8" fill="#ffffff" />
          <circle cx="1100" cy="696" r="2.2" fill={daylight ? '#e0f2fe' : '#38bdf8'} />
        </g>

        {/* Orbiting Spacecraft / Telemetry Beacon */}
        <g ref={beaconRef}>
          <circle cx="0" cy="0" r="15" fill={`url(#${haloGradId})`} />
          <line
            x1="-20"
            y1="0"
            x2="0"
            y2="0"
            stroke={daylight ? '#ffffff' : '#38bdf8'}
            strokeWidth="1.3"
            strokeOpacity="0.75"
          />
          <circle cx="0" cy="0" r="2.8" fill="#ffffff" />
        </g>
      </svg>
    </div>
  )
}
