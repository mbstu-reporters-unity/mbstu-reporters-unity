import Link from "next/link"
import { Building2, ChevronRight, Clock3, Pin, Play } from "lucide-react"
import { AdSlot } from "@/components/portal/ad-slot"
import { ClubNews } from "@/components/portal/club-news"
import { ClubPosts } from "@/components/portal/club-posts"
import { CommunityFeed } from "@/components/portal/community-feed"
import { CommunityPagesSection } from "@/components/portal/community-pages-section"
import { FbReelsSection } from "@/components/portal/fb-reels-section"
import { LeadershipSection } from "@/components/portal/leadership-section"
import { NoticeBoard } from "@/components/portal/notice-board"
import { PollWidget } from "@/components/portal/poll-widget"
import { StudentCorner } from "@/components/portal/student-corner"
import { HomepageTransitionSection } from "@/components/portal/homepage-transition-sections"
import type { AdBannerItem } from "@/lib/ads"
import type { FacultyWithDepartments } from "@/lib/faculties"
import type { HomeSectionConfig, SiteSettings } from "@/lib/site-settings"
import type { Notice } from "@/lib/notices"
import { CAT_CLUB, CAT_STUDENT, type Post } from "@/lib/sb"
import type { ReelItem } from "@/lib/reels"
import type { StoryItem } from "@/lib/stories"
import { Tx } from "@/lib/i18n"
import { DepartmentQuickFilter, NumberedHeadlines, StoryMediaTabs } from "./kalbela-home-controls"
import { KalbelaPhotoGallery } from "./kalbela-photo-gallery"
import { KalbelaPostImage } from "./kalbela-post-image"

function isSectionVisible(sections: HomeSectionConfig[], key: string): boolean {
  return sections.find((section) => section.key === key)?.visible ?? false
}

function isOfficialNewsPost(post: Post): boolean {
  return Boolean(post.official_post_id) || post.category === "দাপ্তরিক পোস্ট"
}

function postExcerpt(post: Post, max = 165): string {
  const text = (post.summary || post.heading || post.body || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > max ? `${text.slice(0, max - 3).trimEnd()}…` : text
}

function formatBanglaDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  })
}

function formatRelativeBn(iso: string, nowMs: number): string {
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return ""
  const diffSec = Math.max(0, (nowMs - ts) / 1000)
  const bn = (n: number) => Math.floor(n).toLocaleString("bn-BD")

  if (diffSec < 60) return "এইমাত্র"
  if (diffSec < 3600) return `${bn(diffSec / 60)} মিনিট আগে`
  if (diffSec < 86400) return `${bn(diffSec / 3600)} ঘণ্টা আগে`
  if (diffSec < 86400 * 10) return `${bn(diffSec / 86400)} দিন আগে`
  return formatBanglaDate(iso)
}

/* আমার দেশ স্টাইল হরাইজন্টাল লিস্ট কার্ড (বামে অথবা ডানে ১৬:১০ কভার ছবি + পূর্ণ শিরোনাম + নিচে ডানে সময়) */
function AmarDeshListRow({
  post,
  nowMs,
  thumbSide = "left",
}: {
  post: Post
  nowMs: number
  thumbSide?: "left" | "right"
}) {
  return (
    <Link
      href={`/post/${post.id}`}
      className={`group flex items-start gap-3 border-b border-[var(--theme-card-border)] py-3 last:border-b-0 transition-colors hover:bg-[var(--theme-brand-soft)] ${
        thumbSide === "right" ? "flex-row-reverse" : "flex-row"
      }`}
    >
      <div className="aspect-[16/10] w-28 sm:w-36 shrink-0 overflow-hidden bg-[var(--theme-media-bg)]">
        <KalbelaPostImage
          src={post.image_url}
          alt={post.title}
          className="size-full transition-transform duration-300 group-hover:scale-105"
          fit={isOfficialNewsPost(post) ? "contain" : "cover"}
        />
      </div>

      <div className="min-w-0 flex-1 flex flex-col justify-between min-h-[70px]">
        <h3 className="line-clamp-3 font-sans text-[15.5px] sm:text-[17px] font-bold leading-[1.38] text-[var(--theme-text-title)] transition-colors group-hover:text-[var(--theme-brand)]">
          {post.is_pinned && (
            <span className="mr-1.5 inline-flex items-center gap-0.5 bg-amber-500 text-slate-950 px-1.5 py-0.5 text-[10px] font-extrabold align-middle">
              <Pin className="size-2.5" aria-hidden="true" /> পিন
            </span>
          )}
          {post.title}
        </h3>
        <span className="mt-1.5 flex items-center justify-end gap-1 text-[11px] font-medium text-[var(--theme-text-muted)]">
          <Clock3 className="size-3 shrink-0" aria-hidden="true" />
          <span>{formatRelativeBn(post.created_at, nowMs)}</span>
        </span>
      </div>
    </Link>
  )
}

/* প্যাটার্ন খ: ছবির নিচে ডার্ক গ্রেডিয়েন্টে সাদা শিরোনাম + উপরে ডানে সময় পিল (আমার দেশের প্রবাস/শিক্ষা/স্বাস্থ্য স্টাইল) */
function OverlayLeadCard({ post, nowMs }: { post: Post; nowMs: number }) {
  return (
    <Link
      href={`/post/${post.id}`}
      className="hero-daylight-dark-surface group relative block overflow-hidden bg-slate-900"
    >
      <div className="aspect-[16/10] max-h-80 w-full overflow-hidden">
        <KalbelaPostImage
          src={post.image_url}
          alt={post.title}
          className="size-full transition-transform duration-300 group-hover:scale-105"
          fit={isOfficialNewsPost(post) ? "contain" : "cover"}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

      {post.is_pinned && (
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950 shadow">
          <Pin className="size-3" aria-hidden="true" />
          <span>পিন করা</span>
        </span>
      )}

      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
        <Clock3 className="size-3" aria-hidden="true" />
        <span>{formatRelativeBn(post.created_at, nowMs)}</span>
      </span>

      <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
        <h3 className="font-serif text-lg sm:text-xl font-bold leading-snug text-white drop-shadow group-hover:text-cyan-200 transition-colors">
          {post.title}
        </h3>
      </div>
    </Link>
  )
}

/* প্যাটার্ন ক: ছবির নিচে শিরোনাম + ২ লাইন সারাংশ + সময় (আমার দেশের স্পেশাল/আইন-আদালত/রাজনীতি স্টাইল) */
function ClassicCategoryLeadCard({ post, nowMs }: { post: Post; nowMs: number }) {
  const excerpt = postExcerpt(post, 150)
  return (
    <Link href={`/post/${post.id}`} className="group block overflow-hidden">
      <div className="aspect-[16/9] max-h-72 w-full overflow-hidden bg-[var(--theme-media-bg)]">
        <KalbelaPostImage
          src={post.image_url}
          alt={post.title}
          className="size-full transition-transform duration-300 group-hover:scale-102"
          fit={isOfficialNewsPost(post) ? "contain" : "cover"}
        />
      </div>
      <div className="pt-3 pb-2 space-y-1.5">
        <h3 className="font-serif text-lg sm:text-xl font-bold leading-snug text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors">
          {post.is_pinned && (
            <span className="mr-1.5 inline-flex items-center gap-0.5 bg-amber-500 text-slate-950 px-2 py-0.5 text-[10px] font-extrabold align-middle">
              <Pin className="size-3" aria-hidden="true" /> পিন করা
            </span>
          )}
          {post.title}
        </h3>
        {excerpt && (
          <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-[var(--theme-text-body)]">
            {excerpt}
          </p>
        )}
        <span className="flex items-center justify-end gap-1 pt-0.5 text-[11px] font-medium text-[var(--theme-text-muted)]">
          <Clock3 className="size-3 shrink-0" aria-hidden="true" />
          <span>{formatRelativeBn(post.created_at, nowMs)}</span>
        </span>
      </div>
    </Link>
  )
}

function CategoryBlock({
  category,
  posts,
  patternIndex,
  nowMs,
}: {
  category: string
  posts: Post[]
  patternIndex: number
  nowMs: number
}) {
  const pattern = patternIndex % 3
  const lead = posts[0]
  const rest = posts.slice(1, 4)

  return (
    <section
      className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent"
      aria-label={`${category} বিভাগ`}
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-3.5">
        {/* আমার দেশের মতো সেকশন শিরোনাম (নিচে গাঢ় দাগ ও ডানে → লিংক) */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2">
          <Link
            href={`/category/${encodeURIComponent(category)}`}
            className="inline-block border-b-2 border-[var(--theme-brand)] pb-1 -mb-[9px] font-serif text-lg sm:text-xl font-extrabold text-[var(--theme-text-title)] hover:text-[var(--theme-brand)] transition-colors"
          >
            {category}
          </Link>
          <Link
            href={`/category/${encodeURIComponent(category)}`}
            aria-label={`${category} বিভাগের সব সংবাদ`}
            className="flex size-7.5 items-center justify-center border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand)] transition"
          >
            <ChevronRight className="size-4" />
          </Link>
        </div>

        {/* ৩টি ভিন্ন প্যাটার্নে রেন্ডারিং */}
        {pattern === 0 && lead && (
          <div>
            <ClassicCategoryLeadCard post={lead} nowMs={nowMs} />
            {rest.length > 0 && (
              <div className="mt-1 divide-y divide-[var(--theme-card-border)] border-t border-[var(--theme-card-border)]">
                {rest.map((post) => (
                  <AmarDeshListRow key={post.id} post={post} nowMs={nowMs} thumbSide="left" />
                ))}
              </div>
            )}
          </div>
        )}

        {pattern === 1 && lead && (
          <div>
            <OverlayLeadCard post={lead} nowMs={nowMs} />
            {rest.length > 0 && (
              <div className="mt-2 divide-y divide-[var(--theme-card-border)]">
                {rest.map((post) => (
                  <AmarDeshListRow key={post.id} post={post} nowMs={nowMs} thumbSide="left" />
                ))}
              </div>
            )}
          </div>
        )}

        {pattern === 2 && (
          <div className="divide-y divide-[var(--theme-card-border)]">
            {posts.slice(0, 4).map((post, i) => (
              <AmarDeshListRow
                key={post.id}
                post={post}
                nowMs={nowMs}
                thumbSide={i % 2 === 1 ? "right" : "left"}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export function KalbelaHomeSections({
  settings,
  posts,
  popularPosts,
  categories,
  notices,
  faculties,
  stories,
  reels,
  adBanners,
  limits,
}: {
  settings: SiteSettings
  posts: Post[]
  popularPosts: Post[]
  categories: string[]
  notices: Notice[]
  faculties: FacultyWithDepartments[]
  stories: StoryItem[]
  reels: ReelItem[]
  adBanners: AdBannerItem[]
  limits: Record<string, number>
}) {
  const sections = settings.homeSections.sections
  const visiblePosts = posts.filter((post) => !post.hidden && !post.page_id)
  const latestPosts = [...visiblePosts].sort((a, b) => {
    const pinDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned))
    if (pinDiff !== 0) return pinDiff
    return Date.parse(b.created_at) - Date.parse(a.created_at)
  })

  const postViews = latestPosts.reduce((views, post) => {
    if (typeof post.view_count === "number") views.set(post.id, post.view_count)
    return views
  }, new Map<string, number>())

  const storiesWithViews = stories.map((story) => ({
    ...story,
    view_count: story.view_count ?? (story.post_id ? postViews.get(story.post_id) : undefined),
  }))

  const reelsWithViews = reels.map((reel) => ({
    ...reel,
    view_count: reel.view_count ?? (reel.post_id ? postViews.get(reel.post_id) : undefined),
  }))

  const popular = popularPosts.filter((post) => !post.hidden && !post.page_id)

  const leadPost =
    latestPosts.find((post) => post.is_pinned) ||
    latestPosts.find((post) => post.is_featured) ||
    latestPosts[0]
  const remainingPosts = leadPost ? latestPosts.filter((post) => post.id !== leadPost.id) : []

  const secondFeaturedPost = remainingPosts[0] || null
  const firstListGroup = remainingPosts.slice(1, 5)
  const secondListGroup = remainingPosts.slice(5, 9)

  const categoryBlocks = categories
    .filter((category) => category !== CAT_CLUB && category !== CAT_STUDENT)
    .map((category) => ({
      category,
      posts: latestPosts.filter((post) => post.category === category),
    }))
    .filter((entry) => entry.posts.length > 0)

  const photoPosts = latestPosts.filter((post) => Boolean(post.image_url)).slice(0, 10)
  const initialNow = Date.now()

  return (
    <div className="bg-transparent text-[var(--theme-text-body)] overflow-x-hidden">
      {/* ১. প্রধান সংবাদ ও আমার দেশ স্টাইলের অল্টারনেটিং নিউজ ফিড */}
      {isSectionVisible(sections, "general_news") && leadPost && (
        <section id="general-news" className="border-b border-[var(--theme-card-border)] py-4 sm:py-6 bg-transparent">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-5">
            {/* লিড নিউজ #১: শিরোনাম উপরে, বড় ছবি মাঝে, সারাংশ ও সময় নিচে (আমার দেশ স্টাইল) */}
            <Link href={`/post/${leadPost.id}`} className="group block space-y-3 border-b border-[var(--theme-card-border)] pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {leadPost.is_pinned && (
                    <span className="inline-flex items-center gap-1 bg-amber-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold">
                      <Pin className="size-3" aria-hidden="true" /> পিন করা
                    </span>
                  )}
                  {leadPost.category && (
                    <span className="inline-block bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/25 px-2.5 py-0.5 text-[11px] font-bold text-[var(--theme-brand)]">
                      {leadPost.category}
                    </span>
                  )}
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-extrabold leading-[1.32] text-[var(--theme-text-title)] transition-colors group-hover:text-[var(--theme-brand)]">
                  {leadPost.title}
                </h2>
              </div>

              <div className="aspect-[16/9] max-h-[520px] w-full overflow-hidden bg-[var(--theme-media-bg)]">
                <KalbelaPostImage
                  src={leadPost.image_url}
                  alt={leadPost.title}
                  className="size-full transition-transform duration-300 group-hover:scale-101"
                  fit={isOfficialNewsPost(leadPost) ? "contain" : "cover"}
                />
              </div>

              {postExcerpt(leadPost, 220) && (
                <p className="text-sm sm:text-base leading-relaxed text-[var(--theme-text-body)]">
                  {postExcerpt(leadPost, 220)}
                </p>
              )}

              <div className="flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--theme-text-muted)]">
                <Clock3 className="size-3.5" aria-hidden="true" />
                <span>{formatRelativeBn(leadPost.created_at, initialNow)}</span>
              </div>
            </Link>

            <AdSlot slot="home_mid_1" prefetchedAds={adBanners} />

            {/* দ্বিতীয় বড় সংবাদ (ভিডিও হলে প্লে বাটন সহ) */}
            {secondFeaturedPost && (
              <Link href={`/post/${secondFeaturedPost.id}`} className="group block border-b border-[var(--theme-card-border)] pb-4">
                <div className="relative aspect-[16/9] max-h-80 w-full overflow-hidden bg-[var(--theme-media-bg)]">
                  <KalbelaPostImage
                    src={secondFeaturedPost.image_url}
                    alt={secondFeaturedPost.title}
                    className="size-full transition-transform duration-300 group-hover:scale-102"
                    fit={isOfficialNewsPost(secondFeaturedPost) ? "contain" : "cover"}
                  />
                  {secondFeaturedPost.video_url && (
                    <span className="hero-daylight-dark-surface absolute right-3 top-3 flex size-9 items-center justify-center rounded bg-[#c8102e] text-white shadow">
                      <Play className="size-4 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="pt-2.5 space-y-1.5">
                  <h3 className="font-serif text-lg sm:text-2xl font-bold leading-snug text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors">
                    {secondFeaturedPost.is_pinned && (
                      <span className="mr-1.5 inline-flex items-center gap-0.5 bg-amber-500 text-slate-950 px-2 py-0.5 text-[10px] font-extrabold align-middle">
                        <Pin className="size-3" aria-hidden="true" /> পিন করা
                      </span>
                    )}
                    {secondFeaturedPost.title}
                  </h3>
                  <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-[var(--theme-text-muted)]">
                    <Clock3 className="size-3" aria-hidden="true" />
                    <span>{formatRelativeBn(secondFeaturedPost.created_at, initialNow)}</span>
                  </div>
                </div>
              </Link>
            )}

            {/* লিস্ট গ্রুপ ১: বামে ছবি, ডানে শিরোনাম ও সময় */}
            {firstListGroup.length > 0 && (
              <div className="divide-y divide-[var(--theme-card-border)]">
                {firstListGroup.map((post) => (
                  <AmarDeshListRow key={post.id} post={post} nowMs={initialNow} thumbSide="left" />
                ))}
              </div>
            )}

            <AdSlot slot="home_mid_2" prefetchedAds={adBanners} />

            {/* লিস্ট গ্রুপ ২: বামে শিরোনাম ও সময়, ডানে ছবি (অল্টারনেটিং রিদম) */}
            {secondListGroup.length > 0 && (
              <div className="divide-y divide-[var(--theme-card-border)] border-t border-[var(--theme-card-border)]">
                {secondListGroup.map((post) => (
                  <AmarDeshListRow key={post.id} post={post} nowMs={initialNow} thumbSide="right" />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ২. সর্বাধিক পঠিত ও সর্বশেষ তালিকা */}
      {isSectionVisible(sections, "events_popular") && (
        <NumberedHeadlines latestPosts={latestPosts} popularPosts={popular} />
      )}

      {/* ৩. ক্যাম্পাস স্টোরিজ (যদি আলাদা স্টোরি থাকে; রিলসের সাথে ডুপ্লিকেট হবে না) */}
      {isSectionVisible(sections, "stories") && (
        <StoryMediaTabs
          stories={storiesWithViews}
          showStories={isSectionVisible(sections, "stories")}
        />
      )}

      {/* ৪. অনুষদ ও বিভাগ দ্রুত খুঁজুন (উইজেট আকারে, ডুপ্লিকেট পোস্ট ছাড়া) */}
      {isSectionVisible(sections, "departments") && (
        <section className="border-b border-[var(--theme-card-border)] py-5 bg-transparent" aria-labelledby="department-quick-filter-title">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2">
              <div className="flex items-center gap-2">
                <Building2 className="size-4.5 text-[var(--theme-brand)]" aria-hidden="true" />
                <h2 id="department-quick-filter-title" className="font-serif text-base sm:text-lg font-extrabold text-[var(--theme-text-title)]">
                  <Tx bn="অনুষদ ও বিভাগ খুঁজুন" en="Find Faculty & Department" />
                </h2>
              </div>
              <Link href="/administration" className="text-xs font-bold text-[var(--theme-brand)] hover:underline flex items-center gap-0.5">
                <span><Tx bn="প্রশাসন" en="Administration" /></span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <DepartmentQuickFilter faculties={faculties} posts={latestPosts} />
          </div>
        </section>
      )}

      {/* ৫. ডিজিটাল নোটিশ বোর্ড */}
      {isSectionVisible(sections, "notice_board") && (
        <NoticeBoard prefetchedNotices={notices} initialNow={initialNow} />
      )}

      {/* ৬. অনলাইন জরিপ + ভিডিও সেকশন (একবারই দেখাবে) */}
      {(isSectionVisible(sections, "polls") || isSectionVisible(sections, "reels")) && (
        <section className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-3 sm:px-6 lg:grid-cols-2 lg:px-8 items-start">
            {isSectionVisible(sections, "polls") && (
              <div className="min-w-0 w-full">
                <PollWidget kalbela />
              </div>
            )}
            {isSectionVisible(sections, "reels") && (
              <div className="min-w-0 w-full">
                <FbReelsSection
                  standalone
                  showHeading
                  sectionId="reels-hub"
                  displayMode="landscape"
                  newspaper
                  prefetchedReels={reelsWithViews}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ৭. বৈচিত্র্যময় ক্যাটাগরি ব্লকসমূহ (৩টি আলাদা আমার দেশ প্যাটার্নে) */}
      {isSectionVisible(sections, "category_sections") &&
        categoryBlocks.map((entry, idx) => (
          <CategoryBlock
            key={entry.category}
            category={entry.category}
            posts={entry.posts}
            patternIndex={idx}
            nowMs={initialNow}
          />
        ))}

      {/* ৮. ফটোগ্যালারি */}
      {isSectionVisible(sections, "general_news") && photoPosts.length > 0 && (
        <KalbelaPhotoGallery posts={photoPosts} />
      )}

      {/* অ্যাডমিন প্যানেল থেকে ঐচ্ছিকভাবে চালু করা গেলে নিচের সেকশনগুলো দেখাবে */}
      {isSectionVisible(sections, "community_feed") && <CommunityFeed />}
      {isSectionVisible(sections, "student_corner") && <StudentCorner />}
      {isSectionVisible(sections, "club_news") && <ClubNews allowFallback={false} />}
      {isSectionVisible(sections, "club_posts") && (
        <ClubPosts
          sectionConfig={sections.find((section) => section.key === "club_posts")}
          prefetchedPosts={visiblePosts}
          prefetchedLimits={limits}
        />
      )}
      {isSectionVisible(sections, "community_pages") && <CommunityPagesSection mode="directory" />}
      {isSectionVisible(sections, "leadership") && <LeadershipSection />}

      {(["social_sites", "timeline", "fact_check", "publications"] as const).map((key) => {
        const sectionConfig = sections.find((section) => section.key === key)
        if (!sectionConfig?.visible) return null
        return <HomepageTransitionSection key={key} kind={key} sectionConfig={sectionConfig} />
      })}
    </div>
  )
}
