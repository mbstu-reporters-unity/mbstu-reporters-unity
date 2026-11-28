'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { BackNavigation } from '@/components/portal/back-navigation'
import { BackToTop } from '@/components/portal/back-to-top'
import { NewsGrid } from '@/components/portal/news-card'
import { SiteFooter } from '@/components/portal/site-footer'
import { SiteHeader } from '@/components/portal/site-header'
import { TopBar } from '@/components/portal/top-bar'
import { CAT_CLUB, CAT_STUDENT, getVisiblePosts, type Post } from '@/lib/sb'
import { useLang } from '@/lib/i18n'

type SortOrder = 'newest' | 'popular' | 'oldest'

export default function NewsArchivePage() {
  const { pick } = useLang()
  const [posts, setPosts] = useState<Post[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('সব')
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getVisiblePosts(300)
      .then((rows) => {
        if (active) setPosts(rows)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const archivePosts = useMemo(
    () => posts.filter((post) => !post.page_id && post.category !== CAT_CLUB && post.category !== CAT_STUDENT),
    [posts]
  )

  const categories = useMemo(
    () => ['সব', ...Array.from(new Set(archivePosts.map((post) => post.category || 'ক্যাম্পাস সংবাদ')))],
    [archivePosts]
  )

  const filteredPosts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return archivePosts
      .filter((post) => {
        if (category !== 'সব' && (post.category || 'ক্যাম্পাস সংবাদ') !== category) return false
        if (!needle) return true
        return [post.title, post.heading, post.body, post.author, post.category]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase().includes(needle))
      })
      .sort((a, b) => {
        if (sortOrder === 'popular') return (b.view_count || 0) - (a.view_count || 0)
        const timeA = new Date(a.created_at).getTime()
        const timeB = new Date(b.created_at).getTime()
        return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA
      })
  }, [archivePosts, category, query, sortOrder])

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          <BackNavigation items={[{ label: pick('ক্যাম্পাস সংবাদ', 'Campus News') }]} />

          <header className="hero-daylight-dark-surface space-y-3 rounded-3xl border border-white/15 bg-gradient-to-br from-blue-950 via-slate-950 to-indigo-950 p-6 text-center text-white shadow-xl sm:p-9">
            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500 px-3 py-1 text-xs font-bold text-white">
              <Search className="size-3.5" />
              {pick('ক্যাম্পাস সংবাদ সংরক্ষণাগার', 'Campus News Archive')}
            </span>
            <h1 className="font-serif text-2xl font-bold sm:text-4xl">
              {pick('সকল ক্যাম্পাস সংবাদ', 'All Campus News')}
            </h1>
            <p className="mx-auto max-w-2xl text-sm text-slate-200">
              {pick('বিভাগ, শিরোনাম অথবা লেখকের নাম দিয়ে প্রতিবেদন অনুসন্ধান করুন।', 'Search reports by category, headline, or author.')}
            </p>
          </header>

          <section
            className="glass-card grid gap-3 p-4 sm:grid-cols-2 sm:p-5 text-[var(--theme-text-body)]"
            aria-label={pick('সংবাদ বাছাই', 'News filters')}
          >
            <label className="space-y-1 text-xs font-semibold text-[var(--theme-text-title)]">
              <span>{pick('শিরোনাম বা লেখকের নামে অনুসন্ধান করুন', 'Search by headline or author')}</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={pick('সংবাদ অনুসন্ধান করুন', 'Search news')}
                className="w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2.5 text-sm text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:border-[var(--theme-brand)] focus:outline-none"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--theme-text-title)]">
              <span>{pick('বিভাগ', 'Category')}</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2.5 text-sm text-[var(--theme-input-text,var(--theme-text-title))] focus:border-[var(--theme-brand)] focus:outline-none"
              >
                {categories.map((item) => (
                  <option
                    key={item}
                    value={item}
                    className="bg-[var(--theme-bg-solid)] text-[var(--theme-text-title)]"
                  >
                    {item === 'সব' ? pick('সকল বিভাগ', 'All categories') : item}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:col-span-2">
              <span className="font-semibold text-[var(--theme-text-title)]">{pick('ক্রম:', 'Sort:')}</span>
              {([
                ['newest', pick('সাম্প্রতিক', 'Newest')],
                ['popular', pick('সর্বাধিক পঠিত', 'Most read')],
                ['oldest', pick('প্রাচীনতম', 'Oldest')],
              ] as const).map(([value, label]) => {
                const active = sortOrder === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSortOrder(value)}
                    style={active ? { color: 'var(--theme-brand-contrast, #ffffff)' } : undefined}
                    className={`rounded-full border px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--theme-brand)] bg-[var(--theme-brand)] shadow-xs'
                        : 'border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-text-title)]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
              <span className="ml-auto font-semibold text-[var(--theme-text-title)]" aria-live="polite">
                {pick('ফলাফল:', 'Results:')} {filteredPosts.length.toLocaleString('bn-BD')}
              </span>
            </div>
          </section>

          {loading ? (
            <div className="glass-card p-10 text-center text-sm text-[var(--theme-text-body)]">
              {pick('সংবাদ লোড হচ্ছে…', 'Loading news…')}
            </div>
          ) : filteredPosts.length > 0 ? (
            <NewsGrid posts={filteredPosts} />
          ) : (
            <div className="glass-card p-10 text-center text-sm text-[var(--theme-text-body)]">
              {pick('কোনো সংবাদ পাওয়া যায়নি। অন্য শব্দ বা বিভাগ দিয়ে অনুসন্ধান করুন।', 'No news was found. Try another term or category.')}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
