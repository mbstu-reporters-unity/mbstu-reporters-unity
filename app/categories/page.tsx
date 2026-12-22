import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  Clock,
  Feather,
  FileText,
  Film,
  GraduationCap,
  Headphones,
  Info,
  LayoutGrid,
  Mail,
  Newspaper,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Vote,
} from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { getVisibleCategoryNames } from '@/lib/categories'
import { Tx } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'সকল ক্যাটাগরি | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  description: 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটির সকল সংবাদ বিভাগ ও ক্যাম্পাস সেকশন।',
}

const BADGE_COLORS = [
  'bg-amber-500/15 text-amber-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-amber-300 border-amber-500/30',
  'bg-emerald-500/15 text-emerald-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-emerald-300 border-emerald-500/30',
  'bg-blue-500/15 text-blue-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-blue-300 border-blue-500/30',
  'bg-purple-500/15 text-purple-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-purple-300 border-purple-500/30',
  'bg-rose-500/15 text-rose-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-rose-300 border-rose-500/30',
  'bg-cyan-500/15 text-cyan-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-cyan-300 border-cyan-500/30',
  'bg-indigo-500/15 text-indigo-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-indigo-300 border-indigo-500/30',
  'bg-teal-500/15 text-teal-700 [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-teal-300 border-teal-500/30',
]

function pickCategoryIcon(name: string) {
  if (/খেলা|ক্রীড়া|sport/i.test(name)) return Trophy
  if (/শিক্ষা|একাডেমিক|গবেষণা|academic|research/i.test(name)) return GraduationCap
  if (/প্রশাসন|বিশ্ববিদ্যালয়|campus|admin/i.test(name)) return Building2
  if (/ফিচার|মতামত|সম্পাদক|কলাম|editorial|opinion/i.test(name)) return Feather
  if (/ফ্যাক্ট|fact/i.test(name)) return ShieldCheck
  if (/সংস্কৃতি|সাহিত্য|culture/i.test(name)) return Sparkles
  if (/সাক্ষাৎকার|interview/i.test(name)) return Headphones
  if (/চাকরি|স্কলারশিপ|career/i.test(name)) return Briefcase
  return Tag
}

export default async function CategoriesPage() {
  const categories = await getVisibleCategoryNames()

  const sectionLinks = [
    { labelBn: 'ডিজিটাল নোটিশ', labelEn: 'Digital Notices', href: '/notices', icon: Bell },
    { labelBn: 'সম্পাদকীয় ও মতামত', labelEn: 'Editorial & Opinion', href: '/editorial', icon: Feather },
    { labelBn: 'স্টুডেন্ট কর্নার', labelEn: 'Student Corner', href: '/student-corner', icon: BookOpen },
    { labelBn: 'ক্যাম্পাস ক্লাব', labelEn: 'Campus Clubs', href: '/clubs', icon: Star },
    { labelBn: 'কমিউনিটি পেজ', labelEn: 'Community Pages', href: '/community', icon: FileText },
    { labelBn: 'ভিডিও ও রিলস', labelEn: 'Reels & Videos', href: '/reels', icon: Film },
    { labelBn: 'ক্যাম্পাস স্টোরিজ', labelEn: 'Campus Stories', href: '/stories', icon: Sparkles },
    { labelBn: 'ফটো ও ভিডিও গ্যালারি', labelEn: 'Photo & Video Gallery', href: '/gallery', icon: Camera },
    { labelBn: 'প্রকাশনা ও ই-পেপার', labelEn: 'Publications & E-paper', href: '/publications', icon: BookOpen },
    { labelBn: 'ফ্যাক্ট-চেক ডেস্ক', labelEn: 'Fact-Check Desk', href: '/fact-check', icon: ShieldAlert },
    { labelBn: 'ক্যাম্পাস টাইমলাইন', labelEn: 'Campus Timeline', href: '/timeline', icon: Clock },
    { labelBn: 'পডকাস্ট ও সিরিজ', labelEn: 'Podcast Series', href: '/podcast', icon: Headphones },
    { labelBn: 'ক্যাম্পাস জরিপ', labelEn: 'Campus Polls', href: '/polls', icon: Vote },
    { labelBn: 'অনুষ্ঠানসূচি', labelEn: 'Events Calendar', href: '/events', icon: CalendarDays },
    { labelBn: 'প্রশাসন ও দপ্তর', labelEn: 'Administration', href: '/administration', icon: Building2 },
    { labelBn: 'সদস্য তালিকা', labelEn: 'Member Directory', href: '/members', icon: UserCheck },
    { labelBn: 'কার্যনির্বাহী পরিষদ', labelEn: 'Executive Council', href: '/committee', icon: Users },
    { labelBn: 'তথ্য-উপকরণ', labelEn: 'Resources', href: '/resources', icon: BookOpen },
    { labelBn: 'সদস্যপদের আবেদন', labelEn: 'Apply for Membership', href: '/apply', icon: UserPlus },
    { labelBn: 'সংবাদ অনুসন্ধান', labelEn: 'Search News', href: '/search', icon: Search },
    { labelBn: 'আমাদের সম্পর্কে', labelEn: 'About Us', href: '/about', icon: Info },
    { labelBn: 'গঠনতন্ত্র ও আচরণবিধি', labelEn: 'Constitution & Ethics', href: '/constitution', icon: Scale },
    { labelBn: 'যোগাযোগ ও অভিযোগ', labelEn: 'Contact & Feedback', href: '/contact', icon: Mail },
  ]

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-5 sm:py-8">
        <div className="mx-auto max-w-5xl px-3 sm:px-6 space-y-6">
          <BackNavigation items={[{ label: <Tx bn="সকল ক্যাটাগরি" en="All Categories" /> }]} />

          <div className="flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-3">
            <h1 className="font-serif text-xl sm:text-3xl font-bold text-[color:var(--theme-text-title)] flex items-center gap-2">
              <LayoutGrid className="size-6 text-[var(--theme-brand)]" aria-hidden="true" />
              <span><Tx bn="ক্যাটাগরি" en="Categories" /></span>
            </h1>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3.5 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand)] transition"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span><Tx bn="খুঁজুন" en="Search" /></span>
            </Link>
          </div>

          {/* ১. সংবাদের বিভাগসমূহ (২-কলাম পিল গ্রিড) */}
          <section className="space-y-3" aria-labelledby="news-cats-heading">
            <h2 id="news-cats-heading" className="text-xs font-bold uppercase tracking-wider text-[var(--theme-brand)]">
              <Tx bn="সংবাদের বিভাগসমূহ" en="News Categories" />
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3">
              {/* সর্বশেষ (হাইলাইটেড ব্র্যান্ড কার্ড) */}
              <Link
                href="/news"
                style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                className="hero-daylight-dark-surface flex items-center gap-2.5 rounded-2xl border border-[var(--theme-brand)] bg-[var(--theme-brand)] p-3 shadow-sm transition active:scale-[0.98]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <Newspaper className="size-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate text-xs sm:text-sm font-bold">
                  <Tx bn="সর্বশেষ" en="Latest" />
                </span>
              </Link>

              {categories.map((cat, idx) => {
                const Icon = pickCategoryIcon(cat)
                const badgeCls = BADGE_COLORS[idx % BADGE_COLORS.length]
                return (
                  <Link
                    key={cat}
                    href={`/category/${encodeURIComponent(cat)}`}
                    style={{ color: 'var(--theme-text-title)' }}
                    className="flex items-center gap-2.5 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3 shadow-2xs transition hover:border-[var(--theme-brand)] active:scale-[0.98]"
                  >
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl border ${badgeCls}`}>
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs sm:text-sm font-bold">
                      {cat}
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>

          {/* ২. অন্যান্য সকল বিভাগ ও সেকশন */}
          <section className="space-y-3 pt-2" aria-labelledby="portal-sections-heading">
            <h2 id="portal-sections-heading" className="text-xs font-bold uppercase tracking-wider text-[var(--theme-brand)]">
              <Tx bn="পোর্টালের অন্যান্য বিভাগ" en="Other Portal Sections" />
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3">
              {sectionLinks.map((sec, idx) => {
                const Icon = sec.icon
                const badgeCls = BADGE_COLORS[(idx + 2) % BADGE_COLORS.length]
                return (
                  <Link
                    key={sec.href}
                    href={sec.href}
                    style={{ color: 'var(--theme-text-title)' }}
                    className="flex items-center gap-2.5 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3 shadow-2xs transition hover:border-[var(--theme-brand)] active:scale-[0.98]"
                  >
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl border ${badgeCls}`}>
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs sm:text-sm font-bold">
                      <Tx bn={sec.labelBn} en={sec.labelEn} />
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>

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
