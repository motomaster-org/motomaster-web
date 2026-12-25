import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-white px-4 py-16 text-[#101b2a]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-bold tracking-[0.2em] text-[#1a56db] uppercase">
          404 · Page Not Found
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          The page or product you&apos;re looking for may have moved or no longer exists.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1a56db] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#101b2a]"
          >
            Back to Home
          </Link>
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-[#101b2a] transition-colors hover:bg-slate-50"
          >
            Browse Shop
          </Link>
        </div>
      </div>
    </main>
  )
}

