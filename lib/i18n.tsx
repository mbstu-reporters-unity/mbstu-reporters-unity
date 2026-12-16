'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'bn' | 'en'
const KEY = 'mbstu_lang'

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: 'bn',
  setLang: () => {},
})

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('bn')

  // সেভ করা ভাষা পড়া (প্রথম রেন্ডার সার্ভারের সাথে মেলাতে বাংলা দিয়ে শুরু)
  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY)
      if (s === 'en' || s === 'bn') setLangState(s)
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {}
  }, [])

  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>
}

export function useLang() {
  const { lang, setLang } = useContext(Ctx)
  /** pick(বাংলা, English) — বর্তমান ভাষার লেখাটি ফেরত দেয় */
  const pick = useCallback((bn: string, en: string) => (lang === 'bn' ? bn : en), [lang])
  return { lang, setLang, pick }
}

/** <Tx bn="..." en="..." /> — দুই ভাষার লেখা থেকে বর্তমানটি দেখায় */
export function Tx({ bn, en }: { bn: ReactNode; en: ReactNode }) {
  const { lang } = useLang()
  return <>{lang === 'bn' ? bn : en}</>
}

/* ---------- স্বয়ংক্রিয় অনুবাদ (সেকশনের শিরোনাম ও ক্যাটাগরির জন্য) ---------- */

function norm(s: string): string {
  return s.trim().normalize('NFC')
}

// [বাংলা, English] জোড়া। এখানে নতুন জোড়া যোগ করলেই Tr ও translate সেটা অনুবাদ করবে।
const PAIRS: [string, string][] = [
  ['নেতৃত্বের বার্তা', 'Leadership Messages'],
  [
    'মাভাবিপ্রবি রিপোর্টার্স ইউনিটির নেতৃত্বের বার্তা — নির্ভীক, নিরপেক্ষ ও তথ্যনির্ভর ক্যাম্পাস সাংবাদিকতায় অঙ্গীকারবদ্ধ।',
    "Messages from the leadership of MBSTU Reporters' Unity — committed to fearless, fair and factual campus journalism.",
  ],
  ['ডিজিটাল নোটিশ বোর্ড', 'Notice Board'],
  [
    'বিশ্ববিদ্যালয়, হল, বিভাগ ও মাভাবিপ্রবি রিপোর্টার্স ইউনিটির সর্বশেষ নোটিশ।',
    "Latest notices from the university, halls, departments and MBSTU Reporters' Unity.",
  ],
  ['ক্লাব নিউজ কর্নার', 'Club News'],
  [
    'মাভাবিপ্রবির ১০টি ক্যাম্পাস ক্লাব ও সংগঠনের সর্বশেষ কার্যক্রম।',
    'Latest activities from the 10 campus clubs and organisations of MBSTU.',
  ],
  ['ক্যাম্পাস সংবাদ', 'Campus News'],
  ['মাভাবিপ্রবির সর্বত্র থেকে যাচাইকৃত প্রতিবেদন।', 'Verified reports from across MBSTU.'],
  ['স্টুডেন্ট কর্নার', 'Student Contributions'],
  [
    'মতামত, সৃজনশীল লেখা, গবেষণার আলোচিত অর্জন ও সাফল্য — মাভাবিপ্রবির শিক্ষার্থীদের লেখা।',
    'Opinions, creative writing, research highlights and achievements — written by MBSTU students.',
  ],
  ['ক্লাব', 'Clubs'],
  ['সংবাদ', 'News'],

  // সংবাদের সকল ক্যাটাগরি
  ['ক্যাম্পাস ও শিক্ষাঙ্গন', 'Campus & Education'],
  ['ক্যাম্পাস ও শিক্ষাজীবন', 'Campus & Academic Life'],
  ['ক্যাম্পাস ক্লাব', 'Campus Clubs'],
  ['দাপ্তরিক পোস্ট', 'Official Post'],
  ['একাডেমিক', 'Academic'],
  ['গবেষণা', 'Research'],
  ['খেলাধুলা', 'Sports'],
  ['সংস্কৃতি', 'Culture'],
  ['পরিবেশ', 'Environment'],
  ['প্রশাসন', 'Administration'],
  ['শিক্ষার্থীদের সমস্যা', 'Student Issues'],
  ['চাকরি', 'Jobs & Careers'],
  ['অনুসন্ধানী প্রতিবেদন', 'Investigative Reports'],
  ['বিচার', 'Law & Judiciary'],
  ['ফিচার', 'Feature'],
  ['বিশ্লেষণ', 'Analysis'],
  ['সাক্ষাৎকার', 'Interview'],
  ['ফ্যাক্ট-চেক', 'Fact-Check'],
  ['সম্পাদকীয় ও মতামত', 'Editorial & Opinion'],
  ['শিক্ষা', 'Education'],
  ['জাতীয়', 'National'],
  ['সারাদেশ', 'Across Bangladesh'],
  ['রাজনীতি', 'Politics'],
  ['বিনোদন', 'Entertainment'],
  ['অর্থনীতি', 'Economy'],
  ['লাইফস্টাইল', 'Lifestyle'],
  ['বিশেষ সংবাদ', 'Special Reports'],
  ['আন্তর্জাতিক ও বিশ্ব সংবাদ', 'International & World'],
  ['আজকের নামাজ,সেহরি ও ইফতার', "Today's Prayer, Sehri & Iftar"],
  ['আজকের নামাজ, সেহরি ও ইফতার', "Today's Prayer, Sehri & Iftar"],
  ['ইসলাম ও জীবন', 'Islam & Life'],
  ['বিজ্ঞান ও প্রযুক্তি', 'Science & Technology'],
  ['পরিবহন', 'Transport'],
  ['সোশ্যাল মিডিয়া', 'Social Media'],
  ['উচ্চ শিক্ষা ও স্কলারশিপ', 'Higher Education & Scholarships'],
  ['প্রথম ও শেষ পাতা', 'First & Last Page'],
  ['শিক্ষার্থী কর্নার', 'Student Corner'],

  // বিশ্ববিদ্যালয় প্রশাসন ক্যাটাগরি
  ['শীর্ষ প্রশাসন ও নীতি নির্ধারণী পদ', 'Top Administration & Policy Positions'],
  ['প্রশাসনিক দপ্তরসমূহ', 'Administrative Offices'],
  ['বিশেষায়িত কেন্দ্র ও সেল', 'Specialized Centers & Cells'],
  ['একাডেমিক ও অন্যান্য প্রশাসন', 'Academic & Other Administration'],

  // প্রকাশনা ও ই-পেপার ফিল্টার
  ['ম্যাগাজিন', 'Magazine'],
  ['বুলেটিন', 'Bulletin'],
  ['জার্নাল', 'Journal'],
  ['ই-বুক', 'E-Book'],
  ['বার্ষিক প্রতিবেদন', 'Annual Report'],
  ['সাময়িকী', 'Periodical'],
]

const TO_EN = new Map(PAIRS.map(([bn, en]) => [norm(bn), en]))
const TO_BN = new Map(PAIRS.map(([bn, en]) => [norm(en), norm(bn)]))

// ছোট লেবেল (eyebrow): ইংরেজিতে যেমন আছে তেমনই, বাংলায় আলাদা ছোট রূপ
const EYEBROW_BN: Record<string, string> = {
  'Leadership & At a Glance': 'নেতৃত্ব ও এক নজরে',
  'Digital Notice Board': 'নোটিশ বোর্ড',
  'Club News Corner': 'ক্লাব সংবাদ',
  'Campus News': 'ক্যাম্পাস সংবাদ',
  'Student Corner': 'শিক্ষার্থী বিভাগ',
  News: 'সংবাদ',
}

export function translate(text: string, lang: Lang): string {
  const k = norm(text)
  if (lang === 'en') {
    const m = k.match(/^(.+) বিভাগের সর্বশেষ সংবাদ$/)
    if (m) return `Latest news in ${TO_EN.get(norm(m[1])) ?? m[1]}`
    return TO_EN.get(k) ?? text
  }
  const m = k.match(/^Latest news in (.+)$/)
  if (m) return `${TO_BN.get(norm(m[1])) ?? m[1]} বিভাগের সর্বশেষ সংবাদ`
  return TO_BN.get(k) ?? text
}

/** <Tr text="..." /> — জানা লেখা হলে অনুবাদ করে, না জানলে যেমন আছে তেমন রাখে */
export function Tr({ text, eyebrow = false }: { text: string; eyebrow?: boolean }) {
  const { lang } = useLang()
  if (eyebrow) return <>{lang === 'bn' ? EYEBROW_BN[text] ?? text : text}</>
  return <>{translate(text, lang)}</>
}
