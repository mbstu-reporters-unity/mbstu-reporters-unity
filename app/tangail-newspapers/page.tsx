import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { SiteHeader } from '@/components/portal/site-header'
import { TangailNewspapersApp } from '@/components/newspapers/tangail-newspapers-app'

export const metadata: Metadata = {
  title: "টাঙ্গাইল লোকাল নিউজপেপার | MBSTU Reporters' Unity",
  description:
    'টাঙ্গাইল জেলা থেকে ঘোষণাপত্রপ্রাপ্ত ১১টি দৈনিক, ১৬টি সাপ্তাহিক ও ২টি পাক্ষিক/মাসিক পত্রিকার সম্পূর্ণ তালিকা, সম্পাদক ও যোগাযোগের তথ্য।',
}

export default function TangailNewspapersPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center text-sm font-bold">
              টাঙ্গাইল লোকাল নিউজপেপার লোড হচ্ছে...
            </div>
          }
        >
          <TangailNewspapersApp />
        </Suspense>
      </main>
    </>
  )
}
