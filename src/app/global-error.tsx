'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-white px-4 py-16 font-sans text-[#101b2a] antialiased">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-bold tracking-[0.2em] text-[#1a56db] uppercase">
            Moto Master Car Care
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">
            Application Error
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {error.message || 'A critical error occurred. Please try again.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1a56db] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#101b2a]"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}

