"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  SB_URL, SB_KEY,
  login, sendSignupOtp, verifyOtpAndSignUp, getMe, getAllPosts, getAllProfilesAdmin, setPostHidden, setPostAuthorAvatarVisible,
  getCategoryNames, getCategories, updatePost, deletePost, uploadImage, uploadVideo,
  getPendingComments, approveComment, deleteComment,
  getReporters, updateMyProfile, createPostReturningId, removeAllImages,
  getLeaders, POSITIONS,
  isTokenExpired, refreshSession,
} from "../../lib/sb"
import type { Post, PendingComment, Profile, CategoryRow, UserType, SignupInfo } from "../../lib/sb"
import { getCampusClubs, type ClubItem } from "../../lib/clubs"
import { getCommunityPages, type CommunityPage } from "../../lib/pages"
import { getAdminSubmissions } from "../../lib/submissions"
import {
  MEMBER_SKILLS,
  BLOOD_GROUPS,
  parseBioMetadata,
  encodeBioMetadata,
  isPressCardEligible,
} from "../../lib/member-skills"
import { getSiteSettings, DEFAULT_SITE_SETTINGS, type SiteSettings } from "../../lib/site-settings"
import LeadershipManager from "./leadership-manager"
import NoticeManager from "./notice-manager"
import HeroManager from "./hero-manager"
import HeroBannerManager from "./hero-banner-manager"
import TickerManager from "./ticker-manager"
import StudentManager from "./student-manager"
import SectionLimits from "./section-limits"
import SiteSettingsManager from "./site-settings-manager"
import DirectorManager from "./director-manager"
import CategoryManager from "./category-manager"
import ClubManager from "./club-manager"
import FacultyManager from "./faculty-manager"
import AssociationManager from "./association-manager"
import SocialSiteManager from "./social-site-manager"
import AdministrationManager from "./administration-manager"
import CommunityPageManager from "./community-page-manager"
import StoryManager from "./story-manager"
import UsersManager from "./users-manager"
import SubmissionSender from "./submission-sender"
import SubmissionsInbox from "./submissions-inbox"
import TeacherColumnManager from "./teacher-column-manager"
import ContentHubManager from "./content-hub-manager"
import MembershipManager from "./membership-manager"
import ResourceManager from "./resource-manager"
import EventManager from "./event-manager"
import FeedbackNewsletterManager from "./feedback-newsletter-manager"
import PollsPodcastManager from "./polls-podcast-manager"
import BackupExportManager from "./backup-export-manager"
import EpaperManager from "./epaper-manager"
import NewsroomWorkflow from "./newsroom-workflow"
import CouncilArchiveManager from "./council-archive-manager"
import AlumniOpportunityManager from "./alumni-opportunity-manager"
import AdManager from "./ad-manager"
import OfficialPostManager from "./official-post-manager"
import TuitionManager from "./tuition-manager"
import { CalendarManager } from "./calendar-manager"
import { NewspapersManager } from "./newspapers-manager"
import NewsPhotocardStudio from "../../components/admin/news-photocard-studio"
import ImageSection, { useImageSection } from "../../components/portal/image-section"
import { GlobalTextStudio } from "../../components/portal/global-text-studio"
import FbPostComposer from "../../components/admin/fb-post-composer"
import { DigitalIdCard } from "../../components/portal/digital-id-card"
import { BackNavigation } from "../../components/portal/back-navigation"
import {
  Menu, X, ExternalLink, LogOut, Newspaper, Bell, Radio, MessageSquare, Megaphone,
  Sparkles, Sliders, Layers, Building2, GraduationCap, Users, UserCheck,
  Star, FileText, FileCheck2, BookOpen, Globe2, ShieldCheck, User, Settings, Upload, Trash2,
  Camera, Eye, EyeOff, Film, Briefcase, Inbox, Send, Feather, CreditCard, UserPlus,
  CalendarDays, Mail, BarChart3, Database, Search, FileEdit, History, Palette,
} from "lucide-react"

const TOKEN_KEY = "mbstu_admin_token"
const MAX_VIDEO_MB = 50
const CATS = ["ক্যাম্পাস সংবাদ", "ক্লাব", "একাডেমিক", "গবেষণা", "খেলাধুলা", "সংস্কৃতি", "পরিবেশ"]
const ADMIN_SIDEBAR_MODAL_ID = "admin-sidebar-drawer"

type AdminHistoryWindow = Window & {
  __mbstuModalStack?: string[]
  __mbstuIgnoreModalPop?: boolean
}

const DOMAIN_TYPOS: Record<string, string> = {
  "gail.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "yaho.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
}

const BLOCKED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "fake.com",
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
])

function validateEmailAddress(raw: string): string | null {
  const email = raw.trim().toLowerCase()
  if (!email) return "❌ ইমেইল ঠিকানা লিখুন"
  if (/\s/.test(email) || email.length > 254) {
    return "❌ সঠিক ইমেইল ঠিকানা দিন (যেমন: name@gmail.com)"
  }

  const parts = email.split("@")
  if (parts.length !== 2) {
    return "❌ ইমেইল ঠিকানায় সঠিক '@' চিহ্ন থাকতে হবে (যেমন: name@gmail.com)"
  }

  const [local, domain] = parts
  if (!local || domain === undefined || local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return "❌ সঠিক ইমেইল ঠিকানা দিন (যেমন: name@gmail.com)"
  }
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) {
    return "❌ ইমেইল ঠিকানায় অবৈধ অক্ষর রয়েছে"
  }

  if (!domain || domain.length > 253 || !domain.includes(".") || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return "❌ ইমেইলের ডোমেইন সঠিক নয় (যেমন: gmail.com)"
  }

  const labels = domain.split(".")
  const tld = labels[labels.length - 1]
  if (!/^[a-z]{2,}$/i.test(tld) || labels.some((l) => !l || l.startsWith("-") || l.endsWith("-") || !/^[a-z0-9-]+$/i.test(l))) {
    return "❌ ইমেইলের ডোমেইন সঠিক নয় (যেমন: gmail.com)"
  }

  if (DOMAIN_TYPOS[domain]) {
    return `❌ ইমেইলের ডোমেইন ভুল মনে হচ্ছে ("${domain}") — সম্ভবত "${DOMAIN_TYPOS[domain]}" হবে?`
  }

  if (BLOCKED_EMAIL_DOMAINS.has(domain)) {
    return "❌ অনুগ্রহ করে আপনার আসল ও সক্রিয় ইমেইল ঠিকানা ব্যবহার করুন"
  }

  return null
}

const inp = "w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition"
const smallInp = "w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-cyan-600"
const btn = "w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl py-3 font-bold text-sm disabled:opacity-50 cursor-pointer shadow-md transition active:scale-98"
const lbl = "text-[11px] font-semibold text-cyan-200/90 block mb-1"
const profileLbl = "text-xs font-bold text-slate-700 block mb-1"

type Tab =
  | "posts" | "epaper_manager" | "official_posts" | "photocard_studio" | "stories" | "comments" | "profile" | "leaders" | "notices"
  | "hero" | "hero_banner" | "ticker" | "students" | "limits" | "site_settings"
  | "directors" | "categories" | "clubs" | "faculties" | "associations"
  | "social_sites" | "administration" | "community_pages" | "send_submission"
  | "submissions_inbox" | "teacher_columns" | "content_hub" | "membership_apps"
  | "resource_manager" | "event_manager" | "feedback_newsletter" | "polls_podcast" | "backup_export"
  | "newsroom" | "council_archive" | "ad_manager" | "tuition_manager"
  | "alumni_opportunities"
  | "newspapers_manager" | "calendar_manager"
  | "users_teacher" | "users_student" | "users_staff" | "users_reporter"

type NavItem = {
  id: Tab
  label: string
  icon: typeof Newspaper
  badge?: number
  adminOnly?: boolean
  modOrAdmin?: boolean
  noticeAccess?: boolean
  pageAccess?: boolean
  senderAccess?: boolean
  profileAccess?: boolean
}

export type PostMediaItem = {
  id?: string
  title: string
  subtitle: string
  description: string
  date: string
  caption: string
  url: string
}

async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
    return file
  }
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const c = document.createElement("canvas")
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height)
    if (typeof bmp.close === "function") bmp.close()

    const outType =
      file.type === "image/png"
        ? "image/png"
        : file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg"

    return await new Promise<Blob>((res) =>
      c.toBlob((b) => res(b || file), outType, outType === "image/png" ? undefined : 0.84)
    )
  } catch {
    return file
  }
}

async function fileToAvatarDataUrl(file: File): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 420 / Math.max(bmp.width, bmp.height))
    const c = document.createElement("canvas")
    c.width = Math.max(1, Math.round(bmp.width * scale))
    c.height = Math.max(1, Math.round(bmp.height * scale))
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height)
    if (typeof bmp.close === "function") bmp.close()
    return c.toDataURL("image/jpeg", 0.82)
  } catch {
    return undefined
  }
}

export default function AdminPage() {
  const [ready, setReady] = useState(false)
  const [token, setToken] = useState("")
  const [me, setMe] = useState<Profile | null>(null)
  const [mode, setMode] = useState<"login" | "signup">("login")

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [signupStep, setSignupStep] = useState<"form" | "otp">("form")
  const [otpCode, setOtpCode] = useState("")
  const [otpToken, setOtpToken] = useState("")
  const [pendingSignupInfo, setPendingSignupInfo] = useState<SignupInfo | null>(null)
  const [fullName, setFullName] = useState("")
  const [userType, setUserType] = useState<UserType>("student")
  const [dept, setDept] = useState("")
  const [batch, setBatch] = useState("")
  const [sid, setSid] = useState("")
  const [phone, setPhone] = useState("")
  const [paper, setPaper] = useState("")
  const [designation, setDesignation] = useState("")
  const [officeSection, setOfficeSection] = useState("")
  const [staffId, setStaffId] = useState("")
  const [signupAvatarFile, setSignupAvatarFile] = useState<File | null>(null)

  const signupAvatarPreview = useMemo(
    () => (signupAvatarFile ? URL.createObjectURL(signupAvatarFile) : null),
    [signupAvatarFile]
  )
  useEffect(() => {
    return () => {
      if (signupAvatarPreview) URL.revokeObjectURL(signupAvatarPreview)
    }
  }, [signupAvatarPreview])

  const [tab, setTab] = useState<Tab>("send_submission")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarDragX, setSidebarDragX] = useState(0)
  const sidebarOpenRef = useRef(false)
  sidebarOpenRef.current = sidebarOpen
  const hasSidebarHistoryRef = useRef(false)
  const redirectedNextRef = useRef(false)
  const sidebarTouchRef = useRef<{
    startX: number
    startY: number
    startTime: number
    lastDx: number
    lock: "none" | "horizontal" | "vertical"
  } | null>(null)

  const [posts, setPosts] = useState<Post[]>([])
  const [pending, setPending] = useState<PendingComment[]>([])
  const [waiting, setWaiting] = useState<Profile[]>([])
  const [active, setActive] = useState<Profile[]>([])
  const [inboxCount, setInboxCount] = useState(0)
  const [appInboxCount, setAppInboxCount] = useState(0)
  const [tuitionInboxCount, setTuitionInboxCount] = useState(0)
  const [availableClubs, setAvailableClubs] = useState<ClubItem[]>([])
  const [communityPages, setCommunityPages] = useState<CommunityPage[]>([])
  const [myExecPositionBn, setMyExecPositionBn] = useState<string | null>(null)
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)

  const [editId, setEditId] = useState<string | null>(null)
  const [editHidden, setEditHidden] = useState(false)
  const [title, setTitle] = useState("")
  const [heading, setHeading] = useState("")
  const [body, setBody] = useState("")
  const [category, setCategory] = useState(CATS[0])
  const [selectedClubId, setSelectedClubId] = useState("")
  const [selectedPageId, setSelectedPageId] = useState("")
  const [author, setAuthor] = useState("")
  const [authorAvatar, setAuthorAvatar] = useState<string | null>(null)
  const [authorAvatarFile, setAuthorAvatarFile] = useState<File | null>(null)
  const [authorAvatarPreview, setAuthorAvatarPreview] = useState<string | null>(null)
  const [showAuthorAvatar, setShowAuthorAvatar] = useState(true)
  const authorAvatarInitRef = useRef(false)
  const [oldImage, setOldImage] = useState<string | null>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [oldVideo, setOldVideo] = useState<string | null>(null)

  const [mediaItems, setMediaItems] = useState<PostMediaItem[]>([])

  const [busy, setBusy] = useState(false)
  const [cats, setCats] = useState<string[]>(CATS)
  const [categoryRows, setCategoryRows] = useState<CategoryRow[]>([])
  const [linkUrl, setLinkUrl] = useState("")
  const [msg, setMsg] = useState("")

  const [fbPostMode, setFbPostMode] = useState(false)
  const [fbEditPost, setFbEditPost] = useState<Post | null>(null)
  const [photocardModalOpen, setPhotocardModalOpen] = useState(false)

  const imgs = useImageSection("post")

  const [pName, setPName] = useState("")
  const [pPaper, setPPaper] = useState("")
  const [pDept, setPDept] = useState("")
  const [pBatch, setPBatch] = useState("")
  const [pPhone, setPPhone] = useState("")
  const [pDesignation, setPDesignation] = useState("")
  const [pOfficeSection, setPOfficeSection] = useState("")
  const [pBio, setPBio] = useState("")
  const [pSkills, setPSkills] = useState<string[]>([])
  const [pBloodGroup, setPBloodGroup] = useState("")
  const [pPressId, setPPressId] = useState("")
  const [pFile, setPFile] = useState<File | null>(null)

  const pFilePreview = useMemo(() => (pFile ? URL.createObjectURL(pFile) : null), [pFile])
  useEffect(() => {
    return () => {
      if (pFilePreview) URL.revokeObjectURL(pFilePreview)
    }
  }, [pFilePreview])

  const isAdmin = me?.role === "admin" && me.approved
  const isModerator = me?.role === "moderator" && me.approved
  const isTeacher = me?.user_type === "teacher" && me.approved
  const isStaffNoticeAllowed =
    me?.user_type === "staff" && me.approved && Boolean(me.can_publish_notice)

  const canPublishMain = Boolean(isAdmin || isModerator)
  const canPublishNotices = Boolean(
    isAdmin || isModerator || isTeacher || isStaffNoticeAllowed
  )
  const canAccessPages = Boolean(isAdmin || isModerator || isTeacher)
  const canUseSender = Boolean(me?.approved)
  const canAccessProfile = Boolean(me && me.approved)

  const selectableCats = useMemo(() => {
    if (isAdmin) return cats
    if (categoryRows.length === 0) return cats
    const filtered = categoryRows
      .filter((r) => !r.is_hidden && (editId || !r.is_locked))
      .map((r) => r.name)
    return filtered.length > 0 ? filtered : cats
  }, [isAdmin, cats, categoryRows, editId])

  const selectablePages = useMemo(() => {
    if (isAdmin) return communityPages
    return communityPages.filter((cp) => cp.creator_id === me?.id)
  }, [isAdmin, communityPages, me?.id])

  // Escape কী চেপে মোবাইল সাইডবার বন্ধ করা
  useEffect(() => {
    if (!sidebarOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [sidebarOpen])

  useEffect(() => {
    if (typeof window === "undefined") return
    const w = window as AdminHistoryWindow

    if (sidebarOpen) {
      if (!Array.isArray(w.__mbstuModalStack)) {
        w.__mbstuModalStack = []
      }
      if (!w.__mbstuModalStack.includes(ADMIN_SIDEBAR_MODAL_ID)) {
        w.__mbstuModalStack.push(ADMIN_SIDEBAR_MODAL_ID)
      }
      if (!hasSidebarHistoryRef.current) {
        try {
          window.history.pushState({ mbstuModalId: ADMIN_SIDEBAR_MODAL_ID }, "")
          hasSidebarHistoryRef.current = true
        } catch {
          hasSidebarHistoryRef.current = false
        }
      }
    } else {
      setSidebarDragX(0)
      w.__mbstuModalStack = (w.__mbstuModalStack || []).filter(
        (id) => id !== ADMIN_SIDEBAR_MODAL_ID
      )
      if (hasSidebarHistoryRef.current) {
        hasSidebarHistoryRef.current = false
        w.__mbstuIgnoreModalPop = true
        try {
          window.history.back()
        } catch {}
        setTimeout(() => {
          w.__mbstuIgnoreModalPop = false
        }, 120)
      }
    }
  }, [sidebarOpen])

  useEffect(() => {
    if (typeof window === "undefined") return

    const readTabFromUrl = (): Tab | null => {
      const q = new URLSearchParams(window.location.search).get("tab")
      return q as Tab | null
    }

    const initial = readTabFromUrl()
    if (initial) {
      setTab(initial)
    }

    const onPop = () => {
      const w = window as AdminHistoryWindow
      if (w.__mbstuIgnoreModalPop) return

      const stack = w.__mbstuModalStack || []
      const topModal = stack[stack.length - 1]

      if (topModal === ADMIN_SIDEBAR_MODAL_ID && sidebarOpenRef.current) {
        w.__mbstuModalStack = stack.filter((id) => id !== ADMIN_SIDEBAR_MODAL_ID)
        hasSidebarHistoryRef.current = false
        setSidebarOpen(false)
        return
      }

      if (stack.length > 0) {
        return
      }

      if (sidebarOpenRef.current) {
        setSidebarOpen(false)
        return
      }

      const current = readTabFromUrl()
      if (current) {
        setTab(current)
        window.scrollTo({ top: 0, behavior: "smooth" })
      } else if (me) {
        const hasMain = (me.role === "admin" || me.role === "moderator") && me.approved
        setTab(hasMain ? "posts" : "send_submission")
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
    }

    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [me])

  useEffect(() => {
    if (me) {
      if (me.approved && typeof window !== "undefined" && !redirectedNextRef.current) {
        const nextRaw = new URLSearchParams(window.location.search).get("next") || ""
        if (nextRaw.startsWith("/") && !nextRaw.startsWith("//") && nextRaw !== "/admin") {
          redirectedNextRef.current = true
          window.location.assign(nextRaw)
          return
        }
      }

      setPName(me.full_name || "")
      setPPaper(me.newspaper_name || "")
      setPDept(me.department || "")
      setPBatch(me.batch || "")
      setPPhone(me.phone || "")
      setPDesignation(me.designation || "")
      setPOfficeSection(me.office_section || "")

      const parsedBio = parseBioMetadata(me.bio)
      setPBio(parsedBio.bioText)
      setPSkills(parsedBio.skills)
      setPBloodGroup(parsedBio.bloodGroup || "")
      setPPressId(parsedBio.pressId || "")

      const searchTab = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("tab") as Tab) : null

      if (searchTab) {
        setTab(searchTab)
      } else {
        const hasMain = (me.role === "admin" || me.role === "moderator") && me.approved
        if (hasMain) {
          setTab((prev) =>
            prev === "community_pages" || prev === "send_submission" ? "posts" : prev
          )
        } else if (me.user_type === "teacher") {
          setTab((prev) =>
            prev === "community_pages" ||
            prev === "notices" ||
            prev === "send_submission" ||
            prev === "newsroom" ||
            prev === "profile"
              ? prev
              : "community_pages"
          )
        } else if (me.user_type === "staff") {
          setTab((prev) =>
            prev === "send_submission" ||
            prev === "newsroom" ||
            (prev === "notices" && Boolean(me.can_publish_notice)) ||
            prev === "profile"
              ? prev
              : "send_submission"
          )
        } else {
          setTab((prev) =>
            prev === "send_submission" || prev === "newsroom" || prev === "profile"
              ? prev
              : "send_submission"
          )
        }
      }
    }
  }, [me])

  useEffect(() => {
    if (!editId && selectableCats.length > 0 && !selectableCats.includes(category)) {
      setCategory(selectableCats[0])
    }
  }, [selectableCats, category, editId])

  useEffect(() => {
    return () => {
      if (authorAvatarPreview) URL.revokeObjectURL(authorAvatarPreview)
    }
  }, [authorAvatarPreview])

  function pickAuthorAvatarFile(f: File | null) {
    if (f) {
      setAuthorAvatarFile(f)
      setAuthorAvatarPreview(URL.createObjectURL(f))
    } else {
      setAuthorAvatarFile(null)
      setAuthorAvatarPreview(null)
    }
  }

  function logout() {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem("mbstu_admin_refresh_token")
    } catch {}
    authorAvatarInitRef.current = false
    setAuthorAvatar(null)
    pickAuthorAvatarFile(null)
    setShowAuthorAvatar(true)
    setMyExecPositionBn(null)
    setToken("")
    setMe(null)
    setMsg("")
  }

  async function fail(e: unknown) {
    const m = e instanceof Error ? e.message : "কিছু ভুল হয়েছে"
    if (/jwt|expired|claim|exp/i.test(m)) {
      const fresh = await refreshSession()
      if (fresh) {
        setToken(fresh)
        setMsg("🔄 সেশন নবায়ন হয়েছে, অনুগ্রহ করে কাজটি আবার করুন")
        return
      }
      logout()
      setMsg("সেশন শেষ, আবার লগইন করুন")
      return
    }
    setMsg("❌ " + m)
  }

  async function refresh(t: string, profile: Profile | null) {
    try {
      const isAdm = profile?.role === "admin" && profile.approved
      const isMod = profile?.role === "moderator" && profile.approved

      const [names, catRows, clubs, pages] = await Promise.all([
        getCategoryNames(),
        getCategories(t),
        getCampusClubs(t),
        getCommunityPages(),
      ])
      if (names.length) setCats(names)
      setCategoryRows(catRows)
      setAvailableClubs(clubs)
      setCommunityPages(pages)

      if (isAdm || isMod) {
        const [p, a] = await Promise.all([
          getAllPosts(100),
          getReporters(t, true),
        ])
        setPosts(p)
        setActive(a)
      }

      if (isAdm) {
        const [c, allProfs, subs, apps, pendingTutors, pendingTuitions] = await Promise.all([
          getPendingComments(t),
          getAllProfilesAdmin(t),
          getAdminSubmissions(t).catch(() => []),
          fetch(`${SB_URL}/rest/v1/membership_applications?select=id,status&status=eq.pending`, {
            headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` },
            cache: "no-store",
          }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetch(`${SB_URL}/rest/v1/mbstu_tutors?select=id&status=eq.pending`, {
            headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` },
            cache: "no-store",
          }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?select=id&status=eq.pending`, {
            headers: { apikey: SB_KEY, Authorization: `Bearer ${t}` },
            cache: "no-store",
          }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        ])
        setPending(c)
        setWaiting(allProfs.filter((u) => !u.approved))
        setInboxCount(Array.isArray(subs) ? subs.length : 0)
        setAppInboxCount(Array.isArray(apps) ? apps.length : 0)
        setTuitionInboxCount(
          (Array.isArray(pendingTutors) ? pendingTutors.length : 0) +
            (Array.isArray(pendingTuitions) ? pendingTuitions.length : 0)
        )
      }
    } catch (e) { await fail(e) }
  }

  async function loadMe(t: string) {
    try {
      let activeTok = t
      if (isTokenExpired(t)) {
        const fresh = await refreshSession()
        if (fresh) {
          activeTok = fresh
          setToken(fresh)
        }
      }
      const p = await getMe(activeTok)
      setMe(p)
      if (p) {
        setAuthor((a) => a || p.full_name)
        if (!authorAvatarInitRef.current && !editId) {
          authorAvatarInitRef.current = true
          setAuthorAvatar(p.avatar_url || null)
        }
        const [leadersList, loadedSettings] = await Promise.all([
          getLeaders(activeTok).catch(() => []),
          getSiteSettings().catch(() => DEFAULT_SITE_SETTINGS),
        ])
        const myLeader = leadersList.find((l) => l.is_visible && l.profile_id === p.id)
        setMyExecPositionBn(
          myLeader ? POSITIONS.find((pos) => pos.key === myLeader.position)?.bn || myLeader.position : null
        )
        setSiteSettings(loadedSettings)
        await refresh(activeTok, p)
      }
    } catch (e) { await fail(e) }
  }

  useEffect(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY)
      if (t) setToken(t)
    } catch {}
    setReady(true)
  }, [])

  useEffect(() => {
    if (token) loadMe(token)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  async function onLogin() {
    const emailErr = validateEmailAddress(email)
    if (emailErr) {
      setMsg(emailErr)
      return
    }
    if (!password) {
      setMsg("❌ পাসওয়ার্ড লিখুন")
      return
    }
    setBusy(true)
    setMsg("")
    try {
      const t = await login(email.trim().toLowerCase(), password)
      setToken(t)
      setPassword("")
      setShowPassword(false)
    } catch (e) {
      const m = e instanceof Error ? e.message : ""
      setMsg(/invalid/i.test(m) ? "❌ ইমেইল বা পাসওয়ার্ড ভুল" : "❌ " + m)
    }
    setBusy(false)
  }

  async function onSignup() {
    const cleanPhone = phone.replace(/[\s-]/g, "").trim()
    const cleanEmail = email.trim().toLowerCase()
    if (fullName.trim().length < 2 || !cleanPhone || !cleanEmail) {
      setMsg("❌ আপনার পূর্ণ নাম, মোবাইল নম্বর ও ইমেইল পূরণ করুন")
      return
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      setMsg("❌ সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)")
      return
    }
    const emailErr = validateEmailAddress(cleanEmail)
    if (emailErr) {
      setMsg(emailErr)
      return
    }
    if (password.length < 6) {
      setMsg("❌ পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
      return
    }

    if (userType === "student" && (!dept.trim() || !batch.trim() || !sid.trim())) {
      setMsg("❌ বিভাগ, ব্যাচ ও স্টুডেন্ট আইডি দিন")
      return
    }
    if (userType === "teacher" && (!dept.trim() || !designation.trim())) {
      setMsg("❌ বিভাগ ও পদবি উল্লেখ করুন")
      return
    }
    if (userType === "staff" && (!officeSection.trim() || !designation.trim())) {
      setMsg("❌ দপ্তর বা শাখা এবং পদবি উল্লেখ করুন")
      return
    }
    if (userType === "reporter" && (!paper.trim() || !dept.trim() || !batch.trim())) {
      setMsg("❌ পত্রিকার নাম, বিভাগ ও ব্যাচ পূরণ করুন")
      return
    }

    const avatarDataUrl = signupAvatarFile
      ? await fileToAvatarDataUrl(signupAvatarFile)
      : undefined

    const info: SignupInfo = {
      full_name: fullName.trim(),
      user_type: userType,
      department: (userType === "student" || userType === "teacher" || userType === "reporter") ? dept.trim() : undefined,
      batch: (userType === "student" || userType === "reporter") ? batch.trim() : undefined,
      student_id: userType === "student" ? sid.trim() : undefined,
      designation: (userType === "teacher" || userType === "staff") ? designation.trim() : undefined,
      office_section: userType === "staff" ? officeSection.trim() : undefined,
      staff_id: userType === "staff" ? staffId.trim() : undefined,
      phone: cleanPhone,
      newspaper_name: userType === "reporter" ? paper.trim() : undefined,
      avatar_data_url: avatarDataUrl,
    }

    setBusy(true)
    setMsg("")
    try {
      const otpRes = await sendSignupOtp(cleanEmail)
      setOtpToken(otpRes.otpToken)
      setPendingSignupInfo(info)
      setOtpCode("")
      setSignupStep("otp")
      setMsg(
        `✅ ${cleanEmail} ঠিকানায় ৬ ডিজিটের একটি যাচাইকরণ কোড (OTP) পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স ও স্প্যাম ফোল্ডার দেখুন।`
      )
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : "ইমেইলে কোড পাঠানো যায়নি"))
    }
    setBusy(false)
  }

  async function onVerifyOtp() {
    const cleanOtp = otpCode
      .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
      .replace(/\s+/g, "")
      .trim()
    if (!/^\d{6}$/.test(cleanOtp)) {
      setMsg("❌ আপনার ইমেইলে পাওয়া সঠিক ৬ ডিজিটের কোডটি লিখুন")
      return
    }
    if (!pendingSignupInfo) {
      setSignupStep("form")
      setMsg("❌ অনুগ্রহ করে আবার নিবন্ধন ফর্ম পূরণ করুন")
      return
    }
    if (!otpToken) {
      setMsg("❌ যাচাইকরণ টোকেন পাওয়া যায়নি। 'পুনরায় কোড পাঠান' বাটনে চাপুন।")
      return
    }

    setBusy(true)
    setMsg("")
    try {
      await verifyOtpAndSignUp({
        email: email.trim().toLowerCase(),
        password,
        otp: cleanOtp,
        otpToken,
        info: pendingSignupInfo,
      })
      const registeredType = pendingSignupInfo.user_type
      setMode("login")
      setSignupStep("form")
      setOtpCode("")
      setOtpToken("")
      setPendingSignupInfo(null)
      setSignupAvatarFile(null)
      setPassword("")
      setShowPassword(false)
      setMsg(
        registeredType === "student"
          ? "✅ ইমেইল যাচাই ও নিবন্ধন সফল হয়েছে! এখন লগইন করুন।"
          : "✅ ইমেইল যাচাই ও নিবন্ধন সম্পন্ন হয়েছে। অ্যাডমিন অনুমোদন দিলে লগইন করতে পারবেন।"
      )
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : "কোড যাচাই ও নিবন্ধন সম্পন্ন করা যায়নি"))
    }
    setBusy(false)
  }

  async function onResendOtp() {
    const cleanEmail = email.trim().toLowerCase()
    const emailErr = validateEmailAddress(cleanEmail)
    if (emailErr) {
      setMsg(emailErr)
      return
    }
    setBusy(true)
    setMsg("")
    try {
      const otpRes = await sendSignupOtp(cleanEmail)
      if (otpRes.otpToken) setOtpToken(otpRes.otpToken)
      setMsg(`✅ ${cleanEmail} ঠিকানায় নতুন ৬ ডিজিটের কোড পাঠানো হয়েছে।`)
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : "নতুন কোড পাঠানো যায়নি"))
    }
    setBusy(false)
  }

  async function saveProfile() {
    if (!me) return
    setBusy(true)
    setMsg("")
    try {
      let avatar = me.avatar_url || null
      if (pFile) avatar = await uploadImage(token, await shrink(pFile))
      const preservedPressId = isAdmin
        ? pPressId.trim().toUpperCase() || null
        : parseBioMetadata(me.bio).pressId
      await updateMyProfile(token, me.id, {
        full_name: pName.trim(),
        newspaper_name: pPaper.trim() || null,
        department: pDept.trim() || null,
        batch: pBatch.trim() || null,
        phone: pPhone.trim(),
        designation: pDesignation.trim() || null,
        office_section: pOfficeSection.trim() || null,
        bio: encodeBioMetadata(pBio, pSkills, pBloodGroup || null, preservedPressId),
        avatar_url: avatar,
      })
      setPFile(null)
      if (!editId) setAuthorAvatar(avatar)
      setMsg("✅ প্রোফাইল, রক্তের গ্রুপ ও দক্ষতা সফলভাবে আপডেট হয়েছে")
      await loadMe(token)
    } catch (e) { await fail(e) }
    setBusy(false)
  }

  function pickVideo(f: File | null) {
    if (f && f.size > MAX_VIDEO_MB * 1024 * 1024) {
      setMsg(`❌ ভিডিও ${MAX_VIDEO_MB} MB-এর বেশি হতে পারবে না`)
      setVideoFile(null)
      return
    }
    setMsg("")
    setVideoFile(f)
  }

  function addMediaItem() {
    setMediaItems([
      ...mediaItems,
      {
        id: `media_${Date.now()}`,
        title: "",
        subtitle: "",
        description: "",
        date: new Date().toLocaleDateString("bn-BD"),
        caption: "",
        url: "",
      },
    ])
  }

  function updateMediaItem(index: number, field: keyof PostMediaItem, val: string) {
    const updated = [...mediaItems]
    updated[index] = { ...updated[index], [field]: val }
    setMediaItems(updated)
  }

  function removeMediaItem(index: number) {
    setMediaItems(mediaItems.filter((_, i) => i !== index))
  }

  async function batchUploadMediaFiles(files: File[]) {
    if (files.length === 0) return
    setBusy(true)
    const newItems: PostMediaItem[] = []
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        setMsg(`মিডিয়া আপলোড হচ্ছে (${i + 1}/${files.length})...`)
        let uploaded = ""
        if (file.type.startsWith("video/")) {
          if (file.size > MAX_VIDEO_MB * 1024 * 1024) continue
          uploaded = await uploadVideo(token, file)
        } else {
          uploaded = await uploadImage(token, await shrink(file))
        }
        if (uploaded) {
          newItems.push({
            id: `media_${Date.now()}_${i}`,
            title: "",
            subtitle: "",
            description: "",
            date: new Date().toLocaleDateString("bn-BD"),
            caption: "",
            url: uploaded,
          })
        }
      }
      setMediaItems((prev) => [...prev, ...newItems])
      setMsg(`✅ ${newItems.length}টি মিডিয়া ফাইল সফলভাবে আপলোড হয়েছে`)
    } catch (err: any) {
      setMsg("❌ আপলোড ব্যর্থ: " + (err?.message || "নেটওয়ার্ক সমস্যা"))
    }
    setBusy(false)
  }

  async function uploadMediaFile(index: number, file: File) {
    setBusy(true)
    setMsg("মিডিয়া ফাইল আপলোড হচ্ছে...")
    try {
      let uploadedUrl = ""
      if (file.type.startsWith("video/")) {
        uploadedUrl = await uploadVideo(token, file)
      } else {
        uploadedUrl = await uploadImage(token, await shrink(file))
      }
      updateMediaItem(index, "url", uploadedUrl)
      setMsg("✅ ফাইল আপলোড সম্পন্ন হয়েছে")
    } catch (e) {
      setMsg("❌ ফাইল আপলোড ব্যর্থ হয়েছে: " + (e instanceof Error ? e.message : ""))
    }
    setBusy(false)
  }

  function resetForm() {
    setLinkUrl("")
    setMediaItems([])
    setEditId(null); setEditHidden(false); setTitle(""); setHeading(""); setBody("")
    setCategory(selectableCats[0] || CATS[0]); setSelectedClubId(""); setSelectedPageId("")
    setAuthor(me?.full_name || ""); setAuthorAvatar(me?.avatar_url || null)
    pickAuthorAvatarFile(null); setShowAuthorAvatar(true); setOldImage(null)
    setOldVideo(null); setVideoFile(null)
    imgs.reset()
  }

  function isMediaImageUrl(url: string): boolean {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return false
    if (/(?:youtu\.be|youtube\.com|facebook\.com|fb\.watch|vimeo\.com|tiktok\.com)/i.test(u)) {
      return false
    }
    if (/\.(?:mp4|webm|mov|m4v|avi|mkv|mp3|wav|ogg|m4a|pdf)(?:$|[?#])/i.test(u)) {
      return false
    }
    return /\.(?:jpe?g|png|webp|gif|avif|bmp|svg)(?:$|[?#])/i.test(u) || u.includes("/storage/v1/object/public/")
  }

  async function submit() {
    if (!canPublishMain) return
    if (!title.trim() || !body.trim()) {
      setMsg("শিরোনাম ও ক্যাপশন লিখুন")
      return
    }
    if (linkUrl.trim() && !/^https?:\/\//i.test(linkUrl.trim())) {
      setMsg("❌ ওয়েবসাইটের লিংক http:// বা https:// দিয়ে শুরু হতে হবে")
      return
    }

    setBusy(true)
    setMsg("")
    try {
      const up = await imgs.uploadNew(token, shrink, (i, n) => setMsg(`ছবি আপলোড হচ্ছে (${i}/${n})...`))

      let finalAuthorAvatar = authorAvatar
      if (authorAvatarFile) {
        setMsg("প্রতিবেদকের ছবি আপলোড হচ্ছে...")
        finalAuthorAvatar = await uploadImage(token, await shrink(authorAvatarFile))
      }

      let vurl = oldVideo
      if (videoFile) {
        setMsg("ভিডিও আপলোড হচ্ছে...")
        vurl = await uploadVideo(token, videoFile)
      }

      const validMedia = mediaItems.filter((m) => m.url.trim() || m.title.trim() || m.description.trim())
      const firstMediaImage = validMedia.find((m) => isMediaImageUrl(m.url))?.url?.trim() || null

      const cover = oldImage || imgs.visible[0]?.url || up[0]?.url || firstMediaImage || null
      const isClub = category.includes("ক্লাব") || category.includes("Club")
      const finalClubId = isClub && selectedClubId ? selectedClubId : null

      const finalEmbedMedia = validMedia.length > 0 ? JSON.stringify(validMedia) : null

      const data = {
        title: title.trim(),
        heading: heading.trim() || null,
        body: body.trim(),
        category,
        club_id: finalClubId,
        page_id: selectedPageId || null,
        author: author.trim() || me?.full_name || null,
        author_avatar: finalAuthorAvatar || null,
        show_author_avatar: showAuthorAvatar,
        image_url: cover,
        video_url: vurl,
        link_url: linkUrl.trim() || null,
        embed_media_url: finalEmbedMedia,
        hidden: editId ? editHidden : false,
      }

      let postId = editId
      if (editId) await updatePost(token, editId, data)
      else postId = await createPostReturningId(token, data)

      let imgWarn = ""
      if (postId) {
        try {
          await imgs.commit(token, postId, up, oldImage)
        } catch {
          imgWarn = " (সংবাদ সেভ হয়েছে, কিন্তু ছবির তালিকা জোড়া যায়নি)"
        }
      }

      resetForm()
      setMsg("✅ প্রকাশিত হয়েছে" + imgWarn)
      await refresh(token, me)
    } catch (e) { await fail(e) }
    setBusy(false)
  }
  async function startEdit(p: Post) {
    setEditId(p.id)
    setEditHidden(Boolean(p.hidden))
    setTitle(p.title)
    setHeading(p.heading || "")
    setBody(p.body || "")
    setCategory(p.category || CATS[0])
    setSelectedClubId(p.club_id || "")
    setSelectedPageId(p.page_id || "")
    setAuthor(p.author || "")
    setAuthorAvatar(p.author_avatar || null)
    pickAuthorAvatarFile(null)
    setShowAuthorAvatar(p.show_author_avatar !== false)
    setOldImage(p.image_url)
    setOldVideo(p.video_url || null)
    setLinkUrl(p.link_url || "")

    const rawMedia = p.embed_media_url || ""
    if (rawMedia.trim().startsWith("[") || rawMedia.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(rawMedia)
        setMediaItems(Array.isArray(parsed) ? parsed : [parsed])
      } catch {
        setMediaItems(rawMedia ? [{ title: "", subtitle: "", description: "", date: "", caption: "", url: rawMedia }] : [])
      }
    } else if (rawMedia.trim()) {
      setMediaItems([{ title: "", subtitle: "", description: "", date: "", caption: "", url: rawMedia.trim() }])
    } else {
      setMediaItems([])
    }

    setVideoFile(null)
    selectTab("posts")
    window.scrollTo({ top: 0, behavior: "smooth" })
    const rows = await imgs.load(p.id)
    if (p.image_url && rows.some((r) => r.url === p.image_url)) setOldImage(null)
  }

  async function act(fn: () => Promise<void>, ask?: string) {
    if (ask && !confirm(ask)) return
    try { await fn(); await refresh(token, me) } catch (e) { await fail(e) }
  }

  const handleSidebarTouchStart = (e: React.TouchEvent) => {
    if (!sidebarOpen || e.touches.length !== 1) return
    sidebarTouchRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      lastDx: 0,
      lock: "none",
    }
  }

  const handleSidebarTouchMove = (e: React.TouchEvent) => {
    const t = sidebarTouchRef.current
    if (!t || e.touches.length !== 1) return
    const dx = e.touches[0].clientX - t.startX
    const dy = e.touches[0].clientY - t.startY

    if (t.lock === "none") {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        t.lock = "vertical"
        return
      }
      if (dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        t.lock = "horizontal"
      }
    }

    if (t.lock === "horizontal") {
      const clamped = Math.min(0, dx)
      t.lastDx = clamped
      setSidebarDragX(clamped)
    }
  }

  const handleSidebarTouchEnd = () => {
    const t = sidebarTouchRef.current
    sidebarTouchRef.current = null
    if (!t || t.lock !== "horizontal") {
      if (sidebarDragX !== 0) setSidebarDragX(0)
      return
    }
    const dist = Math.abs(t.lastDx)
    const elapsed = Math.max(1, Date.now() - t.startTime)
    const velocity = dist / elapsed
    setSidebarDragX(0)
    if (dist > 60 || (dist > 28 && velocity > 0.35)) {
      setSidebarOpen(false)
    }
  }
  if (!ready) return null

  if (!token) {
    return (
      <main className="relative min-h-dvh bg-[#071030] text-white flex items-center justify-center p-4">
        <div className="absolute inset-x-4 top-4">
          <BackNavigation items={[{ label: mode === "login" ? "ক্যাম্পাস লগইন" : "নতুন একাউন্ট" }]} />
        </div>
        <div className="w-full max-w-md rounded-3xl border border-white/20 bg-slate-900/90 shadow-2xl p-6 sm:p-7 space-y-4 backdrop-blur-xl">
          <div className="text-center space-y-1 border-b border-white/10 pb-3">
            <h1 className="text-xl font-serif font-bold text-cyan-300">
              {mode === "login"
                ? "ক্যাম্পাস লগইন"
                : signupStep === "otp"
                  ? "ইমেইল যাচাই (OTP)"
                  : "নতুন একাউন্ট নিবন্ধন"}
            </h1>
            <p className="text-xs text-white/60">মাভাবিপ্রবি রিপোর্টার্স ইউনিটি পোর্টাল</p>
          </div>

          {mode === "signup" && signupStep === "otp" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-100 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-cyan-300">
                  <Mail className="size-4 shrink-0" />
                  <span>আপনার ইমেইল যাচাই করুন</span>
                </p>
                <p className="leading-relaxed">
                  <b className="text-white">{email.trim().toLowerCase()}</b> ঠিকানায় পাঠানো ৬ ডিজিটের কোডটি নিচে লিখুন। সঠিক কোড দিলে তবেই আপনার অ্যাকাউন্ট তৈরি হবে।
                </p>
              </div>

              <div>
                <label className={lbl}>৬ ডিজিটের যাচাইকরণ কোড (OTP) *</label>
                <input
                  className={`${inp} text-center font-mono text-lg font-bold tracking-[0.4em]`}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(
                      e.target.value
                        .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
                        .replace(/\D/g, "")
                        .slice(0, 6)
                    )
                  }
                />
              </div>

              <button className={btn} onClick={onVerifyOtp} disabled={busy || otpCode.length !== 6}>
                {busy ? "যাচাই হচ্ছে..." : "✓ কোড যাচাই ও নিবন্ধন সম্পন্ন করুন"}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setSignupStep("form")
                    setOtpCode("")
                    setMsg("")
                  }}
                  className="text-slate-300 hover:text-white underline cursor-pointer"
                >
                  ← তথ্য/ইমেইল পরিবর্তন করুন
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onResendOtp}
                  className="text-cyan-300 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                >
                  পুনরায় কোড পাঠান
                </button>
              </div>
            </div>
          ) : (
            <>
              {mode === "signup" && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-cyan-200 block mb-1.5 font-semibold">
                      আপনার পরিচয় নির্বাচন করুন:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                      {[
                        { key: "student", label: "🎓 শিক্ষার্থী" },
                        { key: "teacher", label: "👨‍🏫 শিক্ষক" },
                        { key: "staff", label: "💼 কর্মকর্তা" },
                        { key: "reporter", label: "📰 সাংবাদিক" },
                      ].map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setUserType(t.key as UserType)}
                          className={`py-2 px-1 rounded-xl border font-bold transition text-center cursor-pointer ${
                            userType === t.key
                              ? "bg-cyan-600 border-cyan-400 text-white shadow-sm"
                              : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={lbl}>পূর্ণ নাম *</label>
                    <input className={inp} placeholder="আপনার পূর্ণ নাম *" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/5 p-3 space-y-2">
                    <label className={lbl}>নিজের ছবি (টিউটর ও প্রোফাইল অ্যাকাউন্টে অটো যুক্ত হবে)</label>
                    <div className="flex items-center gap-3">
                      {signupAvatarPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={signupAvatarPreview}
                          alt=""
                          className="size-12 rounded-full object-cover object-top border-2 border-cyan-400 shrink-0 bg-white"
                        />
                      ) : (
                        <div className="size-12 rounded-full bg-white/10 text-cyan-300 flex items-center justify-center shrink-0">
                          <Camera className="size-5" />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                          <Upload className="size-3.5" />
                          <span>{signupAvatarFile ? "ছবি বদলান" : "ছবি যোগ করুন"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              setSignupAvatarFile(e.target.files?.[0] || null)
                              e.target.value = ""
                            }}
                          />
                        </label>
                        {signupAvatarFile && (
                          <button
                            type="button"
                            onClick={() => setSignupAvatarFile(null)}
                            className="text-[11px] font-bold text-rose-300 hover:underline cursor-pointer"
                          >
                            সরান
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {userType === "student" && (
                    <>
                      <div>
                        <label className={lbl}>বিভাগ *</label>
                        <input className={inp} placeholder="যেমন: CSE, CPS, ICT *" value={dept} onChange={(e) => setDept(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={lbl}>ব্যাচ / সেশন *</label>
                          <input className={inp} placeholder="যেমন: 2021-22 *" value={batch} onChange={(e) => setBatch(e.target.value)} />
                        </div>
                        <div>
                          <label className={lbl}>স্টুডেন্ট আইডি *</label>
                          <input className={inp} placeholder="যেমন: CP22015 *" value={sid} onChange={(e) => setSid(e.target.value)} />
                        </div>
                      </div>
                    </>
                  )}

                  {userType === "teacher" && (
                    <>
                      <div>
                        <label className={lbl}>অনুষদ ও বিভাগ *</label>
                        <input className={inp} placeholder="যেমন: সিএসই বিভাগ *" value={dept} onChange={(e) => setDept(e.target.value)} />
                      </div>
                      <div>
                        <label className={lbl}>পদবি *</label>
                        <input className={inp} placeholder="যেমন: অধ্যাপক / সহকারী অধ্যাপক *" value={designation} onChange={(e) => setDesignation(e.target.value)} />
                      </div>
                    </>
                  )}

                  {userType === "staff" && (
                    <>
                      <div>
                        <label className={lbl}>দপ্তর বা শাখা *</label>
                        <input className={inp} placeholder="যেমন: রেজিস্ট্রার দপ্তর, পরীক্ষা শাখা *" value={officeSection} onChange={(e) => setOfficeSection(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={lbl}>পদবি *</label>
                          <input className={inp} placeholder="যেমন: সহকারী রেজিস্ট্রার *" value={designation} onChange={(e) => setDesignation(e.target.value)} />
                        </div>
                        <div>
                          <label className={lbl}>কর্মকর্তা আইডি (ঐচ্ছিক)</label>
                          <input className={inp} placeholder="আইডি নম্বর" value={staffId} onChange={(e) => setStaffId(e.target.value)} />
                        </div>
                      </div>
                    </>
                  )}

                  {userType === "reporter" && (
                    <>
                      <div>
                        <label className={lbl}>পত্রিকা বা মিডিয়ার নাম *</label>
                        <input className={inp} placeholder="পত্রিকা বা পোর্টালের নাম *" value={paper} onChange={(e) => setPaper(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={lbl}>বিভাগ *</label>
                          <input className={inp} placeholder="বিভাগ *" value={dept} onChange={(e) => setDept(e.target.value)} />
                        </div>
                        <div>
                          <label className={lbl}>ব্যাচ *</label>
                          <input className={inp} placeholder="ব্যাচ *" value={batch} onChange={(e) => setBatch(e.target.value)} />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className={lbl}>মোবাইল নম্বর (১১ ডিজিট) *</label>
                    <input className={inp} type="tel" placeholder="017XXXXXXXX *" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <div>
                  {mode === "signup" && <label className={lbl}>সক্রিয় জিমেইল / ইমেইল (OTP ভেরিফিকেশনের জন্য) *</label>}
                  <input className={inp} type="email" placeholder="জিমেইল / ইমেইল (যেমন: name@gmail.com) *" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  {mode === "signup" && <label className={lbl}>পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *</label>}
                  <div className="relative">
                    <input
                      className={`${inp} pr-11`}
                      type={showPassword ? "text" : "password"}
                      placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                      title={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button className={btn} onClick={mode === "login" ? onLogin : onSignup} disabled={busy}>
                {busy
                  ? "অপেক্ষা করুন..."
                  : mode === "login"
                    ? "লগইন করুন"
                    : "ইমেইলে OTP কোড পাঠান →"}
              </button>

              <button
                className="w-full text-xs underline text-cyan-300 cursor-pointer text-center block"
                onClick={() => {
                  setMode(mode === "login" ? "signup" : "login")
                  setSignupStep("form")
                  setOtpCode("")
                  setOtpToken("")
                  setPendingSignupInfo(null)
                  setSignupAvatarFile(null)
                  setShowPassword(false)
                  setMsg("")
                }}
              >
                {mode === "login" ? "নতুন একাউন্ট খুলতে চান? নিবন্ধন করুন" : "আগে একাউন্ট খুলেছেন? লগইন করুন"}
              </button>

              {mode === "login" && (
                <a href="/reset" className="block text-center text-xs text-white/60 hover:underline">পাসওয়ার্ড ভুলে গেছেন?</a>
              )}
            </>
          )}

          {msg && (
            <p className={`text-xs text-center font-semibold ${msg.startsWith("✅") ? "text-emerald-400" : "text-rose-400"}`}>
              {msg}
            </p>
          )}
          <Link href="/" className="block text-center text-xs text-white/50 hover:text-white">← সাইটে ফিরুন</Link>
        </div>
      </main>
    )
  }

  if (me && !me.approved) {
    return (
      <main className="relative min-h-dvh bg-[#071030] text-white flex items-center justify-center p-4">
        <div className="absolute inset-x-4 top-4">
          <BackNavigation items={[{ label: "অনুমোদনের অপেক্ষায়" }]} />
        </div>
        <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-slate-900/90 shadow-2xl p-6 space-y-3 text-center backdrop-blur">
          <h1 className="text-xl font-bold text-amber-300">অনুমোদনের অপেক্ষায়</h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {me.full_name}, আপনার নিবন্ধন সম্পন্ন হয়েছে। অ্যাডমিন যাচাই করে অনুমোদন দিলে আপনি এই প্যানেল ব্যবহার করতে পারবেন।
          </p>
          <button onClick={() => loadMe(token)} className={btn}>স্ট্যাটাস রিলোড করুন</button>
          <button onClick={logout} className="text-xs text-rose-400 underline cursor-pointer">লগআউট</button>
        </div>
      </main>
    )
  }
  if (!me) return null
  const canManage = (p: Post) => Boolean(isAdmin || p.user_id === me.id)
  const isClubCategory = category.includes("ক্লাব") || category.includes("Club")

  const userTypeLabels: Record<string, string> = {
    student: "🎓 শিক্ষার্থী",
    teacher: "👨‍🏫 শিক্ষক",
    staff: "💼 কর্মকর্তা",
    reporter: "📰 সাংবাদিক",
  }
  const userRoleText = isAdmin
    ? "প্রধান অ্যাডমিন"
    : isModerator
    ? "মডারেটর"
    : userTypeLabels[me.user_type || "student"] || "সদস্য"

  const waitingTeachersCount = waiting.filter((r) => r.user_type === "teacher").length
  const waitingStaffCount = waiting.filter((r) => r.user_type === "staff").length
  const waitingReportersCount = waiting.filter(
    (r) => (r.user_type || (r.newspaper_name ? "reporter" : "student")) === "reporter"
  ).length

  const myBioMeta = parseBioMetadata(me.bio)
  const myCardMember = {
    ...me,
    executive_position_bn: myExecPositionBn,
    blood_group: myBioMeta.bloodGroup,
    press_id: myBioMeta.pressId,
  }
  const canShowPressCard = isPressCardEligible(myCardMember)

  const navigationGroups: { groupTitle: string; items: NavItem[] }[] = [
    {
      groupTitle: "১. কন্টেন্ট ও বার্তা",
      items: [
        { id: "send_submission", label: "নোটিশ / সংবাদ / তথ্য পাঠান", icon: Send, senderAccess: true },
        { id: "newsroom", label: "নিউজরুম (খসড়া → প্রকাশ)", icon: FileEdit, senderAccess: true },
        { id: "submissions_inbox", label: "প্রাপ্ত তথ্য ও ইমেইল", icon: Inbox, badge: inboxCount, adminOnly: true },
        { id: "membership_apps", label: "সদস্যপদ আবেদন", icon: UserPlus, badge: appInboxCount, adminOnly: true },
        { id: "tuition_manager", label: "টিউটর ও টিউশন ম্যানেজার", icon: GraduationCap, badge: tuitionInboxCount, adminOnly: true },
        { id: "teacher_columns", label: "শিক্ষকদের কলাম মনিটরিং", icon: Feather, adminOnly: true },
        { id: "posts", label: "সংবাদ ও পোস্ট", icon: Newspaper, modOrAdmin: true },
        { id: "epaper_manager", label: "ই-পেপার স্টুডিও (দৈনিক/সাপ্তাহিক/মাসিক)", icon: Newspaper, adminOnly: true },
        { id: "official_posts", label: "দাপ্তরিক পোস্ট / Official post", icon: FileCheck2, modOrAdmin: true },
        { id: "photocard_studio", label: "নিউজ ফটোকার্ড স্টুডিও", icon: Palette, modOrAdmin: true },
        { id: "stories", label: "ফেসবুক স্টোরিজ ও রিলস", icon: Film, modOrAdmin: true },
        { id: "notices", label: "ডিজিটাল নোটিশ", icon: Bell, noticeAccess: true },
        { id: "ticker", label: "ব্রেকিং টিকার", icon: Radio, adminOnly: true },
        { id: "content_hub", label: "টাইমলাইন, ফ্যাক্ট-চেক ও প্রকাশনা", icon: BookOpen, adminOnly: true },
        { id: "newspapers_manager", label: "নিউজপেপার ম্যানেজার (সকল ও টাঙ্গাইল)", icon: Newspaper, adminOnly: true },
        { id: "calendar_manager", label: "ডিজিটাল ক্যালেন্ডার ও লোগো", icon: CalendarDays, adminOnly: true },
        { id: "resource_manager", label: "রিসোর্স সেন্টার ম্যানেজার", icon: BookOpen, adminOnly: true },
        { id: "event_manager", label: "ইভেন্ট ও সার্টিফিকেট ম্যানেজার", icon: CalendarDays, adminOnly: true },
        { id: "feedback_newsletter", label: "যোগাযোগ, অভিযোগ ও নিউজলেটার", icon: Mail, adminOnly: true },
        { id: "polls_podcast", label: "জরিপ (Poll) ও পডকাস্ট সিরিজ", icon: BarChart3, adminOnly: true },
        { id: "comments", label: "কমেন্ট মডারেশন", icon: MessageSquare, badge: pending.length, adminOnly: true },
      ],
    },
    {
      groupTitle: "২. হোমপেজ, ডিজাইন ও ব্যাকআপ",
      items: [
        { id: "site_settings", label: "সাইট সেটিংস", icon: Settings, adminOnly: true },
        { id: "hero", label: "হিরো স্লাইডার", icon: Sparkles, adminOnly: true },
        { id: "hero_banner", label: "হিরো ব্যানার", icon: Sliders, adminOnly: true },
        { id: "ad_manager", label: "বিজ্ঞাপন ও স্পন্সর লিংক", icon: Megaphone, adminOnly: true },
        { id: "limits", label: "সংবাদ ও ক্যাটাগরি সংখ্যা", icon: Layers, adminOnly: true },
        { id: "categories", label: "ক্যাটাগরি কন্ট্রোল", icon: Layers, adminOnly: true },
        { id: "backup_export", label: "১-ক্লিকে ডাটাবেজ ব্যাকআপ (JSON)", icon: Database, adminOnly: true },
      ],
    },
    {
      groupTitle: "৩. প্রশাসন ও বিশ্ববিদ্যালয়",
      items: [
        { id: "administration", label: "প্রশাসন ও কর্মকর্তা", icon: Building2, adminOnly: true },
        { id: "faculties", label: "অনুষদ ও বিভাগসমূহ", icon: GraduationCap, adminOnly: true },
        { id: "leaders", label: "কার্যনির্বাহী পরিষদ", icon: Users, adminOnly: true },
        { id: "council_archive", label: "উপদেষ্টা ও প্রাক্তন কমিটি", icon: History, adminOnly: true },
        { id: "alumni_opportunities", label: "অ্যালামনাই ও সুযোগ", icon: Briefcase, adminOnly: true },
        { id: "directors", label: "ডিরেক্টর প্যানেল", icon: UserCheck, adminOnly: true },
      ],
    },
    {
      groupTitle: "৪. ক্যাম্পাস কমিউনিটি ও পেজ",
      items: [
        {
          id: "community_pages",
          label: isTeacher ? "আমার পেজ ও সম্পাদকীয়" : "আমার পেজ ও কমিউনিটি",
          icon: FileText,
          pageAccess: true,
        },
        { id: "clubs", label: "ক্যাম্পাস ক্লাবসমূহ", icon: Star, adminOnly: true },
        { id: "students", label: "স্টুডেন্ট কর্নার", icon: BookOpen, adminOnly: true },
        { id: "social_sites", label: "সোশ্যাল সাইট ও গ্রুপ", icon: Globe2, adminOnly: true },
        { id: "associations", label: "অন্যান্য সমিতি", icon: ShieldCheck, adminOnly: true },
      ],
    },
    {
      groupTitle: "৫. সদস্য ও ব্যবহারকারী (শুধু অ্যাডমিন)",
      items: [
        { id: "users_teacher", label: "শিক্ষক তালিকা", icon: GraduationCap, badge: waitingTeachersCount, adminOnly: true },
        { id: "users_student", label: "শিক্ষার্থী তালিকা", icon: User, adminOnly: true },
        { id: "users_staff", label: "কর্মকর্তা তালিকা", icon: Briefcase, badge: waitingStaffCount, adminOnly: true },
        { id: "users_reporter", label: "সাংবাদিক তালিকা", icon: Newspaper, badge: waitingReportersCount, adminOnly: true },
      ],
    },
    {
      groupTitle: "৬. ব্যক্তিগত প্রোফাইল",
      items: [
        { id: "profile", label: "আমার প্রোফাইল ও প্রেস কার্ড", icon: CreditCard, profileAccess: true },
      ],
    },
  ]

  const activeNavLabel =
    navigationGroups.flatMap((g) => g.items).find((it) => it.id === tab)?.label || null

  const selectTab = (t: Tab) => {
    setTab(t)
    window.scrollTo({ top: 0, behavior: "smooth" })

    if (typeof window !== "undefined") {
      const w = window as AdminHistoryWindow
      const url = new URL(window.location.href)
      const currentUrlTab = url.searchParams.get("tab")

      if (hasSidebarHistoryRef.current) {
        hasSidebarHistoryRef.current = false
        w.__mbstuModalStack = (w.__mbstuModalStack || []).filter(
          (id) => id !== ADMIN_SIDEBAR_MODAL_ID
        )
        setSidebarOpen(false)
        url.searchParams.set("tab", t)
        window.history.replaceState({ tab: t }, "", url.toString())
        return
      }

      setSidebarOpen(false)
      if (currentUrlTab !== t) {
        url.searchParams.set("tab", t)
        window.history.pushState({ tab: t }, "", url.toString())
      }
    } else {
      setSidebarOpen(false)
    }
  }

  const dropdownCats = selectableCats.includes(category) ? selectableCats : [...selectableCats, category]

  return (
    <div className="min-h-dvh bg-slate-100 flex flex-col lg:flex-row text-slate-800">
      <header className="lg:hidden sticky top-0 z-40 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <div>
            <h1 className="font-bold text-sm text-cyan-300">ক্যাম্পাস ড্যাশবোর্ড</h1>
            <p className="text-[10px] text-slate-400 truncate max-w-[150px]">{me.full_name} ({userRoleText})</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link href="/search" className="p-1.5 rounded-lg bg-white/10 text-cyan-300 hover:text-white" title="সংবাদ অনুসন্ধান">
            <Search className="size-4" />
          </Link>
          <a href="/" target="_blank" className="p-1.5 rounded-lg bg-white/10 text-white/80 hover:text-white" title="লাইভ সাইট দেখুন">
            <ExternalLink className="size-4" />
          </a>
          <button onClick={logout} className="p-1.5 rounded-lg bg-red-600/80 text-white" title="লগআউট">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      <aside
        onTouchStart={handleSidebarTouchStart}
        onTouchMove={handleSidebarTouchMove}
        onTouchEnd={handleSidebarTouchEnd}
        onTouchCancel={handleSidebarTouchEnd}
        style={
          sidebarOpen && sidebarDragX < 0
            ? { transform: `translateX(${sidebarDragX}px)`, transition: "none" }
            : undefined
        }
        className={`fixed inset-y-0 left-0 z-50 h-[100dvh] lg:h-auto w-72 bg-slate-900 text-white flex flex-col border-r border-slate-800 shadow-xl touch-pan-y overscroll-contain ${
          sidebarOpen && sidebarDragX < 0 ? "" : "transition-transform duration-300 ease-in-out "
        }${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:static lg:translate-x-0`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {me.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.avatar_url} alt="" className="size-10 rounded-full object-cover ring-2 ring-cyan-400 shrink-0" />
            ) : (
              <div className="size-10 rounded-full bg-cyan-600 font-bold text-white flex items-center justify-center shrink-0">
                {me.full_name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-sm text-white truncate">{me.full_name}</p>
              <p className="text-[11px] text-cyan-300 font-semibold">{userRoleText}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-400 hover:text-white" aria-label="মেনু বন্ধ করুন">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-none text-xs overscroll-y-contain">
          {me.user_type === "student" && me.approved && (
            <Link
              href="/tuition"
              className="flex items-center justify-between rounded-xl bg-emerald-700/90 hover:bg-emerald-600 text-white px-3 py-2.5 font-bold shadow transition"
            >
              <span className="flex items-center gap-2">
                <GraduationCap className="size-4 shrink-0" />
                <span>টিউটর ও টিউশন পোর্টাল</span>
              </span>
              <ExternalLink className="size-3.5 shrink-0" />
            </Link>
          )}

          {navigationGroups.map((grp, gi) => {
            const visibleItems = grp.items.filter((it) => {
              if (it.adminOnly) return Boolean(isAdmin)
              if (it.modOrAdmin) return Boolean(canPublishMain)
              if (it.noticeAccess) return Boolean(canPublishNotices)
              if (it.pageAccess) return Boolean(canAccessPages)
              if (it.senderAccess) return Boolean(canUseSender)
              if (it.profileAccess) return Boolean(canAccessProfile)
              return true
            })
            if (visibleItems.length === 0) return null

            return (
              <div key={gi} className="space-y-1">
                <p className="px-3 py-1 font-bold text-[10px] uppercase tracking-wider text-slate-400">
                  {grp.groupTitle}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon
                    const isActive = tab === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTab(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all cursor-pointer font-medium ${
                          isActive
                            ? "bg-cyan-600 text-white font-bold shadow-md"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className={`size-4 shrink-0 ${isActive ? "text-white" : "text-cyan-400"}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        <div className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-800 flex items-center justify-between text-xs bg-slate-950/80">
          <Link href="/search" className="flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 font-semibold">
            <Search className="size-3.5" />
            <span>অনুসন্ধান</span>
          </Link>
          <a href="/" target="_blank" className="flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 font-semibold">
            <ExternalLink className="size-3.5" />
            <span>লাইভ সাইট</span>
          </a>
          <button onClick={logout} className="flex items-center gap-1 text-rose-400 hover:text-rose-300 font-semibold cursor-pointer">
            <LogOut className="size-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs touch-none lg:hidden" />
      )}

      <main className="admin-shell flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-5xl mx-auto w-full space-y-4">
        <BackNavigation
          items={
            activeNavLabel
              ? [{ label: "ড্যাশবোর্ড", href: "/admin" }, { label: activeNavLabel }]
              : [{ label: "ড্যাশবোর্ড" }]
          }
        />

        {me.user_type === "student" && me.approved && !isAdmin && !isModerator && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
            <div>
              <p className="font-bold text-sm">🎓 টিউটর ও টিউশন পোর্টাল</p>
              <p>নিজের টিউটর প্রোফাইল তৈরি বা টিউশন বিজ্ঞপ্তি পোস্ট করতে টিউটর পেজে যান।</p>
            </div>
            <Link
              href="/tuition"
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 font-bold shadow-xs"
            >
              টিউটর ও টিউশন পেজ →
            </Link>
          </div>
        )}

        {msg && (
          <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-2xl text-xs sm:text-sm font-bold text-center shadow-xs">
            {msg}
          </div>
        )}

        {tab === "send_submission" && me && canUseSender && (
          <SubmissionSender
            token={token}
            shrink={shrink}
            senderName={me.full_name}
          />
        )}

        {tab === "newsroom" && me && canUseSender && (
          <NewsroomWorkflow
            token={token}
            currentUser={me}
            isEditor={Boolean(isAdmin || isModerator)}
            categories={selectableCats}
            shrink={shrink}
            onPublished={() => refresh(token, me)}
          />
        )}

        {tab === "submissions_inbox" && isAdmin && (
          <SubmissionsInbox token={token} />
        )}

        {tab === "membership_apps" && isAdmin && (
          <MembershipManager token={token} />
        )}

        {tab === "tuition_manager" && isAdmin && (
          <TuitionManager
            token={token}
            currentAdminId={me.id}
            shrink={shrink}
            onChanged={() => refresh(token, me)}
          />
        )}

        {tab === "teacher_columns" && isAdmin && (
          <TeacherColumnManager token={token} />
        )}

        {tab === "content_hub" && isAdmin && (
          <ContentHubManager token={token} shrink={shrink} />
        )}

        {tab === "newspapers_manager" && isAdmin && (
          <NewspapersManager token={token} defaultScope="all" />
        )}

        {tab === "calendar_manager" && isAdmin && (
          <CalendarManager token={token} />
        )}

        {tab === "resource_manager" && isAdmin && (
          <ResourceManager token={token} />
        )}

        {tab === "event_manager" && isAdmin && (
          <EventManager token={token} />
        )}

        {tab === "feedback_newsletter" && isAdmin && (
          <FeedbackNewsletterManager token={token} />
        )}

        {tab === "polls_podcast" && isAdmin && (
          <PollsPodcastManager token={token} shrink={shrink} />
        )}

        {tab === "epaper_manager" && isAdmin && (
          <EpaperManager token={token} />
        )}

        {tab === "backup_export" && isAdmin && (
          <BackupExportManager token={token} />
        )}

        {tab === "official_posts" && canPublishMain && (
          <OfficialPostManager
            token={token}
            isAdmin={!!isAdmin}
            authorName={me.full_name}
            shrink={shrink}
            onChanged={() => refresh(token, me)}
          />
        )}

        {tab === "photocard_studio" && canPublishMain && (
          <NewsPhotocardStudio
            mode="standalone"
            token={token}
            isAdmin={!!isAdmin}
            authorName={me.full_name}
            categories={dropdownCats}
          />
        )}

        {tab === "posts" && canPublishMain && (
          <div className="space-y-4">
            <div className="flex bg-white rounded-2xl p-1.5 shadow-xs border border-slate-200 gap-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setFbPostMode(false); setFbEditPost(null) }}
                className={`flex-1 py-2.5 rounded-xl transition cursor-pointer ${
                  !fbPostMode ? "bg-emerald-700 text-white shadow" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                📝 ক্লাসিক ফর্ম
              </button>
              <button
                type="button"
                onClick={() => { setFbEditPost(null); setFbPostMode(true) }}
                className={`flex-1 py-2.5 rounded-xl transition cursor-pointer ${
                  fbPostMode ? "bg-blue-600 text-white shadow" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                📱 ফেসবুক স্টাইল পোস্ট
              </button>
            </div>

            {fbPostMode && (
              <FbPostComposer
                mode="post"
                token={token}
                isAdmin={!!isAdmin}
                authorName={me.full_name}
                authorAvatar={me.avatar_url}
                reporters={active}
                shrink={shrink}
                categories={dropdownCats}
                clubs={availableClubs}
                communityPages={selectablePages}
                editItem={fbEditPost}
                onCancel={() => { setFbPostMode(false); setFbEditPost(null) }}
                onSuccess={async (m) => {
                  setFbPostMode(false)
                  setFbEditPost(null)
                  setMsg(m)
                  await refresh(token, me)
                }}
              />
            )}

            <div className="bg-white rounded-2xl shadow p-4 sm:p-5 space-y-3.5 border border-slate-200">
              <div className="border-b pb-2 flex items-center justify-between">
                <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                  <Newspaper className="size-5 text-emerald-700" />
                  <span>{editId ? "✏️ সংবাদ এডিট করুন" : "➕ নতুন সংবাদ বা পোস্ট প্রকাশ করুন"}</span>
                </h2>
                {editId && (
                  <button onClick={resetForm} className="text-xs text-rose-600 hover:underline">
                    বাতিল
                  </button>
                )}
              </div>

              <input className={inp} placeholder="শিরোনাম (টাইটেল) *" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input className={inp} placeholder="হেডিং (উপশিরোনাম - ঐচ্ছিক)" value={heading} onChange={(e) => setHeading(e.target.value)} />
              <textarea className={inp} rows={5} placeholder="ক্যাপশন / সংবাদের বিস্তারিত লেখা *" value={body} onChange={(e) => setBody(e.target.value)} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">ক্যাটাগরি নির্বাচন করুন:</label>
                  <select className={inp} value={category} onChange={(e) => setCategory(e.target.value)}>
                    {dropdownCats.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">পোস্টদাতার নাম:</label>
                  <input className={inp} placeholder="নাম" value={author} onChange={(e) => setAuthor(e.target.value)} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Camera className="size-4 text-emerald-700" />
                    <span>প্রোফাইল ছবি প্রদর্শন (যোগ / এডিট / হাইড):</span>
                  </span>

                  {(authorAvatarPreview || authorAvatar) && (
                    <button
                      type="button"
                      onClick={() => setShowAuthorAvatar((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer border transition ${
                        showAuthorAvatar
                          ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                          : "bg-amber-100 text-amber-800 border-amber-300"
                      }`}
                    >
                      {showAuthorAvatar ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      <span>{showAuthorAvatar ? "ভিজিবল আছে" : "হাইড করা"}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(authorAvatarPreview || authorAvatar) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={authorAvatarPreview || authorAvatar || ""}
                      alt=""
                      className={`size-14 rounded-full object-cover object-top border-2 border-emerald-600 bg-white shrink-0 ${
                        !showAuthorAvatar ? "opacity-40 grayscale" : ""
                      }`}
                    />
                  ) : (
                    <div className="size-14 rounded-full bg-slate-200 text-slate-600 font-bold text-lg flex items-center justify-center shrink-0">
                      {(author || me.full_name || "প").charAt(0)}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 flex-1 min-w-0">
                    <label className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer shadow-xs">
                      <Upload className="size-3.5" />
                      <span>{(authorAvatarPreview || authorAvatar) ? "ছবি বদলান" : "ছবি যোগ করুন"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null
                          if (f) {
                            pickAuthorAvatarFile(f)
                            setShowAuthorAvatar(true)
                          }
                          e.target.value = ""
                        }}
                      />
                    </label>

                    {(authorAvatarPreview || authorAvatar) && (
                      <button
                        type="button"
                        onClick={() => {
                          pickAuthorAvatarFile(null)
                          setAuthorAvatar(null)
                          setShowAuthorAvatar(false)
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>ছবি সরান</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {selectablePages.length > 0 && (
                <div className="space-y-1 rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                  <label className="text-xs font-bold text-blue-950 block">
                    📄 নির্দিষ্ট কমিউনিটি পেজে পোস্ট করুন (টাইমলাইনে দেখাবে - ঐচ্ছিক):
                  </label>
                  <select className={inp} value={selectedPageId} onChange={(e) => setSelectedPageId(e.target.value)}>
                    <option value="">— কোনো নির্দিষ্ট পেজ নয় (সাধারণ পোস্ট) —</option>
                    {selectablePages.map((cp) => (
                      <option key={cp.id} value={cp.id}>{cp.name} (/p/{cp.slug})</option>
                    ))}
                  </select>
                </div>
              )}

              {isClubCategory && (
                <div className="space-y-1 rounded-xl border border-emerald-300 bg-emerald-50/60 p-3">
                  <label className="text-xs font-bold text-emerald-950 block">📌 কোন ক্যাম্পাসের ক্লাব?:</label>
                  <select className={inp} value={selectedClubId} onChange={(e) => setSelectedClubId(e.target.value)}>
                    <option value="">— কোনো নির্দিষ্ট ক্লাব নয় —</option>
                    {availableClubs.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} {c.name_bn ? `(${c.name_bn})` : ""}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                  <p className="text-xs font-bold text-emerald-950">🎥 মিডিয়া সংযুক্তি (ছবি, ভিডিও বা লিংক):</p>
                  <div className="flex items-center gap-2">
                    <label className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl px-3 py-1.5 shadow flex items-center gap-1.5 cursor-pointer">
                      <Upload className="size-3.5" />
                      <span>📁 ফাইল যোগ</span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            batchUploadMediaFiles(Array.from(e.target.files))
                            e.target.value = ""
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addMediaItem}
                      className="text-xs bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl px-2.5 py-1.5 shadow cursor-pointer"
                    >
                      + লিংক বক্স
                    </button>
                  </div>
                </div>

                {mediaItems.map((m, idx) => (
                  <div key={idx} className="rounded-xl border bg-white p-3 space-y-2 text-xs shadow-xs">
                    <div className="flex items-center justify-between border-b pb-1">
                      <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                        <span>মিডিয়া #{idx + 1}</span>
                        {m.url && <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">সংযুক্ত</span>}
                      </span>
                      <button type="button" onClick={() => removeMediaItem(idx)} className="text-rose-600 font-bold hover:underline flex items-center gap-1">
                        <Trash2 className="size-3.5" />
                        <span>মুছুন</span>
                      </button>
                    </div>

                    <input className={smallInp} placeholder="মিডিয়ার শিরোনাম (ঐচ্ছিক)" value={m.title} onChange={(e) => updateMediaItem(idx, "title", e.target.value)} />
                    <textarea className={smallInp} rows={2} placeholder="মিডিয়ার বিবরণ (ঐচ্ছিক)" value={m.description} onChange={(e) => updateMediaItem(idx, "description", e.target.value)} />

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">মিডিয়া লিংক অথবা ফাইল:</label>
                      <input className={smallInp} placeholder="ইউটিউব, ফেসবুক ভিডিও বা ছবির সরাসরি লিংক (https://...)" value={m.url} onChange={(e) => updateMediaItem(idx, "url", e.target.value)} />
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[10px] text-slate-500">ফাইল পরিবর্তন:</span>
                        <input type="file" accept="image/*,video/*" className="text-xs" onChange={(e) => e.target.files?.[0] && uploadMediaFile(idx, e.target.files[0])} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <input className={inp} placeholder="অন্য ওয়েবসাইটের লিঙ্ক (https://... ঐচ্ছিক)" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />

              {oldImage && (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={oldImage} alt="" className="w-full max-h-60 object-cover rounded-xl border" />
                  <button type="button" onClick={() => setOldImage(null)} className="absolute top-2 right-2 bg-rose-600 text-white rounded-full px-3 py-1 text-xs">
                    ✕ ছবি সরান
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                <div className="text-xs">
                  <p className="font-bold text-indigo-950">🎨 নিউজ ফটোকার্ড (ঐচ্ছিক)</p>
                  <p className="text-[11px] text-indigo-800">
                    ক্যাটাগরি অনুযায়ী প্রফেশনাল স্কয়ার বা ইউটিউব ফটোকার্ড তৈরি ও এডিট করে সংবাদে যুক্ত করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhotocardModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white px-3.5 py-2 text-xs font-bold shadow-xs cursor-pointer transition"
                >
                  <Palette className="size-3.5" />
                  <span>ফটোকার্ড তৈরি / এডিট</span>
                </button>
              </div>

              {photocardModalOpen && (
                <NewsPhotocardStudio
                  mode="modal"
                  token={token}
                  isAdmin={!!isAdmin}
                  authorName={author || me.full_name}
                  categories={dropdownCats}
                  initialTitle={title}
                  initialSubtitle={heading || body.split("\n")[0] || ""}
                  initialCategory={category}
                  initialPhotoUrls={[
                    ...(oldImage ? [oldImage] : []),
                    ...imgs.visible.map((v) => v.url),
                    ...imgs.fresh.map((f) => f.preview),
                  ]}
                  onClose={() => setPhotocardModalOpen(false)}
                  onAttachFile={(file) => {
                    imgs.addFiles([file])
                    setPhotocardModalOpen(false)
                    setMsg("✅ ডিজাইনকৃত ফটোকার্ড সংবাদের ছবির তালিকায় যুক্ত হয়েছে!")
                  }}
                />
              )}

              <ImageSection s={imgs} />

              <label className="block text-xs">
                <span className="font-semibold text-slate-700">ভিডিও ফাইল আপলোড (সর্বোচ্চ {MAX_VIDEO_MB} MB):</span>
                <input className="block mt-1 text-xs" type="file" accept="video/*" onChange={(e) => pickVideo(e.target.files?.[0] || null)} />
              </label>

              <button className={btn} onClick={submit} disabled={busy}>
                {busy ? "অপেক্ষা করুন..." : editId ? "আপডেট করুন" : "🚀 প্রকাশ করুন"}
              </button>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-bold text-sm text-slate-800">প্রকাশিত পোস্ট ও সংবাদসমূহ ({posts.length}টি)</h3>
              {posts.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl shadow-xs border p-3 flex gap-3 text-sm">
                  {p.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="size-20 object-cover rounded-xl shrink-0 border" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 truncate">{p.hidden ? "🙈 " : ""}{p.title}</p>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                      {p.author_avatar && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.author_avatar}
                          alt=""
                          className={`size-5 rounded-full object-cover object-top border shrink-0 ${
                            p.show_author_avatar === false ? "opacity-40 grayscale" : ""
                          }`}
                        />
                      )}
                      <span className="truncate">
                        {p.author}{p.show_author_avatar === false ? " (ছবি লুকানো)" : ""} · {new Date(p.created_at).toLocaleDateString("bn-BD")} · <span className="text-emerald-700 font-semibold">{p.category}</span>
                      </span>
                    </div>
                    {canManage(p) && (
                      <div className="flex flex-wrap gap-4 mt-2 text-xs font-bold">
                        <button onClick={() => startEdit(p)} className="text-emerald-700 hover:underline">এডিট</button>
                        <button
                          onClick={() => {
                            setFbEditPost(p)
                            setFbPostMode(true)
                          }}
                          className="text-blue-600 hover:underline"
                        >
                          FB এডিট
                        </button>
                        <button onClick={() => act(() => setPostHidden(token, p.id, !p.hidden))} className="text-amber-600 hover:underline">
                          {p.hidden ? "দেখান" : "হাইড"}
                        </button>
                        {(p.author_avatar || p.show_author_avatar === false) && (
                          <button
                            onClick={() => act(() => setPostAuthorAvatarVisible(token, p.id, p.show_author_avatar === false))}
                            className="text-cyan-700 hover:underline"
                          >
                            {p.show_author_avatar === false ? "ছবি দেখান" : "ছবি হাইড"}
                          </button>
                        )}
                        <button
                          onClick={() => act(async () => {
                            try { await removeAllImages(token, "post", p.id) } catch {}
                            await deletePost(token, p.id)
                          }, "সত্যিই মুছে ফেলবেন?")}
                          className="text-rose-600 hover:underline"
                        >
                          ডিলিট
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "community_pages" && me && canAccessPages && (
          <div className="space-y-3">
            {!canPublishMain && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-950 space-y-1">
                <p className="font-bold">📢 স্বাগতম, {me.full_name}!</p>
                <p>
                  আপনি আপনার নিজস্ব পেজে সম্পাদকীয় ও মতামত কলাম লিখতে পারবেন। আপনার লেখা আপনার পেজ, ওয়েবসাইটের হোমপেজ এবং মেনুবারের সম্পাদকীয় ও মতামত পাতায় দৃশ্যমান হবে।
                </p>
              </div>
            )}
            <CommunityPageManager
              token={token}
              shrink={shrink}
              authorName={me.full_name}
              authorAvatar={me.avatar_url}
              currentUserId={me.id}
              currentUserType={me.user_type}
              isAdmin={!!isAdmin}
              onPostCreated={() => refresh(token, me)}
            />
          </div>
        )}

        {tab === "profile" && canAccessProfile && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow p-5 space-y-4 border">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <h2 className="font-bold text-base text-slate-800">আমার প্রোফাইল তথ্য ({userRoleText})</h2>
                <Link
                  href={`/u/${me.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-xl bg-cyan-50 border border-cyan-200 px-3 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-100"
                >
                  <span>পাবলিক প্রোফাইল দেখুন</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>

              <div className="flex flex-col items-center gap-2.5">
                {(pFilePreview || me.avatar_url) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pFilePreview || me.avatar_url || ""} alt="" className="size-24 rounded-full object-cover object-top mx-auto ring-2 ring-emerald-500 shadow" />
                )}
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold cursor-pointer shadow-xs transition">
                  <Camera className="size-3.5 text-cyan-300" />
                  <span>{pFile ? `নির্বাচিত: ${pFile.name}` : (me.avatar_url ? "প্রোফাইল ছবি পরিবর্তন করুন" : "প্রোফাইল ছবি যোগ করুন")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={profileLbl}>পূর্ণ নাম *</label>
                  <input className={inp} placeholder="পূর্ণ নাম" value={pName} onChange={(e) => setPName(e.target.value)} />
                </div>
                <div>
                  <label className={profileLbl}>মোবাইল নম্বর *</label>
                  <input className={inp} type="tel" placeholder="মোবাইল নম্বর" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
                </div>
              </div>

              {(me.user_type === "student" || me.user_type === "teacher" || me.user_type === "reporter") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={profileLbl}>বিভাগ (Department)</label>
                    <input className={inp} placeholder="বিভাগ (Department)" value={pDept} onChange={(e) => setPDept(e.target.value)} />
                  </div>
                  {me.user_type !== "teacher" && (
                    <div>
                      <label className={profileLbl}>ব্যাচ / সেশন</label>
                      <input className={inp} placeholder="ব্যাচ / সেশন" value={pBatch} onChange={(e) => setPBatch(e.target.value)} />
                    </div>
                  )}
                </div>
              )}

              {(me.user_type === "teacher" || me.user_type === "staff") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={profileLbl}>পদবি (Designation)</label>
                    <input className={inp} placeholder="পদবি (Designation)" value={pDesignation} onChange={(e) => setPDesignation(e.target.value)} />
                  </div>
                  {me.user_type === "staff" && (
                    <div>
                      <label className={profileLbl}>দপ্তর / শাখা</label>
                      <input className={inp} placeholder="দপ্তর / শাখা" value={pOfficeSection} onChange={(e) => setPOfficeSection(e.target.value)} />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {me.user_type === "reporter" && (
                  <div>
                    <label className={profileLbl}>পত্রিকা / গণমাধ্যমের নাম</label>
                    <input className={inp} placeholder="পত্রিকার নাম" value={pPaper} onChange={(e) => setPPaper(e.target.value)} />
                  </div>
                )}

                <div>
                  <label className={profileLbl}>রক্তের গ্রুপ (Blood Group)</label>
                  <select
                    className={inp}
                    value={pBloodGroup}
                    onChange={(e) => setPBloodGroup(e.target.value)}
                  >
                    <option value="">— নির্বাচন করুন (ঐচ্ছিক) —</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label className={profileLbl}>স্থায়ী প্রেস আইডি নম্বর (শুধু অ্যাডমিন)</label>
                    <input
                      className={`${inp} font-mono`}
                      placeholder={`যেমন: MBSTURU-2026-001`}
                      value={pPressId}
                      onChange={(e) => setPPressId(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className={profileLbl}>সংক্ষিপ্ত পরিচিতি বা বায়ো (Bio)</label>
                <textarea className={inp} rows={3} placeholder="সংক্ষিপ্ত পরিচিতি বা বায়ো (Bio)" value={pBio} onChange={(e) => setPBio(e.target.value)} />
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-bold text-slate-700">
                  আমার সাংবাদিকতা ও কারিগরি দক্ষতা (সদস্য ডিরেক্টরিতে দেখাবে):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MEMBER_SKILLS.map((sk) => {
                    const activeSkill = pSkills.includes(sk)
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          setPSkills((prev) =>
                            prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]
                          )
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer transition ${
                          activeSkill
                            ? "bg-emerald-700 border-emerald-700 text-white shadow-xs"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {activeSkill ? "✓ " : "+ "}
                        {sk}
                      </button>
                    )
                  })}
                </div>
              </div>

              <button className={btn} onClick={saveProfile} disabled={busy}>{busy ? "অপেক্ষা করুন..." : "প্রোফাইল সেভ করুন"}</button>
            </div>

            {canShowPressCard && (
              <div className="bg-white rounded-2xl shadow p-5 space-y-3 border">
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b pb-2">
                  <CreditCard className="size-4 text-cyan-700" />
                  <span>আমার অফিশিয়াল ডিজিটাল প্রেস আইডি কার্ড ও সনদ</span>
                </h3>
                <p className="text-xs text-slate-500">
                  নিচের কার্ডটি আপনার অফিশিয়াল ভেরিফাইড প্রেস কার্ড। প্রয়োজনমতো PNG ছবি সেভ অথবা ১ পেজে প্রিন্ট/PDF করতে পারবেন।
                </p>
                <div className="pt-2">
                  <DigitalIdCard
                    member={myCardMember}
                    orgNameBn={siteSettings.branding.orgNameBn}
                    orgNameEn={siteSettings.branding.orgNameEn}
                    orgLogoUrl={siteSettings.branding.orgLogoUrl}
                    allowDownload
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "stories" && canPublishMain && (
          <StoryManager
            token={token}
            authorName={me.full_name}
            authorAvatar={me.avatar_url}
            shrink={shrink}
          />
        )}
        {tab === "notices" && canPublishNotices && (
          <NoticeManager
            token={token}
            isAdmin={!!isAdmin}
            authorName={me.full_name}
            authorAvatar={me.avatar_url}
            currentUserId={me.id}
            userType={me.user_type}
          />
        )}

        {tab === "site_settings" && isAdmin && <SiteSettingsManager token={token} shrink={shrink} />}
        {tab === "hero" && isAdmin && <HeroManager token={token} shrink={shrink} />}
        {tab === "hero_banner" && isAdmin && <HeroBannerManager token={token} shrink={shrink} />}
        {tab === "ad_manager" && isAdmin && <AdManager token={token} shrink={shrink} />}
        {tab === "ticker" && isAdmin && <TickerManager token={token} author={me.full_name} />}
        {tab === "students" && isAdmin && (
          <StudentManager
            token={token}
            shrink={shrink}
            authorName={me.full_name}
            authorAvatar={me.avatar_url}
          />
        )}
        {tab === "clubs" && isAdmin && <ClubManager token={token} />}
        {tab === "faculties" && isAdmin && <FacultyManager token={token} shrink={shrink} />}
        {tab === "associations" && isAdmin && <AssociationManager token={token} shrink={shrink} />}
        {tab === "social_sites" && isAdmin && <SocialSiteManager token={token} shrink={shrink} />}
        {tab === "administration" && isAdmin && <AdministrationManager token={token} shrink={shrink} />}
        {tab === "limits" && isAdmin && <SectionLimits token={token} cats={cats} />}
        {tab === "directors" && isAdmin && <DirectorManager token={token} members={active} onChanged={() => refresh(token, me)} />}
        {tab === "categories" && isAdmin && <CategoryManager token={token} onChanged={() => refresh(token, me)} />}
        {tab === "comments" && isAdmin && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-slate-800">অনুমোদনের অপেক্ষায় থাকা মন্তব্যসমূহ ({pending.length})</h3>
            {pending.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl shadow-xs border p-4 space-y-2">
                <p className="text-xs text-slate-500">সংবাদ: <b>{c.posts?.title || "—"}</b></p>
                <p className="font-bold text-sm text-slate-800">{c.name || "নামহীন"}</p>
                <p className="text-xs text-slate-700 whitespace-pre-line">{c.message}</p>
                <div className="flex gap-4 text-xs font-bold pt-1">
                  <button onClick={() => act(() => approveComment(token, c.id))} className="text-emerald-700 hover:underline">অনুমোদন দিন</button>
                  <button onClick={() => act(() => deleteComment(token, c.id), "মুছবেন?")} className="text-rose-600 hover:underline">মুছে ফেলুন</button>
                </div>
              </div>
            ))}
            {pending.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8 bg-white rounded-2xl border">কোনো পেন্ডিং মন্তব্য নেই।</p>
            )}
          </div>
        )}
        {tab === "leaders" && isAdmin && <LeadershipManager token={token} members={active} shrink={shrink} />}
        {tab === "council_archive" && isAdmin && <CouncilArchiveManager token={token} shrink={shrink} />}
        {tab === "alumni_opportunities" && isAdmin && (
          <AlumniOpportunityManager token={token} shrink={shrink} />
        )}

        {(tab === "users_teacher" ||
          tab === "users_student" ||
          tab === "users_staff" ||
          tab === "users_reporter") &&
          isAdmin && (
            <UsersManager
              token={token}
              currentAdminId={me.id}
              initialSection={
                tab === "users_teacher"
                  ? "teacher"
                  : tab === "users_student"
                    ? "student"
                    : tab === "users_staff"
                      ? "staff"
                      : "reporter"
              }
              onChanged={() => refresh(token, me)}
            />
          )}
      </main>
      <GlobalTextStudio />
    </div>
  )
}
