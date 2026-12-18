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
  created_at: string
  updated_at: string
}

export type TuitionPostInput = Omit<TuitionPost, "id" | "created_at" | "updated_at">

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

export function inferStreamsFromSubjects(subjects: string[], currentStreams: string[] = []): string[] {
  const out = new Set(currentStreams)
  for (const grp of SUBJECT_GROUPS) {
    if (subjects.some((s) => grp.subjects.includes(s))) {
      out.add(grp.stream)
    }
  }
  return Array.from(out)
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
  if (!tutors.length) return tutors
  const ids = Array.from(
    new Set(tutors.map((t) => t.user_id).filter((id): id is string => Boolean(id)))
  )
  if (!ids.length) return tutors

  try {
    const idList = ids.map((id) => encodeURIComponent(id)).join(",")
    const res = await fetch(
      `${SB_URL}/rest/v1/profiles?select=id,avatar_url&id=in.(${idList})`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return tutors
    const rows: Array<{ id: string; avatar_url?: string | null }> = await res.json()
    const map = new Map(rows.map((r) => [r.id, r.avatar_url || null]))
    return tutors.map((t) => ({
      ...t,
      avatar_url: (t.user_id ? map.get(t.user_id) : null) || t.avatar_url || null,
    }))
  } catch {
    return tutors
  }
}

async function attachTuitionPostAvatars(posts: TuitionPost[], token?: string): Promise<TuitionPost[]> {
  if (!posts.length) return posts
  const ids = Array.from(
    new Set(posts.map((p) => p.user_id).filter((id): id is string => Boolean(id)))
  )
  if (!ids.length) return posts

  try {
    const idList = ids.map((id) => encodeURIComponent(id)).join(",")
    const res = await fetch(
      `${SB_URL}/rest/v1/profiles?select=id,avatar_url&id=in.(${idList})`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return posts
    const rows: Array<{ id: string; avatar_url?: string | null }> = await res.json()
    const map = new Map(rows.map((r) => [r.id, r.avatar_url || null]))
    return posts.map((p) => ({
      ...p,
      poster_avatar: (p.user_id ? map.get(p.user_id) : null) || p.poster_avatar || null,
    }))
  } catch {
    return posts
  }
}

/* ---------- পাবলিক রিড (শুধু অনুমোদিত ও সক্রিয় স্টুডেন্ট) ---------- */

export async function getApprovedTutors(): Promise<TutorProfile[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutors?select=*&status=eq.approved&order=updated_at.desc,created_at.desc`,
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

/* ---------- স্টুডেন্ট (নিজের টিউটর অ্যাকাউন্ট ও টিউশন পোস্ট) ---------- */

export async function getMyTutorProfile(token: string, userId: string): Promise<TutorProfile | null> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/mbstu_tutors?select=*&user_id=eq.${encodeURIComponent(userId)}`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return null
    const rows: TutorProfile[] = await res.json()
    return rows[0] || null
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
    return await res.json()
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

export async function adminDeleteTuitionPost(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/mbstu_tuition_posts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}
