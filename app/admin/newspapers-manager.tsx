'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Edit3,
  ExternalLink,
  Newspaper,
  Palette,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  DEFAULT_ALL_NEWSPAPERS,
  DEFAULT_NEWSPAPER_UI_SETTINGS,
  deleteNewspaperFromSupabase,
  fetchNewspaperSettingsFromSupabase,
  fetchNewspapersFromSupabase,
  saveNewspaperSettingsToSupabase,
  saveNewspaperToSupabase,
  updateNewspaperInSupabase,
  type NewspaperItem,
  type NewspaperScope,
  type NewspaperUiSettings,
} from '@/lib/newspapers-data'
import { DEFAULT_TANGAIL_NEWSPAPERS } from '@/lib/tangail-newspapers-data'
import { uploadImage } from '@/lib/sb'

const ALL_TABS = [
  { id: 'bengali', label: 'BENGALI (বাংলা)' },
  { id: 'english', label: 'ENGLISH (জাতীয় ও আন্তর্জাতিক)' },
  { id: 'local', label: 'LOCAL (আঞ্চলিক)' },
  { id: 'other', label: 'OTHER (টিভি, চাকরি ও ম্যাগাজিন)' },
]

const TANGAIL_TABS = [
  { id: 'daily', label: 'দৈনিক পত্রিকা' },
  { id: 'weekly', label: 'সাপ্তাহিক পত্রিকা' },
  { id: 'monthly', label: 'পাক্ষিক / মাসিক পত্রিকা' },
]

export function NewspapersManager({
  token: propToken,
  defaultScope = 'all',
}: {
  token?: string
  defaultScope?: NewspaperScope
}) {
  const [token, setToken] = useState(propToken || '')
  const [scope, setScope] = useState<NewspaperScope>(defaultScope)
  const [dbItems, setDbItems] = useState<NewspaperItem[]>([])
  const [uiSettings, setUiSettings] = useState<NewspaperUiSettings>(DEFAULT_NEWSPAPER_UI_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [tabFilter, setTabFilter] = useState<string>('all')
  const [query, setQuery] = useState('')

  const [editingItem, setEditingItem] = useState<NewspaperItem | null>(null)
  const [tabGroup, setTabGroup] = useState<string>(defaultScope === 'tangail' ? 'daily' : 'bengali')
  const [subGroup, setSubGroup] = useState<string>('')
  const [nameBn, setNameBn] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [brandColor, setBrandColor] = useState('#0b6e7d')
  const [editorInfo, setEditorInfo] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [sortOrder, setSortOrder] = useState('1')

  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [savingItem, setSavingItem] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [seeding, setSeeding] = useState(false)

  useEffect(() => {
    if (propToken) setToken(propToken)
    else if (typeof window !== 'undefined') {
      setToken(localStorage.getItem('mbstu_admin_token') || '')
    }
  }, [propToken])

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 5000)
  }

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [items, settings] = await Promise.all([
      fetchNewspapersFromSupabase(),
      fetchNewspaperSettingsFromSupabase(),
    ])
    setDbItems(items)
    setUiSettings(settings)
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const mergedList = useMemo(() => {
    const dbForScope = dbItems.filter((i) => i.scope === scope)
    const defaults = scope === 'tangail' ? DEFAULT_TANGAIL_NEWSPAPERS : DEFAULT_ALL_NEWSPAPERS
    const map = new Map<string, NewspaperItem>()
    defaults.forEach((item) => {
      map.set(`${item.tab_group}:${item.name_bn.trim().toLowerCase()}`, item)
    })
    dbForScope.forEach((item) => {
      map.set(`${item.tab_group}:${item.name_bn.trim().toLowerCase()}`, item)
    })
    return Array.from(map.values()).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  }, [dbItems, scope])

  const filteredList = useMemo(() => {
    return mergedList.filter((item) => {
      if (tabFilter !== 'all' && item.tab_group !== tabFilter) return false
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          item.name_bn.toLowerCase().includes(q) ||
          (item.name_en || '').toLowerCase().includes(q) ||
          (item.sub_group || '').toLowerCase().includes(q) ||
          (item.editor_info || '').toLowerCase().includes(q) ||
          (item.address || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [mergedList, tabFilter, query])

  const resetForm = () => {
    setEditingItem(null)
    setTabGroup(scope === 'tangail' ? 'daily' : 'bengali')
    setSubGroup('')
    setNameBn('')
    setNameEn('')
    setWebsiteUrl('')
    setLogoUrl('')
    setBrandColor('#0b6e7d')
    setEditorInfo('')
    setAddress('')
    setPhone('')
    setEmail('')
    setSortOrder(String(mergedList.length + 1))
  }

  const startEdit = (item: NewspaperItem) => {
    setEditingItem(item)
    setTabGroup(item.tab_group)
    setSubGroup(item.sub_group || '')
    setNameBn(item.name_bn)
    setNameEn(item.name_en || '')
    setWebsiteUrl(item.website_url || '')
    setLogoUrl(item.logo_url || '')
    setBrandColor(item.brand_color || '#0b6e7d')
    setEditorInfo(item.editor_info || '')
    setAddress(item.address || '')
    setPhone(item.phone || '')
    setEmail(item.email || '')
    setSortOrder(String(item.sort_order || 0))
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return
    setUploadingLogo(true)
    try {
      const url = await uploadImage(token, file)
      setLogoUrl(url)
      showNotice('ok', 'লোগো আপলোড হয়েছে! এখন "সংরক্ষণ করুন" বাটনে চাপ দিন।')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'লোগো আপলোড ব্যর্থ হয়েছে')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !nameBn.trim()) return
    setSavingItem(true)
    try {
      const cleanUrl = websiteUrl.trim()
      const normalizedUrl =
        cleanUrl && !/^https?:\/\//i.test(cleanUrl) ? `https://${cleanUrl}` : cleanUrl

      const payload: Omit<NewspaperItem, 'id' | 'from_db'> = {
        scope,
        tab_group: tabGroup,
        sub_group: subGroup.trim(),
        name_bn: nameBn.trim(),
        name_en: nameEn.trim() || undefined,
        website_url: normalizedUrl,
        logo_url: logoUrl.trim(),
        brand_color: brandColor.trim() || '#0b6e7d',
        editor_info: editorInfo.trim() || undefined,
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        sort_order: parseInt(sortOrder, 10) || 0,
        is_active: true,
      }

      if (editingItem && editingItem.from_db) {
        await updateNewspaperInSupabase(token, editingItem.id, payload)
        showNotice('ok', `"${payload.name_bn}" আপডেট হয়েছে!`)
      } else {
        await saveNewspaperToSupabase(token, payload)
        showNotice('ok', `"${payload.name_bn}" সুপাবেজে সংরক্ষণ হয়েছে!`)
      }
      resetForm()
      await loadAll()
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে')
    } finally {
      setSavingItem(false)
    }
  }

  const handleDelete = async (item: NewspaperItem) => {
    if (!token) return
    if (!item.from_db) {
      return showNotice('err', 'এটি বিল্ট-ইন তালিকা। আগে ডাটাবেজে নিন অথবা এডিট করে সেভ করুন।')
    }
    try {
      await deleteNewspaperFromSupabase(token, item.id)
      setDbItems((prev) => prev.filter((x) => x.id !== item.id))
      showNotice('ok', `"${item.name_bn}" মুছে ফেলা হয়েছে।`)
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'মুছে ফেলা যায়নি')
    }
  }

  const handleSeedScopeNewspapers = async () => {
    if (!token) return
    setSeeding(true)
    try {
      const defaults = scope === 'tangail' ? DEFAULT_TANGAIL_NEWSPAPERS : DEFAULT_ALL_NEWSPAPERS
      const existingKeys = new Set(
        dbItems
          .filter((d) => d.scope === scope)
          .map((d) => `${d.tab_group}:${d.name_bn.trim().toLowerCase()}`)
      )
      for (const item of defaults) {
        const key = `${item.tab_group}:${item.name_bn.trim().toLowerCase()}`
        if (!existingKeys.has(key)) {
          await saveNewspaperToSupabase(token, {
            scope,
            tab_group: item.tab_group,
            sub_group: item.sub_group,
            name_bn: item.name_bn,
            name_en: item.name_en,
            website_url: item.website_url,
            logo_url: item.logo_url,
            brand_color: item.brand_color,
            editor_info: item.editor_info,
            address: item.address,
            phone: item.phone,
            email: item.email,
            sort_order: item.sort_order,
            is_active: true,
          })
        }
      }
      await loadAll()
      showNotice(
        'ok',
        scope === 'tangail'
          ? 'টাঙ্গাইলের ২৯টি পত্রিকা সুপাবেজে যুক্ত হয়েছে! এখন যেকোনোটি এডিট/ডিলিট করতে পারবেন।'
          : 'পিডিএফের সকল পত্রিকা সুপাবেজ ডাটাবেজে যুক্ত হয়েছে! এখন যেকোনোটি এডিট/মুছতে পারবেন।'
      )
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'ডাটাবেজে নেওয়া যায়নি')
    } finally {
      setSeeding(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setSavingSettings(true)
    try {
      await saveNewspaperSettingsToSupabase(token, uiSettings)
      showNotice('ok', 'নিউজপেপার UI ও ব্যাকগ্রাউন্ড কালার সেভ হয়েছে!')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি')
    } finally {
      setSavingSettings(false)
    }
  }

  const activeTabs = scope === 'tangail' ? TANGAIL_TABS : ALL_TABS

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-4 sm:p-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Newspaper className="size-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold">নিউজপেপার ডিরেক্টরি অ্যাডমিন ম্যানেজার</h2>
            <p className="text-xs opacity-75">পত্রিকার লিংক, লোগো, ব্যাকগ্রাউন্ড কালার ও তালিকা নিয়ন্ত্রণ</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setScope('all')
              setTabFilter('all')
              setTabGroup('bengali')
              setEditingItem(null)
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              scope === 'all'
                ? 'bg-teal-600 text-white'
                : 'border border-slate-300 dark:border-white/20'
            }`}
          >
            সকল নিউজপেপার
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('tangail')
              setTabFilter('all')
              setTabGroup('daily')
              setEditingItem(null)
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
              scope === 'tangail'
                ? 'bg-teal-600 text-white'
                : 'border border-slate-300 dark:border-white/20'
            }`}
          >
            টাঙ্গাইল লোকাল নিউজপেপার
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
            msg.type === 'ok'
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-400 bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* ১. পত্রিকা যোগ বা এডিট ফর্ম */}
      <form onSubmit={handleSaveItem} className="space-y-4 rounded-xl border border-slate-200 dark:border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-teal-600 dark:text-teal-400">
            <Plus className="size-4" />
            {editingItem ? `এডিট করছেন: ${editingItem.name_bn}` : 'নতুন পত্রিকা / মিডিয়া যোগ করুন'}
          </h3>
          {editingItem && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 cursor-pointer"
            >
              <X className="size-3.5" /> বাতিল
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold mb-1">পত্রিকার নাম (বাংলায়) *</label>
            <input
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="যেমন: প্রথম আলো / দৈনিক মজলুমের কন্ঠ"
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ইংরেজি নাম (ঐচ্ছিক)</label>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="যেমন: Prothom Alo"
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">ওয়েবসাইট লিংক (URL)</label>
            <input
              type="text"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">লোগো (URL বা মোবাইল থেকে আপলোড)</label>
            <div className="flex items-center gap-2">
              {logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt=""
                  className="size-9 rounded-lg border border-slate-300 bg-white object-contain p-0.5 shrink-0"
                />
              )}
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="লোগো লিংক অথবা আপলোড করুন"
                className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
              <label className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-2 text-[11px] font-bold text-white cursor-pointer">
                <Upload className="size-3.5" />
                {uploadingLogo ? '...' : 'আপলোড'}
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">মূল ট্যাব / বিভাগ</label>
            <select
              value={tabGroup}
              onChange={(e) => setTabGroup(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              {activeTabs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">সাব-গ্রুপ (যেমন: NATIONAL, ঢাকা, দৈনিক পত্রিকা)</label>
            <input
              type="text"
              value={subGroup}
              onChange={(e) => setSubGroup(e.target.value)}
              placeholder="ঐচ্ছিক"
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">ব্র্যান্ড কালার</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="h-8 w-10 rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-2 py-1.5 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">ক্রমিক নম্বর (Sort)</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {scope === 'tangail' && (
            <>
              <input
                type="text"
                value={editorInfo}
                onChange={(e) => setEditorInfo(e.target.value)}
                placeholder="সম্পাদক / প্রকাশকের নাম"
                className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="ঠিকানা"
                className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ফোন / মোবাইল"
                className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ই-মেইল"
                className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={savingItem}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
        >
          <Save className="size-4" />
          {savingItem ? 'সংরক্ষণ হচ্ছে...' : editingItem ? 'আপডেট সেভ করুন' : 'নতুন পত্রিকা যোগ করুন'}
        </button>
      </form>

      {/* ২. ব্যাকগ্রাউন্ড ও হেডার কালার সেটিংস */}
      <form onSubmit={handleSaveSettings} className="space-y-3 rounded-xl border border-slate-200 dark:border-white/10 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-teal-600 dark:text-teal-400">
          <Palette className="size-4" />
          ব্যাকগ্রাউন্ড কালার ও শিরোনাম সেটিংস ({scope === 'tangail' ? 'টাঙ্গাইল' : 'সকল নিউজপেপার'})
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold mb-1">হেডার কালার</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={scope === 'tangail' ? uiSettings.tangail_header_bg : uiSettings.all_header_bg}
                onChange={(e) =>
                  setUiSettings((prev) =>
                    scope === 'tangail'
                      ? { ...prev, tangail_header_bg: e.target.value }
                      : { ...prev, all_header_bg: e.target.value }
                  )
                }
                className="h-8 w-10 rounded cursor-pointer"
              />
              <span className="text-xs font-mono">
                {scope === 'tangail' ? uiSettings.tangail_header_bg : uiSettings.all_header_bg}
              </span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">পেজের ব্যাকগ্রাউন্ড কালার</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={scope === 'tangail' ? uiSettings.tangail_page_bg : uiSettings.all_page_bg}
                onChange={(e) =>
                  setUiSettings((prev) =>
                    scope === 'tangail'
                      ? { ...prev, tangail_page_bg: e.target.value }
                      : { ...prev, all_page_bg: e.target.value }
                  )
                }
                className="h-8 w-10 rounded cursor-pointer"
              />
              <span className="text-xs font-mono">
                {scope === 'tangail' ? uiSettings.tangail_page_bg : uiSettings.all_page_bg}
              </span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">শিরোনাম</label>
            <input
              type="text"
              value={scope === 'tangail' ? uiSettings.tangail_title_bn : uiSettings.all_title_bn}
              onChange={(e) =>
                setUiSettings((prev) =>
                  scope === 'tangail'
                    ? { ...prev, tangail_title_bn: e.target.value }
                    : { ...prev, all_title_bn: e.target.value }
                )
              }
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-1.5 text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSettings}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
        >
          <Save className="size-3.5" />
          {savingSettings ? 'সেভ হচ্ছে...' : 'কালার ও সেটিংস সেভ করুন'}
        </button>
      </form>

      {/* ৩. পত্রিকার তালিকা + ১-ক্লিক সিড */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">পত্রিকার তালিকা ({filteredList.length}টি)</h3>
          <button
            type="button"
            onClick={handleSeedScopeNewspapers}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Sparkles className="size-3.5" />
            {seeding
              ? 'ডাটাবেজে যাচ্ছে...'
              : scope === 'tangail'
                ? 'টাঙ্গাইলের ২৯টি পত্রিকা ডাটাবেজে নিন'
                : 'পিডিএফের সব পত্রিকা ডাটাবেজে নিন'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 size-4 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="পত্রিকা খুঁজুন..."
              className="w-full rounded-xl border border-slate-300 dark:border-white/20 bg-transparent pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={tabFilter}
            onChange={(e) => setTabFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
          >
            <option value="all">সব ট্যাব</option>
            {activeTabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-xs opacity-70">লোড হচ্ছে...</p>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {filteredList.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 p-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {item.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.logo_url}
                      alt=""
                      className="size-9 rounded-lg border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                    />
                  ) : (
                    <div
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-black text-white"
                      style={{ backgroundColor: item.brand_color || '#0b6e7d' }}
                    >
                      {(item.name_en || item.name_bn).slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold truncate">
                      {item.name_bn}{' '}
                      {item.name_en && <span className="opacity-65">({item.name_en})</span>}
                    </p>
                    <p className="text-[11px] opacity-75 truncate">
                      {item.tab_group.toUpperCase()}
                      {item.phone ? ` • ${item.phone}` : ''}
                      {item.website_url ? ` • ${item.website_url}` : ' • লিংক যুক্ত নেই'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.website_url && (
                    <a
                      href={item.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-200 dark:bg-white/10 p-1.5"
                      title="খুলুন"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 cursor-pointer"
                  >
                    <Edit3 className="size-3.5" /> এডিট / লিংক
                  </button>
                  {item.from_db && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg bg-rose-500/20 p-1.5 text-rose-600 dark:text-rose-300 cursor-pointer"
                      title="মুছুন"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
