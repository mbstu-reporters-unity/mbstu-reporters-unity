import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Noto_Sans_Bengali, Noto_Serif_Bengali } from 'next/font/google'
import './globals.css'
import { LangProvider } from '@/lib/i18n'
import { SiteSettingsProvider } from '@/components/portal/site-settings-context'
import { WaveCurtainSplash } from '@/components/portal/wave-curtain-splash'
import { OfflinePwaManager } from '@/components/portal/offline-pwa-manager'
import { ScrollPositionRestoration } from '@/components/portal/scroll-position-restoration'

const notoSans = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
  display: 'swap',
})

const notoSerif = Noto_Serif_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['600', '700', '800'],
  variable: '--font-noto-serif',
  display: 'swap',
})

const siteUrl = 'https://mbsturu.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  verification: {
    google: 'bgEmoniEQzftOcdJ0oOMdhpsUKg6Fv5NDbWBYs1YYAU',
  },
  title: "MBSTU Reporters' Unity | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি",
  description:
    "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি (MBSTURU)-এর অফিসিয়াল পোর্টাল: ক্যাম্পাস সংবাদ, ডিজিটাল নোটিশ বোর্ড, ক্লাব আপডেট ও শিক্ষার্থীদের লেখা। Official portal of MBSTU Reporters' Unity, Santosh, Tangail.",
  keywords: [
    "MBSTU Reporters' Unity",
    'MBSTURU',
    'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
    'MBSTU News',
    'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়',
    'Mawlana Bhashani Science and Technology University',
  ],
  applicationName: 'MBSTURU',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  appleWebApp: {
    capable: true,
    title: 'MBSTURU',
    statusBarStyle: 'black-translucent',
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    siteName: "MBSTU Reporters' Unity (MBSTURU)",
    title: "MBSTU Reporters' Unity | মাভাবিপ্রবি রিপোর্টার্স ইউনিটি",
    description:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি (MBSTURU)-এর অফিসিয়াল ক্যাম্পাস সংবাদ, নোটিশ ও কমিউনিটি পোর্টাল।",
    url: siteUrl,
    type: 'website',
    locale: 'bn_BD',
    images: [{ url: `${siteUrl}/logo.png`, alt: "MBSTU Reporters' Unity" }],
  },
}

export const viewport: Viewport = {
  themeColor: '#c8102e',
  width: 'device-width',
  initialScale: 1,
}

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: "MBSTU Reporters' Unity (MBSTURU)",
  alternateName: [
    'MBSTURU',
    "MBSTU Reporters' Unity",
    "Mawlana Bhashani Science and Technology University Reporters' Unity",
    'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
    'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি',
  ],
  url: `${siteUrl}/`,
  inLanguage: ['bn', 'en'],
}

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: "MBSTU Reporters' Unity",
  alternateName: [
    'MBSTURU',
    "Mawlana Bhashani Science and Technology University Reporters' Unity",
    'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
    'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি',
  ],
  description:
    "Official organization of campus journalists at Mawlana Bhashani Science and Technology University (MBSTU), Santosh, Tangail.",
  url: `${siteUrl}/`,
  logo: `${siteUrl}/logo.png`,
  foundingDate: '2026',
  sameAs: [
    'https://www.facebook.com/share/19jdL8Wtk5/',
    'https://youtube.com/@mbstureportersunity?si=Dwz5c6v-J500O_TU',
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Santosh',
    addressRegion: 'Tangail',
    addressCountry: 'BD',
  },
}

const themeScript = `(function(){try{var ok=['ocean-glass','sunset-peach','pure-frost','midnight-neon','daylight-light'];var t=localStorage.getItem('mbstu_theme');if(!t||ok.indexOf(t)<0){t='daylight-light';}document.documentElement.setAttribute('data-theme',t);var l=localStorage.getItem('mbstu_lang');if(l==='en'||l==='bn'){document.documentElement.lang=l;}var fs=localStorage.getItem('mbstu_font_scale');if(fs){document.documentElement.style.fontSize=fs;}}catch(e){}})();`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="bn" suppressHydrationWarning className={`${notoSans.variable} ${notoSerif.variable}`}>
      <head>
        <link rel="preconnect" href="https://pdualebabnvkoaqaqcut.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://pdualebabnvkoaqaqcut.supabase.co" />
        <script
          id="theme-init"
          type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="antialiased font-sans font-normal selection:bg-brand/20 selection:text-brand">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <LangProvider>
          <SiteSettingsProvider>
            <WaveCurtainSplash />
            {children}
            <OfflinePwaManager />
            <ScrollPositionRestoration />
          </SiteSettingsProvider>
        </LangProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
