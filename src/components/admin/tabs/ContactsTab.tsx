'use client'

import { useMemo, useState } from 'react'
import type { ContactStatus } from '@/types/store'
import { useAdminTab } from '../AdminTabContext'

function buildWhatsAppHref(phone: string, name: string, subject: string): string | null {
  let digits = phone.replace(/\D/g, '')
  if (!digits) return null
  if (digits.length === 10) {
    digits = `91${digits}`
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`
  }
  if (digits.length < 10) return null
  const text = `Hi ${name}, thank you for contacting Moto Master Car Care regarding "${subject || 'your inquiry'}".`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function ContactsTab() {
  const { contacts, handleUpdateContactStatus, handleDeleteContact } = useAdminTab()
  const [statusFilter, setStatusFilter] = useState<'all' | ContactStatus>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return contacts.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      )
    })
  }, [contacts, statusFilter, query])

  const counts = useMemo(
    () => ({
      all: contacts.length,
      new: contacts.filter((c) => c.status === 'new').length,
      read: contacts.filter((c) => c.status === 'read').length,
      resolved: contacts.filter((c) => c.status === 'resolved').length,
    }),
    [contacts]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-5">
        <div>
          <h2 className="font-display text-xl font-bold">
            Contact Messages ({contacts.length})
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Inquiries submitted from the storefront Contact Us page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, subject..."
            className="min-h-9 w-56 border border-slate-300 px-3 text-xs outline-none focus:border-brand"
          />
          {(['all', 'new', 'read', 'resolved'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`min-h-9 border px-3 text-xs font-bold uppercase transition-colors ${
                statusFilter === s
                  ? 'border-brand bg-brand text-white'
                  : 'border-slate-300 bg-white text-neutral-700 hover:border-brand'
              }`}
            >
              {s} ({counts[s]})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-slate-200 bg-white p-8 text-center text-sm text-neutral-600">
          No contact messages found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-ink">
                      {item.subject || 'General Inquiry'}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold uppercase ${
                        item.status === 'new'
                          ? 'bg-brand/10 text-brand'
                          : item.status === 'read'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600">
                    From <strong className="text-ink">{item.name}</strong> ·{' '}
                    <a
                      href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
                      className="font-semibold text-brand hover:underline"
                    >
                      {item.email}
                    </a>
                    {item.phone ? ` · ${item.phone}` : ''} ·{' '}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const waHref = buildWhatsAppHref(
                      item.phone,
                      item.name,
                      item.subject || 'General Inquiry'
                    )
                    if (!waHref) return null
                    return (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        </svg>
                        WhatsApp
                      </a>
                    )
                  })()}
                  {item.status !== 'read' && (
                    <button
                      type="button"
                      onClick={() => void handleUpdateContactStatus(item.id, 'read')}
                      className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-brand"
                    >
                      Mark Read
                    </button>
                  )}
                  {item.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => void handleUpdateContactStatus(item.id, 'resolved')}
                      className="border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Mark Resolved
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteContact(item.id)}
                    className="border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line border-t border-slate-100 pt-3 text-sm leading-relaxed text-neutral-700">
                {item.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

