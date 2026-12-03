import type { Metadata } from 'next'
import { ShieldAlert } from 'lucide-react'
import { getEmergencyServices } from '@/lib/emergency'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { EmergencyDirectory } from '@/components/portal/emergency-directory'
import { Tx } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'জরুরি সেবা | মাভাবিপ্রবি',
  description:
    'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের জরুরি অ্যাম্বুলেন্স সেবা, মেডিকেল সেন্টার, ICT Cell, প্রক্টর অফিস ও ফায়ার সার্ভিস হটলাইন।',
}

export default async function EmergencyPage() {
  const services = await getEmergencyServices()

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 space-y-6">
          <BackNavigation
            items={[{ label: <Tx bn="জরুরি সেবা" en="Emergency Services" /> }]}
          />

          <div className="hero-daylight-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-950 via-slate-950 to-indigo-950 text-white p-6 sm:p-10 shadow-2xl border border-white/20 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow">
              <ShieldAlert className="size-3.5" />
              <span>
                <Tx bn="২৪/৭ জরুরি হটলাইন ও সেবা" en="24/7 Emergency Hotlines & Services" />
              </span>
            </span>

            <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight drop-shadow-md">
              <Tx bn="জরুরি সেবা ও হটলাইন" en="Emergency Services & Hotlines" />
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
              <Tx
                bn="বিশ্ববিদ্যালয়ের অ্যাম্বুলেন্স, মেডিকেল সেন্টার, ICT Cell, প্রক্টর অফিস, ফায়ার সার্ভিসসহ যেকোনো জরুরি প্রয়োজনে সরাসরি কল, ইমেইল বা ওয়েবসাইটে যোগাযোগ করুন।"
                en="Contact MBSTU Ambulance, Medical Centre, ICT Cell, Proctor Office, Fire Service, and other essential emergency desks directly."
              />
            </p>
          </div>

          <EmergencyDirectory initialServices={services} />

          <div className="pt-4 border-t border-[var(--theme-card-border)]">
            <BackNavigation fallbackHref="/" />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
