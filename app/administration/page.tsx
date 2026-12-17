import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, Mail, Phone, UserCheck } from 'lucide-react'
import { getAdministrationOfficials, ADMIN_CATEGORIES, type AdministrationOfficial } from '@/lib/administration'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'MBSTU Administration | মাভাবিপ্রবি প্রশাসন',
  description: 'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের শীর্ষ প্রশাসন, প্রশাসনিক দপ্তরসমূহ এবং বিশেষায়িত সেলের কর্মকর্তা ও দায়িত্বপ্রাপ্ত ব্যক্তিবর্গের তালিকা।',
}

type SearchParamsInput = Record<string, string | string[] | undefined>

function readParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return (val[0] || '').trim()
  return (val || '').trim()
}

function matchesOfficeName(officialOffice: string, targetOffice: string): boolean {
  const a = officialOffice.trim().toLowerCase()
  const b = targetOffice.trim().toLowerCase()
  if (!a || !b) return false
  if (a === b) return true
  const bShort = b.split('(')[0].trim()
  const aShort = a.split('(')[0].trim()
  return Boolean(bShort && aShort && (a.includes(bShort) || b.includes(aShort)))
}

function OfficialCard({ official }: { official: AdministrationOfficial }) {
  return (
    <div className="glass-card flex flex-col justify-between p-5 text-white">
      <div className="space-y-3">
        <div className="flex items-start gap-3.5">
          {official.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={official.photo_url}
              alt={official.name}
              className="size-16 rounded-full object-cover border-2 border-cyan-400/50 shadow-md shrink-0 bg-slate-900"
            />
          ) : (
            <div className="size-16 rounded-full bg-white/10 text-cyan-300 flex items-center justify-center text-2xl font-bold border border-white/20 shrink-0">
              👤
            </div>
          )}

          <div className="min-w-0 flex-1">
            <span className="text-[10px] bg-white/15 text-cyan-200 font-bold px-2 py-0.5 rounded-full border border-white/20 truncate block max-w-fit">
              {official.office_name}
            </span>
            <h3 className="font-serif text-base font-bold text-white mt-1 leading-snug">
              {official.name}
            </h3>
            <p className="text-xs font-semibold text-cyan-300">{official.designation}</p>
          </div>
        </div>

        {official.bio && (
          <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed border-t border-white/10 pt-2 line-clamp-3">
            {official.bio}
          </p>
        )}
      </div>

      {(official.email || official.phone) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
          {official.phone && (
            <a
              href={`tel:${official.phone}`}
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-3 py-1 font-semibold hover:opacity-90 transition shadow-sm"
            >
              <Phone className="size-3" /> কল করুন
            </a>
          )}
          {official.email && (
            <a
              href={`mailto:${official.email}`}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 text-white px-3 py-1 hover:bg-white/25 transition font-semibold truncate max-w-[170px]"
            >
              <Mail className="size-3 shrink-0 text-cyan-300" /> <span className="truncate">{official.email}</span>
            </a>
          )}
        </div>
      )}
    </div>
  )
}

export default async function AdministrationPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParamsInput> | SearchParamsInput
}) {
  const sp = searchParams ? await Promise.resolve(searchParams) : {}
  const catParam = readParam(sp.cat)
  const officeParam = readParam(sp.office)

  const [officials, settings] = await Promise.all([
    getAdministrationOfficials(),
    getSiteSettings(),
  ])

  const banner = settings.behaviorAndPages.subPages.administration

  const grouped: Record<string, AdministrationOfficial[]> = {}
  ADMIN_CATEGORIES.forEach((cat) => {
    grouped[cat] = officials.filter((o) => o.category === cat)
  })

  const selectedCat = ADMIN_CATEGORIES.find((c) => c === catParam) || ''
  const selectedOffice = officeParam
  const hasFilter = Boolean(selectedCat || selectedOffice)

  const officeMatches = selectedOffice
    ? officials.filter(
        (o) =>
          (!selectedCat || o.category === selectedCat) &&
          matchesOfficeName(o.office_name, selectedOffice)
      )
    : []

  const categoryList = selectedCat ? grouped[selectedCat] || [] : []
  const remainingInCat = selectedOffice
    ? categoryList.filter((o) => !matchesOfficeName(o.office_name, selectedOffice))
    : categoryList

  const breadcrumbItems = hasFilter
    ? [
        { label: 'বিশ্ববিদ্যালয়' },
        { label: 'প্রশাসন', href: '/administration' },
        { label: selectedOffice || selectedCat },
      ]
    : [
        { label: 'বিশ্ববিদ্যালয়' },
        { label: 'প্রশাসন' },
      ]

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 space-y-6">

          <BackNavigation items={breadcrumbItems} />

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900/90 via-indigo-950 to-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-white/20 text-center">
            {banner.eyebrow && (
              <span className="inline-block px-3.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider mb-2 shadow">
                {banner.eyebrow}
              </span>
            )}
            <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight drop-shadow-md">
              {banner.title || 'MBSTU Administration (মাভাবিপ্রবি প্রশাসন)'}
            </h1>
            {banner.subtitle && (
              <p className="text-white/80 text-xs sm:text-sm font-medium mt-1.5 max-w-2xl mx-auto">
                {banner.subtitle}
              </p>
            )}
          </div>

          {hasFilter && (
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white border border-cyan-400/40">
              <div className="text-xs sm:text-sm">
                <span className="text-white/75">নির্বাচিত বিভাগ/দপ্তর: </span>
                <span className="font-bold text-cyan-300">{selectedOffice || selectedCat}</span>
              </div>
              <Link
                href="/administration"
                className="inline-flex items-center rounded-full bg-cyan-400 text-slate-950 px-3.5 py-1 text-xs font-bold hover:opacity-90 transition"
              >
                সকল দপ্তর ও বিভাগ দেখুন
              </Link>
            </div>
          )}

          {hasFilter ? (
            <>
              {selectedOffice && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-cyan-400/40 pb-2">
                    <Building2 className="size-5 text-cyan-400" />
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-white drop-shadow">
                      {selectedOffice}
                    </h2>
                    <span className="ml-auto text-xs bg-white/15 text-cyan-300 font-bold px-3 py-0.5 rounded-full border border-white/20">
                      {officeMatches.length} জন
                    </span>
                  </div>

                  {officeMatches.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {officeMatches.map((official) => (
                        <OfficialCard key={official.id} official={official} />
                      ))}
                    </div>
                  ) : (
                    <div className="glass-card p-8 text-center space-y-2 border border-white/20">
                      <UserCheck className="size-8 text-white/50 mx-auto" />
                      <p className="text-sm sm:text-base font-bold text-white">
                        &ldquo;{selectedOffice}&rdquo;-এ এখনো কোনো কর্মকর্তার তথ্য যুক্ত করা হয়নি।
                      </p>
                    </div>
                  )}
                </section>
              )}

              {selectedCat && (selectedOffice ? remainingInCat.length > 0 : true) && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-white/20 pb-2">
                    <Building2 className="size-5 text-cyan-400" />
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-white drop-shadow">
                      {selectedOffice ? `${selectedCat}-এর অন্যান্য দপ্তর` : selectedCat}
                    </h2>
                    <span className="ml-auto text-xs bg-white/15 text-cyan-300 font-bold px-3 py-0.5 rounded-full border border-white/20">
                      {remainingInCat.length} জন
                    </span>
                  </div>

                  {remainingInCat.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {remainingInCat.map((official) => (
                        <OfficialCard key={official.id} official={official} />
                      ))}
                    </div>
                  ) : (
                    !selectedOffice && (
                      <div className="glass-card p-8 text-center space-y-2 border border-white/20">
                        <UserCheck className="size-8 text-white/50 mx-auto" />
                        <p className="text-sm sm:text-base font-bold text-white">
                          &ldquo;{selectedCat}&rdquo; স্তরে এখনো কোনো কর্মকর্তার তথ্য যুক্ত করা হয়নি।
                        </p>
                      </div>
                    )
                  )}
                </section>
              )}
            </>
          ) : (
            <>
              {ADMIN_CATEGORIES.map((cat) => {
                const list = grouped[cat] || []
                if (list.length === 0) return null

                return (
                  <section key={cat} className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/20 pb-2">
                      <Building2 className="size-5 text-cyan-400" />
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white drop-shadow">{cat}</h2>
                      <span className="ml-auto text-xs bg-white/15 text-cyan-300 font-bold px-3 py-0.5 rounded-full border border-white/20">
                        {list.length} জন
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {list.map((official) => (
                        <OfficialCard key={official.id} official={official} />
                      ))}
                    </div>
                  </section>
                )
              })}

              {officials.length === 0 && (
                <div className="glass-card p-12 text-center space-y-2">
                  <UserCheck className="size-10 text-white/50 mx-auto" />
                  <p className="text-base font-bold text-white">এখনো প্রশাসনিক কর্মকর্তাদের তথ্য যুক্ত করা হয়নি।</p>
                </div>
              )}
            </>
          )}

          <div className="pt-4 border-t border-white/15">
            <BackNavigation fallbackHref="/" showHome={true} />
          </div>

        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
