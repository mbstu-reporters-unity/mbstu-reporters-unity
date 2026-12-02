import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ExternalLink,
  User,
  Sparkles,
  Search,
  Droplet,
} from 'lucide-react'
import { SB_URL, SB_KEY, POSITIONS } from '@/lib/sb'
import { getSiteSettings } from '@/lib/site-settings'
import {
  parseBioMetadata,
  getMemberSerialCode,
  isPressCardEligible,
} from '@/lib/member-skills'
import { Tx } from '@/lib/i18n'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { DigitalIdCard, type DigitalMemberInfo } from '@/components/portal/digital-id-card'

export const dynamic = 'force-dynamic'

type VerifiedMemberInfo = DigitalMemberInfo & {
  blood_group?: string | null
  press_id?: string | null
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function fetchMemberVerification(rawId: string): Promise<VerifiedMemberInfo | null> {
  try {
    const clean = decodeURIComponent(rawId || '').trim()
    if (!clean) return null

    let profile: (DigitalMemberInfo & { bio?: string | null }) | null = null

    if (UUID_RE.test(clean)) {
      const profRes = await fetch(
        `${SB_URL}/rest/v1/profiles?select=id,full_name,department,batch,role,user_type,designation,bio,newspaper_name,avatar_url,approved,created_at&id=eq.${encodeURIComponent(
          clean
        )}&limit=1`,
        { headers: { apikey: SB_KEY }, cache: 'no-store' }
      )
      if (profRes.ok) {
        const rows = await profRes.json()
        profile = rows?.[0] || null
      }
    } else {
      const normalized = clean.toUpperCase()
      const hexPart = normalized.replace(/^MBSTURU-/, '')
      const listRes = await fetch(
        `${SB_URL}/rest/v1/profiles?select=id,full_name,department,batch,role,user_type,designation,bio,newspaper_name,avatar_url,approved,created_at&limit=500`,
        { headers: { apikey: SB_KEY }, cache: 'no-store' }
      )
      if (listRes.ok) {
        const rows: Array<DigitalMemberInfo & { bio?: string | null }> = await listRes.json()
        profile =
          rows.find((row) => {
            const meta = parseBioMetadata(row.bio)
            const code = getMemberSerialCode(row.id, meta.pressId)
            if (code === normalized) return true
            if (
              hexPart.length >= 6 &&
              row.id.replace(/-/g, '').toUpperCase().startsWith(hexPart)
            ) {
              return true
            }
            return false
          }) || null
      }
    }

    if (!profile) return null

    const meta = parseBioMetadata(profile.bio)
    let execPosBn: string | null = null

    try {
      const leadRes = await fetch(
        `${SB_URL}/rest/v1/leaders?select=position&is_visible=eq.true&profile_id=eq.${encodeURIComponent(
          profile.id
        )}&limit=1`,
        { headers: { apikey: SB_KEY }, cache: 'no-store' }
      )
      if (leadRes.ok) {
        const leaders: Array<{ position: string }> = await leadRes.json()
        if (leaders[0]?.position) {
          const found = POSITIONS.find((p) => p.key === leaders[0].position)
          execPosBn = found?.bn || leaders[0].position
        }
      }
    } catch {}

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const member = await fetchMemberVerification(id)
  return {
    title: member
      ? `${member.full_name} — সদস্য যাচাই | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি`
      : 'সদস্য ও প্রেস কার্ড যাচাই | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
    description:
      'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটির ডিজিটাল প্রেস আইডি কার্ড ও সদস্যপদ যাচাইকরণ পাতা।',
  }
}

export default async function VerifyMemberPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [member, settings] = await Promise.all([
    fetchMemberVerification(id),
    getSiteSettings(),
  ])

  const b = settings.branding
  const serialCode = member
    ? getMemberSerialCode(member.id, member.press_id)
    : decodeURIComponent(id).trim()

  const eligibleForPressCard = member ? isPressCardEligible(member) : false

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-4xl px-4 space-y-6">
          <div className="print:hidden">
            <BackNavigation
              items={[
                { label: <Tx bn="সদস্য ডিরেক্টরি" en="Member Directory" />, href: '/members' },
                { label: <Tx bn="সদস্য যাচাই" en="Verify Member" />, href: '/verify-member' },
                { label: serialCode },
              ]}
            />
          </div>

          {!member ? (
            /* অবৈধ বা খুঁজে না পাওয়া আইডি */
            <div className="hero-daylight-dark-surface rounded-3xl border-2 border-rose-500/60 bg-gradient-to-br from-rose-950 via-slate-900 to-slate-950 p-8 sm:p-12 text-center text-white space-y-4 shadow-2xl">
              <div className="size-16 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300 flex items-center justify-center mx-auto">
                <XCircle className="size-9" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-rose-300">
                <Tx bn="সদস্যপদ যাচাই করা যায়নি (Invalid ID)" en="Invalid Member ID" />
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 max-w-lg mx-auto leading-relaxed">
                <Tx
                  bn={
                    <>
                      প্রদত্ত পরিচয়পত্র বা কোডটি (<span className="font-mono font-bold text-white">{serialCode}</span>) আমাদের অনুমোদিত সদস্য ডাটাবেজে পাওয়া যায়নি। এটি ভুয়া অথবা বাতিলকৃত পরিচয়পত্র হতে পারে।
                    </>
                  }
                  en={
                    <>
                      The provided ID or code (<span className="font-mono font-bold text-white">{serialCode}</span>) was not found in our official member registry.
                    </>
                  }
                />
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                <Link
                  href="/verify-member"
                  className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-5 py-2 text-xs font-bold"
                >
                  <Search className="size-3.5" />
                  <span><Tx bn="আবার যাচাই করুন" en="Verify Another ID" /></span>
                </Link>
                <Link
                  href="/members"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white px-5 py-2 text-xs font-bold"
                >
                  <span><Tx bn="সদস্য ডিরেক্টরি দেখুন" en="Member Directory" /></span>
                </Link>
              </div>
            </div>
          ) : !member.approved ? (
            /* অনুমোদন স্থগিত বা পেন্ডিং */
            <div className="hero-daylight-dark-surface rounded-3xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-950 via-slate-900 to-slate-950 p-8 sm:p-12 text-center text-white space-y-4 shadow-2xl">
              <div className="size-16 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center mx-auto">
                <ShieldAlert className="size-9" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-amber-300">
                <Tx bn="সদস্যপদ বর্তমানে সক্রিয় নয়" en="Membership Currently Inactive" />
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 max-w-lg mx-auto leading-relaxed">
                <Tx
                  bn={
                    <>
                      <b className="text-white">{member.full_name}</b>-এর সদস্যপদ বর্তমানে অনুমোদিত বা সক্রিয় অবস্থায় নেই। বিস্তারিত জানতে প্রশাসনিক দপ্তরের সাথে যোগাযোগ করুন।
                    </>
                  }
                  en={
                    <>
                      The membership of <b className="text-white">{member.full_name}</b> is currently inactive or pending approval.
                    </>
                  }
                />
              </p>
            </div>
          ) : !eligibleForPressCard ? (
            /* সাধারণ শিক্ষার্থী বা নন-প্রেস ব্যবহারকারী — কোনো ভুয়া PRESS কার্ড পাবে না */
            <div className="hero-daylight-dark-surface rounded-3xl border-2 border-cyan-400/50 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 p-7 sm:p-10 text-center text-white space-y-4 shadow-2xl">
              <div className="size-14 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 flex items-center justify-center mx-auto">
                <ShieldCheck className="size-8" />
              </div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-white">
                {member.full_name}
              </h1>
              <span className="inline-block rounded-full bg-amber-400/20 border border-amber-300/50 px-3.5 py-1 text-xs font-bold text-amber-200">
                <Tx
                  bn="সাধারণ পোর্টাল ব্যবহারকারী — প্রেস কার্ডধারী নন"
                  en="General Portal Account — Not a Press Card Holder"
                />
              </span>
              <p className="text-xs sm:text-sm text-slate-200 max-w-lg mx-auto leading-relaxed">
                <Tx
                  bn="এই অ্যাকাউন্টটি মাভাবিপ্রবি রিপোর্টার্স ইউনিটির অনুমোদিত সাংবাদিক বা কার্যনির্বাহী পরিষদের প্রেস কার্ডের অন্তর্ভুক্ত নয়।"
                  en="This account is a general portal user and is not an authorised Press ID card holder of MBSTU Reporters' Unity."
                />
              </p>
              <div className="pt-2">
                <Link
                  href={`/u/${member.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-5 py-2 text-xs font-bold"
                >
                  <User className="size-3.5" />
                  <span><Tx bn="পোর্টাল প্রোফাইল দেখুন" en="View Portal Profile" /></span>
                </Link>
              </div>
            </div>
          ) : (
            /* অনুমোদিত ও যাচাইকৃত সাংবাদিক / পরিষদ সদস্য */
            <div className="space-y-6">
              {/* ১. সংক্ষিপ্ত ও পরিষ্কার ভেরিফিকেশন স্ট্যাটাস হেডার (হাই কনট্রাস্ট — কোনো লেখা অদৃশ্য হবে না) */}
              <div className="hero-daylight-dark-surface rounded-3xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-950 via-slate-900 to-blue-950 p-5 sm:p-6 text-white shadow-2xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/15 pb-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400 text-slate-950 px-3.5 py-1 text-xs font-extrabold shadow">
                    <CheckCircle2 className="size-4" />
                    <span>
                      <Tx bn="যাচাইকৃত সদস্য • OFFICIALLY VERIFIED" en="OFFICIALLY VERIFIED MEMBER" />
                    </span>
                  </span>
                  <span className="font-mono text-xs font-bold text-cyan-200 bg-white/10 px-3 py-1 rounded-full border border-white/20">
                    ID: {serialCode}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h1 className="font-serif text-xl sm:text-2xl font-bold text-white leading-snug">
                      {member.full_name}
                    </h1>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      <Tx
                        bn="এই ডিজিটাল প্রেস আইডি ও সদস্যপদ মাভাবিপ্রবি রিপোর্টার্স ইউনিটির অফিশিয়াল রেজিস্ট্রি থেকে সরাসরি যাচাইকৃত।"
                        en="This digital Press ID and membership have been directly verified from the official registry of MBSTU Reporters' Unity."
                      />
                    </p>
                    {member.blood_group && (
                      <p className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 mt-1">
                        <Droplet className="size-3" />
                        <span>
                          <Tx bn={`রক্তের গ্রুপ: ${member.blood_group}`} en={`Blood Group: ${member.blood_group}`} />
                        </span>
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/u/${member.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 px-4 py-2 text-xs font-extrabold shadow transition"
                  >
                    <User className="size-3.5" />
                    <span><Tx bn="পোর্টফোলিও ও সংবাদ দেখুন" en="View Portfolio & Reports" /></span>
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              </div>

              {/* ২. ডিজিটাল প্রেস আইডি কার্ড ও সনদপত্র */}
              <div className="glass-card rounded-3xl p-5 sm:p-7 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--theme-card-border)] pb-2.5 print:hidden">
                  <h2 className="font-serif text-base sm:text-lg font-bold text-[var(--theme-text-title)] flex items-center gap-2">
                    <Sparkles className="size-4 text-[var(--theme-brand)]" />
                    <span>
                      <Tx bn="ডিজিটাল প্রেস কার্ড ও সনদপত্র" en="Digital Press Card & Certificate" />
                    </span>
                  </h2>
                </div>

                <DigitalIdCard
                  member={member}
                  orgNameBn={b.orgNameBn}
                  orgNameEn={b.orgNameEn}
                  orgLogoUrl={b.orgLogoUrl}
                  hideVerifyLink
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--theme-card-border)] print:hidden">
            <BackNavigation fallbackHref="/" />
          </div>
        </div>
      </main>
      <div className="print:hidden">
        <SiteFooter />
        <BackToTop />
      </div>
    </>
  )
}
