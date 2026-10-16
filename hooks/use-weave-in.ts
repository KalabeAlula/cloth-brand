'use client'

import { useCallback, useRef } from 'react'

/**
 * One IntersectionObserver for the whole page.
 *
 * A landing page carries 8-12 tibeb bands. Attaching an observer per band is
 * the obvious implementation and measurably wasteful on the low-end Androids
 * this site has to run on, so every element registers with a single shared
 * observer and is released the moment it has woven in.
 */

type WeaveTarget = HTMLElement & { dataset: DOMStringMap & { woven?: string } }

const pending = new WeakMap<WeaveTarget, true>()
let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver | null {
  if (observer) return observer
  // SSR and very old browsers: no observer, no animation. Bands render woven
  // because TibebBand defaults data-woven to "static" when JS never runs.
  if (typeof IntersectionObserver === 'undefined') return null

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target as WeaveTarget
        el.dataset.woven = 'true'
        observer?.unobserve(el)
        pending.delete(el)
      }
    },
    // Reveal slightly before the band is fully on screen so the sweep reads as
    // an arrival rather than a pop at the bottom edge.
    { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
  )

  return observer
}

/**
 * Returns a ref callback. While `enabled` is false the element is left at
 * `data-woven="static"` so a server render never shows a hidden band.
 */
export function useWeaveIn(enabled: boolean) {
  const obs = useRef<WeaveTarget | null>(null)

  return useCallback(
    (node: WeaveTarget | null) => {
      // Cleanup of a previous node keeps remounts from leaking registrations.
      if (obs.current && obs.current !== node) {
        getObserver()?.unobserve(obs.current)
        pending.delete(obs.current)
      }
      obs.current = node
      if (!node || !enabled) return

      node.dataset.woven = 'false'
      if (pending.has(node)) return
      pending.set(node, true)
      getObserver()?.observe(node)
    },
    [enabled],
  )
}
