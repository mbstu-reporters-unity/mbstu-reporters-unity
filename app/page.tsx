import Link from "next/link"
import { connection } from "next/server"
import { GraduationCap } from "lucide-react"
import { TopBar } from "@/components/portal/top-bar"
import { SiteHeader } from "@/components/portal/site-header"
import { NewsTicker } from "@/components/portal/news-ticker"
import { HeroCarousel } from "@/components/hero/HeroCarousel"
import { SiteFooter } from "@/components/portal/site-footer"
import { BackToTop } from "@/components/portal/back-to-top"
import { KalbelaHomeSections } from "@/components/portal/kalbela-home-sections"
import { AdSlot } from "@/components/portal/ad-slot"
import { getVisibleCategoryNames } from "@/lib/categories"
import { getFacultiesWithDepartments } from "@/lib/faculties"
import { getNotices } from "@/lib/notices"
import { getAdBanners } from "@/lib/ads"
import { getActiveStories } from "@/lib/stories"
import { getLiveReels } from "@/lib/reels"
import { getSiteSettings } from "@/lib/site-settings"
import { getOfficialPosts, getOfficialPresets } from "@/lib/official-posts"
import { getFeaturedHomeTuitionPosts } from "@/lib/tuition"
import { getLimits, getTopPopularPosts, getVisiblePosts, type Post } from "@/lib/sb"

export const revalidate = 60

export default async function Page() {
  await connection()
  const [
    settings,
    postRows,
    popularPosts,
    categories,
    notices,
    faculties,
    adBanners,
    stories,
    reels,
    limits,
    officialPosts,
    officialPresets,
    featuredTuitionPosts,
  ] = await Promise.all([
    getSiteSettings(),
    getVisiblePosts(200),
    getTopPopularPosts(20),
    getVisibleCategoryNames(),
    getNotices(),
    getFacultiesWithDepartments(),
    getAdBanners(),
    getActiveStories(),
    getLiveReels(),
    getLimits(),
    getOfficialPosts(false),
    getOfficialPresets(),
    getFeaturedHomeTuitionPosts(),
  ])
  const allPublishedPosts = postRows.filter((post) => !post.hidden)
  const visibleCategoryNames = new Set(categories)
  const isAllowedOnHome = (post: (typeof allPublishedPosts)[number]) =>
    Boolean(post.official_post_id) ||
    post.category === "দাপ্তরিক পোস্ট" ||
    !post.category ||
    visibleCategoryNames.has(post.category)

  const tuitionNewsPosts: Post[] = featuredTuitionPosts.map((tp) => ({
    id: `tuition-${tp.id}`,
    title: tp.title,
    heading: `${tp.target_class} · ${tp.salary_offer}${tp.location ? ` · ${tp.location}` : ""}`,
    body: [
      tp.medium ? `মিডিয়াম: ${tp.medium}` : "",
      tp.subjects?.length ? `বিষয়: ${tp.subjects.join(", ")}` : "",
      tp.days_per_week ? `সময়: ${tp.days_per_week}` : "",
      tp.details || "",
    ]
      .filter(Boolean)
      .join(" | "),
    category: "টিউশন সংবাদ",
    author: tp.poster_name || "MBSTU Tutor & Tuition",
    author_avatar: tp.poster_avatar || null,
    image_url: tp.home_image_url || tp.poster_avatar || "/logo.png",
    video_url: null,
    user_id: tp.user_id,
    created_at: tp.updated_at || tp.created_at,
    updated_at: tp.updated_at,
    hidden: false,
    link_url: `/tuition?view=jobs&job=${encodeURIComponent(tp.id)}`,
    summary: `${tp.target_class} | বেতন: ${tp.salary_offer}${tp.location ? ` | ${tp.location}` : ""}${tp.subjects?.length ? ` | বিষয়: ${tp.subjects.slice(0, 4).join(", ")}` : ""}`,
  }))

  const homepagePosts = [...allPublishedPosts.filter(isAllowedOnHome), ...tuitionNewsPosts]
  const heroSection = settings.homeSections.sections.find((section) => section.key === "hero")

  return (
    <>
      <TopBar />
      <AdSlot slot="home_top" prefetchedAds={adBanners} />
      <SiteHeader />
      <NewsTicker />
      <main>
        <section className="sr-only" aria-label="পরিচিতি">
          <h1>
            {settings.branding.orgNameEn} | {settings.branding.orgNameBn}
          </h1>
          <p>{settings.footer.descriptionBn}</p>
        </section>

        <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-2.5 pb-1">
          <Link
            href="/tuition"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--theme-brand)]/35 bg-[var(--theme-brand-soft)] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[var(--theme-brand)] shadow-2xs hover:bg-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,white)] transition-all"
          >
            <GraduationCap className="size-4 shrink-0" />
            <span>টিউটর ও টিউশন</span>
            <span className="rounded-full bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] px-2 py-0.5 text-[10px] font-bold">
              খুঁজুন / পোস্ট করুন →
            </span>
          </Link>
        </div>

        {heroSection?.visible && <HeroCarousel key={heroSection.key} />}
        <KalbelaHomeSections
          settings={settings}
          posts={homepagePosts}
          popularPosts={popularPosts.filter(isAllowedOnHome)}
          categories={categories}
          notices={notices}
          faculties={faculties}
          stories={stories}
          reels={reels}
          adBanners={adBanners}
          limits={limits}
          officialPosts={officialPosts}
          officialPresets={officialPresets}
        />
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
