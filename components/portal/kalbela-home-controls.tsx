"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Camera, Images, Search, ChevronRight } from "lucide-react"
import { FbReelsSection } from "./fb-reels-section"
import { FbStoriesTray } from "./fb-stories-tray"
import type { FacultyWithDepartments } from "@/lib/faculties"
import { BRANCHES } from "@/lib/notices"
import type { ReelItem } from "@/lib/reels"
import type { StoryItem } from "@/lib/stories"
import { CAT_CAMPUS, type Post } from "@/lib/sb"

const bn = (value: number) => value.toLocaleString("bn-BD")

/* ========================================================
   ১. নাম্বারিং হেডলাইন তালিকা (সর্বোচ্চ ৬টি দৃশ্যমান, বাকিগুলো নিচে স্ক্রলযোগ্য)
   ======================================================== */
export function NumberedHeadlines({
  latestPosts,
  popularPosts,
}: {
  latestPosts: Post[]
  popularPosts: Post[]
}) {
  const [activeTab, setActiveTab] = useState<"latest" | "popular">("latest")
  const [listMaxHeight, setListMaxHeight] = useState<number | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const posts = (activeTab === "latest" ? latestPosts : popularPosts).slice(0, 20)

  useEffect(() => {
    const el = listRef.current
    if (!el) return

    const updateHeight = () => {
      if (posts.length <= 6) {
        setListMaxHeight(null)
        return
      }
      const sixth = el.children[5] as HTMLElement | undefined
      if (sixth) {
        setListMaxHeight(sixth.offsetTop + sixth.offsetHeight)
      }
    }

    updateHeight()

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateHeight)
      observer.observe(el)
    }
    window.addEventListener("resize", updateHeight)

    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", updateHeight)
    }
  }, [posts, activeTab])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0
    }
  }, [activeTab])

  return (
    <section
      className="mx-auto max-w-7xl px-2 py-3 sm:px-6 sm:py-5 lg:px-8"
      aria-labelledby="numbered-headlines-title"
    >
      <div className="glass-card overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] shadow-2xs">
        <div
          id="numbered-headlines-title"
          className="flex items-center gap-6 border-b border-[var(--theme-card-border)] px-4 pt-3 sm:px-5"
          role="tablist"
          aria-label="সর্বশেষ ও জনপ্রিয় সংবাদ"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "latest"}
            onClick={() => setActiveTab("latest")}
            className={`relative cursor-pointer pb-2.5 font-serif text-base sm:text-lg font-black transition-all ${
              activeTab === "latest"
                ? "border-b-2 border-[var(--theme-brand)] text-[var(--theme-brand)]"
                : "text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
            }`}
          >
            সর্বশেষ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "popular"}
            onClick={() => setActiveTab("popular")}
            className={`relative cursor-pointer pb-2.5 font-serif text-base sm:text-lg font-black transition-all ${
              activeTab === "popular"
                ? "border-b-2 border-[var(--theme-brand)] text-[var(--theme-brand)]"
                : "text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
            }`}
          >
            জনপ্রিয়
          </button>
        </div>

        {posts.length > 0 ? (
          <ol
            ref={listRef}
            style={posts.length > 6 && listMaxHeight ? { maxHeight: `${listMaxHeight}px` } : undefined}
            className={`relative divide-y divide-[var(--theme-card-border)] px-1.5 sm:px-3 ${
              posts.length > 6
                ? "max-h-[430px] sm:max-h-[460px] overflow-y-auto scroll-smooth"
                : ""
            }`}
          >
            {posts.map((post, index) => (
              <li
                key={post.id}
                className="flex items-start gap-3 px-2 py-3 transition-colors hover:bg-[var(--theme-brand-soft)]"
              >
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-xs font-black tabular-nums text-[var(--theme-brand)]">
                  {bn(index + 1)}
                </span>
                <Link
                  href={`/post/${post.id}`}
                  className="min-w-0 flex-1 font-sans text-sm sm:text-base font-extrabold leading-snug text-[var(--theme-text-title)] transition-colors hover:text-[var(--theme-brand)]"
                >
                  {post.category && (
                    <span className="mr-1.5 inline-block font-black text-[var(--theme-brand)]">
                      {post.category} /
                    </span>
                  )}
                  <span>{post.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="px-4 py-6 text-center text-sm font-semibold text-[var(--theme-text-body)]" role="status">
            এই তালিকায় এখনো কোনো সংবাদ নেই।
          </p>
        )}

        <div className="relative z-10 p-2.5 border-t border-[var(--theme-card-border)] bg-[var(--theme-card-bg)]">
          <Link
            href="/news"
            className="flex w-full items-center justify-center gap-1.5 rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] py-2.5 text-sm font-extrabold text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand)] transition"
          >
            <span>{activeTab === "latest" ? "সর্বশেষ সব খবর" : "জনপ্রিয় সব খবর"}</span>
            <ChevronRight className="size-4 text-[var(--theme-brand)]" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ========================================================
   ২. অনুষদ ও বিভাগ সার্চ ফিল্টার
   ======================================================== */
export function DepartmentQuickFilter({
  faculties,
  posts,
}: {
  faculties: FacultyWithDepartments[]
  posts: Post[]
}) {
  const [facultyId, setFacultyId] = useState("")
  const [departmentId, setDepartmentId] = useState("")
  const [branch, setBranch] = useState("")
  const [hasSearched, setHasSearched] = useState(false)

  const selectedFaculty = faculties.find((faculty) => faculty.id === facultyId)
  const selectedDepartment = selectedFaculty?.departments.find(
    (department) => department.id === departmentId
  )
  const branchLabel = BRANCHES.find((entry) => entry.key === branch)?.bn

  const campusPosts = posts.filter(
    (post) =>
      post.category === CAT_CAMPUS ||
      /ক্যাম্পাস|একাডেমিক|শিক্ষা|বিভাগ|academic|campus|faculty|department/i.test(post.category || "")
  )

  const searchablePosts = hasSearched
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
    : campusPosts.slice(0, 4)

  const selectClass =
    "w-full rounded-none border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-2.5 text-xs sm:text-sm font-bold text-[var(--theme-input-text,var(--theme-text-title))] outline-none focus:border-[var(--theme-brand)]"
  const optionClass = "bg-[var(--theme-bg-solid)] text-[var(--theme-text-title)] font-bold"

  return (
    <div className="space-y-3.5">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setHasSearched(true)
        }}
        className="glass-card rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 shadow-2xs"
      >
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
          <label className="min-w-0">
            <span className="sr-only">অনুষদ নির্বাচন করুন</span>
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
                অনুষদ / ফ্যাকাল্টি
              </option>
              {faculties.map((faculty) => (
                <option key={faculty.id} value={faculty.id} className={optionClass}>
                  {faculty.name}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="sr-only">বিভাগ নির্বাচন করুন</span>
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
                  ? "আগে অনুষদ বাছুন"
                  : selectedFaculty.departments.length
                    ? "বিভাগ / দপ্তর"
                    : "বিভাগ পাওয়া যায়নি"}
              </option>
              {selectedFaculty?.departments.map((department) => (
                <option key={department.id} value={department.id} className={optionClass}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="sr-only">হল বা শাখা নির্বাচন করুন</span>
            <select
              value={branch}
              onChange={(event) => {
                setBranch(event.target.value)
                setHasSearched(false)
              }}
              className={selectClass}
            >
              <option value="" className={optionClass}>
                হল / শাখা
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
            className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[var(--theme-brand)] px-4 py-2.5 text-sm font-extrabold shadow-2xs transition hover:bg-[var(--theme-brand-dark)] active:scale-95 lg:col-span-1"
          >
            <Search className="size-4" aria-hidden="true" />
            <span>সার্চ</span>
          </button>
        </div>
      </form>

      {searchablePosts.length > 0 && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-4 lg:grid-cols-4">
          {searchablePosts.map((post) => (
            <Link
              key={post.id}
              href={`/post/${post.id}`}
              className="group min-w-0 overflow-hidden bg-transparent transition"
            >
              <span className="block aspect-[40/21] w-full overflow-hidden rounded-[3px] bg-slate-900/10">
                {post.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.image_url}
                    alt={post.title}
                    className="size-full object-fill transition-transform duration-300 group-hover:scale-102"
                    loading="lazy"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-[var(--theme-text-body)] opacity-50">
                    <Images className="size-6" />
                  </span>
                )}
              </span>
              <span className="block pt-2 pb-1">
                <span className="line-clamp-2 block font-sans text-[16.5px] sm:text-[18px] font-black tracking-normal leading-[1.4] text-[var(--theme-text-title)] transition-colors group-hover:text-[var(--theme-brand)]">
                  {post.title}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

/* ========================================================
   ৩. ভিডিও স্টোরি ও ফটো স্টোরি ট্যাব
   ======================================================== */
export function StoryMediaTabs({
  stories,
  reels,
  showStories,
  showReels,
}: {
  stories: StoryItem[]
  reels: ReelItem[]
  showStories: boolean
  showReels: boolean
}) {
  const photoStories = stories.filter((story) => story.media_type === "image")
  const hasVideos = showReels && reels.length > 0
  const hasPhotos = showStories && photoStories.length > 0
  const [activeTab, setActiveTab] = useState<"video" | "photo">(hasVideos ? "video" : "photo")

  if (!hasVideos && !hasPhotos) return null

  return (
    <section
      id="video-photo-stories"
      className="border-b border-[var(--theme-card-border)] bg-transparent py-4 sm:py-6"
    >
      <div className="mx-auto max-w-7xl px-2 sm:px-6 lg:px-8">
        <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2.5">
          <div className="flex items-center gap-5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "video"}
              disabled={!hasVideos}
              onClick={() => setActiveTab("video")}
              className={`inline-flex cursor-pointer items-center gap-1.5 pb-1 text-base font-black transition border-b-2 disabled:opacity-40 ${
                activeTab === "video"
                  ? "border-[var(--theme-brand)] text-[var(--theme-brand)]"
                  : "border-transparent text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
              }`}
            >
              <Camera className="size-4.5" aria-hidden="true" />
              <span>ভিডিও স্টোরি</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "photo"}
              disabled={!hasPhotos}
              onClick={() => setActiveTab("photo")}
              className={`inline-flex cursor-pointer items-center gap-1.5 pb-1 text-base font-black transition border-b-2 disabled:opacity-40 ${
                activeTab === "photo"
                  ? "border-[var(--theme-brand)] text-[var(--theme-brand)]"
                  : "border-transparent text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
              }`}
            >
              <Images className="size-4.5" aria-hidden="true" />
              <span>ফটো স্টোরি</span>
            </button>
          </div>
          <Link
            href={activeTab === "video" ? "/reels" : "/stories"}
            className="text-xs sm:text-sm font-bold text-[var(--theme-brand)] hover:underline flex items-center gap-0.5"
          >
            <span>সব দেখুন</span>
            <ChevronRight className="size-4" />
          </Link>
        </div>

        {activeTab === "video" && hasVideos ? (
          <FbReelsSection
            standalone
            showHeading={false}
            sectionId="video-stories"
            displayMode="portrait"
            newspaper
            prefetchedReels={reels}
          />
        ) : hasPhotos ? (
          <FbStoriesTray
            standalone
            showHeading={false}
            hideAddStory
            portrait
            newspaper
            prefetchedStories={photoStories}
          />
        ) : null}
      </div>
    </section>
  )
}
