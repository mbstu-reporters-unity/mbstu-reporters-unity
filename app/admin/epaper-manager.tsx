'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Newspaper,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { getAllPosts, type Post } from '../../lib/sb'
import {
  autoGenerateEpaperEdition,
  deleteEpaperEdition,
  EPAPER_TEMPLATES,
  FREQUENCY_LABELS,
  getEpaperEdition,
  getEpaperIndex,
  LAYOUT_LABELS,
  saveEpaperEdition,
  truncateNewspaperText,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperFrequency,
  type EpaperHighlightColor,
  type EpaperIndexEntry,
  type EpaperPage,
  type EpaperPageLayout,
  type EpaperTemplateId,
} from '../../lib/epaper'
import { EpaperBroadsheet } from '../../components/epaper/epaper-broadsheet'
import { toBnDigits } from '../../lib/calendar-engine'

const inp =
  'w-full border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition'
const smallInp =
  'w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-cyan-600'

function getTodayDhakaIso(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

export default function EpaperManager({ token }: { token: string }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [archiveIndex, setArchiveIndex] = useState<EpaperIndexEntry[]>([])
  const [archiveFreqFilter, setArchiveFreqFilter] = useState<'all' | EpaperFrequency>('all')

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDhakaIso)
  const [frequency, setFrequency] = useState<EpaperFrequency>('daily')
  const [templateId, setTemplateId] = useState<EpaperTemplateId>('kaler-kantho')
  const [editionLabel, setEditionLabel] = useState('প্রথম সংস্করণ')
  const [volumeLabel, setVolumeLabel] = useState('বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ')
  const [maxPages, setMaxPages] = useState<number>(6)

  const [draft, setDraft] = useState<EpaperEdition | null>(null)
  const [activePageIdx, setActivePageIdx] = useState<number>(0)
  const [showPreview, setShowPreview] = useState<boolean>(true)
  const [postPickerOpen, setPostPickerOpen] = useState<boolean>(false)
  const [postSearch, setPostSearch] = useState<string>('')

  const [busy, setBusy] = useState<boolean>(false)
  const [msg, setMsg] = useState<string>('')

  async function loadInitial() {
    const [allPosts, idx] = await Promise.all([getAllPosts(200), getEpaperIndex(true)])
    setPosts(allPosts.filter((p) => !p.hidden))
    setArchiveIndex(idx)
  }

  useEffect(() => {
    void loadInitial()
  }, [])

  const activePage: EpaperPage | null = useMemo(() => {
    if (!draft || draft.pages.length === 0) return null
    return draft.pages[Math.min(activePageIdx, draft.pages.length - 1)] || draft.pages[0]
  }, [draft, activePageIdx])

  function handleAutoGenerate() {
    if (posts.length === 0) {
      setMsg('❌ ওয়েবসাইটে এখনো কোনো প্রকাশিত সংবাদ নেই। আগে অন্তত ১টি সংবাদ প্রকাশ করুন।')
      return
    }
    const generated = autoGenerateEpaperEdition(posts, {
      date: selectedDate,
      frequency,
      templateId,
      editionLabel,
      volumeLabel,
      maxPages,
    })
    setDraft(generated)
    setActivePageIdx(0)
    setMsg(
      `✅ ${FREQUENCY_LABELS[frequency]} ই-পেপার (${toBnDigits(generated.pages.length)} পাতা) স্বয়ংক্রিয়ভাবে তৈরি হয়েছে! চাইলে নিচে এডিট করে সেভ করুন।`
    )
  }

  async function handleLoadArchive(entry: EpaperIndexEntry) {
    setBusy(true)
    setMsg('')
    try {
      const loaded = await getEpaperEdition(entry.id)
      if (!loaded) {
        setMsg('❌ ই-পেপারের তথ্য খুঁজে পাওয়া যায়নি।')
      } else {
        setDraft(loaded)
        setSelectedDate(loaded.date)
        setFrequency(loaded.frequency)
        setTemplateId(loaded.templateId)
        setEditionLabel(loaded.editionLabel)
        setVolumeLabel(loaded.volumeLabel || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ')
        setActivePageIdx(0)
        setMsg(`✏️ "${FREQUENCY_LABELS[loaded.frequency]} — ${loaded.date}" এডিটের জন্য লোড হয়েছে।`)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (e: any) {
      setMsg('❌ ' + (e?.message || 'লোড করা যায়নি'))
    }
    setBusy(false)
  }

  async function handleSaveEdition(publishStatus?: boolean) {
    if (!draft) return
    setBusy(true)
    setMsg('')
    try {
      const toSave: EpaperEdition = {
        ...draft,
        date: selectedDate,
        frequency,
        templateId,
        editionLabel: editionLabel.trim() || 'প্রথম সংস্করণ',
        volumeLabel: volumeLabel.trim() || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ',
        isPublished: publishStatus !== undefined ? publishStatus : draft.isPublished,
      }
      const saved = await saveEpaperEdition(token, toSave)
      setDraft(saved)
      setArchiveIndex(await getEpaperIndex(true))
      setMsg('✅ ই-পেপার সফলভাবে তারিখ অনুযায়ী আর্কাইভে সংরক্ষিত হয়েছে!')
    } catch (e: any) {
      setMsg('❌ ' + (e?.message || 'সংরক্ষণ করা যায়নি'))
    }
    setBusy(false)
  }

  async function handleDeleteArchive(id: string) {
    if (!confirm('এই তারিখের ই-পেপারটি আর্কাইভ থেকে মুছে ফেলবেন?')) return
    setBusy(true)
    try {
      await deleteEpaperEdition(token, id)
      if (draft?.id === id) setDraft(null)
      setArchiveIndex(await getEpaperIndex(true))
      setMsg('✅ ই-পেপার আর্কাইভ থেকে মুছে ফেলা হয়েছে।')
    } catch (e: any) {
      setMsg('❌ ' + (e?.message || 'মুছা যায়নি'))
    }
    setBusy(false)
  }

  function updateDraftPage(pageIdx: number, updater: (p: EpaperPage) => EpaperPage) {
    setDraft((prev) => {
      if (!prev) return prev
      const nextPages = prev.pages.map((pg, i) => (i === pageIdx ? updater(pg) : pg))
      return { ...prev, pages: nextPages }
    })
  }

  function addBlankPage() {
    if (!draft) {
      const nowIso = new Date().toISOString()
      setDraft({
        id: `${frequency}-${selectedDate}`,
        date: selectedDate,
        frequency,
        editionLabel: editionLabel.trim() || 'প্রথম সংস্করণ',
        volumeLabel,
        templateId,
        tagline: 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
        pages: [
          {
            id: `page-${Date.now()}`,
            pageNumber: 1,
            sectionTitle: 'প্রথম পাতা',
            layout: 'front',
            items: [],
          },
        ],
        isPublished: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      setActivePageIdx(0)
      return
    }
    const nextNum = draft.pages.length + 1
    setDraft({
      ...draft,
      pages: [
        ...draft.pages,
        {
          id: `page-${Date.now()}`,
          pageNumber: nextNum,
          sectionTitle: `সংবাদ • পাতা ${toBnDigits(nextNum)}`,
          layout: 'news',
          items: [],
        },
      ],
    })
    setActivePageIdx(nextNum - 1)
  }

  function removePage(pageIdx: number) {
    if (!draft || draft.pages.length <= 1) {
      setMsg('❌ ই-পেপারে কমপক্ষে ১টি পাতা থাকতে হবে।')
      return
    }
    const nextPages = draft.pages
      .filter((_, i) => i !== pageIdx)
      .map((pg, i) => ({ ...pg, pageNumber: i + 1 }))
    setDraft({ ...draft, pages: nextPages })
    setActivePageIdx(Math.max(0, Math.min(pageIdx, nextPages.length - 1)))
  }

  function addPostToActivePage(post: Post) {
    if (!activePage) return
    const newItem: EpaperArticleItem = {
      id: `art-${post.id}-${Date.now()}`,
      postId: post.id,
      title: post.title,
      subtitle: post.heading && post.heading !== post.title ? post.heading : null,
      author: post.author || 'মাভাবিপ্রবি প্রতিনিধি',
      category: post.category || 'ক্যাম্পাস সংবাদ',
      excerpt: truncateNewspaperText(post.body || post.summary || post.heading || '', 420),
      imageUrl: post.image_url || null,
      imageCaption: post.heading || null,
      span: activePage.items.length === 0 ? 'lead' : 'normal',
      highlightColor: 'none',
    }
    updateDraftPage(activePageIdx, (pg) => ({
      ...pg,
      items: [...pg.items, newItem],
    }))
    setPostPickerOpen(false)
    setMsg(`✅ "${post.title}" পাতা ${toBnDigits(activePage.pageNumber)}-এ যুক্ত হয়েছে।`)
  }

  function addCustomBoxToActivePage() {
    if (!activePage) return
    const customItem: EpaperArticleItem = {
      id: `custom-${Date.now()}`,
      postId: null,
      title: 'বিশেষ ঘোষণা / সম্পাদকীয় বক্স',
      subtitle: '',
      author: 'সম্পাদকীয় ডেস্ক',
      category: 'বিশেষ',
      excerpt: 'এখানে আপনার কাস্টম সংবাদ, নোটিশ, শুভেচ্ছা বা বিজ্ঞাপনের লেখা লিখুন...',
      imageUrl: null,
      imageCaption: null,
      span: 'box',
      highlightColor: 'amber',
    }
    updateDraftPage(activePageIdx, (pg) => ({
      ...pg,
      items: [...pg.items, customItem],
    }))
  }

  function moveArticle(itemIdx: number, dir: -1 | 1) {
    if (!activePage) return
    const target = itemIdx + dir
    if (target < 0 || target >= activePage.items.length) return
    updateDraftPage(activePageIdx, (pg) => {
      const next = [...pg.items]
      const temp = next[itemIdx]
      next[itemIdx] = next[target]
      next[target] = temp
      return { ...pg, items: next }
    })
  }

  const filteredPostsForPicker = useMemo(() => {
    const q = postSearch.trim().toLowerCase()
    return posts.filter((p) => {
      if (!q) return true
      return [p.title, p.category, p.author].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    })
  }, [posts, postSearch])

  const filteredArchive = useMemo(() => {
    if (archiveFreqFilter === 'all') return archiveIndex
    return archiveIndex.filter((e) => e.frequency === archiveFreqFilter)
  }, [archiveIndex, archiveFreqFilter])

  return (
    <div className="space-y-5 pb-16">
      {/* ১. মূল কন্ট্রোল ও অটো-জেনারেটর প্যানেল */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
          <div>
            <h2 className="font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
              <Newspaper className="size-5 text-rose-600" />
              <span>ই-পেপার স্টুডিও ও আর্কাইভ ডিজাইনার</span>
            </h2>
            <p className="text-xs text-slate-500">
              ওয়েবসাইটের নিউজ দিয়ে দৈনিক, সাপ্তাহিক ও মাসিক ই-পেপার তৈরি, এডিট ও সংরক্ষণ করুন।
            </p>
          </div>
          <a
            href="/epaper"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <span>লাইভ ই-পেপার দেখুন</span>
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        {/* দৈনিক / সাপ্তাহিক / মাসিক + তারিখ + সংস্করণ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">ধরন নির্বাচন:</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {(['daily', 'weekly', 'monthly'] as EpaperFrequency[]).map((fq) => (
                <button
                  key={fq}
                  type="button"
                  onClick={() => {
                    setFrequency(fq)
                    setEditionLabel(
                      fq === 'daily'
                        ? 'প্রথম সংস্করণ'
                        : fq === 'weekly'
                          ? 'সাপ্তাহিক সংখ্যা'
                          : 'মাসিক সংখ্যা'
                    )
                  }}
                  className={`py-1.5 rounded-lg font-bold cursor-pointer transition ${
                    frequency === fq
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {FREQUENCY_LABELS[fq]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">প্রকাশের তারিখ:</label>
            <input
              type="date"
              className={inp}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">সংস্করণের নাম:</label>
            <input
              className={inp}
              value={editionLabel}
              onChange={(e) => setEditionLabel(e.target.value)}
              placeholder="যেমন: প্রথম সংস্করণ"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">সর্বোচ্চ পাতা (অটো):</label>
            <select
              className={inp}
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
            >
              {[2, 4, 6, 8, 12, 16].map((n) => (
                <option key={n} value={n}>
                  সর্বোচ্চ {toBnDigits(n)} পাতা
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ৫টি পত্রিকার ডিজাইন টেমপ্লেট বাছাই */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <LayoutTemplate className="size-4 text-cyan-700" />
            <span>ই-পেপারের ডিজাইন টেমপ্লেট বাছাই করুন:</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {EPAPER_TEMPLATES.map((tpl) => {
              const selected = templateId === tpl.id
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(tpl.id)
                    if (draft) setDraft({ ...draft, templateId: tpl.id })
                  }}
                  className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                    selected
                      ? 'border-cyan-600 bg-cyan-50/70 ring-2 ring-cyan-500/30'
                      : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="flex items-center gap-1">
                      <span
                        className="size-3 rounded-full border border-black/10"
                        style={{ backgroundColor: tpl.accentHex }}
                      />
                      <span
                        className="size-3 rounded-full border border-black/10"
                        style={{ backgroundColor: tpl.secondaryHex }}
                      />
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border text-slate-700">
                      {tpl.badgeText}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-tight">{tpl.nameBn}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{tpl.subtitleBn}</p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleAutoGenerate}
            disabled={busy}
            style={{ color: '#ffffff' }}
            className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs sm:text-sm font-bold shadow cursor-pointer"
          >
            <Wand2 className="size-4" />
            <span>ওয়েবসাইটের নিউজ থেকে অটো ই-পেপার তৈরি করুন</span>
          </button>

          <button
            type="button"
            onClick={addBlankPage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{draft ? 'নতুন পাতা যোগ করুন' : 'খালি পাতা দিয়ে শুরু করুন'}</span>
          </button>
        </div>

        {msg && (
          <p className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold text-center">
            {msg}
          </p>
        )}
      </div>

      {/* ২. ড্রাফট এডিটর (যোগ, বিয়োগ, এডিট ও প্রিভিউ) */}
      {draft && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                পাতা ও কনটেন্ট এডিটর ({FREQUENCY_LABELS[frequency]} • {selectedDate})
              </h3>
              <p className="text-[11px] text-slate-500">
                প্রতিটি পাতায় নিজের মতো সংবাদ যোগ, বাদ বা শিরোনাম পরিবর্তন করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
              >
                <Eye className="size-3.5" />
                <span>{showPreview ? 'প্রিভিউ লুকান' : 'লাইভ প্রিভিউ'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveEdition(true)}
                disabled={busy}
                style={{ color: '#ffffff' }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 px-4 py-1.5 text-xs font-bold shadow cursor-pointer disabled:opacity-50"
              >
                <Save className="size-3.5" />
                <span>{busy ? 'সংরক্ষণ হচ্ছে...' : 'আর্কাইভে প্রকাশ ও সেভ করুন'}</span>
              </button>
            </div>
          </div>

          {/* পাতা নির্বাচন ট্যাব */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {draft.pages.map((pg, idx) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => setActivePageIdx(idx)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                  idx === activePageIdx
                    ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                পাতা {toBnDigits(pg.pageNumber)} ({pg.sectionTitle})
              </button>
            ))}
          </div>

          {activePage && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">পাতার শিরোনাম:</label>
                  <input
                    className={smallInp}
                    value={activePage.sectionTitle}
                    onChange={(e) =>
                      updateDraftPage(activePageIdx, (pg) => ({
                        ...pg,
                        sectionTitle: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">পাতার ধরন:</label>
                  <select
                    className={smallInp}
                    value={activePage.layout}
                    onChange={(e) =>
                      updateDraftPage(activePageIdx, (pg) => ({
                        ...pg,
                        layout: e.target.value as EpaperPageLayout,
                      }))
                    }
                  >
                    {Object.entries(LAYOUT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">এই পাতার টেমপ্লেট (ঐচ্ছিক):</label>
                  <select
                    className={smallInp}
                    value={activePage.templateId || ''}
                    onChange={(e) =>
                      updateDraftPage(activePageIdx, (pg) => ({
                        ...pg,
                        templateId: (e.target.value || undefined) as EpaperTemplateId | undefined,
                      }))
                    }
                  >
                    <option value="">মূল টেমপ্লেট অনুযায়ী</option>
                    {EPAPER_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameBn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPostPickerOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>ওয়েবসাইট থেকে নিউজ যোগ</span>
                  </button>
                  <button
                    type="button"
                    onClick={addCustomBoxToActivePage}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="size-3.5" />
                    <span>কাস্টম বক্স / বিজ্ঞাপন যোগ</span>
                  </button>
                </div>

                {draft.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePage(activePageIdx)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>এই পাতাটি মুছুন</span>
                  </button>
                )}
              </div>

              {/* ওয়েবসাইটের নিউজ বাছাই বক্স */}
              {postPickerOpen && (
                <div className="rounded-xl border border-emerald-300 bg-white p-3 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-2 size-3.5 text-slate-400" />
                      <input
                        className={`${smallInp} pl-8`}
                        placeholder="ওয়েবসাইটের সংবাদ খুঁজুন..."
                        value={postSearch}
                        onChange={(e) => setPostSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPostPickerOpen(false)}
                      className="p-1 text-slate-500 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="max-h-52 overflow-y-auto space-y-1 divide-y divide-slate-100">
                    {filteredPostsForPicker.slice(0, 30).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addPostToActivePage(p)}
                        className="w-full flex items-center justify-between gap-2 py-1.5 px-2 text-left text-xs hover:bg-emerald-50 rounded cursor-pointer"
                      >
                        <span className="truncate font-semibold text-slate-800">{p.title}</span>
                        <span className="shrink-0 text-[10px] font-bold text-emerald-700">
                          + যোগ ({p.category})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* পাতার ভেতরের প্রতিটি সংবাদের এডিট কার্ড */}
              <div className="space-y-2">
                {activePage.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b pb-1.5">
                      <span className="font-bold text-slate-800">
                        খবর #{toBnDigits(idx + 1)} {item.category ? `(${item.category})` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveArticle(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded border hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="ওপরে নিন"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveArticle(idx, 1)}
                          disabled={idx === activePage.items.length - 1}
                          className="p-1 rounded border hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="নিচে নিন"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftPage(activePageIdx, (pg) => ({
                              ...pg,
                              items: pg.items.filter((_, i) => i !== idx),
                            }))
                          }
                          className="inline-flex items-center gap-1 text-rose-600 font-bold hover:underline ml-1 cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                          <span>বাদ দিন</span>
                        </button>
                      </div>
                    </div>

                    <input
                      className={smallInp}
                      value={item.title}
                      onChange={(e) =>
                        updateDraftPage(activePageIdx, (pg) => ({
                          ...pg,
                          items: pg.items.map((it, i) =>
                            i === idx ? { ...it, title: e.target.value } : it
                          ),
                        }))
                      }
                      placeholder="সংবাদের শিরোনাম"
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <select
                        className={smallInp}
                        value={item.span || 'normal'}
                        onChange={(e) =>
                          updateDraftPage(activePageIdx, (pg) => ({
                            ...pg,
                            items: pg.items.map((it, i) =>
                              i === idx
                                ? { ...it, span: e.target.value as EpaperArticleItem['span'] }
                                : it
                            ),
                          }))
                        }
                      >
                        <option value="lead">লিড নিউজ (সবচেয়ে বড়)</option>
                        <option value="wide">বড় ২-কলাম</option>
                        <option value="normal">সাধারণ কলাম</option>
                        <option value="box">রঙিন হাইলাইট বক্স</option>
                      </select>

                      <select
                        className={smallInp}
                        value={item.highlightColor || 'none'}
                        onChange={(e) =>
                          updateDraftPage(activePageIdx, (pg) => ({
                            ...pg,
                            items: pg.items.map((it, i) =>
                              i === idx
                                ? {
                                    ...it,
                                    highlightColor: e.target.value as EpaperHighlightColor,
                                  }
                                : it
                            ),
                          }))
                        }
                      >
                        <option value="none">বক্স রং: সাধারণ</option>
                        <option value="sky">নীল (Sky)</option>
                        <option value="amber">হলুদ (Amber)</option>
                        <option value="rose">লালচে (Rose)</option>
                        <option value="emerald">সবুজ (Emerald)</option>
                      </select>

                      <input
                        className={smallInp}
                        value={item.author || ''}
                        onChange={(e) =>
                          updateDraftPage(activePageIdx, (pg) => ({
                            ...pg,
                            items: pg.items.map((it, i) =>
                              i === idx ? { ...it, author: e.target.value } : it
                            ),
                          }))
                        }
                        placeholder="প্রতিবেদক"
                      />
                    </div>

                    <textarea
                      rows={3}
                      className={smallInp}
                      value={item.excerpt}
                      onChange={(e) =>
                        updateDraftPage(activePageIdx, (pg) => ({
                          ...pg,
                          items: pg.items.map((it, i) =>
                            i === idx ? { ...it, excerpt: e.target.value } : it
                          ),
                        }))
                      }
                      placeholder="কলামের সংক্ষিপ্ত বিবরণ"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* লাইভ ব্রডশিট প্রিভিউ */}
          {showPreview && activePage && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-slate-600">
                লাইভ পাতা প্রিভিউ (পাতা {toBnDigits(activePage.pageNumber)}):
              </p>
              <div className="overflow-x-auto border rounded-xl bg-slate-200 p-2 sm:p-4">
                <div className="min-w-[320px] max-w-4xl mx-auto">
                  <EpaperBroadsheet edition={draft} page={activePage} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ৩. তারিখ অনুযায়ী সংরক্ষিত ই-পেপার আর্কাইভ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
          <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
            <Calendar className="size-4 text-cyan-700" />
            <span>সংরক্ষিত ই-পেপার আর্কাইভ ({toBnDigits(filteredArchive.length)})</span>
          </h3>

          <div className="flex gap-1 text-xs font-bold">
            {(['all', 'daily', 'weekly', 'monthly'] as const).map((fq) => (
              <button
                key={fq}
                type="button"
                onClick={() => setArchiveFreqFilter(fq)}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                  archiveFreqFilter === fq
                    ? 'bg-cyan-700 border-cyan-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {fq === 'all' ? 'সবগুলো' : FREQUENCY_LABELS[fq]}
              </button>
            ))}
          </div>
        </div>

        {filteredArchive.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            এখনো কোনো ই-পেপার আর্কাইভে সংরক্ষণ করা হয়নি। ওপরে অটো তৈরি করে সেভ করুন।
          </p>
        ) : (
          <div className="space-y-2">
            {filteredArchive.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {FREQUENCY_LABELS[entry.frequency]} ই-পেপার • {entry.date} ({entry.editionLabel})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    মোট {toBnDigits(entry.pageCount)} পাতা · টেমপ্লেট: {entry.templateId}
                  </p>
                </div>

                <div className="flex items-center gap-3 font-bold">
                  <button
                    type="button"
                    onClick={() => void handleLoadArchive(entry)}
                    className="text-emerald-700 hover:underline cursor-pointer"
                  >
                    এডিট / যোগ-বিয়োগ
                  </button>
                  <a
                    href={`/epaper?id=${encodeURIComponent(entry.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    দেখুন
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleDeleteArchive(entry.id)}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    ডিলিট
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
