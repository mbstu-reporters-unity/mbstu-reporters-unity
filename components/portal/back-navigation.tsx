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

  const canShowForward = (showForward ?? resolvedItems.length > 0) && hasForward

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
    <div className="flex items-center justify-between gap-2 py-1 text-xs text-[color:var(--theme-text-body)] select-none">
      <nav
        aria-label="Breadcrumb navigation"
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-none text-[11px] sm:text-xs"
      >
        {showHome && (
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1 font-semibold text-[color:var(--theme-text-muted)] hover:text-[color:var(--theme-brand)] transition-colors"
          >
            <Home className="size-3.5" aria-hidden="true" />
            <span><Tx bn="হোম" en="Home" /></span>
          </Link>
        )}

        {resolvedItems.map((item, idx) => {
          const isLast = idx === resolvedItems.length - 1
          return (
            <span key={idx} className="flex items-center gap-1 min-w-0">
              {(showHome || idx > 0) && (
                <ChevronRight className="size-3 text-[color:var(--theme-text-muted)] opacity-60 shrink-0" aria-hidden="true" />
              )}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="font-semibold text-[color:var(--theme-text-muted)] hover:text-[color:var(--theme-brand)] truncate max-w-[140px] sm:max-w-[200px] transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="text-[color:var(--theme-brand)] font-bold truncate max-w-[180px] sm:max-w-[280px]"
                >
                  {item.label}
                </span>
              )}
            </span>
          )
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={handleStepBack}
          aria-label={pick('পেছনে ফিরুন', 'Go back')}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] hover:text-[color:var(--theme-brand)] active:scale-95 px-2.5 py-1 text-[11px] font-bold text-[color:var(--theme-text-title)] transition cursor-pointer"
        >
          <ArrowLeft className="size-3" aria-hidden="true" />
          <span><Tx bn="পেছনে" en="Back" /></span>
        </button>

        {canShowForward && (
          <button
            type="button"
            onClick={() => router.forward()}
            aria-label={pick('সামনে যান', 'Go forward')}
            className="inline-flex size-6.5 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] hover:text-[color:var(--theme-brand)] active:scale-95 text-[color:var(--theme-text-title)] transition cursor-pointer"
          >
            <ArrowRight className="size-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
