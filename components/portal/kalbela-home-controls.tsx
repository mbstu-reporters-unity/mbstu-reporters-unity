"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Clock3, Search, Sparkles } from "lucide-react"
import { FbStoriesTray } from "./fb-stories-tray"
import type { FacultyWithDepartments } from "@/lib/faculties"
import { BRANCHES } from "@/lib/notices"
import type { StoryItem } from "@/lib/stories"
import type { Post } from "@/lib/sb"
import { useLang } from "@/lib/i18n"

function formatRelativeTime(iso: string, lang: "bn" | "en"): string {
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return ""
  const diffSec = Math.max(0, (Date.now() - ts) / 1000)
  const fmtNum = (n: number) => Math.floor(n).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")

  if (diffSec < 60) return lang === "bn" ? "এইমাত্র" : "Just now"
  if (diffSec < 3600) {
    return lang === "bn" ? `${fmtNum(diffSec / 60)} মিনিট আগে` : `${fmtNum(diffSec / 60)}m ago`
  }
  if (diffSec < 86400) {
    return lang === "bn" ? `${fmtNum(diffSec / 3600)} ঘণ্টা আগে` : `${fmtNum(diffSec / 3600)}h ago`
  }
  if (diffSec < 86400 * 7) {
    return lang === "bn" ? `${fmtNum(diffSec / 86400)} দিন আগে` : `${fmtNum(diffSec / 86400)}d ago`
  }
  return new Date(ts).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  })
}

/* ========================================================
   ১. সর্বাধিক পঠিত ও সর্বশেষ তালিকা (স্ক্রল ট্র্যাপ ছাড়া পরিচ্ছন্ন ৬টি শিরোনাম)
   ======================================================== */
export function NumberedHeadlines({
  latestPosts,
  popularPosts,
}: {
  latestPosts: Post[]
  popularPosts: Post[]
}) {
  const { lang, pick } = useLang()
  const [activeTab, setActiveTab] = useState<"popular" | "latest">("popular")
  const posts = (activeTab === "latest" ? latestPosts : popularPosts).slice(0, 6)

  return (
    <section
      className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      aria-labelledby="numbered-headlines-title"
    >
      <div className="border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] shadow-2xs">
        <div
          id="numbered-headlines-title"
          className="flex items-center gap-6 border-b border-[var(--theme-card-border)] px-4 pt-3 sm:px-5"
          role="tablist"
          aria-label={pick("সর্বাধিক পঠিত ও সর্বশেষ সংবাদ", "Most Read and Latest News")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "popular"}
            onClick={() => setActiveTab("popular")}
            className={`cursor-pointer pb-2.5 font-serif text-base sm:text-lg font-extrabold transition-all ${
              activeTab === "popular"
                ? "border-b-2 border-[var(--theme-brand)] text-[var(--theme-brand)]"
                : "text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
            }`}
          >
            {pick("সর্বাধিক পঠিত", "Most Read")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "latest"}
            onClick={() => setActiveTab("latest")}
            className={`cursor-pointer pb-2.5 font-serif text-base sm:text-lg font-extrabold transition-all ${
              activeTab === "latest"
                ? "border-b-2 border-[var(--theme-brand)] text-[var(--theme-brand)]"
                : "text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
            }`}
          >
            {pick("সর্বশেষ", "Latest")}
          </button>
        </div>

        {posts.length > 0 ? (
          <ul className="divide-y divide-[var(--theme-card-border)] px-3 sm:px-5">
            {posts.map((post) => (
              <li
                key={post.id}
                className="py-3 transition-colors hover:bg-[var(--theme-brand-soft)]"
              >
                <Link
                  href={`/post/${post.id}`}
                  className="group flex items-start gap-3"
                >
                  <span
                    className="mt-2 size-2.5 shrink-0 bg-[#c8102e]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-sans text-[15px] sm:text-base font-bold leading-snug text-[var(--theme-text-title)] transition-colors group-hover:text-[var(--theme-brand)]">
                      {post.title}
                    </h3>
                    <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--theme-text-muted)]">
                      <Clock3 className="size-3 shrink-0" aria-hidden="true" />
                      <span>{formatRelativeTime(post.created_at, lang)}</span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-sm font-semibold text-[var(--theme-text-body)]" role="status">
            {pick("এই তালিকায় এখনো কোনো সংবাদ নেই।", "No news in this list yet.")}
          </p>
        )}

        <div className="border-t border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-2.5">
          <Link
            href={activeTab === "popular" ? "/search?q=&sort=popular" : "/news"}
            className="flex w-full items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--theme-brand)] hover:underline"
          >
            <span>
              {activeTab === "popular"
                ? pick("জনপ্রিয় সব খবর দেখুন", "View all popular news")
                : pick("সর্বশেষ সব খবর দেখুন", "View all latest news")}
            </span>
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ========================================================
   ২. অনুষদ ও বিভাগ দ্রুত খুঁজুন (ডুপ্লিকেট ৪ পোস্ট ছাড়া — সরাসরি বিভাগ পেজে যাবে)
   ======================================================== */
export function DepartmentQuickFilter({
  faculties,
  posts,
}: {
  faculties: FacultyWithDepartments[]
  posts: Post[]
}) {
  const router = useRouter()
  const { lang, pick } = useLang()
  const [facultyId, setFacultyId] = useState("")
  const [departmentId, setDepartmentId] = useState("")
  const [branch, setBranch] = useState("")
  const [hasSearched, setHasSearched] = useState(false)

  const selectedFaculty = faculties.find((faculty) => faculty.id === facultyId)
  const selectedDepartment = selectedFaculty?.departments.find(
    (department) => department.id === departmentId
  )
  const branchLabel = BRANCHES.find((entry) => entry.key === branch)?.bn

  const searchResults = hasSearched
    ? posts
        .filter((post) => {
          const searchableText = [
            post.title,
            post.heading,
            post.summary,
            post.body?.replace(/<[^>]*>/g, " "),
            post.category,
            ...(post.tags || []),
          ]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase()

          const departmentTerms = [selectedDepartment?.name, selectedDepartment?.code].filter(
            (value): value is string => Boolean(value)
          )
          const departmentMatches = selectedDepartment
            ? departmentTerms.some((value) => searchableText.includes(value.toLocaleLowerCase()))
            : !selectedFaculty || searchableText.includes(selectedFaculty.name.toLocaleLowerCase())

          const branchMatches =
            !branchLabel || searchableText.includes(branchLabel.toLocaleLowerCase())

          return departmentMatches && branchMatches
        })
        .slice(0, 4)
    : []

  const selectClass =
    "w-full border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2 text-xs sm:text-sm font-semibold text-[var(--theme-input-text,var(--theme-text-title))] outline-none focus:border-[var(--theme-brand)]"
  const optionClass = "bg-[var(--theme-bg-solid)] text-[var(--theme-text-title)]"

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (selectedDepartment && !branch) {
      router.push(`/department/${encodeURIComponent(selectedDepartment.id)}`)
      return
    }
    setHasSearched(true)
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3 sm:p-4 shadow-2xs"
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="min-w-0">
            <span className="sr-only">{pick("অনুষদ নির্বাচন করুন", "Select faculty")}</span>
            <select
              value={facultyId}
              onChange={(event) => {
                setFacultyId(event.target.value)
                setDepartmentId("")
                setHasSearched(false)
              }}
              className={selectClass}
            >
              <option value="" className={optionClass}>
                {pick("অনুষদ / ফ্যাকাল্টি", "Faculty")}
              </option>
              {faculties.map((faculty) => (
                <option key={faculty.id} value={faculty.id} className={optionClass}>
                  {faculty.name}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="sr-only">{pick("বিভাগ নির্বাচন করুন", "Select department")}</span>
            <select
              value={departmentId}
              disabled={!selectedFaculty || selectedFaculty.departments.length === 0}
              onChange={(event) => {
                setDepartmentId(event.target.value)
                setHasSearched(false)
              }}
              className={`${selectClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <option value="" className={optionClass}>
                {!selectedFaculty
                  ? pick("আগে অনুষদ বাছুন", "Select faculty first")
                  : selectedFaculty.departments.length
                    ? pick("বিভাগ / দপ্তর", "Department")
                    : pick("বিভাগ পাওয়া যায়নি", "No departments found")}
              </option>
              {selectedFaculty?.departments.map((department) => (
                <option key={department.id} value={department.id} className={optionClass}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="sr-only">{pick("হল বা শাখা নির্বাচন করুন", "Select hall or branch")}</span>
            <select
              value={branch}
              onChange={(event) => {
                setBranch(event.target.value)
                setHasSearched(false)
              }}
              className={selectClass}
            >
              <option value="" className={optionClass}>
                {pick("হল / শাখা (ঐচ্ছিক)", "Hall / Branch (Optional)")}
              </option>
              {BRANCHES.map((entry) => (
                <option key={entry.key} value={entry.key} className={optionClass}>
                  {entry.bn}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            style={{ color: "var(--theme-brand-contrast, #ffffff)" }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 bg-[var(--theme-brand)] px-4 py-2 text-xs sm:text-sm font-bold shadow-2xs transition hover:bg-[var(--theme-brand-dark)] active:scale-95"
          >
            <Search className="size-4" aria-hidden="true" />
            <span>
              {selectedDepartment && !branch
                ? pick("বিভাগ পেজে যান", "Go to Department")
                : pick("খুঁজুন", "Search")}
            </span>
          </button>
        </div>
      </form>

      {hasSearched && (
        <div className="border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] divide-y divide-[var(--theme-card-border)] px-3">
          {searchResults.length > 0 ? (
            searchResults.map((post) => (
              <Link
                key={post.id}
                href={`/post/${post.id}`}
                className="group flex items-start gap-3 py-3"
              >
                <div className="aspect-[16/10] w-24 sm:w-28 shrink-0 overflow-hidden bg-slate-100">
                  {post.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.image_url}
                      alt={post.title}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center text-[10px] font-bold text-[var(--theme-text-muted)]">
                      {pick("সংবাদ", "News")}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="line-clamp-2 font-sans text-sm sm:text-base font-bold leading-snug text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)]">
                    {post.title}
                  </h3>
                  <span className="flex items-center justify-end gap-1 text-[11px] text-[var(--theme-text-muted)]">
                    <Clock3 className="size-3" />
                    <span>{formatRelativeTime(post.created_at, lang)}</span>
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <p className="py-4 text-center text-xs font-semibold text-[var(--theme-text-muted)]">
              {pick("নির্বাচিত বিভাগে এখনো কোনো সংবাদ পাওয়া যায়নি।", "No reports found for this selection.")}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/* ========================================================
   ৩. ক্যাম্পাস ফটো স্টোরিজ (ভিডিও রিলসের সাথে ডুপ্লিকেশন না করে)
   ======================================================== */
export function StoryMediaTabs({
  stories,
  showStories,
}: {
  stories: StoryItem[]
  showStories: boolean
}) {
  const { pick } = useLang()

  if (!showStories || stories.length === 0) return null

  return (
    <section
      id="video-photo-stories"
      className="border-b border-[var(--theme-card-border)] bg-transparent py-4 sm:py-6"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2">
          <h2 className="inline-flex items-center gap-1.5 font-serif text-base sm:text-xl font-bold text-[var(--theme-text-title)]">
            <Sparkles className="size-4.5 text-[var(--theme-brand)]" aria-hidden="true" />
            <span>{pick("ক্যাম্পাস স্টোরিজ", "Campus Stories")}</span>
          </h2>
          <Link
            href="/stories"
            className="text-xs sm:text-sm font-bold text-[var(--theme-brand)] hover:underline flex items-center gap-0.5"
          >
            <span>{pick("সব দেখুন", "View all")}</span>
            <ChevronRight className="size-4" />
          </Link>
        </div>

        <FbStoriesTray
          standalone
          showHeading={false}
          hideAddStory
          portrait
          newspaper
          prefetchedStories={stories}
        />
      </div>
    </section>
  )
}
