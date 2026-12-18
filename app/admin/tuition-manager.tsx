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
  Mail,
  MapPin,
  MessageSquare,
  Newspaper,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Star,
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
  PREFERRED_TIMES,
  STREAM_LABELS_BN,
  TUITION_CLASSES,
  TUITION_DISTRICTS,
  TUITION_MEDIUMS,
  TUITION_STREAMS,
  TUTORING_STYLES,
  adminDeleteTuitionPost,
  adminDeleteTutor,
  adminDeleteTutorContact,
  adminDeleteTutorRequest,
  adminSaveTuitionPost,
  adminSaveTutor,
  adminSetTuitionPostStatus,
  adminSetTutorContactStatus,
  adminSetTutorRequestStatus,
  adminSetTutorStatus,
  adminToggleTuitionShowOnHome,
  adminToggleTutorFeatured,
  getAllTuitionPostsAdmin,
  getAllTutorContactsAdmin,
  getAllTutorRequestsAdmin,
  getAllTutorsAdmin,
  inferStreamsFromSubjects,
  type TuitionPost,
  type TuitionStatus,
  type TutorContact,
  type TutorProfile,
  type TutorRequest,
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
  const [subTab, setSubTab] = useState<"tutors" | "posts" | "requests" | "contacts">("tutors")
  const [statusFilter, setStatusFilter] = useState<"all" | TuitionStatus>("all")
  const [search, setSearch] = useState("")

  const [tutors, setTutors] = useState<TutorProfile[]>([])
  const [posts, setPosts] = useState<TuitionPost[]>([])
  const [requests, setRequests] = useState<TutorRequest[]>([])
  const [contacts, setContacts] = useState<TutorContact[]>([])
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
  const [fGender, setFGender] = useState("Male")
  const [fUniv, setFUniv] = useState("MBSTU")
  const [fIsMbstu, setFIsMbstu] = useState(true)
  const [fIsFeatured, setFIsFeatured] = useState(false)
  const [fDistrict, setFDistrict] = useState("Tangail")
  const [fMediums, setFMediums] = useState<string[]>(["Bangla Medium"])
  const [fStyles, setFStyles] = useState<string[]>(["Private"])
  const [fTimes, setFTimes] = useState<string[]>([])
  const [fDays, setFDays] = useState("3 Days/Week")
  const [fStreams, setFStreams] = useState<string[]>(["Science"])
  const [fSubjects, setFSubjects] = useState<string[]>([])
  const [fCustomSubjects, setFCustomSubjects] = useState("")
  const [fClasses, setFClasses] = useState<string[]>([])
  const [fExpectedSalary, setFExpectedSalary] = useState("")
  const [fCurrentSalary, setFCurrentSalary] = useState("")
  const [fArea, setFArea] = useState("")
  const [fExperience, setFExperience] = useState("")
  const [fHsc, setFHsc] = useState("")
  const [fSsc, setFSsc] = useState("")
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
  const [pMedium, setPMedium] = useState("Bangla Medium")
  const [pType, setPType] = useState("Home Tutoring")
  const [pGender, setPGender] = useState("Any")
  const [pStream, setPStream] = useState("Science")
  const [pSubjects, setPSubjects] = useState<string[]>([])
  const [pCustomSubjects, setPCustomSubjects] = useState("")
  const [pClass, setPClass] = useState("Class 9")
  const [pSalary, setPSalary] = useState("")
  const [pDays, setPDays] = useState("3 Days/Week")
  const [pDuration, setPDuration] = useState("1.5 Hours")
  const [pDistrict, setPDistrict] = useState("Tangail")
  const [pLocation, setPLocation] = useState("")
  const [pPhone, setPPhone] = useState("")
  const [pDetails, setPDetails] = useState("")
  const [pMbstuOnly, setPMbstuOnly] = useState(true)
  const [pShowOnHome, setPShowOnHome] = useState(false)
  const [pHomeImage, setPHomeImage] = useState<string | null>(null)
  const [pHomeImageFile, setPHomeImageFile] = useState<File | null>(null)
  const [pStatus, setPStatus] = useState<TuitionStatus>("approved")
  const [pAdminNote, setPAdminNote] = useState("")

  const avatarPreview = useMemo(
    () => (fAvatarFile ? URL.createObjectURL(fAvatarFile) : null),
    [fAvatarFile]
  )
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview) }, [avatarPreview])

  const homeImgPreview = useMemo(
    () => (pHomeImageFile ? URL.createObjectURL(pHomeImageFile) : null),
    [pHomeImageFile]
  )
  useEffect(() => () => { if (homeImgPreview) URL.revokeObjectURL(homeImgPreview) }, [homeImgPreview])

  async function loadAll() {
    setLoading(true)
    try {
      const [tRows, pRows, rRows, cRows, profRows] = await Promise.all([
        getAllTutorsAdmin(token),
        getAllTuitionPostsAdmin(token),
        getAllTutorRequestsAdmin(token),
        getAllTutorContactsAdmin(token),
        getAllProfilesAdmin(token),
      ])
      setTutors(tRows)
      setPosts(pRows)
      setRequests(rRows)
      setContacts(cRows)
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

  const pendingTutorsCount = tutors.filter((t) => t.status === "pending").length
  const pendingPostsCount = posts.filter((p) => p.status === "pending").length
  const pendingRequestsCount = requests.filter((r) => r.status === "pending").length
  const pendingContactsCount = contacts.filter((c) => c.status === "pending").length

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
    setFGender("Male")
    setFUniv("MBSTU")
    setFIsMbstu(true)
    setFIsFeatured(false)
    setFDistrict("Tangail")
    setFMediums(["Bangla Medium"])
    setFStyles(["Private"])
    setFTimes([])
    setFDays("3 Days/Week")
    setFStreams(["Science"])
    setFSubjects([])
    setFCustomSubjects("")
    setFClasses([])
    setFExpectedSalary("")
    setFCurrentSalary("")
    setFArea("")
    setFExperience("")
    setFHsc("")
    setFSsc("")
    setFBio("")
    setFAvailable(true)
    setFStatus("approved")
    setFAdminNote("")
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
    setFGender(t.gender || "Male")
    setFUniv(t.university_name || "MBSTU")
    setFIsMbstu(t.is_mbstu_student !== false)
    setFIsFeatured(Boolean(t.is_featured))
    setFDistrict(t.district || "Tangail")
    setFMediums(t.mediums?.length ? t.mediums : ["Bangla Medium"])
    setFStyles(t.tutoring_styles?.length ? t.tutoring_styles : ["Private"])
    setFTimes(t.preferred_times || [])
    setFDays(t.days_per_week || "3 Days/Week")
    setFStreams(t.streams?.length ? t.streams : ["Science"])
    setFSubjects((t.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s)))
    setFCustomSubjects((t.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s)).join(", "))
    setFClasses(t.classes || [])
    setFExpectedSalary(t.expected_salary || "")
    setFCurrentSalary(t.current_salary || "")
    setFArea(t.preferred_area || "")
    setFExperience(t.experience || "")
    setFHsc(t.education_hsc || "")
    setFSsc(t.education_ssc || "")
    setFBio(t.bio || "")
    setFAvailable(t.is_available !== false)
    setFStatus(t.status || "approved")
    setFAdminNote(t.admin_note || "")
    setPostFormOpen(false)
    setTutorFormOpen(true)
  }

  async function saveTutorForm(e: React.FormEvent) {
    e.preventDefault()
    if (!fName.trim() || !fDept.trim() || !fPhone.trim()) {
      setMsg("❌ নাম, বিভাগ ও মোবাইল নম্বর লিখুন")
      return
    }
    const extraSubs = fCustomSubjects.split(",").map((s) => s.trim()).filter(Boolean)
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
        gender: fGender,
        university_name: fUniv.trim() || "MBSTU",
        is_mbstu_student: fIsMbstu,
        is_featured: fIsFeatured,
        district: fDistrict,
        mediums: fMediums,
        tutoring_styles: fStyles,
        preferred_times: fTimes,
        days_per_week: fDays,
        streams: finalStreams,
        subjects: combinedSubjects,
        classes: fClasses,
        expected_salary: fExpectedSalary.trim() || "আলোচনা সাপেক্ষ",
        current_salary: fCurrentSalary.trim() || null,
        preferred_area: fArea.trim() || null,
        experience: fExperience.trim() || null,
        education_hsc: fHsc.trim() || null,
        education_ssc: fSsc.trim() || null,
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
    setPMedium("Bangla Medium")
    setPType("Home Tutoring")
    setPGender("Any")
    setPStream("Science")
    setPSubjects([])
    setPCustomSubjects("")
    setPClass("Class 9")
    setPSalary("")
    setPDays("3 Days/Week")
    setPDuration("1.5 Hours")
    setPDistrict("Tangail")
    setPLocation("")
    setPPhone("")
    setPDetails("")
    setPMbstuOnly(true)
    setPShowOnHome(false)
    setPHomeImage(null)
    setPHomeImageFile(null)
    setPStatus("approved")
    setPAdminNote("")
  }

  function openEditPost(p: TuitionPost) {
    setEditPostId(p.id)
    setEditPostUserId(p.user_id)
    setPPosterName(p.poster_name || "")
    setPPosterDept(p.poster_department || "")
    setPPosterSession(p.poster_session || "")
    setPTitle(p.title || "")
    setPMedium(p.medium || "Bangla Medium")
    setPType(p.tutoring_type || "Home Tutoring")
    setPGender(p.tutor_gender || "Any")
    setPStream(p.stream || "Science")
    setPSubjects((p.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s)))
    setPCustomSubjects((p.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s)).join(", "))
    setPClass(p.target_class || "Class 9")
    setPSalary(p.salary_offer || "")
    setPDays(p.days_per_week || "3 Days/Week")
    setPDuration(p.duration || "1.5 Hours")
    setPDistrict(p.district || "Tangail")
    setPLocation(p.location || "")
    setPPhone(p.contact_phone || "")
    setPDetails(p.details || "")
    setPMbstuOnly(Boolean(p.is_mbstu_only))
    setPShowOnHome(Boolean(p.show_on_home))
    setPHomeImage(p.home_image_url || null)
    setPHomeImageFile(null)
    setPStatus(p.status || "approved")
    setPAdminNote(p.admin_note || "")
    setTutorFormOpen(false)
    setPostFormOpen(true)
  }

  async function savePostForm(e: React.FormEvent) {
    e.preventDefault()
    if (!pTitle.trim() || !pPhone.trim() || !pSalary.trim()) {
      setMsg("❌ শিরোনাম, বেতন ও মোবাইল নম্বর লিখুন")
      return
    }
    const extraSubs = pCustomSubjects.split(",").map((s) => s.trim()).filter(Boolean)
    const combinedSubjects = Array.from(new Set([...pSubjects, ...extraSubs]))

    setBusyId("form-post")
    setMsg("")
    try {
      let homeImg = pHomeImage
      if (pHomeImageFile) {
        homeImg = await uploadImage(token, await shrink(pHomeImageFile))
      }
      await adminSaveTuitionPost(token, editPostId, {
        user_id: editPostUserId,
        poster_name: pPosterName.trim() || "অ্যাডমিন / শিক্ষার্থী",
        poster_department: pPosterDept.trim() || null,
        poster_session: pPosterSession.trim() || null,
        title: pTitle.trim(),
        medium: pMedium,
        tutoring_type: pType,
        tutor_gender: pGender,
        stream: pStream || null,
        subjects: combinedSubjects,
        target_class: pClass,
        salary_offer: pSalary.trim(),
        days_per_week: pDays.trim() || null,
        duration: pDuration.trim() || "1.5 Hours",
        district: pDistrict,
        location: pLocation.trim() || null,
        contact_phone: pPhone.trim(),
        details: pDetails.trim() || null,
        is_mbstu_only: pMbstuOnly,
        show_on_home: pShowOnHome,
        home_image_url: homeImg,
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

  async function convertRequestToJob(req: TutorRequest) {
    setBusyId(req.id)
    setMsg("")
    try {
      await adminSaveTuitionPost(token, null, {
        user_id: req.user_id,
        poster_name: req.student_name,
        title: `${req.area}-এ ${req.target_class} (${req.medium})-এর টিউশন`,
        medium: req.medium,
        tutoring_type: "Home Tutoring",
        tutor_gender: "Any",
        stream: inferStreamsFromSubjects(req.subjects || [])[0] || "Science",
        subjects: req.subjects || [],
        target_class: req.target_class,
        salary_offer: req.salary_offer || "আলোচনা সাপেক্ষ",
        days_per_week: "3 Days/Week",
        district: req.district,
        location: req.area,
        contact_phone: req.phone,
        details: req.details || null,
        is_mbstu_only: true,
        show_on_home: false,
        status: "approved",
      })
      await adminSetTutorRequestStatus(token, req.id, "approved")
      await loadAll()
      await onChanged?.()
      setMsg("✅ রিকোয়েস্টটি অনুমোদিত টিউশন জব হিসেবে পাবলিশ হয়েছে!")
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "পাবলিশ করা যায়নি"))
    }
    setBusyId(null)
  }

  async function handleBanAccount(userId: string, name: string, currentlyApproved: boolean) {
    if (userId === currentAdminId) return
    const nextApproved = !currentlyApproved
    if (!confirm(nextApproved ? `"${name}"-কে আনব্যান করতে চান?` : `"${name}"-কে ব্যান করতে চান?`)) return
    setBusyId(userId)
    try {
      await setProfileApproved(token, userId, nextApproved)
      setProfilesMap((prev) =>
        prev[userId] ? { ...prev, [userId]: { ...prev[userId], approved: nextApproved } } : prev
      )
      await onChanged?.()
      setMsg(nextApproved ? `✅ ${name} আনব্যান হয়েছে` : `✅ ${name} ব্যান/স্থগিত হয়েছে`)
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "ব্যর্থ হয়েছে"))
    }
    setBusyId(null)
  }

  async function handleDeleteAccount(userId: string, name: string) {
    if (userId === currentAdminId) return
    if (!confirm(`"${name}"-এর স্থায়ী অ্যাকাউন্ট ও সব পোস্ট সম্পূর্ণ ডিলিট করবেন?`)) return
    setBusyId(userId)
    try {
      await removeReporter(token, userId)
      await loadAll()
      await onChanged?.()
      setMsg(`✅ ${name}-এর অ্যাকাউন্ট ডিলিট হয়েছে`)
    } catch (err) {
      setMsg("❌ " + (err instanceof Error ? err.message : "ডিলিট হয়নি"))
    }
    setBusyId(null)
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-bold text-base text-slate-900">
              🎓 টিউটর ও টিউশন ম্যানেজার (সম্পূর্ণ অ্যাডমিন কন্ট্রোল)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              টিউটর, টিউশন জব, হোমপেজ নিউজ পাবলিশ, রিকোয়েস্ট ও স্টুডেন্ট অ্যাকাউন্ট নিয়ন্ত্রণ করুন।
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/tuition"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800"
            >
              <span>লাইভ পেজ</span>
              <ExternalLink className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>রিফ্রেশ</span>
            </button>
          </div>
        </div>

        {/* ৪টি ম্যানেজমেন্ট সাব-ট্যাব */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setSubTab("tutors")
              setPostFormOpen(false)
            }}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === "tutors" ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Users className="size-3.5" />
            <span>টিউটর ({tutors.length})</span>
            {pendingTutorsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">{pendingTutorsCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab("posts")
              setTutorFormOpen(false)
            }}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === "posts" ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Briefcase className="size-3.5" />
            <span>টিউশন জব ({posts.length})</span>
            {pendingPostsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">{pendingPostsCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab("requests")
              setTutorFormOpen(false)
              setPostFormOpen(false)
            }}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === "requests" ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <Send className="size-3.5" />
            <span>রিকোয়েস্ট ({requests.length})</span>
            {pendingRequestsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">{pendingRequestsCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab("contacts")
              setTutorFormOpen(false)
              setPostFormOpen(false)
            }}
            className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === "contacts" ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <MessageSquare className="size-3.5" />
            <span>যোগাযোগ ({contacts.length})</span>
            {pendingContactsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">{pendingContactsCount}</span>
            )}
          </button>
        </div>

        {(subTab === "tutors" || subTab === "posts") && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs"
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
                    statusFilter === f.k ? "bg-cyan-700 text-white border-cyan-700" : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {f.t}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  if (subTab === "tutors") {
                    resetTutorForm()
                    setPostFormOpen(false)
                    setTutorFormOpen(true)
                  } else {
                    resetPostForm()
                    setTutorFormOpen(false)
                    setPostFormOpen(true)
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{subTab === "tutors" ? "নতুন টিউটর যোগ" : "নতুন টিউশন যোগ"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {msg && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold text-center ${
            msg.startsWith("✅") ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {msg}
        </div>
      )}

      {/* টিউটর অ্যাড/এডিট ফর্ম */}
      {tutorFormOpen && (
        <form onSubmit={saveTutorForm} className="bg-white rounded-2xl shadow border-2 border-emerald-300 p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm">{editTutorId ? "✏️ টিউটর এডিট" : "➕ নতুন টিউটর যোগ"}</h3>
            <button type="button" onClick={() => setTutorFormOpen(false)} className="cursor-pointer"><X className="size-4" /></button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(avatarPreview || fAvatar) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarPreview || fAvatar || ""} alt="" className="size-14 rounded-2xl object-cover border" />
            )}
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3 py-1.5 font-bold cursor-pointer">
              <Camera className="size-3.5" />
              <span>ছবি যোগ/বদলান</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { setFAvatarFile(e.target.files?.[0] || null); e.target.value = "" }} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input className={inp} placeholder="পূর্ণ নাম *" value={fName} onChange={(e) => setFName(e.target.value)} />
            <input className={inp} placeholder="ডিপার্টমেন্ট *" value={fDept} onChange={(e) => setFDept(e.target.value)} />
            <input className={inp} placeholder="সেশন / ব্যাচ" value={fSession} onChange={(e) => setFSession(e.target.value)} />
            <input className={inp} placeholder="স্টুডেন্ট আইডি" value={fStudentId} onChange={(e) => setFStudentId(e.target.value)} />
            <input className={inp} placeholder="মোবাইল নম্বর *" value={fPhone} onChange={(e) => setFPhone(e.target.value)} />
            <input className={inp} placeholder="ইমেইল" value={fEmail} onChange={(e) => setFEmail(e.target.value)} />
            <select className={inp} value={fGender} onChange={(e) => setFGender(e.target.value)}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
            <input className={inp} placeholder="বিশ্ববিদ্যালয় (MBSTU)" value={fUniv} onChange={(e) => setFUniv(e.target.value)} />
            <select className={inp} value={fDistrict} onChange={(e) => setFDistrict(e.target.value)}>
              {TUITION_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input className={inp} placeholder="প্রত্যাশিত স্যালারি" value={fExpectedSalary} onChange={(e) => setFExpectedSalary(e.target.value)} />
            <input className={inp} placeholder="বর্তমান স্যালারি" value={fCurrentSalary} onChange={(e) => setFCurrentSalary(e.target.value)} />
            <input className={inp} placeholder="পড়ানোর এলাকা" value={fArea} onChange={(e) => setFArea(e.target.value)} />
            <input className={inp} placeholder="অভিজ্ঞতা (2 Years)" value={fExperience} onChange={(e) => setFExperience(e.target.value)} />
            <input className={inp} placeholder="সপ্তাহে দিন (3 Days/Week)" value={fDays} onChange={(e) => setFDays(e.target.value)} />
            <select className={inp} value={fStatus} onChange={(e) => setFStatus(e.target.value as TuitionStatus)}>
              <option value="approved">অনুমোদিত</option>
              <option value="pending">অপেক্ষমান</option>
              <option value="rejected">বাতিল</option>
            </select>
            <input className={inp} placeholder="HSC (ঐচ্ছিক)" value={fHsc} onChange={(e) => setFHsc(e.target.value)} />
            <input className={inp} placeholder="SSC (ঐচ্ছিক)" value={fSsc} onChange={(e) => setFSsc(e.target.value)} />
          </div>

          <div className="flex flex-wrap gap-3 font-bold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={fIsMbstu} onChange={(e) => setFIsMbstu(e.target.checked)} />
              <span>🎓 MBSTU স্পেশাল শাখা</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={fIsFeatured} onChange={(e) => setFIsFeatured(e.target.checked)} />
              <span>⭐ Popular / Featured</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={fAvailable} onChange={(e) => setFAvailable(e.target.checked)} />
              <span>আগ্রহী</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TUITION_MEDIUMS.slice(0, 5).map((m) => (
              <button key={m} type="button" onClick={() => setFMediums((p) => p.includes(m) ? p.filter((x) => x !== m) : [...p, m])} className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${fMediums.includes(m) ? "bg-purple-700 text-white" : "bg-slate-50"}`}>{m}</button>
            ))}
            {TUTORING_STYLES.map((st) => (
              <button key={st} type="button" onClick={() => setFStyles((p) => p.includes(st) ? p.filter((x) => x !== st) : [...p, st])} className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${fStyles.includes(st) ? "bg-slate-900 text-white" : "bg-slate-50"}`}>{st}</button>
            ))}
            {PREFERRED_TIMES.map((tm) => (
              <button key={tm} type="button" onClick={() => setFTimes((p) => p.includes(tm) ? p.filter((x) => x !== tm) : [...p, tm])} className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${fTimes.includes(tm) ? "bg-cyan-700 text-white" : "bg-slate-50"}`}>{tm}</button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TUITION_STREAMS.map((st) => (
              <button key={st} type="button" onClick={() => setFStreams((p) => p.includes(st) ? p.filter((x) => x !== st) : [...p, st])} className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${fStreams.includes(st) ? "bg-cyan-700 text-white" : "bg-slate-50"}`}>{STREAM_LABELS_BN[st] || st}</button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ALL_TUITION_SUBJECTS.map((sub) => (
              <button key={sub} type="button" onClick={() => setFSubjects((p) => p.includes(sub) ? p.filter((x) => x !== sub) : [...p, sub])} className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${fSubjects.includes(sub) ? "bg-slate-900 text-white" : "bg-slate-50"}`}>{sub}</button>
            ))}
          </div>
          <input className={inp} placeholder="অতিরিক্ত সাবজেক্ট (কমা দিয়ে)" value={fCustomSubjects} onChange={(e) => setFCustomSubjects(e.target.value)} />

          <div className="flex flex-wrap gap-1.5">
            {TUITION_CLASSES.map((cls) => (
              <button key={cls} type="button" onClick={() => setFClasses((p) => p.includes(cls) ? p.filter((x) => x !== cls) : [...p, cls])} className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${fClasses.includes(cls) ? "bg-emerald-700 text-white" : "bg-slate-50"}`}>{cls}</button>
            ))}
          </div>

          <textarea className={inp} rows={2} placeholder="বায়ো" value={fBio} onChange={(e) => setFBio(e.target.value)} />
          <input className={inp} placeholder="অ্যাডমিন নোট" value={fAdminNote} onChange={(e) => setFAdminNote(e.target.value)} />

          <button type="submit" disabled={busyId === "form-tutor"} className="w-full rounded-xl bg-emerald-700 text-white py-2.5 font-bold cursor-pointer">
            {busyId === "form-tutor" ? "সেভ হচ্ছে..." : "✓ সেভ করুন"}
          </button>
        </form>
      )}

      {/* টিউশন পোস্ট অ্যাড/এডিট ফর্ম */}
      {postFormOpen && (
        <form onSubmit={savePostForm} className="bg-white rounded-2xl shadow border-2 border-cyan-300 p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-bold text-sm">{editPostId ? "✏️ টিউশন জব এডিট" : "➕ নতুন টিউশন জব যোগ"}</h3>
            <button type="button" onClick={() => setPostFormOpen(false)} className="cursor-pointer"><X className="size-4" /></button>
          </div>

          <input className={inp} placeholder="শিরোনাম *" value={pTitle} onChange={(e) => setPTitle(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input className={inp} placeholder="পোস্টদাতা" value={pPosterName} onChange={(e) => setPPosterName(e.target.value)} />
            <input className={inp} placeholder="বিভাগ" value={pPosterDept} onChange={(e) => setPPosterDept(e.target.value)} />
            <input className={inp} placeholder="সেশন" value={pPosterSession} onChange={(e) => setPPosterSession(e.target.value)} />
            <select className={inp} value={pClass} onChange={(e) => setPClass(e.target.value)}>
              {TUITION_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className={inp} value={pMedium} onChange={(e) => setPMedium(e.target.value)}>
              {TUITION_MEDIUMS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select className={inp} value={pType} onChange={(e) => setPType(e.target.value)}>
              <option value="Home Tutoring">Home Tutoring</option>
              <option value="Online Tutoring">Online Tutoring</option>
              <option value="Group Batch">Group Batch</option>
            </select>
            <select className={inp} value={pGender} onChange={(e) => setPGender(e.target.value)}>
              <option value="Any">Any Tutor</option>
              <option value="Male">Male Tutor</option>
              <option value="Female">Female Tutor</option>
            </select>
            <input className={inp} placeholder="বেতন *" value={pSalary} onChange={(e) => setPSalary(e.target.value)} />
            <input className={inp} placeholder="সপ্তাহে দিন" value={pDays} onChange={(e) => setPDays(e.target.value)} />
            <input className={inp} placeholder="সময়কাল" value={pDuration} onChange={(e) => setPDuration(e.target.value)} />
            <select className={inp} value={pDistrict} onChange={(e) => setPDistrict(e.target.value)}>
              {TUITION_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input className={inp} placeholder="এলাকা" value={pLocation} onChange={(e) => setPLocation(e.target.value)} />
            <input className={inp} placeholder="মোবাইল নম্বর *" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
            <select className={inp} value={pStatus} onChange={(e) => setPStatus(e.target.value as TuitionStatus)}>
              <option value="approved">অনুমোদিত</option>
              <option value="pending">অপেক্ষমান</option>
              <option value="rejected">বাতিল</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3 font-bold">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={pMbstuOnly} onChange={(e) => setPMbstuOnly(e.target.checked)} />
              <span>🎓 MBSTU অগ্রাধিকার</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-purple-700">
              <input type="checkbox" checked={pShowOnHome} onChange={(e) => setPShowOnHome(e.target.checked)} />
              <span>📰 হোমপেজে নিউজ আকারে প্রকাশ করুন</span>
            </label>
          </div>

          {pShowOnHome && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-purple-200 bg-purple-50/60 p-2.5">
              {(homeImgPreview || pHomeImage) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={homeImgPreview || pHomeImage || ""} alt="" className="h-12 w-20 object-cover rounded border" />
              )}
              <label className="inline-flex items-center gap-1 rounded-lg bg-purple-700 text-white px-3 py-1.5 font-bold cursor-pointer">
                <Camera className="size-3.5" />
                <span>হোমপেজ নিউজের ছবি (ঐচ্ছিক)</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { setPHomeImageFile(e.target.files?.[0] || null); e.target.value = "" }} />
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {ALL_TUITION_SUBJECTS.map((sub) => (
              <button key={sub} type="button" onClick={() => setPSubjects((p) => p.includes(sub) ? p.filter((x) => x !== sub) : [...p, sub])} className={`rounded-lg border px-2 py-1 font-bold cursor-pointer ${pSubjects.includes(sub) ? "bg-slate-900 text-white" : "bg-slate-50"}`}>{sub}</button>
            ))}
          </div>
          <input className={inp} placeholder="অতিরিক্ত সাবজেক্ট (কমা দিয়ে)" value={pCustomSubjects} onChange={(e) => setPCustomSubjects(e.target.value)} />
          <textarea className={inp} rows={2} placeholder="বিস্তারিত" value={pDetails} onChange={(e) => setPDetails(e.target.value)} />

          <button type="submit" disabled={busyId === "form-post"} className="w-full rounded-xl bg-cyan-700 text-white py-2.5 font-bold cursor-pointer">
            {busyId === "form-post" ? "সেভ হচ্ছে..." : "✓ সেভ করুন"}
          </button>
        </form>
      )}

      {/* ১. টিউটর তালিকা */}
      {subTab === "tutors" && (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs">লোড হচ্ছে...</div>
          ) : filteredTutors.length === 0 ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">কোনো টিউটর পাওয়া যায়নি।</div>
          ) : (
            filteredTutors.map((t) => {
              const linked = t.user_id ? profilesMap[t.user_id] : null
              const accApproved = linked ? linked.approved : true
              const isSelfOrAdmin = Boolean(t.user_id && (t.user_id === currentAdminId || linked?.role === "admin"))

              return (
                <div key={t.id} className={`bg-white rounded-2xl border p-4 space-y-2.5 text-xs ${t.status === "pending" ? "border-amber-300 bg-amber-50/20" : "border-slate-200"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      {t.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={t.avatar_url} alt="" className="size-12 rounded-full object-cover border shrink-0" />
                      ) : (
                        <div className="size-12 rounded-full bg-purple-700 text-white font-bold flex items-center justify-center shrink-0">{(t.full_name || "T").charAt(0)}</div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900">{t.full_name}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.status === "approved" ? "bg-emerald-100 text-emerald-800" : t.status === "rejected" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                            {t.status === "approved" ? "অনুমোদিত" : t.status === "rejected" ? "বাতিল" : "অপেক্ষমান"}
                          </span>
                          {t.is_featured && <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">⭐ Featured</span>}
                          {t.is_mbstu_student !== false && <span className="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-bold">🎓 MBSTU</span>}
                          {linked && !linked.approved && <span className="px-2 py-0.5 rounded-full bg-rose-700 text-white text-[10px] font-bold">ব্যানড</span>}
                        </div>
                        <p className="text-slate-600">বিভাগ: <b>{t.department}</b> · সেশন: <b>{t.session_batch}</b> · {t.phone}</p>
                        <p className="text-slate-500">বিষয়: {t.subjects.join(", ")} · ক্লাস: {t.classes.join(", ")} · প্রত্যাশিত: <b>{t.expected_salary}</b></p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 font-bold">
                    {t.status !== "approved" && (
                      <button type="button" onClick={() => adminSetTutorStatus(token, t.id, "approved").then(loadAll)} className="rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 cursor-pointer">✓ অনুমোদন</button>
                    )}
                    {t.status !== "rejected" && (
                      <button type="button" onClick={() => adminSetTutorStatus(token, t.id, "rejected").then(loadAll)} className="rounded-lg bg-amber-100 text-amber-800 px-2.5 py-1.5 cursor-pointer">✕ স্থগিত</button>
                    )}
                    <button
                      type="button"
                      onClick={() => adminToggleTutorFeatured(token, t.id, !t.is_featured).then(loadAll)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 cursor-pointer ${t.is_featured ? "bg-purple-700 text-white" : "bg-purple-50 text-purple-800 border border-purple-200"}`}
                    >
                      <Star className="size-3" /> {t.is_featured ? "Featured চালু" : "Featured করুন"}
                    </button>
                    <button type="button" onClick={() => openEditTutor(t)} className="rounded-lg bg-slate-100 text-slate-800 px-2.5 py-1.5 cursor-pointer">এডিট</button>
                    <button type="button" onClick={() => confirm("পোস্ট ডিলিট করবেন?") && adminDeleteTutor(token, t.id).then(loadAll)} className="rounded-lg bg-rose-50 text-rose-700 px-2.5 py-1.5 cursor-pointer">পোস্ট ডিলিট</button>

                    {t.user_id && !isSelfOrAdmin && (
                      <div className="ml-auto flex gap-1.5">
                        <button type="button" onClick={() => handleBanAccount(t.user_id!, t.full_name, accApproved)} className="rounded-lg bg-orange-100 text-orange-800 px-2.5 py-1.5 cursor-pointer">
                          {accApproved ? "অ্যাকাউন্ট ব্যান" : "আনব্যান"}
                        </button>
                        <button type="button" onClick={() => handleDeleteAccount(t.user_id!, t.full_name)} className="rounded-lg bg-rose-700 text-white px-2.5 py-1.5 cursor-pointer">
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

      {/* ২. টিউশন জব তালিকা (হোমপেজ নিউজ টগলসহ) */}
      {subTab === "posts" && (
        <div className="space-y-3">
          {filteredPosts.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-sm text-slate-900">{p.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "approved" ? "bg-emerald-100 text-emerald-800" : p.status === "rejected" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                      {p.status === "approved" ? "অনুমোদিত" : p.status === "rejected" ? "বাতিল" : "অপেক্ষমান"}
                    </span>
                    {p.show_on_home && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-700 text-white text-[10px] font-bold">
                        📰 হোমপেজ নিউজ চালু
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 mt-0.5">
                    {p.poster_name} · {p.target_class} · {p.salary_offer} · {p.location} · <b>{p.contact_phone}</b>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 font-bold">
                {p.status !== "approved" && (
                  <button type="button" onClick={() => adminSetTuitionPostStatus(token, p.id, "approved").then(loadAll)} className="rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 cursor-pointer">✓ অনুমোদন</button>
                )}
                {p.status !== "rejected" && (
                  <button type="button" onClick={() => adminSetTuitionPostStatus(token, p.id, "rejected").then(loadAll)} className="rounded-lg bg-amber-100 text-amber-800 px-2.5 py-1.5 cursor-pointer">✕ স্থগিত</button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    adminToggleTuitionShowOnHome(token, p.id, !p.show_on_home).then(() => {
                      setMsg(!p.show_on_home ? "✅ হোমপেজে নিউজ হিসেবে যুক্ত হয়েছে!" : "✅ হোমপেজ নিউজ থেকে সরানো হয়েছে")
                      return loadAll()
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 cursor-pointer ${
                    p.show_on_home ? "bg-purple-700 text-white" : "bg-purple-50 text-purple-800 border border-purple-200"
                  }`}
                >
                  <Newspaper className="size-3.5" />
                  <span>{p.show_on_home ? "হোমপেজ নিউজ থেকে সরান" : "হোমপেজে নিউজ হিসেবে দেখান"}</span>
                </button>
                <button type="button" onClick={() => openEditPost(p)} className="rounded-lg bg-slate-100 text-slate-800 px-2.5 py-1.5 cursor-pointer">এডিট</button>
                <button type="button" onClick={() => confirm("পোস্ট ডিলিট করবেন?") && adminDeleteTuitionPost(token, p.id).then(loadAll)} className="rounded-lg bg-rose-50 text-rose-700 px-2.5 py-1.5 cursor-pointer">ডিলিট</button>
              </div>
            </div>
          ))}
          {filteredPosts.length === 0 && <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">কোনো টিউশন পোস্ট নেই।</div>}
        </div>
      )}

      {/* ৩. টিউটর রিকোয়েস্ট */}
      {subTab === "requests" && (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-sm">{r.student_name} · <span className="text-emerald-700">{r.phone}</span></p>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px]">{r.status}</span>
              </div>
              <p className="text-slate-600">{r.target_class} ({r.medium}) · {r.area}, {r.district} {r.salary_offer ? `· বাজেট: ${r.salary_offer}` : ""}</p>
              {r.subjects?.length > 0 && <p>বিষয়: {r.subjects.join(", ")}</p>}
              {r.details && <p className="text-slate-700">{r.details}</p>}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 font-bold">
                <button type="button" disabled={busyId === r.id} onClick={() => convertRequestToJob(r)} className="rounded-lg bg-emerald-700 text-white px-3 py-1.5 cursor-pointer">
                  ✓ টিউশন জব হিসেবে পাবলিশ করুন
                </button>
                <button type="button" onClick={() => adminSetTutorRequestStatus(token, r.id, "rejected").then(loadAll)} className="rounded-lg bg-amber-100 text-amber-800 px-3 py-1.5 cursor-pointer">বাতিল</button>
                <button type="button" onClick={() => confirm("মুছে ফেলবেন?") && adminDeleteTutorRequest(token, r.id).then(loadAll)} className="rounded-lg bg-rose-50 text-rose-700 px-3 py-1.5 cursor-pointer">ডিলিট</button>
              </div>
            </div>
          ))}
          {requests.length === 0 && <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">কোনো টিউটর রিকোয়েস্ট নেই।</div>}
        </div>
      )}

      {/* ৪. টিউটর যোগাযোগ বার্তা */}
      {subTab === "contacts" && (
        <div className="space-y-3">
          {contacts.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-sm">প্রেরক: {c.sender_name} ({c.sender_phone}) → টিউটর: {c.tutor_name}</p>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px]">{c.status}</span>
              </div>
              {c.details && <p className="text-slate-700">{c.details}</p>}
              <div className="flex gap-2 pt-2 border-t border-slate-100 font-bold">
                <button type="button" onClick={() => adminSetTutorContactStatus(token, c.id, "contacted").then(loadAll)} className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 cursor-pointer">Contacted</button>
                <button type="button" onClick={() => adminDeleteTutorContact(token, c.id).then(loadAll)} className="rounded-lg bg-rose-50 text-rose-700 px-3 py-1.5 cursor-pointer">ডিলিট</button>
              </div>
            </div>
          ))}
          {contacts.length === 0 && <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">কোনো যোগাযোগ বার্তা নেই।</div>}
        </div>
      )}
    </div>
  )
}
