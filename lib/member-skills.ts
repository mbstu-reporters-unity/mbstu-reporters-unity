export const MEMBER_SKILLS = [
  "সংবাদ লেখা",
  "অনুসন্ধানী রিপোর্টিং",
  "ফিচার ও কলাম",
  "ফটোগ্রাফি",
  "ভিডিও এডিটিং",
  "মোবাইল জার্নালিজম",
  "ফ্যাক্ট-চেকিং",
  "গ্রাফিক্স ডিজাইন",
] as const

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
] as const

const SKILLS_TAG_RE = /\n*\[\[SKILLS:([^\]]*)\]\]/g
const BLOOD_TAG_RE = /\n*\[\[BLOOD:([^\]]*)\]\]/g
const PRESS_ID_TAG_RE = /\n*\[\[PRESSID:([^\]]*)\]\]/g

export function parseBioMetadata(rawBio?: string | null): {
  bioText: string
  skills: string[]
  bloodGroup: string | null
  pressId: string | null
} {
  if (!rawBio) {
    return { bioText: "", skills: [], bloodGroup: null, pressId: null }
  }

  let skills: string[] = []
  let bloodGroup: string | null = null
  let pressId: string | null = null

  const skillsMatch = rawBio.match(/\[\[SKILLS:([^\]]*)\]\]/)
  if (skillsMatch?.[1]) {
    skills = skillsMatch[1]
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean)
  }

  const bloodMatch = rawBio.match(/\[\[BLOOD:([^\]]*)\]\]/)
  if (bloodMatch?.[1]) {
    const cleanBlood = bloodMatch[1].trim().toUpperCase()
    if (cleanBlood) bloodGroup = cleanBlood
  }

  const pressMatch = rawBio.match(/\[\[PRESSID:([^\]]*)\]\]/)
  if (pressMatch?.[1]) {
    const cleanPress = pressMatch[1].trim().toUpperCase()
    if (cleanPress) pressId = cleanPress
  }

  const bioText = rawBio
    .replace(SKILLS_TAG_RE, "")
    .replace(BLOOD_TAG_RE, "")
    .replace(PRESS_ID_TAG_RE, "")
    .trim()

  return { bioText, skills, bloodGroup, pressId }
}

export function encodeBioMetadata(
  bioText: string,
  skills: string[],
  bloodGroup?: string | null,
  pressId?: string | null
): string | null {
  const cleanBio = bioText
    .replace(SKILLS_TAG_RE, "")
    .replace(BLOOD_TAG_RE, "")
    .replace(PRESS_ID_TAG_RE, "")
    .trim()

  const cleanSkills = Array.from(
    new Set(skills.map((s) => s.replace(/[|\]]/g, "").trim()).filter(Boolean))
  )
  const cleanBlood = (bloodGroup || "").replace(/[\[\]]/g, "").trim().toUpperCase()
  const cleanPressId = (pressId || "").replace(/[\[\]]/g, "").trim().toUpperCase()

  const tags: string[] = []
  if (cleanBlood) tags.push(`[[BLOOD:${cleanBlood}]]`)
  if (cleanPressId) tags.push(`[[PRESSID:${cleanPressId}]]`)
  if (cleanSkills.length > 0) tags.push(`[[SKILLS:${cleanSkills.join("|")}]]`)

  if (!cleanBio && tags.length === 0) return null
  if (tags.length === 0) return cleanBio
  return cleanBio ? `${cleanBio}\n\n${tags.join("\n")}` : tags.join("\n")
}

export function parseBioAndSkills(rawBio?: string | null): {
  bioText: string
  skills: string[]
} {
  const { bioText, skills } = parseBioMetadata(rawBio)
  return { bioText, skills }
}

export function encodeBioAndSkills(bioText: string, skills: string[]): string | null {
  return encodeBioMetadata(bioText, skills)
}

export function getMemberSerialCode(id: string, customPressId?: string | null): string {
  if (customPressId && customPressId.trim()) {
    return customPressId.trim().toUpperCase()
  }
  return `MBSTURU-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`
}

export function isPressCardEligible(member: {
  approved?: boolean | null
  role?: string | null
  user_type?: string | null
  executive_position_bn?: string | null
  press_id?: string | null
}): boolean {
  if (!member?.approved) return false
  if (member.role === "admin" || member.role === "moderator") return true
  if (member.user_type === "reporter") return true
  if (member.executive_position_bn) return true
  if (member.press_id) return true
  return false
}
