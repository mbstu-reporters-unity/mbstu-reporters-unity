'use client'

import React, { useMemo, useRef, useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Columns3,
  Image as ImageIcon,
  Maximize2,
  Minus,
  Move,
  Paintbrush,
  Plus,
  RefreshCw,
  Rows3,
  Search,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { getPost, type Post } from '../../lib/sb'
import {
  postToEpaperArticleItem,
  truncateNewspaperText,
  type EpaperArticleItem,
  type EpaperHighlightColor,
  type EpaperPage,
} from '../../lib/epaper'
import { toBnDigits } from '../../lib/calendar-engine'

const TITLE_BG_SWATCHES = [
  { label: 'রঙহীন', bg: '', text: '' },
  { label: 'হলুদ হাইলাইট', bg: '#fef08a', text: '#1A1A1A' },
  { label: 'লাল ব্যানার', bg: '#dc2626', text: '#ffffff' },
  { label: 'গাঢ় নেভি', bg: '#0f172a', text: '#ffffff' },
  { label: 'জাতীয় সবুজ', bg: '#065f46', text: '#ffffff' },
  { label: 'নীল টিন্ট', bg: '#dbeafe', text: '#1e3a8a' },
  { label: 'গোলাপি', bg: '#ffe4e6', text: '#881337' },
]

const BODY_BG_SWATCHES = [
  { label: 'রঙহীন', bg: '' },
  { label: 'হালকা ক্রিম', bg: '#fffbeb' },
  { label: 'আকাশি', bg: '#eff6ff' },
  { label: 'সবুজাভ', bg: '#ecfdf5' },
  { label: 'হালকা লালচে', bg: '#fff1f2' },
  { label: 'সফট ধূসর', bg: '#f1f5f9' },
]

const smallInp =
  'w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-cyan-600'

interface EpaperEditableStudioProps {
  page: EpaperPage
  posts: Post[]
  onUpdatePage: (updater: (pg: EpaperPage) => EpaperPage) => void
  onSyncReferences: () => void
}

export function EpaperEditableStudio({
  page,
  posts,
  onUpdatePage,
  onSyncReferences,
}: EpaperEditableStudioProps) {
  const cols = Math.max(2, Math.min(12, page.gridColumns || 8))
  const rows = Math.max(1, Math.min(16, page.gridRows || 4))

  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    page.items[0]?.id || null
  )
  const [postPickerOpen, setPostPickerOpen] = useState<boolean>(false)
  const [postSearch, setPostSearch] = useState<string>('')
  const [targetSlot, setTargetSlot] = useState<{ col: number; row: number } | null>(null)
  const [moveMode, setMoveMode] = useState<boolean>(false)
  const [addingPostId, setAddingPostId] = useState<string | null>(null)

  const gridRef = useRef<HTMLDivElement>(null)

  const selectedItem = useMemo(
    () => page.items.find((it) => it.id === selectedItemId) || null,
    [page.items, selectedItemId]
  )

  const filteredPosts = useMemo(() => {
    const q = postSearch.trim().toLowerCase()
    return posts.filter((p) => {
      if (!q) return true
      return [p.title, p.category, p.author].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    })
  }, [posts, postSearch])

  function updateItem(itemId: string, updater: (it: EpaperArticleItem) => EpaperArticleItem) {
    onUpdatePage((pg) => ({
      ...pg,
      pageMode: 'custom-grid',
      items: pg.items.map((it) => (it.id === itemId ? updater(it) : it)),
    }))
  }

  function ensureGridDefaults(pg: EpaperPage, nextCols: number, nextRows: number): EpaperPage {
    const currColWidths = pg.colWidths || []
    const nextColWidths = Array.from({ length: nextCols }, (_, i) => currColWidths[i] || 1)
    const currRowHeights = pg.rowHeights || []
    const nextRowHeights = Array.from({ length: nextRows }, (_, i) => currRowHeights[i] || 160)
    return {
      ...pg,
      pageMode: 'custom-grid',
      gridColumns: nextCols,
      gridRows: nextRows,
      colWidths: nextColWidths,
      rowHeights: nextRowHeights,
    }
  }

  function changeColumnCount(delta: number) {
    const nextCols = Math.max(2, Math.min(12, cols + delta))
    onUpdatePage((pg) => {
      const updated = ensureGridDefaults(pg, nextCols, rows)
      return {
        ...updated,
        items: updated.items.map((it) => {
          const cStart = Math.max(1, Math.min(nextCols, it.gridColStart || 1))
          const cSpan = Math.max(1, Math.min(nextCols - cStart + 1, it.gridColSpan || 2))
          return {
            ...it,
            gridColStart: cStart,
            gridColSpan: cSpan,
            assignedColumnNumber: cStart,
          }
        }),
      }
    })
  }

  function changeRowCount(delta: number) {
    const nextRows = Math.max(1, Math.min(16, rows + delta))
    onUpdatePage((pg) => {
      const updated = ensureGridDefaults(pg, cols, nextRows)
      return {
        ...updated,
        items: updated.items.map((it) => {
          const rStart = Math.max(1, Math.min(nextRows, it.gridRowStart || 1))
          const rSpan = Math.max(1, Math.min(nextRows - rStart + 1, it.gridRowSpan || 1))
          return { ...it, gridRowStart: rStart, gridRowSpan: rSpan }
        }),
      }
    })
  }

  function updateColWidth(colIndex: number, nextWeight: number) {
    const safeWeight = Math.max(0.5, Math.min(4, Number(nextWeight.toFixed(1))))
    onUpdatePage((pg) => {
      const base = ensureGridDefaults(pg, cols, rows)
      const next = [...(base.colWidths || [])]
      next[colIndex] = safeWeight
      return { ...base, colWidths: next }
    })
  }

  function updateRowHeight(rowIndex: number, nextHeight: number) {
    const safeH = Math.max(90, Math.min(560, Math.round(nextHeight)))
    onUpdatePage((pg) => {
      const base = ensureGridDefaults(pg, cols, rows)
      const next = [...(base.rowHeights || [])]
      next[rowIndex] = safeH
      return { ...base, rowHeights: next }
    })
  }

  function findNextFreeSlot(): { col: number; row: number } {
    if (targetSlot) return targetSlot
    const occupied = new Set<string>()
    for (const it of page.items) {
      const cs = it.gridColStart || 1
      const cspan = it.gridColSpan || 2
      const rs = it.gridRowStart || 1
      const rspan = it.gridRowSpan || 1
      for (let r = rs; r < rs + rspan; r++) {
        for (let c = cs; c < cs + cspan; c++) {
          occupied.add(`${c}-${r}`)
        }
      }
    }
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        if (!occupied.has(`${c}-${r}`)) return { col: c, row: r }
      }
    }
    return { col: 1, row: Math.min(rows, page.items.length + 1) }
  }

  async function addPostToGrid(post: Post) {
    setAddingPostId(post.id)
    let fullPost = post
    if (!post.body || post.body.trim().length < 80) {
      try {
        const fetched = await getPost(post.id)
        if (fetched) fullPost = { ...post, ...fetched }
      } catch {}
    }
    setAddingPostId(null)

    const slot = findNextFreeSlot()
    const defaultSpan = Math.min(2, cols - slot.col + 1)
    const item = postToEpaperArticleItem(fullPost, {
      span: page.items.length === 0 ? 'lead' : 'normal',
      isHeadlineOnly: page.pageNumber <= 2,
      assignedColumnNumber: slot.col,
    })

    const configured: EpaperArticleItem = {
      ...item,
      id: `grid-${fullPost.id}-${Date.now()}`,
      gridColStart: slot.col,
      gridColSpan: defaultSpan,
      gridRowStart: slot.row,
      gridRowSpan: 1,
      imageWidthPct: 100,
      imageHeightPx: page.items.length === 0 ? 190 : 125,
      imageFit: 'cover',
      imageAlign: 'center',
      titleFontSizePx: page.items.length === 0 ? 22 : 15,
      bodyFontSizePx: 11,
      creditFontSizePx: 8.5,
      assignedColumnNumber: slot.col,
    }

    onUpdatePage((pg) => {
      const base = ensureGridDefaults(pg, cols, rows)
      return { ...base, items: [...base.items, configured] }
    })
    setSelectedItemId(configured.id)
    setTargetSlot(null)
    setPostPickerOpen(false)
    onSyncReferences()
  }

  function addCustomBlockToGrid() {
    const slot = findNextFreeSlot()
    const custom: EpaperArticleItem = {
      id: `grid-custom-${Date.now()}`,
      postId: null,
      title: 'বিশেষ শিরোনাম / বক্স',
      kicker: 'বিশেষ',
      subtitle: null,
      author: '■ সম্পাদকীয় ডেস্ক',
      category: 'বিশেষ',
      excerpt: 'এখানে সংবাদের লেখা বা ঘোষণা যুক্ত করুন...',
      fullExcerpt: 'এখানে সংবাদের লেখা বা ঘোষণা যুক্ত করুন...',
      isHeadlineOnly: false,
      imageUrl: null,
      photoCredit: null,
      span: 'box',
      highlightColor: 'amber',
      gridColStart: slot.col,
      gridColSpan: Math.min(2, cols - slot.col + 1),
      gridRowStart: slot.row,
      gridRowSpan: 1,
      imageWidthPct: 100,
      imageHeightPx: 120,
      imageFit: 'cover',
      imageAlign: 'center',
      titleFontSizePx: 16,
      bodyFontSizePx: 11,
      creditFontSizePx: 8.5,
      titleBgColor: '#fef08a',
      titleTextColor: '#1A1A1A',
      assignedColumnNumber: slot.col,
    }

    onUpdatePage((pg) => {
      const base = ensureGridDefaults(pg, cols, rows)
      return { ...base, items: [...base.items, custom] }
    })
    setSelectedItemId(custom.id)
    setTargetSlot(null)
  }

  function autoPopulateGridFromExisting() {
    onUpdatePage((pg) => {
      const base = ensureGridDefaults(pg, cols, rows)
      let curCol = 1
      let curRow = 1
      const mapped = base.items.map((it, idx) => {
        const span =
          it.gridColSpan || (idx === 0 ? Math.min(4, cols) : Math.min(2, cols))
        const rowSpan = it.gridRowSpan || (idx === 0 ? Math.min(2, rows) : 1)
        if (curCol + span - 1 > cols) {
          curCol = 1
          curRow = Math.min(rows, curRow + 1)
        }
        const placed: EpaperArticleItem = {
          ...it,
          gridColStart: it.gridColStart || curCol,
          gridColSpan: span,
          gridRowStart: it.gridRowStart || curRow,
          gridRowSpan: rowSpan,
          imageWidthPct: it.imageWidthPct || 100,
          imageHeightPx: it.imageHeightPx || (idx === 0 ? 200 : 120),
          imageFit: it.imageFit || 'cover',
          imageAlign: it.imageAlign || 'center',
          titleFontSizePx: it.titleFontSizePx || (idx === 0 ? 24 : 15),
          bodyFontSizePx: it.bodyFontSizePx || 11,
          creditFontSizePx: it.creditFontSizePx || 8.5,
          assignedColumnNumber: it.gridColStart || curCol,
        }
        curCol += span
        return placed
      })
      return { ...base, items: mapped }
    })
    onSyncReferences()
  }

  // কার্ডের কোণা টেনে কলাম ও সারি রিসাইজ
  function startGridSpanResize(e: React.PointerEvent, item: EpaperArticleItem) {
    e.stopPropagation()
    e.preventDefault()
    const gridEl = gridRef.current
    if (!gridEl) return

    const rect = gridEl.getBoundingClientRect()
    const colW = rect.width / cols
    const rowH = rect.height / rows
    const startX = e.clientX
    const startY = e.clientY
    const initColSpan = item.gridColSpan || 2
    const initRowSpan = item.gridRowSpan || 1
    const colStart = item.gridColStart || 1
    const rowStart = item.gridRowStart || 1

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      const deltaCols = Math.round(dx / Math.max(40, colW))
      const deltaRows = Math.round(dy / Math.max(40, rowH))
      const nextColSpan = Math.max(1, Math.min(cols - colStart + 1, initColSpan + deltaCols))
      const nextRowSpan = Math.max(1, Math.min(rows - rowStart + 1, initRowSpan + deltaRows))
      updateItem(item.id, (it) => ({
        ...it,
        gridColSpan: nextColSpan,
        gridRowSpan: nextRowSpan,
      }))
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      onSyncReferences()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  // ছবির কোণায় টেনে ছবির প্রস্থ (Width %) ও দৈর্ঘ্য/উচ্চতা (Height px) একসাথে রিসাইজ
  function startImageDimensionDrag(
    e: React.PointerEvent,
    item: EpaperArticleItem,
    cardWidthPx: number
  ) {
    e.stopPropagation()
    e.preventDefault()
    const startX = e.clientX
    const startY = e.clientY
    const initW = item.imageWidthPct || 100
    const initH = item.imageHeightPx || 130
    const baseW = Math.max(120, cardWidthPx)

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      const deltaPct = (dx / baseW) * 100
      const nextW = Math.max(25, Math.min(100, Math.round(initW + deltaPct)))
      const nextH = Math.max(55, Math.min(480, Math.round(initH + dy)))
      updateItem(item.id, (it) => ({
        ...it,
        imageWidthPct: nextW,
        imageHeightPx: nextH,
      }))
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const colTemplate = Array.from({ length: cols }, (_, i) => {
    const w = page.colWidths?.[i]
    return w && w > 0 ? `${w}fr` : '1fr'
  }).join(' ')

  const rowTemplate = Array.from({ length: rows }, (_, i) => {
    const h = page.rowHeights?.[i]
    return h && h > 0 ? `minmax(${h}px, auto)` : 'minmax(145px, auto)'
  }).join(' ')

  return (
    <div className="space-y-3 bg-white border border-cyan-300 rounded-xl p-3">
      {/* ১. শীর্ষ কন্ট্রোল টুলবার */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div>
          <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
            <Sparkles className="size-4 text-cyan-700" />
            <span>এডিটেবল লেআউট স্টুডিও (পৃষ্ঠা {toBnDigits(page.pageNumber)})</span>
          </h4>
          <p className="text-[11px] text-slate-500">
            নিউজ সিলেক্ট করে কলাম ও সারিতে বসান, ছবি ও কার্ডের কোণায় টেনে দৈর্ঘ্য-প্রস্থ ও লেখার সাইজ/কালার সেট করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setPostPickerOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1.5 font-bold cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>নিউজ সিলেক্ট করে বসান</span>
          </button>

          <button
            type="button"
            onClick={addCustomBlockToGrid}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1.5 font-bold cursor-pointer"
          >
            <Type className="size-3.5" />
            <span>কাস্টম বক্স</span>
          </button>

          <button
            type="button"
            onClick={autoPopulateGridFromExisting}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-600 text-cyan-800 bg-cyan-50 hover:bg-cyan-100 px-2.5 py-1.5 font-bold cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            <span>অটো সাজান ও কলাম রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* ২. কলাম ও সারি সংখ্যা কন্ট্রোল */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-slate-700 inline-flex items-center gap-1">
            <Columns3 className="size-3.5 text-cyan-700" />
            <span>মোট কলাম: {toBnDigits(cols)}টি</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeColumnCount(-1)}
              disabled={cols <= 2}
              className="p-1 rounded border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              title="কলাম কমান"
            >
              <Minus className="size-3.5" />
            </button>
            {[4, 6, 8].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => changeColumnCount(preset - cols)}
                className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                  cols === preset
                    ? 'bg-cyan-700 text-white border-cyan-700'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {toBnDigits(preset)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => changeColumnCount(1)}
              disabled={cols >= 12}
              className="p-1 rounded border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              title="নতুন কলাম যোগ করুন"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-slate-700 inline-flex items-center gap-1">
            <Rows3 className="size-3.5 text-rose-600" />
            <span>মোট সারি: {toBnDigits(rows)}টি</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeRowCount(-1)}
              disabled={rows <= 1}
              className="p-1 rounded border bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              title="সারি কমান"
            >
              <Minus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => changeRowCount(1)}
              disabled={rows >= 16}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border bg-rose-600 text-white font-bold cursor-pointer"
            >
              <Plus className="size-3" />
              <span>নতুন সারি</span>
            </button>
          </div>
        </div>
      </div>

      {/* নিউজ পিকার ড্রয়ার */}
      {postPickerOpen && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/30 p-3 space-y-2 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2 size-3.5 text-slate-400" />
              <input
                className={`${smallInp} pl-8`}
                placeholder="ওয়েবসাইটের নিউজ খুঁজুন (শিরোনাম, বিভাগ বা প্রতিবেদক)..."
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setPostPickerOpen(false)
                setTargetSlot(null)
              }}
              className="p-1 text-slate-500 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {targetSlot && (
            <p className="text-[11px] font-bold text-emerald-800">
              টার্গেট অবস্থান: সারি {toBnDigits(targetSlot.row)}, কলাম {toBnDigits(targetSlot.col)}
            </p>
          )}

          <div className="max-h-56 overflow-y-auto space-y-1 divide-y divide-slate-200 bg-white rounded-lg border p-1.5">
            {filteredPosts.slice(0, 35).map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={addingPostId === p.id}
                onClick={() => void addPostToGrid(p)}
                className="w-full flex items-center justify-between gap-2 py-1.5 px-2 text-left text-xs hover:bg-emerald-50 rounded cursor-pointer disabled:opacity-50"
              >
                <span className="truncate font-semibold text-slate-800">{p.title}</span>
                <span className="shrink-0 text-[10px] font-bold text-emerald-700">
                  {addingPostId === p.id ? 'লোড হচ্ছে...' : `+ বসান (${p.category})`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ৩. ইন্টারঅ্যাক্টিভ ড্র্যাগ-রিসাইজ গ্রিড ক্যানভাস */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-slate-600">
            ক্যানভাস ({toBnDigits(cols)} কলাম × {toBnDigits(rows)} সারি) — কার্ডে ট্যাপ করে এডিট করুন
          </span>
          {selectedItem && (
            <button
              type="button"
              onClick={() => setMoveMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                moveMode
                  ? 'bg-amber-500 text-white shadow'
                  : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
              }`}
            >
              <Move className="size-3" />
              <span>
                {moveMode
                  ? 'যেকোনো ঘরে ট্যাপ করে এই নিউজটি সরান'
                  : 'অন্য কলাম/সারিতে সরান'}
              </span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto border-2 border-slate-400 rounded-lg bg-[#FAF9F6] p-2">
          <div className="min-w-[760px] space-y-1.5">
            {/* কলাম নাম্বার ও প্রস্থ কন্ট্রোল হেডার */}
            <div
              style={{ display: 'grid', gridTemplateColumns: colTemplate, gap: '8px' }}
              className="text-[10px] font-black text-center"
            >
              {Array.from({ length: cols }, (_, cIdx) => {
                const w = page.colWidths?.[cIdx] || 1
                return (
                  <div
                    key={`col-hdr-${cIdx}`}
                    className="bg-slate-200/90 border border-slate-300 rounded px-1 py-1 flex items-center justify-between gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => updateColWidth(cIdx, w - 0.2)}
                      className="px-1 bg-white rounded border text-slate-700 cursor-pointer"
                      title="কলাম সরু করুন"
                    >
                      -
                    </button>
                    <span className="truncate text-slate-800">কলাম {toBnDigits(cIdx + 1)}</span>
                    <button
                      type="button"
                      onClick={() => updateColWidth(cIdx, w + 0.2)}
                      className="px-1 bg-white rounded border text-slate-700 cursor-pointer"
                      title="কলাম চওড়া করুন"
                    >
                      +
                    </button>
                  </div>
                )
              })}
            </div>

            {/* গ্রিড ক্যানভাস */}
            <div className="relative">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: colTemplate,
                  gridTemplateRows: rowTemplate,
                  gap: '8px',
                }}
              >
                {Array.from({ length: rows }, (_, rIdx) =>
                  Array.from({ length: cols }, (_, cIdx) => {
                    const colNum = cIdx + 1
                    const rowNum = rIdx + 1
                    return (
                      <button
                        key={`slot-${rowNum}-${colNum}`}
                        type="button"
                        onClick={() => {
                          if (moveMode && selectedItem) {
                            updateItem(selectedItem.id, (it) => ({
                              ...it,
                              gridColStart: colNum,
                              gridRowStart: rowNum,
                              gridColSpan: Math.min(
                                cols - colNum + 1,
                                it.gridColSpan || 2
                              ),
                              assignedColumnNumber: colNum,
                            }))
                            setMoveMode(false)
                            onSyncReferences()
                          } else {
                            setTargetSlot({ col: colNum, row: rowNum })
                            setPostPickerOpen(true)
                          }
                        }}
                        className={`min-h-[110px] border border-dashed rounded flex flex-col items-center justify-center text-[10px] font-bold transition cursor-pointer p-1 text-center ${
                          moveMode
                            ? 'border-amber-500 bg-amber-100/50 text-amber-900 hover:bg-amber-200/70'
                            : 'border-slate-300 bg-white/40 text-slate-400 hover:border-cyan-500 hover:text-cyan-700 hover:bg-cyan-50/40'
                        }`}
                      >
                        <span>
                          সারি {toBnDigits(rowNum)} • কলাম {toBnDigits(colNum)}
                        </span>
                        <span className="text-[9px] mt-0.5">
                          {moveMode ? 'এখানে বসান' : '+ যোগ'}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>

              <div
                ref={gridRef}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  gridTemplateColumns: colTemplate,
                  gridTemplateRows: rowTemplate,
                  gap: '8px',
                  pointerEvents: 'none',
                }}
              >
                {page.items.map((item) => {
                  const isSel = item.id === selectedItemId
                  const colStart = Math.max(1, Math.min(cols, item.gridColStart || 1))
                  const colSpan = Math.max(
                    1,
                    Math.min(cols - colStart + 1, item.gridColSpan || 2)
                  )
                  const rowStart = Math.max(1, Math.min(rows, item.gridRowStart || 1))
                  const rowSpan = Math.max(
                    1,
                    Math.min(rows - rowStart + 1, item.gridRowSpan || 1)
                  )
                  const alignCls =
                    item.imageAlign === 'left'
                      ? 'mr-auto'
                      : item.imageAlign === 'right'
                        ? 'ml-auto'
                        : 'mx-auto'
                  const fitCls = item.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                  const approxCardWidthPx = (740 / cols) * colSpan

                  return (
                    <div
                      key={item.id}
                      onClick={(e) => {
                        if (moveMode) return
                        e.stopPropagation()
                        setSelectedItemId(item.id)
                      }}
                      style={{
                        gridColumn: `${colStart} / span ${colSpan}`,
                        gridRow: `${rowStart} / span ${rowSpan}`,
                        pointerEvents: moveMode ? 'none' : 'auto',
                        opacity: moveMode && !isSel ? 0.45 : 1,
                      }}
                      className={`relative flex flex-col justify-between bg-white border p-2 overflow-hidden select-none cursor-pointer transition ${
                        isSel
                          ? 'border-2 border-cyan-600 ring-2 ring-cyan-400/40 z-20 shadow-md'
                          : 'border-slate-400 z-10 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 text-[8.5px] font-black">
                          <span className="text-rose-700 truncate">
                            ▪ {item.category || 'সংবাদ'}
                          </span>
                          <span className="shrink-0 bg-slate-900 text-white px-1.5 py-0.5 rounded">
                            পৃষ্ঠা {toBnDigits(page.pageNumber)} • কলাম {toBnDigits(colStart)}
                            {colSpan > 1 ? `-${toBnDigits(colStart + colSpan - 1)}` : ''}
                          </span>
                        </div>

                        <h5
                          style={{
                            fontSize: item.titleFontSizePx
                              ? `${item.titleFontSizePx}px`
                              : '14px',
                            backgroundColor: item.titleBgColor || undefined,
                            color: item.titleTextColor || '#1A1A1A',
                            padding: item.titleBgColor ? '2px 5px' : undefined,
                            borderRadius: item.titleBgColor ? '3px' : undefined,
                          }}
                          className="font-black leading-tight break-words"
                        >
                          {item.title}
                        </h5>

                        {item.imageUrl && (
                          <div
                            style={{ width: `${item.imageWidthPct || 100}%` }}
                            className={`relative border border-slate-300 bg-slate-100 ${alignCls}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl}
                              alt=""
                              style={{
                                height: `${item.imageHeightPx || 120}px`,
                              }}
                              className={`w-full block ${fitCls}`}
                            />
                            {item.photoCredit && (
                              <span
                                style={{
                                  fontSize: `${item.creditFontSizePx || 8.5}px`,
                                }}
                                className="block text-right px-1 py-0.5 font-bold text-slate-600 bg-white/95 border-t border-slate-200 truncate"
                              >
                                {item.photoCredit}
                              </span>
                            )}
                            {/* ছবির কোণায় টেনে প্রস্থ ও দৈর্ঘ্য দুই দিকেই ছোট-বড় করার হ্যান্ডেল */}
                            {isSel && (
                              <div
                                onPointerDown={(e) =>
                                  startImageDimensionDrag(e, item, approxCardWidthPx)
                                }
                                title="টেনে ছবির প্রস্থ ও দৈর্ঘ্য ছোট-বড় করুন"
                                className="touch-none absolute bottom-0 right-0 bg-cyan-700 text-white text-[8px] font-bold px-1.5 py-0.5 flex items-center gap-0.5 cursor-nwse-resize rounded-tl shadow"
                              >
                                <Maximize2 className="size-2.5" />
                                <span>ছবি</span>
                              </div>
                            )}
                          </div>
                        )}

                        {!item.isHeadlineOnly && (item.excerpt || item.fullExcerpt) && (
                          <p
                            style={{
                              fontSize: `${item.bodyFontSizePx || 10.5}px`,
                              backgroundColor: item.bodyBgColor || undefined,
                              padding: item.bodyBgColor ? '3px 5px' : undefined,
                            }}
                            className="text-slate-800 leading-snug line-clamp-3"
                          >
                            {item.excerpt || item.fullExcerpt}
                          </p>
                        )}
                      </div>

                      {item.jumpNote && (
                        <p className="text-[8.5px] font-black text-rose-700 truncate border-t border-slate-200 pt-0.5 mt-1">
                          {item.jumpNote}
                        </p>
                      )}

                      {/* কার্ডের কোণার ড্র্যাগ-রিসাইজ হ্যান্ডেল (কলাম ও সারি টেনে বড়/ছোট করুন) */}
                      {isSel && (
                        <div
                          onPointerDown={(e) => startGridSpanResize(e, item)}
                          title="টেনে কলাম ও সারি সাইজ করুন"
                          className="touch-none absolute bottom-0 right-0 size-6 bg-rose-600 text-white flex items-center justify-center cursor-nwse-resize rounded-tl-md shadow"
                        >
                          <Maximize2 className="size-3" />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* সারির উচ্চতা কন্ট্রোল স্ট্রিপ */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-bold text-slate-700">
              <span>সারির উচ্চতা:</span>
              {Array.from({ length: rows }, (_, rIdx) => {
                const h = page.rowHeights?.[rIdx] || 160
                return (
                  <div
                    key={`rh-${rIdx}`}
                    className="inline-flex items-center gap-1 bg-slate-200/80 border border-slate-300 rounded px-1.5 py-0.5"
                  >
                    <span>সারি {toBnDigits(rIdx + 1)}:</span>
                    <button
                      type="button"
                      onClick={() => updateRowHeight(rIdx, h - 25)}
                      className="px-1 bg-white rounded border cursor-pointer"
                    >
                      -
                    </button>
                    <span>{toBnDigits(h)}px</span>
                    <button
                      type="button"
                      onClick={() => updateRowHeight(rIdx, h + 25)}
                      className="px-1 bg-white rounded border cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ৪. নির্বাচিত নিউজের ডাইনামিক সাইজ, অবস্থান ও কালার ইন্সপেক্টর */}
      {selectedItem ? (
        <div className="rounded-xl border border-cyan-300 bg-cyan-50/35 p-3 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-200 pb-2">
            <span className="font-black text-slate-900 truncate max-w-[260px]">
              সিলেক্টেড: {selectedItem.title}
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(selectedItem.isHeadlineOnly)}
                  onChange={(e) =>
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      isHeadlineOnly: e.target.checked,
                    }))
                  }
                />
                <span>শুধু শিরোনাম ও ছবি</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  onUpdatePage((pg) => ({
                    ...pg,
                    items: pg.items.filter((it) => it.id !== selectedItem.id),
                  }))
                  setSelectedItemId(null)
                  onSyncReferences()
                }}
                className="inline-flex items-center gap-1 text-rose-600 font-bold hover:underline cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>বাদ দিন</span>
              </button>
            </div>
          </div>

          {/* অবস্থান ও কলাম/সারি স্প্যান */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-white border rounded-lg p-2 space-y-1">
              <span className="font-bold text-slate-600 block">কলাম শুরু:</span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const nextC = Math.max(1, (selectedItem.gridColStart || 1) - 1)
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridColStart: nextC,
                      assignedColumnNumber: nextC,
                    }))
                    onSyncReferences()
                  }}
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="size-3" />
                </button>
                <span className="font-black">
                  কলাম {toBnDigits(selectedItem.gridColStart || 1)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextC = Math.min(cols, (selectedItem.gridColStart || 1) + 1)
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridColStart: nextC,
                      gridColSpan: Math.min(cols - nextC + 1, it.gridColSpan || 2),
                      assignedColumnNumber: nextC,
                    }))
                    onSyncReferences()
                  }}
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <ArrowRight className="size-3" />
                </button>
              </div>
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <span className="font-bold text-slate-600 block">কলাম প্রস্থ:</span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridColSpan: Math.max(1, (it.gridColSpan || 2) - 1),
                    }))
                  }
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <Minus className="size-3" />
                </button>
                <span className="font-black">
                  {toBnDigits(selectedItem.gridColSpan || 2)} কলাম
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const cStart = selectedItem.gridColStart || 1
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridColSpan: Math.min(cols - cStart + 1, (it.gridColSpan || 2) + 1),
                    }))
                  }}
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <span className="font-bold text-slate-600 block">সারি শুরু:</span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridRowStart: Math.max(1, (it.gridRowStart || 1) - 1),
                    }))
                  }
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <ArrowUp className="size-3" />
                </button>
                <span className="font-black">
                  সারি {toBnDigits(selectedItem.gridRowStart || 1)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextR = Math.min(rows, (selectedItem.gridRowStart || 1) + 1)
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridRowStart: nextR,
                      gridRowSpan: Math.min(rows - nextR + 1, it.gridRowSpan || 1),
                    }))
                  }}
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <ArrowDown className="size-3" />
                </button>
              </div>
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <span className="font-bold text-slate-600 block">সারি উচ্চতা:</span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridRowSpan: Math.max(1, (it.gridRowSpan || 1) - 1),
                    }))
                  }
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <Minus className="size-3" />
                </button>
                <span className="font-black">
                  {toBnDigits(selectedItem.gridRowSpan || 1)} সারি
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const rStart = selectedItem.gridRowStart || 1
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      gridRowSpan: Math.min(rows - rStart + 1, (it.gridRowSpan || 1) + 1),
                    }))
                  }}
                  className="p-1 border rounded bg-slate-50 cursor-pointer"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>
          </div>

          {/* ছবির প্রস্থ + উচ্চতা + ফিট + অ্যালাইনমেন্ট কন্ট্রোল */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="bg-white border rounded-lg p-2 space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <ImageIcon className="size-3 text-cyan-700" />
                  <span>ছবির প্রস্থ (Width)</span>
                </span>
                <span>{toBnDigits(selectedItem.imageWidthPct || 100)}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={100}
                value={selectedItem.imageWidthPct || 100}
                onChange={(e) =>
                  updateItem(selectedItem.id, (it) => ({
                    ...it,
                    imageWidthPct: Number(e.target.value),
                  }))
                }
                className="w-full accent-cyan-700 cursor-pointer"
              />
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <ImageIcon className="size-3 text-rose-600" />
                  <span>ছবির দৈর্ঘ্য/উচ্চতা (Height)</span>
                </span>
                <span>{toBnDigits(selectedItem.imageHeightPx || 130)}px</span>
              </div>
              <input
                type="range"
                min={55}
                max={480}
                value={selectedItem.imageHeightPx || 130}
                onChange={(e) =>
                  updateItem(selectedItem.id, (it) => ({
                    ...it,
                    imageHeightPx: Number(e.target.value),
                  }))
                }
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="bg-white border rounded-lg p-2 flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-slate-700">ছবির ফিট:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(selectedItem.id, (it) => ({ ...it, imageFit: 'cover' }))
                    }
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                      (selectedItem.imageFit || 'cover') === 'cover'
                        ? 'bg-cyan-700 text-white border-cyan-700'
                        : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    পূর্ণ ফ্রেম
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(selectedItem.id, (it) => ({ ...it, imageFit: 'contain' }))
                    }
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                      selectedItem.imageFit === 'contain'
                        ? 'bg-cyan-700 text-white border-cyan-700'
                        : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    আসল মাপ
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-slate-700">অবস্থান:</span>
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'left', icon: AlignLeft, label: 'বামে' },
                      { id: 'center', icon: AlignCenter, label: 'মাঝে' },
                      { id: 'right', icon: AlignRight, label: 'ডানে' },
                    ] as const
                  ).map((al) => {
                    const Icon = al.icon
                    const active = (selectedItem.imageAlign || 'center') === al.id
                    return (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() =>
                          updateItem(selectedItem.id, (it) => ({ ...it, imageAlign: al.id }))
                        }
                        title={al.label}
                        className={`p-1 rounded border cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700'
                        }`}
                      >
                        <Icon className="size-3" />
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* শিরোনাম, ক্রেডিট ও মূল লেখার সাইজ স্লাইডার */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="bg-white border rounded-lg p-2 space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>শিরোনাম সাইজ</span>
                <span>{toBnDigits(selectedItem.titleFontSizePx || 16)}px</span>
              </div>
              <input
                type="range"
                min={12}
                max={48}
                value={selectedItem.titleFontSizePx || 16}
                onChange={(e) =>
                  updateItem(selectedItem.id, (it) => ({
                    ...it,
                    titleFontSizePx: Number(e.target.value),
                  }))
                }
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>মূল লেখার সাইজ</span>
                <span>{toBnDigits(selectedItem.bodyFontSizePx || 11)}px</span>
              </div>
              <input
                type="range"
                min={9}
                max={22}
                value={selectedItem.bodyFontSizePx || 11}
                onChange={(e) =>
                  updateItem(selectedItem.id, (it) => ({
                    ...it,
                    bodyFontSizePx: Number(e.target.value),
                  }))
                }
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>ছবির ক্রেডিট সাইজ</span>
                <span>{toBnDigits(selectedItem.creditFontSizePx || 8.5)}px</span>
              </div>
              <input
                type="range"
                min={7}
                max={15}
                step={0.5}
                value={selectedItem.creditFontSizePx || 8.5}
                onChange={(e) =>
                  updateItem(selectedItem.id, (it) => ({
                    ...it,
                    creditFontSizePx: Number(e.target.value),
                  }))
                }
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
          </div>

          {/* টেক্সট ব্যাকগ্রাউন্ড কালার (শিরোনাম ও নির্দিষ্ট লেখা) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="bg-white border rounded-lg p-2 space-y-1.5">
              <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                <Paintbrush className="size-3 text-rose-600" />
                <span>শিরোনামে টেক্সট ব্যাকগ্রাউন্ড কালার:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TITLE_BG_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() =>
                      updateItem(selectedItem.id, (it) => ({
                        ...it,
                        titleBgColor: sw.bg || null,
                        titleTextColor: sw.text || null,
                      }))
                    }
                    title={sw.label}
                    style={{ backgroundColor: sw.bg || '#ffffff' }}
                    className={`size-6 rounded border cursor-pointer ${
                      (selectedItem.titleBgColor || '') === sw.bg
                        ? 'ring-2 ring-cyan-600 border-cyan-700'
                        : 'border-slate-400'
                    }`}
                  />
                ))}
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 ml-1 cursor-pointer">
                  <span>কাস্টম:</span>
                  <input
                    type="color"
                    value={selectedItem.titleBgColor || '#fef08a'}
                    onChange={(e) =>
                      updateItem(selectedItem.id, (it) => ({
                        ...it,
                        titleBgColor: e.target.value,
                        titleTextColor: null,
                      }))
                    }
                    className="size-6 p-0 border-0 cursor-pointer"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer">
                  <span>অক্ষর:</span>
                  <input
                    type="color"
                    value={selectedItem.titleTextColor || '#1A1A1A'}
                    onChange={(e) =>
                      updateItem(selectedItem.id, (it) => ({
                        ...it,
                        titleTextColor: e.target.value,
                      }))
                    }
                    className="size-6 p-0 border-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="bg-white border rounded-lg p-2 space-y-1.5">
              <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                <Paintbrush className="size-3 text-emerald-700" />
                <span>মূল লেখা ও বক্সে ব্যাকগ্রাউন্ড কালার:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {BODY_BG_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() =>
                      updateItem(selectedItem.id, (it) => ({
                        ...it,
                        bodyBgColor: sw.bg || null,
                      }))
                    }
                    title={sw.label}
                    style={{ backgroundColor: sw.bg || '#ffffff' }}
                    className={`size-6 rounded border cursor-pointer ${
                      (selectedItem.bodyBgColor || '') === sw.bg
                        ? 'ring-2 ring-emerald-600 border-emerald-700'
                        : 'border-slate-400'
                    }`}
                  />
                ))}
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 ml-1 cursor-pointer">
                  <span>কাস্টম:</span>
                  <input
                    type="color"
                    value={selectedItem.bodyBgColor || '#ffffff'}
                    onChange={(e) =>
                      updateItem(selectedItem.id, (it) => ({
                        ...it,
                        bodyBgColor: e.target.value,
                      }))
                    }
                    className="size-6 p-0 border-0 cursor-pointer"
                  />
                </label>
                <select
                  className="ml-auto border border-slate-300 rounded px-1.5 py-1 text-[10px] font-bold bg-white"
                  value={selectedItem.highlightColor || 'none'}
                  onChange={(e) =>
                    updateItem(selectedItem.id, (it) => ({
                      ...it,
                      highlightColor: e.target.value as EpaperHighlightColor,
                    }))
                  }
                >
                  <option value="none">বর্ডার: সাধারণ</option>
                  <option value="sky">নীল বক্স</option>
                  <option value="amber">হলুদ বক্স</option>
                  <option value="rose">লাল বক্স</option>
                  <option value="emerald">সবুজ বক্স</option>
                </select>
              </div>
            </div>
          </div>

          {/* লেখা, শিরোনাম ও ক্রেডিট ইনলাইন এডিট */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              className={`${smallInp} sm:col-span-2`}
              value={selectedItem.title}
              onChange={(e) =>
                updateItem(selectedItem.id, (it) => ({ ...it, title: e.target.value }))
              }
              placeholder="শিরোনাম"
            />
            <input
              className={smallInp}
              value={selectedItem.photoCredit || ''}
              onChange={(e) =>
                updateItem(selectedItem.id, (it) => ({
                  ...it,
                  photoCredit: e.target.value || null,
                }))
              }
              placeholder="ছবির ক্রেডিট (যেমন: ছবি: প্রতিনিধি)"
            />
          </div>

          <textarea
            rows={2}
            className={smallInp}
            value={selectedItem.excerpt || selectedItem.fullExcerpt || ''}
            onChange={(e) =>
              updateItem(selectedItem.id, (it) => ({
                ...it,
                excerpt: truncateNewspaperText(e.target.value, 12000),
                fullExcerpt: e.target.value,
              }))
            }
            placeholder="মূল সংবাদের লেখা..."
          />
        </div>
      ) : (
        <p className="text-center text-xs font-bold text-slate-500 py-2">
          ওপরের ক্যানভাসে যেকোনো সংবাদ কার্ডে ট্যাপ করুন অথবা "+ নিউজ সিলেক্ট করে বসান" বাটনে ক্লিক করুন।
        </p>
      )}
    </div>
  )
}
