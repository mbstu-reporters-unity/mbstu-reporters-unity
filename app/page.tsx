import { connection } from "next/server"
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
import { getLimits, getTopPopularPosts, getVisiblePosts } from "@/lib/sb"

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
  ])
  const allPublishedPosts = postRows.filter((post) => !post.hidden)
  const visibleCategoryNames = new Set(categories)
  const isAllowedOnHome = (post: (typeof allPublishedPosts)[number]) =>
    Boolean(post.official_post_id) ||
    post.category === "দাপ্তরিক পোস্ট" ||
    !post.category ||
    visibleCategoryNames.has(post.category)

  const homepagePosts = allPublishedPosts.filter(isAllowedOnHome)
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
