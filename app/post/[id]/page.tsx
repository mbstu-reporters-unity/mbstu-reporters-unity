import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ChevronRight,
  ExternalLink,
  Tag,
  MessageCircle,
} from 'lucide-react'
import { ReactionBar } from '@/components/portal/reaction-bar'
import { getPost, getApprovedComments, getImagesMeta, getLayout, getRelatedPosts } from '@/lib/sb'
import { getAdBanners } from '@/lib/ads'
import { AdSlot } from '@/components/portal/ad-slot'
import { CommentForm } from '@/components/portal/comment-form'
import RichGallery from '@/components/portal/rich-gallery'
import { FormattedText } from '@/components/portal/formatted-text'
import { ArticleReaderControls } from '@/components/portal/article-reader-controls'
import { KalbelaPostImage } from '@/components/portal/kalbela-post-image'
import { OfficialPostCard } from '@/components/portal/official-post-card'
import { getOfficialPostByPostId, getOfficialPresets } from '@/lib/official-posts'
import { getSiteSettings } from '@/lib/site-settings'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { PostViewTracker } from '@/components/portal/post-view-tracker'

export const revalidate = 60

const BASE = 'https://mbsturu.me'
const loadPost = cache(getPost)

function formatBanglaDateTime(val?: string | null): string {
  if (!val) return ''
  const d = new Date(val)
  if (!isNaN(d.getTime())) {
    const dateParts = new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Dhaka',
    }).formatToParts(d)
    const day = dateParts.find((part) => part.type === 'day')?.value || ''
    const month = dateParts.find((part) => part.type === 'month')?.value || ''
    const year = dateParts.find((part) => part.type === 'year')?.value || ''
    const date = `${day} ${month} ${year}`.trim()

    const timeParts = new Intl.DateTimeFormat('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Dhaka',
    }).formatToParts(d)
    const hour = timeParts.find((part) => part.type === 'hour')?.value || ''
    const minute = timeParts.find((part) => part.type === 'minute')?.value || ''
    const rawPeriod = timeParts.find((part) => part.type === 'dayPeriod')?.value || ''
    const period = /^(am|এএম)$/i.test(rawPeriod)
      ? 'এএম'
      : /^(pm|পিএম)$/i.test(rawPeriod)
        ? 'পিএম'
        : rawPeriod
    return `${date}, ${hour}:${minute} ${period}`.trim()
  }
  return val
}

function splitBodyIntoParagraphs(body?: string | null): string[] {
  if (!body?.trim()) return []

  if (/<\/p\s*>/i.test(body)) {
    const paragraphs = body.match(/<p\b[^>]*>[\s\S]*?<\/p\s*>/gi) || []
    const remainder = body.replace(/<p\b[^>]*>[\s\S]*?<\/p\s*>/gi, '').trim()
    const hasNestedBlocks = /<(?:div|blockquote|h[1-3]|ul|ol)\b/i.test(body)
    if (paragraphs.length > 1 && !remainder && !hasNestedBlocks) {
      return paragraphs.map((p) => p.replace(/<\/?p\b[^>]*>/gi, '').trim()).filter(Boolean)
    }
  }

  if (/<(?:div|blockquote|h[1-3]|ul|ol)\b/i.test(body)) {
    return [body]
  }

  const rawLines = body
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean)

  const finalParagraphs: string[] = []

  for (const line of rawLines) {
    if (/<[^>]+>/.test(line)) {
      finalParagraphs.push(line)
      continue
    }

    const sentences = line.split(/(?<=[।?!])\s+/).filter(Boolean)

    if (sentences.length >= 4) {
      let currentChunk: string[] = []
      for (let i = 0; i < sentences.length; i++) {
        currentChunk.push(sentences[i])
        const remaining = sentences.length - 1 - i

        if (currentChunk.length === 2 && remaining === 1) {
          continue
        }

        if (currentChunk.length >= 3 || remaining === 0) {
          finalParagraphs.push(currentChunk.join(' '))
          currentChunk = []
        }
      }
      if (currentChunk.length > 0) {
        finalParagraphs.push(currentChunk.join(' '))
      }
    } else {
      finalParagraphs.push(line)
    }
  }

  return finalParagraphs.length > 0 ? finalParagraphs : [body]
}

function plainText(value?: string | null): string {
  return (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) return { title: 'সংবাদ পাওয়া যায়নি', robots: { index: false } }

  const raw = (post.summary || post.heading || post.body || '').replace(/\s+/g, ' ').trim()
  const description = raw.length > 160 ? raw.slice(0, 157) + '...' : raw
  const url = `${BASE}/post/${id}`
  const modifiedTime =
    post.updated_at &&
    new Date(post.updated_at).getTime() > new Date(post.created_at).getTime()
      ? post.updated_at
      : post.created_at

  return {
    title: `${post.title} | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি`,
    description: description || undefined,
    alternates: { canonical: url },
    robots: post.hidden ? { index: false, follow: false } : undefined,
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: description || undefined,
      siteName: 'MBSTURU',
      publishedTime: post.created_at,
      modifiedTime,
      images: post.image_url ? [{ url: post.image_url }] : undefined,
    },
  }
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await loadPost(id)
  if (!post) notFound()

  const isOfficial = Boolean(post.official_post_id) || post.category === 'দাপ্তরিক পোস্ট'

  const [comments, rows, rawLayout, relatedPosts, adBanners, officialPost, siteSettings, officialPresets] =
    await Promise.all([
      getApprovedComments(id).catch(() => []),
      getImagesMeta('post', id).catch(() => []),
      getLayout('post', id).catch(() => 'grid'),
      getRelatedPosts(id, post.category).catch(() => []),
      getAdBanners().catch(() => []),
      isOfficial ? getOfficialPostByPostId(id, post.official_post_id).catch(() => null) : Promise.resolve(null),
      isOfficial ? getSiteSettings().catch(() => undefined) : Promise.resolve(undefined),
      isOfficial ? getOfficialPresets().catch(() => undefined) : Promise.resolve(undefined),
    ])

  const layout = rows.length > 0 ? rawLayout : 'grid'
  const items =
    rows.length > 0
      ? rows.map((item) => ({
          url: item.url,
          caption: item.caption,
          credit: item.credit,
          date: post.created_at,
        }))
      : post.image_url
        ? [{ url: post.image_url, caption: null, credit: null, date: post.created_at }]
        : []

  const pageInfo = post.page || null
  const category = post.category || 'ক্যাম্পাস সংবাদ'
  const author = post.author?.trim() || 'মাভাবিপ্রবি প্রতিনিধি'
  const updatedAt =
    post.updated_at &&
    new Date(post.updated_at).getTime() > new Date(post.created_at).getTime()
      ? post.updated_at
      : null
  const subheading =
    post.heading?.trim() && post.heading.trim() !== post.title.trim() ? post.heading.trim() : null
  const safeExternalLink =
    post.link_url && /^https?:\/\//i.test(post.link_url.trim())
      ? post.link_url.trim()
      : post.link_url?.startsWith('/')
        ? post.link_url.trim()
        : null
  const bodyParagraphs = splitBodyIntoParagraphs(post.body)
  const insertAfter = bodyParagraphs.length >= 3 ? 3 : 0
  const inlineRelated = insertAfter > 0 ? relatedPosts[0] || null : null
  const remainingRelated = inlineRelated ? relatedPosts.slice(1) : relatedPosts
  const tags = Array.from(new Set([...(post.tags || []), category].map((tag) => tag.trim()).filter(Boolean)))
  const description = plainText(post.summary || post.heading || post.body).slice(0, 300)

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: description || undefined,
    image: items[0]?.url ? [items[0].url] : undefined,
    datePublished: post.created_at,
    dateModified: updatedAt || post.created_at,
    author: {
      '@type': 'Person',
      name: author,
      url: post.user_id ? `${BASE}/u/${post.user_id}` : undefined,
    },
    publisher: {
      '@type': 'Organization',
      name: "MBSTU Reporters' Unity",
      url: BASE,
      logo: { '@type': 'ImageObject', url: `${BASE}/icon.png` },
    },
    mainEntityOfPage: `${BASE}/post/${id}`,
  }).replace(/</g, '\\u003c')

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen px-0 py-3 pb-16 sm:py-6" style={{ color: 'var(--theme-text-body)' }}>
        <PostViewTracker postId={id} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />

        <article
          className="mx-auto max-w-4xl space-y-4 rounded-none px-4 py-3.5 sm:space-y-6 sm:px-6 sm:py-6 md:border"
          style={{
            backgroundColor: 'var(--theme-card-bg)',
            borderColor: 'var(--theme-card-border)',
            boxShadow: 'var(--theme-card-shadow)',
          }}
        >
          {/* ব্রেডক্রাম্ব */}
          <nav aria-label="ব্রেডক্রাম্ব" className="flex items-center gap-1.5 text-xs sm:text-sm pb-0.5">
            <Link
              href="/"
              className="font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text-title)] transition-colors"
            >
              প্রচ্ছদ
            </Link>
            <ChevronRight className="size-3.5 text-[var(--theme-text-muted)] opacity-70" aria-hidden="true" />
            <Link
              href={
                isOfficial
                  ? '/official-posts'
                  : pageInfo
                    ? `/p/${pageInfo.slug}`
                    : `/category/${encodeURIComponent(category)}`
              }
              className="font-bold text-sky-700 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-sky-300 hover:underline"
            >
              {pageInfo?.name || category}
            </Link>
          </nav>

          {/* শিরোনাম ও উপশিরোনাম */}
          <header className="space-y-3">
            <h1 className="font-serif text-[26px] sm:text-3xl md:text-4xl lg:text-[44px] font-black leading-[1.3] text-[var(--theme-text-title)] tracking-tight break-words">
              {post.title}
            </h1>
            {subheading && (
              <p className="font-sans not-italic text-[15px] sm:text-[17px] font-bold leading-[1.75] text-[var(--theme-text-body)] opacity-95 text-left break-words">
                {subheading}
              </p>
            )}

            <div
              className="space-y-2 border-t border-[var(--theme-card-border)] pt-3 text-[13.5px] sm:text-sm font-normal text-[var(--theme-text-body)]"
              style={{ fontWeight: 400, textShadow: 'none' }}
            >
              {author && (
                <div className="flex items-center gap-2 font-normal">
                  <svg
                    className="size-4 shrink-0 text-[var(--theme-text-title)]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
                  </svg>
                  <span className="font-normal">{author}</span>
                </div>
              )}
              <div className="flex items-start gap-2 font-normal">
                <svg
                  className="mt-1 size-4 shrink-0 text-[var(--theme-text-title)]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 3L21 10.5H3L12 3ZM3 13.5H21L12 21L3 13.5Z" />
                </svg>
                <span className="min-w-0 flex-1 font-normal leading-relaxed">
                  প্রকাশ : {formatBanglaDateTime(post.created_at)} | অনলাইন সংস্করণ
                  {updatedAt ? ` | আপডেট : ${formatBanglaDateTime(updatedAt)}` : ''}
                </span>
              </div>
            </div>
          </header>

          <ArticleReaderControls
            postId={id}
            title={post.title}
            imageUrl={post.image_url}
            category={category}
            author={author}
            createdAt={post.created_at}
            canonicalUrl={`${BASE}/post/${id}`}
          >
            <div className="space-y-4">
              {/* দাপ্তরিক পোস্ট হলে সম্পূর্ণ A4 প্রিভিউ ও 300 DPI ডাউনলোড কার্ড দেখানো হবে */}
              {isOfficial ? (
                officialPost ? (
                  <div className="py-1">
                    <OfficialPostCard
                      item={officialPost}
                      settings={siteSettings}
                      presets={officialPresets}
                      hideReadLink
                    />
                  </div>
                ) : items.length > 0 ? (
                  <div className="mx-auto w-full max-w-[680px]">
                    <KalbelaPostImage
                      src={items[0].url}
                      alt={items[0].caption || post.title}
                      className="aspect-[210/297] w-full bg-white border border-[var(--theme-card-border)] shadow-lg"
                      fit="contain"
                      caption={items[0].caption || 'দাপ্তরিক পোস্ট (A4)'}
                      credit={items[0].credit}
                    />
                  </div>
                ) : null
              ) : (
                <>
                  {items.length === 1 && (
                    <div className="-mx-4 sm:mx-0">
                      <KalbelaPostImage
                        src={items[0].url}
                        alt={items[0].caption || post.title}
                        className="aspect-[16/10] sm:aspect-video max-h-[520px] w-full"
                        fit="cover"
                        caption={items[0].caption || 'ছবি : সংগৃহীত'}
                        credit={items[0].credit}
                      />
                    </div>
                  )}

                  {items.length > 1 && (
                    <figure className="-mx-4 sm:mx-0 overflow-hidden bg-transparent mb-5">
                      <RichGallery
                        items={items}
                        layout={layout}
                        postTitle={post.title}
                        postDate={post.created_at}
                        compact
                      />
                      <figcaption className="pt-2.5 pb-1 text-center text-xs sm:text-sm font-normal text-[var(--theme-text-muted)] opacity-85">
                        ছবি : {items[0].caption || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'}
                        {items[0].credit ? ` · ${items[0].credit}` : ''}
                      </figcaption>
                    </figure>
                  )}
                </>
              )}

              <AdSlot slot="post_top" prefetchedAds={adBanners} />

              {bodyParagraphs.length > 0 && (
                <div className="space-y-5 sm:space-y-6 pt-1">
                  {bodyParagraphs.map((paragraph, index) => (
                    <div key={`paragraph-${index}`}>
                      <FormattedText
                        text={paragraph}
                        className="article-body-content text-[var(--theme-text-body)] leading-[1.85]"
                      />

                      {insertAfter > 0 && index + 1 === insertAfter && (
                        <div className="my-5 space-y-4">
                          <AdSlot slot="post_middle" prefetchedAds={adBanners} />
                          {inlineRelated && (
                            <Link
                              href={`/post/${inlineRelated.id}`}
                              className="flex items-center gap-3 overflow-hidden border-l-4 border-[#c8102e] bg-[var(--theme-brand-soft)] p-2.5 rounded-none transition hover:opacity-90"
                            >
                              <KalbelaPostImage
                                src={inlineRelated.image_url}
                                alt={inlineRelated.title}
                                className="h-16 w-24 shrink-0 rounded-[3px]"
                                fit="cover"
                              />
                              <span className="min-w-0">
                                <span className="block text-xs font-black text-[#c8102e]">আরও পড়ুন</span>
                                <span className="line-clamp-2 block font-sans text-[16.5px] sm:text-[18px] font-black tracking-normal leading-[1.4] text-[var(--theme-text-title)]">
                                  {inlineRelated.title}
                                </span>
                              </span>
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="my-6 rounded-none border border-emerald-600/30 bg-emerald-500/[0.08] p-3 text-center transition hover:bg-emerald-500/[0.12]">
                <a
                  href="https://whatsapp.com/channel/0029VbEwqTZ3wtbHH3hyaG2a"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-emerald-800 [html:not([data-theme='daylight-light']):not([data-theme='pure-frost'])_&]:text-emerald-300"
                >
                  <MessageCircle className="size-4.5 text-emerald-600 fill-emerald-600 shrink-0" aria-hidden="true" />
                  <span>মাভাবিপ্রবি রিপোর্টার্স ইউনিটি হোয়াটসঅ্যাপ চ্যানেল ফলো করুন</span>
                </a>
              </div>

              {safeExternalLink && (
                safeExternalLink.startsWith('/') ? (
                  <Link
                    href={safeExternalLink}
                    className="inline-flex items-center gap-1.5 rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] px-3.5 py-2 text-xs sm:text-sm font-black text-[var(--theme-brand)] hover:bg-[var(--theme-brand)] hover:text-white transition"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span>{isOfficial ? 'সকল দাপ্তরিক পোস্ট দেখুন' : 'সংযুক্ত পাতা দেখুন'}</span>
                  </Link>
                ) : (
                  <a
                    href={safeExternalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] px-3.5 py-2 text-xs sm:text-sm font-black text-[var(--theme-brand)] hover:bg-[var(--theme-brand)] hover:text-white transition"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span>সংযুক্ত মূল সূত্র / ওয়েবসাইট দেখুন</span>
                  </a>
                )
              )}

              <AdSlot slot="post_bottom" prefetchedAds={adBanners} />
            </div>
          </ArticleReaderControls>

          <footer className="space-y-4 border-t border-[var(--theme-card-border)] pt-4">
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Tag className="size-4 text-[#c8102e]" />
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/search?q=${encodeURIComponent(tag.replace(/^#/, ''))}`}
                    className="rounded-none bg-[var(--theme-brand-soft)] px-3 py-1 text-xs sm:text-sm font-bold text-[var(--theme-text-title)] hover:opacity-80"
                  >
                    #{tag.replace(/^#/, '')}
                  </Link>
                ))}
              </div>
            )}

            <div className="article-engagement rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5">
              <ReactionBar postId={id} title={post.title} />
            </div>

            <div className="article-engagement rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5">
              <CommentForm postId={id} initialComments={comments} />
            </div>
          </footer>
        </article>

        {remainingRelated.length > 0 && (
          <section aria-labelledby="related-posts-title" className="mx-auto mt-6 max-w-4xl px-2 sm:px-6">
            <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2">
              <h2 id="related-posts-title" className="font-serif text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                এ সম্পর্কিত আরও খবর
              </h2>
              <Link
                href={`/category/${encodeURIComponent(category)}`}
                className="text-xs sm:text-sm font-black text-[#c8102e] hover:underline"
              >
                এই বিভাগের সব খবর →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-4 sm:grid-cols-3">
              {remainingRelated.map((related) => (
                <Link
                  key={related.id}
                  href={`/post/${related.id}`}
                  className="group overflow-hidden bg-transparent transition"
                >
                  <KalbelaPostImage
                    src={related.image_url}
                    alt={related.title}
                    className="aspect-[4/3] w-full rounded-[3px]"
                    fit="cover"
                  />
                  <span className="block pt-2 pb-1">
                    <span className="line-clamp-2 block font-sans text-[16.5px] sm:text-[18px] font-black tracking-normal leading-[1.4] text-[var(--theme-text-title)] group-hover:text-[#c8102e]">
                      {related.title}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
