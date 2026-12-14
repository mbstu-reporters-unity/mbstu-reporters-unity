import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { SiteHeader } from '@/components/portal/site-header'
import { DigitalCalendarApp } from '@/components/calendar/digital-calendar-app'

export const metadata: Metadata = {
  title: "ডিজিটাল ক্যালেন্ডার ও নামাজের সময়সূচি | MBSTU Reporters' Unity",
  description:
    'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ডিজিটাল ক্যালেন্ডার, বাংলা ও হিজরি তারিখ, ৬৪ জেলার নামাজের চিরস্থায়ী সময়সূচি, রমজান ক্যালেন্ডার, কিবলা কম্পাস ও তাসবিহ।',
}

export default function CalendarPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center bg-[#062218] text-sm font-bold text-emerald-200">
              ডিজিটাল ক্যালেন্ডার লোড হচ্ছে...
            </div>
          }
        >
          <DigitalCalendarApp />
        </Suspense>
      </main>
    </>
  )
}
