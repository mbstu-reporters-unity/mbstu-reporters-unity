import { SB_URL, SB_KEY } from "./sb"

export interface PollOption {
  id: string
  label: string
}

export interface CampusPoll {
  id: string
  question: string
  image_url?: string | null
  options: PollOption[]
  is_active: boolean
  expires_at?: string | null
  created_at: string
}

export interface PollVoteRow {
  poll_id: string
  option_id: string
  device_id: string
}

export interface PollStatsResult {
  counts: Record<string, Record<string, number>>
  totals: Record<string, number>
  myVotes: Record<string, string>
}

export interface CampusPodcast {
  id: string
  series_name: string
  episode_number: string | null
  title: string
  description: string | null
  media_url: string
  thumbnail_url: string | null
  host_name: string | null
  guest_name: string | null
  duration: string | null
  is_active: boolean
  created_at: string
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

/* ==================== জরিপ / পোল ==================== */

export async function getCampusPolls(includeInactive = false): Promise<CampusPoll[]> {
  try {
    const filter = includeInactive ? "" : "&is_active=eq.true"
    const res = await fetch(
      `${SB_URL}/rest/v1/campus_polls?select=*${filter}&order=created_at.desc&limit=50`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows = await res.json()
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

export async function getPollStats(
  pollIds: string[],
  deviceId?: string
): Promise<PollStatsResult> {
  const counts: Record<string, Record<string, number>> = {}
  const totals: Record<string, number> = {}
  const myVotes: Record<string, string> = {}

  if (pollIds.length === 0) return { counts, totals, myVotes }

  try {
    const list = pollIds.map((id) => encodeURIComponent(id)).join(",")
    const pageSize = 1000
    let offset = 0

    while (true) {
      const res = await fetch(
        `${SB_URL}/rest/v1/campus_poll_votes?select=poll_id,option_id&poll_id=in.(${list})&limit=${pageSize}&offset=${offset}`,
        { headers: hdr(), cache: "no-store" }
      )
      if (!res.ok) break
      const rows: Array<{ poll_id: string; option_id: string }> = await res.json()
      if (!Array.isArray(rows) || rows.length === 0) break

      for (const r of rows) {
        if (!counts[r.poll_id]) counts[r.poll_id] = {}
        counts[r.poll_id][r.option_id] = (counts[r.poll_id][r.option_id] || 0) + 1
        totals[r.poll_id] = (totals[r.poll_id] || 0) + 1
      }

      if (rows.length < pageSize) break
      offset += rows.length
    }

    if (deviceId) {
      const myRes = await fetch(
        `${SB_URL}/rest/v1/campus_poll_votes?select=poll_id,option_id&poll_id=in.(${list})&device_id=eq.${encodeURIComponent(deviceId)}`,
        { headers: hdr(), cache: "no-store" }
      )
      if (myRes.ok) {
        const myRows: Array<{ poll_id: string; option_id: string }> = await myRes.json()
        if (Array.isArray(myRows)) {
          for (const r of myRows) {
            myVotes[r.poll_id] = r.option_id
          }
        }
      }
    }
  } catch {}

  return { counts, totals, myVotes }
}

export async function getPollVotes(pollIds: string[]): Promise<PollVoteRow[]> {
  if (pollIds.length === 0) return []
  const allRows: PollVoteRow[] = []
  try {
    const list = pollIds.map((id) => encodeURIComponent(id)).join(",")
    const pageSize = 1000
    let offset = 0

    while (true) {
      const res = await fetch(
        `${SB_URL}/rest/v1/campus_poll_votes?select=poll_id,option_id,device_id&poll_id=in.(${list})&limit=${pageSize}&offset=${offset}`,
        { headers: hdr(), cache: "no-store" }
      )
      if (!res.ok) break
      const rows: PollVoteRow[] = await res.json()
      if (!Array.isArray(rows) || rows.length === 0) break
      allRows.push(...rows)
      if (rows.length < pageSize) break
      offset += rows.length
    }
    return allRows
  } catch {
    return allRows
  }
}

export async function castPollVote(pollId: string, optionId: string, deviceId: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_poll_votes`, {
      method: "POST",
      headers: {
        ...hdr(undefined, true),
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({
        poll_id: pollId,
        option_id: optionId,
        device_id: deviceId,
      }),
    })
  )
}

export async function createCampusPoll(token: string, data: Partial<CampusPoll>) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_polls`, {
      method: "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(data),
    })
  )
}

export async function updateCampusPoll(token: string, id: string, data: Partial<CampusPoll>) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_polls?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(data),
    })
  )
}

export async function deleteCampusPoll(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_polls?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}

/* ==================== পডকাস্ট ও ভিডিও সিরিজ ==================== */

export async function getCampusPodcasts(includeInactive = false): Promise<CampusPodcast[]> {
  try {
    const filter = includeInactive ? "" : "&is_active=eq.true"
    const res = await fetch(
      `${SB_URL}/rest/v1/campus_podcasts?select=*${filter}&order=created_at.desc&limit=100`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows = await res.json()
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

export async function createCampusPodcast(token: string, data: Partial<CampusPodcast>) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_podcasts`, {
      method: "POST",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(data),
    })
  )
}

export async function updateCampusPodcast(
  token: string,
  id: string,
  data: Partial<CampusPodcast>
) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_podcasts?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify(data),
    })
  )
}

export async function deleteCampusPodcast(token: string, id: string) {
  await ok(
    await fetch(`${SB_URL}/rest/v1/campus_podcasts?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: hdr(token),
    })
  )
}
