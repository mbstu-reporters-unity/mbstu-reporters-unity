'use client'

import React from 'react'
import { Bookmark } from 'lucide-react'
import { useBookmarks } from '@/lib/bookmarks'
import { useLang } from '@/lib/i18n'

export function BookmarkButton({
  postId,
  title,
  imageUrl,
  category,
  author,
  createdAt,
  className = '',
  size = 'md',
}: {
  postId: string
  title: string
  imageUrl?: string | null
  category?: string | null
  author?: string | null
  createdAt?: string | null
  className?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const { isSaved, toggle } = useBookmarks()
  const { pick } = useLang()
  const saved = isSaved(postId)

  const sizeClasses = {
    sm: 'size-7 text-xs',
    md: 'size-8 text-sm',
    lg: 'size-9 text-base',
  }[size]

  const iconSizes = {
    sm: 'size-3.5',
    md: 'size-4',
    lg: 'size-4.5',
  }[size]

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    toggle({
      id: postId,
      title,
      image_url: imageUrl,
      category,
      author,
      created_at: createdAt,
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={
        saved
          ? pick('সংরক্ষিত তালিকা থেকে সরান', 'Remove from saved articles')
          : pick('সংরক্ষিত তালিকায় যোগ করুন', 'Add to saved articles')
      }
      title={
        saved
          ? pick('সংরক্ষিত হয়েছে; তালিকা থেকে সরাতে নির্বাচন করুন', 'Saved; select to remove from your list')
          : pick('পরে পড়ার জন্য সংরক্ষণ করুন', 'Save to read later')
      }
      className={`inline-flex items-center justify-center rounded-xl border transition-all cursor-pointer select-none active:scale-90 ${sizeClasses} ${
        saved
          ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-amber-300 shadow-xs'
          : 'border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand)]'
      } ${className}`}
    >
      <Bookmark
        className={`${iconSizes} transition-transform ${
          saved ? 'fill-amber-500 text-amber-500 scale-110' : ''
        }`}
      />
    </button>
  )
}
