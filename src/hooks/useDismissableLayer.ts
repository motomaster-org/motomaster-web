'use client'

import { useEffect, useRef, type RefObject } from 'react'

export interface DismissableLayerItem {
  open: boolean
  ref: RefObject<HTMLElement | null>
  onDismiss: () => void
}

/**
 * Registers document `mousedown` (outside-click) and `keydown` (Escape) listeners
 * for one or more dismissable UI layers when any of them is open.
 */
export function useDismissableLayer(
  layers: DismissableLayerItem[],
  onEscapeExtra?: () => void
) {
  const layersRef = useRef(layers)
  layersRef.current = layers

  const escapeExtraRef = useRef(onEscapeExtra)
  escapeExtraRef.current = onEscapeExtra

  const anyOpen = layers.some((layer) => layer.open)

  useEffect(() => {
    if (!anyOpen) return

    function handleOutside(e: MouseEvent) {
      const target = e.target as Node
      for (const layer of layersRef.current) {
        if (layer.open && layer.ref.current && !layer.ref.current.contains(target)) {
          layer.onDismiss()
        }
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      for (const layer of layersRef.current) {
        if (layer.open) {
          layer.onDismiss()
        }
      }
      escapeExtraRef.current?.()
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [anyOpen])
}

