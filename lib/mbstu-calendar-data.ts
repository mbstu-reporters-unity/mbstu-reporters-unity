import { SB_KEY, SB_URL } from './sb'

export type CalendarEventType =
  | 'university_holiday'
  | 'class_holiday'
  | 'university_special'
  | 'national_day'
  | 'islamic_day'
  | 'academic_event'

export interface CalendarEventItem {
  id: string
  title_bn: string
  title_en?: string
  event_type: CalendarEventType
  start_date: string // YYYY-MM-DD
  end_date: string // YYYY-MM-DD
  class_days?: number
  office_days?: number
  is_moon_dependent?: boolean
  note_bn?: string
  note_en?: string
  year: number
  is_active?: boolean
  from_db?: boolean
}

export interface CalendarConfig {
  hijriOffset: number
  defaultDistrictId: string
  calendarLogoUrl: string
  calendarTitleBn: string
  calendarSubtitleBn: string
  sehriBufferMin: number
  showRamadanTab: boolean
  showNamazTab: boolean
  showHijriTab: boolean
  showQiblaTab: boolean
  showTasbihTab: boolean
  showTrackerTab: boolean
}

export const DEFAULT_CALENDAR_CONFIG: CalendarConfig = {
  hijriOffset: 0,
  defaultDistrictId: 'tangail',
  calendarLogoUrl: '/logo.png',
  calendarTitleBn: 'MBSTU ডিজিটাল ক্যালেন্ডার',
  calendarSubtitleBn: 'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়',
  sehriBufferMin: 3,
  showRamadanTab: true,
  showNamazTab: true,
  showHijriTab: true,
  showQiblaTab: true,
  showTasbihTab: true,
  showTrackerTab: true,
}

export const EVENT_TYPE_META: Record<
  CalendarEventType,
  { labelBn: string; badgeCls: string; dotCls: string }
> = {
  university_holiday: {
    labelBn: 'ক্লাস ও অফিস ছুটি',
    badgeCls: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    dotCls: 'bg-rose-400',
  },
  class_holiday: {
    labelBn: 'শুধু ক্লাস ছুটি',
    badgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    dotCls: 'bg-emerald-400',
  },
  university_special: {
    labelBn: 'বিশ্ববিদ্যালয় বিশেষ দিবস',
    badgeCls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    dotCls: 'bg-cyan-400',
  },
  national_day: {
    labelBn: 'জাতীয় দিবস',
    badgeCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    dotCls: 'bg-amber-400',
  },
  islamic_day: {
    labelBn: 'ধর্মীয় দিবস',
    badgeCls: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    dotCls: 'bg-teal-300',
  },
  academic_event: {
    labelBn: 'একাডেমিক ও অনুষ্ঠান',
    badgeCls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    dotCls: 'bg-indigo-400',
  },
}

// ২০২৬ সালের মাভাবিপ্রবি অফিশিয়াল ক্যালেন্ডার (আপনার প্রদত্ত ক্যালেন্ডার অনুযায়ী)
export const DEFAULT_MBSTU_2026_EVENTS: CalendarEventItem[] = [
  {
    id: 'mbstu-2026-meraj',
    title_bn: 'শব-ই-মিরাজ',
    title_en: 'Shab-e-Meraj',
    event_type: 'islamic_day',
    start_date: '2026-01-17',
    end_date: '2026-01-17',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি (চাঁদ দেখার ওপর নির্ভরশীল)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-saraswati',
    title_bn: 'শ্রী শ্রী সরস্বতী পূজা',
    title_en: 'Saraswati Puja',
    event_type: 'university_holiday',
    start_date: '2026-01-23',
    end_date: '2026-01-23',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-barat',
    title_bn: 'শব-ই-বরাআত',
    title_en: 'Shab-e-Barat',
    event_type: 'islamic_day',
    start_date: '2026-02-04',
    end_date: '2026-02-04',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি (চাঁদ দেখার ওপর নির্ভরশীল)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-21feb',
    title_bn: 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস',
    title_en: 'Shaheed Day & International Mother Language Day',
    event_type: 'national_day',
    start_date: '2026-02-21',
    end_date: '2026-02-21',
    class_days: 1,
    office_days: 1,
    note_bn: 'জাতীয় দিবস ও বিশ্ববিদ্যালয় ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-ramadan-eid-class',
    title_bn: 'মাহে রমজান, শব-ই-কদর, জুমাতুল বিদা ও ঈদ-উল-ফিতর (ক্লাস ছুটি)',
    title_en: 'Ramadan, Shab-e-Qadr, Jumatul Bida & Eid-ul-Fitr (Class)',
    event_type: 'class_holiday',
    start_date: '2026-03-12',
    end_date: '2026-03-25',
    class_days: 14,
    office_days: 12,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ছুটি ১২–২৫ মার্চ (১৪ দিন), অফিস ছুটি ১৪–২৫ মার্চ (১২ দিন)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-ramadan-eid-office',
    title_bn: 'ঈদ-উল-ফিতর ও শব-ই-কদর (অফিস ও ক্লাস ছুটি)',
    title_en: 'Eid-ul-Fitr Holiday (Office & Class)',
    event_type: 'university_holiday',
    start_date: '2026-03-14',
    end_date: '2026-03-25',
    class_days: 14,
    office_days: 12,
    is_moon_dependent: true,
    note_bn: 'অফিস ও ক্লাস ছুটি ১৪–২৫ মার্চ',
    year: 2026,
  },
  {
    id: 'mbstu-2026-26mar',
    title_bn: 'মহান স্বাধীনতা ও জাতীয় দিবস',
    title_en: 'Independence & National Day',
    event_type: 'national_day',
    start_date: '2026-03-26',
    end_date: '2026-03-26',
    class_days: 1,
    office_days: 1,
    note_bn: 'জাতীয় দিবস ও বিশ্ববিদ্যালয় ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-easter',
    title_bn: 'ইস্টার সানডে',
    title_en: 'Easter Sunday',
    event_type: 'university_holiday',
    start_date: '2026-04-05',
    end_date: '2026-04-05',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-boishakh',
    title_bn: 'বাংলা নববর্ষ (১লা বৈশাখ ১৪৩৩ বঙ্গাব্দ)',
    title_en: 'Bengali New Year (Pohela Boishakh 1433)',
    event_type: 'national_day',
    start_date: '2026-04-14',
    end_date: '2026-04-14',
    class_days: 1,
    office_days: 1,
    note_bn: 'জাতীয় দিবস ও বিশ্ববিদ্যালয় ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-mayday',
    title_bn: 'মহান মে দিবস ও বুদ্ধপূর্ণিমা (বৈশাখী পূর্ণিমা)',
    title_en: 'May Day & Buddha Purnima',
    event_type: 'national_day',
    start_date: '2026-05-01',
    end_date: '2026-05-01',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'মহান মে দিবস (১ দিন) ও বুদ্ধপূর্ণিমা (১ দিন)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-eid-adha-class',
    title_bn: 'ঈদ-উল-আযহা (ক্লাস ছুটি)',
    title_en: 'Eid-ul-Adha (Class Holiday)',
    event_type: 'class_holiday',
    start_date: '2026-05-21',
    end_date: '2026-06-05',
    class_days: 16,
    office_days: 12,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ছুটি ২১ মে–০৫ জুন (১৬ দিন), অফিস ছুটি ২৩ মে–০৩ জুন (১২ দিন)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-eid-adha-office',
    title_bn: 'ঈদ-উল-আযহা (অফিস ও ক্লাস ছুটি)',
    title_en: 'Eid-ul-Adha (Office & Class Holiday)',
    event_type: 'university_holiday',
    start_date: '2026-05-23',
    end_date: '2026-06-03',
    class_days: 16,
    office_days: 12,
    is_moon_dependent: true,
    note_bn: 'অফিস ও ক্লাস ছুটি ২৩ মে–০৩ জুন',
    year: 2026,
  },
  {
    id: 'mbstu-2026-ashura',
    title_bn: 'আশুরা (১০ মহরম)',
    title_en: 'Ashura (10 Muharram)',
    event_type: 'islamic_day',
    start_date: '2026-06-26',
    end_date: '2026-06-26',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি (চাঁদ দেখার ওপর নির্ভরশীল)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-summer',
    title_bn: 'গ্রীষ্মকালীন অবকাশ',
    title_en: 'Summer Vacation',
    event_type: 'university_holiday',
    start_date: '2026-06-27',
    end_date: '2026-07-01',
    class_days: 5,
    office_days: 5,
    note_bn: 'ক্লাস ও অফিস ছুটি ২৭ জুন–০১ জুলাই (৫ দিন)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-july-uprising',
    title_bn: 'জুলাই গণঅভ্যুত্থান দিবস',
    title_en: 'July Mass Uprising Day',
    event_type: 'national_day',
    start_date: '2026-08-05',
    end_date: '2026-08-05',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-akheri-chahar',
    title_bn: 'আখেরি চাহার সোম্বা',
    title_en: 'Akheri Chahar Shomba',
    event_type: 'islamic_day',
    start_date: '2026-08-12',
    end_date: '2026-08-12',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি (চাঁদ দেখার ওপর নির্ভরশীল)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-miladunnabi',
    title_bn: 'ঈদ-ই-মিলাদুন্নবী (সা.) — ১২ রবিউল আউয়াল',
    title_en: 'Eid-e-Miladunnabi (SM)',
    event_type: 'islamic_day',
    start_date: '2026-08-26',
    end_date: '2026-08-26',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-janmashtami',
    title_bn: 'শুভ জন্মাষ্টমী',
    title_en: 'Janmashtami',
    event_type: 'university_holiday',
    start_date: '2026-09-04',
    end_date: '2026-09-04',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-fateha',
    title_bn: 'ফাতেহা-ই-ইয়াজদাহম (১১ রবিউস সানি)',
    title_en: 'Fateha-e-Yazdaham',
    event_type: 'islamic_day',
    start_date: '2026-09-24',
    end_date: '2026-09-24',
    class_days: 1,
    office_days: 1,
    is_moon_dependent: true,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-univ-day',
    title_bn: 'মাভাবিপ্রবি বিশ্ববিদ্যালয় দিবস',
    title_en: 'MBSTU University Day',
    event_type: 'university_special',
    start_date: '2026-10-16',
    end_date: '2026-10-16',
    class_days: 1,
    office_days: 0,
    note_bn: '১৬ অক্টোবর বিশ্ববিদ্যালয় দিবস (ক্লাস ছুটি ও অনুষ্ঠান)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-durga-puja',
    title_bn: 'শ্রী শ্রী দুর্গাপূজা',
    title_en: 'Durga Puja',
    event_type: 'university_holiday',
    start_date: '2026-10-18',
    end_date: '2026-10-21',
    class_days: 4,
    office_days: 4,
    note_bn: 'ক্লাস ও অফিস ছুটি ১৮–২১ অক্টোবর (৪ দিন)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-lakshmi-puja',
    title_bn: 'শ্রী শ্রী লক্ষ্মীপূজা',
    title_en: 'Lakshmi Puja',
    event_type: 'university_holiday',
    start_date: '2026-10-25',
    end_date: '2026-10-25',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-bhashani-death',
    title_bn: 'মওলানা আবদুল হামিদ খান ভাসানীর ৫০তম মৃত্যুবার্ষিকী',
    title_en: '50th Death Anniversary of Mawlana Bhashani',
    event_type: 'university_special',
    start_date: '2026-11-17',
    end_date: '2026-11-17',
    class_days: 1,
    office_days: 1,
    note_bn: '১৭ নভেম্বর মওলানা ভাসানীর মৃত্যু দিবস উপলক্ষে ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-bhashani-birth',
    title_bn: 'মওলানা আবদুল হামিদ খান ভাসানীর জন্মদিন',
    title_en: 'Birthday of Mawlana Bhashani',
    event_type: 'university_special',
    start_date: '2026-12-12',
    end_date: '2026-12-12',
    class_days: 0,
    office_days: 0,
    note_bn: '১২ ডিসেম্বর মওলানা ভাসানীর জন্মদিন (বিশেষ স্মরণীয় দিবস)',
    year: 2026,
  },
  {
    id: 'mbstu-2026-intellectuals',
    title_bn: 'শহীদ বুদ্ধিজীবী দিবস',
    title_en: 'Martyred Intellectuals Day',
    event_type: 'national_day',
    start_date: '2026-12-14',
    end_date: '2026-12-14',
    class_days: 1,
    office_days: 1,
    note_bn: 'জাতীয় দিবস ও বিশ্ববিদ্যালয় ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-victory',
    title_bn: 'মহান বিজয় দিবস',
    title_en: 'Victory Day',
    event_type: 'national_day',
    start_date: '2026-12-16',
    end_date: '2026-12-16',
    class_days: 1,
    office_days: 1,
    note_bn: 'জাতীয় দিবস ও বিশ্ববিদ্যালয় ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-christmas',
    title_bn: 'বড়দিন (যীশু খ্রিষ্টের জন্মদিন)',
    title_en: 'Christmas Day',
    event_type: 'university_holiday',
    start_date: '2026-12-25',
    end_date: '2026-12-25',
    class_days: 1,
    office_days: 1,
    note_bn: 'ক্লাস ও অফিস ছুটি',
    year: 2026,
  },
  {
    id: 'mbstu-2026-winter',
    title_bn: 'শীতকালীন অবকাশ',
    title_en: 'Winter Vacation',
    event_type: 'university_holiday',
    start_date: '2026-12-26',
    end_date: '2026-12-30',
    class_days: 5,
    office_days: 5,
    note_bn: 'ক্লাস ও অফিস ছুটি ২৬–৩০ ডিসেম্বর (৫ দিন)',
    year: 2026,
  },
]

// ২০২৭ সালের জাতীয়, ইসলামিক ও বিশ্ববিদ্যালয় দিবস
export const DEFAULT_2027_EVENTS: CalendarEventItem[] = [
  { id: 'bd-2027-meraj', title_bn: 'শব-ই-মিরাজ (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-01-06', end_date: '2027-01-06', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-barat', title_bn: 'শব-ই-বরাআত (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-01-24', end_date: '2027-01-24', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-ramadan', title_bn: 'পবিত্র মাহে রমজান শুরু (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-02-08', end_date: '2027-02-08', is_moon_dependent: true, note_bn: 'চাঁদ দেখার ওপর ৮ বা ৯ ফেব্রুয়ারি শুরু হতে পারে', year: 2027 },
  { id: 'bd-2027-21feb', title_bn: 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', event_type: 'national_day', start_date: '2027-02-21', end_date: '2027-02-21', class_days: 1, office_days: 1, year: 2027 },
  { id: 'bd-2027-qadr', title_bn: 'শব-ই-কদর (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-03-06', end_date: '2027-03-06', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-eid-fitr', title_bn: 'ঈদ-উল-ফিতর (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-03-09', end_date: '2027-03-11', is_moon_dependent: true, class_days: 3, office_days: 3, year: 2027 },
  { id: 'bd-2027-26mar', title_bn: 'মহান স্বাধীনতা ও জাতীয় দিবস', event_type: 'national_day', start_date: '2027-03-26', end_date: '2027-03-26', class_days: 1, office_days: 1, year: 2027 },
  { id: 'bd-2027-boishakh', title_bn: 'বাংলা নববর্ষ (১লা বৈশাখ ১৪৩৪ বঙ্গাব্দ)', event_type: 'national_day', start_date: '2027-04-14', end_date: '2027-04-14', class_days: 1, office_days: 1, year: 2027 },
  { id: 'bd-2027-mayday', title_bn: 'মহান মে দিবস', event_type: 'national_day', start_date: '2027-05-01', end_date: '2027-05-01', class_days: 1, office_days: 1, year: 2027 },
  { id: 'bd-2027-eid-adha', title_bn: 'ঈদ-উল-আযহা (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-05-16', end_date: '2027-05-18', is_moon_dependent: true, class_days: 3, office_days: 3, year: 2027 },
  { id: 'bd-2027-buddha', title_bn: 'বুদ্ধপূর্ণিমা', event_type: 'university_holiday', start_date: '2027-05-19', end_date: '2027-05-19', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-ashura', title_bn: 'পবিত্র আশুরা (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-06-15', end_date: '2027-06-15', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-july', title_bn: 'জুলাই গণঅভ্যুত্থান দিবস', event_type: 'national_day', start_date: '2027-08-05', end_date: '2027-08-05', year: 2027 },
  { id: 'bd-2027-milad', title_bn: 'ঈদ-ই-মিলাদুন্নবী (সা.) (সম্ভাব্য)', event_type: 'islamic_day', start_date: '2027-08-14', end_date: '2027-08-14', is_moon_dependent: true, year: 2027 },
  { id: 'bd-2027-janmashtami', title_bn: 'শুভ জন্মাষ্টমী', event_type: 'university_holiday', start_date: '2027-08-24', end_date: '2027-08-24', year: 2027 },
  { id: 'bd-2027-durga', title_bn: 'শ্রী শ্রী দুর্গাপূজা', event_type: 'university_holiday', start_date: '2027-10-08', end_date: '2027-10-10', year: 2027 },
  { id: 'bd-2027-univ-day', title_bn: 'মাভাবিপ্রবি বিশ্ববিদ্যালয় দিবস', event_type: 'university_special', start_date: '2027-10-16', end_date: '2027-10-16', year: 2027 },
  { id: 'bd-2027-bhashani-death', title_bn: 'মওলানা ভাসানীর মৃত্যুবার্ষিকী', event_type: 'university_special', start_date: '2027-11-17', end_date: '2027-11-17', year: 2027 },
  { id: 'bd-2027-bhashani-birth', title_bn: 'মওলানা ভাসানীর জন্মদিন', event_type: 'university_special', start_date: '2027-12-12', end_date: '2027-12-12', year: 2027 },
  { id: 'bd-2027-intellectuals', title_bn: 'শহীদ বুদ্ধিজীবী দিবস', event_type: 'national_day', start_date: '2027-12-14', end_date: '2027-12-14', year: 2027 },
  { id: 'bd-2027-victory', title_bn: 'মহান বিজয় দিবস', event_type: 'national_day', start_date: '2027-12-16', end_date: '2027-12-16', year: 2027 },
  { id: 'bd-2027-christmas', title_bn: 'বড়দিন (যীশু খ্রিষ্টের জন্মদিন)', event_type: 'university_holiday', start_date: '2027-12-25', end_date: '2027-12-25', year: 2027 },
]

export function getAnnualFixedEventsForYear(year: number): CalendarEventItem[] {
  if (year === 2026) return DEFAULT_MBSTU_2026_EVENTS
  if (year === 2027) return DEFAULT_2027_EVENTS
  return [
    { id: `auto-${year}-21feb`, title_bn: 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', event_type: 'national_day', start_date: `${year}-02-21`, end_date: `${year}-02-21`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-26mar`, title_bn: 'মহান স্বাধীনতা ও জাতীয় দিবস', event_type: 'national_day', start_date: `${year}-03-26`, end_date: `${year}-03-26`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-boishakh`, title_bn: 'বাংলা নববর্ষ (১লা বৈশাখ)', event_type: 'national_day', start_date: `${year}-04-14`, end_date: `${year}-04-14`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-mayday`, title_bn: 'মহান মে দিবস', event_type: 'national_day', start_date: `${year}-05-01`, end_date: `${year}-05-01`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-july`, title_bn: 'জুলাই গণঅভ্যুত্থান দিবস', event_type: 'national_day', start_date: `${year}-08-05`, end_date: `${year}-08-05`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-univ-day`, title_bn: 'মাভাবিপ্রবি বিশ্ববিদ্যালয় দিবস', event_type: 'university_special', start_date: `${year}-10-16`, end_date: `${year}-10-16`, year },
    { id: `auto-${year}-bhashani-death`, title_bn: 'মওলানা ভাসানীর মৃত্যুবার্ষিকী', event_type: 'university_special', start_date: `${year}-11-17`, end_date: `${year}-11-17`, year },
    { id: `auto-${year}-bhashani-birth`, title_bn: 'মওলানা ভাসানীর জন্মদিন', event_type: 'university_special', start_date: `${year}-12-12`, end_date: `${year}-12-12`, year },
    { id: `auto-${year}-intellectuals`, title_bn: 'শহীদ বুদ্ধিজীবী দিবস', event_type: 'national_day', start_date: `${year}-12-14`, end_date: `${year}-12-14`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-victory`, title_bn: 'মহান বিজয় দিবস', event_type: 'national_day', start_date: `${year}-12-16`, end_date: `${year}-12-16`, class_days: 1, office_days: 1, year },
    { id: `auto-${year}-christmas`, title_bn: 'বড়দিন (যীশু খ্রিষ্টের জন্মদিন)', event_type: 'university_holiday', start_date: `${year}-12-25`, end_date: `${year}-12-25`, class_days: 1, office_days: 1, year },
  ]
}

export const DAILY_AYAHS = [
  { arabic: 'ادْعُونِي أَسْتَجِبْ لَكُمْ', bn: 'তোমরা আমাকে ডাকো, আমি তোমাদের ডাকে সাড়া দেব।', ref: 'সূরা আল-মুমিন ৪০:৬০' },
  { arabic: 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ', bn: 'নিশ্চয়ই নামাজ মানুষকে অশ্লীল ও মন্দ কাজ থেকে বিরত রাখে।', ref: 'সূরা আল-আনকাবুত ২৯:৪৫' },
  { arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', bn: 'তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করব এবং আমার কৃতজ্ঞতা প্রকাশ করো।', ref: 'সূরা আল-বাকারা ২:১৫২' },
  { arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', bn: 'নিশ্চয়ই কষ্টের সাথেই স্বস্তি রয়েছে।', ref: 'সূরা আল-ইনশিরাহ ৯৪:৬' },
]

export const DAILY_HADITHS = [
  { arabic: 'بَيْنَ الرَّجُلِ وَبَيْنَ الشِّرْكِ وَالْكُفْرِ تَرْكُ الصَّلَاةِ', bn: 'মানুষ এবং শিরক ও কুফরের মধ্যে পার্থক্য হলো নামাজ ত্যাগ করা।', ref: 'সহিহ মুসলিম' },
  { arabic: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ', bn: 'প্রত্যেক মুসলিমের ওপর জ্ঞান অন্বেষণ করা ফরজ।', ref: 'সুনানে ইবনে মাজাহ' },
  { arabic: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ', bn: 'মানুষের মধ্যে সেই ব্যক্তিই সর্বোত্তম, যে মানুষের বেশি উপকার করে।', ref: 'তাবারানি' },
  { arabic: 'مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ', bn: 'যে ব্যক্তি ঈমান ও সওয়াবের আশায় রমজানের রোজা রাখে, তার পূর্ববর্তী গুনাহ মাফ করে দেওয়া হয়।', ref: 'সহিহ বুখারি ও মুসলিম' },
]

export const RAMADAN_DUAS = [
  {
    title: 'ইফতারের দোয়া',
    arabic: 'اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ',
    bn: 'হে আল্লাহ! তোমারই জন্য রোজা রেখেছি এবং তোমারই রিযিক দিয়ে ইফতার করছি।',
    ref: 'আবু দাউদ',
  },
  {
    title: 'লাইলাতুল কদরের দোয়া',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    bn: 'হে আল্লাহ! তুমি ক্ষমাশীল, ক্ষমা করতে ভালোবাসো, অতএব আমাকে ক্ষমা করে দাও।',
    ref: 'তিরমিজি',
  },
]

/* ---------------- Supabase Calendar CRUD Helpers ---------------- */

export async function fetchCalendarEventsFromSupabase(year?: number): Promise<CalendarEventItem[]> {
  try {
    const yearFilter = year ? `&year=eq.${year}` : ''
    const res = await fetch(
      `${SB_URL}/rest/v1/calendar_events?select=*&is_active=eq.true${yearFilter}&order=start_date.asc`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, cache: 'no-store' }
    )
    if (!res.ok) return []
    const rows: CalendarEventItem[] = await res.json()
    return Array.isArray(rows) ? rows.map((r) => ({ ...r, from_db: true })) : []
  } catch {
    return []
  }
}

export async function fetchCalendarConfigFromSupabase(): Promise<CalendarConfig> {
  try {
    const res = await fetch(`${SB_URL}/rest/v1/calendar_settings?select=key,value`, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
      cache: 'no-store',
    })
    if (!res.ok) return DEFAULT_CALENDAR_CONFIG
    const rows: Array<{ key: string; value: string }> = await res.json()
    const cfg: CalendarConfig = { ...DEFAULT_CALENDAR_CONFIG }
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (r.key === 'hijri_offset') {
          const n = parseInt(r.value, 10)
          if (!Number.isNaN(n)) cfg.hijriOffset = Math.max(-2, Math.min(2, n))
        } else if (r.key === 'default_district_id' && r.value) {
          cfg.defaultDistrictId = r.value
        } else if (r.key === 'calendar_logo_url' && r.value) {
          cfg.calendarLogoUrl = r.value
        } else if (r.key === 'calendar_title_bn' && r.value) {
          cfg.calendarTitleBn = r.value
        } else if (r.key === 'calendar_subtitle_bn' && r.value) {
          cfg.calendarSubtitleBn = r.value
        } else if (r.key === 'sehri_buffer_min') {
          const n = parseInt(r.value, 10)
          if (!Number.isNaN(n)) cfg.sehriBufferMin = Math.max(0, Math.min(10, n))
        } else if (r.key === 'show_ramadan_tab') {
          cfg.showRamadanTab = r.value !== 'false'
        } else if (r.key === 'show_namaz_tab') {
          cfg.showNamazTab = r.value !== 'false'
        } else if (r.key === 'show_hijri_tab') {
          cfg.showHijriTab = r.value !== 'false'
        } else if (r.key === 'show_qibla_tab') {
          cfg.showQiblaTab = r.value !== 'false'
        } else if (r.key === 'show_tasbih_tab') {
          cfg.showTasbihTab = r.value !== 'false'
        } else if (r.key === 'show_tracker_tab') {
          cfg.showTrackerTab = r.value !== 'false'
        }
      }
    }
    return cfg
  } catch {
    return DEFAULT_CALENDAR_CONFIG
  }
}

export async function saveCalendarEventToSupabase(
  token: string,
  payload: Omit<CalendarEventItem, 'id' | 'from_db'>
): Promise<CalendarEventItem> {
  const res = await fetch(`${SB_URL}/rest/v1/calendar_events`, {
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
    throw new Error(err.message || 'ইভেন্ট সংরক্ষণ করা যায়নি')
  }
  const rows: CalendarEventItem[] = await res.json()
  return { ...rows[0], from_db: true }
}

export async function updateCalendarEventInSupabase(
  token: string,
  id: string,
  payload: Partial<Omit<CalendarEventItem, 'id' | 'from_db'>>
): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/calendar_events?id=eq.${encodeURIComponent(id)}`, {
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
    throw new Error(err.message || 'ইভেন্ট আপডেট করা যায়নি')
  }
}

export async function deleteCalendarEventFromSupabase(token: string, id: string): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/calendar_events?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new Error('ইভেন্ট মুছে ফেলা যায়নি')
  }
}

export async function saveCalendarConfigBatchToSupabase(
  token: string,
  cfg: CalendarConfig
): Promise<void> {
  const nowIso = new Date().toISOString()
  const rows = [
    { key: 'hijri_offset', value: String(cfg.hijriOffset), updated_at: nowIso },
    { key: 'default_district_id', value: cfg.defaultDistrictId, updated_at: nowIso },
    { key: 'calendar_logo_url', value: cfg.calendarLogoUrl.trim() || '/logo.png', updated_at: nowIso },
    { key: 'calendar_title_bn', value: cfg.calendarTitleBn.trim() || 'MBSTU ডিজিটাল ক্যালেন্ডার', updated_at: nowIso },
    { key: 'calendar_subtitle_bn', value: cfg.calendarSubtitleBn.trim(), updated_at: nowIso },
    { key: 'sehri_buffer_min', value: String(cfg.sehriBufferMin), updated_at: nowIso },
    { key: 'show_ramadan_tab', value: String(cfg.showRamadanTab), updated_at: nowIso },
    { key: 'show_namaz_tab', value: String(cfg.showNamazTab), updated_at: nowIso },
    { key: 'show_hijri_tab', value: String(cfg.showHijriTab), updated_at: nowIso },
    { key: 'show_qibla_tab', value: String(cfg.showQiblaTab), updated_at: nowIso },
    { key: 'show_tasbih_tab', value: String(cfg.showTasbihTab), updated_at: nowIso },
    { key: 'show_tracker_tab', value: String(cfg.showTrackerTab), updated_at: nowIso },
  ]
  const res = await fetch(`${SB_URL}/rest/v1/calendar_settings`, {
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
