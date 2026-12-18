import type { Metadata } from 'next'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { TuitionDirectoryApp } from '@/components/portal/tuition-directory-app'
import { getApprovedTuitionPosts, getApprovedTutors } from '@/lib/tuition'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'টিউটর ও টিউশন | MBSTU Reporters\' Unity',
  description:
    'মাভাবিপ্রবি শিক্ষার্থীদের টিউটর তালিকা ও টিউশন বোর্ড — বিভাগ, সেশন, ক্লাস এবং সাবজেক্ট অনুযায়ী টিউটর খুঁজুন বা স্টুডেন্ট অ্যাকাউন্ট দিয়ে পোস্ট করুন।',
}

type SearchParamsInput = Record<string, string | string[] | undefined>

function readParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return (val[0] || '').trim()
  return (val || '').trim()
}

export default async function TuitionPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParamsInput> | SearchParamsInput
}) {
  const sp = searchParams ? await Promise.resolve(searchParams) : {}
  const viewParam = readParam(sp.view)
  const jobParam = readParam(sp.job) || null
  const tutorParam = readParam(sp.tutor) || null
  const mbstuParam = readParam(sp.mbstu) === '1'

  const validViews = new Set(['home', 'tutors', 'jobs', 'request', 'account'])
  const initialView = (
    validViews.has(viewParam)
      ? viewParam
      : jobParam
        ? 'jobs'
        : tutorParam || mbstuParam
          ? 'tutors'
          : 'home'
  ) as 'home' | 'tutors' | 'jobs' | 'request' | 'account'

  const [tutors, posts] = await Promise.all([
    getApprovedTutors(),
    getApprovedTuitionPosts(),
  ])

  return (
    <>
      <TopBar />
      <SiteHeader />
      <TuitionDirectoryApp
        initialTutors={tutors}
        initialPosts={posts}
        initialView={initialView}
        initialJobId={jobParam}
        initialTutorId={tutorParam}
        initialMbstuOnly={mbstuParam}
      />
      <SiteFooter />
      <BackToTop />
    </>
  )
}
