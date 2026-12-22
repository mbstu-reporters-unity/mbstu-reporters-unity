'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Search,
  CalendarDays,
  TrendingUp,
  X,
} from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { getVisiblePosts, type Post } from '@/lib/sb'
import { getVisibleCategoryNames } from '@/lib/categories'
import { useLang } from '@/lib/i18n'

const bn = (n: number | string) =>
  String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])

export default function GlobalSearchPage() {
  const { pick } = useLang()
  const [posts, setPosts] = useState<Post[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('সব')
  const [authorQuery, setAuthorQuery] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'oldest'>('newest')

  async function load() {
    setLoading(true)
    const [pRows, catRows] = await Promise.all([
      getVisiblePosts(300),
      getVisibleCategoryNames(),
    ])
    setPosts(pRows)
    setCategories(['সব', ...catRows])
    setLoading(false)
  }

  useEffect(() => {
    load()
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const q = params.get('q')
      const sort = params.get('sort')
      if (q) setQuery(q)
      if (sort === 'popular' || sort === 'oldest' || sort === 'newest') {
        setSortBy(sort)
      }
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const authorQ = authorQuery.trim().toLowerCase()

    return posts
      .filter((p) => {
        if (selectedCategory !== 'সব' && p.category !== selectedCategory) {
          return false
        }
        if (authorQ && !(p.author || '').toLowerCase().includes(authorQ)) {
          return false
        }
        if (startDate) {
          const postDate = new Date(p.created_at).toISOString().slice(0, 10)
          if (postDate < startDate) return false
        }
        if (endDate) {
          const postDate = new Date(p.created_at).toISOString().slice(0, 10)
          if (postDate > endDate) return false
        }
        if (!q) return true

        return [p.title, p.heading, p.body, p.category, p.author]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q))
      })
      .sort((a, b) => {
        if (sortBy === 'popular') {
          return (b.view_count || 0) - (a.view_count || 0)
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [posts, query, selectedCategory, authorQuery, startDate, endDate, sortBy])

  function resetFilters() {
    setQuery('')
    setSelectedCategory('সব')
    setAuthorQuery('')
    setStartDate('')
    setEndDate('')
    setSortBy('newest')
  }

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 space-y-6">
          <BackNavigation items={[{ label: pick('সাইটজুড়ে সংবাদ অনুসন্ধান', 'Site-wide News Search') }]} />

          {/* হেডার ব্যানার */}
          <div className="hero-daylight-dark-surface relative overflow-hidden rounded-none bg-gradient-to-br from-blue-900/90 via-indigo-950 to-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-white/20 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-none bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow">
              <Search className="size-3.5" />
              <span>{pick('উন্নত অনুসন্ধান', 'Advanced Search')}</span>
            </span>

            <h1 className="font-serif text-2xl sm:text-4xl font-black leading-tight drop-shadow-md">
              {pick('সাইটজুড়ে সংবাদ ও প্রতিবেদন অনুসন্ধান', 'Search News and Reports Across the Site')}
            </h1>
            <p className="text-slate-200 text-sm sm:text-base font-medium max-w-2xl mx-auto leading-relaxed">
              {pick('তারিখ, বিভাগ, লেখক ও পাঠসংখ্যা অনুযায়ী ক্যাম্পাসের সংবাদ, ফিচার ও অনুসন্ধানী প্রতিবেদন খুঁজুন।', 'Find campus news, features, and investigative reports by date, category, author, or readership.')}
            </p>
          </div>

          {/* সার্চ ও ফিল্টার প্যানেল */}
          <section className="glass-card rounded-none p-4 sm:p-6 space-y-4">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4.5 text-[color:var(--theme-brand)]" />
              <input
                type="text"
                placeholder={pick('শিরোনাম, বিষয় বা লেখকের নাম দিয়ে খুঁজুন…', 'Search by headline, topic, or author…')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] pl-10 pr-10 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={pick('অনুসন্ধান মুছুন', 'Clear search')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--theme-text-muted)] hover:text-[color:var(--theme-brand)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
              <div>
                <label className="font-extrabold text-[color:var(--theme-text-title)] block mb-1">
                  {pick('বিভাগ:', 'Category:')}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2 font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-extrabold text-[color:var(--theme-text-title)] block mb-1">
                  {pick('প্রতিবেদকের নাম:', 'Reporter:')}
                </label>
                <input
                  placeholder={pick('উদাহরণ: তানভীর আহমেদ', 'For example: Tanvir Ahmed')}
                  value={authorQuery}
                  onChange={(e) => setAuthorQuery(e.target.value)}
                  className="w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2 font-semibold text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)]"
                />
              </div>

              <div>
                <label className="font-extrabold text-[color:var(--theme-text-title)] block mb-1">
                  {pick('শুরুর তারিখ:', 'Start date:')}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
                />
              </div>

              <div>
                <label className="font-extrabold text-[color:var(--theme-text-title)] block mb-1">
                  {pick('শেষের তারিখ:', 'End date:')}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--theme-card-border)] pt-3 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-1.5 font-extrabold">
                <span className="text-[color:var(--theme-text-muted)]">{pick('ক্রম:', 'Sort:')}</span>
                <button
                  type="button"
                  onClick={() => setSortBy('newest')}
                  style={
                    sortBy === 'newest'
                      ? { color: 'var(--theme-brand-contrast, #ffffff)' }
                      : undefined
                  }
                  className={`px-3 py-1 rounded-none border cursor-pointer transition ${
                    sortBy === 'newest'
                      ? 'bg-[var(--theme-brand)] font-black border-[var(--theme-brand)]'
                      : 'border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)]'
                  }`}
                >
                  {pick('সাম্প্রতিক', 'Newest')}
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('popular')}
                  className={`px-3 py-1 rounded-none border cursor-pointer flex items-center gap-1 transition ${
                    sortBy === 'popular'
                      ? 'bg-amber-400 text-slate-950 font-black border-amber-400'
                      : 'border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)]'
                  }`}
                >
                  <TrendingUp className="size-3.5" />
                  <span>{pick('সর্বাধিক পঠিত', 'Most read')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('oldest')}
                  style={
                    sortBy === 'oldest'
                      ? { color: 'var(--theme-brand-contrast, #ffffff)' }
                      : undefined
                  }
                  className={`px-3 py-1 rounded-none border cursor-pointer transition ${
                    sortBy === 'oldest'
                      ? 'bg-[var(--theme-brand)] font-black border-[var(--theme-brand)]'
                      : 'border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)]'
                  }`}
                >
                  {pick('প্রাচীনতম', 'Oldest')}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[color:var(--theme-brand)] font-extrabold">
                  {pick('মোট ফলাফল:', 'Total results:')} {bn(filtered.length)}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[color:var(--theme-text-muted)] hover:text-[color:var(--theme-brand)] underline font-bold cursor-pointer"
                >
                  {pick('ফিল্টার মুছুন', 'Clear filters')}
                </button>
              </div>
            </div>
          </section>

          {/* ফলাফল গ্রিড */}
          {loading ? (
            <div className="glass-card rounded-none p-12 text-center text-sm font-bold text-[color:var(--theme-text-title)]">
              সংবাদ লোড হচ্ছে...
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((post) => (
                <article
                  key={post.id}
                  className="glass-card rounded-none flex flex-col justify-between overflow-hidden p-2 sm:p-4 space-y-2.5 group hover:border-[var(--theme-brand)] transition"
                >
                  <div className="space-y-2">
                    {post.image_url ? (
                      <div className="relative aspect-[16/10] rounded-none overflow-hidden bg-[var(--theme-media-bg)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.image_url}
                          alt={post.title}
                          className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="hero-daylight-dark-surface absolute top-1.5 left-1.5 rounded-none bg-black/75 backdrop-blur px-2 py-0.5 text-[11px] font-black text-cyan-200 border border-white/20">
                          {post.category || 'সংবাদ'}
                        </span>
                      </div>
                    ) : (
                      <span className="inline-block rounded-none bg-[var(--theme-brand-soft)] px-2.5 py-0.5 text-xs font-black text-[color:var(--theme-brand)] border border-[var(--theme-card-border)]">
                        {post.category || 'সংবাদ'}
                      </span>
                    )}

                    <h2 className="font-sans text-[15px] sm:text-lg font-extrabold tracking-tight leading-[1.35] text-[color:var(--theme-text-title)] group-hover:text-[color:var(--theme-brand)] transition-colors line-clamp-3">
                      <Link href={`/post/${post.id}`}>{post.title}</Link>
                    </h2>

                    {post.body && (
                      <p className="hidden sm:line-clamp-3 text-xs sm:text-sm font-medium text-[color:var(--theme-text-body)] leading-relaxed">
                        {post.body}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[var(--theme-card-border)] flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-[color:var(--theme-text-muted)]">
                    <span>{post.author || 'প্রতিবেদক'}</span>
                    <span className="flex items-center gap-1 text-[color:var(--theme-brand)]">
                      <CalendarDays className="size-3.5" />
                      {new Date(post.created_at).toLocaleDateString('bn-BD')}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="glass-card rounded-none p-12 text-center text-[color:var(--theme-text-body)] space-y-2">
              <Search className="size-10 text-[color:var(--theme-text-muted)] mx-auto opacity-60" />
              <p className="text-base font-extrabold text-[color:var(--theme-text-title)]">কোনো সংবাদ পাওয়া যায়নি।</p>
              <p className="text-xs sm:text-sm font-medium text-[color:var(--theme-text-muted)]">
                অন্য কোনো শব্দ বা ফিল্টার দিয়ে পুনরায় চেষ্টা করুন।
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--theme-card-border)]">
            <BackNavigation fallbackHref="/" />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
