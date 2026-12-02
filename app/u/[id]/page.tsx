import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  GraduationCap,
  Building2,
  FileText,
  CheckCircle2,
  BookOpen,
  CreditCard,
  ShieldCheck,
  Droplet,
} from 'lucide-react'
import { SB_URL, SB_KEY, attachProfileAvatars, POSITIONS, type Profile, type Post } from '@/lib/sb'
import {
  parseBioMetadata,
  isPressCardEligible,
} from '@/lib/member-skills'
import { Tx } from '@/lib/i18n'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { NewsGrid } from '@/components/portal/news-card'
import type { CommunityPage } from '@/lib/pages'
import { DigitalIdCard, type DigitalMemberInfo } from '@/components/portal/digital-id-card'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

type PublicUserProfile = DigitalMemberInfo & {
  bio?: string | null
  office_section?: string | null
}

async function getProfileById(id: string): Promise<PublicUserProfile | null> {
  try {
    const [profRes, leadRes] = await Promise.all([
      fetch(
        `${SB_URL}/rest/v1/profiles?select=id,full_name,department,batch,role,user_type,designation,office_section,bio,newspaper_name,avatar_url,approved,created_at&id=eq.${encodeURIComponent(
          id
        )}&limit=1`,
        { headers: { apikey: SB_KEY }, cache: 'no-store' }
      ),
      fetch(
        `${SB_URL}/rest/v1/leaders?select=position&is_visible=eq.true&profile_id=eq.${encodeURIComponent(
          id
        )}&limit=1`,
        { headers: { apikey: SB_KEY }, cache: 'no-store' }
      ),
    ])

    if (!profRes.ok) return null
    const rows: Profile[] = await profRes.json()
    const profile = rows[0]
    if (!profile) return null

    let execPosBn: string | null = null
    if (leadRes.ok) {
      const leaders: Array<{ position: string }> = await leadRes.json()
      if (leaders[0]?.position) {
        const found = POSITIONS.find((p) => p.key === leaders[0].position)
        execPosBn = found?.bn || leaders[0].position
      }
    }

    const meta = parseBioMetadata(profile.bio)

    return {
      ...profile,
      executive_position_bn: execPosBn,
      blood_group: meta.bloodGroup,
      press_id: meta.pressId,
    }
  } catch {
    return null
  }
}

async function getUserPosts(userId: string): Promise<Post[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/posts?select=*&user_id=eq.${encodeURIComponent(userId)}&or=(hidden.is.null,hidden.eq.false)&order=created_at.desc&limit=30`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    )
    if (!res.ok) return []
    const rows: Post[] = await res.json()
    return await attachProfileAvatars(rows)
  } catch {
    return []
  }
}

async function getUserPages(userId: string): Promise<CommunityPage[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/community_pages?select=*&creator_id=eq.${encodeURIComponent(userId)}&is_active=eq.true&order=created_at.desc`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    )
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const p = await getProfileById(id)
  if (!p) return { title: 'প্রোফাইল পাওয়া যায়নি' }
  const { bioText } = parseBioMetadata(p.bio)
  return {
    title: `${p.full_name} | MBSTU প্রোফাইল`,
    description: bioText || `${p.full_name}-এর মাভাবিপ্রবি প্রোফাইল`,
  }
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [profile, posts, pages, settings] = await Promise.all([
    getProfileById(id),
    getUserPosts(id),
    getUserPages(id),
    getSiteSettings(),
  ])

  if (!profile) notFound()

  const b = settings.branding
  const roleBadge = (() => {
    switch (profile.user_type) {
      case 'teacher':
        return <Tx bn="👨‍🏫 শিক্ষক" en="👨‍🏫 Faculty Member" />
      case 'staff':
        return <Tx bn="💼 কর্মকর্তা" en="💼 University Staff" />
      case 'reporter':
        return <Tx bn="📰 ক্যাম্পাস সাংবাদিক" en="📰 Campus Journalist" />
      default:
        return <Tx bn="🎓 শিক্ষার্থী" en="🎓 Student" />
    }
  })()

  const parsedBio = parseBioMetadata(profile.bio)
  const execPosEn = profile.executive_position_bn
    ? POSITIONS.find((p) => p.bn === profile.executive_position_bn)?.en ||
      profile.executive_position_bn
    : null
  const pressEligible = isPressCardEligible(profile)

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-5xl px-4 space-y-6">

          <BackNavigation
            items={[
              { label: <Tx bn="ক্যাম্পাস প্রোফাইল" en="Campus Profile" /> },
              { label: profile.full_name },
            ]}
          />

          {/* প্রোফাইল হেডার কার্ড */}
          <div className="glass-card relative overflow-hidden p-6 sm:p-8 rounded-3xl border border-[var(--theme-card-border)] shadow-xl">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* অ্যাভাটার */}
              <div className="relative size-28 sm:size-32 rounded-full ring-4 ring-[var(--theme-brand)] shadow-xl overflow-hidden shrink-0 bg-slate-900 flex items-center justify-center">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt={profile.full_name} className="size-full object-cover object-top" />
                ) : (
                  <div className="size-full bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center text-4xl font-bold">
                    {profile.full_name.charAt(0)}
                  </div>
                )}
              </div>

              {/* পরিচিতি */}
              <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--theme-text-title)] leading-snug">
                    {profile.full_name}
                  </h1>
                  {profile.role === 'admin' && (
                    <span className="inline-flex items-center gap-1 bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)] px-2.5 py-0.5 rounded-full text-xs font-bold">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      <span><Tx bn="অ্যাডমিন" en="Admin" /></span>
                    </span>
                  )}
                  {pressEligible && (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-emerald-300 border border-emerald-500/35 px-2.5 py-0.5 rounded-full text-xs font-bold">
                      <ShieldCheck className="size-3.5 shrink-0" />
                      <span><Tx bn="ভেরিফাইড সদস্য" en="Verified Member" /></span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                  <span className="bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)] font-bold px-3 py-1 rounded-full">
                    {roleBadge}
                  </span>
                  {profile.executive_position_bn && (
                    <span className="bg-amber-500/15 text-amber-800 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-amber-300 border border-amber-500/35 px-3 py-1 rounded-full font-bold">
                      ⭐ <Tx bn={profile.executive_position_bn} en={execPosEn || profile.executive_position_bn} />
                    </span>
                  )}
                  {profile.designation && (
                    <span className="bg-[var(--theme-surface-2)] text-[var(--theme-text-body)] border border-[var(--theme-card-border)] px-3 py-1 rounded-full font-semibold">
                      {profile.designation}
                    </span>
                  )}
                  {parsedBio.bloodGroup && (
                    <span className="inline-flex items-center gap-1 bg-rose-500/15 text-rose-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-rose-300 border border-rose-500/35 px-2.5 py-1 rounded-full font-bold">
                      <Droplet className="size-3" />
                      <span>{parsedBio.bloodGroup}</span>
                    </span>
                  )}
                </div>

                {(profile.department || profile.office_section) && (
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-[var(--theme-text-body)] pt-0.5">
                    {profile.department && (
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <GraduationCap className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                        <span>
                          {profile.department}
                          {profile.batch ? ` (${profile.batch})` : ''}
                        </span>
                      </span>
                    )}
                    {profile.office_section && (
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Building2 className="size-3.5 text-[var(--theme-brand)] shrink-0" />
                        <span>{profile.office_section}</span>
                      </span>
                    )}
                  </div>
                )}

                {parsedBio.bioText && (
                  <p className="text-xs sm:text-sm text-[var(--theme-text-body)] leading-relaxed pt-1 max-w-2xl whitespace-pre-line">
                    {parsedBio.bioText}
                  </p>
                )}

                {parsedBio.skills.length > 0 && (
                  <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-1">
                    {parsedBio.skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--theme-brand)]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                )}

                {profile.newspaper_name && (
                  <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-xs font-bold">
                    <span className="bg-[var(--theme-surface-2)] border border-[var(--theme-card-border)] px-3 py-1.5 rounded-xl text-[var(--theme-text-title)]">
                      📰 {profile.newspaper_name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ডিজিটাল প্রেস আইডি কার্ড ও সনদ সেকশন — শুধুমাত্র অনুমোদিত সাংবাদিক ও পরিষদ সদস্যদের জন্য */}
          {pressEligible && (
            <div className="glass-card p-5 sm:p-8 space-y-4">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[var(--theme-text-title)] border-b border-[var(--theme-card-border)] pb-2.5 flex items-center gap-2">
                <CreditCard className="size-5 text-[var(--theme-brand)]" />
                <span>
                  <Tx
                    bn="অফিশিয়াল ডিজিটাল প্রেস কার্ড ও সদস্যতা সনদ"
                    en="Official Digital Press Card & Certificate"
                  />
                </span>
              </h2>
              <p className="text-xs text-[var(--theme-text-body)]">
                <Tx
                  bn="মাভাবিপ্রবি রিপোর্টার্স ইউনিটির এই কার্ডটি যেকোনো স্থানে স্ক্যান করে সত্যতা যাচাই করা যাবে।"
                  en="Scan the QR code on this card anywhere to verify official membership status."
                />
              </p>

              <div className="pt-2">
                <DigitalIdCard
                  member={profile}
                  orgNameBn={b.orgNameBn}
                  orgNameEn={b.orgNameEn}
                  orgLogoUrl={b.orgLogoUrl}
                />
              </div>
            </div>
          )}

          {/* ব্যবহারকারীর নিজস্ব পেজসমূহ */}
          {pages.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[var(--theme-text-title)] flex items-center gap-2 border-b border-[var(--theme-card-border)] pb-2">
                <FileText className="size-5 text-[var(--theme-brand)]" />
                <span>
                  <Tx
                    bn={`অফিসিয়াল কমিউনিটি পেজসমূহ (${pages.length})`}
                    en={`Official Community Pages (${pages.length})`}
                  />
                </span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pages.map((pg) => (
                  <Link
                    key={pg.id}
                    href={`/p/${pg.slug}`}
                    className="glass-card p-4 rounded-2xl flex items-center gap-3 hover:border-[var(--theme-brand)] transition"
                  >
                    {pg.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pg.avatar_url} alt="" className="size-12 rounded-full object-cover border border-[var(--theme-card-border)]" />
                    ) : (
                      <div className="size-12 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center text-lg">
                        {pg.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="font-bold text-sm truncate text-[var(--theme-text-title)]">{pg.name}</p>
                        {pg.is_verified && <CheckCircle2 className="size-3.5 fill-blue-500 text-white shrink-0" />}
                      </div>
                      <p className="text-xs text-[var(--theme-brand)] font-mono">/p/{pg.slug}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ব্যবহারকারীর প্রকাশিত পোস্টসমূহ */}
          <div className="space-y-4 pt-2">
            <h2 className="text-lg font-bold text-[var(--theme-text-title)] flex items-center gap-2 border-b border-[var(--theme-card-border)] pb-2">
              <BookOpen className="size-5 text-[var(--theme-brand)]" />
              <span>
                <Tx
                  bn={`প্রকাশিত পোস্ট ও প্রতিবেদন (${posts.length})`}
                  en={`Published Posts & Reports (${posts.length})`}
                />
              </span>
            </h2>
            {posts.length > 0 ? (
              <NewsGrid posts={posts} />
            ) : (
              <div className="glass-card p-10 text-center text-[var(--theme-text-body)] opacity-75 text-sm">
                <Tx bn="এখনো কোনো পোস্ট প্রকাশিত হয়নি।" en="No posts have been published yet." />
              </div>
            )}
          </div>

        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
