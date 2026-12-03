import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const MISSION_STAGES = [
  { id: 'hero', code: '00', vi: 'Khởi hành', en: 'Liftoff' },
  { id: 'about', code: '01', vi: 'Tổng quan', en: 'Brief' },
  { id: 'skills', code: '02', vi: 'Hệ thống', en: 'Systems' },
  { id: 'experience', code: '03', vi: 'Quỹ đạo', en: 'Orbit' },
  { id: 'projects', code: '04', vi: 'Tải trọng', en: 'Payload' },
  { id: 'contact', code: '05', vi: 'Hạ cánh', en: 'Landing' },
]

/**
 * Formats elapsed seconds into SpaceX mission clock format: T+ 00:00:00
 */
function formatMissionClock(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
  return `T+ ${pad(hrs)}:${pad(mins)}:${pad(secs)}`
}

/**
 * SpaceXLaunchHUD Component (Live Launch Broadcast Telemetry Bar)
 *
 * Authentic SpaceX launch webcast bottom HUD (desktop lg+ only):
 * - Left: Live T+ mission elapsed timer & scroll-driven orbital altitude (0 -> 408 km -> 0)
 * - Center: Interactive 6-stage mission timeline synced to scroll position with GPU scaleX fill
 * - Automatically hides when any drawer/modal is open via body[data-modal-open="true"]
 * - Respects prefers-reduced-motion: reduce (pauses timer/animations, keeps static navigation)
 */
export default function SpaceXLaunchHUD() {
  const { i18n } = useTranslation('portfolio')
  const currentLang = i18n.language === 'en' ? 'en' : 'vi'

  const [activeIdx, setActiveIdx] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [altitudeKm, setAltitudeKm] = useState(0)
  const progressLineRef = useRef(null)

  // Live T+ mission elapsed clock (pauses when tab hidden or reduced-motion active)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const timer = setInterval(() => {
      if (!document.hidden) {
        setElapsedSec((prev) => prev + 1)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Sync HUD timeline progress, active stage, and parabolic orbital altitude to scroll
  useEffect(() => {
    let rafId = null

    const updateTelemetry = () => {
      const doc = document.documentElement
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight)
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable))

      // GPU-composited timeline fill
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleX(${ratio})`
      }

      // Parabolic orbital altitude profile: Liftoff (0 km) -> Apogee (408 km) -> Daylight Landing (12 km)
      const alt = Math.round(Math.sin(ratio * Math.PI) * 408)
      setAltitudeKm(alt)

      // Determine active stage index from nearest section
      const idx = Math.min(
        MISSION_STAGES.length - 1,
        Math.max(0, Math.round(ratio * (MISSION_STAGES.length - 1)))
      )
      setActiveIdx(idx)
      rafId = null
    }

    const handleScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateTelemetry)
      }
    }

    updateTelemetry()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  const handleStageJump = (id) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <aside
      aria-label="Mission telemetry navigation"
      className="spacex-hud hidden lg:flex fixed left-0 right-0 pointer-events-none items-center justify-between py-2"
      style={{
        top: 'var(--header-height)',
        zIndex: 'var(--z-nav)',
        paddingInline: 'var(--gutter-x)',
      }}
    >
      {/* Left: Live T+ Mission Elapsed Clock */}
      <div
        className="pointer-events-auto flex items-center gap-3 px-3 py-1 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-plate)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <span className="text-[11px] font-sans" style={{ color: 'var(--ink-muted)' }}>
          {currentLang === 'vi' ? 'Thời gian bay' : 'Mission'}
        </span>
        <span
          className="text-xs font-mono font-medium tabular-nums"
          style={{ color: 'var(--ink-primary)' }}
        >
          {formatMissionClock(elapsedSec)}
        </span>
      </div>

      {/* Center: Interactive SpaceX Launch Stage Timeline */}
      <nav
        aria-label="Mission stages"
        className="pointer-events-auto relative flex items-center gap-6 px-5 py-1.5 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-plate)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        {/* Continuous Hairline Track + GPU ScaleX Active Fill */}
        <div
          aria-hidden="true"
          className="absolute left-7 right-7 top-[11px] h-px"
          style={{ backgroundColor: 'var(--border-hairline)' }}
        >
          <div
            ref={progressLineRef}
            className="h-full w-full origin-left"
            style={{
              backgroundColor: 'var(--accent-limb)',
              transform: 'scaleX(0)',
            }}
          />
        </div>

        {MISSION_STAGES.map((stage, idx) => {
          const isCurrent = idx === activeIdx
          const isPassed = idx <= activeIdx

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => handleStageJump(stage.id)}
              className="group relative z-10 flex flex-col items-center gap-1 cursor-pointer"
              aria-current={isCurrent ? 'step' : undefined}
            >
              {/* Stage Node Diamond */}
              <span
                className="w-2 h-2 transition-transform duration-200"
                style={{
                  backgroundColor: isPassed ? 'var(--accent-limb)' : 'var(--bg-canvas)',
                  border: isPassed
                    ? '1px solid var(--accent-limb)'
                    : '1px solid var(--border-strong)',
                  transform: isCurrent ? 'rotate(45deg) scale(1.25)' : 'rotate(45deg) scale(1)',
                }}
              />
              <span
                className="text-[11px] font-sans transition-colors duration-200 whitespace-nowrap"
                style={{
                  color: isCurrent
                    ? 'var(--ink-primary)'
                    : isPassed
                      ? 'var(--ink-secondary)'
                      : 'var(--ink-muted)',
                }}
              >
                {stage[currentLang]}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Right: Live Scroll-Driven Orbital Altitude Readout */}
      <div
        className="pointer-events-auto flex items-center gap-3 px-3 py-1 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-plate)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <span className="text-[11px] font-sans" style={{ color: 'var(--ink-muted)' }}>
          {currentLang === 'vi' ? 'Độ cao' : 'Altitude'}
        </span>
        <span
          className="text-xs font-mono font-medium tabular-nums"
          style={{ color: 'var(--accent-limb)' }}
        >
          {String(altitudeKm).padStart(3, '0')}{' '}
          <span className="font-sans" style={{ color: 'var(--ink-secondary)' }}>
            km
          </span>
        </span>
      </div>
    </aside>
  )
}
