import { useEffect } from 'react'
import gsap from 'gsap'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Runs GSAP animations scoped to a container ref with automatic React cleanup
 * and reduced-motion accessibility support.
 */
export function useGsapScope(ref, setup, deps = []) {
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => setup(gsap, ref.current), ref)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/**
 * Standard reveal helper for KPI cards, horizontal bars, and vertical bars.
 * Uses GPU transforms (scaleX/scaleY/translateY) to avoid layout reflows.
 */
export function useGsapDashboardMotion(ref, deps = []) {
  useGsapScope(ref, () => {
    const cards = ref.current.querySelectorAll('[data-gsap="card"]')
    if (cards.length) {
      gsap.fromTo(
        cards,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' },
      )
    }

    const hBars = ref.current.querySelectorAll('[data-gsap="bar-x"]')
    if (hBars.length) {
      gsap.fromTo(
        hBars,
        { scaleX: 0, transformOrigin: 'left center' },
        { scaleX: 1, duration: 0.55, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' },
      )
    }

    const vBars = ref.current.querySelectorAll('[data-gsap="bar-y"]')
    if (vBars.length) {
      gsap.fromTo(
        vBars,
        { scaleY: 0, transformOrigin: 'bottom center' },
        { scaleY: 1, duration: 0.5, stagger: 0.015, ease: 'power2.out', clearProps: 'transform' },
      )
    }
  }, deps)
}
