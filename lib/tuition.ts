import { SB_KEY, SB_URL } from "./sb"

export type TuitionStatus = "pending" | "approved" | "rejected"

export type TutorProfile = {
  id: string
  user_id: string | null
  full_name: string
  avatar_url: string | null
  department: string
  session_batch: string
  student_id: string | null
  phone: string
  email: string | null
  streams: string[]
  subjects: string[]
  classes: string[]
  expected_salary: string
  current_salary: string | null
  preferred_area: string | null
  experience: string | null
  bio: string | null
  is_available: boolean
  status: TuitionStatus
  admin_note: string | null
  tutor_code?: string | null
  gender?: string | null
  mediums?: string[]
  tutoring_styles?: string[]
  preferred_times?: string[]
  days_per_week?: string | null
  university_name?: string | null
  is_mbstu_student?: boolean | null
  is_featured?: boolean | null
  district?: string | null
  education_hsc?: string | null
  education_ssc?: string | null
  view_count?: number | null
  created_at: string
  updated_at: string
}

export type TutorInput = Omit<TutorProfile, "id" | "created_at" | "updated_at">

export type TuitionPost = {
  id: string
  user_id: string | null
  poster_name: string
  poster_avatar: string | null
  poster_department: string | null
  poster_session: string | null
  title: string
  stream: string | null
  subjects: string[]
  target_class: string
  salary_offer: string
  days_per_week: string | null
  location: string | null
  contact_phone: string
  details: string | null
  status: TuitionStatus
  admin_note: string | null
  job_code?: string | null
  medium?: string | null
  tutor_gender?: string | null
  tutoring_type?: string | null
  district?: string | null
  student_count?: string | null
  duration?: string | null
  show_on_home?: boolean | null
  home_image_url?: string | null
  is_mbstu_only?: boolean | null
  created_at: string
  updated_at: string
}

export type TuitionPostInput = Omit<TuitionPost, "id" | "created_at" | "updated_at">

export type TutorRequest = {
  id: string
  user_id: string | null
  student_name: string
  phone: string
  medium: string
  target_class: string
  district: string
  area: string
  subjects: string[]
  salary_offer: string | null
  details: string | null
  status: TuitionStatus
  created_at: string
}

export type TutorContact = {
  id: string
  tutor_id: string
  tutor_name: string
  sender_name: string
  sender_phone: string
  details: string | null
  status: "pending" | "contacted" | "closed"
  created_at: string
}

export const TUITION_STREAMS = [
  "Science",
  "Business Studies",
  "Humanities",
  "ICT & Tech",
  "English Version",
  "Admission",
  "All Subjects",
] as const

export const STREAM_LABELS_BN: Record<string, string> = {
  Science: "বিজ্ঞান (Science)",
  "Business Studies": "ব্যবসায় শিক্ষা (Business Studies)",
  Humanities: "মানবিক (Humanities)",
  "ICT & Tech": "আইসিটি ও প্রযুক্তি",
  "English Version": "ইংরেজি ভার্সন / মিডিয়াম",
  Admission: "ভর্তি প্রস্তুতি (Admission)",
  "All Subjects": "প্রাথমিক / সকল বিষয়",
}

export const SUBJECT_GROUPS: Array<{ stream: string; labelBn: string; subjects: string[] }> = [
  {
    stream: "Science",
    labelBn: "বিজ্ঞান (Science)",
    subjects: [
      "Physics",
      "Chemistry",
      "Higher Math",
      "General Math",
      "Biology",
      "General Science",
    ],
  },
  {
    stream: "ICT & Tech",
    labelBn: "আইসিটি ও সাধারণ",
    subjects: ["ICT", "English", "Bangla", "Statistics"],
  },
  {
    stream: "Business Studies",
    labelBn: "ব্যবসায় শিক্ষা (Business Studies)",
    subjects: ["Accounting", "Finance & Banking", "Business Studies", "Management"],
  },
  {
    stream: "Humanities",
    labelBn: "মানবিক ও অর্থনীতি",
    subjects: ["Economics", "Civics", "History", "Geography", "Sociology"],
  },
]

export const ALL_TUITION_SUBJECTS = Array.from(
  new Set(SUBJECT_GROUPS.flatMap((g) => g.subjects))
)

export const TUITION_CLASSES = [
  "Class 1-5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10 / SSC",
  "Class 11-12 / HSC",
  "Admission",
  "English Medium",
] as const

export const TUITION_MEDIUMS = [
  "Bangla Medium",
  "English Version",
  "English Medium",
  "Admission Test",
  "Madrasa Medium",
  "Language Learning",
  "Skill Development",
] as const

export const TUTORING_STYLES = ["Private", "Group", "Online"] as const

export const PREFERRED_TIMES = [
  "Morning",
  "Afternoon",
  "Evening",
  "After Magrib",
  "Night",
] as const

export const TUITION_DAYS_OPTIONS = ["1", "2", "3", "4", "5", "6", "7"] as const

export const TUITION_DISTRICTS = [
  "Tangail",
  "Dhaka",
  "Gazipur",
  "Mymensingh",
  "Chattogram",
  "Rajshahi",
  "Sylhet",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Online / Any",
] as const

export const TANGAIL_AREAS = [
  "সন্তোষ (MBSTU)",
  "কাগমারি",
  "আকুরটাকুর পাড়া",
  "পুরাতন বাসস্ট্যান্ড",
  "নতুন বাসস্ট্যান্ড",
  "নিরালার মোড়",
  "ভিক্টোরিয়া রোড",
  "কলেজপাড়া",
  "সাবালিয়া",
  "টাঙ্গাইল সদর",
  "অনলাইন",
] as const

export function inferStreamsFromSubjects(subjects: string[], currentStreams: string[] = []): string[] {
  const out = new Set(currentStreams)
  for (const grp of SUBJECT_GROUPS) {
    if (subjects.some((s) => grp.subjects.includes(s))) {
      out.add(grp.stream)
    }
  }
  return Array.from(out)
}

export function parseNumericSalary(val?: string | null): number {
  if (!val) return 0
  const en = val.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
  const matches = en.replace(/,/g, "").match(/\d+/g)
  if (!matches || matches.length === 0) return 0
  return parseInt(matches[0], 10) || 0
}

export function parseExperienceYears(val?: string | null): number {
  if (!val) return 0
  const en = val.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
  const m = en.match(/\d+/)
  return m ? parseInt(m[0], 10) || 0 : 0
}

export function getTutorDisplayCode(
  t: Pick<TutorProfile, "id" | "tutor_code" | "is_mbstu_student">
): string {
  if (t.tutor_code?.trim()) return t.tutor_code.trim()
  const prefix = t.is_mbstu_student !== false ? "MBSTU-" : "TS-"
  return `${prefix}${t.id.slice(0, 6).toUpperCase()}`
}

export function getJobDisplayCode(p: Pick<TuitionPost, "id" | "job_code">): string {
  if (p.job_code?.trim()) return p.job_code.trim()
  return p.id.slice(0, 6).toUpperCase()
}

function normalizeTutorRow(t: TutorProfile): TutorProfile {
  return {
    ...t,
    streams: Array.isArray(t.streams) ? t.streams : [],
    subjects: Array.isArray(t.subjects) ? t.subjects : [],
    classes: Array.isArray(t.classes) ? t.classes : [],
    mediums: Array.isArray(t.mediums) && t.mediums.length ? t.mediums : ["Bangla Medium"],
    tutoring_styles:
      Array.isArray(t.tutoring_styles) && t.tutoring_styles.length
        ? t.tutoring_styles
        : ["Private"],
    preferred_times: Array.isArray(t.preferred_times) ? t.preferred_times : [],
    gender: t.gender || "Male",
    university_name: t.university_name || "MBSTU",
    is_mbstu_student: t.is_mbstu_student !== false,
    is_featured: Boolean(t.is_featured),
    district: t.district || "Tangail",
    days_per_week: t.days_per_week || "3 Days/Week",
  }
}

function normalizePostRow(p: TuitionPost): TuitionPost {
  return {
    ...p,
    subjects: Array.isArray(p.subjects) ? p.subjects : [],
    medium: p.medium || "Bangla Medium",
    tutor_gender: p.tutor_gender || "Any",
    tutoring_type: p.tutoring_type || "Home Tutoring",
    district: p.district || "Tangail",
    student_count: p.student_count || "1",
    duration: p.duration || "1.5 Hours",
    show_on_home: Boolean(p.show_on_home),
    is_mbstu_only: Boolean(p.is_mbstu_only),
  }
}

function hdr(token?: string, json = false): Record<string, string> {
  const h: Record<string, string> = { apikey: SB_KEY }
  h.Authorization = `Bearer ${token || SB_KEY}`
  if (json) h["Content-Type"] = "application/json"
  return h
}

async function ok(res: Response): Promise<Response> {
  if (res.ok) return res
  let msg = `ত্রুটি (${res.status})`
  try {
    const j = await res.json()
    msg = j.message || j.msg || j.error_description || msg
  } catch {}
  throw new Error(msg)
}

async function attachTutorAvatars(tutors: TutorProfile[], token?: string): Promise<TutorProfile[]> {
  const normalized = tutors.map(normalizeTutorRow)
  if (!normalized.length) return normalized
  const ids = Array.from(
    new Set(normalized.map((t) => t.user_id).filter((id): id is string => Boolean(id)))
  )
  if (!ids.length) return normalized

  try {
    const idList = ids.map((id) => encodeURIComponent(id)).join(",")
    const res = await fetch(
      `${SB_URL}/rest/v1/profiles?select=id,avatar_url&id=in.(${idList})`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return normalized
    const rows: Array<{ id: string; avatar_url?: string | null }> = await res.json()
    const map = new Map(rows.map((r) => [r.id, r.avatar_url || null]))
    return normalized.map((t) => ({
      ...t,
      avatar_url: (t.user_id ? map.get(t.user_id) : null) || t.avatar_url || null,
    }))
  } catch {
    return normalized
  }
}

async function attachTuitionPostAvatars(posts: TuitionPost[], token?: string): Promise<TuitionPost[]> {
  const normalized = posts.map(normalizePostRow)
  if (!normalized.length) return normalized
  const ids = Array.from(
    new Set(normalized.map((p) => p.user_id).filter((id): id is string => Boolean(id)))
  )
  if (!ids.length) return normalized

  try {
    const idList = ids.map((id) => encodeURIComponent(id)).join(",")
    const res = await fetch(
      `${SB_URL}/rest/v1/profiles?select=id,avatar_url&id=in.(${idList})`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return normalized
    const rows: Array<{ id: string; avatar_url?: string | null }> = await res.json()
    const map = new Map(rows.map((r) => [r.id, r.avatar_url || null]))
    return normalized.map((p) => ({
      ...p,
      poster_avatar: (p.user_id ? map.get(p.user_id) : null) || p.poster_avatar || null,
    }))
  } catch {
    return normalized
  }
}

/* ---------- পাবলিক রিড ---------- */

export async function getApprovedTutors(): Promise<TutorProfile[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutors?select=*&status=eq.approved&order=is_featured.desc,updated_at.desc,created_at.desc`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TutorProfile[] = await res.json()
    return await attachTutorAvatars(rows)
  } catch {
    return []
  }
}

export async function getApprovedTuitionPosts(): Promise<TuitionPost[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tuition_posts?select=*&status=eq.approved&order=created_at.desc`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TuitionPost[] = await res.json()
    return await attachTuitionPostAvatars(rows)
  } catch {
    return []
  }
}

export async function getFeaturedHomeTuitionPosts(): Promise<TuitionPost[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tuition_posts?select=*&status=eq.approved&show_on_home=eq.true&order=created_at.desc&limit=10`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TuitionPost[] = await res.json()
    return await attachTuitionPostAvatars(rows)
  } catch {
    return []
  }
}

/* ---------- স্টুডেন্ট (নিজের টিউটর অ্যাকাউন্ট ও টিউশন পোস্ট) ---------- */

export async function getMyTutorProfile(token: string, userId: string): Promise<TutorProfile | null> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutors?select=*&user_id=eq.${encodeURIComponent(userId)}`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return null
    const rows: TutorProfile[] = await res.json()
    return rows[0] ? normalizeTutorRow(rows[0]) : null
  } catch {
    return null
  }
}

export async function upsertMyTutorProfile(
  token: string,
  userId: string,
  existingId: string | null,
  data: Omit<TutorInput, "user_id" | "status" | "admin_note">
) {
  const payload = {
    ...data,
    user_id: userId,
    status: "pending" as TuitionStatus,
    updated_at: new Date().toISOString(),
  }

  const url = existingId
    ? `${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(existingId)}`
    : `${SB_URL}/rest/v1/mbstu_tutors`

  await ok(
    await fetch(url, {
      method: existingId ? "PATCH" : "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(payload),
    })
  )
}

export async function deleteMyTutorProfile(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

export async function getMyTuitionPosts(token: string, userId: string): Promise<TuitionPost[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tuition_posts?select=*&user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TuitionPost[] = await res.json()
    return rows.map(normalizePostRow)
  } catch {
    return []
  }
}

export async function saveMyTuitionPost(
  token: string,
  userId: string,
  id: string | null,
  data: Omit<TuitionPostInput, "user_id" | "status" | "admin_note">
) {
  const payload = {
    ...data,
    user_id: userId,
    status: "pending" as TuitionStatus,
    updated_at: new Date().toISOString(),
  }

  const url = id
    ? `${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`
    : `${SB_URL}/rest/v1/mbstu_tuition_posts`

  await ok(
    await fetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(payload),
    })
  )
}

export async function deleteMyTuitionPost(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

/* ---------- টিউটর রিকোয়েস্ট ও কন্টাক্ট ---------- */

export async function submitTutorRequest(
  token: string | null,
  data: Omit<TutorRequest, "id" | "status" | "created_at">
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_requests`, {
      method: "POST",
      headers: { ...hdr(token || undefined, true), Prefer: "return=minimal" },
      body: JSON.stringify({ ...data, status: "pending" }),
    })
  )
}

export async function submitTutorContact(
  token: string | null,
  data: Omit<TutorContact, "id" | "status" | "created_at">
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_contacts`, {
      method: "POST",
      headers: { ...hdr(token || undefined, true), Prefer: "return=minimal" },
      body: JSON.stringify({ ...data, status: "pending" }),
    })
  )
}

/* ---------- অ্যাডমিন সম্পূর্ণ কন্ট্রোল ---------- */

export async function getAllTutorsAdmin(token: string): Promise<TutorProfile[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutors?select=*&order=created_at.desc`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TutorProfile[] = await res.json()
    return await attachTutorAvatars(rows, token)
  } catch {
    return []
  }
}

export async function adminSaveTutor(
  token: string,
  id: string | null,
  data: Partial<TutorInput>
) {
  const payload = {
    ...data,
    updated_at: new Date().toISOString(),
  }
  const url = id
    ? `${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(id)}`
    : `${SB_URL}/rest/v1/mbstu_tutors`

  await ok(
    await fetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(payload),
    })
  )
}

export async function adminSetTutorStatus(
  token: string,
  id: string,
  status: TuitionStatus,
  adminNote?: string | null
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({
        status,
        admin_note: adminNote ?? null,
        updated_at: new Date().toISOString(),
      }),
    })
  )
}

export async function adminToggleTutorFeatured(token: string, id: string, isFeatured: boolean) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({
        is_featured: isFeatured,
        updated_at: new Date().toISOString(),
      }),
    })
  )
}

export async function adminDeleteTutor(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutors?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

export async function getAllTuitionPostsAdmin(token: string): Promise<TuitionPost[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tuition_posts?select=*&order=created_at.desc`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: TuitionPost[] = await res.json()
    return await attachTuitionPostAvatars(rows, token)
  } catch {
    return []
  }
}

export async function adminSaveTuitionPost(
  token: string,
  id: string | null,
  data: Partial<TuitionPostInput>
) {
  const payload = {
    ...data,
    updated_at: new Date().toISOString(),
  }
  const url = id
    ? `${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`
    : `${SB_URL}/rest/v1/mbstu_tuition_posts`

  await ok(
    await fetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(payload),
    })
  )
}

export async function adminSetTuitionPostStatus(
  token: string,
  id: string,
  status: TuitionStatus,
  adminNote?: string | null
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({
        status,
        admin_note: adminNote ?? null,
        updated_at: new Date().toISOString(),
      }),
    })
  )
}

export async function adminToggleTuitionShowOnHome(
  token: string,
  id: string,
  showOnHome: boolean
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({
        show_on_home: showOnHome,
        updated_at: new Date().toISOString(),
      }),
    })
  )
}

export async function adminDeleteTuitionPost(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

export async function getAllTutorRequestsAdmin(token: string): Promise<TutorRequest[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutor_requests?select=*&order=created_at.desc`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

export async function adminSetTutorRequestStatus(
  token: string,
  id: string,
  status: TuitionStatus
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_requests?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({ status }),
    })
  )
}

export async function adminDeleteTutorRequest(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_requests?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

export async function getAllTutorContactsAdmin(token: string): Promise<TutorContact[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutor_contacts?select=*&order=created_at.desc`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

export async function adminSetTutorContactStatus(
  token: string,
  id: string,
  status: "pending" | "contacted" | "closed"
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_contacts?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({ status }),
    })
  )
}

export async function adminDeleteTutorContact(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tutor_contacts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}
