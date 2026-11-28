'use client'

import React, { useState } from 'react'
import { addComment, type PublicComment } from '@/lib/sb'
import { HumanVerification, useHumanVerification } from './human-verification'
import {
  MessageSquare,
  CornerDownRight,
  Send,
  User,
  CheckCircle2,
  Info,
} from 'lucide-react'
import { useLang } from '@/lib/i18n'

function timeAgo(iso: string, lang: 'bn' | 'en') {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  const n = (x: number) =>
    Math.floor(x).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')
  if (s < 60) return lang === 'bn' ? 'এইমাত্র' : 'Just now'
  if (s < 3600) return lang === 'bn' ? `${n(s / 60)} মিনিট আগে` : `${n(s / 60)} minutes ago`
  if (s < 86400) return lang === 'bn' ? `${n(s / 3600)} ঘণ্টা আগে` : `${n(s / 3600)} hours ago`
  if (s < 86400 * 30) return lang === 'bn' ? `${n(s / 86400)} দিন আগে` : `${n(s / 86400)} days ago`
  if (s < 86400 * 365) return lang === 'bn' ? `${n(s / (86400 * 30))} মাস আগে` : `${n(s / (86400 * 30))} months ago`
  return lang === 'bn' ? `${n(s / (86400 * 365))} বছর আগে` : `${n(s / (86400 * 365))} years ago`
}

export function CommentForm({
  postId,
  initialComments = [],
}: {
  postId: string
  initialComments?: PublicComment[]
}) {
  const { lang, pick } = useLang()
  const [comments] = useState<PublicComment[]>(initialComments)
  const commentCheck = useHumanVerification()
  const replyCheck = useHumanVerification()

  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [msgStatus, setMsgStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errMsg, setErrMsg] = useState('')

  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyName, setReplyName] = useState('')
  const [replyMessage, setReplyMessage] = useState('')
  const [replyBusy, setReplyBusy] = useState(false)
  const [replyStatus, setReplyStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [replyErrMsg, setReplyErrMsg] = useState('')

  async function handleSendComment() {
    const trimmed = message.trim()
    if (!trimmed) return
    if (trimmed.length < 3) {
      setMsgStatus('error')
      setErrMsg(pick('মন্তব্যে অন্তত ৩টি অক্ষর থাকতে হবে।', 'Comments must contain at least 3 characters.'))
      return
    }
    if (!commentCheck.answer.trim()) {
      setMsgStatus('error')
      setErrMsg(pick('মন্তব্য জমা দেওয়ার আগে যাচাইয়ের প্রশ্নটির উত্তর দিন।', 'Please answer the verification question before submitting your comment.'))
      return
    }

    setBusy(true)
    setMsgStatus('idle')
    setErrMsg('')

    try {
      await addComment(postId, name.trim() || (lang === 'bn' ? 'নামহীন পাঠক' : 'Anonymous reader'), trimmed, null, commentCheck.payload)
      setName('')
      setMessage('')
      commentCheck.reset()
      setMsgStatus('success')
    } catch (e) {
      setMsgStatus('error')
      setErrMsg(e instanceof Error ? e.message : pick('মন্তব্য জমা দেওয়া সম্ভব হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।', 'The comment could not be submitted. Please try again.'))
    }
    setBusy(false)
  }

  async function handleSendReply(parentId: string) {
    const trimmed = replyMessage.trim()
    if (!trimmed) return
    if (trimmed.length < 2) {
      setReplyStatus('error')
      setReplyErrMsg(pick('উত্তরটি অত্যন্ত সংক্ষিপ্ত।', 'The reply is too short.'))
      return
    }
    if (!replyCheck.answer.trim()) {
      setReplyStatus('error')
      setReplyErrMsg(pick('উত্তর জমা দেওয়ার আগে যাচাইয়ের প্রশ্নটির উত্তর দিন।', 'Please answer the verification question before submitting your reply.'))
      return
    }

    setReplyBusy(true)
    setReplyStatus('idle')
    setReplyErrMsg('')

    try {
      await addComment(
        postId,
        replyName.trim() || (lang === 'bn' ? 'নামহীন পাঠক' : 'Anonymous reader'),
        trimmed,
        parentId,
        replyCheck.payload
      )
      setReplyMessage('')
      setReplyName('')
      replyCheck.reset()
      setReplyStatus('success')
      setTimeout(() => {
        setReplyingTo(null)
        setReplyStatus('idle')
      }, 4000)
    } catch (e) {
      setReplyStatus('error')
      setReplyErrMsg(e instanceof Error ? e.message : pick('উত্তর জমা দেওয়া সম্ভব হয়নি।', 'The reply could not be submitted.'))
    }
    setReplyBusy(false)
  }

  const rootComments = comments.filter((c) => !c.parent_id)
  const getReplies = (parentId: string) => comments.filter((c) => c.parent_id === parentId)

  const inputCls =
    'w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] px-3.5 py-2 text-xs bg-[var(--theme-input-bg,var(--theme-card-bg))] text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)] transition-colors'

  return (
    <div className="space-y-6 pt-2 text-[var(--theme-text-body)]" id="comments-section">
      <div className="flex items-center justify-between border-b border-[var(--theme-card-border)] pb-2.5">
        <h3 className="font-serif text-lg font-bold text-[var(--theme-text-title)] flex items-center gap-2">
          <MessageSquare className="size-5 text-[var(--theme-brand)]" />
          <span>{pick('মন্তব্য ও আলোচনা', 'Comments and Discussion')} ({comments.length})</span>
        </h3>
      </div>

      <div className="space-y-4">
        {rootComments.map((c) => {
          const replies = getReplies(c.id)
          const isReplying = replyingTo === c.id

          return (
            <div key={c.id} className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-4 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-full bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)] font-bold flex items-center justify-center text-xs">
                    {(c.name || 'ন').charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[var(--theme-text-title)]">{c.name || pick('নামহীন পাঠক', 'Anonymous reader')}</p>
                    <p className="text-[10px] text-[var(--theme-text-muted)]">{timeAgo(c.created_at, lang)}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(isReplying ? null : c.id)
                    setReplyStatus('idle')
                    setReplyErrMsg('')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--theme-card-bg)] hover:bg-[var(--theme-brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--theme-brand)] border border-[var(--theme-card-border)] transition-colors cursor-pointer"
                >
                  <CornerDownRight className="size-3" />
                  <span>{isReplying ? pick('বাতিল করুন', 'Cancel') : pick('উত্তর দিন', 'Reply')}</span>
                </button>
              </div>

              <p className="whitespace-pre-line text-sm text-[var(--theme-text-body)] leading-relaxed pl-1">
                {c.message}
              </p>

              {isReplying && (
                <div className="mt-3 rounded-2xl border border-[var(--theme-brand)]/40 bg-[var(--theme-card-bg)] p-3.5 space-y-2.5 animate-in fade-in">
                  <p className="text-xs font-bold text-[var(--theme-brand)] flex items-center gap-1">
                    <CornerDownRight className="size-3.5" />
                    <span>{pick(`${c.name || 'পাঠক'}-এর মন্তব্যের উত্তর লিখুন:`, `Reply to ${c.name || 'reader'}:`)}</span>
                  </p>
                  <input
                    className={inputCls}
                    placeholder={pick('আপনার নাম (ঐচ্ছিক)', 'Your name (optional)')}
                    maxLength={60}
                    value={replyName}
                    onChange={(e) => setReplyName(e.target.value)}
                  />
                  <textarea
                    rows={2}
                    maxLength={1000}
                    className={inputCls}
                    placeholder={pick('আপনার উত্তর লিখুন', 'Write your reply')}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                  />
                  <HumanVerification
                    idPrefix={`comment-reply-${c.id}`}
                    challenge={replyCheck.challenge}
                    answer={replyCheck.answer}
                    onAnswerChange={replyCheck.setAnswer}
                    website={replyCheck.website}
                    onWebsiteChange={replyCheck.setWebsite}
                    onRefresh={replyCheck.refresh}
                    compact
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSendReply(c.id)}
                      disabled={replyBusy || !replyMessage.trim()}
                      className="inline-flex items-center gap-1 rounded-xl bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] text-[var(--theme-brand-contrast,white)] px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-xs"
                    >
                      <Send className="size-3" />
                      <span>{replyBusy ? pick('জমা দেওয়া হচ্ছে…', 'Submitting…') : pick('উত্তর জমা দিন', 'Submit reply')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      className="text-xs text-[var(--theme-text-muted)] hover:underline px-2 cursor-pointer"
                    >
                      {pick('বাতিল করুন', 'Cancel')}
                    </button>
                  </div>

                  {replyStatus === 'success' && (
                    <div className="flex items-start gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 p-2 text-xs font-semibold animate-in fade-in">
                      <CheckCircle2 className="size-3.5 shrink-0 mt-0.5" />
                      <span>{pick('আপনার উত্তর জমা হয়েছে। মডারেশন পর্যালোচনার পর এটি প্রকাশিত হবে।', 'Your reply has been submitted and will appear after moderation.')}</span>
                    </div>
                  )}

                  {replyStatus === 'error' && (
                    <p className="text-xs font-semibold text-rose-600 bg-rose-500/15 p-2 rounded-xl border border-rose-500/40">
                      ❌ {replyErrMsg}
                    </p>
                  )}
                </div>
              )}

              {replies.length > 0 && (
                <div className="mt-3 space-y-2.5 border-l-2 border-[var(--theme-brand)] pl-3 sm:pl-4 pt-1">
                  {replies.map((r) => (
                    <div key={r.id} className="rounded-xl bg-[var(--theme-card-bg)] p-2.5 border border-[var(--theme-card-border)] space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-xs text-[var(--theme-brand)] flex items-center gap-1">
                          <User className="size-3" />
                          <span>{r.name || pick('নামহীন পাঠক', 'Anonymous reader')}</span>
                        </p>
                        <span className="text-[10px] text-[var(--theme-text-muted)]">{timeAgo(r.created_at, lang)}</span>
                      </div>
                      <p className="whitespace-pre-line text-xs text-[var(--theme-text-body)] pl-4">
                        {r.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {rootComments.length === 0 && (
          <p className="text-center text-xs text-[var(--theme-text-muted)] py-6 bg-[var(--theme-surface-2)] rounded-2xl border border-dashed border-[var(--theme-card-border)]">
            {pick('এখনো কোনো মন্তব্য নেই। প্রথম গঠনমূলক মন্তব্যটি আপনিই যোগ করুন।', 'There are no comments yet. Be the first to share a constructive comment.')}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-[var(--theme-text-title)]">{pick('আপনার গঠনমূলক মন্তব্য লিখুন:', 'Write a constructive comment:')}</h4>
          <span className="text-[11px] text-[var(--theme-text-muted)]">{message.length}/১০০০</span>
        </div>

        <input
          className={inputCls}
          placeholder={pick('আপনার নাম (ঐচ্ছিক)', 'Your name (optional)')}
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className={inputCls}
          rows={3}
          maxLength={1000}
          placeholder={pick('সংবাদ সম্পর্কে আপনার মতামত লিখুন', 'Write your comment about the article')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <HumanVerification
          idPrefix={`comment-${postId}`}
          challenge={commentCheck.challenge}
          answer={commentCheck.answer}
          onAnswerChange={commentCheck.setAnswer}
          website={commentCheck.website}
          onWebsiteChange={commentCheck.setWebsite}
          onRefresh={commentCheck.refresh}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleSendComment}
            disabled={busy || !message.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] text-[var(--theme-brand-contrast,white)] px-5 py-2.5 text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-sm active:scale-95"
          >
            <Send className="size-3.5" />
            <span>{busy ? pick('জমা দেওয়া হচ্ছে…', 'Submitting…') : pick('মন্তব্য জমা দিন', 'Submit comment')}</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--theme-text-muted)]">
            <Info className="size-3.5 text-[var(--theme-brand)] shrink-0" />
            <span>{pick('প্রকাশের আগে মন্তব্যটি মডারেটরের পর্যালোচনার জন্য পাঠানো হবে।', 'Comments are reviewed by a moderator before publication.')}</span>
          </div>
        </div>

        {msgStatus === 'success' && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-3.5 text-xs text-emerald-700 dark:text-emerald-300 animate-in fade-in">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">{pick('আপনার মন্তব্য জমা হয়েছে।', 'Your comment has been submitted.')}</p>
              <p className="opacity-90 leading-relaxed">
                {pick('মডারেশন পর্যালোচনা সম্পন্ন হলে মন্তব্যটি এখানে প্রদর্শিত হবে।', 'Your comment will appear here after moderation review.')}
              </p>
            </div>
          </div>
        )}

        {msgStatus === 'error' && (
          <p className="text-xs font-semibold text-center text-rose-600 bg-rose-500/15 p-2.5 rounded-xl border border-rose-500/40">
            ❌ {errMsg}
          </p>
        )}
      </div>
    </div>
  )
}
