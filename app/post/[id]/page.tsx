import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ChevronRight,
  Clock,
  ExternalLink,
  PenLine,
  Tag,
  User,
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
import { UniversalMediaEmbed } from '@/components/portal/universal-media-embed'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { PostViewTracker } from '@/components/portal/post-view-tracker'

export const revalidate = 60

const BASE = 'https://mbsturu.vercel.app'
const loadPost = cache(getPost)

function formatBanglaDateTime(val?: string | null): string {
  if (!val) return ''
  const d = new Date(val)
  if (!isNaN(d.getTime())) {
    const date = d.toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Dhaka',
    })
    const timeParts = new Intl.DateTimeFormat('bn-BD', {
      hour: 'numeric',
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
    if (paragraphs.length > 1 && !remainder && !hasNestedBlocks) return paragraphs
    return [body]
  }

  if (/<[^>]+>/.test(body)) return [body]
  const paragraphs = body.split(/\n\s*\n/)
  return paragraphs.length > 1 ? paragraphs.filter((paragraph) => paragraph.trim()) : [body]
}

function plainText(value?: string | null): string {
  return (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function estimateReadMinutes(text?: string | null): number {
  if (!text) return 1
  const clean = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const words = clean ? clean.split(' ').length : 0
  return Math.max(1, Math.ceil(words / 160))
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
      siteName: "MBSTU Reporters' Unity",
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

  const [comments, rows, relatedPosts, adBanners] = await Promise.all([
    getApprovedComments(id),
    getImagesMeta('post', id),
    getRelatedPosts(id, post.category),
    getAdBanners(),
  ])
  const layout = rows.length > 0 ? await getLayout('post', id) : 'grid'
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
  const readMins = estimateReadMinutes(`${post.title || ''} ${post.heading || ''} ${post.body || ''}`)
  const updatedAt =
    post.updated_at &&
    new Date(post.updated_at).getTime() > new Date(post.created_at).getTime()
      ? post.updated_at
      : null
  const subheading =
    post.heading?.trim() && post.heading.trim() !== post.title.trim() ? post.heading.trim() : null
  const safeExternalLink =
    post.link_url && /^https?:\/\//i.test(post.link_url.trim()) ? post.link_url.trim() : null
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
      <main className="min-h-screen px-0 py-4 pb-20 sm:py-8" style={{ color: 'var(--theme-text-body)' }}>
        <PostViewTracker postId={id} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />

        <article
          className="mx-auto max-w-4xl space-y-5 rounded-none px-4 py-4 sm:space-y-6 sm:px-7 sm:py-7 md:rounded-2xl md:border"
          style={{
            backgroundColor: 'var(--theme-card-bg)',
            borderColor: 'var(--theme-card-border)',
            boxShadow: 'var(--theme-card-shadow)',
          }}
        >
          {/* কালবেলা স্টাইল ব্রেডক্রাম্ব */}
          <nav aria-label="ব্রেডক্রাম্ব" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 pb-1">
            <Link
              href="/"
              className="font-bold text-[var(--theme-brand)] hover:underline"
            >
              প্রচ্ছদ
            </Link>
            <ChevronRight className="size-3.5 opacity-60" aria-hidden="true" />
            <Link
              href={pageInfo ? `/p/${pageInfo.slug}` : `/category/${encodeURIComponent(category)}`}
              className="font-bold text-[var(--theme-brand)] hover:underline"
            >
              {pageInfo?.name || category}
            </Link>
          </nav>

          {/* শিরোনাম ও উপশিরোনাম */}
          <header className="space-y-3">
            <h1 className="font-serif text-2xl font-bold leading-tight text-[var(--theme-text-title)] sm:text-3xl md:text-4xl">
              {post.title}
            </h1>
            {subheading && (
              <p className="font-serif text-base italic leading-relaxed text-[var(--theme-text-body)] sm:text-lg">
                {subheading}
              </p>
            )}

            {/* কালবেলা স্টাইল মেটা সারি (প্রতিবেদক, প্রকাশ ও আপডেটের সময়) */}
            <div className="space-y-1.5 border-t border-[var(--theme-card-border)] pt-3 text-xs text-[var(--theme-text-body)]">
              <div className="flex items-center gap-1.5 font-bold text-[var(--theme-text-title)]">
                <User className="size-3.5 text-[#c8102e]" aria-hidden="true" />
                <span>{author}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
                <span>প্রকাশ : {formatBanglaDateTime(post.created_at)}</span>
                {updatedAt && (
                  <>
                    <span>|</span>
                    <span>আপডেট : {formatBanglaDateTime(updatedAt)}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 pt-0.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-[#c8102e]">
                  <PenLine className="size-3" />
                  অনলাইন সংস্করণ
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" />
                  {readMins.toLocaleString('bn-BD')} মিনিট পাঠ
                </span>
              </div>
            </div>
          </header>

          {/* রিডার কন্ট্রোলস (শেয়ার বাটনসমূহ ও অ-/অ+ ফন্ট সাইজ অ্যাডজাস্টার) */}
          <ArticleReaderControls
            postId={id}
            title={post.title}
            imageUrl={post.image_url}
            category={category}
            author={author}
            createdAt={post.created_at}
            canonicalUrl={`${BASE}/post/${id}`}
          >
            <div className="space-y-5">
              {/* ১. মূল ফিচার ছবি ও ক্যাপশন */}
              {items.length === 1 && (
                <KalbelaPostImage
                  src={items[0].url}
                  alt={items[0].caption || post.title}
                  className="aspect-video max-h-[500px] w-full rounded-xl overflow-hidden"
                  caption={items[0].caption || 'ছবি : সংগৃহীত'}
                  credit={items[0].credit}
                />
              )}

              {items.length > 1 && (
                <figure className="overflow-hidden rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)]">
                  <RichGallery
                    items={items}
                    layout={layout}
                    postTitle={post.title}
                    postDate={post.created_at}
                    compact
                  />
                  <figcaption className="border-t border-slate-200 bg-slate-100 px-4 py-2 text-xs font-medium text-slate-600">
                    ছবি : {items[0].caption || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'}
                    {items[0].credit ? ` · ${items[0].credit}` : ''}
                  </figcaption>
                </figure>
              )}

              {/* ছবির নিচে বিজ্ঞাপন স্লট (ভিডিওর এনোভার বিজ্ঞাপনের মতো) */}
              <AdSlot slot="post_top" prefetchedAds={adBanners} />

              {/* ২. সংবাদের বডি টেক্সট এবং মাঝে মাঝে অ্যাড ও 'আরও পড়ুন' */}
              {bodyParagraphs.length > 0 && (
                <div className="space-y-4">
                  {bodyParagraphs.map((paragraph, index) => (
                    <div key={`paragraph-${index}`}>
                      <FormattedText
                        text={paragraph}
                        className="article-body-content text-[var(--theme-text-body)] leading-[1.85]"
                      />

                      {/* প্যারাগ্রাফের মাঝে 'আরও পড়ুন' এবং অ্যাড স্লট */}
                      {insertAfter > 0 && index + 1 === insertAfter && (
                        <div className="my-5 space-y-4">
                          <AdSlot slot="post_middle" prefetchedAds={adBanners} />
                          {inlineRelated && (
                            <Link
                              href={`/post/${inlineRelated.id}`}
                              className="flex items-center gap-3 overflow-hidden border-l-4 border-[#c8102e] bg-[var(--theme-brand-soft)] p-3 rounded-r-xl transition hover:opacity-90"
                            >
                              <KalbelaPostImage
                                src={inlineRelated.image_url}
                                alt={inlineRelated.title}
                                className="h-18 w-24 shrink-0 rounded-lg"
                              />
                              <span className="min-w-0">
                                <span className="mb-0.5 block text-xs font-bold text-[#c8102e]">আরও পড়ুন</span>
                                <span className="line-clamp-2 block font-serif text-sm font-bold text-[var(--theme-text-title)]">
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

              {/* কালবেলা স্টাইল সবুজ হোয়াটসঅ্যাপ চ্যানেল ফলো বাটন (ভিডিওর 01:05 ও 01:16 ফ্রেমের মতো) */}
              <div className="pt-2">
                <a
                  href="https://whatsapp.com/channel/0029Va..."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#25d366] hover:bg-[#20ba59] text-white py-3 px-4 font-bold text-sm sm:text-base shadow-sm transition active:scale-[0.99]"
                >
                  <MessageCircle className="size-5 fill-current" />
                  <span>মাভাবিপ্রবি রিপোর্টার্স ইউনিটি হোয়াটসঅ্যাপ চ্যানেল ফলো করুন</span>
                </a>
              </div>

              {/* অতিরিক্ত এক্সটার্নাল লিংক */}
              {safeExternalLink && (
                <a
                  href={safeExternalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] px-4 py-2.5 text-sm font-bold text-[var(--theme-brand)] transition hover:bg-[var(--theme-brand)] hover:text-white"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span>সংযুক্ত মূল সূত্র / ওয়েবসাইট দেখুন</span>
                </a>
              )}

              <AdSlot slot="post_bottom" prefetchedAds={adBanners} />
            </div>
          </ArticleReaderControls>

          {/* ট্যাগ ও কমেন্টস */}
          <footer className="space-y-4 border-t border-[var(--theme-card-border)] pt-5">
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Tag className="size-4 text-[#c8102e]" />
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/search?q=${encodeURIComponent(tag.replace(/^#/, ''))}`}
                    className="rounded-full bg-[var(--theme-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--theme-text-title)] hover:opacity-80"
                  >
                    #{tag.replace(/^#/, '')}
                  </Link>
                ))}
              </div>
            )}

            <div className="article-engagement rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4">
              <ReactionBar postId={id} title={post.title} />
            </div>

            <div className="article-engagement rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-4">
              <CommentForm postId={id} initialComments={comments} />
            </div>
          </footer>
        </article>

        {/* এ সম্পর্কিত আরও খবর */}
        {remainingRelated.length > 0 && (
          <section aria-labelledby="related-posts-title" className="mx-auto mt-8 max-w-4xl px-4 sm:px-6">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--theme-card-border)] pb-2">
              <h2 id="related-posts-title" className="font-serif text-lg font-bold text-[var(--theme-text-title)] sm:text-xl">
                এ সম্পর্কিত আরও খবর
              </h2>
              <Link
                href={`/category/${encodeURIComponent(category)}`}
                className="text-xs font-bold text-[#c8102e] hover:underline"
              >
                এই বিভাগের সব খবর →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
              {remainingRelated.map((related) => (
                <Link
                  key={related.id}
                  href={`/post/${related.id}`}
                  className="glass-card group overflow-hidden rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] transition hover:border-[#c8102e]"
                >
                  <KalbelaPostImage
                    src={related.image_url}
                    alt={related.title}
                    className="aspect-[16/10] w-full"
                    fit="cover"
                  />
                  <span className="block p-2.5 sm:p-3">
                    <span className="line-clamp-2 block font-serif text-xs sm:text-sm font-bold text-[var(--theme-text-title)] group-hover:text-[#c8102e]">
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
