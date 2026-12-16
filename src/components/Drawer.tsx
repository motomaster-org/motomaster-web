'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icons'

export function Drawer({
  title,
  side = 'right',
  autoFocusSelector = '#drawer-title',
  children,
  close,
}: {
  title: string
  side?: 'left' | 'right'
  autoFocusSelector?: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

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
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className={`fixed inset-y-0 m-0 h-dvh max-h-none w-[84vw] max-w-[340px] overflow-y-auto bg-white text-ink shadow-2xl backdrop:bg-black/50 backdrop:animate-fade-in sm:w-full sm:max-w-[440px] ${
        side === 'left'
          ? 'right-auto left-0 border-r border-slate-200 animate-drawer-left'
          : 'right-0 left-auto border-l border-slate-200 animate-drawer-right'
      }`}
    >
      <div className="flex min-h-full flex-col">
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
            onClick={close}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

