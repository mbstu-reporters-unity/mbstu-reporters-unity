import { SB_KEY, SB_URL } from './sb'

export type NewspaperScope = 'all' | 'tangail'

export interface NewspaperItem {
  id: string
  scope: NewspaperScope
  tab_group: string
  sub_group: string
  name_bn: string
  name_en?: string
  website_url: string
  logo_url: string
  brand_color?: string
  editor_info?: string
  address?: string
  phone?: string
  email?: string
  sort_order: number
  is_active?: boolean
  from_db?: boolean
}

export interface NewspaperUiSettings {
  all_title_bn: string
  all_subtitle_bn: string
  all_header_bg: string
  all_page_bg: string
  all_dark_bg: string
  tangail_title_bn: string
  tangail_subtitle_bn: string
  tangail_header_bg: string
  tangail_page_bg: string
}

export const DEFAULT_NEWSPAPER_UI_SETTINGS: NewspaperUiSettings = {
  all_title_bn: 'সকল নিউজপেপার',
  all_subtitle_bn: 'বাংলাদেশ ও বিশ্বের সকল জনপ্রিয় সংবাদপত্র ও মিডিয়া',
  all_header_bg: '#0b6e7d',
  all_page_bg: '#eef6f7',
  all_dark_bg: '#071a20',
  tangail_title_bn: 'টাঙ্গাইল লোকাল নিউজপেপার',
  tangail_subtitle_bn: 'টাঙ্গাইল জেলা থেকে ঘোষণাপত্রপ্রাপ্ত দৈনিক, সাপ্তাহিক ও মাসিক পত্রিকাসমূহ',
  tangail_header_bg: '#0b6e7d',
  tangail_page_bg: '#eef6f7',
}

type SeedEntry = [string, string, string, string, string] // [tab_group, sub_group, name_bn, name_en, brand_color]

const ALL_NEWSPAPER_SEEDS: SeedEntry[] = [
  // BENGALI (PDF Page 1)
  ['bengali', '', 'কালের কণ্ঠ', 'Kaler Kantho', '#b91c1c'],
  ['bengali', '', 'প্রথম আলো', 'Prothom Alo', '#dc2626'],
  ['bengali', '', 'যুগান্তর', 'Jugantor', '#1e293b'],
  ['bengali', '', 'নয়া দিগন্ত', 'Naya Diganta', '#0f766e'],
  ['bengali', '', 'বিবিসি বাংলা', 'BBC Bangla', '#991b1b'],
  ['bengali', '', 'আমার দেশ', 'Amar Desh', '#b91c1c'],
  ['bengali', '', 'বাংলাদেশ প্রতিদিন', 'Bangladesh Pratidin', '#dc2626'],
  ['bengali', '', 'মানবজমিন', 'Manab Zamin', '#be123c'],
  ['bengali', '', 'সমকাল', 'Samakal', '#1d4ed8'],
  ['bengali', '', 'কালবেলা', 'Kalbela', '#0f172a'],
  ['bengali', '', 'দৈনিক ইনকিলাব', 'Daily Inqilab', '#065f46'],
  ['bengali', '', 'দৈনিক ইত্তেফাক', 'Daily Ittefaq', '#334155'],
  ['bengali', '', 'ঢাকা টাইমস', 'Dhaka Times', '#0369a1'],
  ['bengali', '', 'আমাদের সময়', 'Amader Shomoy', '#15803d'],
  ['bengali', '', 'আজকের পত্রিকা', 'Ajker Patrika', '#b45309'],
  ['bengali', '', 'বাংলা ট্রিবিউন', 'Bangla Tribune', '#dc2626'],
  ['bengali', '', 'দ্য ডেইলি স্টার বাংলা', 'The Daily Star Bangla', '#1e3a8a'],
  ['bengali', '', 'আনন্দবাজার পত্রিকা', 'Anandabazar Patrika', '#dc2626'],
  ['bengali', '', 'ঢাকা পোস্ট', 'Dhaka Post', '#0f172a'],
  ['bengali', '', 'বাংলা নিউজ ২৪', 'Banglanews24', '#b91c1c'],
  ['bengali', '', 'বিডিনিউজ২৪', 'bdnews24.com', '#991b1b'],
  ['bengali', '', 'দৈনিক সংবাদ', 'Daily Sangbad', '#1e40af'],
  ['bengali', '', 'আরটিভি', 'RTV Online', '#0284c7'],
  ['bengali', '', 'এনটিভি', 'NTV Online', '#16a34a'],
  ['bengali', '', 'সময় টিভি', 'Somoy TV', '#b91c1c'],
  ['bengali', '', 'যমুনা টিভি', 'Jamuna TV', '#dc2626'],
  ['bengali', '', 'দৈনিক শিক্ষা', 'Dainik Shiksha', '#15803d'],
  ['bengali', '', 'আজকালের খবর', 'Ajkaler Khobor', '#b91c1c'],
  ['bengali', '', 'দৈনিক দিনকাল', 'Daily Dinkal', '#047857'],
  ['bengali', '', 'দৈনিক সংগ্রাম', 'Daily Sangram', '#0f766e'],
  ['bengali', '', 'মানবকণ্ঠ', 'Manobkantha', '#334155'],
  ['bengali', '', 'দৈনিক পূর্বকোণ', 'Dainik Purbokone', '#991b1b'],
  ['bengali', '', 'জনকণ্ঠ', 'Daily Janakantha', '#0369a1'],
  ['bengali', '', 'ঢাকা ট্রিবিউন বাংলা', 'DT Bangla', '#1e293b'],
  ['bengali', '', 'প্রবাসীর দিগন্ত', 'Probashir Diganta', '#15803d'],
  ['bengali', '', 'ডিএমপি নিউজ', 'DMP News', '#1d4ed8'],
  ['bengali', '', 'শেয়ার বিজ', 'Share Biz', '#7c3aed'],
  ['bengali', '', 'অর্থসংবাদ', 'Artho Sangbad', '#0f766e'],
  ['bengali', '', 'আমার সংবাদ', 'Amar Sangbad', '#1e293b'],
  ['bengali', '', 'ভোরের কাগজ', 'Bhorer Kagoj', '#047857'],
  ['bengali', '', 'প্রতিদিনের সংবাদ', 'Protidiner Sangbad', '#1e40af'],
  ['bengali', '', 'যায়যায়দিন', 'Jaijaidin', '#334155'],
  ['bengali', '', 'বণিক বার্তা', 'Bonik Barta', '#0f172a'],
  ['bengali', '', 'সারাবাংলা', 'Sarabangla', '#15803d'],
  ['bengali', '', 'জাগো নিউজ ২৪', 'JagoNews24', '#0e7490'],
  ['bengali', '', 'প্রিয়.কম', 'Priyo.com', '#e11d48'],
  ['bengali', '', 'দ্য ডেইলি ক্যাম্পাস', 'The Daily Campus', '#1e293b'],
  ['bengali', '', 'দৈনিক আজাদী', 'Dainik Azadi', '#b91c1c'],
  ['bengali', '', 'দৈনিক করতোয়া', 'Daily Karatoa', '#0f766e'],
  ['bengali', '', 'বাসস', 'BSS News', '#0369a1'],
  ['bengali', '', 'রাইজিংবিডি', 'risingbd.com', '#dc2626'],
  ['bengali', '', 'দেশ রূপান্তর', 'Desh Rupantor', '#1e293b'],
  ['bengali', '', 'সময়ের আলো', 'Shomoyer Alo', '#991b1b'],
  ['bengali', '', 'দেশের কণ্ঠ', 'Desher Kantha', '#047857'],
  ['bengali', '', 'বার্তা২৪', 'Barta24', '#b91c1c'],
  ['bengali', '', 'ভোরের পাতা', 'Vorer Pata', '#334155'],
  ['bengali', '', 'খোলা কাগজ', 'Khola Kagoj', '#0f766e'],
  ['bengali', '', 'স্টার নিউজ', 'Star News', '#1e40af'],
  ['bengali', '', 'ঢাকা মেইল', 'Dhaka Mail', '#be123c'],

  // ENGLISH - NATIONAL (PDF Page 2)
  ['english', 'NATIONAL', 'দ্য ডেইলি স্টার', 'The Daily Star', '#1e293b'],
  ['english', 'NATIONAL', 'ডেইলি সান', 'Daily Sun', '#dc2626'],
  ['english', 'NATIONAL', 'দ্য নিউ নেশন', 'The New Nation', '#0369a1'],
  ['english', 'NATIONAL', 'ঢাকা ট্রিবিউন', 'Dhaka Tribune', '#b91c1c'],
  ['english', 'NATIONAL', 'বাংলানিউজ২৪ (ইংরেজি)', 'banglanews24.com', '#dc2626'],
  ['english', 'NATIONAL', 'বিডিনিউজ২৪ (ইংরেজি)', 'bdnews24.com', '#991b1b'],
  ['english', 'NATIONAL', 'নিউ এজ', 'NEW AGE', '#0f172a'],
  ['english', 'NATIONAL', 'ডেইলি অবজারভার', 'Daily Observer', '#1d4ed8'],
  ['english', 'NATIONAL', 'বাংলাদেশ টুডে', 'Bangladesh Today', '#b91c1c'],
  ['english', 'NATIONAL', 'দ্য বিজনেস স্ট্যান্ডার্ড', 'The Business Standard', '#334155'],
  ['english', 'NATIONAL', 'দ্য ইন্ডিপেন্ডেন্ট', 'The Independent', '#0f766e'],
  ['english', 'NATIONAL', 'দ্য ফিন্যান্সিয়াল এক্সপ্রেস', 'Financial Express', '#1e3a8a'],
  ['english', 'NATIONAL', 'বাসস (ইংরেজি)', 'BSS', '#0284c7'],
  ['english', 'NATIONAL', 'বাংলাদেশ মনিটর', 'Bangladesh Monitor', '#ea580c'],

  // ENGLISH - INTERNATIONAL (PDF Page 2)
  ['english', 'INTERNATIONAL', 'সিএনএন', 'CNN', '#cc0000'],
  ['english', 'INTERNATIONAL', 'বিবিসি নিউজ', 'BBC NEWS', '#991b1b'],
  ['english', 'INTERNATIONAL', 'দ্য গার্ডিয়ান', 'The Guardian', '#052962'],
  ['english', 'INTERNATIONAL', 'দ্য নিউ ইয়র্ক টাইমস', 'The New York Times', '#111827'],
  ['english', 'INTERNATIONAL', 'আল জাজিরা', 'ALJAZEERA', '#b45309'],
  ['english', 'INTERNATIONAL', 'ডেইলি মেইল', 'Daily Mail', '#1d4ed8'],
  ['english', 'INTERNATIONAL', 'দ্য ওয়াশিংটন পোস্ট', 'The Washington Post', '#1e293b'],
  ['english', 'INTERNATIONAL', 'ইউএসএ টুডে', 'USA TODAY', '#0284c7'],
  ['english', 'INTERNATIONAL', 'গুগল নিউজ', 'Google News', '#2563eb'],
  ['english', 'INTERNATIONAL', 'ওয়াল স্ট্রিট জার্নাল', 'WSJ', '#0f172a'],
  ['english', 'INTERNATIONAL', 'টাইমস অব ইন্ডিয়া', 'Times of India', '#334155'],
  ['english', 'INTERNATIONAL', 'ডেইলি মিরর', 'Daily Mirror', '#dc2626'],
  ['english', 'INTERNATIONAL', 'লস অ্যাঞ্জেলেস টাইমস', 'Los Angeles Times', '#1e293b'],
  ['english', 'INTERNATIONAL', 'ফক্স নিউজ', 'FOX NEWS', '#003366'],
  ['english', 'INTERNATIONAL', 'স্কাই নিউজ', 'sky news', '#b91c1c'],
  ['english', 'INTERNATIONAL', 'ইএসপিএন ক্রিকইনফো', 'ESPNcricinfo', '#0369a1'],
  ['english', 'INTERNATIONAL', 'গোল.কম', 'GOAL', '#0f172a'],
  ['english', 'INTERNATIONAL', 'ইএসপিএন', 'ESPN', '#dc2626'],
  ['english', 'INTERNATIONAL', 'টাইম ম্যাগাজিন', 'TIME', '#b91c1c'],
  ['english', 'INTERNATIONAL', 'বিজনেস ইনসাইডার', 'Business Insider', '#0f172a'],
  ['english', 'INTERNATIONAL', 'ফিন্যান্সিয়াল টাইমস', 'Financial Times', '#9a3412'],
  ['english', 'INTERNATIONAL', 'টেকক্রাঞ্চ', 'TechCrunch', '#15803d'],
  ['english', 'INTERNATIONAL', 'জিএসএমএরিনা', 'GSMArena', '#b45309'],
  ['english', 'INTERNATIONAL', 'সিএনবিসি', 'CNBC', '#1d4ed8'],

  // LOCAL (PDF Page 3 - Division-wise)
  ['local', 'ঢাকা', 'গাজীপুর কণ্ঠ', 'Gazipur Kantho', '#15803d'],
  ['local', 'ঢাকা', 'কিশোরগঞ্জ নিউজ', 'Kishoreganj News', '#b91c1c'],
  ['local', 'ঢাকা', 'লাইভ নারায়ণগঞ্জ', 'Live Narayanganj', '#0284c7'],
  ['local', 'ঢাকা', 'নরসিংদী টাইমস', 'Narsingdi Times', '#be123c'],
  ['local', 'ঢাকা', 'আমাদের রাজবাড়ী', 'Amader Rajbari', '#047857'],
  ['local', 'ঢাকা', 'মাদারীপুর প্রতিদিন', 'Madaripur Pratidin', '#16a34a'],
  ['local', 'ঢাকা', 'টাঙ্গাইল নিউজ', 'Tangail News', '#0f766e'],
  ['local', 'ঢাকা', 'ফরিদপুর প্রতিদিন', 'Faridpur Pratidin', '#1e293b'],

  ['local', 'চট্টগ্রাম', 'দৈনিক পূর্বকোণ (চট্টগ্রাম)', 'Dainik Purbokone', '#991b1b'],
  ['local', 'চট্টগ্রাম', 'সুপ্রভাত বাংলাদেশ', 'Suprobhat Bangladesh', '#0369a1'],
  ['local', 'চট্টগ্রাম', 'ব্রাহ্মণবাড়িয়া টাইমস', 'Brahmanbaria Times', '#b91c1c'],
  ['local', 'চট্টগ্রাম', 'চাঁদপুর টাইমস', 'Chandpur Times', '#1e293b'],
  ['local', 'চট্টগ্রাম', 'লক্ষ্মীপুর ২৪', 'Lakshmipur 24', '#0e7490'],
  ['local', 'চট্টগ্রাম', 'নোয়াখালীর কথা', 'Noakhalir Kotha', '#dc2626'],

  ['local', 'রাজশাহী', 'রাজশাহী নিউজ ২৪', 'Rajshahi News 24', '#15803d'],
  ['local', 'রাজশাহী', 'বগুড়া লাইভ', 'Bogura Live', '#b91c1c'],
  ['local', 'রাজশাহী', 'সিরাজগঞ্জ কণ্ঠ', 'Sirajganj Kantha', '#0369a1'],
  ['local', 'রাজশাহী', 'পাবনা বার্তা ২৪', 'Pabna Barta 24', '#0284c7'],
  ['local', 'রাজশাহী', 'সোনালী সংবাদ', 'Sonali Sangbad', '#0f766e'],
  ['local', 'রাজশাহী', 'পদ্মা নিউজ', 'Padma News', '#dc2626'],

  ['local', 'খুলনা', 'বাগেরহাট ২৪', 'Bagerhat 24', '#16a34a'],
  ['local', 'খুলনা', 'দৈনিক মাথাভাঙ্গা', 'Daily Mathabhanga', '#b91c1c'],
  ['local', 'খুলনা', 'গ্রামের কাগজ', 'Gramer Kagoj', '#1e293b'],
  ['local', 'খুলনা', 'দৈনিক পূর্বাঞ্চল', 'Daily Purbanchal', '#0f766e'],
  ['local', 'খুলনা', 'মাগুরা নিউজ', 'Magura News', '#be123c'],
  ['local', 'খুলনা', 'ডেইলি সাতক্ষীরা', 'Daily Satkhira', '#991b1b'],

  ['local', 'বরিশাল', 'বরিশাল টাইমস', 'Barishal Times', '#15803d'],
  ['local', 'বরিশাল', 'ভোলা নিউজ', 'Bhola News', '#dc2626'],
  ['local', 'বরিশাল', 'মতবাদ', 'Motobad', '#0f172a'],
  ['local', 'বরিশাল', 'পিরোজপুর কণ্ঠ', 'Pirojpur Kantha', '#0369a1'],

  ['local', 'সিলেট', 'সিলেট এক্সপ্রেস', 'Sylhet Express', '#b91c1c'],
  ['local', 'সিলেট', 'ডেইলি সিলেট', 'Daily Sylhet', '#047857'],
  ['local', 'সিলেট', 'মৌলভীবাজার ২৪', 'Moulvibazar 24', '#dc2626'],
  ['local', 'সিলেট', 'সুনামগঞ্জের খবর', 'Sunamganjer Khobor', '#15803d'],

  ['local', 'রংপুর', 'উত্তরবাংলা', 'Uttorbangla', '#991b1b'],
  ['local', 'রংপুর', 'দিনাজপুর ২৪', 'Dinajpur 24', '#0284c7'],
  ['local', 'রংপুর', 'নীলফামারী বার্তা', 'Nilphamari Barta', '#0f766e'],
  ['local', 'রংপুর', 'কুড়িগ্রাম নিউজ', 'Kurigram News', '#1e293b'],

  ['local', 'ময়মনসিংহ', 'ময়মনসিংহ প্রতিদিন', 'Mymensingh Pratidin', '#0369a1'],
  ['local', 'ময়মনসিংহ', 'দৈনিক নেত্রকোণা', 'Dainik Netrokona', '#1e293b'],
  ['local', 'ময়মনসিংহ', 'আজকের জামালপুর', 'Ajker Jamalpur', '#be123c'],
  ['local', 'ময়মনসিংহ', 'শ্যামল বাংলা', 'Shyamol Bangla', '#15803d'],

  // OTHER (PDF Page 4)
  ['other', 'TV CHANNELS', 'চ্যানেল ২৪', 'CHANNEL 24', '#b91c1c'],
  ['other', 'TV CHANNELS', 'ইন্ডিপেন্ডেন্ট টিভি', 'INDEPENDENT', '#dc2626'],
  ['other', 'TV CHANNELS', 'চ্যানেল আই', 'CHANNEL i', '#15803d'],
  ['other', 'TV CHANNELS', 'নিউজ২৪', 'NEWS24', '#1d4ed8'],
  ['other', 'TV CHANNELS', 'বাংলাভিশন', 'BANGLAVISION', '#0f766e'],
  ['other', 'TV CHANNELS', 'ডিবিসি নিউজ', 'DBC NEWS', '#b91c1c'],
  ['other', 'TV CHANNELS', 'এটিএন বাংলা নিউজ', 'ATN NEWS', '#be123c'],
  ['other', 'TV CHANNELS', 'একুশে টিভি', 'ETV', '#0369a1'],

  ['other', 'JOB SITES', 'বাংলাসাইবার', 'BanglaCyber', '#0f172a'],
  ['other', 'JOB SITES', 'জবস বক্স', 'Jobs Box', '#1e293b'],
  ['other', 'JOB SITES', 'বিডিজবস', 'bdjobs.com', '#1d4ed8'],
  ['other', 'JOB SITES', 'অলজবস (টেলিটক)', 'alljobs by Teletalk', '#16a34a'],

  ['other', 'MAGAZINES & SHARE', 'কিশোর আলো', 'Kishor Alo', '#dc2626'],
  ['other', 'MAGAZINES & SHARE', 'আনন্দ আলো', 'Ananda Alo', '#b91c1c'],
  ['other', 'MAGAZINES & SHARE', 'দশদিক', 'Doshdik', '#be123c'],
  ['other', 'MAGAZINES & SHARE', 'কালি ও কলম', 'Kali o Kolom', '#7c2d12'],
]

export const DEFAULT_ALL_NEWSPAPERS: NewspaperItem[] = ALL_NEWSPAPER_SEEDS.map(
  ([tab_group, sub_group, name_bn, name_en, brand_color], idx) => ({
    id: `seed-all-${idx + 1}`,
    scope: 'all',
    tab_group,
    sub_group,
    name_bn,
    name_en,
    website_url: '',
    logo_url: '',
    brand_color,
    sort_order: idx + 1,
    is_active: true,
    from_db: false,
  })
)

/* ---------------- Supabase Helpers ---------------- */

export async function fetchNewspapersFromSupabase(scope?: NewspaperScope): Promise<NewspaperItem[]> {
  try {
    const scopeFilter = scope ? `&scope=eq.${scope}` : ''
    const res = await fetch(
      `${SB_URL}/rest/v1/newspapers?select=*&is_active=eq.true${scopeFilter}&order=sort_order.asc,created_at.asc`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, cache: 'no-store' }
    )
    if (!res.ok) return []
    const rows: NewspaperItem[] = await res.json()
    return Array.isArray(rows) ? rows.map((r) => ({ ...r, from_db: true })) : []
  } catch {
    return []
  }
}

export async function fetchNewspaperSettingsFromSupabase(): Promise<NewspaperUiSettings> {
  try {
    const res = await fetch(`${SB_URL}/rest/v1/newspaper_settings?select=key,value`, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
      cache: 'no-store',
    })
    if (!res.ok) return DEFAULT_NEWSPAPER_UI_SETTINGS
    const rows: Array<{ key: string; value: string }> = await res.json()
    const out: NewspaperUiSettings = { ...DEFAULT_NEWSPAPER_UI_SETTINGS }
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (r.key in out && r.value) {
          ;(out as unknown as Record<string, string>)[r.key] = r.value
        }
      }
    }
    return out
  } catch {
    return DEFAULT_NEWSPAPER_UI_SETTINGS
  }
}

export async function saveNewspaperToSupabase(
  token: string,
  payload: Omit<NewspaperItem, 'id' | 'from_db'>
): Promise<NewspaperItem> {
  const res = await fetch(`${SB_URL}/rest/v1/newspapers`, {
    method: 'POST',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'পত্রিকা সংরক্ষণ করা যায়নি')
  }
  const rows: NewspaperItem[] = await res.json()
  return { ...rows[0], from_db: true }
}

export async function updateNewspaperInSupabase(
  token: string,
  id: string,
  payload: Partial<Omit<NewspaperItem, 'id' | 'from_db'>>
): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/newspapers?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ ...payload, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'পত্রিকা আপডেট করা যায়নি')
  }
}

export async function deleteNewspaperFromSupabase(token: string, id: string): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/newspapers?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new Error('পত্রিকা মুছে ফেলা যায়নি')
  }
}

export async function saveNewspaperSettingsToSupabase(
  token: string,
  settings: NewspaperUiSettings
): Promise<void> {
  const nowIso = new Date().toISOString()
  const rows = Object.entries(settings).map(([key, value]) => ({
    key,
    value: String(value ?? ''),
    updated_at: nowIso,
  }))
  const res = await fetch(`${SB_URL}/rest/v1/newspaper_settings`, {
    method: 'POST',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'সেটিংস সেভ করা যায়নি')
  }
}
