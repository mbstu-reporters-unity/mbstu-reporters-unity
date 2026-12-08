"use client"

import React, { useEffect, useMemo, useState } from "react"
import { FileCheck2, Search, RefreshCw, Pin } from "lucide-react"
import { TopBar } from "@/components/portal/top-bar"
import { SiteHeader } from "@/components/portal/site-header"
import { SiteFooter } from "@/components/portal/site-footer"
import { BackToTop } from "@/components/portal/back-to-top"
import { BackNavigation } from "@/components/portal/back-navigation"
import {
  getOfficialPosts,
  getOfficialPresets,
  OFFICIAL_POST_PRESETS,
  type OfficialPostItem,
  type OfficialPostType,
  type OfficialPreset,
} from "@/lib/official-posts"
import { OfficialPostCard } from "@/components/portal/official-post-card"
import { useLang } from "@/lib/i18n"

export default function OfficialPostsPage() {
  const { pick } = useLang()
  const [items, setItems] = useState<OfficialPostItem[]>([])
  const [presets, setPresets] = useState<OfficialPreset[]>(OFFICIAL_POST_PRESETS)
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<"all" | OfficialPostType>("all")
  const [search, setSearch] = useState("")

  async function load() {
    setLoading(true)
    const [rows, presetRows] = await Promise.all([
      getOfficialPosts(false),
      getOfficialPresets(),
    ])
    setItems(rows)
    setPresets(presetRows)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (typeFilter !== "all" && item.post_type !== typeFilter) return false
      if (!q) return true
      return [
        item.title,
        item.subtitle,
        item.body,
        item.ref_number,
        item.recipient_name,
        item.photo_caption,
        item.issue_date,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [items, typeFilter, search])

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-5xl px-4 space-y-6">
          <BackNavigation
            items={[
              {
                label: pick("দাপ্তরিক পোস্ট / Official post", "Official Post"),
              },
            ]}
          />

          {/* হেডার ব্যানার */}
          <div className="hero-daylight-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-cyan-950 text-white p-6 sm:p-10 shadow-2xl border border-white/20 text-center space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow">
              <FileCheck2 className="size-3.5" />
              <span>{pick("দাপ্তরিক পোস্ট • Official Post", "Official Post")}</span>
            </span>

            <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight drop-shadow-md">
              {pick(
                "দাপ্তরিক পোস্ট (প্রেস বিজ্ঞপ্তি, বিবৃতি ও সংবর্ধনা)",
                "Official Posts (Press Releases, Statements & Greetings)"
              )}
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
              {pick(
                "মাভাবিপ্রবি রিপোর্টার্স ইউনিটির সকল আনুষ্ঠানিক প্রেস বিজ্ঞপ্তি, প্রেস ব্রিফিং, বিবৃতি, অভিনন্দন ও সংবর্ধনা কার্ড। প্রতিটি পোস্ট A4 300 DPI JPEG হিসেবে ডাউনলোডযোগ্য।",
                "Official press releases, briefings, statements, and greeting cards of MBSTU Reporters' Unity—downloadable in A4 300 DPI JPEG."
              )}
            </p>
          </div>

          {/* সার্চ ও ফিল্টার */}
          <section className="glass-card p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row gap-2.5 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={pick(
                    "শিরোনাম, স্মারক নম্বর বা বক্তব্য দিয়ে খুঁজুন...",
                    "Search by title, reference number, or text..."
                  )}
                  className="w-full rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)]"
                />
              </div>

              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-4 py-2.5 text-xs font-bold text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer shrink-0"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>{pick("রিফ্রেশ", "Refresh")}</span>
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                style={
                  typeFilter === "all"
                    ? { color: "var(--theme-brand-contrast, #ffffff)" }
                    : undefined
                }
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold cursor-pointer transition ${
                  typeFilter === "all"
                    ? "border-[var(--theme-brand)] bg-[var(--theme-brand)] shadow"
                    : "border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)]"
                }`}
              >
                {pick("সকল পোস্ট", "All")} ({items.length})
              </button>

              {presets.map((p) => {
                const count = items.filter((x) => x.post_type === p.type).length
                const active = typeFilter === p.type
                return (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => setTypeFilter(p.type)}
                    style={
                      active
                        ? { color: "var(--theme-brand-contrast, #ffffff)" }
                        : undefined
                    }
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition ${
                      active
                        ? "border-[var(--theme-brand)] bg-[var(--theme-brand)] shadow"
                        : "border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)]"
                    }`}
                  >
                    {pick(p.labelBn, p.labelEn)} ({count})
                  </button>
                )
              })}
            </div>
          </section>

          {/* A4 কার্ড তালিকা */}
          {loading ? (
            <div className="glass-card p-12 text-center text-sm">
              {pick("দাপ্তরিক পোস্ট লোড হচ্ছে...", "Loading official posts...")}
            </div>
          ) : filtered.length > 0 ? (
            <div className="space-y-8">
              {filtered.map((item) => (
                <div key={item.id} className="space-y-2">
                  {item.is_pinned && (
                    <div className="max-w-[680px] mx-auto flex items-center gap-1.5 text-xs font-extrabold text-amber-600">
                      <Pin className="size-3.5" />
                      <span>{pick("পিন করা দাপ্তরিক পোস্ট", "Pinned Official Post")}</span>
                    </div>
                  )}
                  <OfficialPostCard item={item} presets={presets} />
                </div>
              ))}
            </div>
          ) : (
            <div className="glass-card p-12 text-center space-y-2">
              <FileCheck2 className="size-10 mx-auto opacity-50 text-[var(--theme-brand)]" />
              <p className="text-base font-bold text-[var(--theme-text-title)]">
                {pick("এখনো কোনো দাপ্তরিক পোস্ট পাওয়া যায়নি।", "No official posts found.")}
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--theme-card-border)]">
            <BackNavigation fallbackHref="/" />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
