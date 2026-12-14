// Automatic Gregorian, Bengali (Bangla Academy), Hijri, Prayer Times (64 BD Districts), Ramadan & Qibla Engine

export type DistrictInfo = {
  id: string
  nameBn: string
  nameEn: string
  divisionBn: string
  lat: number
  lng: number
}

export const BD_DISTRICTS: DistrictInfo[] = [
  { id: 'tangail', nameBn: 'টাঙ্গাইল (মাভাবিপ্রবি)', nameEn: 'Tangail (MBSTU)', divisionBn: 'ঢাকা বিভাগ', lat: 24.2513, lng: 89.9167 },
  { id: 'dhaka', nameBn: 'ঢাকা', nameEn: 'Dhaka', divisionBn: 'ঢাকা বিভাগ', lat: 23.8103, lng: 90.4125 },
  { id: 'gazipur', nameBn: 'গাজীপুর', nameEn: 'Gazipur', divisionBn: 'ঢাকা বিভাগ', lat: 23.9999, lng: 90.4203 },
  { id: 'narayanganj', nameBn: 'নারায়ণগঞ্জ', nameEn: 'Narayanganj', divisionBn: 'ঢাকা বিভাগ', lat: 23.6238, lng: 90.5000 },
  { id: 'narsingdi', nameBn: 'নরসিংদী', nameEn: 'Narsingdi', divisionBn: 'ঢাকা বিভাগ', lat: 23.9322, lng: 90.7154 },
  { id: 'munshiganj', nameBn: 'মুন্সীগঞ্জ', nameEn: 'Munshiganj', divisionBn: 'ঢাকা বিভাগ', lat: 23.5422, lng: 90.5305 },
  { id: 'manikganj', nameBn: 'মানিকগঞ্জ', nameEn: 'Manikganj', divisionBn: 'ঢাকা বিভাগ', lat: 23.8644, lng: 90.0047 },
  { id: 'kishoreganj', nameBn: 'কিশোরগঞ্জ', nameEn: 'Kishoreganj', divisionBn: 'ঢাকা বিভাগ', lat: 24.4449, lng: 90.7766 },
  { id: 'faridpur', nameBn: 'ফরিদপুর', nameEn: 'Faridpur', divisionBn: 'ঢাকা বিভাগ', lat: 23.6071, lng: 89.8429 },
  { id: 'gopalganj', nameBn: 'গোপালগঞ্জ', nameEn: 'Gopalganj', divisionBn: 'ঢাকা বিভাগ', lat: 23.0051, lng: 89.8266 },
  { id: 'madaripur', nameBn: 'মাদারীপুর', nameEn: 'Madaripur', divisionBn: 'ঢাকা বিভাগ', lat: 23.1641, lng: 90.1897 },
  { id: 'rajbari', nameBn: 'রাজবাড়ী', nameEn: 'Rajbari', divisionBn: 'ঢাকা বিভাগ', lat: 23.7574, lng: 89.6445 },
  { id: 'shariatpur', nameBn: 'শরীয়তপুর', nameEn: 'Shariatpur', divisionBn: 'ঢাকা বিভাগ', lat: 23.2423, lng: 90.4348 },
  { id: 'mymensingh', nameBn: 'ময়মনসিংহ', nameEn: 'Mymensingh', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.7471, lng: 90.4203 },
  { id: 'jamalpur', nameBn: 'জামালপুর', nameEn: 'Jamalpur', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.9375, lng: 89.9378 },
  { id: 'netrokona', nameBn: 'নেত্রকোণা', nameEn: 'Netrokona', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.8709, lng: 90.7279 },
  { id: 'sherpur', nameBn: 'শেরপুর', nameEn: 'Sherpur', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 25.0205, lng: 90.0153 },
  { id: 'chattogram', nameBn: 'চট্টগ্রাম', nameEn: 'Chattogram', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.3569, lng: 91.7832 },
  { id: 'coxsbazar', nameBn: 'কক্সবাজার', nameEn: 'Cox’s Bazar', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 21.4272, lng: 92.0058 },
  { id: 'cumilla', nameBn: 'কুমিল্লা', nameEn: 'Cumilla', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.4607, lng: 91.1809 },
  { id: 'brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া', nameEn: 'Brahmanbaria', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.9571, lng: 91.1119 },
  { id: 'chandpur', nameBn: 'চাঁদপুর', nameEn: 'Chandpur', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.2333, lng: 90.6713 },
  { id: 'feni', nameBn: 'ফেনী', nameEn: 'Feni', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.0159, lng: 91.3976 },
  { id: 'noakhali', nameBn: 'নোয়াখালী', nameEn: 'Noakhali', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.8696, lng: 91.0994 },
  { id: 'lakshmipur', nameBn: 'লক্ষ্মীপুর', nameEn: 'Lakshmipur', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.9425, lng: 90.8412 },
  { id: 'rangamati', nameBn: 'রাঙ্গামাটি', nameEn: 'Rangamati', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.7324, lng: 92.2985 },
  { id: 'bandarban', nameBn: 'বান্দরবান', nameEn: 'Bandarban', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.1953, lng: 92.2184 },
  { id: 'khagrachhari', nameBn: 'খাগড়াছড়ি', nameEn: 'Khagrachhari', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.1193, lng: 91.9847 },
  { id: 'rajshahi', nameBn: 'রাজশাহী', nameEn: 'Rajshahi', divisionBn: 'রাজশাহী বিভাগ', lat: 24.3745, lng: 88.6042 },
  { id: 'naogaon', nameBn: 'নওগাঁ', nameEn: 'Naogaon', divisionBn: 'রাজশাহী বিভাগ', lat: 24.7936, lng: 88.9318 },
  { id: 'natore', nameBn: 'নাটোর', nameEn: 'Natore', divisionBn: 'রাজশাহী বিভাগ', lat: 24.4206, lng: 89.0003 },
  { id: 'chapainawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ', nameEn: 'Chapainawabganj', divisionBn: 'রাজশাহী বিভাগ', lat: 24.5965, lng: 88.2775 },
  { id: 'pabna', nameBn: 'পাবনা', nameEn: 'Pabna', divisionBn: 'রাজশাহী বিভাগ', lat: 24.0063, lng: 89.2372 },
  { id: 'sirajganj', nameBn: 'সিরাজগঞ্জ', nameEn: 'Sirajganj', divisionBn: 'রাজশাহী বিভাগ', lat: 24.4534, lng: 89.7007 },
  { id: 'bogura', nameBn: 'বগুড়া', nameEn: 'Bogura', divisionBn: 'রাজশাহী বিভাগ', lat: 24.8465, lng: 89.3773 },
  { id: 'joypurhat', nameBn: 'জয়পুরহাট', nameEn: 'Joypurhat', divisionBn: 'রাজশাহী বিভাগ', lat: 25.0968, lng: 89.0227 },
  { id: 'rangpur', nameBn: 'রংপুর', nameEn: 'Rangpur', divisionBn: 'রংপুর বিভাগ', lat: 25.7439, lng: 89.2752 },
  { id: 'dinajpur', nameBn: 'দিনাজপুর', nameEn: 'Dinajpur', divisionBn: 'রংপুর বিভাগ', lat: 25.6217, lng: 88.6355 },
  { id: 'gaibandha', nameBn: 'গাইবান্ধা', nameEn: 'Gaibandha', divisionBn: 'রংপুর বিভাগ', lat: 25.3288, lng: 89.5281 },
  { id: 'kurigram', nameBn: 'কুড়িগ্রাম', nameEn: 'Kurigram', divisionBn: 'রংপুর বিভাগ', lat: 25.8054, lng: 89.6362 },
  { id: 'lalmonirhat', nameBn: 'লালমনিরহাট', nameEn: 'Lalmonirhat', divisionBn: 'রংপুর বিভাগ', lat: 25.9923, lng: 89.2847 },
  { id: 'nilphamari', nameBn: 'নীলফামারী', nameEn: 'Nilphamari', divisionBn: 'রংপুর বিভাগ', lat: 25.9318, lng: 88.8560 },
  { id: 'panchagarh', nameBn: 'পঞ্চগড়', nameEn: 'Panchagarh', divisionBn: 'রংপুর বিভাগ', lat: 26.3411, lng: 88.5542 },
  { id: 'thakurgaon', nameBn: 'ঠাকুরগাঁও', nameEn: 'Thakurgaon', divisionBn: 'রংপুর বিভাগ', lat: 26.0337, lng: 88.4617 },
  { id: 'sylhet', nameBn: 'সিলেট', nameEn: 'Sylhet', divisionBn: 'সিলেট বিভাগ', lat: 24.8949, lng: 91.8687 },
  { id: 'moulvibazar', nameBn: 'মৌলভীবাজার', nameEn: 'Moulvibazar', divisionBn: 'সিলেট বিভাগ', lat: 24.4829, lng: 91.7774 },
  { id: 'habiganj', nameBn: 'হবিগঞ্জ', nameEn: 'Habiganj', divisionBn: 'সিলেট বিভাগ', lat: 24.3749, lng: 91.4155 },
  { id: 'sunamganj', nameBn: 'সুনামগঞ্জ', nameEn: 'Sunamganj', divisionBn: 'সিলেট বিভাগ', lat: 25.0658, lng: 91.3950 },
  { id: 'khulna', nameBn: 'খুলনা', nameEn: 'Khulna', divisionBn: 'খুলনা বিভাগ', lat: 22.8456, lng: 89.5403 },
  { id: 'jashore', nameBn: 'যশোর', nameEn: 'Jashore', divisionBn: 'খুলনা বিভাগ', lat: 23.1634, lng: 89.2182 },
  { id: 'satkhira', nameBn: 'সাতক্ষীরা', nameEn: 'Satkhira', divisionBn: 'খুলনা বিভাগ', lat: 22.7185, lng: 89.0705 },
  { id: 'bagerhat', nameBn: 'বাগেরহাট', nameEn: 'Bagerhat', divisionBn: 'খুলনা বিভাগ', lat: 22.6516, lng: 89.7859 },
  { id: 'kushtia', nameBn: 'কুষ্টিয়া', nameEn: 'Kushtia', divisionBn: 'খুলনা বিভাগ', lat: 23.9013, lng: 89.1205 },
  { id: 'chuadanga', nameBn: 'চুয়াডাঙ্গা', nameEn: 'Chuadanga', divisionBn: 'খুলনা বিভাগ', lat: 23.6402, lng: 88.8418 },
  { id: 'jhenaidah', nameBn: 'ঝিনাইদহ', nameEn: 'Jhenaidah', divisionBn: 'খুলনা বিভাগ', lat: 23.5448, lng: 89.1539 },
  { id: 'magura', nameBn: 'মাগুরা', nameEn: 'Magura', divisionBn: 'খুলনা বিভাগ', lat: 23.4873, lng: 89.4199 },
  { id: 'meherpur', nameBn: 'মেহেরপুর', nameEn: 'Meherpur', divisionBn: 'খুলনা বিভাগ', lat: 23.7622, lng: 88.6318 },
  { id: 'narail', nameBn: 'নড়াইল', nameEn: 'Narail', divisionBn: 'খুলনা বিভাগ', lat: 23.1725, lng: 89.5127 },
  { id: 'barishal', nameBn: 'বরিশাল', nameEn: 'Barishal', divisionBn: 'বরিশাল বিভাগ', lat: 22.7010, lng: 90.3535 },
  { id: 'bhola', nameBn: 'ভোলা', nameEn: 'Bhola', divisionBn: 'বরিশাল বিভাগ', lat: 22.6859, lng: 90.6482 },
  { id: 'patuakhali', nameBn: 'পটুয়াখালী', nameEn: 'Patuakhali', divisionBn: 'বরিশাল বিভাগ', lat: 22.3596, lng: 90.3299 },
  { id: 'pirojpur', nameBn: 'পিরোজপুর', nameEn: 'Pirojpur', divisionBn: 'বরিশাল বিভাগ', lat: 22.5841, lng: 89.9720 },
  { id: 'jhalokati', nameBn: 'ঝালকাঠি', nameEn: 'Jhalokati', divisionBn: 'বরিশাল বিভাগ', lat: 22.6406, lng: 90.1987 },
  { id: 'barguna', nameBn: 'বরগুনা', nameEn: 'Barguna', divisionBn: 'বরিশাল বিভাগ', lat: 22.1591, lng: 90.1255 },
]

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d)
}

export const BN_MONTHS_GREGORIAN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
]

export const BN_WEEKDAYS_FULL = [
  'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার',
]

export const BN_WEEKDAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']

export const BN_BENGALI_MONTHS = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র',
]

export const BN_HIJRI_MONTHS = [
  'মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি',
  'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান',
  'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ',
]

export function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function formatIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0)
}

export interface BengaliDateInfo {
  day: number
  monthIndex: number
  monthName: string
  year: number
  formatted: string
}

export function getBengaliDate(date: Date): BengaliDateInfo {
  const gYear = date.getFullYear()
  const gMonth = date.getMonth()
  const gDay = date.getDate()

  const afterBoishakh = gMonth > 3 || (gMonth === 3 && gDay >= 14)
  const bYear = afterBoishakh ? gYear - 593 : gYear - 594
  const startGYear = afterBoishakh ? gYear : gYear - 1
  const startOfBYear = new Date(startGYear, 3, 14, 12, 0, 0)
  const currentNoon = new Date(gYear, gMonth, gDay, 12, 0, 0)
  let diffDays = Math.round((currentNoon.getTime() - startOfBYear.getTime()) / 86400000)

  const falgunDays = isGregorianLeapYear(startGYear + 1) ? 30 : 29
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30]

  let monthIndex = 0
  while (monthIndex < 11 && diffDays >= monthLengths[monthIndex]) {
    diffDays -= monthLengths[monthIndex]
    monthIndex++
  }

  const day = diffDays + 1
  const monthName = BN_BENGALI_MONTHS[monthIndex]
  return {
    day,
    monthIndex,
    monthName,
    year: bYear,
    formatted: `${toBnDigits(day)} ${monthName} ${toBnDigits(bYear)}`,
  }
}

export interface HijriDateInfo {
  day: number
  month: number
  monthName: string
  year: number
  formatted: string
}

export function gregorianToJulianDay(year: number, month: number, day: number): number {
  let y = year
  let m = month
  if (m <= 2) {
    y -= 1
    m += 12
  }
  const a = Math.floor(y / 100)
  const b = 2 - a + Math.floor(a / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524
}

export function julianDayToHijri(jd: number): HijriDateInfo {
  let l = jd - 1948440 + 10632
  const n = Math.floor((l - 1) / 10631)
  l = l - 10631 * n + 354
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238)
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29
  const month = Math.floor((24 * l) / 709)
  const day = l - Math.floor((709 * month) / 24)
  const year = 30 * n + j - 30
  const monthName = BN_HIJRI_MONTHS[(month - 1 + 12) % 12] || ''
  return {
    day,
    month,
    monthName,
    year,
    formatted: `${toBnDigits(day)} ${monthName} ${toBnDigits(year)} হি.`,
  }
}

export function hijriToJulianDay(year: number, month: number, day: number): number {
  return (
    Math.floor((11 * year + 3) / 30) +
    354 * year +
    30 * month -
    Math.floor((month - 1) / 2) +
    day +
    1948440 -
    385
  )
}

export function julianDayToGregorian(jd: number): Date {
  let l = jd + 68569
  const n = Math.floor((4 * l) / 146097)
  l = l - Math.floor((146097 * n + 3) / 4)
  const i = Math.floor((4000 * (l + 1)) / 1461001)
  l = l - Math.floor((1461 * i) / 4) + 31
  const j = Math.floor((80 * l) / 2447)
  const day = l - Math.floor((2447 * j) / 80)
  l = Math.floor(j / 11)
  const month = j + 2 - 12 * l
  const year = 100 * (n - 49) + i + l
  return new Date(year, month - 1, day, 12, 0, 0)
}

export function getHijriDate(date: Date, offsetDays = 0): HijriDateInfo {
  const jd = gregorianToJulianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) + offsetDays
  return julianDayToHijri(jd)
}

export function getGregorianFromHijri(hYear: number, hMonth: number, hDay: number, offsetDays = 0): Date {
  const jd = hijriToJulianDay(hYear, hMonth, hDay) - offsetDays
  return julianDayToGregorian(jd)
}

const DEG2RAD = Math.PI / 180
const RAD2DEG = 180 / Math.PI
function dsin(d: number) { return Math.sin(d * DEG2RAD) }
function dcos(d: number) { return Math.cos(d * DEG2RAD) }
function dtan(d: number) { return Math.tan(d * DEG2RAD) }
function darccos(x: number) { return Math.acos(Math.max(-1, Math.min(1, x))) * RAD2DEG }
function darctan2(y: number, x: number) { return Math.atan2(y, x) * RAD2DEG }
function darccot(x: number) { return Math.atan(1 / x) * RAD2DEG }

function fixAngle(a: number) {
  const res = a - 360 * Math.floor(a / 360)
  return res < 0 ? res + 360 : res
}

function fixHour(h: number) {
  const res = h - 24 * Math.floor(h / 24)
  return res < 0 ? res + 24 : res
}

export type AsrMethod = 'hanafi' | 'shafi'

export interface PrayerTimesResult {
  fajr: number
  sunrise: number
  ishraq: number
  dhuhr: number
  asr: number
  maghrib: number
  isha: number
  midnight: number
  tahajjud: number
  sehriEnd: number
  iftar: number
}

function sunPosition(jd: number) {
  const D = jd - 2451545.0
  const g = fixAngle(357.529 + 0.98560028 * D)
  const q = fixAngle(280.459 + 0.98564736 * D)
  const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g))
  const e = 23.439 - 0.00000036 * D
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15
  const eqt = q / 15 - fixHour(RA)
  const decl = Math.asin(dsin(e) * dsin(L)) * RAD2DEG
  return { decl, eqt }
}

function computeHourAngle(lat: number, decl: number, angleBelowHorizon: number): number {
  const cosHA = (-dsin(angleBelowHorizon) - dsin(lat) * dsin(decl)) / (dcos(lat) * dcos(decl))
  return darccos(cosHA) / 15
}

export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  asrMethod: AsrMethod = 'hanafi',
  sehriBufferMin = 3
): PrayerTimesResult {
  const tz = 6
  const jd = gregorianToJulianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - 0.5 - lng / 360

  const sunMid = sunPosition(jd + 0.5)
  const dhuhr = fixHour(12 + tz - lng / 15 - sunMid.eqt)

  const sunRisePos = sunPosition(jd + 0.25)
  const sunriseHA = computeHourAngle(lat, sunRisePos.decl, 0.833)
  const sunrise = fixHour(12 + tz - lng / 15 - sunRisePos.eqt - sunriseHA)

  const sunSetPos = sunPosition(jd + 0.75)
  const sunsetHA = computeHourAngle(lat, sunSetPos.decl, 0.833)
  const maghrib = fixHour(12 + tz - lng / 15 - sunSetPos.eqt + sunsetHA)

  const fajrPos = sunPosition(jd + 0.2)
  const fajrHA = computeHourAngle(lat, fajrPos.decl, 18)
  const fajr = fixHour(12 + tz - lng / 15 - fajrPos.eqt - fajrHA)

  const ishaPos = sunPosition(jd + 0.8)
  const ishaHA = computeHourAngle(lat, ishaPos.decl, 18)
  const isha = fixHour(12 + tz - lng / 15 - ishaPos.eqt + ishaHA)

  const asrPos = sunPosition(jd + 0.65)
  const factor = asrMethod === 'hanafi' ? 2 : 1
  const asrAngle = -darccot(factor + dtan(Math.abs(lat - asrPos.decl)))
  const asrHA = computeHourAngle(lat, asrPos.decl, asrAngle)
  const asr = fixHour(12 + tz - lng / 15 - asrPos.eqt + asrHA)

  const nightDuration = fixHour(fajr - maghrib)
  const midnight = fixHour(maghrib + nightDuration / 2)
  const tahajjud = fixHour(maghrib + (nightDuration * 2) / 3)
  const ishraq = fixHour(sunrise + 15 / 60)
  const sehriEnd = fixHour(fajr - sehriBufferMin / 60)
  const iftar = maghrib

  return { fajr, sunrise, ishraq, dhuhr, asr, maghrib, isha, midnight, tahajjud, sehriEnd, iftar }
}

export function formatHourToBn12(hourFloat: number): string {
  const totalMinutes = Math.round(fixHour(hourFloat) * 60) % (24 * 60)
  const h24 = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${toBnDigits(h12)}:${toBnDigits(String(m).padStart(2, '0'))}`
}

export function formatDurationBn(diffHours: number): string {
  const totalMin = Math.max(0, Math.round(diffHours * 60))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${toBnDigits(m)} মি.`
  return `${toBnDigits(h)} ঘণ্টা ${toBnDigits(m)} মি.`
}

export type WaqtKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export interface ActiveWaqtState {
  currentKey: WaqtKey
  currentLabel: string
  nextKey: WaqtKey
  nextLabel: string
  startHour: number
  endHour: number
  remainingHours: number
  progressPct: number
}

export function getActiveWaqtState(now: Date, times: PrayerTimesResult): ActiveWaqtState {
  const curH = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600

  if (curH >= times.fajr && curH < times.sunrise) {
    const dur = times.sunrise - times.fajr
    return {
      currentKey: 'fajr',
      currentLabel: 'ফজর',
      nextKey: 'sunrise',
      nextLabel: 'সূর্যোদয়',
      startHour: times.fajr,
      endHour: times.sunrise,
      remainingHours: times.sunrise - curH,
      progressPct: Math.min(100, Math.max(0, ((curH - times.fajr) / dur) * 100)),
    }
  }
  if (curH >= times.sunrise && curH < times.dhuhr) {
    const dur = times.dhuhr - times.sunrise
    return {
      currentKey: 'sunrise',
      currentLabel: 'চাশত / ইশরাক',
      nextKey: 'dhuhr',
      nextLabel: 'যোহর',
      startHour: times.sunrise,
      endHour: times.dhuhr,
      remainingHours: times.dhuhr - curH,
      progressPct: Math.min(100, Math.max(0, ((curH - times.sunrise) / dur) * 100)),
    }
  }
  if (curH >= times.dhuhr && curH < times.asr) {
    const dur = times.asr - times.dhuhr
    return {
      currentKey: 'dhuhr',
      currentLabel: 'যোহর',
      nextKey: 'asr',
      nextLabel: 'আসর',
      startHour: times.dhuhr,
      endHour: times.asr,
      remainingHours: times.asr - curH,
      progressPct: Math.min(100, Math.max(0, ((curH - times.dhuhr) / dur) * 100)),
    }
  }
  if (curH >= times.asr && curH < times.maghrib) {
    const dur = times.maghrib - times.asr
    return {
      currentKey: 'asr',
      currentLabel: 'আসর',
      nextKey: 'maghrib',
      nextLabel: 'মাগরিব',
      startHour: times.asr,
      endHour: times.maghrib,
      remainingHours: times.maghrib - curH,
      progressPct: Math.min(100, Math.max(0, ((curH - times.asr) / dur) * 100)),
    }
  }
  if (curH >= times.maghrib && curH < times.isha) {
    const dur = times.isha - times.maghrib
    return {
      currentKey: 'maghrib',
      currentLabel: 'মাগরিব',
      nextKey: 'isha',
      nextLabel: 'এশা',
      startHour: times.maghrib,
      endHour: times.isha,
      remainingHours: times.isha - curH,
      progressPct: Math.min(100, Math.max(0, ((curH - times.maghrib) / dur) * 100)),
    }
  }

  const nightTotal = 24 - times.isha + times.fajr
  const elapsed = curH >= times.isha ? curH - times.isha : 24 - times.isha + curH
  return {
    currentKey: 'isha',
    currentLabel: 'এশা',
    nextKey: 'fajr',
    nextLabel: 'ফজর',
    startHour: times.isha,
    endHour: times.fajr,
    remainingHours: Math.max(0, nightTotal - elapsed),
    progressPct: Math.min(100, Math.max(0, (elapsed / nightTotal) * 100)),
  }
}

const KAABA_LAT = 21.4225
const KAABA_LNG = 39.8262

export function calculateQibla(lat: number, lng: number): { bearing: number; distanceKm: number } {
  const phi1 = lat * DEG2RAD
  const phi2 = KAABA_LAT * DEG2RAD
  const dLambda = (KAABA_LNG - lng) * DEG2RAD
  const y = Math.sin(dLambda) * Math.cos(phi2)
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda)
  const bearing = Math.round(fixAngle(Math.atan2(y, x) * RAD2DEG))

  const R = 6371
  const dPhi = phi2 - phi1
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2)
  const distanceKm = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
  return { bearing, distanceKm }
}

export interface IslamicMilestone {
  id: string
  titleBn: string
  hijriLabel: string
  date: Date
  daysRemaining: number
}

export function getUpcomingIslamicMilestones(today: Date, offsetDays = 0): IslamicMilestone[] {
  const curHijri = getHijriDate(today, offsetDays)
  const candidates = [
    { id: 'meraj', titleBn: 'শব-ই-মেরাজ', month: 7, day: 27 },
    { id: 'barat', titleBn: 'শব-ই-বরাআত', month: 8, day: 15 },
    { id: 'ramadan', titleBn: 'রমজান শুরু', month: 9, day: 1 },
    { id: 'qadr', titleBn: 'শব-ই-কদর (সম্ভাব্য)', month: 9, day: 27 },
    { id: 'eid-fitr', titleBn: 'ঈদুল ফিতর', month: 10, day: 1 },
    { id: 'arafah', titleBn: 'আরাফার দিন', month: 12, day: 9 },
    { id: 'eid-adha', titleBn: 'ঈদুল আজহা', month: 12, day: 10 },
    { id: 'hijri-new-year', titleBn: 'হিজরি নববর্ষ', month: 1, day: 1 },
    { id: 'ashura', titleBn: 'পবিত্র আশুরা', month: 1, day: 10 },
    { id: 'miladunnabi', titleBn: 'ঈদে মিলাদুন্নবী (সা.)', month: 3, day: 12 },
  ]

  const todayNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0).getTime()

  return candidates
    .map((c) => {
      let targetYear = curHijri.year
      let gDate = getGregorianFromHijri(targetYear, c.month, c.day, offsetDays)
      if (gDate.getTime() < todayNoon - 86400000) {
        targetYear += 1
        gDate = getGregorianFromHijri(targetYear, c.month, c.day, offsetDays)
      }
      const diff = Math.round((gDate.getTime() - todayNoon) / 86400000)
      return {
        id: `${c.id}-${targetYear}`,
        titleBn: c.titleBn,
        hijriLabel: `${toBnDigits(c.day)} ${BN_HIJRI_MONTHS[c.month - 1]} ${toBnDigits(targetYear)}`,
        date: gDate,
        daysRemaining: Math.max(0, diff),
      }
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
}

export interface RamadanDayRow {
  roza: number
  date: Date
  isoDate: string
  weekdayBn: string
  sehriEnd: string
  fajr: string
  iftar: string
}

export function generateRamadanSchedule(
  hYear: number,
  lat: number,
  lng: number,
  offsetDays = 0,
  asrMethod: AsrMethod = 'hanafi',
  sehriBufferMin = 3
): RamadanDayRow[] {
  const rows: RamadanDayRow[] = []
  const startG = getGregorianFromHijri(hYear, 9, 1, offsetDays)
  for (let i = 0; i < 30; i++) {
    const d = new Date(startG.getFullYear(), startG.getMonth(), startG.getDate() + i, 12, 0, 0)
    const hCheck = getHijriDate(d, offsetDays)
    if (i >= 29 && hCheck.month !== 9) break
    const times = calculatePrayerTimes(d, lat, lng, asrMethod, sehriBufferMin)
    rows.push({
      roza: i + 1,
      date: d,
      isoDate: formatIsoDate(d),
      weekdayBn: BN_WEEKDAYS_SHORT[d.getDay()],
      sehriEnd: formatHourToBn12(times.sehriEnd),
      fajr: formatHourToBn12(times.fajr),
      iftar: formatHourToBn12(times.iftar),
    })
  }
  return rows
}
