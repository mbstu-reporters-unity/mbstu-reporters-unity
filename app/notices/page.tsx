"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Bell, Download, ExternalLink, MessageSquare, Pin, Search } from "lucide-react"
import {
  BRANCHES,
  getNotices,
  getNoticeComments,
  addNoticeComment,
  downloadUrl,
  fmtDateTime,
  timeAgo,
  isImageType,
} from "../../lib/notices"
import type { Notice, NoticeComment } from "../../lib/notices"
import { getDepartments, type Department } from "../../lib/faculties"
import { getImagesMetaForMany, getLayoutsForMany } from "../../lib/sb"
import type { GalleryItem } from "../../components/portal/rich-gallery"
import NoticeMediaPreview from "../../components/portal/notice-media-preview"
import { FormattedText } from "../../components/portal/formatted-text"
import { UniversalMediaEmbed } from "../../components/portal/universal-media-embed"
import { PostMetaBadges } from "../../components/portal/post-meta-badges"
import { TopBar } from "../../components/portal/top-bar"
import { SiteHeader } from "../../components/portal/site-header"
import { SiteFooter } from "../../components/portal/site-footer"
import { BackToTop } from "../../components/portal/back-to-top"
import { BackNavigation } from "@/components/portal/back-navigation"
import { useSiteSettings } from "@/components/portal/site-settings-context"
import { useLang } from "@/lib/i18n"

const safeUrl = (u: string | null) => !!u && /^https?:\/\//i.test(u)

function Comments({ id }: { id: string }) {
  const { pick } = useLang()
  const [list, setList] = useState<NoticeComment[]>([])
  const [name, setName] = useState("")
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")

  useEffect(() => {
    getNoticeComments(id).then(setList)
  }, [id])

  async function send() {
    if (!text.trim()) return
    setBusy(true)
    setErr("")
    try {
      await addNoticeComment(id, name.trim(), text.trim())
      setText("")
      setList(await getNoticeComments(id))
    } catch (e) {
      setErr("❌ " + (e instanceof Error ? e.message : pick("মন্তব্য জমা দেওয়া যায়নি।", "The comment could not be submitted.")))
    }
    setBusy(false)
  }

  return (
    <div className="mt-3 space-y-3 border-t border-[var(--theme-card-border)] pt-3">
      {list.map((c) => (
        <div
          key={c.id}
          className="text-xs sm:text-sm bg-[var(--theme-brand-soft)] p-2.5 rounded-xl border border-[var(--theme-card-border)]"
        >
          <p className="font-bold text-[var(--theme-brand)]">
            {c.name || pick("নামহীন পাঠক", "Anonymous reader")}{" "}
            <span className="font-normal text-[10px] text-[var(--theme-text-muted,var(--theme-text-body))] opacity-75 ml-1">
              {timeAgo(c.created_at)}
            </span>
          </p>
          <p className="whitespace-pre-line text-[var(--theme-text-body)] mt-0.5">{c.message}</p>
        </div>
      ))}
      {list.length === 0 && (
        <p className="text-xs text-[var(--theme-text-muted,var(--theme-text-body))] opacity-75">
          {pick("এখনো কোনো মন্তব্য নেই।", "There are no comments yet.")}
        </p>
      )}

      <div className="space-y-2 pt-1">
        <input
          className="w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)]"
          placeholder={pick("আপনার নাম (ঐচ্ছিক)", "Your name (optional)")}
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className="w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 text-xs text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)]"
          rows={2}
          maxLength={1000}
          placeholder={pick("মন্তব্য লিখুন…", "Write a comment…")}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="button"
          onClick={send}
          disabled={busy || !text.trim()}
          style={{ color: "var(--theme-brand-contrast, #ffffff)" }}
          className="rounded-full bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] px-4 py-1.5 text-xs font-bold disabled:opacity-50 cursor-pointer shadow transition"
        >
          {busy ? pick("জমা দেওয়া হচ্ছে…", "Submitting…") : pick("মন্তব্য জমা দিন", "Submit comment")}
        </button>
      </div>
      {err && <p className="text-xs text-rose-500 font-semibold">{err}</p>}
    </div>
  )
}

function NoticeCard({
  n,
  highlight,
  items,
  layout,
  deptName,
}: {
  n: Notice
  highlight: boolean
  items: GalleryItem[]
  layout: string
  deptName?: string
}) {
  const { pick } = useLang()
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState("")
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])
  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [highlight])

  const branch = deptName ? `🎓 ${deptName}` : BRANCHES.find((b) => b.key === n.branch)?.bn || n.branch
  const isNew = Date.now() - new Date(n.created_at).getTime() < 48 * 3600 * 1000
  const link = `${origin}/notices?n=${n.id}`
  const long = (n.body || "").length > 300
  const isPdfFile = Boolean(
    n.file_type?.toLowerCase().includes("pdf") ||
      n.file_name?.toLowerCase().endsWith(".pdf") ||
      (n.file_url && /\.pdf(?:$|[?#])/i.test(n.file_url))
  )

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: n.title, text: n.title, url: link })
        return
      }
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div
      ref={ref}
      className={`glass-card p-5 space-y-3.5 text-[var(--theme-text-body)] transition-all ${
        highlight ? "ring-2 ring-[var(--theme-brand)]" : ""
      } ${n.is_pinned ? "border-l-4 border-l-amber-500" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {n.is_pinned && (
          <span className="bg-amber-500/15 text-amber-800 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-amber-300 border border-amber-500/40 rounded-full px-2.5 py-0.5 font-bold flex items-center gap-1">
            <Pin className="size-3" /> {pick("পিন করা", "Pinned")}
          </span>
        )}
        {isNew && (
          <span className="bg-rose-500/15 text-rose-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-rose-300 border border-rose-500/40 rounded-full px-2.5 py-0.5 font-bold">
            {pick("নতুন", "New")}
          </span>
        )}
        <span className="bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)] rounded-full px-3 py-0.5 font-semibold">
          {branch}
        </span>
        {n.ref_number && (
          <span className="text-[var(--theme-text-muted,var(--theme-text-body))] opacity-80 font-mono text-[11px]">
            {pick("স্মারক:", "Ref:")} {n.ref_number}
          </span>
        )}
      </div>

      <div>
        <h2 className="text-lg sm:text-xl font-serif font-bold text-[var(--theme-text-title)] leading-snug">
          {n.title}
        </h2>
        {n.heading && <p className="text-[var(--theme-brand)] font-medium text-xs sm:text-sm mt-1">{n.heading}</p>}
      </div>

      <PostMetaBadges data={n} />

      {n.body && (
        <div>
          <div className={long && !more ? "line-clamp-5" : ""}>
            <FormattedText text={n.body} className="text-xs sm:text-sm text-[var(--theme-text-body)] leading-relaxed" />
          </div>
          {long && (
            <button
              type="button"
              onClick={() => setMore(!more)}
              className="text-xs font-bold text-[var(--theme-brand)] mt-1 cursor-pointer hover:underline"
            >
              {more ? pick("সংক্ষিপ্ত করুন", "Show less") : pick("আরও পড়ুন", "Read more")}
            </button>
          )}
        </div>
      )}

      {n.embed_media_url && <UniversalMediaEmbed url={n.embed_media_url} title={n.title} />}

      {(items.length > 0 || n.image_urls?.length || n.file_url) && (
        <div className="-mx-5">
          <NoticeMediaPreview
            title={n.title}
            imageUrls={n.image_urls}
            images={items}
            layout={layout}
            fileUrl={n.file_url}
            fileName={n.file_name}
            fileType={n.file_type}
            postDate={n.created_at}
          />
        </div>
      )}

      {(n.file_url || safeUrl(n.link_url)) && (
        <div className="flex flex-wrap gap-2 text-xs pt-1">
          {n.file_url && (
            <>
              {!isImageType(n.file_type) && (
                <a
                  href={n.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[var(--theme-brand-soft)] hover:border-[var(--theme-brand)] border border-[var(--theme-card-border)] px-3 py-1.5 text-[var(--theme-text-title)] font-semibold flex items-center gap-1.5 transition"
                >
                  📄 {pick("নতুন ট্যাবে দেখুন", "Open file")}
                </a>
              )}
              <a
                href={downloadUrl(n.file_url, n.file_name)}
                style={{ color: "var(--theme-brand-contrast, #ffffff)" }}
                className="rounded-full bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] px-4 py-1.5 font-bold shadow-md transition flex items-center gap-1.5"
              >
                <Download className="size-3.5" />
                <span>
                  {pick("ডাউনলোড", "Download")}
                  {isPdfFile ? " (PDF)" : ""}
                </span>
              </a>
            </>
          )}
          {safeUrl(n.link_url) && (
            <a
              href={n.link_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[var(--theme-brand-soft)] hover:border-[var(--theme-brand)] border border-[var(--theme-card-border)] text-[var(--theme-brand)] px-3.5 py-1.5 font-semibold flex items-center gap-1.5 transition"
            >
              <ExternalLink className="size-3.5" />
              <span>{pick("লিংক খুলুন", "Open link")}</span>
            </a>
          )}
        </div>
      )}

      <div className="text-[11px] text-[var(--theme-text-muted,var(--theme-text-body))] opacity-85 space-y-0.5 border-t border-[var(--theme-card-border)] pt-2.5">
        <p>
          {pick("প্রকাশক:", "Published by:")} {n.poster_name || pick("পরিচালক প্যানেল", "Director Panel")}
        </p>
        <p>
          {fmtDateTime(n.created_at)} · {timeAgo(n.created_at)}
          {n.updated_at ? ` · ${pick("সম্পাদিত:", "Updated:")} ${fmtDateTime(n.updated_at)}` : ""}
        </p>
        {n.expires_at && (
          <p className="text-amber-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-amber-300 font-semibold">
            {pick("মেয়াদ শেষ:", "Expires:")} {fmtDateTime(n.expires_at)}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs border-t border-[var(--theme-card-border)] pt-2.5">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="text-[var(--theme-brand)] hover:underline font-bold flex items-center gap-1 cursor-pointer"
        >
          <MessageSquare className="size-3.5" />
          <span>{pick("মন্তব্য", "Comments")}</span>
        </button>
        <button
          type="button"
          onClick={share}
          className="text-[var(--theme-brand)] hover:underline font-bold cursor-pointer"
        >
          {copied ? `✅ ${pick("লিংক কপি হয়েছে", "Link copied")}` : `↗ ${pick("শেয়ার করুন", "Share")}`}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(n.title + " " + link)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] ml-auto font-semibold"
        >
          WhatsApp
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-semibold"
        >
          Facebook
        </a>
      </div>

      {open && <Comments id={n.id} />}
    </div>
  )
}

export default function NoticesPage() {
  const { pick } = useLang()
  const settings = useSiteSettings()
  const [list, setList] = useState<Notice[]>([])
  const [departments, setDepartments] = useState<Record<string, Department>>({})
  const [imgs, setImgs] = useState<Record<string, GalleryItem[]>>({})
  const [layouts, setLayouts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [branch, setBranch] = useState("all")
  const [q, setQ] = useState("")
  const [hl, setHl] = useState("")

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("n")
    if (n) setHl(n)

    Promise.all([getNotices(), getDepartments()]).then(async ([r, depts]) => {
      setList(r)
      const dMap: Record<string, Department> = {}
      depts.forEach((d) => {
        dMap[d.id] = d
      })
      setDepartments(dMap)
      setLoading(false)

      const ids = r.map((x) => x.id)
      const [map, lay] = await Promise.all([
        getImagesMetaForMany("notice", ids),
        getLayoutsForMany("notice", ids),
      ])
      const out: Record<string, GalleryItem[]> = {}
      Object.keys(map).forEach((k) => {
        out[k] = map[k].map((i) => ({ url: i.url, caption: i.caption, credit: i.credit }))
      })
      setImgs(out)
      setLayouts(lay)
    })
  }, [])

  const banner = settings.behaviorAndPages.subPages.notices

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return list.filter((n) => {
      if (branch !== "all" && n.branch !== branch) return false
      if (!s) return true
      return [n.title, n.heading, n.body, n.ref_number, n.poster_name]
        .filter(Boolean)
        .some((t) => (t as string).toLowerCase().includes(s))
    })
  }, [list, branch, q])

  const count = (k: string) => (k === "all" ? list.length : list.filter((n) => n.branch === k).length)

  const tabCls = (on: boolean) =>
    `shrink-0 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer transition-all border ${
      on
        ? "bg-[var(--theme-brand)] shadow-md border-[var(--theme-brand)]"
        : "bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-text-title)] border-[var(--theme-card-border)]"
    }`

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10 px-4 pb-20">
        <div className="max-w-2xl mx-auto space-y-5">
          <BackNavigation items={[{ label: pick("ডিজিটাল বিজ্ঞপ্তি", "Digital Notices") }]} />

          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--theme-text-title)] flex items-center justify-center gap-2">
              <Bell className="size-6 text-[var(--theme-brand)]" />
              <span>{banner.title || pick("ডিজিটাল বিজ্ঞপ্তি বোর্ড", "Digital Notice Board")}</span>
            </h1>
            <p className="text-xs text-[var(--theme-text-body)] opacity-85">
              {banner.subtitle ||
                pick(
                  "বিশ্ববিদ্যালয়, হল, বিভাগ ও রিপোর্টার্স ইউনিটির আনুষ্ঠানিক বিজ্ঞপ্তি।",
                  "Official notices from the university, halls, departments, and Reporters’ Unity."
                )}
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setBranch("all")}
              style={branch === "all" ? { color: "var(--theme-brand-contrast, #ffffff)" } : undefined}
              className={tabCls(branch === "all")}
            >
              {pick("সব বিজ্ঞপ্তি", "All notices")}
              {!loading ? ` (${count("all")})` : ""}
            </button>
            {BRANCHES.map((b) => (
              <button
                type="button"
                key={b.key}
                onClick={() => setBranch(b.key)}
                style={branch === b.key ? { color: "var(--theme-brand-contrast, #ffffff)" } : undefined}
                className={tabCls(branch === b.key)}
              >
                {pick(
                  b.bn,
                  (
                    {
                      university: "University",
                      hall: "Residential Halls",
                      department: "Departments",
                      mbsturu: "MBSTURU",
                      other: "Other",
                    } as const
                  )[b.key]
                )}
                {!loading ? ` (${count(b.key)})` : ""}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted,var(--theme-text-body))]" />
            <input
              className="w-full rounded-2xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-card-bg))] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:outline-none focus:border-[var(--theme-brand)] transition"
              placeholder={pick(
                "বিজ্ঞপ্তির শিরোনাম বা স্মারক নম্বর দিয়ে খুঁজুন",
                "Search notices by title or reference number"
              )}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          {loading && (
            <div className="space-y-4">
              {[0, 1].map((idx) => (
                <div key={idx} className="glass-card p-5 space-y-3 animate-pulse">
                  <div className="h-4 w-28 rounded bg-[var(--theme-surface-2)]" />
                  <div className="h-5 w-3/4 rounded bg-[var(--theme-surface-2)]" />
                  <div className="h-14 w-full rounded bg-[var(--theme-surface-2)]" />
                </div>
              ))}
            </div>
          )}
          {!loading && shown.length === 0 && (
            <div className="glass-card text-center p-8 text-[var(--theme-text-body)]">
              <p className="text-sm font-bold">{pick("কোনো বিজ্ঞপ্তি পাওয়া যায়নি।", "No notices were found.")}</p>
            </div>
          )}

          <div className="space-y-4">
            {shown.map((n) => (
              <NoticeCard
                key={n.id}
                n={n}
                highlight={n.id === hl}
                items={imgs[n.id] || []}
                layout={layouts[n.id] || "grid"}
                deptName={n.department_id ? departments[n.department_id]?.name : undefined}
              />
            ))}
          </div>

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
