'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Filter,
  GraduationCap,
  Heart,
  Home,
  Layers,
  MapPin,
  Plus,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { getMe, isTokenExpired, refreshSession, type Profile } from '@/lib/sb'
import {
  ALL_TUITION_SUBJECTS,
  PREFERRED_TIMES,
  STREAM_LABELS_BN,
  TANGAIL_AREAS,
  TUITION_CLASSES,
  TUITION_DAYS_OPTIONS,
  TUITION_DISTRICTS,
  TUITION_MEDIUMS,
  TUITION_STREAMS,
  TUTORING_STYLES,
  getApprovedTuitionPosts,
  getApprovedTutors,
  getJobDisplayCode,
  getTutorDisplayCode,
  inferStreamsFromSubjects,
  parseExperienceYears,
  parseNumericSalary,
  submitTutorRequest,
  type TuitionPost,
  type TutorProfile,
} from '@/lib/tuition'
import { BackNavigation } from './back-navigation'
import { StudentTuitionAccountPanel, TutorDetailView } from './tuition-detail-and-account'

const TOKEN_KEY = 'mbstu_admin_token'
const ITEMS_PER_PAGE = 12

type PortalView = 'home' | 'tutors' | 'jobs' | 'request' | 'account'
type SortOption = 'newest' | 'experienced' | 'salary_asc' | 'salary_desc'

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

export function TuitionDirectoryApp({
  initialTutors,
  initialPosts,
  initialView = 'home',
  initialJobId = null,
  initialTutorId = null,
  initialMbstuOnly = false,
}: {
  initialTutors: TutorProfile[]
  initialPosts: TuitionPost[]
  initialView?: PortalView
  initialJobId?: string | null
  initialTutorId?: string | null
  initialMbstuOnly?: boolean
}) {
  const [tutors, setTutors] = useState<TutorProfile[]>(initialTutors)
  const [tuitionPosts, setTuitionPosts] = useState<TuitionPost[]>(initialPosts)

  const [view, setView] = useState<PortalView>(initialView)
  const [selectedTutor, setSelectedTutor] = useState<TutorProfile | null>(
    () => (initialTutorId ? initialTutors.find((t) => t.id === initialTutorId) || null : null)
  )
  const [selectedJob, setSelectedJob] = useState<TuitionPost | null>(
    () => (initialJobId ? initialPosts.find((p) => p.id === initialJobId) || null : null)
  )

  // অথ
  const [token, setToken] = useState('')
  const [me, setMe] = useState<Profile | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  // ফিল্টার ও সর্টিং (Tutors)
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false)
  const [expandAllFilter, setExpandAllFilter] = useState(false)
  const [openFilterSections, setOpenFilterSections] = useState<Record<string, boolean>>({
    tutor: true,
    location: false,
    academic: true,
    education: false,
    salary: false,
    schedule: false,
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [tutorBadgeFilter, setTutorBadgeFilter] = useState<'all' | 'mbstu' | 'featured'>(
    initialMbstuOnly ? 'mbstu' : 'all'
  )
  const [genderFilter, setGenderFilter] = useState<'Any' | 'Male' | 'Female'>('Any')
  const [districtFilter, setDistrictFilter] = useState('ALL')
  const [areaFilter, setAreaFilter] = useState('')
  const [mediumFilter, setMediumFilter] = useState('ALL')
  const [streamFilter, setStreamFilter] = useState('ALL')
  const [classFilter, setClassFilter] = useState('ALL')
  const [subjectFilter, setSubjectFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('')
  const [salaryBucket, setSalaryBucket] = useState<'all' | 'u3' | '3to5' | '5to8' | '8plus'>('all')
  const [minExpYears, setMinExpYears] = useState(0)
  const [daysFilter, setDaysFilter] = useState('ALL')
  const [timeFilter, setTimeFilter] = useState('ALL')
  const [styleFilter, setStyleFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [page, setPage] = useState(1)

  // Jobs ফিল্টার
  const [jobSearch, setJobSearch] = useState('')
  const [jobMbstuOnly, setJobMbstuOnly] = useState(false)
  const [jobClassFilter, setJobClassFilter] = useState('ALL')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Request Tutor ফর্ম
  const [reqName, setReqName] = useState('')
  const [reqPhone, setReqPhone] = useState('')
  const [reqMedium, setReqMedium] = useState('Bangla Medium')
  const [reqClass, setReqClass] = useState('Class 9')
  const [reqDistrict, setReqDistrict] = useState('Tangail')
  const [reqArea, setReqArea] = useState('')
  const [reqSubjects, setReqSubjects] = useState<string[]>([])
  const [reqSalary, setReqSalary] = useState('')
  const [reqDetails, setReqDetails] = useState('')
  const [reqAgreed, setReqAgreed] = useState(true)
  const [reqBusy, setReqBusy] = useState(false)
  const [reqMsg, setReqMsg] = useState('')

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
        }
      } catch {}
      if (alive) setAuthChecked(true)
    })()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    setPage(1)
  }, [
    searchQuery,
    tutorBadgeFilter,
    genderFilter,
    districtFilter,
    areaFilter,
    mediumFilter,
    streamFilter,
    classFilter,
    subjectFilter,
    deptFilter,
    salaryBucket,
    minExpYears,
    daysFilter,
    timeFilter,
    styleFilter,
    sortBy,
  ])

  const mbstuTutors = useMemo(
    () => tutors.filter((t) => t.is_mbstu_student !== false),
    [tutors]
  )

  const featuredTutors = useMemo(() => {
    const feat = tutors.filter((t) => t.is_featured)
    return feat.length > 0 ? feat : tutors.slice(0, 8)
  }, [tutors])

  const activeFilterCount = useMemo(() => {
    let c = 0
    if (tutorBadgeFilter !== 'all') c++
    if (genderFilter !== 'Any') c++
    if (districtFilter !== 'ALL') c++
    if (areaFilter.trim()) c++
    if (mediumFilter !== 'ALL') c++
    if (streamFilter !== 'ALL') c++
    if (classFilter !== 'ALL') c++
    if (subjectFilter !== 'ALL') c++
    if (deptFilter.trim()) c++
    if (salaryBucket !== 'all') c++
    if (minExpYears > 0) c++
    if (daysFilter !== 'ALL') c++
    if (timeFilter !== 'ALL') c++
    if (styleFilter !== 'ALL') c++
    if (searchQuery.trim()) c++
    return c
  }, [
    tutorBadgeFilter,
    genderFilter,
    districtFilter,
    areaFilter,
    mediumFilter,
    streamFilter,
    classFilter,
    subjectFilter,
    deptFilter,
    salaryBucket,
    minExpYears,
    daysFilter,
    timeFilter,
    styleFilter,
    searchQuery,
  ])

  const resetAllFilters = () => {
    setSearchQuery('')
    setTutorBadgeFilter('all')
    setGenderFilter('Any')
    setDistrictFilter('ALL')
    setAreaFilter('')
    setMediumFilter('ALL')
    setStreamFilter('ALL')
    setClassFilter('ALL')
    setSubjectFilter('ALL')
    setDeptFilter('')
    setSalaryBucket('all')
    setMinExpYears(0)
    setDaysFilter('ALL')
    setTimeFilter('ALL')
    setStyleFilter('ALL')
  }

  const filteredTutors = useMemo(() => {
    const q = normalizeSearchText(searchQuery)
    const areaQ = areaFilter.trim().toLowerCase()
    const deptQ = deptFilter.trim().toLowerCase()

    const out = tutors.filter((t) => {
      if (tutorBadgeFilter === 'mbstu' && t.is_mbstu_student === false) return false
      if (tutorBadgeFilter === 'featured' && !t.is_featured) return false
      if (genderFilter !== 'Any' && (t.gender || 'Male') !== genderFilter) return false
      if (districtFilter !== 'ALL' && (t.district || 'Tangail') !== districtFilter) return false
      if (areaQ && !(t.preferred_area || '').toLowerCase().includes(areaQ)) return false
      if (mediumFilter !== 'ALL' && !(t.mediums || ['Bangla Medium']).includes(mediumFilter)) {
        return false
      }

      const inferred = inferStreamsFromSubjects(t.subjects || [], t.streams || [])
      if (streamFilter !== 'ALL' && !inferred.includes(streamFilter)) return false
      if (classFilter !== 'ALL' && !(t.classes || []).includes(classFilter)) return false
      if (subjectFilter !== 'ALL' && !(t.subjects || []).includes(subjectFilter)) return false

      if (deptQ) {
        const eduStr = `${t.department} ${t.university_name || ''}`.toLowerCase()
        if (!eduStr.includes(deptQ)) return false
      }

      if (salaryBucket !== 'all') {
        const s = parseNumericSalary(t.expected_salary)
        if (salaryBucket === 'u3' && (s <= 0 || s > 3000)) return false
        if (salaryBucket === '3to5' && (s < 3000 || s > 5000)) return false
        if (salaryBucket === '5to8' && (s < 5000 || s > 8000)) return false
        if (salaryBucket === '8plus' && s < 8000) return false
      }

      if (minExpYears > 0 && parseExperienceYears(t.experience) < minExpYears) return false
      if (daysFilter !== 'ALL' && !(t.days_per_week || '').includes(daysFilter)) return false
      if (timeFilter !== 'ALL' && !(t.preferred_times || []).includes(timeFilter)) return false
      if (styleFilter !== 'ALL' && !(t.tutoring_styles || ['Private']).includes(styleFilter)) {
        return false
      }

      if (!q) return true
      const hay = [
        t.full_name,
        getTutorDisplayCode(t),
        t.department,
        t.session_batch,
        t.university_name,
        t.preferred_area,
        t.district,
        t.expected_salary,
        t.current_salary,
        ...(t.streams || []),
        ...(t.subjects || []),
        ...(t.classes || []),
        ...(t.mediums || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })

    if (sortBy === 'experienced') {
      return [...out].sort(
        (a, b) => parseExperienceYears(b.experience) - parseExperienceYears(a.experience)
      )
    }
    if (sortBy === 'salary_asc') {
      return [...out].sort(
        (a, b) =>
          (parseNumericSalary(a.expected_salary) || 999999) -
          (parseNumericSalary(b.expected_salary) || 999999)
      )
    }
    if (sortBy === 'salary_desc') {
      return [...out].sort(
        (a, b) => parseNumericSalary(b.expected_salary) - parseNumericSalary(a.expected_salary)
      )
    }
    return out
  }, [
    tutors,
    searchQuery,
    tutorBadgeFilter,
    genderFilter,
    districtFilter,
    areaFilter,
    mediumFilter,
    streamFilter,
    classFilter,
    subjectFilter,
    deptFilter,
    salaryBucket,
    minExpYears,
    daysFilter,
    timeFilter,
    styleFilter,
    sortBy,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredTutors.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginatedTutors = filteredTutors.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  )

  const filteredJobs = useMemo(() => {
    const q = normalizeSearchText(jobSearch)
    return tuitionPosts.filter((p) => {
      if (jobMbstuOnly && !p.is_mbstu_only) return false
      if (jobClassFilter !== 'ALL' && p.target_class !== jobClassFilter) return false
      if (!q) return true
      const hay = [
        p.title,
        getJobDisplayCode(p),
        p.poster_name,
        p.target_class,
        p.medium,
        p.stream,
        p.location,
        p.district,
        p.salary_offer,
        ...(p.subjects || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [tuitionPosts, jobSearch, jobMbstuOnly, jobClassFilter])

  const openTutorsWith = (opts: {
    mbstuOnly?: boolean
    subject?: string
    cls?: string
    stream?: string
    area?: string
  }) => {
    resetAllFilters()
    if (opts.mbstuOnly) setTutorBadgeFilter('mbstu')
    if (opts.subject) setSubjectFilter(opts.subject)
    if (opts.cls) setClassFilter(opts.cls)
    if (opts.stream) setStreamFilter(opts.stream)
    if (opts.area) setAreaFilter(opts.area)
    setSelectedTutor(null)
    setSelectedJob(null)
    setView('tutors')
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const switchMainView = (next: PortalView) => {
    setSelectedTutor(null)
    setSelectedJob(null)
    setView(next)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!reqName.trim() || !reqPhone.trim() || !reqArea.trim()) {
      setReqMsg('❌ নাম, মোবাইল নম্বর এবং এলাকা লিখুন।')
      return
    }
    if (!reqAgreed) {
      setReqMsg('❌ অনুগ্রহ করে শর্তাবলিতে সম্মতি দিন।')
      return
    }
    setReqBusy(true)
    setReqMsg('')
    try {
      await submitTutorRequest(token || null, {
        user_id: me?.id || null,
        student_name: reqName.trim(),
        phone: reqPhone.trim(),
        medium: reqMedium,
        target_class: reqClass,
        district: reqDistrict,
        area: reqArea.trim(),
        subjects: reqSubjects,
        salary_offer: reqSalary.trim() || null,
        details: reqDetails.trim() || null,
      })
      setReqMsg(
        '✅ আপনার টিউটর রিকোয়েস্ট জমা হয়েছে! অ্যাডমিন যাচাই করে শীঘ্রই যোগাযোগ বা টিউশন জব হিসেবে প্রকাশ করবেন।'
      )
      setReqName('')
      setReqPhone('')
      setReqArea('')
      setReqSubjects([])
      setReqSalary('')
      setReqDetails('')
    } catch (err) {
      setReqMsg('❌ ' + (err instanceof Error ? err.message : 'জমা দেওয়া যায়নি'))
    }
    setReqBusy(false)
  }

  const toggleFilterSection = (key: string) => {
    setOpenFilterSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleExpandAll = () => {
    const next = !expandAllFilter
    setExpandAllFilter(next)
    setOpenFilterSections({
      tutor: next,
      location: next,
      academic: next,
      education: next,
      salary: next,
      schedule: next,
    })
  }

  const copyJobLink = (jobId: string) => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/tuition?view=jobs&job=${encodeURIComponent(jobId)}`
    navigator.clipboard?.writeText(url).catch(() => {})
    setCopiedId(jobId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <main className="min-h-screen py-4 sm:py-6 pb-24 md:pb-12">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 space-y-4">
        <BackNavigation items={[{ label: 'টিউটর ও টিউশন' }]} />

        {/* পোর্টাল টপ বার ও ডেস্কটপ নেভ */}
        <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-700 to-fuchsia-600 text-white shadow">
              <GraduationCap className="size-5" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-black text-[var(--theme-text-title)] leading-tight">
                MBSTU Tutor &amp; Tuition
              </p>
              <p className="text-[10px] font-bold text-purple-700 dark:text-purple-300">
                মাভাবিপ্রবি স্পেশাল টিউটর ও টিউশন পোর্টাল
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs font-bold">
            {(
              [
                { k: 'home', l: 'হোম', icon: Home },
                { k: 'tutors', l: `টিউটর (${tutors.length})`, icon: Users },
                { k: 'jobs', l: `টিউশন জব (${tuitionPosts.length})`, icon: Briefcase },
                { k: 'request', l: 'টিউটর রিকোয়েস্ট', icon: Send },
                { k: 'account', l: me ? 'আমার অ্যাকাউন্ট' : 'লগইন / সাইনআপ', icon: User },
              ] as const
            ).map((it) => {
              const Icon = it.icon
              const active = view === it.k && !selectedTutor && !selectedJob
              return (
                <button
                  key={it.k}
                  type="button"
                  onClick={() => switchMainView(it.k)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 border transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-purple-700 shadow'
                      : 'bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] border-[var(--theme-card-border)] hover:border-purple-600'
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{it.l}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* যদি কোনো টিউটর ডিটেইল ওপেন থাকে */}
        {selectedTutor ? (
          <TutorDetailView
            tutor={selectedTutor}
            token={token || null}
            onBack={() => setSelectedTutor(null)}
            onFilterBySubject={(sub) => openTutorsWith({ subject: sub })}
            onFilterByClass={(cls) => openTutorsWith({ cls })}
            onFilterByArea={(area) => openTutorsWith({ area })}
          />
        ) : selectedJob ? (
          /* টিউশন জব ডিটেইল ভিউ */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSelectedJob(null)
                setView('jobs')
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--theme-text-title)] cursor-pointer"
            >
              <ChevronLeft className="size-4" />
              <span>সব টিউশন জবে ফিরুন</span>
            </button>

            <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-card-border)] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="rounded-full bg-purple-600/15 text-purple-700 dark:text-purple-300 px-2.5 py-0.5 font-mono">
                      Job ID: {getJobDisplayCode(selectedJob)}
                    </span>
                    <span className="rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5">
                      {selectedJob.tutoring_type || 'Home Tutoring'}
                    </span>
                    {selectedJob.is_mbstu_only && (
                      <span className="rounded-full bg-amber-500 text-slate-950 px-2.5 py-0.5 font-extrabold">
                        🎓 MBSTU Special
                      </span>
                    )}
                  </div>
                  <h1 className="text-lg sm:text-2xl font-black text-[var(--theme-text-title)]">
                    {selectedJob.title}
                  </h1>
                  <p className="text-xs opacity-75">
                    {selectedJob.location || 'সন্তোষ'}, {selectedJob.district || 'Tangail'} · পোস্ট:{' '}
                    {new Date(selectedJob.created_at).toLocaleDateString('bn-BD')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Medium</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.medium || 'Bangla Medium'}
                  </span>
                </div>
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Class</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.target_class}
                  </span>
                </div>
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Preferred Tutor</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.tutor_gender || 'Any'}
                  </span>
                </div>
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Tutoring Days</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.days_per_week || '3 Days/Week'}
                  </span>
                </div>
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Duration</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.duration || '1.5 Hours'}
                  </span>
                </div>
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
                  <span className="block text-[10px] opacity-70">Students</span>
                  <span className="font-extrabold text-[var(--theme-text-title)]">
                    {selectedJob.student_count || '1'}
                  </span>
                </div>
                <div className="col-span-2 rounded-2xl border border-emerald-600/30 bg-emerald-600/10 p-3">
                  <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Salary (Per Month)
                  </span>
                  <span className="text-base font-black text-emerald-700 dark:text-emerald-300">
                    {selectedJob.salary_offer}
                  </span>
                </div>
              </div>

              {selectedJob.subjects.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold opacity-75">Subjects:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.subjects.map((sub) => (
                      <span
                        key={sub}
                        className="rounded-xl bg-emerald-700 text-white px-3 py-1 text-xs font-bold"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedJob.details && (
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 text-xs sm:text-sm space-y-1">
                  <p className="font-bold opacity-75">বিস্তারিত তথ্য ও শর্ত:</p>
                  <p className="whitespace-pre-line">{selectedJob.details}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--theme-card-border)]">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold opacity-75 flex items-center gap-1">
                    <Share2 className="size-3.5" /> শেয়ার:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyJobLink(selectedJob.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 font-bold cursor-pointer"
                  >
                    <Copy className="size-3.5" />
                    <span>{copiedId === selectedJob.id ? 'কপি হয়েছে ✓' : 'লিংক কপি'}</span>
                  </button>
                </div>

                <a
                  href={`tel:${selectedJob.contact_phone}`}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white px-5 py-3 text-sm font-extrabold shadow-md"
                >
                  <Send className="size-4" />
                  <span>যোগাযোগ / Apply ({selectedJob.contact_phone})</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ভিউ ১: পোর্টাল হোম (TutorSheba স্টাইল) */}
            {view === 'home' && (
              <div className="space-y-6">
                {/* হিরো সেকশন */}
                <section className="rounded-3xl border border-[var(--theme-card-border)] bg-gradient-to-br from-purple-50 via-[var(--theme-card-bg)] to-fuchsia-50 dark:from-slate-900 dark:via-purple-950/50 dark:to-slate-900 p-6 sm:p-10 text-center space-y-5 shadow-sm">
                  <div className="space-y-2 max-w-2xl mx-auto">
                    <h1 className="text-2xl sm:text-4xl font-black leading-tight text-[var(--theme-text-title)]">
                      সেরা <span className="text-purple-700 dark:text-purple-400">টিউটর ও টিউশন</span> প্ল্যাটফর্ম
                    </h1>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--theme-text-body)] opacity-85 flex items-center justify-center gap-1.5">
                      <MapPin className="size-4 text-rose-500 shrink-0" />
                      <span>সন্তোষ (MBSTU), টাঙ্গাইল ও অনলাইনের জন্য যাচাইকৃত শিক্ষার্থী টিউটর খুঁজুন</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => openTutorsWith({})}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:opacity-95 text-white px-7 py-3.5 text-sm font-extrabold shadow-lg cursor-pointer transition active:scale-95"
                    >
                      <Search className="size-4" />
                      <span>FIND A TUTOR →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMainView('jobs')}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-purple-700/40 bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] px-6 py-3 text-sm font-extrabold hover:border-purple-700 cursor-pointer transition"
                    >
                      <Briefcase className="size-4 text-purple-600" />
                      <span>SEARCH TUITION →</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold pt-1">
                    <button
                      type="button"
                      onClick={() => openTutorsWith({ mbstuOnly: true })}
                      className="rounded-full bg-emerald-600/15 border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 px-4 py-1.5 cursor-pointer hover:bg-emerald-600/25"
                    >
                      🎓 MBSTU স্পেশাল টিউটর: {mbstuTutors.length} জন
                    </button>
                    <button
                      type="button"
                      onClick={() => openTutorsWith({})}
                      className="rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] px-4 py-1.5 cursor-pointer"
                    >
                      মোট টিউটর: {tutors.length} জন
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMainView('jobs')}
                      className="rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] px-4 py-1.5 cursor-pointer"
                    >
                      চলমান টিউশন: {tuitionPosts.length}টি
                    </button>
                  </div>
                </section>

                {/* স্পেশাল MBSTU স্টুডেন্ট টিউটর শাখা */}
                <section className="rounded-3xl border-2 border-emerald-600/35 bg-gradient-to-br from-emerald-50/70 via-[var(--theme-card-bg)] to-cyan-50/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-cyan-950/30 p-4 sm:p-6 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 text-white px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                        <GraduationCap className="size-3.5" /> Special MBSTU Branch
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)] mt-1">
                        শুধুমাত্র MBSTU শিক্ষার্থীদের স্পেশাল শাখা
                      </h2>
                      <p className="text-xs opacity-75">
                        মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের বিভিন্ন বিভাগ ও সেশনের ভেরিফাইড স্টুডেন্ট টিউটর
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTutorsWith({ mbstuOnly: true })}
                      className="rounded-full border border-emerald-700/40 bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold hover:opacity-90 cursor-pointer"
                    >
                      সব MBSTU টিউটর দেখুন →
                    </button>
                  </div>

                  {mbstuTutors.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-6 text-center text-xs font-bold">
                      এখনো কোনো MBSTU টিউটর যুক্ত হয়নি। স্টুডেন্ট অ্যাকাউন্ট দিয়ে প্রথম টিউটর হিসেবে যুক্ত হোন!
                    </div>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                      {mbstuTutors.slice(0, 10).map((t) => (
                        <div
                          key={t.id}
                          className="w-60 shrink-0 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 flex flex-col items-center text-center space-y-2.5 shadow-xs relative overflow-hidden"
                        >
                          <span className="absolute -left-7 top-3 -rotate-45 bg-emerald-700 text-white text-[9px] font-black px-8 py-0.5 shadow">
                            MBSTU
                          </span>
                          {t.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={t.avatar_url}
                              alt={t.full_name}
                              className="size-16 rounded-full object-cover object-top border-2 border-emerald-600 bg-white"
                            />
                          ) : (
                            <div className="size-16 rounded-full bg-emerald-700 text-white font-black text-xl flex items-center justify-center">
                              {(t.full_name || 'M').charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0 w-full space-y-0.5">
                            <p className="font-black text-sm text-[var(--theme-text-title)] truncate flex items-center justify-center gap-1">
                              <span className="truncate">{t.full_name}</span>
                              <CheckCircle2 className="size-3.5 fill-emerald-600 text-white shrink-0" />
                            </p>
                            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
                              {t.department} · সেশন {t.session_batch}
                            </p>
                            <p className="text-[10px] opacity-75 truncate">
                              {t.subjects.slice(0, 3).join(', ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTutor(t)}
                            className="w-full rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 text-white py-2 text-xs font-extrabold cursor-pointer"
                          >
                            View Details
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* পপুলার / ফিচার্ড টিউটর ক্যারোসেল */}
                {featuredTutors.length > 0 && (
                  <section className="space-y-3">
                    <div className="text-center space-y-1.5">
                      <span className="inline-block rounded-full bg-purple-600/15 text-purple-700 dark:text-purple-300 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                        Verified Tutors
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black text-[var(--theme-text-title)]">
                        Our Popular Tutors
                      </h2>
                      <div>
                        <button
                          type="button"
                          onClick={() => openTutorsWith({})}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-4 py-1.5 text-xs font-bold hover:border-purple-600 cursor-pointer"
                        >
                          View More →
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                      {featuredTutors.map((t) => (
                        <div
                          key={t.id}
                          className="w-64 shrink-0 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 flex flex-col items-center text-center space-y-2.5 shadow-xs relative overflow-hidden"
                        >
                          {t.is_featured && (
                            <span className="absolute -left-7 top-3 -rotate-45 bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white text-[9px] font-black px-8 py-0.5 shadow">
                              FEATURED
                            </span>
                          )}
                          {t.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={t.avatar_url}
                              alt={t.full_name}
                              className="size-20 rounded-xl object-cover object-top border border-[var(--theme-card-border)] bg-white"
                            />
                          ) : (
                            <div className="size-20 rounded-xl bg-purple-700 text-white font-black text-2xl flex items-center justify-center">
                              {(t.full_name || 'T').charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0 w-full space-y-1">
                            <p className="font-black text-sm text-[var(--theme-text-title)] truncate">
                              {t.full_name}
                            </p>
                            <p className="text-[11px] opacity-75 truncate">
                              {t.university_name || 'MBSTU'} · {t.department}
                            </p>
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/60 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                              <MapPin className="size-3" /> {t.district || 'Tangail'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTutor(t)}
                            className="w-full rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white py-2 text-xs font-extrabold cursor-pointer"
                          >
                            View Details
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* সাবজেক্ট ও ক্লাস স্পেশালিস্ট দ্রুত এক্সপ্লোর */}
                <section className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 space-y-4">
                  <div className="text-center space-y-1">
                    <h2 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                      Find Your Subject &amp; Class Specialist
                    </h2>
                    <p className="text-xs opacity-75">
                      পছন্দের বিষয়, বিভাগ বা ক্লাসে ক্লিক করে সাথে সাথে টিউটর তালিকা দেখুন
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold opacity-75">কম্বাইন্ড বিভাগ ও সাবজেক্ট:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {TUITION_STREAMS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => openTutorsWith({ stream: st })}
                          className="rounded-full bg-purple-600/10 border border-purple-600/30 px-3 py-1 text-xs font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-600/20 cursor-pointer"
                        >
                          {STREAM_LABELS_BN[st] || st}
                        </button>
                      ))}
                      {ALL_TUITION_SUBJECTS.slice(0, 12).map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => openTutorsWith({ subject: sub })}
                          className="rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1 text-xs font-bold text-[var(--theme-text-title)] hover:border-purple-600 cursor-pointer"
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--theme-card-border)]">
                    <p className="text-xs font-bold opacity-75">ক্লাস অনুযায়ী খুঁজুন:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {TUITION_CLASSES.map((cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => openTutorsWith({ cls })}
                          className="rounded-full bg-emerald-600/10 border border-emerald-600/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 cursor-pointer"
                        >
                          {cls}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ভিউ ২: টিউটর লিস্ট (২-কলাম গ্রিড + ফিল্টার ড্রয়ার + সর্টিং + পেজিনেশন) */}
            {view === 'tutors' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                        Tutor List
                      </h1>
                      <p className="text-xs opacity-75">
                        Showing {filteredTutors.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}–
                        {Math.min(safePage * ITEMS_PER_PAGE, filteredTutors.length)} of{' '}
                        {filteredTutors.length} Tutors
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFilterDrawerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white px-3.5 py-2 text-xs font-extrabold shadow cursor-pointer"
                      >
                        <Filter className="size-3.5" />
                        <span>Filter</span>
                        {activeFilterCount > 0 && (
                          <span className="rounded-full bg-white text-purple-800 px-1.5 py-0.2 text-[10px] font-black">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>

                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2 text-xs font-bold text-[var(--theme-text-title)]"
                      >
                        <option value="newest">Newest first</option>
                        <option value="experienced">Most experienced</option>
                        <option value="salary_asc">Salary: low to high</option>
                        <option value="salary_desc">Salary: high to low</option>
                      </select>
                    </div>
                  </div>

                  {/* কুইক স্ট্যাটাস চিপস */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setTutorBadgeFilter((p) => (p === 'mbstu' ? 'all' : 'mbstu'))
                      }
                      className={`rounded-full border px-3 py-1 font-bold cursor-pointer ${
                        tutorBadgeFilter === 'mbstu'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/30'
                      }`}
                    >
                      🎓 MBSTU Special ({mbstuTutors.length})
                    </button>

                    {classFilter !== 'ALL' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-600/15 text-purple-700 dark:text-purple-300 px-3 py-1 font-bold">
                        {classFilter}
                        <button type="button" onClick={() => setClassFilter('ALL')} className="cursor-pointer">
                          <X className="size-3" />
                        </button>
                      </span>
                    )}
                    {subjectFilter !== 'ALL' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-600/15 text-purple-700 dark:text-purple-300 px-3 py-1 font-bold">
                        {subjectFilter}
                        <button type="button" onClick={() => setSubjectFilter('ALL')} className="cursor-pointer">
                          <X className="size-3" />
                        </button>
                      </span>
                    )}
                    {streamFilter !== 'ALL' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-600/15 text-purple-700 dark:text-purple-300 px-3 py-1 font-bold">
                        {STREAM_LABELS_BN[streamFilter] || streamFilter}
                        <button type="button" onClick={() => setStreamFilter('ALL')} className="cursor-pointer">
                          <X className="size-3" />
                        </button>
                      </span>
                    )}
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="text-xs font-extrabold text-rose-600 hover:underline px-2 cursor-pointer"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                {paginatedTutors.length === 0 ? (
                  <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-10 text-center space-y-3">
                    <Users className="size-10 mx-auto text-purple-600 opacity-60" />
                    <p className="text-sm font-bold text-[var(--theme-text-title)]">
                      এই ফিল্টারে কোনো টিউটর পাওয়া যায়নি।
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="rounded-xl bg-purple-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {paginatedTutors.map((t) => (
                      <article
                        key={t.id}
                        className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 sm:p-4 flex flex-col items-center justify-between text-center shadow-xs hover:border-purple-600 transition space-y-2.5"
                      >
                        <div className="w-full flex flex-col items-center space-y-2">
                          <div className="relative">
                            {t.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={t.avatar_url}
                                alt={t.full_name}
                                className="size-18 sm:size-20 rounded-full object-cover object-top border-2 border-purple-600/30 bg-white"
                              />
                            ) : (
                              <div className="size-18 sm:size-20 rounded-full bg-purple-700 text-white font-black text-xl flex items-center justify-center">
                                {(t.full_name || 'T').charAt(0)}
                              </div>
                            )}
                            {t.is_mbstu_student !== false && (
                              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-emerald-700 text-white px-2 py-0.2 text-[9px] font-black border border-white whitespace-nowrap">
                                MBSTU
                              </span>
                            )}
                          </div>

                          <div className="w-full space-y-0.5 pt-1">
                            <h2 className="font-black text-xs sm:text-sm text-[var(--theme-text-title)] line-clamp-1 flex items-center justify-center gap-1">
                              <span className="truncate">{t.full_name}</span>
                              <CheckCircle2 className="size-3.5 fill-emerald-600 text-white shrink-0" />
                            </h2>
                            <p className="text-[11px] font-semibold opacity-80 line-clamp-1">
                              {t.university_name || 'MBSTU'} · {t.department}
                            </p>
                            <p className="text-[10px] opacity-65 line-clamp-1">
                              {t.subjects.slice(0, 3).join(', ')}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-center gap-1">
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-rose-300/60 bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                              <MapPin className="size-2.5" /> {t.district || 'Tangail'}
                            </span>
                            <span className="rounded-full bg-[var(--theme-surface-2)] border border-[var(--theme-card-border)] px-2 py-0.5 text-[10px] font-bold">
                              ৳ {t.expected_salary}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedTutor(t)}
                          className="w-full rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:opacity-95 text-white py-2 text-xs font-extrabold cursor-pointer"
                        >
                          View Details
                        </button>
                      </article>
                    ))}
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-1.5 pt-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-2 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPage(n)}
                        className={`size-8 rounded-xl text-xs font-extrabold border cursor-pointer ${
                          n === safePage
                            ? 'bg-purple-700 text-white border-purple-700'
                            : 'bg-[var(--theme-card-bg)] border-[var(--theme-card-border)]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-2 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ভিউ ৩: টিউশন জবস */}
            {view === 'jobs' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                        Tuition Jobs
                      </h1>
                      <p className="text-xs opacity-75">
                        Showing {filteredJobs.length} available tuition posts
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchMainView('account')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="size-3.5" /> পোস্ট করুন (স্টুডেন্ট)
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-purple-600" />
                      <input
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] pl-9 pr-3 py-2 text-xs sm:text-sm"
                        placeholder="ক্লাস, সাবজেক্ট, লোকেশন বা Job ID দিয়ে খুঁজুন..."
                        value={jobSearch}
                        onChange={(e) => setJobSearch(e.target.value)}
                      />
                    </div>
                    <select
                      value={jobClassFilter}
                      onChange={(e) => setJobClassFilter(e.target.value)}
                      className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2 text-xs font-bold"
                    >
                      <option value="ALL">সকল ক্লাস</option>
                      {TUITION_CLASSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setJobMbstuOnly((v) => !v)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                        jobMbstuOnly
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                      }`}
                    >
                      🎓 MBSTU অগ্রাধিকার
                    </button>
                  </div>
                </div>

                {filteredJobs.length === 0 ? (
                  <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-10 text-center space-y-2">
                    <Briefcase className="size-10 mx-auto text-purple-600 opacity-60" />
                    <p className="text-sm font-bold">কোনো অনুমোদিত টিউশন জব পাওয়া যায়নি।</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredJobs.map((job) => (
                      <article
                        key={job.id}
                        className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 space-y-3 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold opacity-75 flex items-center gap-1">
                              <MapPin className="size-3.5 text-rose-500" />
                              <span>
                                {job.location || 'সন্তোষ'}, {job.district || 'Tangail'}
                              </span>
                            </p>
                            <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                              {job.title}
                            </h2>
                          </div>
                          <span className="shrink-0 rounded-lg border border-purple-400/50 bg-purple-600/10 px-2 py-0.5 text-[10px] font-extrabold text-purple-700 dark:text-purple-300 font-mono">
                            ID: {getJobDisplayCode(job)}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                          <span className="rounded-full bg-purple-700 text-white px-2.5 py-0.5">
                            {job.tutoring_type || 'Home Tutoring'}
                          </span>
                          <span className="rounded-full bg-slate-200 text-slate-800 px-2.5 py-0.5">
                            {new Date(job.created_at).toLocaleDateString('bn-BD')}
                          </span>
                          {job.is_mbstu_only && (
                            <span className="rounded-full bg-emerald-700 text-white px-2.5 py-0.5">
                              🎓 MBSTU Only
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                          <div>
                            <span className="opacity-70 block text-[10px]">Medium:</span>
                            <b>{job.medium || 'Bangla Medium'}</b>
                          </div>
                          <div>
                            <span className="opacity-70 block text-[10px]">Class:</span>
                            <b>{job.target_class}</b>
                          </div>
                          <div>
                            <span className="opacity-70 block text-[10px]">Preferred Tutor:</span>
                            <b>{job.tutor_gender || 'Any'}</b>
                          </div>
                          <div>
                            <span className="opacity-70 block text-[10px]">Tutoring Days:</span>
                            <b>{job.days_per_week || '3 Days/Week'}</b>
                          </div>
                        </div>

                        {job.subjects.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {job.subjects.map((sub) => (
                              <span
                                key={sub}
                                className="rounded-md bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-bold"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--theme-card-border)]">
                          <div>
                            <span className="block text-[10px] opacity-70">Salary:</span>
                            <span className="text-sm font-black text-purple-700 dark:text-purple-300">
                              {job.salary_offer}/Month
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedJob(job)}
                            className="rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                          >
                            View Details
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ভিউ ৪: টিউটর রিকোয়েস্ট ("আপনি কি টিউটর খুঁজছেন?") */}
            {view === 'request' && (
              <div className="max-w-2xl mx-auto rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 sm:p-7 space-y-4 shadow-sm">
                <div className="space-y-1 border-b border-[var(--theme-card-border)] pb-3">
                  <h1 className="text-xl sm:text-2xl font-black text-[var(--theme-text-title)]">
                    আপনি কি টিউটর খুঁজছেন?
                  </h1>
                  <p className="text-xs sm:text-sm opacity-80">
                    তাহলে তথ্যটি পূরণ করে জানান আপনি কোন ক্লাস/এরিয়ার জন্য টিউটর খুঁজছেন। সাবমিট করলে অ্যাডমিন যাচাই করে ব্যবস্থা নেবেন।
                  </p>
                </div>

                {reqMsg && (
                  <div
                    className={`rounded-2xl border p-3 text-xs font-bold text-center ${
                      reqMsg.startsWith('✅')
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    {reqMsg}
                  </div>
                )}

                <form onSubmit={handleRequestSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="font-bold block mb-1">Student / Guardian Name *</label>
                    <input
                      required
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                      placeholder="আপনার নাম লিখুন"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Phone *</label>
                    <input
                      required
                      type="tel"
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                      placeholder="017XXXXXXXX"
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold block mb-1">Select Medium *</label>
                      <select
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                        value={reqMedium}
                        onChange={(e) => setReqMedium(e.target.value)}
                      >
                        {TUITION_MEDIUMS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Select Class *</label>
                      <select
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                        value={reqClass}
                        onChange={(e) => setReqClass(e.target.value)}
                      >
                        {TUITION_CLASSES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Select District *</label>
                      <select
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                        value={reqDistrict}
                        onChange={(e) => setReqDistrict(e.target.value)}
                      >
                        {TUITION_DISTRICTS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Area *</label>
                      <input
                        required
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                        placeholder="যেমন: সন্তোষ / আকুরটাকুর পাড়া"
                        value={reqArea}
                        onChange={(e) => setReqArea(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold block mb-1">Subjects (ঐচ্ছিক)</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_TUITION_SUBJECTS.slice(0, 12).map((sub) => {
                        const active = reqSubjects.includes(sub)
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() =>
                              setReqSubjects((p) =>
                                p.includes(sub) ? p.filter((x) => x !== sub) : [...p, sub]
                              )
                            }
                            className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                              active ? 'bg-purple-700 text-white border-purple-700' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                            }`}
                          >
                            {sub}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <input
                    className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                    placeholder="বাজেট / বেতন (যেমন: ৪,০০০ – ৬,০০০ টাকা - ঐচ্ছিক)"
                    value={reqSalary}
                    onChange={(e) => setReqSalary(e.target.value)}
                  />
                  <textarea
                    rows={3}
                    className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
                    placeholder="বিস্তারিত তথ্য লিখুন (ঐচ্ছিক)"
                    value={reqDetails}
                    onChange={(e) => setReqDetails(e.target.value)}
                  />

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reqAgreed}
                      onChange={(e) => setReqAgreed(e.target.checked)}
                      className="size-4 accent-purple-700"
                    />
                    <span>তথ্য যাচাইয়ের পর যোগাযোগের জন্য সম্মতি দিচ্ছি।</span>
                  </label>

                  <button
                    type="submit"
                    disabled={reqBusy}
                    className="w-full rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white py-3 text-sm font-extrabold shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {reqBusy ? 'সাবমিট হচ্ছে...' : 'Submit'}
                  </button>
                </form>
              </div>
            )}

            {/* ভিউ ৫: স্টুডেন্ট অ্যাকাউন্ট / পোস্ট */}
            {view === 'account' && (
              <StudentTuitionAccountPanel
                token={token}
                me={me}
                authChecked={authChecked}
                onRefreshPublic={refreshPublic}
                onProfileUpdated={(next) => setMe(next)}
              />
            )}
          </>
        )}
      </div>

      {/* অ্যাডভান্সড অ্যাকর্ডিয়ন ফিল্টার ড্রয়ার (TutorSheba স্টাইল) */}
      {filterDrawerOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] border border-[var(--theme-card-border)] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)]">
              <h2 className="text-base font-black text-[var(--theme-text-title)] flex items-center gap-2">
                <SlidersHorizontal className="size-4 text-purple-600" />
                <span>Find your tutor</span>
              </h2>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="rounded-full p-1.5 border border-[var(--theme-card-border)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-purple-600" />
                <input
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] pl-9 pr-3 py-2.5 text-sm"
                  placeholder="Tutor name, ID (e.g. MBSTU-...), subject, class..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExpandAll}
                  className="font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
                >
                  {expandAllFilter ? 'Collapse all' : 'Expand all'}
                </button>
              </div>

              {/* 1. Tutor */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('tutor')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Tutor Type &amp; Gender</span>
                  {openFilterSections.tutor ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.tutor && (
                  <div className="p-3 space-y-2.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { k: 'all', l: 'All' },
                          { k: 'mbstu', l: '🎓 MBSTU' },
                          { k: 'featured', l: '⭐ Featured' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.k}
                          type="button"
                          onClick={() => setTutorBadgeFilter(t.k)}
                          className={`py-2 rounded-xl border font-bold cursor-pointer ${
                            tutorBadgeFilter === t.k
                              ? 'bg-purple-700 text-white border-purple-700'
                              : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                          }`}
                        >
                          {t.l}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['Any', 'Male', 'Female'] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGenderFilter(g)}
                          className={`py-2 rounded-xl border font-bold cursor-pointer ${
                            genderFilter === g
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Location */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('location')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Location</span>
                  {openFilterSections.location ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.location && (
                  <div className="p-3 space-y-2">
                    <select
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2"
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                    >
                      <option value="ALL">All districts</option>
                      {TUITION_DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <input
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2"
                      placeholder="এলাকা লিখুন (যেমন: সন্তোষ, কাগমারি)"
                      value={areaFilter}
                      onChange={(e) => setAreaFilter(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-1">
                      {TANGAIL_AREAS.slice(0, 6).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setAreaFilter(a.split('(')[0].trim())}
                          className="rounded-full border border-[var(--theme-card-border)] px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Medium, Class & Subject */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('academic')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Medium, class &amp; subject</span>
                  {openFilterSections.academic ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.academic && (
                  <div className="p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2.5 py-2"
                        value={mediumFilter}
                        onChange={(e) => setMediumFilter(e.target.value)}
                      >
                        <option value="ALL">All mediums</option>
                        {TUITION_MEDIUMS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                      <select
                        className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2.5 py-2"
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                      >
                        <option value="ALL">All classes</option>
                        {TUITION_CLASSES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <select
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2.5 py-2"
                      value={streamFilter}
                      onChange={(e) => setStreamFilter(e.target.value)}
                    >
                      <option value="ALL">All streams / combined</option>
                      {TUITION_STREAMS.map((st) => (
                        <option key={st} value={st}>{STREAM_LABELS_BN[st] || st}</option>
                      ))}
                    </select>
                    <select
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2.5 py-2"
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                    >
                      <option value="ALL">All subjects</option>
                      {ALL_TUITION_SUBJECTS.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* 4. Education */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('education')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Education (Department / University)</span>
                  {openFilterSections.education ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.education && (
                  <div className="p-3">
                    <input
                      className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2"
                      placeholder="e.g. CSE, ICT, MBSTU"
                      value={deptFilter}
                      onChange={(e) => setDeptFilter(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* 5. Salary & Experience */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('salary')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Salary &amp; experience</span>
                  {openFilterSections.salary ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.salary && (
                  <div className="p-3 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { k: 'all', l: 'Any Salary' },
                          { k: 'u3', l: 'Up to 3,000' },
                          { k: '3to5', l: '3,000 – 5,000' },
                          { k: '5to8', l: '5,000 – 8,000' },
                          { k: '8plus', l: '8,000+' },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.k}
                          type="button"
                          onClick={() => setSalaryBucket(b.k)}
                          className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                            salaryBucket === b.k
                              ? 'bg-purple-700 text-white border-purple-700'
                              : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                          }`}
                        >
                          {b.l}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[0, 1, 2, 3, 5].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setMinExpYears(yr)}
                          className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                            minExpYears === yr
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                          }`}
                        >
                          {yr === 0 ? 'Any Exp' : `${yr}+ yrs`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Schedule & Style */}
              <div className="rounded-2xl border border-[var(--theme-card-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleFilterSection('schedule')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--theme-surface-2)] font-bold text-[var(--theme-text-title)] cursor-pointer"
                >
                  <span>Schedule &amp; style</span>
                  {openFilterSections.schedule ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {openFilterSections.schedule && (
                  <div className="p-3 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setDaysFilter('ALL')}
                        className={`rounded-lg border px-2.5 py-1 font-bold cursor-pointer ${
                          daysFilter === 'ALL' ? 'bg-purple-700 text-white border-purple-700' : 'border-[var(--theme-card-border)]'
                        }`}
                      >
                        Any Days
                      </button>
                      {TUITION_DAYS_OPTIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDaysFilter(d)}
                          className={`rounded-lg border px-2.5 py-1 font-bold cursor-pointer ${
                            daysFilter === d ? 'bg-purple-700 text-white border-purple-700' : 'border-[var(--theme-card-border)]'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['ALL', ...PREFERRED_TIMES] as const).map((tm) => (
                        <button
                          key={tm}
                          type="button"
                          onClick={() => setTimeFilter(tm)}
                          className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                            timeFilter === tm ? 'bg-emerald-700 text-white border-emerald-700' : 'border-[var(--theme-card-border)]'
                          }`}
                        >
                          {tm === 'ALL' ? 'Any Time' : tm}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['ALL', ...TUTORING_STYLES] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStyleFilter(st)}
                          className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                            styleFilter === st ? 'bg-slate-900 text-white border-slate-900' : 'border-[var(--theme-card-border)]'
                          }`}
                        >
                          {st === 'ALL' ? 'All Styles' : st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--theme-card-border)] bg-[var(--theme-surface-2)]">
              <button
                type="button"
                onClick={resetAllFilters}
                className="rounded-xl border border-[var(--theme-card-border)] px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                className="flex-1 rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white py-2.5 text-xs font-extrabold cursor-pointer"
              >
                Search tutors ({filteredTutors.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* মোবাইল বটম ৫-আইটেম ট্যাব বার (শুধু /tuition পেজে) */}
      <nav
        aria-label="টিউটর পোর্টাল নেভিগেশন"
        className="fixed bottom-0 inset-x-0 z-50 md:hidden border-t border-[var(--theme-card-border)] bg-[var(--theme-header-bg,var(--theme-bg-solid))]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
      >
        <div className="mx-auto grid h-14 grid-cols-5 items-stretch px-1 text-[10px]">
          {(
            [
              { k: 'account', l: me ? 'অ্যাকাউন্ট' : 'লগইন', icon: User },
              { k: 'jobs', l: 'টিউশন', icon: Briefcase },
              { k: 'home', l: 'হোম', icon: Home },
              { k: 'tutors', l: 'টিউটর', icon: GraduationCap },
              { k: 'request', l: 'রিকোয়েস্ট', icon: Send },
            ] as const
          ).map((item) => {
            const Icon = item.icon
            const active = view === item.k && !selectedTutor && !selectedJob
            return (
              <button
                key={item.k}
                type="button"
                onClick={() => switchMainView(item.k)}
                className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
                  active
                    ? 'text-purple-700 dark:text-purple-300 font-extrabold'
                    : 'text-[var(--theme-text-body)] font-medium opacity-80'
                }`}
              >
                <span
                  className={`flex items-center justify-center rounded-full p-1 ${
                    active ? 'bg-purple-700 text-white shadow' : ''
                  }`}
                >
                  <Icon className="size-4" />
                </span>
                <span className="truncate">{item.l}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </main>
  )
}
