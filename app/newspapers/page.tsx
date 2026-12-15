import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { SiteHeader } from '@/components/portal/site-header'
import { AllNewspapersApp } from '@/components/newspapers/all-newspapers-app'

export const metadata: Metadata = {
  title: "সকল নিউজপেপার | MBSTU Reporters' Unity",
  description:
    'বাংলাদেশ ও বিশ্বের সকল জনপ্রিয় বাংলা, ইংরেজি, আঞ্চলিক সংবাদপত্র, টিভি চ্যানেল ও চাকরির সাইট এক জায়গায়।',
}

export default function NewspapersPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center text-sm font-bold">
              সকল নিউজপেপার লোড হচ্ছে...
            </div>
          }
        >
          <AllNewspapersApp />
        </Suspense>
      </main>
    </>
  )
}
