'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  LogIn,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import {
  getMe,
  isTokenExpired,
  refreshSession,
  updateMyProfile,
  uploadImage,
  type Profile,
} from '@/lib/sb'
import {
  ALL_TUITION_SUBJECTS,
  STREAM_LABELS_BN,
  SUBJECT_GROUPS,
  TUITION_CLASSES,
  TUITION_STREAMS,
  deleteMyTuitionPost,
  deleteMyTutorProfile,
  getApprovedTuitionPosts,
  getApprovedTutors,
  getMyTuitionPosts,
  getMyTutorProfile,
  inferStreamsFromSubjects,
  saveMyTuitionPost,
  upsertMyTutorProfile,
  type TuitionPost,
  type TutorProfile,
} from '@/lib/tuition'
import { BackNavigation } from './back-navigation'

const TOKEN_KEY = 'mbstu_admin_token'

function normalizeSearchText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/সিক্স|৬|ষষ্ঠ/g, 'class 6')
    .replace(/সেভেন|৭|সপ্তম/g, 'class 7')
    .replace(/এইট|৮|অষ্টম/g, 'class 8')
    .replace(/নাইন|৯|নবম/g, 'class 9')
    .replace(/টেন|১০|দশম|এসএসসি/g, 'class 10 ssc')
    .replace(/ইলেভেন|টুয়েলভ|১১|১২|এইচএসসি|ইন্টার/g, 'class 11-12 hsc')
    .replace(/ফিজিক্স|পদার্থ/g, 'physics')
    .replace(/কেমিস্ট্রি|রসায়ন/g, 'chemistry')
    .replace(/হায়ার ম্যাথ|উচ্চতর গণিত/g, 'higher math')
    .replace(/ম্যাথ|গণিত/g, 'math')
    .replace(/বায়োলজি|জীববিজ্ঞান/g, 'biology')
    .replace(/আইসিটি/g, 'ict')
    .replace(/ইকোনমিক্স|অর্থনীতি/g, 'economics')
    .replace(/সায়েন্স|বিজ্ঞান/g, 'science')
    .replace(/বিজনেস|ব্যবসায়|কমার্স/g, 'business studies')
}

async function shrinkAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file
  }
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 700 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    if (typeof bmp.close === 'function') bmp.close()
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.85))
  } catch {
    return file
  }
}

export function TuitionDirectoryApp({
  initialTutors,
  initialPosts,
}: {
  initialTutors: TutorProfile[]
  initialPosts: TuitionPost[]
}) {
  const [tutors, setTutors] = useState<TutorProfile[]>(initialTutors)
  const [tuitionPosts, setTuitionPosts] = useState<TuitionPost[]>(initialPosts)

  const [view, setView] = useState<'tutors' | 'tuitions' | 'my_post'>('tutors')
  const [selectedStream, setSelectedStream] = useState<string>('ALL')
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL')
  const [selectedClass, setSelectedClass] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  const [token, setToken] = useState('')
  const [me, setMe] = useState<Profile | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  const [myTutor, setMyTutor] = useState<TutorProfile | null>(null)
  const [myPosts, setMyPosts] = useState<TuitionPost[]>([])
  const [subTab, setSubTab] = useState<'tutor_form' | 'tuition_form'>('tutor_form')

  // টিউটর ফর্ম স্টেট
  const [tDept, setTDept] = useState('')
  const [tSession, setTSession] = useState('')
  const [tPhone, setTPhone] = useState('')
  const [tEmail, setTEmail] = useState('')
  const [tStreams, setTStreams] = useState<string[]>(['Science'])
  const [tSubjects, setTSubjects] = useState<string[]>([])
  const [tCustomSubjects, setTCustomSubjects] = useState('')
  const [tClasses, setTClasses] = useState<string[]>([])
  const [tExpectedSalary, setTExpectedSalary] = useState('')
  const [tCurrentSalary, setTCurrentSalary] = useState('')
  const [tArea, setTArea] = useState('')
  const [tExperience, setTExperience] = useState('')
  const [tBio, setTBio] = useState('')
  const [tAvailable, setTAvailable] = useState(true)

  // টিউশন পোস্ট ফর্ম স্টেট
  const [editPostId, setEditPostId] = useState<string | null>(null)
  const [pTitle, setPTitle] = useState('')
  const [pStream, setPStream] = useState('Science')
  const [pSubjects, setPSubjects] = useState<string[]>([])
  const [pCustomSubjects, setPCustomSubjects] = useState('')
  const [pClass, setPClass] = useState('Class 9')
  const [pSalary, setPSalary] = useState('')
  const [pDays, setPDays] = useState('')
  const [pLocation, setPLocation] = useState('')
  const [pPhone, setPPhone] = useState('')
  const [pDetails, setPDetails] = useState('')

  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [avatarBusy, setAvatarBusy] = useState(false)

  const syncTutorForm = useCallback((profile: Profile, existing: TutorProfile | null) => {
    if (existing) {
      setTDept(existing.department || profile.department || '')
      setTSession(existing.session_batch || profile.batch || '')
      setTPhone(existing.phone || profile.phone || '')
      setTEmail(existing.email || profile.email || '')
      setTStreams(existing.streams?.length ? existing.streams : ['Science'])
      const known = existing.subjects.filter((s) => ALL_TUITION_SUBJECTS.includes(s))
      const extra = existing.subjects.filter((s) => !ALL_TUITION_SUBJECTS.includes(s))
      setTSubjects(known)
      setTCustomSubjects(extra.join(', '))
      setTClasses(existing.classes || [])
      setTExpectedSalary(existing.expected_salary || '')
      setTCurrentSalary(existing.current_salary || '')
      setTArea(existing.preferred_area || '')
      setTExperience(existing.experience || '')
      setTBio(existing.bio || '')
      setTAvailable(existing.is_available !== false)
    } else {
      setTDept(profile.department || '')
      setTSession(profile.batch || '')
      setTPhone(profile.phone || '')
      setTEmail(profile.email || '')
      setTStreams(['Science'])
      setTSubjects([])
      setTCustomSubjects('')
      setTClasses([])
      setTExpectedSalary('')
      setTCurrentSalary('')
      setTArea('সন্তোষ / টাঙ্গাইল সদর')
      setTExperience('')
      setTBio('')
      setTAvailable(true)
    }
  }, [])

  const refreshPublic = useCallback(async () => {
    const [t, p] = await Promise.all([getApprovedTutors(), getApprovedTuitionPosts()])
    setTutors(t)
    setTuitionPosts(p)
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        let tok = localStorage.getItem(TOKEN_KEY) || ''
        if (!tok) {
          if (alive) setAuthChecked(true)
          return
        }
        if (isTokenExpired(tok)) {
          const fresh = await refreshSession()
          if (!fresh) {
            if (alive) setAuthChecked(true)
            return
          }
          tok = fresh
        }
        const profile = await getMe(tok).catch(() => null)
        if (!alive) return
        if (profile) {
          setToken(tok)
          setMe(profile)
          setPPhone(profile.phone || '')
          if (profile.user_type === 'student' && profile.approved) {
            const [mine, myP] = await Promise.all([
              getMyTutorProfile(tok, profile.id),
              getMyTuitionPosts(tok, profile.id),
            ])
            if (!alive) return
            setMyTutor(mine)
            setMyPosts(myP)
            syncTutorForm(profile, mine)
          }
        }
      } catch {}
      if (alive) setAuthChecked(true)
    })()

    return () => {
      alive = false
    }
  }, [syncTutorForm])

  const isStudent = Boolean(me && me.user_type === 'student' && me.approved)

  const streamCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const s of TUITION_STREAMS) map[s] = 0
    for (const t of tutors) {
      const inferred = inferStreamsFromSubjects(t.subjects || [], t.streams || [])
      for (const s of inferred) {
        map[s] = (map[s] || 0) + 1
      }
    }
    return map
  }, [tutors])

  const subjectCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const t of tutors) {
      for (const sub of t.subjects || []) {
        map[sub] = (map[sub] || 0) + 1
      }
    }
    return map
  }, [tutors])

  const classCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of TUITION_CLASSES) map[c] = 0
    for (const t of tutors) {
      for (const cls of t.classes || []) {
        map[cls] = (map[cls] || 0) + 1
      }
    }
    return map
  }, [tutors])

  const visibleSubjectsMenu = useMemo(() => {
    if (selectedStream === 'ALL') return ALL_TUITION_SUBJECTS
    const found = SUBJECT_GROUPS.find((g) => g.stream === selectedStream)
    return found ? found.subjects : ALL_TUITION_SUBJECTS
  }, [selectedStream])

  const filteredTutors = useMemo(() => {
    const q = normalizeSearchText(searchQuery)
    return tutors.filter((t) => {
      const tStreamsAll = inferStreamsFromSubjects(t.subjects || [], t.streams || [])
      if (selectedStream !== 'ALL' && !tStreamsAll.includes(selectedStream)) return false
      if (selectedSubject !== 'ALL' && !(t.subjects || []).includes(selectedSubject)) return false
      if (selectedClass !== 'ALL' && !(t.classes || []).includes(selectedClass)) return false
      if (!q) return true

      const haystack = [
        t.full_name,
        t.department,
        t.session_batch,
        t.preferred_area,
        t.expected_salary,
        t.current_salary,
        t.experience,
        t.bio,
        ...(t.streams || []),
        ...(t.subjects || []),
        ...(t.classes || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes(q)
    })
  }, [tutors, selectedStream, selectedSubject, selectedClass, searchQuery])

  const filteredPosts = useMemo(() => {
    const q = normalizeSearchText(searchQuery)
    return tuitionPosts.filter((p) => {
      if (selectedStream !== 'ALL' && p.stream !== selectedStream) return false
      if (selectedSubject !== 'ALL' && !(p.subjects || []).includes(selectedSubject)) return false
      if (selectedClass !== 'ALL' && p.target_class !== selectedClass) return false
      if (!q) return true

      const haystack = [
        p.title,
        p.poster_name,
        p.poster_department,
        p.stream,
        p.target_class,
        p.salary_offer,
        p.location,
        p.details,
        ...(p.subjects || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes(q)
    })
  }, [tuitionPosts, selectedStream, selectedSubject, selectedClass, searchQuery])

  async function handleQuickAvatarUpload(file: File | null) {
    if (!file || !me || !token) return
    setAvatarBusy(true)
    setMsg('')
    try {
      const uploadedUrl = await uploadImage(token, await shrinkAvatar(file))
      await updateMyProfile(token, me.id, { avatar_url: uploadedUrl })
      setMe((prev) => (prev ? { ...prev, avatar_url: uploadedUrl } : prev))
      setMsg('✅ প্রোফাইল ছবি যুক্ত হয়েছে! এটি আপনার টিউটর প্রোফাইলে অটোমেটিক যুক্ত থাকবে।')
    } catch (e) {
      setMsg('❌ ' + (e instanceof Error ? e.message : 'ছবি আপলোড করা যায়নি'))
    }
    setAvatarBusy(false)
  }

  async function handleSaveTutor(e: React.FormEvent) {
    e.preventDefault()
    if (!me || !token || !isStudent) return

    const extraSubs = tCustomSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...tSubjects, ...extraSubs]))

    if (!tDept.trim() || !tSession.trim() || !tPhone.trim()) {
      setMsg('❌ বিভাগ, সেশন ও মোবাইল নম্বর পূরণ করুন।')
      return
    }
    if (combinedSubjects.length === 0) {
      setMsg('❌ আপনি কোন কোন সাবজেক্ট পড়ান তা কমপক্ষে ১টি নির্বাচন করুন বা লিখুন।')
      return
    }
    if (tClasses.length === 0) {
      setMsg('❌ কোন কোন ক্লাস পড়ান তা কমপক্ষে ১টি নির্বাচন করুন।')
      return
    }
    if (!tExpectedSalary.trim()) {
      setMsg('❌ আপনার প্রত্যাশিত স্যালারি উল্লেখ করুন।')
      return
    }

    const finalStreams = inferStreamsFromSubjects(combinedSubjects, tStreams)

    setBusy(true)
    setMsg('')
    try {
      await upsertMyTutorProfile(token, me.id, myTutor?.id || null, {
        full_name: me.full_name,
        avatar_url: me.avatar_url || null,
        department: tDept.trim(),
        session_batch: tSession.trim(),
        student_id: me.student_id || null,
        phone: tPhone.trim(),
        email: tEmail.trim() || me.email || null,
        streams: finalStreams,
        subjects: combinedSubjects,
        classes: tClasses,
        expected_salary: tExpectedSalary.trim(),
        current_salary: tCurrentSalary.trim() || null,
        preferred_area: tArea.trim() || null,
        experience: tExperience.trim() || null,
        bio: tBio.trim() || null,
        is_available: tAvailable,
      })
      const mine = await getMyTutorProfile(token, me.id)
      setMyTutor(mine)
      await refreshPublic()
      setMsg(
        '✅ আপনার টিউটর প্রোফাইল সংরক্ষিত হয়েছে! অ্যাডমিন অ্যাপ্রুভ করার পর এটি টিউটর তালিকায় ভিজিবল হবে।'
      )
    } catch (err) {
      setMsg('❌ ' + (err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি'))
    }
    setBusy(false)
  }

  async function handleSaveTuitionPost(e: React.FormEvent) {
    e.preventDefault()
    if (!me || !token || !isStudent) return

    const extraSubs = pCustomSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...pSubjects, ...extraSubs]))

    if (!pTitle.trim() || !pClass.trim() || !pSalary.trim() || !pPhone.trim()) {
      setMsg('❌ শিরোনাম, ক্লাস, বেতন ও যোগাযোগের নম্বর পূরণ করুন।')
      return
    }

    setBusy(true)
    setMsg('')
    try {
      await saveMyTuitionPost(token, me.id, editPostId, {
        poster_name: me.full_name,
        poster_avatar: me.avatar_url || null,
        poster_department: me.department || null,
        poster_session: me.batch || null,
        title: pTitle.trim(),
        stream: pStream || null,
        subjects: combinedSubjects,
        target_class: pClass,
        salary_offer: pSalary.trim(),
        days_per_week: pDays.trim() || null,
        location: pLocation.trim() || null,
        contact_phone: pPhone.trim(),
        details: pDetails.trim() || null,
      })
      const myP = await getMyTuitionPosts(token, me.id)
      setMyPosts(myP)
      setEditPostId(null)
      setPTitle('')
      setPSubjects([])
      setPCustomSubjects('')
      setPSalary('')
      setPDays('')
      setPLocation('')
      setPDetails('')
      await refreshPublic()
      setMsg(
        '✅ টিউশন পোস্ট জমা দেওয়া হয়েছে! অ্যাডমিন অ্যাপ্রুভ করার পর ওয়েবসাইটে দেখাবে।'
      )
    } catch (err) {
      setMsg('❌ ' + (err instanceof Error ? err.message : 'পোস্ট করা যায়নি'))
    }
    setBusy(false)
  }

  function startEditMyPost(post: TuitionPost) {
    setEditPostId(post.id)
    setPTitle(post.title)
    setPStream(post.stream || 'Science')
    const known = (post.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s))
    const extra = (post.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s))
    setPSubjects(known)
    setPCustomSubjects(extra.join(', '))
    setPClass(post.target_class || 'Class 9')
    setPSalary(post.salary_offer || '')
    setPDays(post.days_per_week || '')
    setPLocation(post.location || '')
    setPPhone(post.contact_phone || me?.phone || '')
    setPDetails(post.details || '')
    setSubTab('tuition_form')
  }

  const resetFilters = () => {
    setSelectedStream('ALL')
    setSelectedSubject('ALL')
    setSelectedClass('ALL')
    setSearchQuery('')
  }

  const activeFilterSummary = [
    selectedStream !== 'ALL' ? STREAM_LABELS_BN[selectedStream] || selectedStream : null,
    selectedSubject !== 'ALL' ? selectedSubject : null,
    selectedClass !== 'ALL' ? selectedClass : null,
  ].filter(Boolean)

  return (
    <main className="min-h-screen py-5 sm:py-8 pb-24 sm:pb-12">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 space-y-5">
        <BackNavigation items={[{ label: 'টিউটর ও টিউশন' }]} />

        {/* হিরো হেডার ও ভিউ মেনু */}
        <section className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/30 px-3 py-0.5 text-[11px] font-extrabold text-[var(--theme-brand)]">
                <GraduationCap className="size-3.5" />
                <span>MBSTU Tutor &amp; Tuition Directory</span>
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-[var(--theme-text-title)]">
                টিউটর ও টিউশন সেবা
              </h1>
              <p className="text-xs sm:text-sm text-[var(--theme-text-body)] opacity-85">
                ক্লাস, বিভাগ ও সাবজেক্ট অনুযায়ী মাভাবিপ্রবির দক্ষ শিক্ষার্থী টিউটর খুঁজুন অথবা স্টুডেন্ট অ্যাকাউন্ট দিয়ে নিজের টিউটর প্রোফাইল ও টিউশন পোস্ট করুন।
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setView('tutors')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  view === 'tutors'
                    ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)] shadow-sm'
                    : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                }`}
              >
                <Users className="size-4" />
                <span>টিউটর তালিকা ({tutors.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setView('tuitions')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  view === 'tuitions'
                    ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)] shadow-sm'
                    : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                }`}
              >
                <Briefcase className="size-4" />
                <span>টিউশন বিজ্ঞপ্তি ({tuitionPosts.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setView('my_post')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  view === 'my_post'
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-600/40 hover:bg-emerald-700 hover:text-white'
                }`}
              >
                <Plus className="size-4" />
                <span>{isStudent ? 'আমার পোস্ট / অ্যাকাউন্ট' : 'স্টুডেন্ট পোস্ট'}</span>
              </button>
            </div>
          </div>

          {/* সার্চ বার ও ক্যাটাগরি মেনু বার (তালিকা ভিউতে) */}
          {view !== 'my_post' && (
            <div className="space-y-3 pt-2 border-t border-[var(--theme-card-border)]">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-brand)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="সার্চ করুন: Class 6, Class 9, Physics, Chemistry, ICT, CSE, সন্তোষ..."
                  className="w-full rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] pl-10 pr-10 py-2.5 text-xs sm:text-sm text-[var(--theme-text-title)] placeholder:opacity-60 focus:outline-none focus:border-[var(--theme-brand)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--theme-text-body)] opacity-70 hover:opacity-100 cursor-pointer"
                    aria-label="মুছুন"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              {/* মেনু ১: কম্বাইন্ড বিভাগ / স্ট্রিম */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--theme-text-body)] opacity-75 flex items-center gap-1">
                  <Layers className="size-3.5 text-[var(--theme-brand)]" />
                  <span>বিভাগ / কম্বাইন্ড মেনু:</span>
                </p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStream('ALL')
                      setSelectedSubject('ALL')
                    }}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                      selectedStream === 'ALL'
                        ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                        : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                    }`}
                  >
                    সব বিভাগ ({tutors.length})
                  </button>
                  {TUITION_STREAMS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setSelectedStream(st)
                        setSelectedSubject('ALL')
                      }}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        selectedStream === st
                          ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                          : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                      }`}
                    >
                      {STREAM_LABELS_BN[st] || st} ({streamCounts[st] || 0})
                    </button>
                  ))}
                </div>
              </div>

              {/* মেনু ২: সাবজেক্টভিত্তিক তালিকা */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--theme-text-body)] opacity-75 flex items-center gap-1">
                  <BookOpen className="size-3.5 text-[var(--theme-brand)]" />
                  <span>সাবজেক্ট মেনু:</span>
                </p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setSelectedSubject('ALL')}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      selectedSubject === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                        : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                    }`}
                  >
                    সব সাবজেক্ট
                  </button>
                  {visibleSubjectsMenu.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSelectedSubject(sub)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        selectedSubject === sub
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                          : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-[var(--theme-brand)]'
                      }`}
                    >
                      {sub} ({subjectCounts[sub] || 0})
                    </button>
                  ))}
                </div>
              </div>

              {/* মেনু ৩: ক্লাসভিত্তিক তালিকা */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--theme-text-body)] opacity-75 flex items-center gap-1">
                  <Sparkles className="size-3.5 text-[var(--theme-brand)]" />
                  <span>ক্লাস অনুযায়ী মেনু:</span>
                </p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setSelectedClass('ALL')}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      selectedClass === 'ALL'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-emerald-600'
                    }`}
                  >
                    সকল ক্লাস
                  </button>
                  {TUITION_CLASSES.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setSelectedClass(cls)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        selectedClass === cls
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-emerald-600'
                      }`}
                    >
                      {cls} ({classCounts[cls] || 0})
                    </button>
                  ))}
                </div>
              </div>

              {(activeFilterSummary.length > 0 || searchQuery.trim()) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/30 px-3 py-2 text-xs">
                  <div className="font-bold text-[var(--theme-text-title)]">
                    ফিল্টার: {activeFilterSummary.join(' · ') || 'সার্চ'}{' '}
                    {searchQuery.trim() ? `("${searchQuery.trim()}")` : ''} —{' '}
                    <span className="text-[var(--theme-brand)]">
                      {view === 'tutors'
                        ? `${filteredTutors.length} জন টিউটর`
                        : `${filteredPosts.length}টি বিজ্ঞপ্তি`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-extrabold text-rose-600 hover:underline cursor-pointer"
                  >
                    ফিল্টার রিসেট
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {msg && (
          <div
            className={`rounded-2xl border p-3.5 text-xs sm:text-sm font-bold text-center ${
              msg.startsWith('✅')
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {msg}
          </div>
        )}

        {/* ভিউ ১: টিউটরদের তালিকা (কোনো ক্রমিক নম্বর ছাড়া) */}
        {view === 'tutors' && (
          <section className="space-y-4">
            {filteredTutors.length === 0 ? (
              <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-10 text-center space-y-3">
                <Users className="size-10 mx-auto text-[var(--theme-brand)] opacity-60" />
                <p className="text-sm sm:text-base font-bold text-[var(--theme-text-title)]">
                  এই ক্যাটাগরি বা ক্লাসে এখনো কোনো অনুমোদিত টিউটর পাওয়া যায়নি।
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {(activeFilterSummary.length > 0 || searchQuery.trim()) && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-4 py-2 text-xs font-bold text-[var(--theme-text-title)] cursor-pointer"
                    >
                      সকল টিউটর দেখুন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setView('my_post')}
                    className="rounded-xl bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    + স্টুডেন্ট হিসেবে টিউটর অ্যাকাউন্ট যোগ করুন
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTutors.map((tutor) => {
                  const inferredStreams = inferStreamsFromSubjects(
                    tutor.subjects || [],
                    tutor.streams || []
                  )
                  return (
                    <article
                      key={tutor.id}
                      className="flex flex-col justify-between rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 shadow-xs hover:border-[var(--theme-brand)] transition space-y-3.5"
                    >
                      <div className="space-y-3">
                        {/* প্রোফাইল ও ছবি */}
                        <div className="flex items-start gap-3">
                          {tutor.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={tutor.avatar_url}
                              alt={tutor.full_name}
                              className="size-16 rounded-2xl object-cover object-top border-2 border-[var(--theme-brand)]/40 shrink-0 bg-white"
                            />
                          ) : (
                            <div className="size-16 rounded-2xl bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] flex items-center justify-center text-xl font-black shrink-0">
                              {(tutor.full_name || 'T').charAt(0)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="text-base font-black text-[var(--theme-text-title)] leading-snug">
                                {tutor.full_name}
                              </h2>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                  tutor.is_available
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                    : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-400/30'
                                }`}
                              >
                                {tutor.is_available ? 'আগ্রহী' : 'ব্যস্ত'}
                              </span>
                            </div>

                            <p className="text-xs font-bold text-[var(--theme-brand)]">
                              বিভাগ: {tutor.department}
                            </p>
                            <p className="text-[11px] text-[var(--theme-text-body)] opacity-80">
                              সেশন / ব্যাচ: <b>{tutor.session_batch}</b>
                            </p>
                          </div>
                        </div>

                        {/* কম্বাইন্ড বিভাগ */}
                        {inferredStreams.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {inferredStreams.map((st) => (
                              <span
                                key={st}
                                className="rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/30 px-2 py-0.5 text-[10px] font-bold text-[var(--theme-brand)]"
                              >
                                {STREAM_LABELS_BN[st] || st}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* পড়ানোর বিষয়সমূহ */}
                        <div className="space-y-1">
                          <p className="text-[11px] font-bold text-[var(--theme-text-title)]">
                            পড়ানোর বিষয়সমূহ ({tutor.subjects.length}টি):
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {tutor.subjects.map((sub) => (
                              <button
                                key={sub}
                                type="button"
                                onClick={() => setSelectedSubject(sub)}
                                className="rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
                              >
                                {sub}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* কোন কোন ক্লাস পড়ান */}
                        <div className="space-y-1">
                          <p className="text-[11px] font-bold text-[var(--theme-text-title)]">
                            কোন কোন ক্লাস পড়ান ({tutor.classes.length}টি):
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {tutor.classes.map((cls) => (
                              <button
                                key={cls}
                                type="button"
                                onClick={() => setSelectedClass(cls)}
                                className="rounded-lg bg-emerald-600/10 border border-emerald-600/30 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 cursor-pointer"
                              >
                                {cls}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* স্যালারি ও এলাকা */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3 text-xs">
                          <div>
                            <span className="block text-[10px] opacity-70">প্রত্যাশিত স্যালারি:</span>
                            <span className="font-extrabold text-[var(--theme-text-title)] flex items-center gap-1">
                              <Wallet className="size-3.5 text-emerald-600 shrink-0" />
                              <span>{tutor.expected_salary}</span>
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] opacity-70">বর্তমান স্যালারি (চলমান):</span>
                            <span className="font-bold text-[var(--theme-text-title)]">
                              {tutor.current_salary || 'উল্লেখ নেই'}
                            </span>
                          </div>
                          {tutor.preferred_area && (
                            <div className="sm:col-span-2 pt-1 border-t border-[var(--theme-card-border)] flex items-center gap-1 text-[11px]">
                              <MapPin className="size-3.5 text-rose-500 shrink-0" />
                              <span>এলাকা: <b>{tutor.preferred_area}</b></span>
                            </div>
                          )}
                        </div>

                        {(tutor.experience || tutor.bio) && (
                          <p className="text-xs text-[var(--theme-text-body)] opacity-85 leading-relaxed whitespace-pre-line border-t border-[var(--theme-card-border)] pt-2">
                            {tutor.experience ? `অভিজ্ঞতা: ${tutor.experience}\n` : ''}
                            {tutor.bio || ''}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--theme-card-border)] text-xs">
                        {tutor.phone && (
                          <a
                            href={`tel:${tutor.phone}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 font-bold shadow-xs transition"
                          >
                            <Phone className="size-3.5" />
                            <span>কল করুন ({tutor.phone})</span>
                          </a>
                        )}
                        {tutor.email && (
                          <a
                            href={`mailto:${tutor.email}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] px-3 py-2 font-bold hover:border-[var(--theme-brand)] transition"
                          >
                            <Mail className="size-3.5 text-[var(--theme-brand)]" />
                            <span>ইমেইল</span>
                          </a>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ভিউ ২: টিউশন বিজ্ঞপ্তি */}
        {view === 'tuitions' && (
          <section className="space-y-4">
            {filteredPosts.length === 0 ? (
              <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-10 text-center space-y-3">
                <Briefcase className="size-10 mx-auto text-[var(--theme-brand)] opacity-60" />
                <p className="text-sm sm:text-base font-bold text-[var(--theme-text-title)]">
                  এখনো কোনো অনুমোদিত টিউশন বিজ্ঞপ্তি নেই।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('tuition_form')
                    setView('my_post')
                  }}
                  className="rounded-xl bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  + টিউশন পোস্ট করুন (স্টুডেন্ট)
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPosts.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col justify-between rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 shadow-xs space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-emerald-600/15 border border-emerald-600/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          {post.target_class}
                        </span>
                        {post.stream && (
                          <span className="rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/30 px-2.5 py-0.5 text-[11px] font-bold text-[var(--theme-brand)]">
                            {STREAM_LABELS_BN[post.stream] || post.stream}
                          </span>
                        )}
                      </div>

                      <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                        {post.title}
                      </h2>

                      {post.subjects.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {post.subjects.map((sub) => (
                            <span
                              key={sub}
                              className="rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2 py-0.5 text-[11px] font-semibold"
                            >
                              {sub}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3 text-xs">
                        <div>
                          <span className="block text-[10px] opacity-70">বেতন / সম্মানী:</span>
                          <span className="font-extrabold text-[var(--theme-text-title)]">
                            {post.salary_offer}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] opacity-70">সপ্তাহে দিন:</span>
                          <span className="font-bold text-[var(--theme-text-title)]">
                            {post.days_per_week || 'আলোচনা সাপেক্ষ'}
                          </span>
                        </div>
                        {post.location && (
                          <div className="col-span-2 pt-1 border-t border-[var(--theme-card-border)] flex items-center gap-1 text-[11px]">
                            <MapPin className="size-3.5 text-rose-500 shrink-0" />
                            <span>লোকেশন: <b>{post.location}</b></span>
                          </div>
                        )}
                      </div>

                      {post.details && (
                        <p className="text-xs text-[var(--theme-text-body)] opacity-85 whitespace-pre-line">
                          {post.details}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--theme-card-border)]">
                      <div className="flex items-center gap-2 min-w-0">
                        {post.poster_avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.poster_avatar}
                            alt=""
                            className="size-8 rounded-full object-cover object-top border border-[var(--theme-brand)]"
                          />
                        ) : (
                          <div className="size-8 rounded-full bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] flex items-center justify-center text-xs font-bold">
                            {(post.poster_name || 'S').charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0 text-[11px]">
                          <p className="font-bold text-[var(--theme-text-title)] truncate">
                            {post.poster_name}
                          </p>
                          <p className="opacity-70 truncate">
                            {[post.poster_department, post.poster_session].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>

                      <a
                        href={`tel:${post.contact_phone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-bold transition"
                      >
                        <Phone className="size-3.5" />
                        <span>{post.contact_phone}</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ভিউ ৩: স্টুডেন্ট পোস্ট / অ্যাকাউন্ট প্যানেল */}
        {view === 'my_post' && (
          <section className="space-y-4">
            {!authChecked ? (
              <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-8 text-center text-sm font-bold">
                লগইন তথ্য যাচাই হচ্ছে...
              </div>
            ) : !me ? (
              <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-6 sm:p-10 text-center space-y-4 max-w-2xl mx-auto">
                <UserCheck className="size-12 mx-auto text-[var(--theme-brand)]" />
                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                    স্টুডেন্ট অ্যাকাউন্ট দিয়ে লগইন / সাইনআপ করুন
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--theme-text-body)] opacity-85 leading-relaxed">
                    শুধুমাত্র মাভাবিপ্রবির শিক্ষার্থীরা (<b>Student</b> অ্যাকাউন্ট) স্থায়ী অ্যাকাউন্ট খুলে টিউটর প্রোফাইল ও টিউশন পোস্ট করতে পারবেন। সাইনআপের সময় দেওয়া ছবিটি অটোমেটিক্যালি আপনার টিউটর প্রোফাইলে যুক্ত হয়ে যাবে।
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <Link
                    href="/admin?next=/tuition"
                    className="inline-flex items-center gap-2 rounded-2xl bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] px-5 py-3 text-sm font-extrabold shadow-md hover:opacity-90 transition"
                  >
                    <LogIn className="size-4" />
                    <span>স্টুডেন্ট লগইন / সাইনআপ করুন</span>
                  </Link>
                </div>
              </div>
            ) : !isStudent ? (
              <div className="rounded-3xl border border-amber-400/50 bg-amber-50 p-6 text-center space-y-3 max-w-2xl mx-auto text-amber-950">
                <XCircle className="size-10 mx-auto text-amber-600" />
                <h2 className="text-base sm:text-lg font-black">
                  শুধুমাত্র শিক্ষার্থী (Student) অ্যাকাউন্ট থেকে পোস্ট করা যাবে
                </h2>
                <p className="text-xs sm:text-sm">
                  আপনি বর্তমানে <b>{me.full_name}</b> ({me.user_type}) হিসেবে লগইন আছেন। টিউটর বা টিউশন পোস্ট করার জন্য অনুগ্রহ করে স্টুডেন্ট ফরম্যাটে খোলা অ্যাকাউন্ট ব্যবহার করুন।
                </p>
                {me.role === 'admin' && (
                  <Link
                    href="/admin?tab=tuition_manager"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold"
                  >
                    অ্যাডমিন প্যানেল থেকে ম্যানেজ করুন →
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* স্টুডেন্ট প্রোফাইল ও অটো-ছবি ব্যানার */}
                <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {me.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={me.avatar_url}
                        alt={me.full_name}
                        className="size-16 rounded-2xl object-cover object-top border-2 border-emerald-600 shrink-0 bg-white"
                      />
                    ) : (
                      <div className="size-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center text-xl font-black shrink-0">
                        {me.full_name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-base font-black text-[var(--theme-text-title)] truncate">
                        {me.full_name}
                      </p>
                      <p className="text-xs text-[var(--theme-text-body)] opacity-80">
                        {me.department || '—'} · ব্যাচ/সেশন: {me.batch || '—'} · আইডি: {me.student_id || '—'}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                        {me.avatar_url
                          ? '✓ আপনার সাইনআপ/প্রোফাইল ছবি অটোমেটিক্যালি টিউটর কার্ডে যুক্ত থাকবে'
                          : 'টিউটর তালিকায় ছবি দেখাতে চাইলে পাশে থেকে ছবি যোগ করুন'}
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0">
                    <Camera className="size-3.5 text-cyan-300" />
                    <span>{avatarBusy ? 'আপলোড হচ্ছে...' : me.avatar_url ? 'ছবি পরিবর্তন' : 'ছবি যোগ করুন'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={avatarBusy}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null
                        if (f) void handleQuickAvatarUpload(f)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>

                {/* ফর্ম সুইচার */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('tutor_form')}
                    className={`flex-1 rounded-2xl border py-2.5 px-3 text-xs sm:text-sm font-bold cursor-pointer transition ${
                      subTab === 'tutor_form'
                        ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                        : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                    }`}
                  >
                    🎓 আমার টিউটর প্রোফাইল
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('tuition_form')}
                    className={`flex-1 rounded-2xl border py-2.5 px-3 text-xs sm:text-sm font-bold cursor-pointer transition ${
                      subTab === 'tuition_form'
                        ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                        : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                    }`}
                  >
                    📢 টিউশন বিজ্ঞপ্তি পোস্ট ({myPosts.length})
                  </button>
                </div>

                {subTab === 'tutor_form' && (
                  <form
                    onSubmit={handleSaveTutor}
                    className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-6 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-card-border)] pb-3">
                      <div>
                        <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                          {myTutor ? 'আমার টিউটর প্রোফাইল আপডেট করুন' : 'নতুন টিউটর প্রোফাইল তৈরি করুন'}
                        </h2>
                        <p className="text-xs text-[var(--theme-text-body)] opacity-75">
                          সেভ করার পর অ্যাডমিন অনুমোদন দিলে ওয়েবসাইটের টিউটর তালিকায় ক্যাটাগরি অনুযায়ী যুক্ত হবে।
                        </p>
                      </div>

                      {myTutor && (
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border ${
                              myTutor.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : myTutor.status === 'rejected'
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : 'bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                          >
                            {myTutor.status === 'approved' ? (
                              <>
                                <CheckCircle2 className="size-3.5" /> অনুমোদিত ও লাইভ
                              </>
                            ) : myTutor.status === 'rejected' ? (
                              <>
                                <XCircle className="size-3.5" /> বাতিলকৃত
                              </>
                            ) : (
                              <>
                                <Clock className="size-3.5" /> অ্যাডমিন অনুমোদনের অপেক্ষায়
                              </>
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm('আপনার টিউটর প্রোফাইলটি তালিকা থেকে মুছে ফেলতে চান?')) return
                              setBusy(true)
                              try {
                                await deleteMyTutorProfile(token, myTutor.id)
                                setMyTutor(null)
                                syncTutorForm(me, null)
                                await refreshPublic()
                                setMsg('✅ আপনার টিউটর প্রোফাইল মুছে ফেলা হয়েছে।')
                              } catch (err) {
                                setMsg('❌ ' + (err instanceof Error ? err.message : 'মুছা যায়নি'))
                              }
                              setBusy(false)
                            }}
                            className="rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 p-2 cursor-pointer"
                            title="টিউটর প্রোফাইল মুছুন"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {myTutor?.admin_note && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 font-semibold">
                        অ্যাডমিন নোট: {myTutor.admin_note}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="font-bold block mb-1">ডিপার্টমেন্ট *</label>
                        <input
                          required
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: CSE, CPS, ICT"
                          value={tDept}
                          onChange={(e) => setTDept(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">সেশন / ব্যাচ *</label>
                        <input
                          required
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: 2021-22"
                          value={tSession}
                          onChange={(e) => setTSession(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">মোবাইল নম্বর *</label>
                        <input
                          required
                          type="tel"
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="017XXXXXXXX"
                          value={tPhone}
                          onChange={(e) => setTPhone(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">ইমেইল (ঐচ্ছিক)</label>
                        <input
                          type="email"
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          value={tEmail}
                          onChange={(e) => setTEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* বিভাগ/স্ট্রিম */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold block">কম্বাইন্ড বিভাগ নির্বাচন করুন:</label>
                      <div className="flex flex-wrap gap-1.5">
                        {TUITION_STREAMS.map((st) => {
                          const active = tStreams.includes(st)
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setTStreams((prev) =>
                                  prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                                )
                              }
                              className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer transition ${
                                active
                                  ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                                  : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {STREAM_LABELS_BN[st] || st}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* পড়ানোর সাবজেক্ট */}
                    <div className="space-y-2 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5">
                      <label className="text-xs font-bold block">
                        কোন কোন সাবজেক্ট পড়ান * (একাধিক নির্বাচন করুন):
                      </label>
                      <div className="space-y-2.5">
                        {SUBJECT_GROUPS.map((grp) => (
                          <div key={grp.stream} className="space-y-1">
                            <p className="text-[11px] font-extrabold text-[var(--theme-brand)]">
                              {grp.labelBn}:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {grp.subjects.map((sub) => {
                                const active = tSubjects.includes(sub)
                                return (
                                  <button
                                    key={sub}
                                    type="button"
                                    onClick={() =>
                                      setTSubjects((prev) =>
                                        prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                                      )
                                    }
                                    className={`rounded-xl border px-2.5 py-1 text-xs font-bold cursor-pointer transition ${
                                      active
                                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                                        : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                                    }`}
                                  >
                                    {active ? '✓ ' : '+ '}
                                    {sub}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                      <input
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-2 text-xs"
                        placeholder="অন্য কোনো সাবজেক্ট থাকলে কমা (,) দিয়ে লিখুন (যেমন: Spoken English, Programming)"
                        value={tCustomSubjects}
                        onChange={(e) => setTCustomSubjects(e.target.value)}
                      />
                    </div>

                    {/* কোন কোন ক্লাস */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold block">কোন কোন ক্লাস পড়ান *:</label>
                      <div className="flex flex-wrap gap-1.5">
                        {TUITION_CLASSES.map((cls) => {
                          const active = tClasses.includes(cls)
                          return (
                            <button
                              key={cls}
                              type="button"
                              onClick={() =>
                                setTClasses((prev) =>
                                  prev.includes(cls) ? prev.filter((x) => x !== cls) : [...prev, cls]
                                )
                              }
                              className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer transition ${
                                active
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {cls}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* স্যালারি ও অন্যান্য তথ্য */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="font-bold block mb-1">প্রত্যাশিত স্যালারি (Expected Salary) *</label>
                        <input
                          required
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: ৩,০০০ – ৫,০০০ টাকা"
                          value={tExpectedSalary}
                          onChange={(e) => setTExpectedSalary(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">বর্তমানে যে স্যালারিতে পড়ান (ঐচ্ছিক)</label>
                        <input
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: ৪,০০০ টাকা (ক্লাস ৯)"
                          value={tCurrentSalary}
                          onChange={(e) => setTCurrentSalary(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="font-bold block mb-1">পড়ানোর এলাকা</label>
                        <input
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: সন্তোষ, টাঙ্গাইল সদর, অনলাইন"
                          value={tArea}
                          onChange={(e) => setTArea(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="font-bold block mb-1">টিউশন অভিজ্ঞতা (ঐচ্ছিক)</label>
                        <input
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                          placeholder="যেমন: ২ বছর (নটর ডেম / টাঙ্গাইল বিন্দুবাসিনী স্কুল)"
                          value={tExperience}
                          onChange={(e) => setTExperience(e.target.value)}
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 w-full cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={tAvailable}
                            onChange={(e) => setTAvailable(e.target.checked)}
                            className="size-4 accent-emerald-700"
                          />
                          <span>আমি এখন নতুন টিউশন নিতে আগ্রহী</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold block mb-1">বিস্তারিত পরিচিতি (ঐচ্ছিক)</label>
                      <textarea
                        rows={3}
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                        placeholder="আপনার পড়ানোর ধরন, সময় বা বাড়তি কোনো তথ্য লিখুন..."
                        value={tBio}
                        onChange={(e) => setTBio(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white py-3 text-sm font-extrabold shadow-md disabled:opacity-50 cursor-pointer"
                    >
                      {busy
                        ? 'সেভ হচ্ছে...'
                        : myTutor
                          ? '✓ টিউটর প্রোফাইল আপডেট করুন (অ্যাডমিন অনুমোদনের জন্য)'
                          : '🚀 টিউটর প্রোফাইল সেভ ও জমা দিন'}
                    </button>
                  </form>
                )}

                {subTab === 'tuition_form' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleSaveTuitionPost}
                      className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-6 space-y-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--theme-card-border)] pb-2.5">
                        <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                          {editPostId ? '✏️ টিউশন পোস্ট এডিট করুন' : '➕ নতুন টিউশন বিজ্ঞপ্তি পোস্ট করুন'}
                        </h2>
                        {editPostId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditPostId(null)
                              setPTitle('')
                              setPSubjects([])
                              setPCustomSubjects('')
                            }}
                            className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            বাতিল
                          </button>
                        )}
                      </div>

                      <input
                        required
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                        placeholder="বিজ্ঞপ্তির শিরোনাম * (যেমন: সন্তোষ এলাকায় ক্লাস ৯ বিজ্ঞান বিভাগের টিউশন)"
                        value={pTitle}
                        onChange={(e) => setPTitle(e.target.value)}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="font-bold block mb-1">ক্লাস *</label>
                          <select
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            value={pClass}
                            onChange={(e) => setPClass(e.target.value)}
                          >
                            {TUITION_CLASSES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="font-bold block mb-1">বিভাগ / স্ট্রিম</label>
                          <select
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            value={pStream}
                            onChange={(e) => setPStream(e.target.value)}
                          >
                            {TUITION_STREAMS.map((s) => (
                              <option key={s} value={s}>{STREAM_LABELS_BN[s] || s}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="font-bold block mb-1">সম্মানী / বেতন *</label>
                          <input
                            required
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            placeholder="যেমন: ৪,০০০ টাকা"
                            value={pSalary}
                            onChange={(e) => setPSalary(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold block">সাবজেক্ট নির্বাচন করুন:</label>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_TUITION_SUBJECTS.map((sub) => {
                            const active = pSubjects.includes(sub)
                            return (
                              <button
                                key={sub}
                                type="button"
                                onClick={() =>
                                  setPSubjects((prev) =>
                                    prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                                  )
                                }
                                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                  active
                                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                                    : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
                                }`}
                              >
                                {active ? '✓ ' : '+ '}
                                {sub}
                              </button>
                            )
                          })}
                        </div>
                        <input
                          className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2 text-xs"
                          placeholder="অন্য বিষয় থাকলে কমা (,) দিয়ে লিখুন"
                          value={pCustomSubjects}
                          onChange={(e) => setPCustomSubjects(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="font-bold block mb-1">সপ্তাহে কত দিন</label>
                          <input
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            placeholder="যেমন: সপ্তাহে ৪ দিন"
                            value={pDays}
                            onChange={(e) => setPDays(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="font-bold block mb-1">লোকেশন</label>
                          <input
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            placeholder="যেমন: সন্তোষ / কাগমারি"
                            value={pLocation}
                            onChange={(e) => setPLocation(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="font-bold block mb-1">যোগাযোগের নম্বর *</label>
                          <input
                            required
                            type="tel"
                            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                            value={pPhone}
                            onChange={(e) => setPPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                        placeholder="টিউশন সংক্রান্ত বিস্তারিত বিবরণ (ঐচ্ছিক)"
                        value={pDetails}
                        onChange={(e) => setPDetails(e.target.value)}
                      />

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white py-3 text-sm font-extrabold shadow-md disabled:opacity-50 cursor-pointer"
                      >
                        {busy ? 'জমা হচ্ছে...' : editPostId ? '✓ আপডেট করুন' : '🚀 টিউশন বিজ্ঞপ্তি জমা দিন'}
                      </button>
                    </form>

                    {myPosts.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-sm font-extrabold text-[var(--theme-text-title)]">
                          আমার জমা দেওয়া টিউশন পোস্ট ({myPosts.length}টি)
                        </h3>
                        {myPosts.map((mp) => (
                          <div
                            key={mp.id}
                            className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-[var(--theme-text-title)]">
                                  {mp.title}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                    mp.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : mp.status === 'rejected'
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {mp.status === 'approved'
                                    ? 'অনুমোদিত'
                                    : mp.status === 'rejected'
                                      ? 'বাতিল'
                                      : 'অপেক্ষমান'}
                                </span>
                              </div>
                              <p className="opacity-75">
                                {mp.target_class} · {mp.salary_offer} · {mp.contact_phone}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditMyPost(mp)}
                                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 text-slate-800 px-3 py-1.5 font-bold cursor-pointer"
                              >
                                <Pencil className="size-3.5" /> এডিট
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!confirm('টিউশন পোস্টটি মুছবেন?')) return
                                  await deleteMyTuitionPost(token, mp.id)
                                  setMyPosts((prev) => prev.filter((x) => x.id !== mp.id))
                                  await refreshPublic()
                                }}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 px-3 py-1.5 font-bold cursor-pointer"
                              >
                                <Trash2 className="size-3.5" /> মুছুন
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
