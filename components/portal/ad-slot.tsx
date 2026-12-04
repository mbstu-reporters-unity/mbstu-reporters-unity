import { getAdBanners, type AdBannerItem, type AdBannerSlot } from "@/lib/ads"
import { AdBannerCard } from "./ad-banner-card"

function getLinkTarget(link: string): { href: string; external: boolean } | null {
  const value = link.trim()
  if (/^https?:\/\/\S+$/i.test(value)) return { href: value, external: true }
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return { href: value, external: false }
  }
  return null
}

function isValidImageUrl(url: string): boolean {
  const value = url.trim()
  if (/^https?:\/\/\S+$/i.test(value)) return true
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return true
  return false
}

export async function AdSlot({
  slot,
  prefetchedAds,
}: {
  slot: AdBannerSlot
  prefetchedAds?: AdBannerItem[]
}) {
  const ads = prefetchedAds ?? (await getAdBanners())
  const visibleAds = ads.filter(
    (ad) => ad.slot === slot && ad.is_active && isValidImageUrl(ad.image_url)
  )
  const banners = visibleAds.flatMap((ad) => {
    const target = getLinkTarget(ad.link_url)
    return target ? [{ ad, ...target }] : []
  })

  if (!banners.length) return null

  return (
    <div
      className={
        slot === "home_top"
          ? "mx-auto my-2 max-w-7xl border-y border-[var(--theme-card-border)] px-3 py-2 sm:px-4"
          : slot === "post_top"
            ? "mx-auto mb-4 mt-2 max-w-7xl border-y border-[var(--theme-card-border)] px-3 py-2 sm:px-4"
            : "mx-auto my-3 max-w-4xl px-3 sm:px-4"
      }
      aria-label="বিজ্ঞাপন"
    >
      {banners.map(({ ad, href, external }) => (
        <AdBannerCard
          key={ad.id}
          title={ad.title}
          imageUrl={ad.image_url}
          href={href}
          external={external}
        />
      ))}
    </div>
  )
}
