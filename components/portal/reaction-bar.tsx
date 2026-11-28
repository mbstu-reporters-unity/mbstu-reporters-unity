'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CornerDownRight,
  Heart,
  MessageCircle,
  Send,
  Share2,
  User,
} from 'lucide-react'
import {
  SB_URL,
  SB_KEY,
  getApprovedComments,
  addComment,
  type PublicComment,
} from '@/lib/sb'
import { useSiteSettings } from './site-settings-context'
import { HumanVerification, useHumanVerification } from './human-verification'

const REACTIONS = [
  { key: 'like', icon: '👍', label: 'লাইক' },
  { key: 'love', icon: '❤️', label: 'ভালোবাসা' },
  { key: 'haha', icon: '😂', label: 'হাহা' },
  { key: 'wow', icon: '😮', label: 'ওয়াও' },
  { key: 'sad', icon: '😢', label: 'দুঃখ' },
  { key: 'angry', icon: '😡', label: 'রাগ' },
]

const H = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  'Content-Type': 'application/json',
}

const toBn = (n: number) => n.toLocaleString('bn-BD')

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  const n = (x: number) => Math.floor(x).toLocaleString('bn-BD')
  if (s < 60) return 'এইমাত্র'
  if (s < 3600) return `${n(s / 60)} মিনিট আগে`
  if (s < 86400) return `${n(s / 3600)} ঘণ্টা আগে`
  if (s < 86400 * 30) return `${n(s / 86400)} দিন আগে`
  return `${n(s / (86400 * 30))} মাস আগে`
}

function deviceId() {
  try {
    let id = localStorage.getItem('mbstu_device')
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem('mbstu_device', id)
    }
    return id
  } catch {
    return 'anon-' + Math.random().toString(36).slice(2)
  }
}

type ReactionBatchResult = {
  counts: Record<string, number>
  mine: string | null
  commentCount: number
}

const rxPending = new Map<string, Array<(res: ReactionBatchResult) => void>>()
let rxTimer: ReturnType<typeof setTimeout> | null = null

function fetchReactionBatched(postId: string, devId: string): Promise<ReactionBatchResult> {
  return new Promise((resolve) => {
    const list = rxPending.get(postId) || []
    list.push(resolve)
    rxPending.set(postId, list)

    if (!rxTimer) {
      rxTimer = setTimeout(async () => {
        rxTimer = null
        const entryMap = new Map(rxPending)
        rxPending.clear()
        const ids = Array.from(entryMap.keys())

        for (let i = 0; i < ids.length; i += 40) {
          const chunk = ids.slice(i, i + 40)
          const idParam = chunk.map((id) => encodeURIComponent(id)).join(',')
          try {
            const [cRes, mRes, cmRes] = await Promise.all([
              fetch(`${SB_URL}/rest/v1/post_reaction_counts?select=post_id,emoji,total&post_id=in.(${idParam})`, {
                headers: H,
                cache: 'no-store',
              }),
              fetch(`${SB_URL}/rest/v1/post_reactions?select=post_id,emoji&device_id=eq.${encodeURIComponent(devId)}&post_id=in.(${idParam})`, {
                headers: H,
                cache: 'no-store',
              }),
              fetch(`${SB_URL}/rest/v1/comments?select=post_id&approved=eq.true&post_id=in.(${idParam})`, {
                headers: H,
                cache: 'no-store',
              }),
            ])

            const countsByPost: Record<string, Record<string, number>> = {}
            if (cRes.ok) {
              const rows: { post_id: string; emoji: string; total: number }[] = await cRes.json()
              rows.forEach((r) => {
                if (!countsByPost[r.post_id]) countsByPost[r.post_id] = {}
                countsByPost[r.post_id][r.emoji] = r.total
              })
            }

            const mineByPost: Record<string, string | null> = {}
            if (mRes.ok) {
              const rows: { post_id: string; emoji: string }[] = await mRes.json()
              rows.forEach((r) => {
                mineByPost[r.post_id] = r.emoji || null
              })
            }

            const commentCountByPost: Record<string, number> = {}
            if (cmRes.ok) {
              const rows: { post_id: string }[] = await cmRes.json()
              rows.forEach((r) => {
                commentCountByPost[r.post_id] = (commentCountByPost[r.post_id] || 0) + 1
              })
            }

            for (const id of chunk) {
              const resolvers = entryMap.get(id) || []
              const resObj: ReactionBatchResult = {
                counts: countsByPost[id] || {},
                mine: mineByPost[id] || null,
                commentCount: commentCountByPost[id] || 0,
              }
              resolvers.forEach((fn) => fn(resObj))
            }
          } catch {
            for (const id of chunk) {
              const resolvers = entryMap.get(id) || []
              resolvers.forEach((fn) => fn({ counts: {}, mine: null, commentCount: 0 }))
            }
          }
        }
      }, 25)
    }
  })
}

export function ReactionBar({
  postId,
  title,
  noTopBorder = false,
  inlineComments = false,
  hideCommentButton = false,
}: {
  postId: string
  title: string
  noTopBorder?: boolean
  inlineComments?: boolean
  hideCommentButton?: boolean
}) {
  const settings = useSiteSettings()
  const bp = settings.behaviorAndPages
  const allowReactions = bp.showReactions !== false
  const allowComments = bp.showComments !== false && !hideCommentButton
  const allowShare = bp.showShare !== false

  const [counts, setCounts] = useState<Record<string, number>>({})
  const [mine, setMine] = useState<string | null>(null)
  const [commentCount, setCommentCount] = useState(0)
  const [msg, setMsg] = useState('')
  const [copied, setCopied] = useState(false)

  const [pickerOpen, setPickerOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressTriggered = useRef(false)
  const touchMoved = useRef(false)
  const touchStartPos = useRef<{ x: number; y: number } | null>(null)

  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<PublicComment[]>([])
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [cName, setCName] = useState('')
  const [cText, setCText] = useState('')
  const [cBusy, setCBusy] = useState(false)
  const [cStatus, setCStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [cErr, setCErr] = useState('')
  const commentCheck = useHumanVerification(commentsOpen)

  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [rName, setRName] = useState('')
  const [rText, setRText] = useState('')
  const [rBusy, setRBusy] = useState(false)
  const [rStatus, setRStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [rErr, setRErr] = useState('')
  const replyCheck = useHumanVerification(commentsOpen && Boolean(replyTo))

  async function loadSingle() {
    try {
      const dev = deviceId()
      const [c, m, cm] = await Promise.all([
        fetch(`${SB_URL}/rest/v1/post_reaction_counts?select=emoji,total&post_id=eq.${postId}`, {
          headers: H,
          cache: 'no-store',
        }),
        fetch(`${SB_URL}/rest/v1/post_reactions?select=emoji&post_id=eq.${postId}&device_id=eq.${dev}`, {
          headers: H,
          cache: 'no-store',
        }),
        fetch(`${SB_URL}/rest/v1/comments?select=id&post_id=eq.${postId}&approved=eq.true`, {
          headers: H,
          cache: 'no-store',
        }),
      ])
      if (c.ok) {
        const rows: { emoji: string; total: number }[] = await c.json()
        const o: Record<string, number> = {}
        rows.forEach((r) => (o[r.emoji] = r.total))
        setCounts(o)
      }
      if (m.ok) {
        const rows: { emoji: string }[] = await m.json()
        setMine(rows[0]?.emoji || null)
      }
      if (cm.ok) {
        const rows: { id: string }[] = await cm.json()
        setCommentCount(Array.isArray(rows) ? rows.length : 0)
      }
    } catch {}
  }

  useEffect(() => {
    let live = true
    const dev = deviceId()
    fetchReactionBatched(postId, dev).then((res) => {
      if (!live) return
      setCounts(res.counts)
      setMine(res.mine)
      setCommentCount(res.commentCount)
    })
    return () => {
      live = false
    }
  }, [postId])

  useEffect(() => {
    if (!pickerOpen) return
    const closeOnOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutside)
    return () => document.removeEventListener('pointerdown', closeOnOutside)
  }, [pickerOpen])

  async function react(key: string, fromPicker = false) {
    setPickerOpen(false)
    const dev = deviceId()
    const prev = mine
    const next = !fromPicker && prev === key ? null : prev === key && fromPicker ? null : key

    setMine(next)
    setCounts((c) => {
      const n = { ...c }
      if (prev) n[prev] = Math.max(0, (n[prev] || 0) - 1)
      if (next) n[next] = (n[next] || 0) + 1
      return n
    })
    setMsg('')
    try {
      const res = next
        ? await fetch(`${SB_URL}/rest/v1/post_reactions?on_conflict=post_id,device_id`, {
            method: 'POST',
            headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify({ post_id: postId, device_id: dev, emoji: next }),
          })
        : await fetch(`${SB_URL}/rest/v1/post_reactions?post_id=eq.${postId}&device_id=eq.${dev}`, {
            method: 'DELETE',
            headers: H,
          })
      if (!res.ok) throw new Error()
    } catch {
      setMsg('❌ রিঅ্যাকশন সেভ করা যায়নি')
      loadSingle()
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchMoved.current = false
    longPressTriggered.current = false
    touchStartPos.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    }
    if (longPressTimer.current) clearTimeout(longPressTimer.current)
    longPressTimer.current = setTimeout(() => {
      if (!touchMoved.current) {
        longPressTriggered.current = true
        setPickerOpen(true)
        try {
          navigator.vibrate?.(15)
        } catch {}
      }
    }, 380)
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!touchStartPos.current) return
    const dx = Math.abs(e.touches[0].clientX - touchStartPos.current.x)
    const dy = Math.abs(e.touches[0].clientY - touchStartPos.current.y)
    if (dx > 12 || dy > 12) {
      touchMoved.current = true
      if (longPressTimer.current) clearTimeout(longPressTimer.current)
    }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (longPressTimer.current) clearTimeout(longPressTimer.current)
    if (longPressTriggered.current) {
      e.preventDefault()
      longPressTriggered.current = false
    }
  }

  function handleMouseEnter() {
    if (leaveTimer.current) clearTimeout(leaveTimer.current)
    hoverTimer.current = setTimeout(() => setPickerOpen(true), 320)
  }

  function handleMouseLeave() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    leaveTimer.current = setTimeout(() => setPickerOpen(false), 220)
  }

  async function handleToggleComments() {
    if (inlineComments) {
      const next = !commentsOpen
      setCommentsOpen(next)
      if (next && !commentsLoaded) {
        const list = await getApprovedComments(postId)
        setComments(list)
        setCommentCount(list.length)
        setCommentsLoaded(true)
      }
      return
    }

    const el = document.getElementById('comments-section')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      const ta = el.querySelector('textarea')
      if (ta) setTimeout(() => ta.focus(), 350)
    } else {
      window.location.href = `/post/${postId}#comments-section`
    }
  }

  async function submitComment() {
    const trimmed = cText.trim()
    if (trimmed.length < 3) {
      setCStatus('error')
      setCErr('মন্তব্য কমপক্ষে ৩ অক্ষরের হতে হবে।')
      return
    }
    if (!commentCheck.answer.trim()) {
      setCStatus('error')
      setCErr('মন্তব্য পাঠানোর আগে সহজ যাচাইয়ের উত্তর দিন।')
      return
    }
    setCBusy(true)
    setCStatus('idle')
    setCErr('')
    try {
      await addComment(postId, cName.trim() || 'নামহীন পাঠক', trimmed, null, commentCheck.payload)
      setCText('')
      commentCheck.reset()
      setCStatus('success')
    } catch (e) {
      setCStatus('error')
      setCErr(e instanceof Error ? e.message : 'মন্তব্য পাঠানো যায়নি।')
    }
    setCBusy(false)
  }

  async function submitReply(parentId: string) {
    const trimmed = rText.trim()
    if (trimmed.length < 2) return
    if (!replyCheck.answer.trim()) {
      setRStatus('error')
      setRErr('রিপ্লাই পাঠানোর আগে সহজ যাচাইয়ের উত্তর দিন।')
      return
    }
    setRBusy(true)
    setRStatus('idle')
    setRErr('')
    try {
      await addComment(postId, rName.trim() || 'নামহীন পাঠক', trimmed, parentId, replyCheck.payload)
      setRText('')
      replyCheck.reset()
      setRStatus('success')
      setTimeout(() => {
        setReplyTo(null)
        setRStatus('idle')
      }, 3000)
    } catch (e) {
      setRStatus('error')
      setRErr(e instanceof Error ? e.message : 'রিপ্লাই পাঠানো যায়নি।')
    }
    setRBusy(false)
  }

  async function share() {
    const url = `${window.location.origin}/post/${postId}`
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  if (!allowReactions && !allowComments && !allowShare) return null

  const totalReactions = Object.values(counts).reduce((sum, v) => sum + (v || 0), 0)
  const topReactions = REACTIONS.filter((r) => (counts[r.key] || 0) > 0)
    .sort((a, b) => (counts[b.key] || 0) - (counts[a.key] || 0))
    .slice(0, 3)

  const activeReaction = mine ? REACTIONS.find((r) => r.key === mine) : null
  const rootComments = comments.filter((c) => !c.parent_id)
  const getReplies = (pid: string) => comments.filter((c) => c.parent_id === pid)

  return (
    <div className={noTopBorder ? 'pt-1 relative' : 'mt-2 border-t border-[var(--theme-card-border)] pt-2.5 relative'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-4 sm:gap-5">
          {allowReactions && (
            <div
              ref={wrapperRef}
              className="relative"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              {pickerOpen && (
                <div
                  role="listbox"
                  aria-label="রিঅ্যাকশন বাছাই করুন"
                  className="hero-daylight-dark-surface absolute bottom-full left-0 mb-2.5 z-50 flex items-center gap-1 rounded-full border border-white/25 bg-slate-900/95 px-2.5 py-1.5 shadow-2xl backdrop-blur-2xl animate-in zoom-in-95 fade-in"
                >
                  {REACTIONS.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      title={r.label}
                      aria-label={r.label}
                      onClick={() => react(r.key, true)}
                      className={`flex size-9 sm:size-10 items-center justify-center rounded-full text-xl sm:text-2xl transition-transform hover:scale-125 active:scale-125 cursor-pointer ${
                        mine === r.key ? 'bg-white/20 ring-2 ring-cyan-400 scale-110' : ''
                      }`}
                    >
                      {r.icon}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (pickerOpen) {
                    setPickerOpen(false)
                    return
                  }
                  react(mine || 'love')
                }}
                title="ট্যাপ করুন অথবা চেপে ধরে রিয়েকশন বাছাই করুন"
                className={`inline-flex items-center gap-1.5 py-1.5 text-xs sm:text-sm font-semibold select-none touch-manipulation transition active:scale-95 cursor-pointer ${
                  activeReaction
                    ? 'text-rose-500 font-bold'
                    : 'text-[var(--theme-text-body)] hover:text-[var(--theme-text-title)]'
                }`}
              >
                {activeReaction ? (
                  <span className="text-base sm:text-lg leading-none">{activeReaction.icon}</span>
                ) : (
                  <Heart className="size-[18px]" aria-hidden="true" />
                )}
                <span className="tabular-nums">
                  {totalReactions > 0 ? toBn(totalReactions) : activeReaction ? activeReaction.label : 'রিয়েক্ট'}
                </span>
              </button>
            </div>
          )}

          {allowComments && (
            <button
              type="button"
              onClick={handleToggleComments}
              className={`inline-flex items-center gap-1.5 py-1.5 text-xs sm:text-sm font-semibold transition active:scale-95 cursor-pointer ${
                commentsOpen
                  ? 'text-[var(--theme-brand)] font-bold'
                  : 'text-[var(--theme-text-body)] hover:text-[var(--theme-text-title)]'
              }`}
            >
              <MessageCircle className="size-[18px]" aria-hidden="true" />
              <span className="tabular-nums">
                {commentCount > 0 ? toBn(commentCount) : 'মন্তব্য'}
              </span>
            </button>
          )}

          {allowShare && (
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-1.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--theme-text-body)] hover:text-[var(--theme-text-title)] transition active:scale-95 cursor-pointer"
            >
              {copied ? (
                <Check className="size-[18px] text-emerald-500" />
              ) : (
                <Share2 className="size-[18px]" aria-hidden="true" />
              )}
              <span>{copied ? 'কপি হয়েছে' : 'শেয়ার'}</span>
            </button>
          )}
        </div>

        {allowReactions && topReactions.length > 0 && (
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            aria-label="সব রিয়েকশন"
            className="flex items-center -space-x-1 cursor-pointer shrink-0"
          >
            {topReactions.map((r) => (
              <span
                key={r.key}
                className="flex size-5 items-center justify-center rounded-full bg-[var(--theme-card-bg)] ring-1 ring-[var(--theme-card-border)] text-xs shadow"
              >
                {r.icon}
              </span>
            ))}
          </button>
        )}
      </div>

      {msg && <p className="mt-1 text-xs text-rose-500 font-semibold">{msg}</p>}

      {inlineComments && allowComments && commentsOpen && (
        <div className="mt-3 pt-3 border-t border-[var(--theme-card-border)] space-y-3 animate-in fade-in">
          {rootComments.length > 0 ? (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {rootComments.map((c) => {
                const replies = getReplies(c.id)
                const isReplying = replyTo === c.id
                return (
                  <div key={c.id} className="space-y-1.5">
                    <div className="rounded-2xl bg-[var(--theme-brand-soft)] px-3 py-2 text-xs border border-[var(--theme-card-border)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[var(--theme-brand)]">{c.name || 'নামহীন পাঠক'}</span>
                        <span className="text-[10px] text-[var(--theme-text-body)] opacity-70">{timeAgo(c.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-line text-[var(--theme-text-body)] mt-0.5 leading-relaxed">
                        {c.message}
                      </p>
                    </div>
                    <div className="pl-2 flex items-center gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(isReplying ? null : c.id)
                          setRStatus('idle')
                        }}
                        className="font-semibold text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] cursor-pointer"
                      >
                        {isReplying ? 'বাতিল' : 'Reply'}
                      </button>
                    </div>

                    {isReplying && (
                      <div className="ml-4 p-2.5 rounded-xl bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] space-y-1.5 text-xs">
                        <input
                          className="w-full rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-input-bg,var(--theme-card-bg))] px-2.5 py-1 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-text-body)]/60 focus:outline-none focus:border-[var(--theme-brand)]"
                          placeholder="আপনার নাম (ঐচ্ছিক)"
                          value={rName}
                          onChange={(e) => setRName(e.target.value)}
                        />
                        <div className="flex gap-1.5">
                          <input
                            className="flex-1 rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-input-bg,var(--theme-card-bg))] px-2.5 py-1 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-text-body)]/60 focus:outline-none focus:border-[var(--theme-brand)]"
                            placeholder="রিপ্লাই লিখুন..."
                            value={rText}
                            onChange={(e) => setRText(e.target.value)}
                          />
                          <button
                            type="button"
                            disabled={rBusy || !rText.trim()}
                            onClick={() => submitReply(c.id)}
                            style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                            className="rounded-lg bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] px-2.5 py-1 text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            <CornerDownRight className="size-3.5" />
                          </button>
                        </div>
                        <HumanVerification
                          idPrefix={`inline-reply-${postId}`}
                          challenge={replyCheck.challenge}
                          answer={replyCheck.answer}
                          onAnswerChange={replyCheck.setAnswer}
                          website={replyCheck.website}
                          onWebsiteChange={replyCheck.setWebsite}
                          onRefresh={replyCheck.refresh}
                          compact
                        />
                        {rStatus === 'error' && (
                          <p className="text-[11px] text-rose-500 font-semibold">{rErr}</p>
                        )}
                        {rStatus === 'success' && (
                          <p className="text-[11px] text-emerald-600 font-semibold">✓ অনুমোদনের পর দেখা যাবে</p>
                        )}
                      </div>
                    )}

                    {replies.length > 0 && (
                      <div className="ml-5 space-y-1.5 border-l-2 border-[var(--theme-brand)] pl-2.5">
                        {replies.map((r) => (
                          <div key={r.id} className="rounded-xl bg-[var(--theme-card-bg)] px-2.5 py-1.5 text-xs border border-[var(--theme-card-border)]">
                            <p className="font-bold text-[11px] text-[var(--theme-brand)] flex justify-between">
                              <span>{r.name || 'নামহীন পাঠক'}</span>
                              <span className="text-[10px] text-[var(--theme-text-body)] opacity-70 font-normal">
                                {timeAgo(r.created_at)}
                              </span>
                            </p>
                            <p className="whitespace-pre-line text-[var(--theme-text-body)] mt-0.5">{r.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-xs text-[var(--theme-text-body)] opacity-75">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন!</p>
          )}

          <div className="space-y-1.5">
            <input
              className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-input-bg,var(--theme-card-bg))] px-3 py-1.5 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-text-body)]/60 focus:outline-none focus:border-[var(--theme-brand)]"
              placeholder="আপনার নাম (ঐচ্ছিক)"
              maxLength={60}
              value={cName}
              onChange={(e) => setCName(e.target.value)}
            />
            <HumanVerification
              idPrefix={`inline-comment-${postId}`}
              challenge={commentCheck.challenge}
              answer={commentCheck.answer}
              onAnswerChange={commentCheck.setAnswer}
              website={commentCheck.website}
              onWebsiteChange={commentCheck.setWebsite}
              onRefresh={commentCheck.refresh}
              compact
            />
            <div className="flex items-center gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)]">
                <User className="size-4" />
              </div>
              <input
                className="flex-1 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-input-bg,var(--theme-card-bg))] px-3.5 py-2 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-text-body)]/60 focus:outline-none focus:border-[var(--theme-brand)]"
                placeholder="মন্তব্য লিখুন..."
                maxLength={1000}
                value={cText}
                onChange={(e) => setCText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    submitComment()
                  }
                }}
              />
              <button
                type="button"
                disabled={cBusy || !cText.trim()}
                onClick={submitComment}
                aria-label="মন্তব্য পাঠান"
                style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] disabled:opacity-40 cursor-pointer transition"
              >
                <Send className="size-3.5" />
              </button>
            </div>
            {cStatus === 'success' && (
              <p className="text-[11px] text-emerald-600 font-semibold">
                ✅ আপনার মন্তব্য জমা হয়েছে! অনুমোদনের পর এখানে দেখাবে।
              </p>
            )}
            {cStatus === 'error' && (
              <p className="text-[11px] text-rose-500 font-semibold">❌ {cErr}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
