'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  Newspaper,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import { getAllPosts, getPost, uploadImage, type Post } from '../../lib/sb'
import {
  autoGenerateEpaperEdition,
  buildEpaperEditionId,
  deleteEpaperEdition,
  enrichPostsForEpaper,
  EPAPER_TEMPLATES,
  FREQUENCY_LABELS,
  getEpaperDefaultSettings,
  getEpaperEdition,
  getEpaperIndex,
  LAYOUT_LABELS,
  postToEpaperArticleItem,
  recalculateEditionReferences,
  saveEpaperDefaultSettings,
  saveEpaperEdition,
  truncateNewspaperText,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperFrequency,
  type EpaperHighlightColor,
  type EpaperHotspot,
  type EpaperIndexEntry,
  type EpaperPage,
  type EpaperPageLayout,
  type EpaperPageMode,
  type EpaperTemplateId,
} from '../../lib/epaper'
import { EpaperBroadsheet } from '../../components/epaper/epaper-broadsheet'
import { EpaperEditableStudio } from '../../components/epaper/epaper-editable-studio'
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
  const [templateId, setTemplateId] = useState<EpaperTemplateId>('prothom-alo')
  const [editionLabel, setEditionLabel] = useState('দৈনিক সংস্করণ')
  const [volumeLabel, setVolumeLabel] = useState('বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ')
  const [maxPages, setMaxPages] = useState<number>(0)

  const [draft, setDraft] = useState<EpaperEdition | null>(null)
  const [activePageIdx, setActivePageIdx] = useState<number>(0)
  const [showPreview, setShowPreview] = useState<boolean>(true)
  const [postPickerOpen, setPostPickerOpen] = useState<boolean>(false)
  const [postSearch, setPostSearch] = useState<string>('')

  const [uploadingPageImg, setUploadingPageImg] = useState<boolean>(false)
  const [drawMode, setDrawMode] = useState<boolean>(false)
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null)
  const [hotspotPostPickerOpen, setHotspotPostPickerOpen] = useState<boolean>(false)
  const [dragBox, setDragBox] = useState<{
    startX: number
    startY: number
    currX: number
    currY: number
  } | null>(null)
  const imgCanvasRef = useRef<HTMLDivElement>(null)

  const [busy, setBusy] = useState<boolean>(false)
  const [msg, setMsg] = useState<string>('')

  async function loadInitial() {
    const [allPosts, idx, defs] = await Promise.all([
      getAllPosts(300),
      getEpaperIndex(true),
      getEpaperDefaultSettings(),
    ])
    setPosts(allPosts.filter((p) => !p.hidden))
    setArchiveIndex(idx)
    setTemplateId(defs.defaultTemplateId || 'prothom-alo')
    setMaxPages(defs.defaultMaxPages ?? 0)
  }

  useEffect(() => {
    void loadInitial()
  }, [])

  const activePage: EpaperPage | null = useMemo(() => {
    if (!draft || draft.pages.length === 0) return null
    return draft.pages[Math.min(activePageIdx, draft.pages.length - 1)] || draft.pages[0]
  }, [draft, activePageIdx])

  const selectedHotspot: EpaperHotspot | null = useMemo(() => {
    if (!activePage || !selectedHotspotId) return null
    return (activePage.hotspots || []).find((h) => h.id === selectedHotspotId) || null
  }, [activePage, selectedHotspotId])

  async function handleAutoGenerate() {
    if (posts.length === 0) {
      setMsg('❌ ওয়েবসাইটে এখনো কোনো প্রকাশিত সংবাদ নেই। আগে অন্তত ১টি সংবাদ প্রকাশ করুন।')
      return
    }
    setBusy(true)
    setMsg('⏳ মূল সংবাদ থেকে সম্পূর্ণ লেখা ও ছবির ক্রেডিট লোড হচ্ছে…')
    try {
      const enrichedPosts = await enrichPostsForEpaper(posts)
      setPosts(enrichedPosts)

      const generated = autoGenerateEpaperEdition(enrichedPosts, {
        date: selectedDate,
        frequency,
        templateId,
        editionLabel,
        volumeLabel,
        maxPages,
      })
      setDraft(generated)
      setActivePageIdx(0)
      setSelectedHotspotId(null)
      setDrawMode(false)
      setMsg(
        `✅ ${FREQUENCY_LABELS[frequency]} ই-পেপার (${toBnDigits(generated.pages.length)} পাতা) স্বয়ংক্রিয়ভাবে তৈরি হয়েছে! পৃষ্ঠা ১ ও ২-এ সূচি এবং পৃষ্ঠা ৩ থেকে সব সংবাদের বিস্তারিত রয়েছে।`
      )
    } catch (e: any) {
      setMsg('❌ ' + (e?.message || 'তৈরি করা যায়নি'))
    }
    setBusy(false)
  }

  async function handleSaveDefaults() {
    setBusy(true)
    setMsg('')
    try {
      await saveEpaperDefaultSettings(token, {
        defaultTemplateId: templateId,
        defaultMaxPages: maxPages,
      })
      setMsg('✅ লাইভ সাইটের জন্য ডিফল্ট থিম ও পাতা সংখ্যা সেভ হয়েছে!')
    } catch (e: any) {
      setMsg('❌ ' + (e?.message || 'ডিফল্ট সেভ করা যায়নি'))
    }
    setBusy(false)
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
        setSelectedHotspotId(null)
        setDrawMode(false)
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
        id: buildEpaperEditionId(frequency, selectedDate),
        date: selectedDate,
        frequency,
        templateId,
        editionLabel: editionLabel.trim() || 'দৈনিক সংস্করণ',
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

  function syncDraftReferences() {
    setDraft((prev) => (prev ? recalculateEditionReferences(prev) : prev))
  }

  function switchPageMode(pageIdx: number, mode: EpaperPageMode) {
    updateDraftPage(pageIdx, (pg) => {
      if (mode !== 'custom-grid') {
        return { ...pg, pageMode: mode }
      }
      const cols = pg.gridColumns || 8
      const rows = pg.gridRows || 4
      let curCol = 1
      let curRow = 1
      const mappedItems = pg.items.map((it, idx) => {
        if (it.gridColStart && it.gridRowStart) return it
        const span = idx === 0 ? Math.min(4, cols) : Math.min(2, cols)
        const rowSpan = idx === 0 ? Math.min(2, rows) : 1
        if (curCol + span - 1 > cols) {
          curCol = 1
          curRow = Math.min(rows, curRow + 1)
        }
        const placed: EpaperArticleItem = {
          ...it,
          gridColStart: curCol,
          gridColSpan: span,
          gridRowStart: curRow,
          gridRowSpan: rowSpan,
          imageWidthPct: it.imageWidthPct || 100,
          imageHeightPx: it.imageHeightPx || (idx === 0 ? 200 : 120),
          imageFit: it.imageFit || 'cover',
          imageAlign: it.imageAlign || 'center',
          titleFontSizePx: it.titleFontSizePx || (idx === 0 ? 24 : 15),
          bodyFontSizePx: it.bodyFontSizePx || 11,
          creditFontSizePx: it.creditFontSizePx || 8.5,
          assignedColumnNumber: curCol,
        }
        curCol += span
        return placed
      })
      return {
        ...pg,
        pageMode: 'custom-grid',
        gridColumns: cols,
        gridRows: rows,
        colWidths: pg.colWidths || Array.from({ length: cols }, () => 1),
        rowHeights: pg.rowHeights || Array.from({ length: rows }, () => 160),
        items: mappedItems,
      }
    })
    setTimeout(syncDraftReferences, 0)
  }

  function addBlankPage(initialMode: EpaperPageMode = 'dynamic') {
    if (!draft) {
      const nowIso = new Date().toISOString()
      setDraft({
        id: buildEpaperEditionId(frequency, selectedDate),
        date: selectedDate,
        frequency,
        editionLabel: editionLabel.trim() || 'দৈনিক সংস্করণ',
        volumeLabel,
        templateId,
        tagline: 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
        pages: [
          {
            id: `page-${Date.now()}`,
            pageNumber: 1,
            sectionTitle: 'প্রথম পাতা',
            layout: 'front',
            pageMode: initialMode,
            gridColumns: initialMode === 'custom-grid' ? 8 : undefined,
            gridRows: initialMode === 'custom-grid' ? 4 : undefined,
            hotspots: [],
            items: [],
          },
        ],
        isPublished: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      setActivePageIdx(0)
      setSelectedHotspotId(null)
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
          sectionTitle: `সংবাদ • পৃষ্ঠা ${toBnDigits(nextNum)}`,
          layout: nextNum <= 2 ? 'front' : 'news',
          pageMode: initialMode,
          gridColumns: initialMode === 'custom-grid' ? 8 : undefined,
          gridRows: initialMode === 'custom-grid' ? 4 : undefined,
          hotspots: [],
          items: [],
        },
      ],
    })
    setActivePageIdx(nextNum - 1)
    setSelectedHotspotId(null)
  }

  function movePageOrder(idx: number, dir: -1 | 1) {
    if (!draft) return
    const target = idx + dir
    if (target < 0 || target >= draft.pages.length) return
    const next = [...draft.pages]
    const tmp = next[idx]
    next[idx] = next[target]
    next[target] = tmp
    setDraft(
      recalculateEditionReferences({
        ...draft,
        pages: next.map((pg, i) => ({ ...pg, pageNumber: i + 1 })),
      })
    )
    setActivePageIdx(target)
  }

  function removePage(pageIdx: number) {
    if (!draft || draft.pages.length <= 1) {
      setMsg('❌ ই-পেপারে কমপক্ষে ১টি পাতা থাকতে হবে।')
      return
    }
    const nextPages = draft.pages
      .filter((_, i) => i !== pageIdx)
      .map((pg, i) => ({ ...pg, pageNumber: i + 1 }))
    setDraft(recalculateEditionReferences({ ...draft, pages: nextPages }))
    setActivePageIdx(Math.max(0, Math.min(pageIdx, nextPages.length - 1)))
    setSelectedHotspotId(null)
  }

  async function addPostToActivePage(post: Post) {
    if (!activePage) return
    let fullPost = post
    if (!post.body || post.body.trim().length < 80) {
      try {
        const fetched = await getPost(post.id)
        if (fetched) fullPost = { ...post, ...fetched }
      } catch {}
    }

    const newItem = postToEpaperArticleItem(fullPost, {
      span: activePage.items.length === 0 ? 'lead' : 'normal',
      isHeadlineOnly: activePage.pageNumber <= 2,
    })
    updateDraftPage(activePageIdx, (pg) => ({
      ...pg,
      items: [...pg.items, newItem],
    }))
    setPostPickerOpen(false)
    setTimeout(syncDraftReferences, 0)
    setMsg(`✅ "${fullPost.title}" পৃষ্ঠা ${toBnDigits(activePage.pageNumber)}-এ যুক্ত হয়েছে।`)
  }

  function addCustomBoxToActivePage() {
    if (!activePage) return
    const customItem: EpaperArticleItem = {
      id: `custom-${Date.now()}`,
      postId: null,
      title: 'বিশেষ ঘোষণা / সম্পাদকীয় বক্স',
      kicker: 'বিশেষ',
      subtitle: '',
      author: '■ সম্পাদকীয় ডেস্ক',
      category: 'বিশেষ',
      excerpt: 'এখানে আপনার কাস্টম সংবাদ, নোটিশ, শুভেচ্ছা বা বিজ্ঞাপনের লেখা লিখুন...',
      fullExcerpt: 'এখানে আপনার কাস্টম সংবাদ, নোটিশ, শুভেচ্ছা বা বিজ্ঞাপনের লেখা লিখুন...',
      highlights: null,
      jumpNote: null,
      imageUrl: null,
      imageCaption: null,
      photoCredit: null,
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
    setTimeout(syncDraftReferences, 0)
  }

  async function handleUploadPageImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !activePage) return
    if (!file.type.startsWith('image/')) {
      setMsg('❌ অনুগ্রহ করে একটি ইমেজ ফাইল (JPG, PNG, WebP) নির্বাচন করুন।')
      return
    }
    setUploadingPageImg(true)
    setMsg('')
    try {
      const url = await uploadImage(token, file)
      updateDraftPage(activePageIdx, (pg) => ({
        ...pg,
        pageMode: 'image',
        pageImageUrl: url,
      }))
      setMsg(`✅ পৃষ্ঠা ${toBnDigits(activePage.pageNumber)}-এর ছবি Supabase-এ আপলোড হয়েছে!`)
    } catch (err: any) {
      setMsg('❌ ছবি আপলোড ব্যর্থ: ' + (err?.message || 'Unknown error'))
    }
    setUploadingPageImg(false)
  }

  function getRelativePercent(clientX: number, clientY: number): { px: number; py: number } | null {
    const el = imgCanvasRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const px = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
    const py = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100))
    return { px, py }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!drawMode || !activePage?.pageImageUrl) return
    const pt = getRelativePercent(e.clientX, e.clientY)
    if (!pt) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragBox({ startX: pt.px, startY: pt.py, currX: pt.px, currY: pt.py })
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragBox) return
    const pt = getRelativePercent(e.clientX, e.clientY)
    if (!pt) return
    setDragBox((prev) => (prev ? { ...prev, currX: pt.px, currY: pt.py } : null))
  }

  function handlePointerUp() {
    if (!dragBox || !activePage) return
    const x = Number(Math.min(dragBox.startX, dragBox.currX).toFixed(2))
    const y = Number(Math.min(dragBox.startY, dragBox.currY).toFixed(2))
    const w = Number(Math.abs(dragBox.currX - dragBox.startX).toFixed(2))
    const h = Number(Math.abs(dragBox.currY - dragBox.startY).toFixed(2))
    setDragBox(null)

    if (w < 3 || h < 2) return

    const newHs: EpaperHotspot = {
      id: `hs-${Date.now()}`,
      x,
      y,
      w,
      h,
      title: `সংবাদ বক্স #${toBnDigits((activePage.hotspots || []).length + 1)}`,
      category: 'ক্যাম্পাস সংবাদ',
      author: 'মাভাবিপ্রবি প্রতিনিধি',
      postId: null,
      body: '',
      continuedPageNumber: null,
      continuedHotspotId: null,
    }

    updateDraftPage(activePageIdx, (pg) => ({
      ...pg,
      hotspots: [...(pg.hotspots || []), newHs],
    }))
    setSelectedHotspotId(newHs.id)
    setDrawMode(false)
  }

  function updateSelectedHotspot(updater: (hs: EpaperHotspot) => EpaperHotspot) {
    if (!selectedHotspotId) return
    updateDraftPage(activePageIdx, (pg) => ({
      ...pg,
      hotspots: (pg.hotspots || []).map((hs) =>
        hs.id === selectedHotspotId ? updater(hs) : hs
      ),
    }))
  }

  async function linkPostToHotspot(post: Post) {
    let fullPost = post
    if (!post.body || post.body.trim().length < 80) {
      try {
        const fetched = await getPost(post.id)
        if (fetched) fullPost = { ...post, ...fetched }
      } catch {}
    }

    updateSelectedHotspot((hs) => ({
      ...hs,
      postId: fullPost.id,
      title: fullPost.title,
      category: fullPost.category || hs.category,
      author: fullPost.author || hs.author,
      body: truncateNewspaperText(fullPost.body || fullPost.summary || '', 4500),
    }))
    setHotspotPostPickerOpen(false)
    setMsg(`✅ "${fullPost.title}" হটস্পট বক্সের সাথে লিংক হয়েছে।`)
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
              দৈনিক, সাপ্তাহিক (৭ দিন) ও মাসিক (৩০ দিন) অটো সংস্করণ তৈরি করুন অথবা এডিটেবল স্টুডিওতে নিজের মতো সাজান।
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
                        ? 'দৈনিক সংস্করণ'
                        : fq === 'weekly'
                          ? 'সাপ্তাহিক সংখ্যা (৭ দিন)'
                          : 'মাসিক সংখ্যা (৩০ দিন)'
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
              placeholder="যেমন: দৈনিক সংস্করণ"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">সর্বোচ্চ পাতা (অটো):</label>
            <select
              className={inp}
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
            >
              <option value={0}>স্বয়ংক্রিয় (সব নিউজ কাভার)</option>
              {[3, 4, 6, 8, 12, 16, 20, 24].map((n) => (
                <option key={n} value={n}>
                  সর্বোচ্চ {toBnDigits(n)} পাতা
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <LayoutTemplate className="size-4 text-cyan-700" />
              <span>ই-পেপারের রঙ ও ডিজাইন থিম বাছাই করুন:</span>
            </label>
            <button
              type="button"
              onClick={() => void handleSaveDefaults()}
              disabled={busy}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-700 hover:underline cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" />
              <span>এটি লাইভ ডিফল্ট হিসেবে সেভ রাখুন</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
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
            onClick={() => void handleAutoGenerate()}
            disabled={busy}
            style={{ color: '#ffffff' }}
            className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs sm:text-sm font-bold shadow cursor-pointer disabled:opacity-60"
          >
            <Wand2 className="size-4" />
            <span>{busy ? 'লোড হচ্ছে...' : 'ওয়েবসাইটের নিউজ থেকে অটো ই-পেপার তৈরি করুন'}</span>
          </button>

          <button
            type="button"
            onClick={() => addBlankPage('custom-grid')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-600 bg-cyan-50 hover:bg-cyan-100 px-3.5 py-2.5 text-xs font-bold text-cyan-900 cursor-pointer"
          >
            <LayoutGrid className="size-4" />
            <span>{draft ? '+ এডিটেবল লেআউট পাতা' : 'এডিটেবল লেআউট দিয়ে শুরু'}</span>
          </button>

          <button
            type="button"
            onClick={() => addBlankPage('dynamic')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{draft ? 'নতুন কলাম পাতা' : 'খালি কলাম পাতা দিয়ে শুরু'}</span>
          </button>

          <button
            type="button"
            onClick={() => addBlankPage('image')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3.5 py-2.5 text-xs font-bold text-rose-800 cursor-pointer"
          >
            <ImageIcon className="size-4" />
            <span>{draft ? 'নতুন ছবি/মুদ্রিত পাতা' : 'মুদ্রিত ছবির পাতা দিয়ে শুরু'}</span>
          </button>
        </div>

        {msg && (
          <p className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold text-center">
            {msg}
          </p>
        )}
      </div>

      {/* ২. ড্রাফট এডিটর */}
      {draft && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                পাতা ও কনটেন্ট এডিটর ({FREQUENCY_LABELS[frequency]} • {selectedDate})
              </h3>
              <p className="text-[11px] text-slate-500">
                পৃষ্ঠা ১ ও ২-এ সূচি এবং পৃষ্ঠা ৩ থেকে বিস্তারিত সংবাদ, অথবা এডিটেবল ট্যাবে নিজেই গ্রিড সাজান।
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

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {draft.pages.map((pg, idx) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => {
                  setActivePageIdx(idx)
                  setSelectedHotspotId(null)
                  setDrawMode(false)
                }}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition inline-flex items-center gap-1 ${
                  idx === activePageIdx
                    ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pg.pageMode === 'image' && <ImageIcon className="size-3" />}
                {pg.pageMode === 'custom-grid' && <LayoutGrid className="size-3" />}
                <span>
                  পৃষ্ঠা {toBnDigits(pg.pageNumber)} ({pg.sectionTitle})
                </span>
              </button>
            ))}
          </div>

          {activePage && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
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
                  <label className="font-bold text-slate-700 block mb-1">এই পাতার থিম:</label>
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
                    <option value="">মূল থিম অনুযায়ী</option>
                    {EPAPER_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">পাতার এডিটিং ট্যাব:</label>
                  <div className="grid grid-cols-3 gap-1 bg-white border border-slate-300 rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => switchPageMode(activePageIdx, 'dynamic')}
                      className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                        (activePage.pageMode || 'dynamic') === 'dynamic'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      কলাম ব্রডশিট
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPageMode(activePageIdx, 'custom-grid')}
                      className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                        activePage.pageMode === 'custom-grid'
                          ? 'bg-cyan-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      এডিটেবল লেআউট
                    </button>
                    <button
                      type="button"
                      onClick={() => switchPageMode(activePageIdx, 'image')}
                      className={`py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                        activePage.pageMode === 'image'
                          ? 'bg-rose-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      ছবি ও হটস্পট
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => movePageOrder(activePageIdx, -1)}
                    disabled={activePageIdx === 0}
                    className="inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1 font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="size-3" />
                    <span>পাতা আগে নিন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => movePageOrder(activePageIdx, 1)}
                    disabled={activePageIdx === draft.pages.length - 1}
                    className="inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1 font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <span>পাতা পরে নিন</span>
                    <ArrowRight className="size-3" />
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

              {activePage.pageMode === 'custom-grid' ? (
                <EpaperEditableStudio
                  page={activePage}
                  posts={posts}
                  onUpdatePage={(updater) => updateDraftPage(activePageIdx, updater)}
                  onSyncReferences={syncDraftReferences}
                />
              ) : activePage.pageMode === 'image' ? (
                <div className="space-y-3 bg-white border border-rose-200 rounded-xl p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        পূর্ণ পাতার ছবি আপলোড ও হটস্পট বক্স ম্যাপিং
                      </p>
                      <p className="text-[11px] text-slate-500">
                        InDesign বা Canva থেকে তৈরি পত্রিকার পাতা আপলোড করে প্রতিটি খবরের ওপর বক্স আঁকুন।
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3 py-2 text-xs font-bold cursor-pointer shadow-xs">
                      <Upload className="size-3.5" />
                      <span>{uploadingPageImg ? 'আপলোড হচ্ছে...' : 'পাতার ছবি আপলোড করুন'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPageImg}
                        onChange={(e) => void handleUploadPageImage(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="text-xs">
                    <label className="font-bold text-slate-700 block mb-1">
                      অথবা সরাসরি ছবির লিংক দিন:
                    </label>
                    <input
                      className={smallInp}
                      value={activePage.pageImageUrl || ''}
                      onChange={(e) =>
                        updateDraftPage(activePageIdx, (pg) => ({
                          ...pg,
                          pageImageUrl: e.target.value,
                        }))
                      }
                      placeholder="https://.../page-1.jpg"
                    />
                  </div>

                  {activePage.pageImageUrl && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 p-2 rounded-lg text-xs">
                        <span className="font-bold text-slate-700">
                          মোট হটস্পট বক্স: {toBnDigits((activePage.hotspots || []).length)}টি
                        </span>
                        <button
                          type="button"
                          onClick={() => setDrawMode((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold cursor-pointer transition ${
                            drawMode
                              ? 'bg-amber-500 text-white shadow'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Crosshair className="size-3.5" />
                          <span>
                            {drawMode
                              ? 'আঁকা চালু আছে (আঙুল/মাউস টেনে বক্স আঁকুন)'
                              : '+ নতুন খবরের ওপর বক্স আঁকুন'}
                          </span>
                        </button>
                      </div>

                      <div
                        ref={imgCanvasRef}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        className={`relative w-full max-w-2xl mx-auto border-2 border-slate-400 select-none ${
                          drawMode ? 'cursor-crosshair touch-none ring-4 ring-amber-400/50' : ''
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activePage.pageImageUrl}
                          alt="Hotspot Mapper"
                          className="w-full h-auto block pointer-events-none"
                        />

                        {(activePage.hotspots || []).map((hs, i) => {
                          const isSel = hs.id === selectedHotspotId
                          return (
                            <button
                              key={hs.id}
                              type="button"
                              onClick={(e) => {
                                if (drawMode) return
                                e.stopPropagation()
                                setSelectedHotspotId(hs.id)
                              }}
                              style={{
                                left: `${hs.x}%`,
                                top: `${hs.y}%`,
                                width: `${hs.w}%`,
                                height: `${hs.h}%`,
                              }}
                              className={`absolute flex items-start justify-start p-0.5 text-[10px] font-black transition cursor-pointer ${
                                isSel
                                  ? 'bg-rose-500/30 border-2 border-rose-600 text-white z-20'
                                  : 'bg-cyan-500/20 border border-cyan-600 text-cyan-950 z-10 hover:bg-amber-400/30'
                              }`}
                            >
                              <span className="bg-black/75 text-white px-1 rounded">
                                #{toBnDigits(i + 1)}
                              </span>
                            </button>
                          )
                        })}

                        {dragBox && (
                          <div
                            style={{
                              left: `${Math.min(dragBox.startX, dragBox.currX)}%`,
                              top: `${Math.min(dragBox.startY, dragBox.currY)}%`,
                              width: `${Math.abs(dragBox.currX - dragBox.startX)}%`,
                              height: `${Math.abs(dragBox.currY - dragBox.startY)}%`,
                            }}
                            className="absolute border-2 border-dashed border-amber-500 bg-amber-400/25 pointer-events-none z-30"
                          />
                        )}
                      </div>

                      {selectedHotspot && (
                        <div className="rounded-xl border border-cyan-300 bg-cyan-50/40 p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2 border-b border-cyan-200 pb-1.5">
                            <span className="font-bold text-slate-900">
                              নির্বাচিত বক্স এডিট: {selectedHotspot.title}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setHotspotPostPickerOpen((v) => !v)}
                                className="rounded-lg bg-emerald-700 text-white px-2.5 py-1 font-bold cursor-pointer"
                              >
                                ওয়েবসাইটের নিউজ লিংক করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateDraftPage(activePageIdx, (pg) => ({
                                    ...pg,
                                    hotspots: (pg.hotspots || []).filter(
                                      (h) => h.id !== selectedHotspot.id
                                    ),
                                  }))
                                  setSelectedHotspotId(null)
                                }}
                                className="text-rose-600 font-bold hover:underline cursor-pointer"
                              >
                                মুছুন
                              </button>
                            </div>
                          </div>

                          {hotspotPostPickerOpen && (
                            <div className="rounded-lg border bg-white p-2 space-y-1.5">
                              <input
                                className={smallInp}
                                placeholder="সংবাদ খুঁজুন..."
                                value={postSearch}
                                onChange={(e) => setPostSearch(e.target.value)}
                              />
                              <div className="max-h-40 overflow-y-auto divide-y">
                                {filteredPostsForPicker.slice(0, 20).map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => void linkPostToHotspot(p)}
                                    className="w-full text-left py-1 px-2 hover:bg-emerald-50 font-semibold truncate cursor-pointer"
                                  >
                                    {p.title}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              className={smallInp}
                              value={selectedHotspot.title}
                              onChange={(e) =>
                                updateSelectedHotspot((h) => ({ ...h, title: e.target.value }))
                              }
                              placeholder="সংবাদের শিরোনাম"
                            />
                            <input
                              className={smallInp}
                              value={selectedHotspot.category || ''}
                              onChange={(e) =>
                                updateSelectedHotspot((h) => ({ ...h, category: e.target.value }))
                              }
                              placeholder="বিভাগ (যেমন: ক্যাম্পাস)"
                            />
                            <input
                              className={smallInp}
                              value={selectedHotspot.author || ''}
                              onChange={(e) =>
                                updateSelectedHotspot((h) => ({ ...h, author: e.target.value }))
                              }
                              placeholder="প্রতিবেদক"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="font-bold text-slate-700 block mb-0.5">
                                পরের পাতায় বাকি অংশ থাকলে (পাতা নির্বাচন):
                              </label>
                              <select
                                className={smallInp}
                                value={selectedHotspot.continuedPageNumber || ''}
                                onChange={(e) =>
                                  updateSelectedHotspot((h) => ({
                                    ...h,
                                    continuedPageNumber: e.target.value
                                      ? Number(e.target.value)
                                      : null,
                                    continuedHotspotId: null,
                                  }))
                                }
                              >
                                <option value="">নেই (সম্পূর্ণ খবর এই বক্সেই)</option>
                                {draft.pages
                                  .filter((pg) => pg.pageNumber !== activePage.pageNumber)
                                  .map((pg) => (
                                    <option key={pg.id} value={pg.pageNumber}>
                                      পৃষ্ঠা {toBnDigits(pg.pageNumber)} ({pg.sectionTitle})
                                    </option>
                                  ))}
                              </select>
                            </div>

                            {selectedHotspot.continuedPageNumber && (
                              <div>
                                <label className="font-bold text-slate-700 block mb-0.5">
                                  ওই পাতার কোন বক্সটির সাথে জুড়বেন:
                                </label>
                                <select
                                  className={smallInp}
                                  value={selectedHotspot.continuedHotspotId || ''}
                                  onChange={(e) =>
                                    updateSelectedHotspot((h) => ({
                                      ...h,
                                      continuedHotspotId: e.target.value || null,
                                    }))
                                  }
                                >
                                  <option value="">বক্স নির্বাচন করুন</option>
                                  {(
                                    draft.pages.find(
                                      (pg) =>
                                        pg.pageNumber === selectedHotspot.continuedPageNumber
                                    )?.hotspots || []
                                  ).map((h2, idx2) => (
                                    <option key={h2.id} value={h2.id}>
                                      #{toBnDigits(idx2 + 1)} — {h2.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <textarea
                            rows={3}
                            className={smallInp}
                            value={selectedHotspot.body || ''}
                            onChange={(e) =>
                              updateSelectedHotspot((h) => ({ ...h, body: e.target.value }))
                            }
                            placeholder="টেক্সট ভিউ-এর জন্য সংবাদের মূল লেখা..."
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2 pt-1">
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
                            onClick={() => void addPostToActivePage(p)}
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

                  <div className="space-y-2">
                    {activePage.items.map((item, idx) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 border-b pb-1.5">
                          <span className="font-bold text-slate-800">
                            খবর #{toBnDigits(idx + 1)}{' '}
                            {item.category ? `(${item.category})` : ''}{' '}
                            {item.assignedColumnNumber
                              ? `• কলাম ${toBnDigits(item.assignedColumnNumber)}`
                              : ''}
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
                              onClick={() => {
                                updateDraftPage(activePageIdx, (pg) => ({
                                  ...pg,
                                  items: pg.items.filter((_, i) => i !== idx),
                                }))
                                setTimeout(syncDraftReferences, 0)
                              }}
                              className="inline-flex items-center gap-1 text-rose-600 font-bold hover:underline ml-1 cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                              <span>বাদ দিন</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            className={`${smallInp} sm:col-span-2`}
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
                          <input
                            className={smallInp}
                            value={item.photoCredit || ''}
                            onChange={(e) =>
                              updateDraftPage(activePageIdx, (pg) => ({
                                ...pg,
                                items: pg.items.map((it, i) =>
                                  i === idx ? { ...it, photoCredit: e.target.value || null } : it
                                ),
                              }))
                            }
                            placeholder="ছবির ক্রেডিট"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                            <option value="second-lead">সেকেন্ড লিড (ডান কলাম)</option>
                            <option value="wide">বড় মাঝারি (৪-কলাম)</option>
                            <option value="anchor">বটম অ্যাঙ্কর রিপোর্ট</option>
                            <option value="normal">সাধারণ কলাম (২-কলাম)</option>
                            <option value="box">রঙিন হাইলাইট বক্স</option>
                          </select>

                          <select
                            className={smallInp}
                            value={item.colSpan || ''}
                            onChange={(e) =>
                              updateDraftPage(activePageIdx, (pg) => ({
                                ...pg,
                                items: pg.items.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        colSpan: e.target.value
                                          ? (Number(e.target.value) as EpaperArticleItem['colSpan'])
                                          : undefined,
                                      }
                                    : it
                                ),
                              }))
                            }
                          >
                            <option value="">কলাম: অটো</option>
                            <option value="2">২ কলাম</option>
                            <option value="3">৩ কলাম</option>
                            <option value="4">৪ কলাম</option>
                            <option value="5">৫ কলাম</option>
                            <option value="6">৬ কলাম</option>
                            <option value="8">পুরো ৮ কলাম</option>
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

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <textarea
                            rows={3}
                            className={smallInp}
                            value={item.excerpt || item.fullExcerpt || ''}
                            onChange={(e) =>
                              updateDraftPage(activePageIdx, (pg) => ({
                                ...pg,
                                items: pg.items.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        excerpt: e.target.value,
                                        fullExcerpt: e.target.value,
                                      }
                                    : it
                                ),
                              }))
                            }
                            placeholder="কলামের মূল বিবরণ"
                          />
                          <div className="space-y-1.5">
                            <textarea
                              rows={2}
                              className={smallInp}
                              value={(item.highlights || []).join('\n')}
                              onChange={(e) => {
                                const lines = e.target.value
                                  .split('\n')
                                  .map((l) => l.trim())
                                  .filter(Boolean)
                                updateDraftPage(activePageIdx, (pg) => ({
                                  ...pg,
                                  items: pg.items.map((it, i) =>
                                    i === idx
                                      ? { ...it, highlights: lines.length > 0 ? lines : null }
                                      : it
                                  ),
                                }))
                              }}
                              placeholder="■ বুলেট পয়েন্ট বক্স (প্রতি লাইনে ১টি করে)"
                            />
                            <input
                              className={smallInp}
                              value={item.jumpNote || ''}
                              onChange={(e) =>
                                updateDraftPage(activePageIdx, (pg) => ({
                                  ...pg,
                                  items: pg.items.map((it, i) =>
                                    i === idx ? { ...it, jumpNote: e.target.value || null } : it
                                  ),
                                }))
                              }
                              placeholder="পৃষ্ঠা ও কলাম তথ্য (যেমন: বিস্তারিত: পৃষ্ঠা ৩, কলাম ১ →)"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {showPreview && activePage && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-slate-600">
                লাইভ পাতা প্রিভিউ (পৃষ্ঠা {toBnDigits(activePage.pageNumber)}):
              </p>
              <div className="overflow-x-auto border rounded-xl bg-slate-200 p-2 sm:p-4">
                <div className="min-w-[320px] max-w-5xl mx-auto">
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
                    মোট {toBnDigits(entry.pageCount)} পাতা · থিম: {entry.templateId}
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
