"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BarChart3, ChevronLeft, ChevronRight, Copy, Share2 } from "lucide-react"
import {
  getCampusPolls,
  getPollStats,
  castPollVote,
  type CampusPoll,
  type PollStatsResult,
} from "@/lib/polls-podcasts"

const LOCAL_VOTES_KEY = "mbstu_poll_votes_v1"

function getDeviceId(): string {
  try {
    let id = localStorage.getItem("mbstu_device")
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem("mbstu_device", id)
    }
    return id
  } catch {
    return "guest-" + Math.random().toString(36).slice(2)
  }
}

function readLocalVotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LOCAL_VOTES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function saveLocalVote(pollId: string, optionId: string) {
  try {
    const cur = readLocalVotes()
    cur[pollId] = optionId
    localStorage.setItem(LOCAL_VOTES_KEY, JSON.stringify(cur))
  } catch {}
}

function isPollExpired(poll: CampusPoll): boolean {
  if (!poll.expires_at) return false
  const ms = Date.parse(poll.expires_at)
  return Number.isFinite(ms) && Date.now() > ms
}

function fmtDeadline(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(d)
}

const bn = (n: number | string) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])

export function PollWidget({
  standalone = false,
  compact: _compact = false,
  kalbela = true,
}: {
  standalone?: boolean
  compact?: boolean
  kalbela?: boolean
}) {
  const [polls, setPolls] = useState<CampusPoll[]>([])
  const [stats, setStats] = useState<PollStatsResult>({ counts: {}, totals: {}, myVotes: {} })
  const [localVotes, setLocalVotes] = useState<Record<string, string>>({})
  const [devId, setDevId] = useState("")
  const [busyPoll, setBusyPoll] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [shareStatus, setShareStatus] = useState<Record<string, string>>({})
  const [voteErrors, setVoteErrors] = useState<Record<string, string>>({})

  const sliderRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  function showShareMessage(pollId: string, text: string) {
    setShareStatus((prev) => ({ ...prev, [pollId]: text }))
    setTimeout(() => setShareStatus((prev) => ({ ...prev, [pollId]: "" })), 2500)
  }

  async function copyPollLink(poll: CampusPoll, message = "জরিপের লিংক কপি হয়েছে!") {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/polls#${encodeURIComponent(poll.id)}`)
      showShareMessage(poll.id, message)
    } catch {
      showShareMessage(poll.id, "লিংক কপি করা যায়নি।")
    }
  }

  async function shareNativeOrCopy(poll: CampusPoll, fallbackMsg?: string) {
    const url = `${window.location.origin}/polls#${encodeURIComponent(poll.id)}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: "অনলাইন জরিপ",
          text: poll.question,
          url,
        })
        return
      }
      await copyPollLink(poll, fallbackMsg)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      await copyPollLink(poll, fallbackMsg)
    }
  }

  function openSocialShare(service: "facebook" | "whatsapp" | "x" | "messenger", poll: CampusPoll) {
    if (service === "messenger") {
      void shareNativeOrCopy(poll, "লিংক কপি হয়েছে—মেসেঞ্জারে পেস্ট করে শেয়ার করুন!")
      return
    }
    const url = encodeURIComponent(`${window.location.origin}/polls#${encodeURIComponent(poll.id)}`)
    const text = encodeURIComponent(poll.question)
    const targets = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      whatsapp: `https://api.whatsapp.com/send?text=${text}%20${url}`,
      x: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
    }
    window.open(targets[service], "_blank", "noopener,noreferrer")
  }

  useEffect(() => {
    const id = getDeviceId()
    setDevId(id)
    setLocalVotes(readLocalVotes())

    getCampusPolls(false)
      .then(async (rows) => {
        setPolls(rows)
        if (rows.length > 0) {
          const s = await getPollStats(rows.map((r) => r.id), id)
          setStats(s)
        }
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [])

  useEffect(() => {
    if (!loaded || !standalone || typeof window === "undefined") return
    const rawHash = window.location.hash.replace(/^#/, "")
    if (!rawHash) return
    try {
      const targetId = decodeURIComponent(rawHash)
      const el = document.getElementById(targetId)
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 80)
      }
    } catch {}
  }, [loaded, standalone, polls.length])

  async function handleVote(poll: CampusPoll, optionId: string) {
    const pollId = poll.id
    if (!devId || busyPoll === pollId || isPollExpired(poll)) return
    const pollTotal = stats.totals[pollId] || 0
    const prevVote =
      stats.myVotes[pollId] || (pollTotal > 0 ? localVotes[pollId] : null) || null
    if (prevVote === optionId) return

    setBusyPoll(pollId)
    setVoteErrors((prev) => ({ ...prev, [pollId]: "" }))

    const prevStats = stats
    setStats((prev) => {
      const prevPollCounts = { ...(prev.counts[pollId] || {}) }
      if (prevVote) {
        prevPollCounts[prevVote] = Math.max(0, (prevPollCounts[prevVote] || 0) - 1)
      }
      prevPollCounts[optionId] = (prevPollCounts[optionId] || 0) + 1

      return {
        counts: {
          ...prev.counts,
          [pollId]: prevPollCounts,
        },
        totals: {
          ...prev.totals,
          [pollId]: prevVote ? (prev.totals[pollId] || 1) : (prev.totals[pollId] || 0) + 1,
        },
        myVotes: {
          ...prev.myVotes,
          [pollId]: optionId,
        },
      }
    })

    try {
      await castPollVote(pollId, optionId, devId, Boolean(prevVote))
      saveLocalVote(pollId, optionId)
      setLocalVotes((prev) => ({ ...prev, [pollId]: optionId }))
    } catch (e) {
      setStats(prevStats)
      setVoteErrors((prev) => ({
        ...prev,
        [pollId]:
          e instanceof Error && e.message
            ? e.message
            : "ভোটটি সংরক্ষণ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
      }))
      const fresh = await getPollStats(polls.map((p) => p.id), devId)
      setStats(fresh)
    }
    setBusyPoll(null)
  }

  if (!loaded || polls.length === 0) {
    if (!standalone && !kalbela) return null
    return (
      <div className="w-full min-w-0 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 text-center text-xs text-[var(--theme-text-body)]">
        {loaded ? "এখনো কোনো সক্রিয় জরিপ নেই।" : "জরিপ লোড হচ্ছে…"}
      </div>
    )
  }

  const ongoingPolls = polls.filter((p) => !isPollExpired(p))
  const homePool = ongoingPolls.length > 0 ? ongoingPolls : polls
  const visiblePolls = standalone ? polls : homePool

  function goToSlide(idx: number) {
    const box = sliderRef.current
    if (!box || homePool.length === 0) return
    const wrapped = (idx + homePool.length) % homePool.length
    const target = cardRefs.current[wrapped]
    box.scrollTo({
      left: target ? target.offsetLeft : wrapped * box.clientWidth,
      behavior: "smooth",
    })
  }

  return (
    <div
      ref={sliderRef}
      className={
        standalone
          ? "w-full min-w-0 space-y-4"
          : "flex w-full min-w-0 overflow-x-auto snap-x snap-mandatory scrollbar-none"
      }
      style={
        standalone
          ? undefined
          : { touchAction: "pan-x pan-y", WebkitOverflowScrolling: "touch" }
      }
    >
      {visiblePolls.map((poll, idx) => {
        const pollCounts = stats.counts[poll.id] || {}
        const totalVotes = stats.totals[poll.id] || 0
        const myVote =
          stats.myVotes[poll.id] || (totalVotes > 0 ? localVotes[poll.id] : null) || null
        const expired = isPollExpired(poll)
        const opts = Array.isArray(poll.options) ? poll.options : []
        const pollDate = new Intl.DateTimeFormat("bn-BD", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Dhaka",
        }).format(new Date(poll.created_at || Date.now()))

        return (
          <div
            key={poll.id}
            id={poll.id}
            ref={(el) => {
              cardRefs.current[idx] = el
            }}
            className={`scroll-mt-24 w-full min-w-0 overflow-hidden rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 sm:p-4 shadow-2xs text-[var(--theme-text-body)] space-y-3 ${
              standalone ? "" : "shrink-0 snap-start"
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-card-border)] pb-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  style={{ color: "#ffffff" }}
                  className="flex size-6.5 shrink-0 items-center justify-center rounded bg-[#c8102e]"
                >
                  <BarChart3 className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--theme-brand)] truncate">
                    অনলাইন জরিপ
                  </h3>
                  <time className="text-[10px] text-[var(--theme-text-body)] opacity-75 block truncate">
                    {pollDate}
                    {poll.expires_at
                      ? ` · ${expired ? "সময় শেষ" : `শেষ: ${fmtDeadline(poll.expires_at)}`}`
                      : ""}
                  </time>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!standalone && homePool.length > 1 && (
                  <div className="flex items-center gap-1 mr-1">
                    <button
                      type="button"
                      onClick={() => goToSlide(idx - 1)}
                      aria-label="আগের জরিপ"
                      className="flex size-7 items-center justify-center rounded border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <span className="text-[11px] font-bold tabular-nums text-[var(--theme-text-title)] px-1">
                      {bn(idx + 1)}/{bn(homePool.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToSlide(idx + 1)}
                      aria-label="পরের জরিপ"
                      className="flex size-7 items-center justify-center rounded border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void shareNativeOrCopy(poll)}
                  aria-label="জরিপ শেয়ার করুন"
                  className="flex size-7 shrink-0 items-center justify-center rounded border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] transition hover:border-[var(--theme-brand)] cursor-pointer"
                >
                  <Share2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {poll.image_url && (
              <div className="w-full aspect-[16/9] max-h-52 rounded-lg overflow-hidden bg-slate-900/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={poll.image_url}
                  alt={poll.question}
                  className="size-full object-cover"
                />
              </div>
            )}

            <p className="font-serif text-xs sm:text-sm font-bold text-[var(--theme-text-title)] leading-snug break-words">
              {poll.question}
            </p>

            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--theme-text-title)] border-b border-[var(--theme-card-border)] pb-1">
              <span>{expired ? "চূড়ান্ত ফলাফল" : "ফলাফল"}</span>
              <span className="text-[var(--theme-brand)] shrink-0">মোট ভোট - {bn(totalVotes)}</span>
            </div>

            <div className="space-y-1.5 w-full min-w-0">
              {opts.map((opt) => {
                const count = pollCounts[opt.id] || 0
                const pct = totalVotes > 0 ? (count / totalVotes) * 100 : 0
                const pctFormatted = pct.toFixed(2)
                const isMine = myVote === opt.id
                const isDisabled = expired || busyPoll === poll.id || isMine

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleVote(poll, opt.id)}
                    className={`relative w-full min-w-0 overflow-hidden rounded-lg border p-2 text-left transition ${
                      isMine
                        ? "border-[#c8102e] bg-red-500/10 text-[var(--theme-text-title)] font-bold cursor-default"
                        : expired
                          ? "border-[var(--theme-card-border)] bg-transparent text-[var(--theme-text-body)] cursor-default"
                          : "border-[var(--theme-card-border)] bg-transparent text-[var(--theme-text-title)] hover:border-[#c8102e] hover:bg-[var(--theme-brand-soft)] cursor-pointer active:scale-[0.99]"
                    }`}
                  >
                    <div
                      className="absolute inset-y-0 left-0 transition-all duration-500 bg-red-600/20"
                      style={{ width: `${pct}%` }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs min-w-0">
                      <span className="flex min-w-0 flex-1 items-center gap-1.5">
                        <span
                          className={`size-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            isMine ? "border-[#c8102e]" : "border-[var(--theme-text-body)] opacity-60"
                          }`}
                        >
                          {isMine && <span className="size-2 rounded-full bg-[#c8102e]" />}
                        </span>
                        <span className="break-words text-left">{opt.label}</span>
                      </span>

                      <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--theme-text-title)]">
                        {bn(pctFormatted)}%
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {voteErrors[poll.id] && (
              <p role="alert" className="text-center text-xs font-bold text-rose-500">
                {voteErrors[poll.id]}
              </p>
            )}

            <div className="text-center pt-0.5 text-xs text-[var(--theme-text-body)] space-y-0.5">
              {myVote ? (
                <>
                  <p>
                    মোট ভোটারঃ <b className="text-[var(--theme-text-title)]">{bn(totalVotes)} জন</b>
                  </p>
                  {!expired && (
                    <p className="text-[10px] opacity-75">
                      ভোট পরিবর্তন করতে চাইলে অন্য অপশনে ক্লিক করুন
                    </p>
                  )}
                </>
              ) : expired ? (
                <span className="text-[11px] font-semibold opacity-80">ভোটগ্রহণের সময়সীমা শেষ হয়েছে</span>
              ) : (
                <span className="text-[11px] opacity-75">যেকোনো একটি বিকল্পে ক্লিক করে ভোট দিন</span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-[var(--theme-card-border)]">
              <button
                type="button"
                onClick={() => openSocialShare("messenger", poll)}
                aria-label="Messenger"
                style={{ color: "#ffffff" }}
                className="flex size-7 items-center justify-center rounded-full bg-[#0084ff] hover:opacity-90 transition cursor-pointer text-xs font-bold"
              >
                M
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("facebook", poll)}
                aria-label="Facebook"
                style={{ color: "#ffffff" }}
                className="flex size-7 items-center justify-center rounded-full bg-[#1877f2] hover:opacity-90 transition cursor-pointer text-xs font-bold font-sans"
              >
                f
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("whatsapp", poll)}
                aria-label="WhatsApp"
                style={{ color: "#ffffff" }}
                className="flex size-7 items-center justify-center rounded-full bg-[#25d366] hover:opacity-90 transition cursor-pointer text-[10px] font-bold"
              >
                WA
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("x", poll)}
                aria-label="X"
                style={{ color: "#ffffff" }}
                className="flex size-7 items-center justify-center rounded-full bg-black hover:opacity-90 transition cursor-pointer text-xs font-bold"
              >
                X
              </button>
              <button
                type="button"
                onClick={() => void copyPollLink(poll)}
                aria-label="লিংক কপি"
                className="flex size-7 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] transition cursor-pointer"
              >
                <Copy className="size-3" aria-hidden="true" />
              </button>
            </div>

            {shareStatus[poll.id] && (
              <p className="text-center text-[10px] font-bold text-[var(--theme-brand)]">{shareStatus[poll.id]}</p>
            )}

            {!standalone && (
              <div className="pt-1 border-t border-[var(--theme-card-border)] text-center">
                <Link
                  href="/polls"
                  className="text-xs font-bold text-[var(--theme-brand)] hover:underline"
                >
                  সকল জরিপ দেখুন ({bn(polls.length)}) →
                </Link>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
