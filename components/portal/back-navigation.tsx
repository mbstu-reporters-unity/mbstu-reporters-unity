'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Home, ChevronRight } from 'lucide-react'
import { Tx, useLang } from '@/lib/i18n'
import { canInternalGoForward, getInternalHistoryDepth } from './scroll-position-restoration'

export interface BreadcrumbItem {
  label: ReactNode
  href?: string
}

const ROUTE_LABELS: Record<string, { bn: string; en: string }> = {
  about: { bn: 'সংগঠন পরিচিতি', en: 'About' },
  administration: { bn: 'প্রশাসন ও দপ্তর', en: 'Administration' },
  advisors: { bn: 'উপদেষ্টা পরিষদ', en: 'Advisors' },
  alumni: { bn: 'অ্যালামনাই', en: 'Alumni' },
  apply: { bn: 'সদস্যপদের আবেদন', en: 'Apply' },
  associations: { bn: 'সাংবাদিক সমিতি', en: 'Associations' },
  categories: { bn: 'সকল ক্যাটাগরি', en: 'Categories' },
  category: { bn: 'বিভাগ', en: 'Category' },
  clubs: { bn: 'ক্যাম্পাস ক্লাব', en: 'Clubs' },
  committee: { bn: 'কার্যনির্বাহী পরিষদ', en: 'Committee' },
  community: { bn: 'কমিউনিটি', en: 'Community' },
  constitution: { bn: 'গঠনতন্ত্র', en: 'Constitution' },
  contact: { bn: 'যোগাযোগ', en: 'Contact' },
  council: { bn: 'পরিচালনা পর্ষদ', en: 'Council' },
  department: { bn: 'বিভাগ', en: 'Department' },
  editorial: { bn: 'সম্পাদকীয়', en: 'Editorial' },
  emergency: { bn: 'জরুরি সেবা', en: 'Emergency' },
  events: { bn: 'অনুষ্ঠানসূচি', en: 'Events' },
  'fact-check': { bn: 'ফ্যাক্ট-চেক', en: 'Fact-Check' },
  gallery: { bn: 'গ্যালারি', en: 'Gallery' },
  members: { bn: 'সদস্য তালিকা', en: 'Members' },
  news: { bn: 'ক্যাম্পাস সংবাদ', en: 'News' },
  notices: { bn: 'ডিজিটাল নোটিশ', en: 'Notices' },
  'official-posts': { bn: 'দাপ্তরিক পোস্ট', en: 'Official Posts' },
  offline: { bn: 'অফলাইন', en: 'Offline' },
  opportunities: { bn: 'কর্মশালা ও সুযোগ', en: 'Opportunities' },
  p: { bn: 'কমিউনিটি পেজ', en: 'Page' },
  podcast: { bn: 'পডকাস্ট', en: 'Podcast' },
  policies: { bn: 'নীতিমালা', en: 'Policies' },
  polls: { bn: 'ক্যাম্পাস জরিপ', en: 'Polls' },
  post: { bn: 'সংবাদ', en: 'Post' },
  privacy: { bn: 'গোপনীয়তা নীতি', en: 'Privacy Policy' },
  publications: { bn: 'প্রকাশনা ও ই-পেপার', en: 'Publications' },
  reel: { bn: 'রিল', en: 'Reel' },
  reels: { bn: 'রিলস হাব', en: 'Reels' },
  resources: { bn: 'তথ্য-উপকরণ', en: 'Resources' },
  search: { bn: 'অনুসন্ধান', en: 'Search' },
  'social-sites': { bn: 'সোশ্যাল সাইট', en: 'Social Sites' },
  stories: { bn: 'স্টোরিজ', en: 'Stories' },
  'student-corner': { bn: 'শিক্ষার্থী কর্নার', en: 'Student Corner' },
  terms: { bn: 'ব্যবহারের শর্তাবলি', en: 'Terms of Use' },
  timeline: { bn: 'টাইমলাইন', en: 'Timeline' },
  tip: { bn: 'সংবাদ-তথ্য পাঠান', en: 'Submit Tip' },
  u: { bn: 'প্রোফাইল', en: 'Profile' },
  'verify-certificate': { bn: 'সনদ যাচাই', en: 'Verify Certificate' },
  'verify-member': { bn: 'সদস্য যাচাই', en: 'Verify Member' },
  admin: { bn: 'ড্যাশবোর্ড', en: 'Admin' },
}

const PARENT_ROUTE_MAP: Record<string, string> = {
  category: '/categories',
  post: '/news',
  reel: '/reels',
  p: '/community',
  department: '/administration',
  u: '/members',
  'verify-certificate': '/verify-member',
}

function safeDecodeSegment(seg: string): string {
  try {
    return decodeURIComponent(seg)
  } catch {
    return seg
  }
}

export function BackNavigation({
  items = [],
  fallbackHref = '/',
  showHome = true,
  showForward,
}: {
  items?: BreadcrumbItem[]
  fallbackHref?: string
  showHome?: boolean
  showForward?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const { pick } = useLang()
  const [hasForward, setHasForward] = useState(false)

  useEffect(() => {
    const syncForwardState = () => {
      setHasForward(canInternalGoForward())
    }
    syncForwardState()
    window.addEventListener('mbstu-history-change', syncForwardState)
    window.addEventListener('popstate', syncForwardState)
    return () => {
      window.removeEventListener('mbstu-history-change', syncForwardState)
      window.removeEventListener('popstate', syncForwardState)
    }
  }, [pathname])

  const resolvedItems = useMemo<BreadcrumbItem[]>(() => {
    if (items.length > 0) return items

    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 0) return []

    const first = segments[0]
    const firstInfo = ROUTE_LABELS[first]
    const firstLabel = firstInfo ? pick(firstInfo.bn, firstInfo.en) : safeDecodeSegment(first)

    if (segments.length === 1) {
      return [{ label: firstLabel }]
    }

    const secondLabel = safeDecodeSegment(segments[1])
    const parentHref = PARENT_ROUTE_MAP[first] || `/${first}`

    return [
      { label: firstLabel, href: parentHref },
      { label: secondLabel },
    ]
  }, [items, pathname, pick])

  const canShowForward = showForward ?? resolvedItems.length > 0

  const handleStepBack = () => {
    if (typeof window !== 'undefined') {
      const internalDepth = getInternalHistoryDepth()
      const hasSameOriginReferrer =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin) &&
        window.history.length > 1

      if (internalDepth > 1 || hasSameOriginReferrer) {
        router.back()
        return
      }
    }

    const breadcrumbHref = [...resolvedItems].reverse().find((item) => item.href)?.href
    router.push(breadcrumbHref ?? fallbackHref)
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-2 text-[var(--theme-text-body)] shadow-sm select-none">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleStepBack}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-brand-soft)] hover:bg-[var(--theme-brand)] active:scale-95 border border-[var(--theme-card-border)] px-3 py-1.5 text-xs font-bold text-[var(--theme-text-title)] hover:text-[var(--theme-brand-contrast,#ffffff)] transition-all duration-200 cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span><Tx bn="পূর্ববর্তী পৃষ্ঠায় ফিরুন" en="Go to the previous page" /></span>
        </button>
        {canShowForward && (
          <button
            type="button"
            disabled={!hasForward}
            aria-disabled={!hasForward}
            onClick={() => {
              if (hasForward) router.forward()
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-card-border)] px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
              hasForward
                ? 'bg-[var(--theme-brand-soft)] hover:bg-[var(--theme-brand)] active:scale-95 text-[var(--theme-text-title)] hover:text-[var(--theme-brand-contrast,#ffffff)] cursor-pointer'
                : 'bg-[var(--theme-surface-2,var(--theme-card-bg))] text-[var(--theme-text-body)] opacity-45 cursor-not-allowed'
            }`}
          >
            <span><Tx bn="পরবর্তী পৃষ্ঠায় যান" en="Go to the next page" /></span>
            <ArrowRight className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[var(--theme-text-body)] min-w-0">
        <nav
          aria-label="Breadcrumb navigation"
          className="flex items-center gap-1 overflow-x-auto scrollbar-none text-[11px] sm:text-xs"
        >
          {showHome && (
            <Link href="/" className="flex shrink-0 items-center gap-1 text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] transition-colors">
              <Home className="size-3" />
              <span><Tx bn="হোম" en="Home" /></span>
            </Link>
          )}

          {resolvedItems.map((item, idx) => {
            const isLast = idx === resolvedItems.length - 1
            return (
              <span key={idx} className="flex items-center gap-1 min-w-0">
                {(showHome || idx > 0) && (
                  <ChevronRight className="size-3 text-[var(--theme-card-border)] shrink-0" />
                )}
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] truncate max-w-[140px] sm:max-w-[200px] transition-colors"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className="text-[var(--theme-brand)] font-bold truncate max-w-[170px] sm:max-w-[280px]"
                  >
                    {item.label}
                  </span>
                )}
              </span>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
