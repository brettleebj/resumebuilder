import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigateToBuilder } from '../shared/useNavigateToBuilder.js'
import '../styles/landing.css'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const update = () => setReduced(!!mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])
  return reduced
}

function useCountUp({ target, startWhenVisible = false, durationMs = 900 }) {
  const reduced = usePrefersReducedMotion()
  const [value, setValue] = useState(0)
  const [visible, setVisible] = useState(false)

  const ref = useRef(null)

  useEffect(() => {
    if (!startWhenVisible) {
      setValue(target)
      return
    }
    const el = ref.current
    if (!el) return

    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setVisible(true)
        }
      },
      { threshold: 0.25 },
    )

    obs.observe(el)
    return () => obs.disconnect()
  }, [startWhenVisible, target])

  useEffect(() => {
    if (!visible && startWhenVisible) return
    if (reduced) {
      setValue(target)
      return
    }

    const start = performance.now()
    const from = 0
    const to = target

    let raf = 0
    const tick = (now) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(from + (to - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [durationMs, reduced, startWhenVisible, target, visible])

  return { ref, value }
}

export default function Landing() {
  const navigateToBuilder = useNavigateToBuilder()
  const [isExiting, setIsExiting] = useState(false)

  const reduced = usePrefersReducedMotion()

  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 })
  useEffect(() => {
    if (reduced) return
    const onMove = (e) => {
      const x = e.clientX / window.innerWidth
      const y = e.clientY / window.innerHeight
      setMouse({ x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) })
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [reduced])

  const onStart = () => {
    setIsExiting(true)
    window.setTimeout(() => {
      navigateToBuilder()
    }, 800)
  }

  const c1 = useCountUp({ target: 3, startWhenVisible: true, durationMs: 900 })
  const c2 = useCountUp({ target: 100, startWhenVisible: true, durationMs: 950 })
  const c3 = useCountUp({ target: 100, startWhenVisible: true, durationMs: 950 })
  const c4 = useCountUp({ target: 100, startWhenVisible: true, durationMs: 850 })
  const c5 = useCountUp({ target: 100, startWhenVisible: true, durationMs: 860 })
  const c6 = useCountUp({ target: 100, startWhenVisible: true, durationMs: 860 })

  const topBanner = (
    <motion.div
      className="lc-topbanner"
      initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: -18 }}
      animate={reduced ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
    >
      <div className="lc-topbanner-inner">
        <span className="lc-topbanner-emoji" aria-hidden="true">
          🚀
        </span>
        <span className="lc-topbanner-title">AI-Powered Resume Builder</span>
        <span className="lc-topbanner-divider" aria-hidden="true" />
        <span className="lc-topbanner-sub">Trusted by students and professionals</span>
      </div>
      <div className="lc-topbanner-shimmer" aria-hidden="true" />
    </motion.div>
  )

  return (
    <div className="lc-root" data-exiting={isExiting ? 'true' : 'false'}>
      <div className="lc-shell">
        <AnimatePresence mode="wait">
          {!isExiting ? (
            <motion.div
              className="lc-entrance-layer"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              <header className="lc-topbar" aria-label="Digital Heroes">
                <div className="lc-brand">
                  <span className="lc-brand-mark" aria-hidden="true" />
                  <div className="lc-brand-text">
                    <div className="lc-brand-title">Digital Heroes</div>
                    <div className="lc-brand-sub">Resume Builder</div>
                  </div>
                </div>

                <div className="lc-topbar-link" aria-hidden="true">
                  Built for Digital Heroes
                </div>
              </header>

              {topBanner}

              <section className="lc-hero">
                <div className="lc-hero-left">
                  <motion.div
                    className="lc-badge"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                  >
                    Trusted by students &amp; professionals
                  </motion.div>

                  <motion.h1
                    className="lc-hero-title"
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.04 }}
                  >
                    Build ATS-Friendly Resumes in Minutes
                    <br />
                    <span className="lc-title-highlight">That Get More Interviews</span>
                  </motion.h1>

                  <motion.p
                    className="lc-hero-sub"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.09 }}
                  >
                    Build professional resumes with real-time preview, smart formatting, and instant PDF export.
                    <br />
                    Designed for modern hiring standards.
                  </motion.p>

                  <div className="lc-hero-actions">
                    <motion.button
                      className="lc-btn lc-btn-primary lc-btn-start"
                      type="button"
                      onClick={onStart}
                      aria-label="Start building resume"
                      initial={{ opacity: 0, y: 22 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.16 }}
                    >
                      <span>Start Building Resume</span>
                      <span className="lc-btn-arrow" aria-hidden="true">
                        →
                      </span>
                    </motion.button>

                    <motion.button
                      className="lc-btn lc-btn-secondary"
                      type="button"
                      onClick={() => {
                        document.getElementById('lc-features')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                      initial={{ opacity: 0, y: 22 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.22 }}
                    >
                      Explore Features
                    </motion.button>
                  </div>

                  <div className="lc-checks">
                    <div className="lc-check">
                      <span className="lc-check-icon" aria-hidden="true">
                        ✓
                      </span>
                      Multiple Templates
                    </div>
                    <div className="lc-check">
                      <span className="lc-check-icon" aria-hidden="true">
                        ✓
                      </span>
                      ATS Score Checker
                    </div>
                    <div className="lc-check">
                      <span className="lc-check-icon" aria-hidden="true">
                        ✓
                      </span>
                      AI Improvements
                    </div>
                    <div className="lc-check">
                      <span className="lc-check-icon" aria-hidden="true">
                        ✓
                      </span>
                      PDF Export
                    </div>
                  </div>
                </div>

                <div className="lc-hero-right" aria-hidden="true">
                  <motion.div
                    className="lc-mock-wrap"
                    style={{
                      ['--mx']: mouse.x,
                      ['--my']: mouse.y,
                    }}
                    initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
                    animate={reduced ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.06 }}
                  >
                    <div className="lc-mock-floating-bg" />
                    <div className="lc-ats-badge-float">
                      <div className="lc-ats-badge-title">ATS</div>
                      <div className="lc-ats-badge-sub">Optimized</div>
                    </div>

                    <div className="lc-a4-glass lc-mock-float">
                      <div className="lc-a4-glass-glow" />
                      <div className="lc-a4-header">
                        <div className="lc-a4-pill lc-a4-pill-accent">Real-time</div>
                        <div className="lc-a4-pill">PDF Export</div>
                      </div>

                      <div className="lc-a4-body">
                        <div className="lc-a4-line lc-a4-line-hero" />
                        <div className="lc-a4-line lc-a4-line-mid" />
                        <div className="lc-a4-line lc-a4-line-mid2" />
                        <div className="lc-a4-divider" />

                        <div className="lc-a4-grid">
                          <div className="lc-a4-tag lc-a4-tag-accent" />
                          <div className="lc-a4-tag" />
                          <div className="lc-a4-tag" />
                        </div>
                        <div className="lc-a4-block" />
                        <div className="lc-a4-block lc-a4-block-2" />
                      </div>
                    </div>

                    <div className="lc-mock-corner">
                      <div className="lc-mock-corner-inner" />
                    </div>
                  </motion.div>
                </div>

                {/* Floating particles / subtle parallax */}
                <div className="lc-particles" aria-hidden="true">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <span
                      key={i}
                      className="lc-particle"
                    style={{
                      ['--i']: i,
                      ['--dx']: (Math.sin(i * 1.8) * 1.0).toFixed(3),
                      ['--dy']: (Math.cos(i * 1.2) * 1.0).toFixed(3),
                    }}
                    />
                  ))}
                </div>
              </section>

              <section id="lc-features" className="lc-feature-strip" aria-label="Feature highlights">
                <div className="lc-feature-strip-inner">
                  <div className="lc-marquee">
                    <div className="lc-marquee-track">
                      {['ATS Optimized', 'Real-Time Preview', 'Auto Save', 'PDF Export', 'Professional Templates'].map((t, idx) => (
                        <span key={t + idx} className="lc-marquee-item">
                          {t}
                        </span>
                      ))}
                      <span className="lc-marquee-spacer" aria-hidden="true">
                        •
                      </span>
                      {['ATS Optimized', 'Real-Time Preview', 'Auto Save', 'PDF Export', 'Professional Templates'].map((t, idx) => (
                        <span key={t + idx + '-2'} className="lc-marquee-item">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="lc-stats" aria-label="Stats">
                <div className="lc-stats-grid">
                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c1.ref}>
                      {c1.value}
                      <span className="lc-stat-suffix"></span>
                    </div>
                    <div className="lc-stat-label">Templates</div>
                  </div>

                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c2.ref}>
                      {c2.value}
                      <span className="lc-stat-suffix">%</span>
                    </div>
                    <div className="lc-stat-label">Real-Time Editing</div>
                  </div>

                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c3.ref}>
                      {c3.value}
                      <span className="lc-stat-suffix">%</span>
                    </div>
                    <div className="lc-stat-label">ATS Ready</div>
                  </div>

                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c4.ref}>
                      {c4.value}
                      <span className="lc-stat-suffix">%</span>
                    </div>
                    <div className="lc-stat-label">100% Browser</div>
                  </div>

                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c5.ref}>
                      {c5.value}
                      <span className="lc-stat-suffix">%</span>
                    </div>
                    <div className="lc-stat-label">Instant Export</div>
                  </div>

                  <div className="lc-stat">
                    <div className="lc-stat-value" ref={c6.ref}>
                      {c6.value}
                      <span className="lc-stat-suffix">%</span>
                    </div>
                    <div className="lc-stat-label">Auto Save</div>
                  </div>
                </div>
              </section>

              <footer className="lc-footer">
                <div className="lc-footer-card">
                  <div className="lc-footer-title">Built for Digital Heroes</div>
                  <div className="lc-footer-grid">
                    <div className="lc-footer-subtitle">Professional Resume Builder</div>
                    <div className="lc-footer-developer">
                      Designed &amp; Developed by <span className="lc-footer-devname">Jonathan Brettlee</span>
                    </div>
                  </div>
                </div>
              </footer>
            </motion.div>
          ) : (
            <motion.div
              className="lc-wait"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Exit / wow transition helper layer */}
      <div className="lc-wow-layer" aria-hidden="true" data-exiting={isExiting ? 'true' : 'false'}>
        <div className="lc-wow-mock" />
      </div>
    </div>
  )
}
