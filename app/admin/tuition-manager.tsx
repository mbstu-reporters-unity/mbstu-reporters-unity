"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Ban,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react"
import {
  getAllProfilesAdmin,
  removeReporter,
  setProfileApproved,
  uploadImage,
  type Profile,
} from "../../lib/sb"
import {
  ALL_TUITION_SUBJECTS,
  STREAM_LABELS_BN,
  SUBJECT_GROUPS,
  TUITION_CLASSES,
  TUITION_STREAMS,
  adminDeleteTuitionPost,
  adminDeleteTutor,
  adminSaveTuitionPost,
  adminSaveTutor,
  adminSetTuitionPostStatus,
  adminSetTutorStatus,
  getAllTuitionPostsAdmin,
  getAllTutorsAdmin,
  inferStreamsFromSubjects,
  type TuitionPost,
  type TuitionStatus,
  type TutorProfile,
} from "../../lib/tuition"

const inp =
  "w-full border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600"

export default function TuitionManager({
  token,
  currentAdminId,
  shrink,
  onChanged,
}: {
  token: string
  currentAdminId: string
  shrink: (file: File) => Promise<Blob>
  onChanged?: () => Promise<void> | void
}) {
  const [subTab, setSubTab] = useState<"tutors" | "posts">("tutors")
  const [statusFilter, setStatusFilter] = useState<"all" | TuitionStatus>("all")
  const [search, setSearch] = useState("")

  const [tutors, setTutors] = useState<TutorProfile[]>([])
  const [posts, setPosts] = useState<TuitionPost[]>([])
  const [profilesMap, setProfilesMap] = useState<Record<string, Profile>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState("")

  // অ্যাড/এডিট টিউটর ফর্ম
  const [tutorFormOpen, setTutorFormOpen] = useState(false)
  const [editTutorId, setEditTutorId] = useState<string | null>(null)
  const [editTutorUserId, setEditTutorUserId] = useState<string | null>(null)
  const [fName, setFName] = useState("")
  const [fAvatar, setFAvatar] = useState<string | null>(null)
  const [fAvatarFile, setFAvatarFile] = useState<File | null>(null)
  const [fDept, setFDept] = useState("")
  const [fSession, setFSession] = useState("")
  const [fStudentId, setFStudentId] = useState("")
  const [fPhone, setFPhone] = useState("")
  const [fEmail, setFEmail] = useState("")
  const [fStreams, setFStreams] = useState<string[]>(["Science"])
  const [fSubjects, setFSubjects] = useState<string[]>([])
  const [fCustomSubjects, setFCustomSubjects] = useState("")
  const [fClasses, setFClasses] = useState<string[]>([])
  const [fExpectedSalary, setFExpectedSalary] = useState("")
  const [fCurrentSalary, setFCurrentSalary] = useState("")
  const [fArea, setFArea] = useState("")
  const [fExperience, setFExperience] = useState("")
  const [fBio, setFBio] = useState("")
  const [fAvailable, setFAvailable] = useState(true)
  const [fStatus, setFStatus] = useState<TuitionStatus>("approved")
  const [fAdminNote, setFAdminNote] = useState("")

  // অ্যাড/এডিট টিউশন পোস্ট ফর্ম
  const [postFormOpen, setPostFormOpen] = useState(false)
  const [editPostId, setEditPostId] = useState<string | null>(null)
  const [editPostUserId, setEditPostUserId] = useState<string | null>(null)
  const [pPosterName, setPPosterName] = useState("")
  const [pPosterDept, setPPosterDept] = useState("")
  const [pPosterSession, setPPosterSession] = useState("")
  const [pTitle, setPTitle] = useState("")
  const [pStream, setPStream] = useState("Science")
  const [pSubjects, setPSubjects] = useState<string[]>([])
  const [pCustomSubjects, setPCustomSubjects] = useState("")
  const [pClass, setPClass] = useState("Class 9")
  const [pSalary, setPSalary] = useState("")
  const [pDays, setPDays] = useState("")
  const [pLocation, setPLocation] = useState("")
  const [pPhone, setPPhone] = useState("")
  const [pDetails, setPDetails] = useState("")
  const [pStatus, setPStatus] = useState<TuitionStatus>("approved")
  const [pAdminNote, setPAdminNote] = useState("")

  const avatarPreview = useMemo(
    () => (fAvatarFile ? URL.createObjectURL(fAvatarFile) : null),
    [fAvatarFile]
  )
  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  async function loadAll() {
    setLoading(true)
    try {
      const [tRows, pRows, profRows] = await Promise.all([
        getAllTutorsAdmin(token),
        getAllTuitionPostsAdmin(token),
        getAllProfilesAdmin(token),
      ])
      setTutors(tRows)
      setPosts(pRows)
      const pMap: Record<string, Profile> = {}
      profRows.forEach((pr) => {
        pMap[pr.id] = pr
      })
      setProfilesMap(pMap)
    } catch (e) {
      setMsg("❌ " + (e instanceof Error ? e.message : "তথ্য লোড করা যায়নি"))
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const pendingTutorsCount = useMemo(
    () => tutors.filter((t) => t.status === "pending").length,
    [tutors]
  )
  const pendingPostsCount = useMemo(
    () => posts.filter((p) => p.status === "pending").length,
    [posts]
  )

  const filteredTutors = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tutors.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false
      if (!q) return true
      return [
        t.full_name,
        t.department,
        t.session_batch,
        t.student_id,
        t.phone,
        t.email,
        t.preferred_area,
        t.expected_salary,
        t.current_salary,
        ...(t.streams || []),
        ...(t.subjects || []),
        ...(t.classes || []),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [tutors, statusFilter, search])

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false
      if (!q) return true
      return [
        p.title,
        p.poster_name,
        p.poster_department,
        p.poster_session,
        p.stream,
        p.target_class,
        p.salary_offer,
        p.location,
        p.contact_phone,
        ...(p.subjects || []),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [posts, statusFilter, search])

  function resetTutorForm() {
    setEditTutorId(null)
    setEditTutorUserId(null)
    setFName("")
    setFAvatar(null)
    setFAvatarFile(null)
    setFDept("")
    setFSession("")
    setFStudentId("")
    setFPhone("")
    setFEmail("")
    setFStreams(["Science"])
    setFSubjects([])
    setFCustomSubjects("")
    setFClasses([])
    setFExpectedSalary("")
    setFCurrentSalary("")
    setFArea("")
    setFExperience("")
    setFBio("")
    setFAvailable(true)
    setFStatus("approved")
    setFAdminNote("")
  }

  function openNewTutor() {
    resetTutorForm()
    setTutorFormOpen(true)
  }

  function openEditTutor(t: TutorProfile) {
    setEditTutorId(t.id)
    setEditTutorUserId(t.user_id)
    setFName(t.full_name || "")
    setFAvatar(t.avatar_url || null)
    setFAvatarFile(null)
    setFDept(t.department || "")
    setFSession(t.session_batch || "")
    setFStudentId(t.student_id || "")
    setFPhone(t.phone || "")
    setFEmail(t.email || "")
    setFStreams(t.streams?.length ? t.streams : ["Science"])
    const known = (t.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s))
    const extra = (t.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s))
    setFSubjects(known)
    setFCustomSubjects(extra.join(", "))
    setFClasses(t.classes || [])
    setFExpectedSalary(t.expected_salary || "")
    setFCurrentSalary(t.current_salary || "")
    setFArea(t.preferred_area || "")
    setFExperience(t.experience || "")
    setFBio(t.bio || "")
    setFAvailable(t.is_available !== false)
    setFStatus(t.status || "approved")
    setFAdminNote(t.admin_note || "")
    setTutorFormOpen(true)
  }

  async function saveTutorForm(e: React.FormEvent) {
    e.preventDefault()
    if (!fName.trim() || !fDept.trim() || !fPhone.trim()) {
      setMsg("❌ নাম, বিভাগ ও মোবাইল নম্বর লিখুন")
      return
    }
    const extraSubs = fCustomSubjects
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...fSubjects, ...extraSubs]))
    const finalStreams = inferStreamsFromSubjects(combinedSubjects, fStreams)

    setBusyId("form-tutor")
    setMsg("")
    try {
      let avatarUrl = fAvatar
      if (fAvatarFile) {
        avatarUrl = await uploadImage(token, await shrink(fAvatarFile))
      }
      await adminSaveTutor(token, editTutorId, {
        user_id: editTutorUserId,
        full_name: fName.trim(),
        avatar_url: avatarUrl,
        department: fDept.trim(),
        session_batch: fSession.trim(),
        student_id: fStudentId.trim() || null,
        phone: fPhone.trim(),
        email: fEmail.trim() || null,
        streams: finalStreams,
        subjects: combinedSubjects,
        classes: fClasses,
        expected_salary: fExpectedSalary.trim() || "আলোচনা সাপেক্ষ",
        current_salary: fCurrentSalary.trim() || null,
        preferred_area: fArea.trim() || null,
        experience: fExperience.trim() || null,
        bio: fBio.trim() || null,
        is_available: fAvailable,
        status: fStatus,
        admin_note: fAdminNote.trim() || null,
      })
      setTutorFormOpen(false)
      resetTutorForm()
      await loadAll()
      await onChanged?.()
      setMsg(editTutorId ? "✅ টিউটর প্রোফাইল আপডেট হয়েছে" : "✅ নতুন টিউটর যুক্ত হয়েছে")
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি"))
    }
    setBusyId(null)
  }

  function resetPostForm() {
    setEditPostId(null)
    setEditPostUserId(null)
    setPPosterName("")
    setPPosterDept("")
    setPPosterSession("")
    setPTitle("")
    setPStream("Science")
    setPSubjects([])
    setPCustomSubjects("")
    setPClass("Class 9")
    setPSalary("")
    setPDays("")
    setPLocation("")
    setPPhone("")
    setPDetails("")
    setPStatus("approved")
    setPAdminNote("")
  }

  function openNewPost() {
    resetPostForm()
    setPostFormOpen(true)
  }

  function openEditPost(p: TuitionPost) {
    setEditPostId(p.id)
    setEditPostUserId(p.user_id)
    setPPosterName(p.poster_name || "")
    setPPosterDept(p.poster_department || "")
    setPPosterSession(p.poster_session || "")
    setPTitle(p.title || "")
    setPStream(p.stream || "Science")
    const known = (p.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s))
    const extra = (p.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s))
    setPSubjects(known)
    setPCustomSubjects(extra.join(", "))
    setPClass(p.target_class || "Class 9")
    setPSalary(p.salary_offer || "")
    setPDays(p.days_per_week || "")
    setPLocation(p.location || "")
    setPPhone(p.contact_phone || "")
    setPDetails(p.details || "")
    setPStatus(p.status || "approved")
    setPAdminNote(p.admin_note || "")
    setPostFormOpen(true)
  }

  async function savePostForm(e: React.FormEvent) {
    e.preventDefault()
    if (!pTitle.trim() || !pPhone.trim() || !pSalary.trim()) {
      setMsg("❌ শিরোনাম, বেতন ও মোবাইল নম্বর লিখুন")
      return
    }
    const extraSubs = pCustomSubjects
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...pSubjects, ...extraSubs]))

    setBusyId("form-post")
    setMsg("")
    try {
      await adminSaveTuitionPost(token, editPostId, {
        user_id: editPostUserId,
        poster_name: pPosterName.trim() || "অ্যাডমিন / শিক্ষার্থী",
        poster_department: pPosterDept.trim() || null,
        poster_session: pPosterSession.trim() || null,
        title: pTitle.trim(),
        stream: pStream || null,
        subjects: combinedSubjects,
        target_class: pClass,
        salary_offer: pSalary.trim(),
        days_per_week: pDays.trim() || null,
        location: pLocation.trim() || null,
        contact_phone: pPhone.trim(),
        details: pDetails.trim() || null,
        status: pStatus,
        admin_note: pAdminNote.trim() || null,
      })
      setPostFormOpen(false)
      resetPostForm()
      await loadAll()
      await onChanged?.()
      setMsg(editPostId ? "✅ টিউশন পোস্ট আপডেট হয়েছে" : "✅ নতুন টিউশন পোস্ট যুক্ত হয়েছে")
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি"))
    }
    setBusyId(null)
  }

  async function handleTutorStatus(t: TutorProfile, next: TuitionStatus) {
    const note =
      next === "rejected"
        ? window.prompt("বাতিল/স্থগিত করার কারণ লিখুন (ঐচ্ছিক):", t.admin_note || "") ?? undefined
        : null
    setBusyId(t.id)
    setMsg("")
    try {
      await adminSetTutorStatus(token, t.id, next, note)
      setTutors((prev) =>
        prev.map((x) => (x.id === t.id ? { ...x, status: next, admin_note: note ?? null } : x))
      )
      await onChanged?.()
      setMsg(
        next === "approved"
          ? `✅ ${t.full_name}-এর টিউটর প্রোফাইল অনুমোদিত হয়েছে`
          : `✅ ${t.full_name}-এর টিউটর প্রোফাইল বাতিল/স্থগিত করা হয়েছে`
      )
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "আপডেট করা যায়নি"))
    }
    setBusyId(null)
  }

  async function handlePostStatus(p: TuitionPost, next: TuitionStatus) {
    const note =
      next === "rejected"
        ? window.prompt("বাতিল/স্থগিত করার কারণ লিখুন (ঐচ্ছিক):", p.admin_note || "") ?? undefined
        : null
    setBusyId(p.id)
    setMsg("")
    try {
      await adminSetTuitionPostStatus(token, p.id, next, note)
      setPosts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, status: next, admin_note: note ?? null } : x))
      )
      await onChanged?.()
      setMsg(
        next === "approved"
          ? `✅ "${p.title}" অনুমোদিত হয়েছে`
          : `✅ "${p.title}" বাতিল/স্থগিত করা হয়েছে`
      )
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "আপডেট করা যায়নি"))
    }
    setBusyId(null)
  }

  async function handleBanAccount(userId: string, name: string, currentlyApproved: boolean) {
    if (userId === currentAdminId) return
    const nextApproved = !currentlyApproved
    const ask = nextApproved
      ? `"${name}"-এর অ্যাকাউন্টের ব্যান/স্থগিতাদেশ তুলে সক্রিয় করতে চান?`
      : `"${name}"-কে ব্যান/স্থগিত করতে চান? (তার সব টিউটর ও টিউশন পোস্ট সাথে সাথে ওয়েবসাইট থেকে হাইড হয়ে যাবে এবং তিনি আর পোস্ট করতে পারবেন না)`
    if (!confirm(ask)) return

    setBusyId(userId)
    setMsg("")
    try {
      await setProfileApproved(token, userId, nextApproved)
      setProfilesMap((prev) =>
        prev[userId] ? { ...prev, [userId]: { ...prev[userId], approved: nextApproved } } : prev
      )
      await onChanged?.()
      setMsg(
        nextApproved
          ? `✅ ${name}-এর অ্যাকাউন্ট সক্রিয় করা হয়েছে`
          : `✅ ${name}-এর অ্যাকাউন্ট ব্যান/স্থগিত করা হয়েছে`
      )
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "অপারেশন ব্যর্থ হয়েছে"))
    }
    setBusyId(null)
  }

  async function handleDeleteAccount(userId: string, name: string) {
    if (userId === currentAdminId) return
    if (
      !confirm(
        `"${name}"-এর স্থায়ী অ্যাকাউন্ট ও তার সমস্ত টিউটর/টিউশন পোস্ট সম্পূর্ণ ডিলিট করতে চান? (এটি ফিরিয়ে আনা যাবে না)`
      )
    ) {
      return
    }
    setBusyId(userId)
    setMsg("")
    try {
      await removeReporter(token, userId)
      await loadAll()
      await onChanged?.()
      setMsg(`✅ ${name}-এর অ্যাকাউন্ট ও সংশ্লিষ্ট পোস্ট ডিলিট করা হয়েছে`)
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "ডিলিট করা যায়নি"))
    }
    setBusyId(null)
  }

  return (
    <div className="space-y-4">
      {/* হেডার */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <GraduationCap className="size-5 text-emerald-700" />
              <span>টিউটর ও টিউশন ম্যানেজার (সম্পূর্ণ অ্যাডমিন কন্ট্রোল)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              শিক্ষার্থীদের টিউটর অ্যাকাউন্ট ও টিউশন পোস্ট Approve, Edit, Add, Delete এবং অ্যাকাউন্ট Ban বা Delete করুন।
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/tuition"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-100"
            >
              <span>লাইভ পেজ</span>
              <ExternalLink className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>রিফ্রেশ</span>
            </button>
          </div>
        </div>

        {/* সাব-ট্যাব */}
        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setSubTab("tutors")}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition ${
              subTab === "tutors"
                ? "bg-slate-900 text-white border-slate-900 shadow"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Users className="size-4" />
            <span>টিউটর তালিকা ({tutors.length})</span>
            {pendingTutorsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                {pendingTutorsCount} পেন্ডিং
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab("posts")}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition ${
              subTab === "posts"
                ? "bg-slate-900 text-white border-slate-900 shadow"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Briefcase className="size-4" />
            <span>টিউশন বিজ্ঞপ্তি ({posts.length})</span>
            {pendingPostsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                {pendingPostsCount} পেন্ডিং
              </span>
            )}
          </button>
        </div>

        {/* সার্চ, ফিল্টার ও অ্যাড বাটন */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-cyan-600"
              placeholder="নাম, বিভাগ, সেশন, সাবজেক্ট, ক্লাস বা ফোন দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {(
              [
                { k: "all", t: "সব" },
                { k: "pending", t: "অপেক্ষমান" },
                { k: "approved", t: "অনুমোদিত" },
                { k: "rejected", t: "বাতিল" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setStatusFilter(f.k)}
                className={`px-3 py-2 rounded-xl border cursor-pointer ${
                  statusFilter === f.k
                    ? "bg-cyan-700 text-white border-cyan-700"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {f.t}
              </button>
            ))}

            <button
              type="button"
              onClick={() => (subTab === "tutors" ? openNewTutor() : openNewPost())}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>{subTab === "tutors" ? "নতুন টিউটর যোগ" : "নতুন টিউশন যোগ"}</span>
            </button>
          </div>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold text-center ${
            msg.startsWith("✅")
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {msg}
        </div>
      )}

      {/* অ্যাড/এডিট টিউটর ফর্ম */}
      {tutorFormOpen && (
        <form
          onSubmit={saveTutorForm}
          className="bg-white rounded-2xl shadow border-2 border-emerald-300 p-4 sm:p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm text-slate-900">
              {editTutorId ? "✏️ টিউটর তথ্য এডিট করুন" : "➕ অ্যাডমিন থেকে নতুন টিউটর যোগ করুন"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setTutorFormOpen(false)
                resetTutorForm()
              }}
              className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(avatarPreview || fAvatar) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarPreview || fAvatar || ""}
                alt=""
                className="size-14 rounded-2xl object-cover border"
              />
            )}
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3 py-1.5 font-bold cursor-pointer">
              <Camera className="size-3.5" />
              <span>{avatarPreview || fAvatar ? "ছবি বদলান" : "ছবি যোগ করুন"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  setFAvatarFile(e.target.files?.[0] || null)
                  e.target.value = ""
                }}
              />
            </label>
            {(avatarPreview || fAvatar) && (
              <button
                type="button"
                onClick={() => {
                  setFAvatar(null)
                  setFAvatarFile(null)
                }}
                className="text-rose-600 font-bold hover:underline cursor-pointer"
              >
                ছবি সরান
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input className={inp} placeholder="পূর্ণ নাম *" value={fName} onChange={(e) => setFName(e.target.value)} />
            <input className={inp} placeholder="ডিপার্টমেন্ট *" value={fDept} onChange={(e) => setFDept(e.target.value)} />
            <input className={inp} placeholder="সেশন / ব্যাচ" value={fSession} onChange={(e) => setFSession(e.target.value)} />
            <input className={inp} placeholder="স্টুডেন্ট আইডি" value={fStudentId} onChange={(e) => setFStudentId(e.target.value)} />
            <input className={inp} placeholder="মোবাইল নম্বর *" value={fPhone} onChange={(e) => setFPhone(e.target.value)} />
            <input className={inp} placeholder="ইমেইল" value={fEmail} onChange={(e) => setFEmail(e.target.value)} />
            <input className={inp} placeholder="প্রত্যাশিত স্যালারি" value={fExpectedSalary} onChange={(e) => setFExpectedSalary(e.target.value)} />
            <input className={inp} placeholder="বর্তমান স্যালারি" value={fCurrentSalary} onChange={(e) => setFCurrentSalary(e.target.value)} />
            <input className={inp} placeholder="পড়ানোর এলাকা" value={fArea} onChange={(e) => setFArea(e.target.value)} />
          </div>

          <div className="space-y-1">
            <p className="font-bold text-slate-700">বিভাগ/স্ট্রিম:</p>
            <div className="flex flex-wrap gap-1.5">
              {TUITION_STREAMS.map((st) => {
                const active = fStreams.includes(st)
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setFStreams((prev) =>
                        prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                      )
                    }
                    className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                      active ? "bg-cyan-700 text-white border-cyan-700" : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {STREAM_LABELS_BN[st] || st}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="font-bold text-slate-700">সাবজেক্টসমূহ:</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_TUITION_SUBJECTS.map((sub) => {
                const active = fSubjects.includes(sub)
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() =>
                      setFSubjects((prev) =>
                        prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                      )
                    }
                    className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${
                      active ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {sub}
                  </button>
                )
              })}
            </div>
            <input
              className={inp}
              placeholder="অতিরিক্ত সাবজেক্ট (কমা দিয়ে)"
              value={fCustomSubjects}
              onChange={(e) => setFCustomSubjects(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <p className="font-bold text-slate-700">ক্লাসসমূহ:</p>
            <div className="flex flex-wrap gap-1.5">
              {TUITION_CLASSES.map((cls) => {
                const active = fClasses.includes(cls)
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() =>
                      setFClasses((prev) =>
                        prev.includes(cls) ? prev.filter((x) => x !== cls) : [...prev, cls]
                      )
                    }
                    className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                      active ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {cls}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input className={inp} placeholder="অভিজ্ঞতা" value={fExperience} onChange={(e) => setFExperience(e.target.value)} />
            <select className={inp} value={fStatus} onChange={(e) => setFStatus(e.target.value as TuitionStatus)}>
              <option value="approved">অনুমোদিত (Approved)</option>
              <option value="pending">অপেক্ষমান (Pending)</option>
              <option value="rejected">বাতিল (Rejected)</option>
            </select>
            <label className="flex items-center gap-2 border border-slate-300 rounded-xl px-3 py-2 cursor-pointer font-bold">
              <input type="checkbox" checked={fAvailable} onChange={(e) => setFAvailable(e.target.checked)} />
              <span>টিউশন নিতে আগ্রহী</span>
            </label>
          </div>

          <textarea className={inp} rows={2} placeholder="পরিচিতি / বায়ো" value={fBio} onChange={(e) => setFBio(e.target.value)} />
          <input className={inp} placeholder="অ্যাডমিন নোট (ঐচ্ছিক)" value={fAdminNote} onChange={(e) => setFAdminNote(e.target.value)} />

          <button
            type="submit"
            disabled={busyId === "form-tutor"}
            className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 font-bold cursor-pointer disabled:opacity-50"
          >
            {busyId === "form-tutor" ? "সেভ হচ্ছে..." : "✓ সেভ করুন"}
          </button>
        </form>
      )}

      {/* অ্যাড/এডিট টিউশন পোস্ট ফর্ম */}
      {postFormOpen && (
        <form
          onSubmit={savePostForm}
          className="bg-white rounded-2xl shadow border-2 border-cyan-300 p-4 sm:p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm text-slate-900">
              {editPostId ? "✏️ টিউশন বিজ্ঞপ্তি এডিট করুন" : "➕ নতুন টিউশন বিজ্ঞপ্তি যোগ করুন"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setPostFormOpen(false)
                resetPostForm()
              }}
              className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <input className={inp} placeholder="শিরোনাম *" value={pTitle} onChange={(e) => setPTitle(e.target.value)} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input className={inp} placeholder="পোস্টদাতার নাম" value={pPosterName} onChange={(e) => setPPosterName(e.target.value)} />
            <input className={inp} placeholder="বিভাগ" value={pPosterDept} onChange={(e) => setPPosterDept(e.target.value)} />
            <input className={inp} placeholder="সেশন" value={pPosterSession} onChange={(e) => setPPosterSession(e.target.value)} />
            <select className={inp} value={pClass} onChange={(e) => setPClass(e.target.value)}>
              {TUITION_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select className={inp} value={pStream} onChange={(e) => setPStream(e.target.value)}>
              {TUITION_STREAMS.map((s) => (
                <option key={s} value={s}>{STREAM_LABELS_BN[s] || s}</option>
              ))}
            </select>
            <input className={inp} placeholder="বেতন / সম্মানী *" value={pSalary} onChange={(e) => setPSalary(e.target.value)} />
            <input className={inp} placeholder="সপ্তাহে দিন" value={pDays} onChange={(e) => setPDays(e.target.value)} />
            <input className={inp} placeholder="লোকেশন" value={pLocation} onChange={(e) => setPLocation(e.target.value)} />
            <input className={inp} placeholder="যোগাযোগের নম্বর *" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
          </div>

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
                  className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${
                    active ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {sub}
                </button>
              )
            })}
          </div>
          <input className={inp} placeholder="অতিরিক্ত সাবজেক্ট (কমা দিয়ে)" value={pCustomSubjects} onChange={(e) => setPCustomSubjects(e.target.value)} />

          <select className={inp} value={pStatus} onChange={(e) => setPStatus(e.target.value as TuitionStatus)}>
            <option value="approved">অনুমোদিত (Approved)</option>
            <option value="pending">অপেক্ষমান (Pending)</option>
            <option value="rejected">বাতিল (Rejected)</option>
          </select>
          <textarea className={inp} rows={2} placeholder="বিস্তারিত" value={pDetails} onChange={(e) => setPDetails(e.target.value)} />
          <input className={inp} placeholder="অ্যাডমিন নোট (ঐচ্ছিক)" value={pAdminNote} onChange={(e) => setPAdminNote(e.target.value)} />

          <button
            type="submit"
            disabled={busyId === "form-post"}
            className="w-full rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white py-2.5 font-bold cursor-pointer disabled:opacity-50"
          >
            {busyId === "form-post" ? "সেভ হচ্ছে..." : "✓ সেভ করুন"}
          </button>
        </form>
      )}

      {/* টিউটর তালিকা */}
      {subTab === "tutors" && (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
              লোড হচ্ছে...
            </div>
          ) : filteredTutors.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
              কোনো টিউটর প্রোফাইল পাওয়া যায়নি।
            </div>
          ) : (
            filteredTutors.map((t) => {
              const linkedProfile = t.user_id ? profilesMap[t.user_id] : null
              const accountApproved = linkedProfile ? linkedProfile.approved : true
              const isSelfOrAdmin = Boolean(
                t.user_id && (t.user_id === currentAdminId || linkedProfile?.role === "admin")
              )

              return (
                <div
                  key={t.id}
                  className={`bg-white rounded-2xl border p-4 space-y-3 text-xs shadow-xs ${
                    t.status === "pending"
                      ? "border-amber-300 bg-amber-50/30"
                      : t.status === "rejected"
                        ? "border-rose-200 bg-rose-50/20"
                        : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {t.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.avatar_url}
                          alt=""
                          className="size-14 rounded-2xl object-cover object-top border shrink-0 bg-slate-100"
                        />
                      ) : (
                        <div className="size-14 rounded-2xl bg-cyan-700 text-white font-bold text-lg flex items-center justify-center shrink-0">
                          {(t.full_name || "T").charAt(0)}
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900">{t.full_name}</span>
                          <span
                            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              t.status === "approved"
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : t.status === "rejected"
                                  ? "bg-rose-100 text-rose-800 border-rose-200"
                                  : "bg-amber-100 text-amber-800 border-amber-300"
                            }`}
                          >
                            {t.status === "approved" ? (
                              <>
                                <CheckCircle2 className="size-3" /> অনুমোদিত
                              </>
                            ) : t.status === "rejected" ? (
                              <>
                                <XCircle className="size-3" /> বাতিল
                              </>
                            ) : (
                              <>
                                <Clock className="size-3" /> অপেক্ষমান
                              </>
                            )}
                          </span>

                          {linkedProfile && !linkedProfile.approved && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-rose-700 text-white text-[10px] font-bold">
                              <ShieldAlert className="size-3" /> অ্যাকাউন্ট ব্যানড/স্থগিত
                            </span>
                          )}
                        </div>

                        <p className="text-slate-600">
                          বিভাগ: <b>{t.department}</b> · সেশন: <b>{t.session_batch}</b>
                          {t.student_id ? ` · আইডি: ${t.student_id}` : ""}
                        </p>
                        <div className="flex flex-wrap gap-3 text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="size-3 text-emerald-700" /> {t.phone}
                          </span>
                          {t.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="size-3 text-cyan-700" /> {t.email}
                            </span>
                          )}
                          {t.preferred_area && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3 text-rose-600" /> {t.preferred_area}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {t.user_id && (
                      <Link
                        href={`/u/${t.user_id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-cyan-700"
                      >
                        <span>স্টুডেন্ট প্রোফাইল</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                    <div>
                      <span className="font-bold text-slate-700">বিষয়সমূহ:</span>{" "}
                      <span>{t.subjects.join(", ") || "—"}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">ক্লাস:</span>{" "}
                      <span>{t.classes.join(", ") || "—"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Wallet className="size-3.5 text-emerald-700" />
                      <span>প্রত্যাশিত স্যালারি: <b>{t.expected_salary}</b></span>
                    </div>
                    <div>
                      <span>বর্তমান স্যালারি: <b>{t.current_salary || "উল্লেখ নেই"}</b></span>
                    </div>
                    {(t.experience || t.bio) && (
                      <p className="sm:col-span-2 text-slate-600 border-t border-slate-200 pt-1.5">
                        {t.experience ? `অভিজ্ঞতা: ${t.experience} · ` : ""}
                        {t.bio || ""}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 font-bold">
                    {t.status !== "approved" && (
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => handleTutorStatus(t, "approved")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" /> অনুমোদন দিন
                      </button>
                    )}

                    {t.status !== "rejected" && (
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => handleTutorStatus(t, "rejected")}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 cursor-pointer"
                      >
                        <XCircle className="size-3.5" /> স্থগিত / বাতিল
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditTutor(t)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 cursor-pointer"
                    >
                      <Pencil className="size-3.5" /> এডিট
                    </button>

                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={async () => {
                        if (!confirm(`"${t.full_name}"-এর টিউটর পোস্টটি মুছে ফেলবেন?`)) return
                        setBusyId(t.id)
                        try {
                          await adminDeleteTutor(token, t.id)
                          setTutors((prev) => prev.filter((x) => x.id !== t.id))
                          await onChanged?.()
                          setMsg("✅ টিউটর পোস্ট ডিলিট করা হয়েছে")
                        } catch (err) {
                          setMsg("❌ " + (err instanceof Error ? err.message : "ডিলিট হয়নি"))
                        }
                        setBusyId(null)
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" /> পোস্ট ডিলিট
                    </button>

                    {t.user_id && !isSelfOrAdmin && (
                      <div className="ml-auto flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === t.user_id}
                          onClick={() => handleBanAccount(t.user_id!, t.full_name, accountApproved)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 cursor-pointer ${
                            accountApproved
                              ? "bg-orange-100 text-orange-800 hover:bg-orange-200"
                              : "bg-emerald-700 text-white hover:bg-emerald-800"
                          }`}
                        >
                          {accountApproved ? (
                            <>
                              <Ban className="size-3.5" /> অ্যাকাউন্ট ব্যান
                            </>
                          ) : (
                            <>
                              <UserCheck className="size-3.5" /> আনব্যান করুন
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === t.user_id}
                          onClick={() => handleDeleteAccount(t.user_id!, t.full_name)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white px-2.5 py-1.5 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" /> অ্যাকাউন্ট ডিলিট
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* টিউশন বিজ্ঞপ্তি তালিকা */}
      {subTab === "posts" && (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
              লোড হচ্ছে...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
              কোনো টিউশন বিজ্ঞপ্তি পাওয়া যায়নি।
            </div>
          ) : (
            filteredPosts.map((p) => {
              const linkedProfile = p.user_id ? profilesMap[p.user_id] : null
              const accountApproved = linkedProfile ? linkedProfile.approved : true
              const isSelfOrAdmin = Boolean(
                p.user_id && (p.user_id === currentAdminId || linkedProfile?.role === "admin")
              )

              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-4 space-y-2.5 text-xs shadow-xs ${
                    p.status === "pending"
                      ? "border-amber-300 bg-amber-50/30"
                      : p.status === "rejected"
                        ? "border-rose-200 bg-rose-50/20"
                        : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900">{p.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.status === "approved"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : p.status === "rejected"
                                ? "bg-rose-100 text-rose-800 border-rose-200"
                                : "bg-amber-100 text-amber-800 border-amber-300"
                          }`}
                        >
                          {p.status === "approved" ? "অনুমোদিত" : p.status === "rejected" ? "বাতিল" : "অপেক্ষমান"}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        পোস্টদাতা: <b>{p.poster_name}</b>
                        {p.poster_department ? ` (${p.poster_department})` : ""} · ক্লাস: <b>{p.target_class}</b> · বেতন: <b>{p.salary_offer}</b>
                      </p>
                      <p className="text-slate-600">
                        বিষয়: {(p.subjects || []).join(", ") || "—"} · লোকেশন: {p.location || "—"} · ফোন: <b>{p.contact_phone}</b>
                      </p>
                      {p.details && <p className="text-slate-700 pt-1">{p.details}</p>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 font-bold">
                    {p.status !== "approved" && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handlePostStatus(p, "approved")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" /> অনুমোদন দিন
                      </button>
                    )}

                    {p.status !== "rejected" && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handlePostStatus(p, "rejected")}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 cursor-pointer"
                      >
                        <XCircle className="size-3.5" /> স্থগিত / বাতিল
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditPost(p)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 cursor-pointer"
                    >
                      <Pencil className="size-3.5" /> এডিট
                    </button>

                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={async () => {
                        if (!confirm(`"${p.title}" পোস্টটি ডিলিট করতে চান?`)) return
                        setBusyId(p.id)
                        try {
                          await adminDeleteTuitionPost(token, p.id)
                          setPosts((prev) => prev.filter((x) => x.id !== p.id))
                          await onChanged?.()
                          setMsg("✅ টিউশন পোস্ট ডিলিট করা হয়েছে")
                        } catch (err) {
                          setMsg("❌ " + (err instanceof Error ? err.message : "ডিলিট হয়নি"))
                        }
                        setBusyId(null)
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" /> ডিলিট
                    </button>

                    {p.user_id && !isSelfOrAdmin && (
                      <div className="ml-auto flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === p.user_id}
                          onClick={() => handleBanAccount(p.user_id!, p.poster_name, accountApproved)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 cursor-pointer ${
                            accountApproved
                              ? "bg-orange-100 text-orange-800 hover:bg-orange-200"
                              : "bg-emerald-700 text-white hover:bg-emerald-800"
                          }`}
                        >
                          {accountApproved ? "অ্যাকাউন্ট ব্যান" : "আনব্যান করুন"}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === p.user_id}
                          onClick={() => handleDeleteAccount(p.user_id!, p.poster_name)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white px-2.5 py-1.5 cursor-pointer"
                        >
                          অ্যাকাউন্ট ডিলিট
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
