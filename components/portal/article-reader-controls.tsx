"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { Check, Copy, MessageCircle, Phone } from "lucide-react"
import { BookmarkButton } from "./bookmark-button"

export function ArticleReaderControls({
  postId,
  title,
  imageUrl,
  category,
  author,
  createdAt,
  canonicalUrl,
  children,
}: {
  postId: string
  title: string
  imageUrl?: string | null
  category?: string | null
  author?: string | null
  createdAt?: string | null
  canonicalUrl: string
  children: ReactNode
}) {
  const [fontSize, setFontSize] = useState(17)
  const [copyStatus, setCopyStatus] = useState("")
  const [shareUrl, setShareUrl] = useState(canonicalUrl)
  const encodedUrl = encodeURIComponent(shareUrl)
  const encodedText = encodeURIComponent(`${title} ${shareUrl}`)

  useEffect(() => {
    setShareUrl(window.location.href || canonicalUrl)
  }, [canonicalUrl])

  async function copyLink(message = "লিংক কপি হয়েছে") {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopyStatus(message)
    } catch {
      setCopyStatus("লিংক কপি করা যায়নি")
    }
  }

  async function shareToMessenger() {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url: window.location.href })
        setCopyStatus("")
        return
      }
      await copyLink("লিংক কপি হয়েছে—মেসেঞ্জারে শেয়ার করুন")
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      setCopyStatus("মেসেঞ্জারে শেয়ার করা যায়নি")
    }
  }

  return (
    <>
      {/* স্লিম সোশ্যাল শেয়ার ও ফন্ট সাইজ বার */}
      <div className="border-y border-[var(--theme-card-border)] py-2.5 my-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            {/* Facebook */}
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook-এ শেয়ার করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-[#1877f2] text-white shadow-2xs transition hover:opacity-90 active:scale-95"
            >
              <span className="font-sans text-xs sm:text-sm font-black leading-none" aria-hidden="true">f</span>
            </a>
            {/* Messenger */}
            <button
              type="button"
              onClick={shareToMessenger}
              aria-label="মেসেঞ্জারে শেয়ার করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-[#0084ff] text-white shadow-2xs transition hover:opacity-90 active:scale-95 cursor-pointer"
            >
              <MessageCircle className="size-3.5 sm:size-4" aria-hidden="true" />
            </button>
            {/* WhatsApp */}
            <a
              href={`https://api.whatsapp.com/send?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp-এ শেয়ার করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white shadow-2xs transition hover:opacity-90 active:scale-95"
            >
              <Phone className="size-3.5 sm:size-4" aria-hidden="true" />
            </a>
            {/* X / Twitter */}
            <a
              href={`https://twitter.com/intent/tweet?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X-এ শেয়ার করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-black text-white shadow-2xs transition hover:opacity-90 active:scale-95"
            >
              <span className="font-black text-[11px] sm:text-sm">X</span>
            </a>
            {/* LinkedIn */}
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn-এ শেয়ার করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-[#0a66c2] text-white shadow-2xs transition hover:opacity-90 active:scale-95"
            >
              <span className="font-sans text-[11px] sm:text-sm font-black leading-none" aria-hidden="true">in</span>
            </a>
            {/* Copy Link */}
            <button
              type="button"
              onClick={() => copyLink()}
              aria-label="সংবাদের লিংক কপি করুন"
              className="inline-flex size-7 sm:size-8.5 shrink-0 items-center justify-center rounded-full bg-[#106b3a] hover:bg-[#0d562e] text-white shadow-2xs transition active:scale-95 cursor-pointer"
            >
              {copyStatus === "লিংক কপি হয়েছে" ? (
                <Check className="size-3.5 sm:size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5 sm:size-4" aria-hidden="true" />
              )}
            </button>
            <BookmarkButton
              postId={postId}
              title={title}
              imageUrl={imageUrl}
              category={category}
              author={author}
              createdAt={createdAt}
              size="sm"
              className="!size-7 sm:!size-8.5 !rounded-full shrink-0"
            />
          </div>

          {/* অ- / অ+ বাটন */}
          <div className="flex shrink-0 items-center gap-1" aria-label="লেখার আকার">
            <button
              type="button"
              onClick={() => setFontSize((size) => Math.max(15, size - 1))}
              disabled={fontSize <= 15}
              className="inline-flex h-7 sm:h-8.5 items-center justify-center rounded border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-1.5 sm:px-2.5 text-[11px] sm:text-sm font-black text-[var(--theme-text-title)] transition hover:bg-[var(--theme-brand-soft)] disabled:opacity-40 cursor-pointer"
              aria-label="লেখা ছোট করুন"
            >
              অ-
            </button>
            <button
              type="button"
              onClick={() => setFontSize((size) => Math.min(24, size + 1))}
              disabled={fontSize >= 24}
              className="inline-flex h-7 sm:h-8.5 items-center justify-center rounded border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-1.5 sm:px-2.5 text-[11px] sm:text-sm font-black text-[var(--theme-text-title)] transition hover:bg-[var(--theme-brand-soft)] disabled:opacity-40 cursor-pointer"
              aria-label="লেখা বড় করুন"
            >
              অ+
            </button>
          </div>
        </div>

        {copyStatus && (
          <p className="text-xs text-[var(--theme-text-body)] font-bold animate-in fade-in" aria-live="polite">
            {copyStatus}
          </p>
        )}
      </div>

      <div
        className="article-reader-content"
        style={{ "--article-font-size": `${fontSize}px` } as CSSProperties}
      >
        {children}
      </div>
    </>
  )
}
