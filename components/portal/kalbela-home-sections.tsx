import Link from "next/link"
import {
  Building2,
  Clock3,
  Newspaper,
  ChevronRight,
} from "lucide-react"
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
import { DepartmentQuickFilter, NumberedHeadlines, StoryMediaTabs } from "./kalbela-home-controls"
import { KalbelaPhotoGallery } from "./kalbela-photo-gallery"
import { KalbelaPostImage } from "./kalbela-post-image"

function isSectionVisible(sections: HomeSectionConfig[], key: string): boolean {
  return sections.find((section) => section.key === key)?.visible ?? false
}

function postExcerpt(post: Post): string {
  const text = (post.summary || post.heading || post.body || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > 170 ? `${text.slice(0, 167).trimEnd()}…` : text
}

function formatBanglaDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  })
}

function formatBanglaDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  })
}

function KalbelaTwoColCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/post/${post.id}`}
      className="group min-w-0 flex flex-col justify-between overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] shadow-2xs transition hover:border-[var(--theme-brand)]"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900/10">
        <KalbelaPostImage
          src={post.image_url}
          alt={post.title}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-102"
          fit="cover"
        />
      </div>
      <div className="px-2 py-2.5 sm:p-3 flex-1 flex flex-col justify-between">
        <h3 className="line-clamp-3 font-sans text-[15px] sm:text-base font-extrabold tracking-tight leading-[1.35] text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors">
          {post.title}
        </h3>
        <span className="mt-1.5 text-xs font-bold leading-snug text-[var(--theme-brand)]">
          {post.category || "ক্যাম্পাস"} · {formatBanglaDate(post.created_at)}
        </span>
      </div>
    </Link>
  )
}

function KalbelaHorizontalRow({ post }: { post: Post }) {
  return (
    <Link
      href={`/post/${post.id}`}
      className="group min-w-0 flex items-center gap-3 border-b border-[var(--theme-card-border)] py-3 last:border-b-0 hover:bg-[var(--theme-brand-soft)] rounded-none px-2 transition-colors"
    >
      <div className="aspect-[16/10] w-24 sm:w-32 shrink-0 overflow-hidden rounded-none bg-slate-900/10">
        <KalbelaPostImage
          src={post.image_url}
          alt={post.title}
          className="size-full object-cover"
          fit="cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="line-clamp-3 font-sans text-[15px] sm:text-base font-extrabold tracking-tight text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors leading-[1.35]">
          {post.title}
        </h4>
        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--theme-text-muted,var(--theme-text-body))] font-bold leading-snug">
          <Clock3 className="size-3.5 text-[var(--theme-brand)] shrink-0" />
          <span>{post.category || "সংবাদ"} · {formatBanglaDate(post.created_at)}</span>
        </span>
      </div>
    </Link>
  )
}

function CategoryBlock({
  category,
  posts,
}: {
  category: string
  posts: Post[]
}) {
  return (
    <section className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent" aria-label={`${category} সংবাদ`}>
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-5 rounded-full bg-[var(--theme-brand)]" />
            <h2 className="font-serif text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
              {category}
            </h2>
          </div>
          <Link
            href={`/category/${encodeURIComponent(category)}`}
            aria-label={`${category} বিভাগের সব সংবাদ`}
            className="flex size-7.5 items-center justify-center rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] hover:bg-[var(--theme-brand)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,#ffffff)] transition"
          >
            <ChevronRight className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {posts.slice(0, 4).map((post) => (
            <KalbelaTwoColCard key={post.id} post={post} />
          ))}
        </div>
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
  const latestPosts = [...visiblePosts].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)
  )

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

  const leadPost = latestPosts.find((post) => post.is_featured) || latestPosts[0]
  const remainingPosts = leadPost ? latestPosts.filter((post) => post.id !== leadPost.id) : []

  const twoColGridPosts = remainingPosts.slice(0, 6)
  const midBannerPost = remainingPosts[6] || null
  const subRowsPosts = remainingPosts.slice(7, 10)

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
      {/* ১. টপ প্রধান সংবাদ সেকশন */}
      {isSectionVisible(sections, "general_news") && leadPost && (
        <section id="general-news" className="border-b border-[var(--theme-card-border)] py-3 sm:py-6 bg-transparent">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-3.5">
            
            <Link
              href={`/post/${leadPost.id}`}
              className="group block overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] shadow-2xs transition hover:border-[var(--theme-brand)]"
            >
              <div className="aspect-[16/9] max-h-[460px] w-full overflow-hidden bg-slate-900/10">
                <KalbelaPostImage
                  src={leadPost.image_url}
                  alt={leadPost.title}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-101"
                  fit="cover"
                />
              </div>
              <div className="p-3 sm:p-5">
                <span
                  style={{ color: "var(--theme-brand-contrast, #ffffff)" }}
                  className="inline-block rounded-none bg-[var(--theme-brand)] px-3 py-1 text-xs font-black mb-2 shadow-xs"
                >
                  {leadPost.category || "প্রধান সংবাদ"}
                </span>
                <h2 className="font-serif text-xl sm:text-3xl md:text-4xl font-black leading-tight text-[var(--theme-text-title)] transition-colors group-hover:text-[var(--theme-brand)]">
                  {leadPost.title}
                </h2>
                {postExcerpt(leadPost) && (
                  <p className="mt-2 line-clamp-3 text-sm sm:text-base font-medium leading-relaxed text-[var(--theme-text-body)] opacity-95">
                    {postExcerpt(leadPost)}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm font-bold text-[var(--theme-text-muted,var(--theme-text-body))] border-t border-[var(--theme-card-border)] pt-2.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5 text-[var(--theme-brand)]" />
                    <time dateTime={leadPost.created_at}>{formatBanglaDateTime(leadPost.created_at)}</time>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Newspaper className="size-3.5 text-[var(--theme-brand)]" />
                    <span>{leadPost.author?.trim() || "মাভাবিপ্রবি প্রতিনিধি"}</span>
                  </span>
                </div>
              </div>
            </Link>

            <AdSlot slot="home_mid_1" prefetchedAds={adBanners} />

            {twoColGridPosts.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
                {twoColGridPosts.map((post) => (
                  <KalbelaTwoColCard key={post.id} post={post} />
                ))}
              </div>
            )}

            {midBannerPost && (
              <div className="space-y-3 pt-1">
                <Link
                  href={`/post/${midBannerPost.id}`}
                  className="group block overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] shadow-2xs transition hover:border-[var(--theme-brand)]"
                >
                  <div className="aspect-[16/9] max-h-72 w-full overflow-hidden bg-slate-900/10">
                    <KalbelaPostImage
                      src={midBannerPost.image_url}
                      alt={midBannerPost.title}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-101"
                      fit="cover"
                    />
                  </div>
                  <div className="p-3 sm:p-3.5">
                    <h3 className="font-serif text-base sm:text-xl font-black leading-snug text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)] transition-colors">
                      {midBannerPost.title}
                    </h3>
                  </div>
                </Link>

                {subRowsPosts.length > 0 && (
                  <div className="divide-y divide-[var(--theme-card-border)] rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-1 sm:p-1.5">
                    {subRowsPosts.map((post) => (
                      <KalbelaHorizontalRow key={post.id} post={post} />
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </section>
      )}

      {/* ২. সর্বশেষ ও জনপ্রিয় তালিকা */}
      {isSectionVisible(sections, "events_popular") && (
        <NumberedHeadlines latestPosts={latestPosts} popularPosts={popular} />
      )}

      {/* ৩. অনুষদ ও বিভাগ ফিল্টার */}
      {isSectionVisible(sections, "departments") && (
        <section className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent" aria-labelledby="department-quick-filter-title">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="size-5 text-[var(--theme-brand)]" aria-hidden="true" />
                <h2 id="department-quick-filter-title" className="font-serif text-base sm:text-xl font-black text-[var(--theme-text-title)]">
                  ক্যাম্পাস অনুষদ ও বিভাগসমূহ
                </h2>
              </div>
              <Link href="/administration" className="text-xs sm:text-sm font-bold text-[var(--theme-brand)] hover:underline flex items-center gap-1">
                <span>প্রশাসন দেখুন</span>
                <ChevronRight className="size-4" />
              </Link>
            </div>
            <DepartmentQuickFilter faculties={faculties} posts={latestPosts} />
          </div>
        </section>
      )}

      {/* ৪. ভিডিও স্টোরি ও ফটো স্টোরি ট্যাব */}
      {(isSectionVisible(sections, "stories") || isSectionVisible(sections, "reels")) && (
        <StoryMediaTabs
          stories={storiesWithViews}
          reels={reelsWithViews}
          showStories={isSectionVisible(sections, "stories")}
          showReels={isSectionVisible(sections, "reels")}
        />
      )}

      {/* ৫. অনলাইন জরিপ ও ভিডিও ক্যারোসেল */}
      {(isSectionVisible(sections, "polls") || isSectionVisible(sections, "reels")) && (
        <section className="border-b border-[var(--theme-card-border)] py-5 sm:py-7 bg-transparent">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-3 sm:px-6 lg:grid-cols-2 lg:px-8 items-start">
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

      <AdSlot slot="home_mid_2" prefetchedAds={adBanners} />

      {/* ৬. ক্যাটাগরি অনুযায়ী সংবাদ */}
      {isSectionVisible(sections, "category_sections") &&
        categoryBlocks.map((entry) => (
          <CategoryBlock key={entry.category} category={entry.category} posts={entry.posts} />
        ))}

      {/* ৭. ফটোগ্যালারি */}
      {isSectionVisible(sections, "general_news") && photoPosts.length > 0 && (
        <KalbelaPhotoGallery posts={photoPosts} />
      )}

      {/* অন্যান্য ক্যাম্পাস ফিচার সেকশন */}
      {isSectionVisible(sections, "community_feed") && <CommunityFeed />}
      {isSectionVisible(sections, "notice_board") && (
        <NoticeBoard prefetchedNotices={notices} initialNow={initialNow} />
      )}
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
