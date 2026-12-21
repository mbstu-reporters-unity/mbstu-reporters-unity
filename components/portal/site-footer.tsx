'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Archive, Mail, MapPin, MessageSquare, Phone } from 'lucide-react'
import { Logo } from './logo'
import { SocialLinks } from './social-links'
import { NewsletterBox } from './newsletter-box'
import { useLang } from '@/lib/i18n'
import { useSiteSettings } from './site-settings-context'

const HASH_ROUTES: Record<string, string> = {
  '#home': '/',
  '#about': '/about',
  '#administration': '/administration',
  '#advisors': '/advisors',
  '#alumni': '/alumni',
  '#apply': '/apply',
  '#associations': '/associations',
  '#categories': '/categories',
  '#leadership': '/committee',
  '#committee': '/committee',
  '#community-pages': '/community',
  '#community-feed': '/community',
  '#community': '/community',
  '#constitution': '/constitution',
  '#contact': '/contact',
  '#council': '/council',
  '#editorial': '/editorial',
  '#emergency': '/emergency',
  '#events': '/events',
  '#fact-check': '/fact-check',
  '#gallery': '/gallery',
  '#members': '/members',
  '#general-news': '/news',
  '#news': '/news',
  '#notices': '/notices',
  '#official-posts': '/official-posts',
  '#opportunities': '/opportunities',
  '#podcast': '/podcast',
  '#policies': '/policies',
  '#polls': '/polls',
  '#privacy': '/privacy',
  '#publications': '/publications',
  '#reels-hub': '/reels',
  '#reels': '/reels',
  '#resources': '/resources',
  '#search': '/search',
  '#social-sites': '/social-sites',
  '#stories': '/stories',
  '#student-corner': '/student-corner',
  '#terms': '/terms',
  '#timeline': '/timeline',
  '#tip': '/tip',
  '#verify-member': '/verify-member',
  '#club-news': '/clubs',
  '#club-latest': '/clubs',
  '#clubs': '/clubs',
}

const LEGACY_PATH_MAP: Record<string, string> = {
  '/home': '/',
  '/committee/archive': '/committee',
  '/privacy-policy': '/privacy',
  '/terms-of-use': '/terms',
}

function resolveFooterHref(rawHref: string): string {
  const trimmed = rawHref.trim()
  if (!trimmed) return '/'
  if (/^https?:\/\//i.test(trimmed)) return trimmed

  const hash = trimmed.startsWith('/#') ? trimmed.slice(1) : trimmed
  if (hash.startsWith('#')) {
    return HASH_ROUTES[hash.toLowerCase()] || '/'
  }

  return LEGACY_PATH_MAP[trimmed] || trimmed
}

export function SiteFooter() {
  const settings = useSiteSettings()
  const { pick } = useLang()
  const [newsletterOpen, setNewsletterOpen] = useState(false)

  const f = settings.footer
  const visibleLinks = f.quickLinks.filter((l) => l.visible && l.href.trim())

  return (
    <footer
      id="contact"
      className="site-footer border-t-2 border-[var(--theme-brand)] bg-[var(--theme-footer-bg)] text-[var(--theme-text-body)] relative z-10 w-full overflow-hidden"
    >
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10 space-y-6">
        {/* ১. লোগো ও সংক্ষিপ্ত পরিচিতি (সেন্টার্ড — আমার দেশের ফুটারের মতো) */}
        <div className="flex flex-col items-center text-center space-y-3">
          <Logo compact />
          <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-[var(--theme-text-body)] break-words">
            {pick(f.descriptionBn, f.descriptionEn)}
          </p>
        </div>

        {/* ২. পরিচ্ছন্ন ২-কলাম / ফ্লেক্স জরুরি লিংক (আমার দেশের মতো) */}
        <nav aria-label="Footer quick links" className="border-y border-[var(--theme-card-border)] py-4">
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap md:justify-center gap-x-4 sm:gap-x-6 gap-y-2.5 text-center text-xs sm:text-sm font-semibold">
            {visibleLinks.map((link) => {
              const targetHref = resolveFooterHref(link.href)
              const isExternal = /^https?:\/\//i.test(targetHref)
              return (
                <li key={link.id} className="min-w-0">
                  {isExternal ? (
                    <a
                      href={targetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]"
                    >
                      {pick(link.labelBn, link.labelEn)}
                    </a>
                  ) : (
                    <Link
                      href={targetHref}
                      className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]"
                    >
                      {pick(link.labelBn, link.labelEn)}
                    </Link>
                  )}
                </li>
              )
            })}
            <li className="min-w-0">
              <Link href="/privacy" className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]">
                {pick('গোপনীয়তা নীতি', 'Privacy Policy')}
              </Link>
            </li>
            <li className="min-w-0">
              <Link href="/terms" className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]">
                {pick('ব্যবহারের শর্তাবলি', 'Terms of Use')}
              </Link>
            </li>
            <li className="min-w-0">
              <Link href="/constitution" className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]">
                {pick('গঠনতন্ত্র', 'Constitution')}
              </Link>
            </li>
            <li className="min-w-0">
              <Link href="/policies" className="inline-block max-w-full break-words transition-colors hover:text-[var(--theme-brand)] text-[var(--theme-text-title)]">
                {pick('নীতি ও স্বচ্ছতা', 'Policies & Transparency')}
              </Link>
            </li>
          </ul>
        </nav>

        {/* ৩. সোশ্যাল মিডিয়া আইকন সারি (সেন্টার্ড) */}
        <div className="flex justify-center">
          <SocialLinks />
        </div>

        {/* ৪. স্বত্ব, ঠিকানা ও যোগাযোগের তথ্য (সেন্টার্ড) */}
        <div className="text-center space-y-2 text-xs sm:text-sm text-[var(--theme-text-body)]">
          <p className="font-bold text-[var(--theme-text-title)] break-words">
            {pick(f.copyrightBn, f.copyrightEn)}
          </p>

          <address className="not-italic space-y-1 text-xs text-[var(--theme-text-muted)]">
            {(f.addressBn || f.addressEn) && (
              <p className="flex items-start justify-center gap-1.5 break-words">
                <MapPin className="size-3.5 shrink-0 mt-0.5 text-[var(--theme-brand)]" aria-hidden="true" />
                <span>{pick(f.addressBn, f.addressEn)}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-0.5">
              {f.phone && (
                <a
                  href={`tel:${f.phone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1 hover:text-[var(--theme-brand)] font-semibold"
                >
                  <Phone className="size-3.5 text-[var(--theme-brand)]" aria-hidden="true" />
                  <span>{f.phone}</span>
                </a>
              )}
              {f.email && (
                <a
                  href={`mailto:${f.email}`}
                  className="inline-flex items-center gap-1 hover:text-[var(--theme-brand)] font-semibold break-all"
                >
                  <Mail className="size-3.5 text-[var(--theme-brand)]" aria-hidden="true" />
                  <span>{f.email}</span>
                </a>
              )}
            </div>
          </address>
        </div>

        {/* ৫. নিচের ইউটিলিটি লিংক (নিউজলেটার টগল + আর্কাইভ + অভিযোগ ডেস্ক) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 text-xs font-bold text-[var(--theme-brand)] px-2">
            <button
              type="button"
              onClick={() => setNewsletterOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 hover:underline cursor-pointer whitespace-nowrap"
            >
              <Mail className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{pick('নিউজলেটার', 'Newsletter')}</span>
            </button>
            <span className="text-[var(--theme-card-border)]" aria-hidden="true">|</span>
            <Link href="/publications" className="inline-flex items-center gap-1.5 hover:underline whitespace-nowrap">
              <Archive className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{pick('আর্কাইভ', 'Archive')}</span>
            </Link>
            <span className="text-[var(--theme-card-border)]" aria-hidden="true">|</span>
            <Link href="/contact" className="inline-flex items-center gap-1.5 hover:underline whitespace-nowrap">
              <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{pick('যোগাযোগ ও অভিযোগ', 'Contact & Feedback')}</span>
            </Link>
          </div>

          {newsletterOpen && (
            <div className="mx-auto max-w-md animate-in fade-in">
              <NewsletterBox />
            </div>
          )}
        </div>
      </div>

      {/* মোবাইল বটম নেভিগেশন বার ও ফ্লোটিং বাটনের জন্য নিরাপদ সেফ স্পেসিং */}
      <div className="h-[calc(5.25rem+env(safe-area-inset-bottom))] md:hidden bg-[var(--theme-footer-bottom-bg)]" aria-hidden="true" />
    </footer>
  )
}
