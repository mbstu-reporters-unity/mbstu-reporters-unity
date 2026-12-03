'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react'
import {
  getEmergencyServices,
  normalizeImageInputUrl,
  normalizeWebUrl,
  type EmergencyServiceItem,
} from '@/lib/emergency'
import { useLang } from '@/lib/i18n'

export function EmergencyDirectory({
  initialServices,
}: {
  initialServices: EmergencyServiceItem[]
}) {
  const { pick } = useLang()
  const [services, setServices] = useState<EmergencyServiceItem[]>(initialServices)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('সব')
  const [highlightedId, setHighlightedId] = useState<string | null>(null)

  useEffect(() => {
    const reload = () => {
      getEmergencyServices().then(setServices).catch(() => {})
    }
    window.addEventListener('mbstu-emergency-updated', reload)
    return () => window.removeEventListener('mbstu-emergency-updated', reload)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash.startsWith('service-')) return
    const id = hash.slice('service-'.length)
    setHighlightedId(id)
    const el = document.getElementById(hash)
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    }
  }, [services.length])

  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.is_active !== false)
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    [services]
  )

  const categories = useMemo(() => {
    const set = new Set<string>(['সব'])
    activeServices.forEach((s) => {
      if (s.category) set.add(s.category)
    })
    return Array.from(set)
  }, [activeServices])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activeServices.filter((s) => {
      if (categoryFilter !== 'সব' && s.category !== categoryFilter) return false
      if (!q) return true
      return [
        s.titleBn,
        s.titleEn,
        s.category,
        s.descriptionBn,
        s.phone,
        s.phone_alt,
        s.email,
        s.location,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [activeServices, categoryFilter, search])

  return (
    <div className="space-y-6">
      {/* সার্চ ও ক্যাটাগরি ফিল্টার */}
      <section className="glass-card p-4 sm:p-5 space-y-3.5">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pick(
              'অ্যাম্বুলেন্স, মেডিকেল, ICT Cell, প্রক্টর বা ফোন নম্বর খুঁজুন...',
              'Search Ambulance, Medical, ICT Cell, Proctor or phone...'
            )}
            className="w-full rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)] transition"
          />
        </div>

        {categories.length > 2 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => {
              const active = categoryFilter === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={active ? { color: 'var(--theme-brand-contrast, #ffffff)' } : undefined}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition ${
                    active
                      ? 'border-[var(--theme-brand)] bg-[var(--theme-brand)] shadow'
                      : 'border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)]'
                  }`}
                >
                  {cat === 'সব' ? pick('সকল জরুরি সেবা', 'All Services') : cat}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* জরুরি সেবা কার্ড গ্রিড */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const safePhoto = item.photo_url ? normalizeImageInputUrl(item.photo_url) : ''
            const safeCover = item.cover_url ? normalizeImageInputUrl(item.cover_url) : ''
            const safeWebsite = normalizeWebUrl(item.website_url)
            const safeFb = normalizeWebUrl(item.fb_url)
            const isHighlighted = highlightedId === item.id

            return (
              <article
                key={item.id}
                id={`service-${item.id}`}
                className={`scroll-mt-24 glass-card overflow-hidden flex flex-col justify-between transition-all ${
                  isHighlighted ? 'ring-2 ring-[var(--theme-brand)]' : ''
                }`}
              >
                <div>
                  {/* কভার ছবি বা গ্রেডিয়েন্ট ব্যানার */}
                  <div
                    className={`hero-daylight-dark-surface relative h-32 w-full overflow-hidden bg-gradient-to-br ${
                      item.cover_gradient || 'from-rose-900 via-red-800 to-slate-900'
                    }`}
                  >
                    {safeCover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={safeCover}
                        alt={item.titleBn}
                        loading="lazy"
                        className="size-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    {item.category && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-black/70 backdrop-blur px-2.5 py-0.5 text-[10px] font-bold text-white border border-white/20">
                        {item.category}
                      </span>
                    )}
                  </div>

                  {/* লোগো / ছবি + শিরোনাম */}
                  <div className="px-5 pb-4">
                    <div className="-mt-9 relative z-10 mb-3 flex items-end justify-between gap-2">
                      <div className="size-16 rounded-2xl bg-[var(--theme-card-bg)] ring-4 ring-[var(--theme-card-bg)] border border-[var(--theme-card-border)] shadow-lg overflow-hidden flex items-center justify-center shrink-0">
                        {safePhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={safePhoto}
                            alt={item.titleBn}
                            loading="lazy"
                            className="size-full object-cover bg-white"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        ) : (
                          <span className="text-3xl leading-none" aria-hidden="true">
                            {item.icon_or_emoji || '🏥'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-serif text-lg font-bold text-[var(--theme-text-title)] leading-snug">
                        {pick(item.titleBn, item.titleEn || item.titleBn)}
                      </h2>
                      {item.titleEn && (
                        <p className="text-xs font-semibold text-[var(--theme-brand)]">
                          {item.titleEn}
                        </p>
                      )}
                    </div>

                    {item.descriptionBn && (
                      <p className="mt-2.5 text-xs sm:text-sm text-[var(--theme-text-body)] leading-relaxed">
                        {item.descriptionBn}
                      </p>
                    )}

                    {(item.service_hours || item.location) && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--theme-card-border)] space-y-1 text-[11px] text-[var(--theme-text-body)]">
                        {item.service_hours && (
                          <p className="flex items-center gap-1.5">
                            <Clock className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                            <span>{item.service_hours}</span>
                          </p>
                        )}
                        {item.location && (
                          <p className="flex items-center gap-1.5">
                            <MapPin className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                            <span>{item.location}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* যোগাযোগ ও ওয়েবসাইট/ফেসবুক অ্যাকশন বাটনসমূহ */}
                <div className="px-5 pb-5 pt-3 border-t border-[var(--theme-card-border)] space-y-2 text-xs">
                  {item.phone && (
                    <a
                      href={`tel:${item.phone.replace(/[^+\d]/g, '')}`}
                      style={{ color: '#ffffff' }}
                      className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 font-bold shadow-sm transition active:scale-98"
                    >
                      <Phone className="size-4 shrink-0" />
                      <span>{pick(`কল করুন: ${item.phone}`, `Call: ${item.phone}`)}</span>
                    </a>
                  )}

                  {item.phone_alt && (
                    <a
                      href={`tel:${item.phone_alt.replace(/[^+\d]/g, '')}`}
                      className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] font-bold transition"
                    >
                      <Phone className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                      <span>{pick(`বিকল্প: ${item.phone_alt}`, `Alt: ${item.phone_alt}`)}</span>
                    </a>
                  )}

                  {(item.email || safeFb || safeWebsite) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.email && (
                        <a
                          href={`mailto:${item.email}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] px-3 py-1.5 font-bold text-[var(--theme-text-title)] transition max-w-full"
                        >
                          <Mail className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                          <span className="truncate">{item.email}</span>
                        </a>
                      )}

                      {safeFb && (
                        <a
                          href={safeFb}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#ffffff' }}
                          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-500 px-3 py-1.5 font-bold shadow-2xs transition"
                        >
                          <span>Facebook</span>
                          <ExternalLink className="size-3" />
                        </a>
                      )}

                      {safeWebsite && (
                        <a
                          href={safeWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] hover:border-[var(--theme-brand)] px-3 py-1.5 font-bold text-[var(--theme-brand)] transition"
                        >
                          <Globe className="size-3.5" />
                          <span>{pick('ওয়েবসাইট', 'Website')}</span>
                          <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="glass-card p-12 text-center space-y-2">
          <ShieldAlert className="size-10 text-[var(--theme-brand)] mx-auto opacity-70" />
          <p className="text-base font-bold text-[var(--theme-text-title)]">
            {pick('কোনো জরুরি সেবা পাওয়া যায়নি।', 'No emergency services found.')}
          </p>
        </div>
      )}
    </div>
  )
}
