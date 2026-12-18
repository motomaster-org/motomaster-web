'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icons'

export function Drawer({
  title,
  side = 'right',
  autoFocusSelector = '#drawer-title',
  lockOuterScroll = false,
  children,
  close,
}: {
  title: string
  side?: 'left' | 'right'
  autoFocusSelector?: string
  lockOuterScroll?: boolean
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  const closeTimerRef = useRef<number | null>(null)

  function requestClose() {
    if (closing) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      close()
      return
    }
    setClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      close()
    }, 220)
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog?.open) dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>(autoFocusSelector)?.focus()
  }, [autoFocusSelector])

  return (
    <dialog
      ref={ref}
      aria-labelledby="drawer-title"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
      className={`fixed inset-y-0 m-0 h-dvh max-h-none w-[84vw] max-w-[340px] bg-white text-ink shadow-2xl backdrop:bg-black/50 sm:w-full sm:max-w-[440px] ${
        closing ? 'backdrop:animate-fade-out' : 'backdrop:animate-fade-in'
      } ${
        lockOuterScroll ? 'overflow-hidden' : 'drawer-scroll-y overflow-y-auto'
      } ${
        side === 'left'
          ? `right-auto left-0 border-r border-slate-200 ${closing ? 'animate-drawer-left-out' : 'animate-drawer-left'}`
          : `right-0 left-auto border-l border-slate-200 ${closing ? 'animate-drawer-right-out' : 'animate-drawer-right'}`
      }`}
    >
      <div className={lockOuterScroll ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-full flex-col'}>
        <div
          className={`sticky top-0 z-10 items-center gap-4 border-b border-neutral-200 bg-white px-5 py-3 sm:px-7 ${
            side === 'left' ? 'grid grid-cols-[44px_1fr_44px]' : 'flex justify-between'
          }`}
        >
          <h2
            id="drawer-title"
            tabIndex={-1}
            className={`font-display text-xl font-bold tracking-tight ${
              side === 'left' ? 'col-start-2 text-center' : ''
            }`}
          >
            {title}
          </h2>
          <button
            type="button"
            className="inline-flex size-11 shrink-0 items-center justify-center transition-colors hover:bg-neutral-100"
            aria-label="Close panel"
            onClick={requestClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

