'use client'

import Link from 'next/link'
import { Mail, MapPin, Phone } from 'lucide-react'
import { Logo } from './logo'
import { SocialLinks } from './social-links'
import { NewsletterBox } from './newsletter-box'
import { Tx, useLang } from '@/lib/i18n'
import { useSiteSettings } from './site-settings-context'

export function SiteFooter() {
  const settings = useSiteSettings()
  const { pick } = useLang()
  const f = settings.footer
  const hashRoutes: Record<string, string> = {
    '#home': '/',
    '#about': '/about',
    '#leadership': '/committee',
    '#general-news': '/news',
    '#club-news': '/clubs',
    '#club-latest': '/clubs',
    '#reels-hub': '/reels',
    '#community-pages': '/community',
    '#community-feed': '/community',
    '#stories': '/stories',
    '#polls': '/polls',
    '#notices': '/notices',
    '#student-corner': '/student-corner',
    '#contact': '/contact',
  }

  const visibleLinks = f.quickLinks.filter((l) => l.visible && l.href.trim())

  return (
    <footer
      id="contact"
      style={{ backgroundColor: 'var(--theme-footer-bg)' }}
      className="site-footer text-[var(--theme-text-body)] border-t border-[var(--theme-card-border)] relative z-10 w-full overflow-hidden"
    >
      <div className="h-1 bg-gradient-to-r from-[var(--theme-brand)] via-amber-400 to-rose-500" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2 space-y-4">
          <Logo />
          <p className="max-w-md text-pretty text-xs sm:text-sm leading-relaxed text-[var(--theme-text-body)]">
            {pick(f.descriptionBn, f.descriptionEn)}
          </p>
          <div className="pt-1">
            <SocialLinks />
          </div>
          <div className="pt-1 max-w-md">
            <NewsletterBox />
          </div>
        </div>

        <nav aria-label="Footer quick links">
          <h2 className="font-serif text-base font-bold text-[var(--theme-text-title)]">
            <Tx bn="দ্রুত লিংক" en="Quick Links" />
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-xs sm:text-sm sm:grid-cols-1">
            {visibleLinks.map((link) => {
              const hash = link.href.startsWith('/#') ? link.href.slice(1) : link.href
              const targetHref = hash.startsWith('#')
                ? hashRoutes[hash] || `/${hash}`
                : link.href
              const isExternal = /^https?:\/\//i.test(targetHref)
              return (
                <li key={link.id}>
                  {isExternal ? (
                    <a
                      href={targetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-[var(--theme-brand)] cursor-pointer text-[var(--theme-text-body)]"
                    >
                      {pick(link.labelBn, link.labelEn)}
                    </a>
                  ) : (
                    <Link href={targetHref} className="transition-colors hover:text-[var(--theme-brand)] cursor-pointer text-[var(--theme-text-body)]">
                      {pick(link.labelBn, link.labelEn)}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>

        <div>
          <h2 className="font-serif text-base font-bold text-[var(--theme-text-title)]">
            <Tx bn="যোগাযোগ" en="Contact Desk" />
          </h2>
          <address className="mt-4 space-y-3 text-xs sm:text-sm not-italic text-[var(--theme-text-body)]">
            {(f.addressBn || f.addressEn) && (
              <p className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[var(--theme-brand)]" aria-hidden="true" />
                <span>{pick(f.addressBn, f.addressEn)}</span>
              </p>
            )}
            {f.phone && (
              <p className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-[var(--theme-brand)]" aria-hidden="true" />
                <a href={`tel:${f.phone.replace(/[^+\d]/g, '')}`} className="hover:text-[var(--theme-brand)]">
                  {f.phone}
                </a>
              </p>
            )}
            {f.email && (
              <p className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-[var(--theme-brand)]" aria-hidden="true" />
                <a href={`mailto:${f.email}`} className="break-all hover:text-[var(--theme-brand)]">
                  {f.email}
                </a>
              </p>
            )}
          </address>
          <div className="mt-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-brand-soft)] hover:bg-[var(--theme-brand)] border border-[var(--theme-card-border)] px-3.5 py-1.5 text-xs font-bold text-[var(--theme-brand)] hover:text-white transition"
            >
              <span>{pick('যোগাযোগ ফর্ম, ম্যাপ ও অভিযোগ ডেস্ক →', 'Contact Form, Map & Feedback →')}</span>
            </Link>
          </div>
        </div>
      </div>
      <div
        style={{ backgroundColor: 'var(--theme-footer-bottom-bg)' }}
        className="border-t border-[var(--theme-card-border)] pt-4 pb-20 md:pb-4 px-4 text-xs text-[var(--theme-text-muted)]"
      >
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>{pick(f.copyrightBn, f.copyrightEn)}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[var(--theme-text-body)]">
            <Link href="/privacy" className="hover:text-[var(--theme-brand)] underline">
              {pick('গোপনীয়তা নীতি', 'Privacy Policy')}
            </Link>
            <Link href="/terms" className="hover:text-[var(--theme-brand)] underline">
              {pick('ব্যবহারের শর্তাবলি', 'Terms of Use')}
            </Link>
            <Link href="/constitution" className="hover:text-[var(--theme-brand)] underline">
              {pick('গঠনতন্ত্র', 'Constitution')}
            </Link>
            <Link href="/policies" className="hover:text-[var(--theme-brand)] underline">
              {pick('নীতি ও স্বচ্ছতা', 'Policies & Transparency')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
