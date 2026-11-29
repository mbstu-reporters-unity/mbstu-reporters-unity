'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, ArrowRight, Award, BookOpen, Feather, GraduationCap, MessageSquareQuote } from 'lucide-react'
import { getStudentItems, type StudentItem } from '@/lib/sb'
import { SectionHeading } from './section-heading'
import { StudentDialog } from './student-dialog'
import { useSiteSettings } from './site-settings-context'
import { useHomepageAutoplay } from './use-homepage-autoplay'
import { useLang } from '@/lib/i18n'

const typeIcon: Record<string, any> = {
  Opinion: MessageSquareQuote,
  'Creative Writing': Feather,
  Achievement: Award,
  'Research Highlight': BookOpen,
}

export function StudentCorner() {
  const { pick } = useLang()
  const settings = useSiteSettings()
  const [items, setItems] = useState<StudentItem[]>([])
  const [selected, setSelected] = useState<StudentItem | null>(null)
  const autoplay = useHomepageAutoplay(items.length, 8000)

  useEffect(() => {
    getStudentItems(false).then(setItems)
  }, [])

  if (!items.length) return null

  const sec = settings.homeSections.sections.find((s) => s.key === 'student_corner')
  const orderedItems = [...items].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
  const featured = orderedItems[autoplay.index] || orderedItems[0]
  const rest = orderedItems.filter((i) => i.id !== featured.id).slice(0, 4)
  const FeaturedIcon = typeIcon[featured.kind] || MessageSquareQuote

  return (
    <section
      id="student-corner"
      ref={autoplay.containerRef}
      {...autoplay.interactionProps}
      className="py-10 sm:py-14 relative border-b border-[var(--theme-card-border)]"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-4">
        <SectionHeading
          inverted={false}
          eyebrow={sec?.eyebrow ?? 'Student Contributions'}
          title={sec?.titleBn || 'শিক্ষার্থীদের লেখা ও অর্জন'}
          titleEn={sec?.titleEn || 'Student Contributions and Achievements'}
          subtitle={sec?.subtitleBn || 'মাভাবিপ্রবি শিক্ষার্থীদের মতামত, সৃজনশীল লেখা, গবেষণা ও অর্জন প্রকাশের মঞ্চ।'}
          subtitleEn={sec?.subtitleEn || 'A platform for MBSTU students to share opinions, creative writing, research, and achievements.'}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          {/* ফিচার্ড বড় কার্ড */}
          <article
            key={featured.id}
            onClick={() => setSelected(featured)}
            className={`glass-card hero-daylight-dark-surface group relative overflow-hidden rounded-none text-white shadow-lg cursor-pointer ${
              autoplay.reducedMotion ? '' : 'animate-in fade-in slide-in-from-right-4 duration-500'
            } motion-reduce:animate-none`}
          >
            <div className="relative aspect-[4/3] sm:aspect-[16/11] bg-slate-950">
              {featured.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={featured.image_url}
                  alt={featured.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-blue-950 to-slate-950 flex items-center justify-center">
                  <FeaturedIcon className="size-20 opacity-20 text-white" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-none bg-gradient-to-r from-red-600 to-rose-600 border border-white/30 px-3 py-1 text-xs font-extrabold text-white shadow-md">
                <FeaturedIcon className="size-3.5" />
                {featured.kind}
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-black leading-snug text-white group-hover:text-cyan-300 transition-colors drop-shadow-md">
                {featured.title}
              </h3>
              {featured.excerpt && (
                <p className="line-clamp-3 text-sm sm:text-base font-medium text-slate-200">{featured.excerpt}</p>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2 pt-2 border-t border-white/20 text-xs sm:text-sm">
                {featured.author && <span className="font-extrabold text-white">{featured.author}</span>}
                {featured.dept && (
                  <span className="inline-flex items-center gap-1 rounded-none bg-white/15 border border-white/25 px-2.5 py-0.5 text-xs font-bold text-cyan-200">
                    <GraduationCap className="size-3.5" /> {featured.dept}
                  </span>
                )}
                <span className="ml-auto text-xs sm:text-sm font-extrabold text-cyan-300 flex items-center gap-1">
                  {pick('লেখাটি পড়ুন →', 'Read article →')}
                </span>
              </div>
            </div>
          </article>

          {/* বাকি ৪টি কার্ড গ্রিড */}
          <ul className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
            {rest.map((item) => {
              const Icon = typeIcon[item.kind] || MessageSquareQuote
              return (
                <li key={item.id}>
                  <div
                    onClick={() => setSelected(item)}
                    className="glass-card rounded-none group flex h-full flex-col overflow-hidden p-3.5 sm:p-4 shadow-xs cursor-pointer space-y-2 text-[var(--theme-text-body)] hover:border-[var(--theme-brand)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--theme-brand)] bg-[var(--theme-brand-soft)] px-2.5 py-0.5 rounded-none border border-[var(--theme-card-border)]">
                        <Icon className="size-3.5" />
                        {item.kind}
                      </span>
                      <ArrowUpRight className="size-4 text-[var(--theme-text-body)] transition-colors group-hover:text-[var(--theme-brand)]" />
                    </div>

                    <h3 className="flex-1 font-sans text-[15px] sm:text-base font-extrabold tracking-tight leading-[1.35] text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors line-clamp-3">
                      {item.title}
                    </h3>

                    {item.excerpt && (
                      <p className="line-clamp-3 text-xs sm:text-sm font-medium text-[var(--theme-text-body)]">
                        {item.excerpt}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--theme-card-border)] pt-2 text-xs">
                      <div>
                        {item.author && <p className="font-extrabold text-[var(--theme-text-title)] text-xs sm:text-sm">{item.author}</p>}
                        {item.dept && <p className="text-xs font-semibold text-[var(--theme-text-body)] opacity-85">{item.dept}</p>}
                      </div>
                      <span className="text-xs font-extrabold text-[var(--theme-brand)] group-hover:underline">
                        {pick('আরও জানুন →', 'Read more →')}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {orderedItems.length > 1 && (
          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={autoplay.previous}
              aria-label={pick('পূর্ববর্তী লেখা', 'Previous contribution')}
              className="rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-2 text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] transition cursor-pointer"
            >
              <ArrowLeft className="size-4.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={autoplay.next}
              aria-label={pick('পরবর্তী লেখা', 'Next contribution')}
              className="rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-2 text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] transition cursor-pointer"
            >
              <ArrowRight className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/student-corner"
            style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
            className="inline-flex items-center gap-2 rounded-none bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] px-6 py-2.5 text-sm font-extrabold shadow-md transition-all active:scale-95"
          >
            <span>{pick('শিক্ষার্থীদের সব লেখা দেখুন', 'View all student contributions')}</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <StudentDialog item={selected} onClose={() => setSelected(null)} />
    </section>
  )
}
