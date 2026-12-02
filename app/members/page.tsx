'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Users,
  Search,
  GraduationCap,
  Newspaper,
  ShieldCheck,
  UserCheck,
  ExternalLink,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Droplet,
  QrCode,
} from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { SB_URL, SB_KEY, POSITIONS } from '@/lib/sb'
import {
  MEMBER_SKILLS,
  parseBioMetadata,
  getMemberSerialCode,
  isPressCardEligible,
} from '@/lib/member-skills'
import { useLang, Tx } from '@/lib/i18n'

interface PublicMember {
  id: string
  full_name: string
  department: string | null
  batch: string | null
  newspaper_name: string | null
  avatar_url: string | null
  role: string
  user_type: string
  designation?: string | null
  bio?: string | null
  approved?: boolean
  executive_position_bn?: string | null
  created_at: string
}

const FALLBACK_MEMBERS: PublicMember[] = [
  {
    id: 'demo-1',
    full_name: 'মো. তানভীর আহমেদ',
    department: 'কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং',
    batch: '১৮তম ব্যাচ',
    newspaper_name: 'দৈনিক প্রথম আলো',
    avatar_url: null,
    role: 'moderator',
    user_type: 'reporter',
    approved: true,
    bio: '[[SKILLS:সংবাদ লেখা|অনুসন্ধানী রিপোর্টিং]]',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-2',
    full_name: 'সাদিয়া ইসলাম',
    department: 'ফার্মেসি বিভাগ',
    batch: '১৯তম ব্যাচ',
    newspaper_name: 'দৈনিক যুগান্তর',
    avatar_url: null,
    role: 'user',
    user_type: 'reporter',
    approved: true,
    bio: '[[SKILLS:ফটোগ্রাফি|ফিচার ও কলাম]]',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-3',
    full_name: 'ড. মো. রেজাউল করিম',
    department: 'টেক্সটাইল ইঞ্জিনিয়ারিং বিভাগ',
    batch: null,
    newspaper_name: null,
    avatar_url: null,
    role: 'user',
    user_type: 'teacher',
    approved: true,
    designation: 'অধ্যাপক ও কলামিস্ট',
    bio: '[[SKILLS:ফিচার ও কলাম]]',
    created_at: new Date().toISOString(),
  },
]

type FilterRole = 'all' | 'reporter' | 'moderator' | 'teacher'

export default function MembersDirectoryPage() {
  const { lang, pick } = useLang()
  const [members, setMembers] = useState<PublicMember[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<FilterRole>('all')
  const [deptFilter, setDeptFilter] = useState<string>('সব')
  const [skillFilter, setSkillFilter] = useState<string>('সব')

  async function loadApprovedMembers() {
    setLoading(true)
    try {
      const [profRes, leadRes] = await Promise.all([
        fetch(
          `${SB_URL}/rest/v1/profiles?select=id,full_name,department,batch,newspaper_name,avatar_url,role,user_type,designation,bio,approved,created_at&approved=eq.true&order=created_at.asc`,
          {
            headers: {
              apikey: SB_KEY,
              Authorization: `Bearer ${SB_KEY}`,
            },
            cache: 'no-store',
          }
        ),
        fetch(
          `${SB_URL}/rest/v1/leaders?select=profile_id,position&is_visible=eq.true`,
          {
            headers: {
              apikey: SB_KEY,
              Authorization: `Bearer ${SB_KEY}`,
            },
            cache: 'no-store',
          }
        ).catch(() => null),
      ])

      const leaderMap = new Map<string, string>()
      if (leadRes && leadRes.ok) {
        const leaderRows: Array<{ profile_id: string; position: string }> =
          await leadRes.json().catch(() => [])
        if (Array.isArray(leaderRows)) {
          leaderRows.forEach((l) => {
            if (l.profile_id && l.position) {
              const found = POSITIONS.find((p) => p.key === l.position)
              leaderMap.set(l.profile_id, found?.bn || l.position)
            }
          })
        }
      }

      if (profRes.ok) {
        const rows: PublicMember[] = await profRes.json()
        if (Array.isArray(rows) && rows.length > 0) {
          const unityMembers = rows
            .filter(
              (m) =>
                m.user_type === 'reporter' ||
                m.user_type === 'teacher' ||
                m.role === 'admin' ||
                m.role === 'moderator' ||
                Boolean(m.newspaper_name) ||
                leaderMap.has(m.id)
            )
            .map((m) => ({
              ...m,
              executive_position_bn: leaderMap.get(m.id) || null,
            }))
          setMembers(unityMembers.length > 0 ? unityMembers : rows)
        } else {
          setMembers(FALLBACK_MEMBERS)
        }
      } else {
        setMembers(FALLBACK_MEMBERS)
      }
    } catch {
      setMembers(FALLBACK_MEMBERS)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadApprovedMembers()
  }, [])

  const enrichedMembers = useMemo(() => {
    return members.map((m) => {
      const parsed = parseBioMetadata(m.bio)
      const pressEligible = isPressCardEligible({
        approved: m.approved ?? true,
        role: m.role,
        user_type: m.user_type,
        executive_position_bn: m.executive_position_bn,
        press_id: parsed.pressId,
      })
      const serialCode = getMemberSerialCode(m.id, parsed.pressId)
      return {
        ...m,
        cleanBio: parsed.bioText,
        skills: parsed.skills,
        bloodGroup: parsed.bloodGroup,
        pressId: parsed.pressId,
        serialCode,
        pressEligible,
      }
    })
  }, [members])

  const departments = useMemo(() => {
    const set = new Set<string>(['সব'])
    enrichedMembers.forEach((m) => {
      if (m.department && m.department.trim()) set.add(m.department.trim())
    })
    return Array.from(set)
  }, [enrichedMembers])

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedMembers.filter((m) => {
      if (activeFilter === 'reporter' && m.user_type !== 'reporter' && !m.newspaper_name) {
        return false
      }
      if (activeFilter === 'moderator' && m.role !== 'admin' && m.role !== 'moderator') {
        return false
      }
      if (activeFilter === 'teacher' && m.user_type !== 'teacher') {
        return false
      }
      if (deptFilter !== 'সব' && (m.department || '').trim() !== deptFilter) {
        return false
      }
      if (skillFilter !== 'সব' && !m.skills.includes(skillFilter)) {
        return false
      }

      if (!q) return true

      return [
        m.full_name,
        m.department,
        m.batch,
        m.newspaper_name,
        m.designation,
        m.executive_position_bn,
        m.serialCode,
        m.bloodGroup,
        ...m.skills,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    })
  }, [enrichedMembers, activeFilter, deptFilter, skillFilter, search])

  const counts = useMemo(() => {
    return {
      all: members.length,
      reporter: members.filter((m) => m.user_type === 'reporter' || Boolean(m.newspaper_name)).length,
      moderator: members.filter((m) => m.role === 'admin' || m.role === 'moderator').length,
      teacher: members.filter((m) => m.user_type === 'teacher').length,
    }
  }, [members])

  const resolveBadge = (m: PublicMember) => {
    if (m.executive_position_bn) {
      const posEn = POSITIONS.find((p) => p.bn === m.executive_position_bn)?.en || m.executive_position_bn
      return {
        label: pick(m.executive_position_bn, posEn),
        cls: 'bg-amber-500/15 text-amber-800 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-amber-300 border-amber-500/35',
      }
    }
    if (m.role === 'admin') {
      return {
        label: pick('প্রধান অ্যাডমিন', 'Chief Admin'),
        cls: 'bg-purple-500/15 text-purple-800 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-purple-300 border-purple-500/35',
      }
    }
    if (m.role === 'moderator') {
      return {
        label: pick('মডারেটর', 'Moderator'),
        cls: 'bg-blue-500/15 text-blue-800 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-blue-300 border-blue-500/35',
      }
    }
    if (m.user_type === 'teacher') {
      return {
        label: pick('শিক্ষক কলামিস্ট', 'Faculty Columnist'),
        cls: 'bg-indigo-500/15 text-indigo-800 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-indigo-300 border-indigo-500/35',
      }
    }
    if (m.user_type === 'reporter' || m.newspaper_name) {
      return {
        label: pick('ক্যাম্পাস প্রতিনিধি', 'Campus Reporter'),
        cls: 'bg-emerald-500/15 text-emerald-800 [html:not([data-theme="daylight-light"]):not([data-theme="pure-frost"])_&]:text-emerald-300 border-emerald-500/35',
      }
    }
    return {
      label: pick('সদস্য', 'Member'),
      cls: 'bg-[var(--theme-surface-2)] text-[var(--theme-text-body)] border-[var(--theme-card-border)]',
    }
  }

  const num = (v: number) => v.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 space-y-8">
          <BackNavigation
            items={[
              { label: <Tx bn="আমাদের সম্পর্কে" en="About" />, href: '/about' },
              { label: <Tx bn="সদস্য ডিরেক্টরি" en="Member Directory" /> },
            ]}
          />

          {/* হেডার ব্যানার */}
          <div className="hero-daylight-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900/90 via-indigo-950 to-slate-950 text-white p-6 sm:p-12 shadow-2xl border border-white/20 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow">
              <Users className="size-3.5" />
              <span>
                <Tx bn="সাংবাদিক ও সদস্য ডিরেক্টরি • Member Directory" en="Journalist & Member Directory" />
              </span>
            </span>

            <h1 className="font-serif text-2xl sm:text-4xl md:text-5xl font-bold leading-tight drop-shadow-md">
              <Tx bn="সদস্য ডিরেক্টরি" en="Member Directory" />
            </h1>

            <p className="text-cyan-200 text-xs sm:text-sm font-semibold max-w-xl mx-auto">
              <Tx
                bn="মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি"
                en="Mawlana Bhashani Science and Technology University Reporters' Unity"
              />
            </p>

            <p className="text-slate-200 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed pt-1">
              <Tx
                bn="বিভাগ, সেশন ও দক্ষতা (সংবাদ লেখা, ফটোগ্রাফি, ভিডিও এডিটিং, ফ্যাক্ট-চেকিং) অনুযায়ী অনুমোদিত ক্যাম্পাস সাংবাদিক ও সদস্যদের তালিকা।"
                en="Directory of approved campus journalists and members filtered by department, batch, Press ID, and skills."
              />
            </p>

            <div className="pt-2">
              <Link
                href="/verify-member"
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-slate-950 hover:bg-cyan-100 px-4 py-2 text-xs font-bold shadow transition"
              >
                <QrCode className="size-3.5 text-blue-700" />
                <span><Tx bn="প্রেস আইডি দিয়ে যাচাই করুন" en="Verify by Press ID" /></span>
              </Link>
            </div>
          </div>

          {/* সার্চ ও ফিল্টার বার */}
          <section className="glass-card p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
              <div className="relative sm:col-span-2 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]" />
                <input
                  type="text"
                  placeholder={pick(
                    'নাম, বিভাগ, ব্যাচ, পত্রিকা, প্রেস আইডি বা দক্ষতা লিখুন...',
                    'Search by name, department, batch, media, Press ID, or skills...'
                  )}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)] transition"
                />
              </div>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="w-full rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2.5 text-xs text-[var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d === 'সব' ? pick('সব বিভাগ (Department)', 'All Departments') : d}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  className="flex-1 rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2.5 text-xs text-[var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
                >
                  <option value="সব">{pick('সব দক্ষতা (Skills)', 'All Skills')}</option>
                  {MEMBER_SKILLS.map((sk) => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={loadApprovedMembers}
                  disabled={loading}
                  className="p-2.5 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] text-[var(--theme-text-title)] cursor-pointer shrink-0"
                  title={pick('রিফ্রেশ', 'Refresh')}
                >
                  <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* ভূমিকা ফিল্টার বাটন */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
              {[
                { key: 'all' as FilterRole, label: pick('সকল সদস্য', 'All Members'), count: counts.all, icon: Users },
                { key: 'reporter' as FilterRole, label: pick('ক্যাম্পাস প্রতিনিধি', 'Campus Reporters'), count: counts.reporter, icon: Newspaper },
                { key: 'moderator' as FilterRole, label: pick('পরিচালনা পর্ষদ', 'Council & Admins'), count: counts.moderator, icon: ShieldCheck },
                { key: 'teacher' as FilterRole, label: pick('শিক্ষক কলামিস্ট', 'Faculty Columnists'), count: counts.teacher, icon: GraduationCap },
              ].map((tab) => {
                const Icon = tab.icon
                const isActive = activeFilter === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveFilter(tab.key)}
                    style={isActive ? { color: 'var(--theme-brand-contrast, #ffffff)' } : undefined}
                    className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'border-[var(--theme-brand)] bg-[var(--theme-brand)] shadow-md'
                        : 'border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)]'
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-80">({num(tab.count)})</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* সদস্যদের কার্ড গ্রিড */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[var(--theme-text-title)] flex items-center gap-2">
                <UserCheck className="size-5 text-[var(--theme-brand)]" />
                <span>
                  <Tx
                    bn={`অনুমোদিত সদস্য তালিকা (${num(filteredMembers.length)} জন)`}
                    en={`Approved Members (${num(filteredMembers.length)})`}
                  />
                </span>
              </h2>
            </div>

            {loading ? (
              <div className="glass-card p-12 text-center text-[var(--theme-text-body)] text-sm">
                <Tx bn="সদস্য তালিকা লোড হচ্ছে..." en="Loading member directory..." />
              </div>
            ) : filteredMembers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredMembers.map((m) => {
                  const badge = resolveBadge(m)
                  return (
                    <article
                      key={m.id}
                      className="glass-card p-5 flex flex-col justify-between space-y-4 hover:border-[var(--theme-brand)] transition-all group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3.5">
                          {m.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={m.avatar_url}
                              alt={m.full_name}
                              loading="lazy"
                              className="size-16 rounded-2xl object-cover object-top border-2 border-[var(--theme-brand)] shadow-md shrink-0 bg-slate-900"
                            />
                          ) : (
                            <div className="size-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center font-bold text-xl border border-white/20 shrink-0">
                              {m.full_name.charAt(0)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>

                            <h3 className="font-serif text-base font-bold text-[var(--theme-text-title)] leading-snug break-words group-hover:text-[var(--theme-brand)] transition-colors">
                              {m.full_name}
                            </h3>

                            {m.department && (
                              <p className="text-xs text-[var(--theme-text-body)] font-medium flex items-start gap-1.5 leading-snug">
                                <GraduationCap className="size-3.5 shrink-0 text-[var(--theme-brand)] mt-0.5" />
                                <span className="break-words">
                                  {m.department}
                                  {m.batch ? ` (${m.batch})` : ''}
                                </span>
                              </p>
                            )}

                            {m.designation && (
                              <p className="text-[11px] text-amber-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-amber-300 font-semibold break-words">
                                📌 {m.designation}
                              </p>
                            )}

                            {m.newspaper_name && (
                              <p className="text-[11px] text-[var(--theme-text-body)] flex items-start gap-1.5 leading-snug">
                                <Newspaper className="size-3.5 shrink-0 text-[var(--theme-brand)] mt-0.5" />
                                <span className="break-words">{m.newspaper_name}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {(m.skills.length > 0 || m.bloodGroup) && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {m.bloodGroup && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 text-[10px] font-bold text-rose-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-rose-300">
                                <Droplet className="size-2.5" /> {m.bloodGroup}
                              </span>
                            )}
                            {m.skills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--theme-brand)]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="border-t border-[var(--theme-card-border)] pt-3 flex flex-wrap items-center justify-between gap-2">
                        {m.pressEligible ? (
                          <Link
                            href={`/verify-member/${m.id}`}
                            className="text-[10px] font-mono font-bold text-[var(--theme-brand)] hover:underline"
                          >
                            ✓ {m.serialCode}
                          </Link>
                        ) : (
                          <span className="text-[10px] text-[var(--theme-text-muted)]">
                            MBSTURU
                          </span>
                        )}

                        <Link
                          href={`/u/${m.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-brand-soft)] hover:bg-[var(--theme-brand)] border border-[var(--theme-card-border)] text-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,white)] px-3 py-1 text-xs font-bold transition shadow-xs ml-auto"
                        >
                          <span><Tx bn="প্রোফাইল ও রিপোর্ট" en="Profile & Reports" /></span>
                          <ExternalLink className="size-3" />
                        </Link>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="glass-card p-12 text-center text-[var(--theme-text-body)] text-sm space-y-1">
                <p className="font-bold text-[var(--theme-text-title)]">
                  <Tx bn="কোনো সদস্য পাওয়া যায়নি।" en="No members found." />
                </p>
                <p className="text-xs opacity-75">
                  <Tx
                    bn="ভিন্ন কোনো নাম, বিভাগ বা দক্ষতা দিয়ে পুনরায় সার্চ করুন।"
                    en="Try searching with a different name, department, or skill."
                  />
                </p>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <Link
              href="/committee"
              className="glass-card p-4 rounded-2xl flex items-center justify-between hover:border-[var(--theme-brand)] transition group"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-amber-500/20 text-amber-600 border border-amber-400/30">
                  <Users className="size-4" />
                </span>
                <div>
                  <p className="font-bold text-xs sm:text-sm text-[var(--theme-text-title)]">
                    <Tx bn="বর্তমান কমিটি" en="Executive Council" />
                  </p>
                  <p className="text-[10px] text-[var(--theme-text-body)] opacity-80">
                    <Tx bn="কার্যনির্বাহী পরিষদের তালিকা" en="Executive council members" />
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-amber-500 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/verify-member"
              className="glass-card p-4 rounded-2xl flex items-center justify-between hover:border-[var(--theme-brand)] transition group"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-600 border border-emerald-400/30">
                  <QrCode className="size-4" />
                </span>
                <div>
                  <p className="font-bold text-xs sm:text-sm text-[var(--theme-text-title)]">
                    <Tx bn="প্রেস কার্ড যাচাই" en="Verify Press ID" />
                  </p>
                  <p className="text-[10px] text-[var(--theme-text-body)] opacity-80">
                    <Tx bn="আইডি কোড দিয়ে যাচাই করুন" en="Verify member ID online" />
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-emerald-500 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/apply"
              className="glass-card p-4 rounded-2xl flex items-center justify-between hover:border-[var(--theme-brand)] transition group"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-600 border border-cyan-400/30">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="font-bold text-xs sm:text-sm text-[var(--theme-text-title)]">
                    <Tx bn="সদস্যপদ আবেদন" en="Apply for Membership" />
                  </p>
                  <p className="text-[10px] text-[var(--theme-text-body)] opacity-80">
                    <Tx bn="নতুন সদস্য হওয়ার আবেদন ফর্ম" en="Online membership form" />
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-cyan-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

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
