'use client'

import { useState } from 'react'
import { Eye, FileText, X } from 'lucide-react'
import RichGallery from './rich-gallery'
import type { GalleryItem } from './rich-gallery'
import { useLang } from '@/lib/i18n'

export default function NoticeMediaPreview({
  title,
  imageUrls,
  images,
  layout = 'stack',
  fileUrl,
  fileName,
  fileType,
  postDate,
}: {
  title: string
  imageUrls?: string[] | null
  images?: GalleryItem[]
  layout?: string
  fileUrl?: string | null
  fileName?: string | null
  fileType?: string | null
  postDate?: string | null
}) {
  const { pick } = useLang()
  const [showPdf, setShowPdf] = useState(false)

  const imageItems: GalleryItem[] = [...(images || [])]
  for (const url of imageUrls || []) {
    if (url && !imageItems.some((item) => item.url === url)) imageItems.push({ url })
  }
  const fileIsSafe = Boolean(fileUrl && /^https?:\/\//i.test(fileUrl))
  const fileIsImage = fileType?.toLowerCase().startsWith('image/') || false
  const isPdf = Boolean(
    fileType?.toLowerCase().includes('pdf') ||
      fileName?.toLowerCase().endsWith('.pdf') ||
      (fileUrl && /\.pdf(?:$|[?#])/i.test(fileUrl))
  )

  if (fileUrl && fileIsSafe && fileIsImage && !imageItems.some((item) => item.url === fileUrl)) {
    imageItems.push({ url: fileUrl, title })
  }

  if (imageItems.length === 0 && !(fileUrl && fileIsSafe && isPdf)) return null

  const viewerUrl =
    fileUrl && fileIsSafe
      ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`
      : ''

  return (
    <div className="space-y-4">
      {imageItems.length > 0 && (
        <RichGallery
          items={imageItems}
          layout={layout}
          postTitle={title}
          postDate={postDate}
        />
      )}
      {fileUrl && fileIsSafe && isPdf && (
        <div className="mx-5 overflow-hidden rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)]">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)]">
                <FileText className="size-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[var(--theme-text-title)]">
                  {title}
                </p>
                <p className="text-[10px] font-semibold text-[var(--theme-text-muted)]">
                  {pick('সংযুক্ত পিডিএফ বিজ্ঞপ্তি', 'Attached PDF Notice')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPdf((prev) => !prev)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--theme-brand)] hover:border-[var(--theme-brand)] transition cursor-pointer"
            >
              {showPdf ? (
                <>
                  <X className="size-3.5" />
                  <span>{pick('বন্ধ করুন', 'Hide')}</span>
                </>
              ) : (
                <>
                  <Eye className="size-3.5" />
                  <span>{pick('প্রিভিউ দেখুন', 'Preview')}</span>
                </>
              )}
            </button>
          </div>

          {showPdf && viewerUrl && (
            <div className="border-t border-[var(--theme-card-border)] bg-white">
              <iframe
                src={viewerUrl}
                title={`PDF preview: ${title}`}
                loading="lazy"
                className="block h-[380px] max-h-[65vh] w-full border-0 bg-white sm:h-[480px]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
