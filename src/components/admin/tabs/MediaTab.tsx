'use client'

import { Photo } from '../../ProductVisuals'
import { useAdminTab } from '../AdminTabContext'

export function MediaTab() {
  const { mediaAssets, handleDeleteMediaAsset } = useAdminTab()

  return (
    <div className="space-y-4 border border-slate-200 bg-white p-5 sm:p-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-xl font-bold">Media Library ({mediaAssets.length})</h2>
        <p className="text-xs text-neutral-500">
          Uploaded product, brand, category, and banner assets.
        </p>
      </div>
      {mediaAssets.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500">No media assets uploaded yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {mediaAssets.map((asset) => (
            <div key={asset.id} className="space-y-2 border border-slate-200 bg-[#f8fafc] p-3">
              <div className="aspect-square overflow-hidden border border-slate-200 bg-white">
                <Photo src={asset.url} alt={asset.publicId} className="h-full w-full object-contain" />
              </div>
              <p className="truncate font-mono text-[11px] text-neutral-600">{asset.publicId}</p>
              <button
                type="button"
                onClick={() => handleDeleteMediaAsset(asset)}
                className="w-full border border-red-200 bg-white px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
              >
                Delete Image
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

