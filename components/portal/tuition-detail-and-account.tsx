'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Heart,
  LogIn,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Send,
  Trash2,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import { updateMyProfile, uploadImage, type Profile } from '@/lib/sb'
import {
  ALL_TUITION_SUBJECTS,
  PREFERRED_TIMES,
  STREAM_LABELS_BN,
  SUBJECT_GROUPS,
  TANGAIL_AREAS,
  TUITION_CLASSES,
  TUITION_DISTRICTS,
  TUITION_MEDIUMS,
  TUITION_STREAMS,
  TUTORING_STYLES,
  deleteMyTuitionPost,
  deleteMyTutorProfile,
  getMyTuitionPosts,
  getMyTutorProfile,
  getTutorDisplayCode,
  inferStreamsFromSubjects,
  saveMyTuitionPost,
  submitTutorContact,
  upsertMyTutorProfile,
  type TuitionPost,
  type TutorProfile,
} from '@/lib/tuition'

async function shrinkAvatar(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file
  }
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 700 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    if (typeof bmp.close === 'function') bmp.close()
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.85))
  } catch {
    return file
  }
}

export function TutorDetailView({
  tutor,
  token,
  onBack,
  onFilterBySubject,
  onFilterByClass,
  onFilterByArea,
}: {
  tutor: TutorProfile
  token: string | null
  onBack: () => void
  onFilterBySubject: (sub: string) => void
  onFilterByClass: (cls: string) => void
  onFilterByArea: (area: string) => void
}) {
  const [detailTab, setDetailTab] = useState<'tuition' | 'classes' | 'areas' | 'education'>('tuition')
  const [contactOpen, setContactOpen] = useState(false)
  const [senderName, setSenderName] = useState('')
  const [senderPhone, setSenderPhone] = useState('')
  const [detailsInfo, setDetailsInfo] = useState('')
  const [sending, setSending] = useState(false)
  const [contactMsg, setContactMsg] = useState('')

  const tutorCode = getTutorDisplayCode(tutor)
  const inferredStreams = inferStreamsFromSubjects(tutor.subjects || [], tutor.streams || [])
  const areasList = (tutor.preferred_area || 'সন্তোষ, টাঙ্গাইল সদর')
    .split(/[,/|]+/)
    .map((a) => a.trim())
    .filter(Boolean)

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!senderName.trim() || !senderPhone.trim()) {
      setContactMsg('❌ আপনার নাম এবং মোবাইল নম্বর লিখুন।')
      return
    }
    setSending(true)
    setContactMsg('')
    try {
      await submitTutorContact(token, {
        tutor_id: tutor.id,
        tutor_name: tutor.full_name,
        sender_name: senderName.trim(),
        sender_phone: senderPhone.trim(),
        details: detailsInfo.trim() || null,
      })
      setContactMsg('✅ আপনার অনুরোধ পাঠানো হয়েছে! টিউটর ও অ্যাডমিন আপনার তথ্য পেয়েছেন।')
      setSenderName('')
      setSenderPhone('')
      setDetailsInfo('')
    } catch (err) {
      setContactMsg('❌ ' + (err instanceof Error ? err.message : 'অনুরোধ পাঠানো যায়নি'))
    }
    setSending(false)
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--theme-text-title)] hover:border-purple-600 cursor-pointer"
      >
        <ArrowLeft className="size-3.5" />
        <span>টিউটর তালিকায় ফিরুন</span>
      </button>

      {/* প্রোফাইল হেডার কার্ড */}
      <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            {tutor.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tutor.avatar_url}
                alt={tutor.full_name}
                className="size-24 sm:size-28 rounded-full object-cover object-top ring-4 ring-purple-600/20 border-2 border-purple-600 bg-white shadow"
              />
            ) : (
              <div className="size-24 sm:size-28 rounded-full bg-gradient-to-br from-purple-700 to-fuchsia-600 text-white flex items-center justify-center text-3xl font-black ring-4 ring-purple-600/20 shadow">
                {(tutor.full_name || 'T').charAt(0)}
              </div>
            )}
            {tutor.is_mbstu_student !== false && (
              <span
                title="Verified MBSTU Student"
                className="absolute -bottom-1 right-0 rounded-full bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-extrabold border-2 border-white shadow"
              >
                MBSTU
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 font-mono">
              {tutorCode}
            </span>
            {tutor.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 px-2.5 py-0.5">
                <Heart className="size-3 fill-current" /> Featured
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                tutor.is_available
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tutor.is_available ? '✓ টিউশন নিতে আগ্রহী' : 'বর্তমানে ব্যস্ত'}
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-[var(--theme-text-title)] flex items-center justify-center gap-1.5">
              <span>{tutor.full_name}</span>
              <CheckCircle2 className="size-5 fill-emerald-600 text-white shrink-0" />
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[var(--theme-text-body)] opacity-85">
              {tutor.university_name || 'MBSTU'} · বিভাগ: <b>{tutor.department}</b> · সেশন:{' '}
              <b>{tutor.session_batch}</b>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--theme-text-body)] opacity-80 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5 text-rose-500" />
                {tutor.preferred_area || tutor.district || 'সন্তোষ, টাঙ্গাইল'}
              </span>
              {tutor.gender && <span>· {tutor.gender}</span>}
              {tutor.education_hsc && <span>· HSC</span>}
            </div>
          </div>

          <div className="w-full max-w-md space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setContactMsg('')
                setContactOpen(true)
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:opacity-95 text-white py-3 px-4 text-sm font-extrabold shadow-md cursor-pointer transition"
            >
              <Send className="size-4" />
              <span>Contact This Tutor</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {tutor.phone && (
                <a
                  href={`tel:${tutor.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 px-3 text-xs font-bold transition"
                >
                  <Phone className="size-3.5" />
                  <span>{tutor.phone}</span>
                </a>
              )}
              {tutor.email && (
                <a
                  href={`mailto:${tutor.email}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] py-2 px-3 text-xs font-bold hover:border-purple-600 transition"
                >
                  <Mail className="size-3.5 text-purple-600" />
                  <span>ইমেইল করুন</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* ৪টি স্ট্যাটাস বক্স */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[var(--theme-card-border)]">
          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
              Expected Salary
            </span>
            <span className="mt-0.5 block text-sm font-black text-[var(--theme-text-title)]">
              {tutor.expected_salary}
            </span>
          </div>
          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
              Current Salary
            </span>
            <span className="mt-0.5 block text-sm font-black text-[var(--theme-text-title)]">
              {tutor.current_salary || 'উল্লেখ নেই'}
            </span>
          </div>
          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
              Experience
            </span>
            <span className="mt-0.5 block text-sm font-black text-[var(--theme-text-title)]">
              {tutor.experience || 'অভিজ্ঞ'}
            </span>
          </div>
          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3">
            <span className="block text-[10px] font-bold uppercase tracking-wider opacity-65">
              Days / Week
            </span>
            <span className="mt-0.5 block text-sm font-black text-[var(--theme-text-title)]">
              {tutor.days_per_week || '3 Days/Week'}
            </span>
          </div>
        </div>
      </div>

      {/* ৪টি ডিটেইল ট্যাব */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {(
          [
            { k: 'tuition', l: 'Tuition' },
            { k: 'classes', l: 'Classes & Subjects' },
            { k: 'areas', l: 'Areas' },
            { k: 'education', l: 'Education' },
          ] as const
        ).map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setDetailTab(t.k)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold border transition cursor-pointer ${
              detailTab === t.k
                ? 'bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-purple-700 shadow'
                : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {detailTab === 'tuition' && (
        <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 space-y-4">
          <h2 className="text-base font-black text-[var(--theme-text-title)] flex items-center gap-2">
            <BookOpen className="size-4.5 text-purple-600" />
            <span>Tuition Preferences</span>
          </h2>

          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 space-y-1">
            <span className="text-[11px] font-bold opacity-70">Availability</span>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              <span>{tutor.is_available ? 'Available for new tuition' : 'Currently busy'}</span>
            </p>
          </div>

          {tutor.preferred_times && tutor.preferred_times.length > 0 && (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 space-y-2">
              <span className="text-[11px] font-bold opacity-70 flex items-center gap-1">
                <Clock className="size-3.5" /> Preferred Time
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tutor.preferred_times.map((tm) => (
                  <span
                    key={tm}
                    className="rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] px-3 py-1 text-xs font-bold"
                  >
                    {tm}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 space-y-2">
              <span className="text-[11px] font-bold opacity-70">Medium</span>
              <div className="flex flex-wrap gap-1.5">
                {(tutor.mediums && tutor.mediums.length ? tutor.mediums : ['Bangla Medium']).map(
                  (m) => (
                    <span
                      key={m}
                      className="rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] px-3 py-1 text-xs font-bold"
                    >
                      {m}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 space-y-2">
              <span className="text-[11px] font-bold opacity-70">Tutoring Style</span>
              <div className="flex flex-wrap gap-1.5">
                {(tutor.tutoring_styles && tutor.tutoring_styles.length
                  ? tutor.tutoring_styles
                  : ['Private']
                ).map((st) => (
                  <span
                    key={st}
                    className="rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] px-3 py-1 text-xs font-bold"
                  >
                    {st}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {tutor.bio && (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5 space-y-1">
              <span className="text-[11px] font-bold opacity-70">পরিচিতি ও পড়ানোর ধরন</span>
              <p className="text-xs sm:text-sm whitespace-pre-line leading-relaxed text-[var(--theme-text-body)]">
                {tutor.bio}
              </p>
            </div>
          )}
        </div>
      )}

      {detailTab === 'classes' && (
        <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 space-y-4">
          <h2 className="text-base font-black text-[var(--theme-text-title)]">
            Classes &amp; Subjects
          </h2>

          {inferredStreams.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold opacity-75">কম্বাইন্ড বিভাগ / স্ট্রিম:</span>
              <div className="flex flex-wrap gap-1.5">
                {inferredStreams.map((st) => (
                  <span
                    key={st}
                    className="rounded-full bg-purple-600/10 border border-purple-600/30 px-3 py-1 text-xs font-bold text-purple-700 dark:text-purple-300"
                  >
                    {STREAM_LABELS_BN[st] || st}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <span className="text-xs font-bold opacity-75">
              যেসব ক্লাস পড়ান ({tutor.classes.length}টি) — ক্লিক করে ফিল্টার করুন:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {tutor.classes.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => onFilterByClass(cls)}
                  className="rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 cursor-pointer"
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--theme-card-border)]">
            <span className="text-xs font-bold opacity-75">
              পড়ানোর বিষয়সমূহ ({tutor.subjects.length}টি) — ক্লিক করে ফিল্টার করুন:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {tutor.subjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => onFilterBySubject(sub)}
                  className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 text-xs font-bold text-[var(--theme-text-title)] hover:border-purple-600 cursor-pointer"
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {detailTab === 'areas' && (
        <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[var(--theme-text-title)] flex items-center gap-1.5">
              <MapPin className="size-4.5 text-rose-500" />
              <span>Where they teach</span>
            </h2>
            <span className="rounded-full bg-[var(--theme-surface-2)] border border-[var(--theme-card-border)] px-3 py-0.5 text-xs font-bold">
              {tutor.district || 'Tangail'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {areasList.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => onFilterByArea(area)}
                className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 text-xs font-bold text-[var(--theme-text-title)] hover:border-purple-600 cursor-pointer"
              >
                {area}
              </button>
            ))}
          </div>
        </div>
      )}

      {detailTab === 'education' && (
        <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-5 space-y-3">
          <h2 className="text-base font-black text-[var(--theme-text-title)] flex items-center gap-1.5">
            <GraduationCap className="size-5 text-purple-600" />
            <span>Education</span>
          </h2>

          <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-4 space-y-1">
            <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
              ● Graduation / University
            </span>
            <p className="text-sm font-black text-[var(--theme-text-title)]">
              {tutor.university_name || 'Mawlana Bhashani Science and Technology University (MBSTU)'}
            </p>
            <p className="text-xs font-semibold opacity-80">
              বিভাগ: {tutor.department} · সেশন / ব্যাচ: {tutor.session_batch}
            </p>
          </div>

          {tutor.education_hsc && (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-4 space-y-1">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                ● HSC / A Level
              </span>
              <p className="text-xs sm:text-sm font-bold text-[var(--theme-text-title)]">
                {tutor.education_hsc}
              </p>
            </div>
          )}

          {tutor.education_ssc && (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-4 space-y-1">
              <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                ● SSC / O Level
              </span>
              <p className="text-xs sm:text-sm font-bold text-[var(--theme-text-title)]">
                {tutor.education_ssc}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Contact This Tutor Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white shadow-2xl border border-white/20 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                Contact Now
              </span>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="rounded-full bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="size-4" />
              </button>
            </div>

            <div>
              <h3 className="text-lg font-black">Contact with {tutor.full_name}</h3>
              <p className="text-xs text-white/75 mt-0.5">
                আপনার তথ্য পাঠালে টিউটর ও অ্যাডমিন দ্রুত যোগাযোগ করবেন।
              </p>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">আপনার নাম *</label>
                <input
                  required
                  className="w-full rounded-xl bg-white/95 text-slate-900 px-3.5 py-2.5 text-sm focus:outline-none"
                  placeholder="আপনার পূর্ণ নাম"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                />
              </div>
              <div>
                <label className="font-bold block mb-1">মোবাইল নম্বর *</label>
                <input
                  required
                  type="tel"
                  className="w-full rounded-xl bg-white/95 text-slate-900 px-3.5 py-2.5 text-sm focus:outline-none"
                  placeholder="017XXXXXXXX"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="font-bold block mb-1">বিস্তারিত তথ্য</label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl bg-white/95 text-slate-900 px-3.5 py-2.5 text-sm focus:outline-none"
                  placeholder="ক্লাস, বিষয়, লোকেশন ও সময় লিখুন..."
                  value={detailsInfo}
                  onChange={(e) => setDetailsInfo(e.target.value)}
                />
              </div>

              {contactMsg && (
                <p
                  className={`text-xs font-bold text-center ${
                    contactMsg.startsWith('✅') ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {contactMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:opacity-95 py-3 text-sm font-extrabold text-white shadow cursor-pointer disabled:opacity-50"
              >
                {sending ? 'পাঠানো হচ্ছে...' : 'Submit'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export function StudentTuitionAccountPanel({
  token,
  me,
  authChecked,
  onRefreshPublic,
  onProfileUpdated,
  initialSubTab = 'tutor_form',
}: {
  token: string
  me: Profile | null
  authChecked: boolean
  onRefreshPublic: () => Promise<void>
  onProfileUpdated: (next: Profile) => void
  initialSubTab?: 'tutor_form' | 'tuition_form'
}) {
  const isStudent = Boolean(me && me.user_type === 'student' && me.approved)
  const [subTab, setSubTab] = useState<'tutor_form' | 'tuition_form'>(initialSubTab)
  const [myTutor, setMyTutor] = useState<TutorProfile | null>(null)
  const [myPosts, setMyPosts] = useState<TuitionPost[]>([])
  const [loadedMine, setLoadedMine] = useState(false)

  // টিউটর ফর্ম
  const [tDept, setTDept] = useState('')
  const [tSession, setTSession] = useState('')
  const [tPhone, setTPhone] = useState('')
  const [tEmail, setTEmail] = useState('')
  const [tGender, setTGender] = useState('Male')
  const [tUniversity, setTUniversity] = useState('MBSTU')
  const [tDistrict, setTDistrict] = useState('Tangail')
  const [tArea, setTArea] = useState('সন্তোষ (MBSTU)')
  const [tMediums, setTMediums] = useState<string[]>(['Bangla Medium'])
  const [tStyles, setTStyles] = useState<string[]>(['Private'])
  const [tTimes, setTTimes] = useState<string[]>(['Afternoon', 'Evening'])
  const [tDays, setTDays] = useState('3 Days/Week')
  const [tStreams, setTStreams] = useState<string[]>(['Science'])
  const [tSubjects, setTSubjects] = useState<string[]>([])
  const [tCustomSubjects, setTCustomSubjects] = useState('')
  const [tClasses, setTClasses] = useState<string[]>([])
  const [tExpectedSalary, setTExpectedSalary] = useState('')
  const [tCurrentSalary, setTCurrentSalary] = useState('')
  const [tExperience, setTExperience] = useState('')
  const [tHsc, setTHsc] = useState('')
  const [tSsc, setTSsc] = useState('')
  const [tBio, setTBio] = useState('')
  const [tAvailable, setTAvailable] = useState(true)

  // টিউশন পোস্ট ফর্ম
  const [editPostId, setEditPostId] = useState<string | null>(null)
  const [pTitle, setPTitle] = useState('')
  const [pMedium, setPMedium] = useState('Bangla Medium')
  const [pType, setPType] = useState('Home Tutoring')
  const [pGender, setPGender] = useState('Any')
  const [pStream, setPStream] = useState('Science')
  const [pSubjects, setPSubjects] = useState<string[]>([])
  const [pCustomSubjects, setPCustomSubjects] = useState('')
  const [pClass, setPClass] = useState('Class 9')
  const [pSalary, setPSalary] = useState('')
  const [pDays, setPDays] = useState('3 Days/Week')
  const [pDuration, setPDuration] = useState('1.5 Hours')
  const [pStudents, setPStudents] = useState('1')
  const [pDistrict, setPDistrict] = useState('Tangail')
  const [pLocation, setPLocation] = useState('')
  const [pPhone, setPPhone] = useState('')
  const [pMbstuOnly, setPMbstuOnly] = useState(true)
  const [pDetails, setPDetails] = useState('')

  const [busy, setBusy] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setSubTab(initialSubTab)
  }, [initialSubTab])

  const syncForm = useCallback((profile: Profile, existing: TutorProfile | null) => {
    if (existing) {
      setTDept(existing.department || profile.department || '')
      setTSession(existing.session_batch || profile.batch || '')
      setTPhone(existing.phone || profile.phone || '')
      setTEmail(existing.email || profile.email || '')
      setTGender(existing.gender || 'Male')
      setTUniversity(existing.university_name || 'MBSTU')
      setTDistrict(existing.district || 'Tangail')
      setTArea(existing.preferred_area || 'সন্তোষ (MBSTU)')
      setTMediums(existing.mediums?.length ? existing.mediums : ['Bangla Medium'])
      setTStyles(existing.tutoring_styles?.length ? existing.tutoring_styles : ['Private'])
      setTTimes(existing.preferred_times?.length ? existing.preferred_times : ['Afternoon', 'Evening'])
      setTDays(existing.days_per_week || '3 Days/Week')
      setTStreams(existing.streams?.length ? existing.streams : ['Science'])
      const known = existing.subjects.filter((s) => ALL_TUITION_SUBJECTS.includes(s))
      const extra = existing.subjects.filter((s) => !ALL_TUITION_SUBJECTS.includes(s))
      setTSubjects(known)
      setTCustomSubjects(extra.join(', '))
      setTClasses(existing.classes || [])
      setTExpectedSalary(existing.expected_salary || '')
      setTCurrentSalary(existing.current_salary || '')
      setTExperience(existing.experience || '')
      setTHsc(existing.education_hsc || '')
      setTSsc(existing.education_ssc || '')
      setTBio(existing.bio || '')
      setTAvailable(existing.is_available !== false)
    } else {
      setTDept(profile.department || '')
      setTSession(profile.batch || '')
      setTPhone(profile.phone || '')
      setTEmail(profile.email || '')
      setTArea('সন্তোষ (MBSTU), টাঙ্গাইল সদর')
    }
    setPPhone(profile.phone || '')
  }, [])

  useEffect(() => {
    if (!me || !token || !isStudent || loadedMine) return
    ;(async () => {
      const [mine, myP] = await Promise.all([
        getMyTutorProfile(token, me.id),
        getMyTuitionPosts(token, me.id),
      ])
      setMyTutor(mine)
      setMyPosts(myP)
      syncForm(me, mine)
      setLoadedMine(true)
    })()
  }, [me, token, isStudent, loadedMine, syncForm])

  async function handleQuickAvatar(file: File | null) {
    if (!file || !me || !token) return
    setAvatarBusy(true)
    setMsg('')
    try {
      const url = await uploadImage(token, await shrinkAvatar(file))
      await updateMyProfile(token, me.id, { avatar_url: url })
      onProfileUpdated({ ...me, avatar_url: url })
      setMsg('✅ ছবি আপলোড হয়েছে! এটি আপনার টিউটর প্রোফাইলে অটো যুক্ত থাকবে।')
    } catch (e) {
      setMsg('❌ ' + (e instanceof Error ? e.message : 'ছবি আপলোড করা যায়নি'))
    }
    setAvatarBusy(false)
  }

  async function handleSaveTutor(e: React.FormEvent) {
    e.preventDefault()
    if (!me || !token || !isStudent) return

    const extraSubs = tCustomSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...tSubjects, ...extraSubs]))

    if (!tDept.trim() || !tSession.trim() || !tPhone.trim()) {
      setMsg('❌ ডিপার্টমেন্ট, সেশন ও মোবাইল নম্বর পূরণ করুন।')
      return
    }
    if (combinedSubjects.length === 0) {
      setMsg('❌ কমপক্ষে ১টি সাবজেক্ট নির্বাচন করুন বা লিখুন।')
      return
    }
    if (tClasses.length === 0) {
      setMsg('❌ কমপক্ষে ১টি ক্লাস নির্বাচন করুন।')
      return
    }
    if (!tExpectedSalary.trim()) {
      setMsg('❌ প্রত্যাশিত স্যালারি উল্লেখ করুন।')
      return
    }

    const finalStreams = inferStreamsFromSubjects(combinedSubjects, tStreams)

    setBusy(true)
    setMsg('')
    try {
      await upsertMyTutorProfile(token, me.id, myTutor?.id || null, {
        full_name: me.full_name,
        avatar_url: me.avatar_url || null,
        department: tDept.trim(),
        session_batch: tSession.trim(),
        student_id: me.student_id || null,
        phone: tPhone.trim(),
        email: tEmail.trim() || me.email || null,
        streams: finalStreams,
        subjects: combinedSubjects,
        classes: tClasses,
        expected_salary: tExpectedSalary.trim(),
        current_salary: tCurrentSalary.trim() || null,
        preferred_area: tArea.trim() || null,
        experience: tExperience.trim() || null,
        bio: tBio.trim() || null,
        is_available: tAvailable,
        gender: tGender,
        mediums: tMediums,
        tutoring_styles: tStyles,
        preferred_times: tTimes,
        days_per_week: tDays,
        university_name: tUniversity.trim() || 'MBSTU',
        is_mbstu_student: true,
        district: tDistrict,
        education_hsc: tHsc.trim() || null,
        education_ssc: tSsc.trim() || null,
      })
      const mine = await getMyTutorProfile(token, me.id)
      setMyTutor(mine)
      await onRefreshPublic()
      setMsg('✅ আপনার টিউটর প্রোফাইল সেভ হয়েছে! অ্যাডমিন অ্যাপ্রুভ করার পর ওয়েবসাইটে ভিজিবল হবে।')
    } catch (err) {
      setMsg('❌ ' + (err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি'))
    }
    setBusy(false)
  }

  async function handleSavePost(e: React.FormEvent) {
    e.preventDefault()
    if (!me || !token || !isStudent) return

    const extraSubs = pCustomSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const combinedSubjects = Array.from(new Set([...pSubjects, ...extraSubs]))

    if (!pTitle.trim() || !pClass.trim() || !pSalary.trim() || !pPhone.trim()) {
      setMsg('❌ শিরোনাম, ক্লাস, বেতন ও মোবাইল নম্বর পূরণ করুন।')
      return
    }

    setBusy(true)
    setMsg('')
    try {
      await saveMyTuitionPost(token, me.id, editPostId, {
        poster_name: me.full_name,
        poster_avatar: me.avatar_url || null,
        poster_department: me.department || null,
        poster_session: me.batch || null,
        title: pTitle.trim(),
        stream: pStream || null,
        subjects: combinedSubjects,
        target_class: pClass,
        salary_offer: pSalary.trim(),
        days_per_week: pDays.trim() || null,
        location: pLocation.trim() || null,
        contact_phone: pPhone.trim(),
        details: pDetails.trim() || null,
        medium: pMedium,
        tutor_gender: pGender,
        tutoring_type: pType,
        district: pDistrict,
        student_count: pStudents,
        duration: pDuration,
        is_mbstu_only: pMbstuOnly,
      })
      const myP = await getMyTuitionPosts(token, me.id)
      setMyPosts(myP)
      setEditPostId(null)
      setPTitle('')
      setPSubjects([])
      setPCustomSubjects('')
      setPSalary('')
      setPLocation('')
      setPDetails('')
      await onRefreshPublic()
      setMsg('✅ টিউশন বিজ্ঞপ্তি জমা হয়েছে! অ্যাডমিন অ্যাপ্রুভ করার পর ওয়েবসাইটে দেখাবে।')
    } catch (err) {
      setMsg('❌ ' + (err instanceof Error ? err.message : 'পোস্ট করা যায়নি'))
    }
    setBusy(false)
  }

  if (!authChecked) {
    return (
      <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-8 text-center text-sm font-bold">
        লগইন তথ্য যাচাই হচ্ছে...
      </div>
    )
  }

  if (!me) {
    return (
      <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-6 sm:p-10 text-center space-y-4 max-w-2xl mx-auto shadow-sm">
        <UserCheck className="size-12 mx-auto text-purple-600" />
        <div className="space-y-1.5">
          <h2 className="text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
            স্টুডেন্ট অ্যাকাউন্ট দিয়ে লগইন / সাইনআপ করুন
          </h2>
          <p className="text-xs sm:text-sm text-[var(--theme-text-body)] opacity-85 leading-relaxed">
            শুধুমাত্র মাভাবিপ্রবির শিক্ষার্থীরা (<b>Student</b> অ্যাকাউন্ট) স্থায়ী অ্যাকাউন্ট খুলে নিজেদের টিউটর প্রোফাইল ও টিউশন পোস্ট করতে পারবেন। সাইনআপের সময় দেওয়া ছবিটি অটোমেটিক্যালি টিউটর প্রোফাইলে যুক্ত হয়ে যাবে।
          </p>
        </div>
        <Link
          href="/admin?next=/tuition"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white px-6 py-3 text-sm font-extrabold shadow-md hover:opacity-95 transition"
        >
          <LogIn className="size-4" />
          <span>স্টুডেন্ট লগইন / নিবন্ধন করুন</span>
        </Link>
      </div>
    )
  }

  if (!isStudent) {
    return (
      <div className="rounded-3xl border border-amber-400/50 bg-amber-50 p-6 text-center space-y-3 max-w-2xl mx-auto text-amber-950">
        <XCircle className="size-10 mx-auto text-amber-600" />
        <h2 className="text-base sm:text-lg font-black">
          শুধুমাত্র শিক্ষার্থী (Student) অ্যাকাউন্ট থেকে পোস্ট করা যাবে
        </h2>
        <p className="text-xs sm:text-sm">
          আপনি বর্তমানে <b>{me.full_name}</b> ({me.user_type}) হিসেবে লগইন আছেন। টিউটর বা টিউশন পোস্ট করতে স্টুডেন্ট ফরম্যাটে খোলা অ্যাকাউন্ট ব্যবহার করুন।
        </p>
        {me.role === 'admin' && (
          <Link
            href="/admin?tab=tuition_manager"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold"
          >
            অ্যাডমিন প্যানেল থেকে ম্যানেজ করুন →
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div
          className={`rounded-2xl border p-3.5 text-xs sm:text-sm font-bold text-center ${
            msg.startsWith('✅')
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {msg}
        </div>
      )}

      {/* স্টুডেন্ট প্রোফাইল কার্ড */}
      <div className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {me.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={me.avatar_url}
              alt={me.full_name}
              className="size-16 rounded-full object-cover object-top border-2 border-purple-600 shrink-0 bg-white"
            />
          ) : (
            <div className="size-16 rounded-full bg-purple-700 text-white flex items-center justify-center text-xl font-black shrink-0">
              {me.full_name.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-base font-black text-[var(--theme-text-title)] truncate">
                {me.full_name}
              </p>
              <span className="rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-extrabold">
                🎓 MBSTU Student
              </span>
            </div>
            <p className="text-xs text-[var(--theme-text-body)] opacity-80">
              {me.department || '—'} · সেশন: {me.batch || '—'} · আইডি: {me.student_id || '—'}
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0">
          <Camera className="size-3.5 text-cyan-300" />
          <span>{avatarBusy ? 'আপলোড হচ্ছে...' : me.avatar_url ? 'ছবি পরিবর্তন' : 'ছবি যোগ করুন'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={avatarBusy}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null
              if (f) void handleQuickAvatar(f)
              e.target.value = ''
            }}
          />
        </label>
      </div>

      {/* ফর্ম সুইচার */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSubTab('tutor_form')}
          className={`flex-1 rounded-2xl border py-2.5 px-3 text-xs sm:text-sm font-bold cursor-pointer transition ${
            subTab === 'tutor_form'
              ? 'bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-purple-700 shadow'
              : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
          }`}
        >
          🎓 আমার টিউটর প্রোফাইল
        </button>
        <button
          type="button"
          onClick={() => setSubTab('tuition_form')}
          className={`flex-1 rounded-2xl border py-2.5 px-3 text-xs sm:text-sm font-bold cursor-pointer transition ${
            subTab === 'tuition_form'
              ? 'bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-purple-700 shadow'
              : 'bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] border-[var(--theme-card-border)]'
          }`}
        >
          💼 টিউশন বিজ্ঞপ্তি পোস্ট ({myPosts.length})
        </button>
      </div>

      {subTab === 'tutor_form' && (
        <form
          onSubmit={handleSaveTutor}
          className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-6 space-y-4 shadow-xs text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-card-border)] pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                {myTutor ? 'আমার টিউটর প্রোফাইল আপডেট করুন' : 'স্থায়ী টিউটর অ্যাকাউন্ট তৈরি করুন'}
              </h2>
              <p className="text-xs opacity-75">
                সেভ করার পর অ্যাডমিন অনুমোদন দিলে টিউটর তালিকায় সাবজেক্ট ও ক্লাস অনুযায়ী দেখাবে।
              </p>
            </div>
            {myTutor && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border ${
                    myTutor.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : myTutor.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  {myTutor.status === 'approved' ? (
                    <>
                      <CheckCircle2 className="size-3.5" /> অনুমোদিত
                    </>
                  ) : myTutor.status === 'rejected' ? (
                    <>
                      <XCircle className="size-3.5" /> বাতিলকৃত
                    </>
                  ) : (
                    <>
                      <Clock className="size-3.5" /> অপেক্ষমান
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('আপনার টিউটর প্রোফাইল মুছে ফেলতে চান?')) return
                    setBusy(true)
                    try {
                      await deleteMyTutorProfile(token, myTutor.id)
                      setMyTutor(null)
                      syncForm(me, null)
                      await onRefreshPublic()
                      setMsg('✅ টিউটর প্রোফাইল মুছে ফেলা হয়েছে।')
                    } catch (err) {
                      setMsg('❌ ' + (err instanceof Error ? err.message : 'মুছা যায়নি'))
                    }
                    setBusy(false)
                  }}
                  className="rounded-xl bg-rose-50 text-rose-700 border border-rose-200 p-2 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="font-bold block mb-1">ডিপার্টমেন্ট *</label>
              <input
                required
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: CSE, ICT, CPS"
                value={tDept}
                onChange={(e) => setTDept(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">সেশন / ব্যাচ *</label>
              <input
                required
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: 2021-22"
                value={tSession}
                onChange={(e) => setTSession(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">মোবাইল নম্বর *</label>
              <input
                required
                type="tel"
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                value={tPhone}
                onChange={(e) => setTPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">জেন্ডার</label>
              <select
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                value={tGender}
                onChange={(e) => setTGender(e.target.value)}
              >
                <option value="Male">Male (ছাত্র)</option>
                <option value="Female">Female (ছাত্রী)</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">জেলা</label>
              <select
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                value={tDistrict}
                onChange={(e) => setTDistrict(e.target.value)}
              >
                {TUITION_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">পড়ানোর এলাকা (কমা দিয়ে একাধিক লিখতে পারেন)</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: সন্তোষ, কাগমারি, আকুরটাকুর পাড়া"
                value={tArea}
                onChange={(e) => setTArea(e.target.value)}
              />
            </div>
          </div>

          {/* মিডিয়াম ও স্টাইল */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold block">মিডিয়াম:</label>
              <div className="flex flex-wrap gap-1.5">
                {TUITION_MEDIUMS.slice(0, 5).map((m) => {
                  const active = tMediums.includes(m)
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setTMediums((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                        active ? 'bg-purple-700 text-white border-purple-700' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {m}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold block">টিউশনের ধরন ও সময়:</label>
              <div className="flex flex-wrap gap-1.5">
                {TUTORING_STYLES.map((st) => {
                  const active = tStyles.includes(st)
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setTStyles((prev) =>
                          prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                        active ? 'bg-slate-900 text-white border-slate-900' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                      }`}
                    >
                      {st}
                    </button>
                  )
                })}
                {PREFERRED_TIMES.map((tm) => {
                  const active = tTimes.includes(tm)
                  return (
                    <button
                      key={tm}
                      type="button"
                      onClick={() =>
                        setTTimes((prev) =>
                          prev.includes(tm) ? prev.filter((x) => x !== tm) : [...prev, tm]
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                        active ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                      }`}
                    >
                      {tm}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* কম্বাইন্ড বিভাগ */}
          <div className="space-y-1.5">
            <label className="font-bold block">কম্বাইন্ড বিভাগ:</label>
            <div className="flex flex-wrap gap-1.5">
              {TUITION_STREAMS.map((st) => {
                const active = tStreams.includes(st)
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setTStreams((prev) =>
                        prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                      )
                    }
                    className={`rounded-full border px-3 py-1 font-bold cursor-pointer ${
                      active
                        ? 'bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] border-[var(--theme-brand)]'
                        : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {STREAM_LABELS_BN[st] || st}
                  </button>
                )
              })}
            </div>
          </div>

          {/* সাবজেক্ট */}
          <div className="space-y-2 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] p-3.5">
            <label className="font-bold block">কোন কোন সাবজেক্ট পড়ান *:</label>
            {SUBJECT_GROUPS.map((grp) => (
              <div key={grp.stream} className="space-y-1">
                <p className="text-[11px] font-extrabold text-purple-700 dark:text-purple-300">
                  {grp.labelBn}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {grp.subjects.map((sub) => {
                    const active = tSubjects.includes(sub)
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() =>
                          setTSubjects((prev) =>
                            prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                          )
                        }
                        className={`rounded-xl border px-2.5 py-1 font-bold cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                            : 'bg-[var(--theme-card-bg)] border-[var(--theme-card-border)]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {sub}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            <input
              className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-2 text-xs"
              placeholder="অন্য বিষয় থাকলে কমা (,) দিয়ে লিখুন"
              value={tCustomSubjects}
              onChange={(e) => setTCustomSubjects(e.target.value)}
            />
          </div>

          {/* ক্লাস */}
          <div className="space-y-1.5">
            <label className="font-bold block">কোন কোন ক্লাস পড়ান *:</label>
            <div className="flex flex-wrap gap-1.5">
              {TUITION_CLASSES.map((cls) => {
                const active = tClasses.includes(cls)
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() =>
                      setTClasses((prev) =>
                        prev.includes(cls) ? prev.filter((x) => x !== cls) : [...prev, cls]
                      )
                    }
                    className={`rounded-full border px-3 py-1 font-bold cursor-pointer ${
                      active ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {cls}
                  </button>
                )
              })}
            </div>
          </div>

          {/* স্যালারি, অভিজ্ঞতা ও শিক্ষাগত যোগ্যতা */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold block mb-1">প্রত্যাশিত স্যালারি *</label>
              <input
                required
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: 4000-6000"
                value={tExpectedSalary}
                onChange={(e) => setTExpectedSalary(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">বর্তমানে যে স্যালারিতে পড়ান</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: 5000 (Class 9)"
                value={tCurrentSalary}
                onChange={(e) => setTCurrentSalary(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">সপ্তাহে দিন</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="3 Days/Week"
                value={tDays}
                onChange={(e) => setTDays(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">টিউশন অভিজ্ঞতা</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: 2 Years"
                value={tExperience}
                onChange={(e) => setTExperience(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">HSC (কলেজ ও জিপিএ - ঐচ্ছিক)</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: নটর ডেম কলেজ (GPA 5.00)"
                value={tHsc}
                onChange={(e) => setTHsc(e.target.value)}
              />
            </div>
            <div>
              <label className="font-bold block mb-1">SSC (স্কুল ও জিপিএ - ঐচ্ছিক)</label>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যেমন: বিন্দুবাসিনী সরকারি বালক বিদ্যালয় (5.00)"
                value={tSsc}
                onChange={(e) => setTSsc(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={tAvailable}
                onChange={(e) => setTAvailable(e.target.checked)}
                className="size-4 accent-purple-700"
              />
              <span>আমি এখন নতুন টিউশন নিতে আগ্রহী</span>
            </label>
            <input
              type="email"
              className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
              placeholder="ইমেইল (ঐচ্ছিক)"
              value={tEmail}
              onChange={(e) => setTEmail(e.target.value)}
            />
          </div>

          <textarea
            rows={3}
            className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
            placeholder="নিজের সম্পর্কে বা পড়ানোর ধরন সম্পর্কে লিখুন..."
            value={tBio}
            onChange={(e) => setTBio(e.target.value)}
          />

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:opacity-95 text-white py-3 text-sm font-extrabold shadow-md disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'সেভ হচ্ছে...' : myTutor ? '✓ টিউটর প্রোফাইল আপডেট করুন' : '🚀 টিউটর অ্যাকাউন্ট জমা দিন'}
          </button>
        </form>
      )}

      {subTab === 'tuition_form' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSavePost}
            className="rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 sm:p-6 space-y-4 shadow-xs text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-card-border)] pb-2.5">
              <h2 className="text-base sm:text-lg font-black text-[var(--theme-text-title)]">
                {editPostId ? '✏️ টিউশন বিজ্ঞপ্তি এডিট করুন' : '➕ নতুন টিউশন বিজ্ঞপ্তি পোস্ট করুন'}
              </h2>
              {editPostId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditPostId(null)
                    setPTitle('')
                  }}
                  className="text-rose-600 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>

            <input
              required
              className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
              placeholder="বিজ্ঞপ্তির শিরোনাম * (যেমন: সন্তোষ এলাকায় ক্লাস ৯-এর বিজ্ঞান টিউশন)"
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold block mb-1">ক্লাস *</label>
                <select
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  value={pClass}
                  onChange={(e) => setPClass(e.target.value)}
                >
                  {TUITION_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">মিডিয়াম</label>
                <select
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  value={pMedium}
                  onChange={(e) => setPMedium(e.target.value)}
                >
                  {TUITION_MEDIUMS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">বেতন / সম্মানী *</label>
                <input
                  required
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  placeholder="যেমন: ৫,০০০ টাকা"
                  value={pSalary}
                  onChange={(e) => setPSalary(e.target.value)}
                />
              </div>
              <div>
                <label className="font-bold block mb-1">টিউশনের ধরন</label>
                <select
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  value={pType}
                  onChange={(e) => setPType(e.target.value)}
                >
                  <option value="Home Tutoring">Home Tutoring</option>
                  <option value="Online Tutoring">Online Tutoring</option>
                  <option value="Group Batch">Group Batch</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">পছন্দের টিউটর</label>
                <select
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  value={pGender}
                  onChange={(e) => setPGender(e.target.value)}
                >
                  <option value="Any">Any (যে কেউ)</option>
                  <option value="Male">Male (ছাত্র)</option>
                  <option value="Female">Female (ছাত্রী)</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">বিভাগ / স্ট্রিম</label>
                <select
                  className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                  value={pStream}
                  onChange={(e) => setPStream(e.target.value)}
                >
                  {TUITION_STREAMS.map((s) => (
                    <option key={s} value={s}>{STREAM_LABELS_BN[s] || s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold block">সাবজেক্টসমূহ:</label>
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
                      className={`rounded-full border px-2.5 py-1 font-bold cursor-pointer ${
                        active ? 'bg-slate-900 text-white border-slate-900' : 'bg-[var(--theme-surface-2)] border-[var(--theme-card-border)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {sub}
                    </button>
                  )
                })}
              </div>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2 text-xs"
                placeholder="অন্য বিষয় থাকলে কমা দিয়ে লিখুন"
                value={pCustomSubjects}
                onChange={(e) => setPCustomSubjects(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="সপ্তাহে দিন (যেমন: 3 Days/Week)"
                value={pDays}
                onChange={(e) => setPDays(e.target.value)}
              />
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="সময়কাল (1.5 Hours)"
                value={pDuration}
                onChange={(e) => setPDuration(e.target.value)}
              />
              <select
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                value={pDistrict}
                onChange={(e) => setPDistrict(e.target.value)}
              >
                {TUITION_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="এলাকা (যেমন: সন্তোষ)"
                value={pLocation}
                onChange={(e) => setPLocation(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                type="tel"
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="যোগাযোগের নম্বর *"
                value={pPhone}
                onChange={(e) => setPPhone(e.target.value)}
              />
              <input
                className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 text-sm"
                placeholder="শিক্ষার্থীর সংখ্যা (1)"
                value={pStudents}
                onChange={(e) => setPStudents(e.target.value)}
              />
              <label className="flex items-center gap-2 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5 cursor-pointer font-bold">
                <input
                  type="checkbox"
                  checked={pMbstuOnly}
                  onChange={(e) => setPMbstuOnly(e.target.checked)}
                  className="size-4 accent-purple-700"
                />
                <span>MBSTU স্টুডেন্ট অগ্রাধিকার</span>
              </label>
            </div>

            <textarea
              rows={3}
              className="w-full rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-2.5 text-sm"
              placeholder="বিস্তারিত তথ্য..."
              value={pDetails}
              onChange={(e) => setPDetails(e.target.value)}
            />

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:opacity-95 text-white py-3 text-sm font-extrabold shadow-md disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'জমা হচ্ছে...' : editPostId ? '✓ আপডেট করুন' : '🚀 টিউশন বিজ্ঞপ্তি জমা দিন'}
            </button>
          </form>

          {myPosts.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-extrabold text-[var(--theme-text-title)]">
                আমার জমা দেওয়া টিউশন বিজ্ঞপ্তি ({myPosts.length}টি)
              </h3>
              {myPosts.map((mp) => (
                <div
                  key={mp.id}
                  className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-sm text-[var(--theme-text-title)]">{mp.title}</p>
                    <p className="opacity-75 mt-0.5">
                      {mp.target_class} · {mp.salary_offer} ·{' '}
                      <span className="font-bold">
                        {mp.status === 'approved'
                          ? '✓ অনুমোদিত'
                          : mp.status === 'rejected'
                            ? '✕ বাতিল'
                            : '⏳ অপেক্ষমান'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditPostId(mp.id)
                        setPTitle(mp.title)
                        setPMedium(mp.medium || 'Bangla Medium')
                        setPType(mp.tutoring_type || 'Home Tutoring')
                        setPGender(mp.tutor_gender || 'Any')
                        setPStream(mp.stream || 'Science')
                        setPSubjects((mp.subjects || []).filter((s) => ALL_TUITION_SUBJECTS.includes(s)))
                        setPCustomSubjects(
                          (mp.subjects || []).filter((s) => !ALL_TUITION_SUBJECTS.includes(s)).join(', ')
                        )
                        setPClass(mp.target_class)
                        setPSalary(mp.salary_offer)
                        setPDays(mp.days_per_week || '')
                        setPLocation(mp.location || '')
                        setPPhone(mp.contact_phone)
                        setPDetails(mp.details || '')
                        setSubTab('tuition_form')
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-100 text-slate-800 px-3 py-1.5 font-bold cursor-pointer"
                    >
                      <Pencil className="size-3.5" /> এডিট
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm('টিউশন পোস্টটি মুছবেন?')) return
                        await deleteMyTuitionPost(token, mp.id)
                        setMyPosts((prev) => prev.filter((x) => x.id !== mp.id))
                        await onRefreshPublic()
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 px-3 py-1.5 font-bold cursor-pointer"
                    >
                      <Trash2 className="size-3.5" /> মুছুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
