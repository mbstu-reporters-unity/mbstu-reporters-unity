"use client"

import React, { useEffect, useState } from "react"
import { BarChart3, Copy, Share2 } from "lucide-react"
import {
  getCampusPolls,
  getPollVotes,
  castPollVote,
  type CampusPoll,
  type PollVoteRow,
} from "@/lib/polls-podcasts"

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
  const [votes, setVotes] = useState<PollVoteRow[]>([])
  const [devId, setDevId] = useState("")
  const [busyPoll, setBusyPoll] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [shareStatus, setShareStatus] = useState("")
  const [todayLabel, setTodayLabel] = useState("")

  async function copyPollLink(poll: CampusPoll) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/polls#${encodeURIComponent(poll.id)}`)
      setShareStatus("জরিপের লিংক কপি হয়েছে!")
      setTimeout(() => setShareStatus(""), 2500)
    } catch {
      setShareStatus("লিংক কপি করা যায়নি।")
    }
  }

  function openSocialShare(service: "facebook" | "whatsapp" | "x" | "messenger", poll: CampusPoll) {
    const url = encodeURIComponent(`${window.location.origin}/polls#${encodeURIComponent(poll.id)}`)
    const text = encodeURIComponent(poll.question)
    const targets = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      whatsapp: `https://api.whatsapp.com/send?text=${text}%20${url}`,
      x: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      messenger: `fb-messenger://share/?link=${url}`,
    }
    window.open(targets[service], "_blank", "noopener,noreferrer")
  }

  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat("bn-BD", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dhaka",
      }).format(new Date())
    )
    const id = getDeviceId()
    setDevId(id)

    getCampusPolls(false)
      .then(async (rows) => {
        setPolls(rows)
        if (rows.length > 0) {
          const v = await getPollVotes(rows.map((r) => r.id))
          setVotes(v)
        }
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [])

  async function handleVote(pollId: string, optionId: string) {
    if (!devId || busyPoll === pollId) return
    const already = votes.some((v) => v.poll_id === pollId && v.device_id === devId)
    if (already) return

    setBusyPoll(pollId)
    setVotes((prev) => [...prev, { poll_id: pollId, option_id: optionId, device_id: devId }])

    try {
      await castPollVote(pollId, optionId, devId)
    } catch {
      const fresh = await getPollVotes(polls.map((p) => p.id))
      setVotes(fresh)
    }
    setBusyPoll(null)
  }

  if (!loaded || polls.length === 0) {
    if (!standalone && !kalbela) return null
    return (
      <div className="glass-card w-full rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-6 text-center text-sm text-[var(--theme-text-body)] shadow-xs">
        {loaded ? "এখনো কোনো সক্রিয় জরিপ নেই।" : "জরিপ লোড হচ্ছে…"}
      </div>
    )
  }

  return (
    <div className="w-full space-y-4">
      {polls.slice(0, standalone ? undefined : 1).map((poll) => {
        const pollVotes = votes.filter((v) => v.poll_id === poll.id)
        const totalVotes = pollVotes.length
        const myVote = pollVotes.find((v) => v.device_id === devId)?.option_id || null
        const opts = Array.isArray(poll.options) ? poll.options : []

        return (
          <div
            key={poll.id}
            className="glass-card w-full rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 shadow-xs text-[var(--theme-text-body)] space-y-3.5"
          >
            {/* হেডার (কালবেলা স্টাইল) */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-lg bg-[#c8102e] text-white">
                  <BarChart3 className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#c8102e]">
                    অনলাইন জরিপ
                  </h3>
                  <time className="text-[10px] text-[var(--theme-text-body)] opacity-75">
                    {todayLabel}
                  </time>
                </div>
              </div>

              <button
                type="button"
                onClick={() => copyPollLink(poll)}
                aria-label="জরিপ শেয়ার করুন"
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] transition hover:border-[var(--theme-brand)] cursor-pointer"
              >
                <Share2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* ভিডিওর 00:26 ফ্রেমের মতো প্রশ্নের সাথে ছবি */}
            {poll.image_url && (
              <div className="w-full aspect-[16/9] max-h-56 rounded-xl overflow-hidden bg-slate-900/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={poll.image_url}
                  alt={poll.question}
                  className="size-full object-cover"
                />
              </div>
            )}

            {/* জরিপের মূল প্রশ্ন */}
            <p className="font-serif text-sm sm:text-base font-bold text-[var(--theme-text-title)] leading-snug">
              {poll.question}
            </p>

            {/* ভোট দেওয়ার পর কালবেলার মতো মোট ভোট হেডার */}
            {myVote && (
              <div className="flex items-center justify-between text-xs font-bold text-[var(--theme-text-title)] border-b border-[var(--theme-card-border)] pb-1.5">
                <span>ভোটের ফলাফল</span>
                <span className="text-[#c8102e]">মোট ভোট - {bn(totalVotes)}</span>
              </div>
            )}

            {/* অপশনসমূহ */}
            <div className="space-y-2">
              {opts.map((opt) => {
                const count = pollVotes.filter((v) => v.option_id === opt.id).length
                const pct = totalVotes > 0 ? (count / totalVotes) * 100 : 0
                const pctFormatted = pct.toFixed(2)
                const isMine = myVote === opt.id

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(myVote) || busyPoll === poll.id}
                    onClick={() => handleVote(poll.id, opt.id)}
                    className={`relative w-full overflow-hidden rounded-xl border p-2.5 sm:p-3 text-left transition ${
                      isMine
                        ? "border-[#c8102e] bg-red-50/20 text-[var(--theme-text-title)] font-bold"
                        : myVote
                          ? "border-[var(--theme-card-border)] bg-transparent text-[var(--theme-text-body)] cursor-default"
                          : "border-[var(--theme-card-border)] bg-transparent text-[var(--theme-text-title)] hover:border-[#c8102e] hover:bg-[var(--theme-brand-soft)] cursor-pointer active:scale-[0.99]"
                    }`}
                  >
                    {/* ভোট দেওয়ার পর কালবেলার মতো ব্যাকগ্রাউন্ড প্রগ্রেস বার */}
                    {myVote && (
                      <div
                        className="absolute inset-y-0 left-0 transition-all duration-700 bg-red-600/15"
                        style={{ width: `${pct}%` }}
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`size-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            isMine ? "border-[#c8102e]" : "border-[var(--theme-text-body)] opacity-60"
                          }`}
                        >
                          {isMine && <span className="size-2 rounded-full bg-[#c8102e]" />}
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </span>

                      {myVote && (
                        <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--theme-text-title)]">
                          {bn(pctFormatted)}%
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* নিচের মোট ভোটার টেক্সট */}
            <div className="text-center pt-1 text-xs font-semibold text-[var(--theme-text-body)]">
              {myVote ? (
                <span>মোট ভোটারঃ <b className="text-[var(--theme-text-title)]">{bn(totalVotes)} জন</b></span>
              ) : (
                <span className="text-[11px] opacity-75">যেকোনো একটি বিকল্পে ক্লিক করে ভোট দিন</span>
              )}
            </div>

            {/* সোশ্যাল শেয়ার বাটন (Messenger, Facebook, WhatsApp, X, Copy Link) */}
            <div className="flex items-center justify-center gap-3 pt-2 border-t border-[var(--theme-card-border)]">
              <button
                type="button"
                onClick={() => openSocialShare("messenger", poll)}
                aria-label="Messenger"
                className="flex size-8 items-center justify-center rounded-full bg-[#0084ff] text-white shadow-xs hover:opacity-90 transition active:scale-95 cursor-pointer text-xs font-bold"
              >
                M
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("facebook", poll)}
                aria-label="Facebook"
                className="flex size-8 items-center justify-center rounded-full bg-[#1877f2] text-white shadow-xs hover:opacity-90 transition active:scale-95 cursor-pointer text-sm font-bold font-sans"
              >
                f
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("whatsapp", poll)}
                aria-label="WhatsApp"
                className="flex size-8 items-center justify-center rounded-full bg-[#25d366] text-white shadow-xs hover:opacity-90 transition active:scale-95 cursor-pointer text-xs font-bold"
              >
                WA
              </button>
              <button
                type="button"
                onClick={() => openSocialShare("x", poll)}
                aria-label="X"
                className="flex size-8 items-center justify-center rounded-full bg-black text-white shadow-xs hover:opacity-90 transition active:scale-95 cursor-pointer text-xs font-bold"
              >
                X
              </button>
              <button
                type="button"
                onClick={() => copyPollLink(poll)}
                aria-label="লিংক কপি"
                className="flex size-8 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Copy className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            {shareStatus && (
              <p className="text-center text-[10px] font-bold text-[#c8102e]">{shareStatus}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
