// components/portal/article-reader-controls.tsx
"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { Check, MessageCircle, Phone, Share2 } from "lucide-react"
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
      {/* কালবেলা স্টাইল সোশ্যাল শেয়ার ও ফন্ট সাইজ বার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--theme-card-border)] py-2.5 my-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {/* Facebook */}
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook-এ শেয়ার করুন"
            className="inline-flex size-8.5 items-center justify-center rounded-full bg-[#1877f2] text-white shadow-xs transition hover:opacity-90 active:scale-95"
          >
            <span className="font-sans text-base font-bold leading-none" aria-hidden="true">f</span>
          </a>
          {/* Messenger */}
          <button
            type="button"
            onClick={shareToMessenger}
            aria-label="মেসেঞ্জারে শেয়ার করুন"
            className="inline-flex size-8.5 items-center justify-center rounded-full bg-[#0084ff] text-white shadow-xs transition hover:opacity-90 active:scale-95 cursor-pointer"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
          </button>
          {/* WhatsApp */}
          <a
            href={`https://api.whatsapp.com/send?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp-এ শেয়ার করুন"
            className="inline-flex size-8.5 items-center justify-center rounded-full bg-[#25d366] text-white shadow-xs transition hover:opacity-90 active:scale-95"
          >
            <Phone className="size-4" aria-hidden="true" />
          </a>
          {/* X / Twitter */}
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X-এ শেয়ার করুন"
            className="inline-flex size-8.5 items-center justify-center rounded-full bg-black text-white shadow-xs transition hover:opacity-90 active:scale-95"
          >
            <span className="font-bold text-xs">X</span>
          </a>
          {/* Copy Link */}
          <button
            type="button"
            onClick={() => copyLink()}
            aria-label="সংবাদের লিংক কপি করুন"
            className="inline-flex size-8.5 items-center justify-center rounded-full bg-slate-700 hover:bg-slate-800 text-white shadow-xs transition active:scale-95 cursor-pointer"
          >
            {copyStatus === "লিংক কপি হয়েছে" ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Share2 className="size-4" aria-hidden="true" />
            )}
          </button>
          <BookmarkButton
            postId={postId}
            title={title}
            imageUrl={imageUrl}
            category={category}
            author={author}
            createdAt={createdAt}
            size="md"
            className="size-8.5 rounded-full"
          />
          {copyStatus && (
            <span className="text-xs text-[var(--theme-text-body)] font-bold ml-1 animate-in fade-in" aria-live="polite">
              {copyStatus}
            </span>
          )}
        </div>

        {/* কালবেলা স্টাইল অ- / অ+ বাটন */}
        <div className="flex shrink-0 items-center gap-1.5" aria-label="লেখার আকার">
          <button
            type="button"
            onClick={() => setFontSize((size) => Math.max(15, size - 1))}
            disabled={fontSize <= 15}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-2.5 text-xs font-bold text-[var(--theme-text-title)] transition hover:bg-[var(--theme-brand-soft)] disabled:opacity-40 cursor-pointer"
            aria-label="লেখা ছোট করুন"
          >
            অ-
          </button>
          <button
            type="button"
            onClick={() => setFontSize((size) => Math.min(24, size + 1))}
            disabled={fontSize >= 24}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-2.5 text-xs font-bold text-[var(--theme-text-title)] transition hover:bg-[var(--theme-brand-soft)] disabled:opacity-40 cursor-pointer"
            aria-label="লেখা বড় করুন"
          >
            অ+
          </button>
        </div>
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
