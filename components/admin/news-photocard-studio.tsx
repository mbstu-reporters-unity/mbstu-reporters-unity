"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Download,
  Eye,
  ImagePlus,
  Layers,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  User,
  X,
} from "lucide-react"
import { SB_KEY, SB_URL } from "@/lib/sb"
import { useSiteSettings } from "@/components/portal/site-settings-context"
import { normalizeImageInputUrl } from "@/lib/emergency"

export type PhotocardAspect = "square" | "youtube"
export type PhotocardCollageLayout =
  | "single"
  | "split_2"
  | "stack_2"
  | "inset_circle"
  | "collage_3"
  | "grid_4"

export type PhotocardTemplateId =
  | "prothom_alo_clean"
  | "jamuna_bold_split"
  | "kalbela_quote_card"
  | "campus_emerald_classic"
  | "academic_royal_teal"
  | "sports_action_diagonal"
  | "culture_magazine"
  | "investigative_dark"
  | "fact_check_verdict"
  | "career_job_notice"
  | "economy_business"
  | "tech_cyber_neon"
  | "world_diplomatic"
  | "environment_nature"
  | "islamic_golden"
  | "club_official_crest"

export interface PhotocardPhotoSlot {
  uid: string
  url: string
  file?: File
  zoom: number
  posX: number
  posY: number
}

export interface PhotocardDesignConfig {
  templateId: PhotocardTemplateId
  aspect: PhotocardAspect
  collageLayout: PhotocardCollageLayout
  badgeText: string
  title: string
  subtitle: string
  speakerOrAuthor: string
  dateText: string
  footerText: string
  fontFamily: string
  titleSize: number
  subtitleSize: number
  bgColor1: string
  bgColor2: string
  gradientAngle: number
  textColor: string
  highlightColor: string
  highlightStyle: "text" | "pill"
  highlightBgColor: string
  badgeBgColor: string
  badgeTextColor: string
  accentColor: string
  borderColor: string
  borderWidth: number
  overlayOpacity: number
  showBadge: boolean
  showLogo: boolean
  showWatermark: boolean
  showDate: boolean
  showAuthor: boolean
  showFooterBar: boolean
}

export interface PhotocardTemplatePreset {
  id: PhotocardTemplateId
  nameBn: string
  descBn: string
  badgeDefault: string
  categories: string[]
  config: Omit<
    PhotocardDesignConfig,
    "aspect" | "collageLayout" | "title" | "subtitle" | "speakerOrAuthor" | "dateText" | "footerText"
  >
}

export const PHOTOCARD_FONTS = [
  { id: "solaiman", label: "১. সোলাইমান লিপি (সংবাদপত্র স্ট্যান্ডার্ড)", css: "'SolaimanLipi', sans-serif" },
  { id: "noto_serif", label: "২. নোটো সেরিফ বাংলা (মতামত ও সম্পাদকীয়)", css: "'Noto Serif Bengali', 'SolaimanLipi', serif" },
  { id: "hind_siliguri", label: "৩. হিন্দ শিলিগুড়ি (আধুনিক টিভি কার্ড)", css: "'Hind Siliguri', 'SolaimanLipi', sans-serif" },
  { id: "kalpurush", label: "৪. কালপুরুষ (ক্লাসিক বাংলা)", css: "'Kalpurush', 'SolaimanLipi', sans-serif" },
  { id: "tiro_bangla", label: "৫. তিরো বাংলা (ফিচার ও সাহিত্য)", css: "'Tiro Bangla', 'SolaimanLipi', serif" },
] as const

export const PHOTOCARD_TEMPLATES: PhotocardTemplatePreset[] = [
  {
    id: "prothom_alo_clean",
    nameBn: "১. প্রথম আলো ক্লাসিক (সাদা বটম)",
    descBn: "উপরে পূর্ণ ছবি, নিচে সাদা কার্ডে লাল ব্যাজ ও কালো শিরোনাম",
    badgeDefault: "জাতীয় সংবাদ",
    categories: ["জাতীয়", "সারাদেশ", "প্রথম ও শেষ পাতা"],
    config: {
      templateId: "prothom_alo_clean",
      badgeText: "জাতীয় সংবাদ",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 52,
      subtitleSize: 26,
      bgColor1: "#ffffff",
      bgColor2: "#f8fafc",
      gradientAngle: 180,
      textColor: "#111827",
      highlightColor: "#c8102e",
      highlightStyle: "text",
      highlightBgColor: "#fee2e2",
      badgeBgColor: "#c8102e",
      badgeTextColor: "#ffffff",
      accentColor: "#c8102e",
      borderColor: "#e2e8f0",
      borderWidth: 8,
      overlayOpacity: 20,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "jamuna_bold_split",
    nameBn: "২. টিভি ব্রেকিং (নেভি-গোল্ড)",
    descBn: "গাঢ় নীল গ্রেডিয়েন্ট নিচে হলুদ হাইলাইটসহ বোল্ড টিভি কার্ড",
    badgeDefault: "সংবাদ আপডেট",
    categories: ["রাজনীতি", "বিশেষ সংবাদ"],
    config: {
      templateId: "jamuna_bold_split",
      badgeText: "সংবাদ আপডেট",
      fontFamily: PHOTOCARD_FONTS[2].css,
      titleSize: 54,
      subtitleSize: 26,
      bgColor1: "#07143a",
      bgColor2: "#1e3a8a",
      gradientAngle: 135,
      textColor: "#ffffff",
      highlightColor: "#fde047",
      highlightStyle: "text",
      highlightBgColor: "#ca8a04",
      badgeBgColor: "#dc2626",
      badgeTextColor: "#ffffff",
      accentColor: "#f59e0b",
      borderColor: "#38bdf8",
      borderWidth: 8,
      overlayOpacity: 72,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "kalbela_quote_card",
    nameBn: "৩. উক্তি ও মতামত (কোট কার্ড)",
    descBn: "বড় কোটেশন মার্কসহ বক্তব্য, সাক্ষাৎকার ও সম্পাদকীয় কার্ড",
    badgeDefault: "মতামত ও উক্তি",
    categories: ["সম্পাদকীয় ও মতামত", "সাক্ষাৎকার", "বিশ্লেষণ"],
    config: {
      templateId: "kalbela_quote_card",
      badgeText: "মতামত ও উক্তি",
      fontFamily: PHOTOCARD_FONTS[1].css,
      titleSize: 48,
      subtitleSize: 26,
      bgColor1: "#0f172a",
      bgColor2: "#1e293b",
      gradientAngle: 150,
      textColor: "#f8fafc",
      highlightColor: "#38bdf8",
      highlightStyle: "text",
      highlightBgColor: "#0284c7",
      badgeBgColor: "#0b6e7d",
      badgeTextColor: "#ffffff",
      accentColor: "#22d3ee",
      borderColor: "#0b6e7d",
      borderWidth: 10,
      overlayOpacity: 78,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "campus_emerald_classic",
    nameBn: "৪. ক্যাম্পাস ও শিক্ষাঙ্গন (মাভাবিপ্রবি টিল)",
    descBn: "বিশ্ববিদ্যালয়ের খবরের জন্য টিল-নীল সিগনেচার কার্ড",
    badgeDefault: "ক্যাম্পাস সংবাদ",
    categories: ["ক্যাম্পাস ও শিক্ষাঙ্গন", "শিক্ষার্থী কর্নার", "শিক্ষার্থীদের সমস্যা"],
    config: {
      templateId: "campus_emerald_classic",
      badgeText: "ক্যাম্পাস সংবাদ",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 52,
      subtitleSize: 25,
      bgColor1: "#083344",
      bgColor2: "#0b6e7d",
      gradientAngle: 135,
      textColor: "#ffffff",
      highlightColor: "#fef08a",
      highlightStyle: "text",
      highlightBgColor: "#0b6e7d",
      badgeBgColor: "#f59e0b",
      badgeTextColor: "#0f172a",
      accentColor: "#22d3ee",
      borderColor: "#22d3ee",
      borderWidth: 10,
      overlayOpacity: 68,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "academic_royal_teal",
    nameBn: "৫. একাডেমিক ও গবেষণা (হোয়াইট-টিল)",
    descBn: "পরিচ্ছন্ন সাদা প্যাডের সাথে গবেষণা ও স্কলারশিপ কার্ড",
    badgeDefault: "গবেষণা ও শিক্ষা",
    categories: ["একাডেমিক", "গবেষণা", "শিক্ষা", "উচ্চ শিক্ষা ও স্কলারশিপ"],
    config: {
      templateId: "academic_royal_teal",
      badgeText: "গবেষণা ও শিক্ষা",
      fontFamily: PHOTOCARD_FONTS[1].css,
      titleSize: 48,
      subtitleSize: 25,
      bgColor1: "#ffffff",
      bgColor2: "#f0fdfa",
      gradientAngle: 180,
      textColor: "#0f172a",
      highlightColor: "#ffffff",
      highlightStyle: "pill",
      highlightBgColor: "#0b6e7d",
      badgeBgColor: "#0b6e7d",
      badgeTextColor: "#ffffff",
      accentColor: "#0b6e7d",
      borderColor: "#0b6e7d",
      borderWidth: 10,
      overlayOpacity: 25,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "sports_action_diagonal",
    nameBn: "৬. খেলাধুলা অ্যাকশন (কমলা-কালো)",
    descBn: "ক্রীড়া সংবাদের জন্য প্রাণবন্ত কমলা ও ডার্ক কার্ড",
    badgeDefault: "খেলাধুলা",
    categories: ["খেলাধুলা"],
    config: {
      templateId: "sports_action_diagonal",
      badgeText: "খেলাধুলা",
      fontFamily: PHOTOCARD_FONTS[2].css,
      titleSize: 54,
      subtitleSize: 26,
      bgColor1: "#18181b",
      bgColor2: "#431407",
      gradientAngle: 120,
      textColor: "#ffffff",
      highlightColor: "#fb923c",
      highlightStyle: "text",
      highlightBgColor: "#ea580c",
      badgeBgColor: "#f97316",
      badgeTextColor: "#09090b",
      accentColor: "#fb923c",
      borderColor: "#f97316",
      borderWidth: 10,
      overlayOpacity: 65,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "culture_magazine",
    nameBn: "৭. সংস্কৃতি ও বিনোদন (ম্যাগাজিন)",
    descBn: "রোজ-ম্যাজেন্টা ও উষ্ণ ম্যাগাজিন স্টাইল ফটোকার্ড",
    badgeDefault: "সংস্কৃতি ও বিনোদন",
    categories: ["সংস্কৃতি", "বিনোদন", "লাইফস্টাইল"],
    config: {
      templateId: "culture_magazine",
      badgeText: "সংস্কৃতি ও বিনোদন",
      fontFamily: PHOTOCARD_FONTS[4].css,
      titleSize: 50,
      subtitleSize: 26,
      bgColor1: "#4c0519",
      bgColor2: "#581c87",
      gradientAngle: 145,
      textColor: "#fff1f2",
      highlightColor: "#fbcfe8",
      highlightStyle: "text",
      highlightBgColor: "#be185d",
      badgeBgColor: "#ec4899",
      badgeTextColor: "#ffffff",
      accentColor: "#f472b6",
      borderColor: "#f472b6",
      borderWidth: 8,
      overlayOpacity: 65,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "investigative_dark",
    nameBn: "৮. অনুসন্ধানী ও আইন-আদালত (ক্রিমসন)",
    descBn: "তদন্তমূলক প্রতিবেদন ও আদালতের খবরের জন্য গম্ভীর কার্ড",
    badgeDefault: "অনুসন্ধান",
    categories: ["অনুসন্ধানী প্রতিবেদন", "আইন আদালত"],
    config: {
      templateId: "investigative_dark",
      badgeText: "অনুসন্ধানী প্রতিবেদন",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 52,
      subtitleSize: 25,
      bgColor1: "#09090b",
      bgColor2: "#450a0a",
      gradientAngle: 165,
      textColor: "#ffffff",
      highlightColor: "#ffffff",
      highlightStyle: "pill",
      highlightBgColor: "#dc2626",
      badgeBgColor: "#dc2626",
      badgeTextColor: "#ffffff",
      accentColor: "#ef4444",
      borderColor: "#dc2626",
      borderWidth: 10,
      overlayOpacity: 75,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "fact_check_verdict",
    nameBn: "৯. ফ্যাক্ট-চেক ডেস্ক (সতর্কতা কার্ড)",
    descBn: "গুজব ও তথ্য-যাচাইয়ের জন্য স্পষ্ট হাই-কনট্রাস্ট কার্ড",
    badgeDefault: "ফ্যাক্ট-চেক",
    categories: ["ফ্যাক্ট-চেক"],
    config: {
      templateId: "fact_check_verdict",
      badgeText: "ফ্যাক্ট-চেক ডেস্ক",
      fontFamily: PHOTOCARD_FONTS[2].css,
      titleSize: 50,
      subtitleSize: 25,
      bgColor1: "#fffbeb",
      bgColor2: "#fef2f2",
      gradientAngle: 180,
      textColor: "#111827",
      highlightColor: "#ffffff",
      highlightStyle: "pill",
      highlightBgColor: "#b91c1c",
      badgeBgColor: "#b91c1c",
      badgeTextColor: "#ffffff",
      accentColor: "#d97706",
      borderColor: "#b91c1c",
      borderWidth: 12,
      overlayOpacity: 20,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "career_job_notice",
    nameBn: "১০. চাকরি ও ক্যারিয়ার (ব্লু-গোল্ড)",
    descBn: "নিয়োগ বিজ্ঞপ্তি ও ক্যারিয়ার সংবাদের জন্য সুশৃঙ্খল কার্ড",
    badgeDefault: "চাকরি ও ক্যারিয়ার",
    categories: ["চাকরি"],
    config: {
      templateId: "career_job_notice",
      badgeText: "চাকরি ও ক্যারিয়ার",
      fontFamily: PHOTOCARD_FONTS[2].css,
      titleSize: 50,
      subtitleSize: 26,
      bgColor1: "#0f172a",
      bgColor2: "#1d4ed8",
      gradientAngle: 135,
      textColor: "#ffffff",
      highlightColor: "#fde047",
      highlightStyle: "text",
      highlightBgColor: "#1e40af",
      badgeBgColor: "#10b981",
      badgeTextColor: "#022c22",
      accentColor: "#34d399",
      borderColor: "#60a5fa",
      borderWidth: 10,
      overlayOpacity: 70,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "economy_business",
    nameBn: "১১. অর্থনীতি ও বাণিজ্য (ক্রিম-এমারেল্ড)",
    descBn: "আর্থিক ও বাণিজ্য সংবাদের জন্য মার্জিত ক্রিম কার্ড",
    badgeDefault: "অর্থনীতি",
    categories: ["অর্থনীতি"],
    config: {
      templateId: "economy_business",
      badgeText: "অর্থনীতি",
      fontFamily: PHOTOCARD_FONTS[1].css,
      titleSize: 50,
      subtitleSize: 25,
      bgColor1: "#faf8f3",
      bgColor2: "#ecfdf5",
      gradientAngle: 180,
      textColor: "#064e3b",
      highlightColor: "#b45309",
      highlightStyle: "text",
      highlightBgColor: "#fef3c7",
      badgeBgColor: "#065f46",
      badgeTextColor: "#ffffff",
      accentColor: "#d97706",
      borderColor: "#065f46",
      borderWidth: 10,
      overlayOpacity: 15,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "tech_cyber_neon",
    nameBn: "১২. বিজ্ঞান ও প্রযুক্তি (সাইবার সায়ান)",
    descBn: "প্রযুক্তি ও সোশ্যাল মিডিয়ার খবরের জন্য আধুনিক নিয়ন কার্ড",
    badgeDefault: "বিজ্ঞান ও প্রযুক্তি",
    categories: ["বিজ্ঞান ও প্রযুক্তি", "সোশ্যাল মিডিয়া"],
    config: {
      templateId: "tech_cyber_neon",
      badgeText: "বিজ্ঞান ও প্রযুক্তি",
      fontFamily: PHOTOCARD_FONTS[2].css,
      titleSize: 52,
      subtitleSize: 25,
      bgColor1: "#020617",
      bgColor2: "#0f172a",
      gradientAngle: 140,
      textColor: "#f8fafc",
      highlightColor: "#22d3ee",
      highlightStyle: "text",
      highlightBgColor: "#0e7490",
      badgeBgColor: "#06b6d4",
      badgeTextColor: "#04152f",
      accentColor: "#22d3ee",
      borderColor: "#06b6d4",
      borderWidth: 10,
      overlayOpacity: 74,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "world_diplomatic",
    nameBn: "১৩. আন্তর্জাতিক ও বিশ্ব (বিবিসি স্টাইল)",
    descBn: "বাম লাল অ্যাকসেন্ট লাইনসহ বিশ্ব সংবাদের ক্লাসিক কার্ড",
    badgeDefault: "আন্তর্জাতিক",
    categories: ["আন্তর্জাতিক ও বিশ্ব"],
    config: {
      templateId: "world_diplomatic",
      badgeText: "আন্তর্জাতিক",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 52,
      subtitleSize: 26,
      bgColor1: "#111827",
      bgColor2: "#1f2937",
      gradientAngle: 180,
      textColor: "#ffffff",
      highlightColor: "#fca5a5",
      highlightStyle: "text",
      highlightBgColor: "#b91c1c",
      badgeBgColor: "#b91c1c",
      badgeTextColor: "#ffffff",
      accentColor: "#dc2626",
      borderColor: "#dc2626",
      borderWidth: 10,
      overlayOpacity: 72,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "environment_nature",
    nameBn: "১৪. পরিবেশ ও পরিবহন (ইকো গ্রিন)",
    descBn: "সবুজ প্রকৃতি ও ক্যাম্পাস পরিবহন খবরের জন্য স্নিগ্ধ কার্ড",
    badgeDefault: "পরিবেশ ও ক্যাম্পাস",
    categories: ["পরিবেশ", "পরিবহন"],
    config: {
      templateId: "environment_nature",
      badgeText: "পরিবেশ ও প্রকৃতি",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 50,
      subtitleSize: 25,
      bgColor1: "#052e16",
      bgColor2: "#14532d",
      gradientAngle: 145,
      textColor: "#f0fdf4",
      highlightColor: "#86efac",
      highlightStyle: "text",
      highlightBgColor: "#15803d",
      badgeBgColor: "#16a34a",
      badgeTextColor: "#ffffff",
      accentColor: "#4ade80",
      borderColor: "#22c55e",
      borderWidth: 10,
      overlayOpacity: 68,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "islamic_golden",
    nameBn: "১৫. ইসলাম ও জীবন / নামাজ-ইফতার",
    descBn: "ধর্মীয় ও সময়সূচি কার্ডের জন্য সোনালী-সবুজ ঐতিহ্যবাহী নকশা",
    badgeDefault: "ইসলাম ও জীবন",
    categories: ["ইসলাম ও জীবন", "আজকের নামাজ, সেহরি ও ইফতার", "আজকের নামাজ"],
    config: {
      templateId: "islamic_golden",
      badgeText: "ইসলাম ও জীবন",
      fontFamily: PHOTOCARD_FONTS[1].css,
      titleSize: 48,
      subtitleSize: 26,
      bgColor1: "#022c22",
      bgColor2: "#064e3b",
      gradientAngle: 135,
      textColor: "#fffbeb",
      highlightColor: "#fde047",
      highlightStyle: "text",
      highlightBgColor: "#b45309",
      badgeBgColor: "#d97706",
      badgeTextColor: "#ffffff",
      accentColor: "#fbbf24",
      borderColor: "#f59e0b",
      borderWidth: 12,
      overlayOpacity: 70,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
  {
    id: "club_official_crest",
    nameBn: "১৬. ক্লাব, প্রশাসন ও দাপ্তরিক (ক্রেস্ট)",
    descBn: "ক্যাম্পাস ক্লাব, প্রশাসন ও ফিচার সংবাদের জন্য প্রাতিষ্ঠানিক কার্ড",
    badgeDefault: "বিশেষ প্রতিবেদন",
    categories: ["ক্যাম্পাস ক্লাব", "ক্লাব", "দাপ্তরিক পোস্ট", "প্রশাসন", "ফিচার"],
    config: {
      templateId: "club_official_crest",
      badgeText: "বিশেষ প্রতিবেদন",
      fontFamily: PHOTOCARD_FONTS[0].css,
      titleSize: 50,
      subtitleSize: 25,
      bgColor1: "#ffffff",
      bgColor2: "#eff6ff",
      gradientAngle: 180,
      textColor: "#0f172a",
      highlightColor: "#1d4ed8",
      highlightStyle: "text",
      highlightBgColor: "#dbeafe",
      badgeBgColor: "#1e3a8a",
      badgeTextColor: "#ffffff",
      accentColor: "#2563eb",
      borderColor: "#1e3a8a",
      borderWidth: 10,
      overlayOpacity: 20,
      showBadge: true,
      showLogo: true,
      showWatermark: true,
      showDate: true,
      showAuthor: true,
      showFooterBar: true,
    },
  },
]

const CUSTOM_PRESETS_CONFIG_KEY = "news_photocard_presets_v1"
const LOCAL_PRESETS_STORAGE_KEY = "mbstu_photocard_saved_presets_v1"

export function matchTemplateForCategory(category?: string | null): PhotocardTemplatePreset {
  const clean = (category || "").normalize("NFC").trim().toLowerCase()
  if (!clean) return PHOTOCARD_TEMPLATES[3]
  for (const tpl of PHOTOCARD_TEMPLATES) {
    if (tpl.categories.some((c) => clean.includes(c.normalize("NFC").toLowerCase()) || c.normalize("NFC").toLowerCase().includes(clean))) {
      return tpl
    }
  }
  return PHOTOCARD_TEMPLATES[3]
}

function getTodayBn(): string {
  return new Date().toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  })
}

function isLightHex(hex: string): boolean {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (!m) return false
  const r = parseInt(m[1], 16)
  const g = parseInt(m[2], 16)
  const b = parseInt(m[3], 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 155
}

interface HighlightToken {
  text: string
  highlighted: boolean
}

function parseHighlightedTitle(raw: string): HighlightToken[] {
  const tokens: HighlightToken[] = []
  const regex = /\*([^*]+)\*/g
  let lastIdx = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ text: raw.slice(lastIdx, match.index), highlighted: false })
    }
    tokens.push({ text: match[1], highlighted: true })
    lastIdx = regex.lastIndex
  }
  if (lastIdx < raw.length) {
    tokens.push({ text: raw.slice(lastIdx), highlighted: false })
  }
  return tokens.length ? tokens : [{ text: raw, highlighted: false }]
}

function withCacheBust(url: string): string {
  const sep = url.includes("?") ? "&" : "?"
  return `${url}${sep}_cb=${Date.now()}`
}

function loadImgViaElement(src: string, useCors: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    let done = false
    const finish = (v: HTMLImageElement | null) => {
      if (done) return
      done = true
      resolve(v)
    }
    const timer = setTimeout(() => finish(null), 5000)
    const img = new Image()
    if (useCors) img.crossOrigin = "anonymous"
    img.onload = () => {
      clearTimeout(timer)
      finish(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      finish(null)
    }
    img.src = src
  })
}

async function loadImgViaFetch(src: string, mode: RequestMode): Promise<HTMLImageElement | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    const res = await fetch(src, { mode, cache: "no-store", signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return null
    const blob = await res.blob()
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "")
      reader.onerror = () => resolve("")
      reader.readAsDataURL(blob)
    })
    if (!dataUrl) return null
    return await loadImgViaElement(dataUrl, false)
  } catch {
    return null
  }
}

async function loadCanvasSafeImage(rawUrl?: string | null): Promise<HTMLImageElement | null> {
  const src = (rawUrl || "").trim()
  if (!src) return null
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return loadImgViaElement(src, false)
  }
  if (src.startsWith("/")) {
    const direct = await loadImgViaElement(withCacheBust(src), false)
    if (direct) return direct
    return loadImgViaFetch(withCacheBust(src), "same-origin")
  }
  const normalized = normalizeImageInputUrl(src)
  const cors = await loadImgViaFetch(withCacheBust(normalized), "cors")
  if (cors) return cors
  if (/^https:\/\//i.test(normalized)) {
    return loadImgViaFetch(`/api/card-image?url=${encodeURIComponent(normalized)}`, "same-origin")
  }
  return null
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawCoverImageInSlot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  slot: { x: number; y: number; w: number; h: number; radius?: number },
  meta: PhotocardPhotoSlot
) {
  ctx.save()
  drawRoundedRect(ctx, slot.x, slot.y, slot.w, slot.h, slot.radius || 0)
  ctx.clip()

  const baseScale = Math.max(slot.w / img.width, slot.h / img.height)
  const scale = baseScale * Math.max(0.5, meta.zoom || 1)
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = slot.x + (slot.w - dw) * ((meta.posX ?? 50) / 100)
  const dy = slot.y + (slot.h - dh) * ((meta.posY ?? 50) / 100)

  ctx.drawImage(img, dx, dy, dw, dh)
  ctx.restore()
}

interface WrappedWord {
  word: string
  highlighted: boolean
  width: number
}

function drawRichTitleOnCanvas(
  ctx: CanvasRenderingContext2D,
  rawTitle: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  fontFamily: string,
  config: PhotocardDesignConfig,
  align: "center" | "left" = "center"
): number {
  const tokens = parseHighlightedTitle(rawTitle.trim() || "সংবাদের শিরোনাম")
  const words: Array<{ word: string; highlighted: boolean }> = []
  for (const tok of tokens) {
    const parts = tok.text.split(/(\s+)/).filter((p) => p.length > 0)
    for (const part of parts) {
      if (/^\s+$/.test(part)) continue
      words.push({ word: part, highlighted: tok.highlighted })
    }
  }

  ctx.font = `bold ${fontSize}px ${fontFamily}`
  const spaceW = ctx.measureText(" ").width
  const lines: WrappedWord[][] = []
  let currentLine: WrappedWord[] = []
  let currentW = 0

  for (const item of words) {
    const wWidth = ctx.measureText(item.word).width
    const extraPad = item.highlighted && config.highlightStyle === "pill" ? 16 : 0
    const nextW = currentLine.length === 0 ? wWidth + extraPad : currentW + spaceW + wWidth + extraPad

    if (nextW > maxWidth && currentLine.length > 0) {
      lines.push(currentLine)
      currentLine = [{ ...item, width: wWidth }]
      currentW = wWidth + extraPad
    } else {
      currentLine.push({ ...item, width: wWidth })
      currentW = nextW
    }
  }
  if (currentLine.length > 0) lines.push(currentLine)

  const lineH = Math.round(fontSize * 1.32)
  let y = startY

  for (const line of lines) {
    const totalLineW =
      line.reduce((sum, w) => sum + w.width + (w.highlighted && config.highlightStyle === "pill" ? 16 : 0), 0) +
      Math.max(0, line.length - 1) * spaceW
    let x = align === "center" ? centerX - totalLineW / 2 : centerX

    ctx.textAlign = "left"
    for (const w of line) {
      if (w.highlighted && config.highlightStyle === "pill") {
        const pillW = w.width + 16
        const pillH = Math.round(fontSize * 1.08)
        ctx.fillStyle = config.highlightBgColor
        drawRoundedRect(ctx, x, y - fontSize * 0.88, pillW, pillH, 10)
        ctx.fill()
        ctx.fillStyle = config.highlightColor
        ctx.fillText(w.word, x + 8, y)
        x += pillW + spaceW
      } else {
        ctx.fillStyle = w.highlighted ? config.highlightColor : config.textColor
        ctx.fillText(w.word, x, y)
        x += w.width + spaceW
      }
    }
    y += lineH
  }

  return y
}

async function renderPhotocardCanvas(
  config: PhotocardDesignConfig,
  photos: PhotocardPhotoSlot[],
  orgNameBn: string,
  orgNameEn: string,
  orgLogoUrl: string,
  format: "png" | "jpeg"
): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {})
  }

  const W = config.aspect === "youtube" ? 1920 : 1080
  const H = 1080
  const isLightCard = isLightHex(config.bgColor1)

  const [logoImg, loadedPhotos] = await Promise.all([
    config.showLogo || config.showWatermark ? loadCanvasSafeImage(orgLogoUrl || "/logo.png") : Promise.resolve(null),
    Promise.all(photos.slice(0, 4).map((p) => loadCanvasSafeImage(p.url))),
  ])

  const drawToCanvas = (withImages: boolean): HTMLCanvasElement => {
    const canvas = document.createElement("canvas")
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext("2d")!
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"

    // ১. ব্যাকগ্রাউন্ড গ্রেডিয়েন্ট
    const angleRad = ((config.gradientAngle - 90) * Math.PI) / 180
    const cx = W / 2
    const cy = H / 2
    const r = Math.max(W, H) * 0.7
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angleRad) * r,
      cy - Math.sin(angleRad) * r,
      cx + Math.cos(angleRad) * r,
      cy + Math.sin(angleRad) * r
    )
    grad.addColorStop(0, config.bgColor1)
    grad.addColorStop(1, config.bgColor2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    const pad = Math.max(0, config.borderWidth)
    const innerX = pad
    const innerY = pad
    const innerW = W - pad * 2
    const innerH = H - pad * 2

    // ২. ছবি এলাকা (সাদা-প্যাড স্টাইল নাকি ডার্ক ওভারলে স্টাইল)
    const footerBarH = config.showFooterBar ? 74 : 0
    const photoAreaH = isLightCard
      ? Math.round((innerH - footerBarH) * (config.aspect === "youtube" ? 0.52 : 0.5))
      : innerH - footerBarH

    const validImgs = withImages
      ? loadedPhotos
          .map((img, idx) => (img ? { img, meta: photos[idx] } : null))
          .filter((x): x is { img: HTMLImageElement; meta: PhotocardPhotoSlot } => x !== null)
      : []

    if (validImgs.length > 0) {
      const gap = 8
      const layout = config.collageLayout

      if (layout === "split_2" && validImgs.length >= 2) {
        const halfW = (innerW - gap) / 2
        drawCoverImageInSlot(ctx, validImgs[0].img, { x: innerX, y: innerY, w: halfW, h: photoAreaH }, validImgs[0].meta)
        drawCoverImageInSlot(
          ctx,
          validImgs[1].img,
          { x: innerX + halfW + gap, y: innerY, w: halfW, h: photoAreaH },
          validImgs[1].meta
        )
      } else if (layout === "stack_2" && validImgs.length >= 2) {
        const halfH = (photoAreaH - gap) / 2
        drawCoverImageInSlot(ctx, validImgs[0].img, { x: innerX, y: innerY, w: innerW, h: halfH }, validImgs[0].meta)
        drawCoverImageInSlot(
          ctx,
          validImgs[1].img,
          { x: innerX, y: innerY + halfH + gap, w: innerW, h: halfH },
          validImgs[1].meta
        )
      } else if (layout === "collage_3" && validImgs.length >= 3) {
        const leftW = Math.round((innerW - gap) * 0.58)
        const rightW = innerW - gap - leftW
        const rightH = (photoAreaH - gap) / 2
        drawCoverImageInSlot(ctx, validImgs[0].img, { x: innerX, y: innerY, w: leftW, h: photoAreaH }, validImgs[0].meta)
        drawCoverImageInSlot(
          ctx,
          validImgs[1].img,
          { x: innerX + leftW + gap, y: innerY, w: rightW, h: rightH },
          validImgs[1].meta
        )
        drawCoverImageInSlot(
          ctx,
          validImgs[2].img,
          { x: innerX + leftW + gap, y: innerY + rightH + gap, w: rightW, h: rightH },
          validImgs[2].meta
        )
      } else if (layout === "grid_4" && validImgs.length >= 4) {
        const cellW = (innerW - gap) / 2
        const cellH = (photoAreaH - gap) / 2
        drawCoverImageInSlot(ctx, validImgs[0].img, { x: innerX, y: innerY, w: cellW, h: cellH }, validImgs[0].meta)
        drawCoverImageInSlot(
          ctx,
          validImgs[1].img,
          { x: innerX + cellW + gap, y: innerY, w: cellW, h: cellH },
          validImgs[1].meta
        )
        drawCoverImageInSlot(
          ctx,
          validImgs[2].img,
          { x: innerX, y: innerY + cellH + gap, w: cellW, h: cellH },
          validImgs[2].meta
        )
        drawCoverImageInSlot(
          ctx,
          validImgs[3].img,
          { x: innerX + cellW + gap, y: innerY + cellH + gap, w: cellW, h: cellH },
          validImgs[3].meta
        )
      } else {
        // single অথবা inset_circle-এর মূল ছবি
        drawCoverImageInSlot(ctx, validImgs[0].img, { x: innerX, y: innerY, w: innerW, h: photoAreaH }, validImgs[0].meta)
        if (layout === "inset_circle" && validImgs.length >= 2) {
          const insetSize = config.aspect === "youtube" ? 260 : 210
          const ix = innerX + innerW - insetSize - 36
          const iy = innerY + photoAreaH - insetSize - (isLightCard ? 24 : 330)
          ctx.save()
          ctx.beginPath()
          ctx.arc(ix + insetSize / 2, iy + insetSize / 2, insetSize / 2 + 8, 0, Math.PI * 2)
          ctx.fillStyle = config.accentColor
          ctx.fill()
          ctx.restore()
          drawCoverImageInSlot(
            ctx,
            validImgs[1].img,
            { x: ix, y: iy, w: insetSize, h: insetSize, radius: insetSize / 2 },
            validImgs[1].meta
          )
        }
      }
    }

    // ৩. ওভারলে গ্রেডিয়েন্ট
    if (!isLightCard) {
      const ovAlpha = Math.min(0.95, Math.max(0, config.overlayOpacity / 100))
      const ovGrad = ctx.createLinearGradient(0, innerY + photoAreaH * 0.25, 0, innerY + photoAreaH)
      ovGrad.addColorStop(0, "rgba(0,0,0,0.08)")
      ovGrad.addColorStop(0.55, `rgba(2,6,23,${(ovAlpha * 0.75).toFixed(2)})`)
      ovGrad.addColorStop(1, `rgba(2,6,23,${Math.min(0.96, ovAlpha + 0.16).toFixed(2)})`)
      ctx.fillStyle = ovGrad
      ctx.fillRect(innerX, innerY, innerW, photoAreaH)
    } else if (config.overlayOpacity > 0) {
      ctx.fillStyle = `rgba(0,0,0,${(config.overlayOpacity / 220).toFixed(2)})`
      ctx.fillRect(innerX, innerY, innerW, photoAreaH)
    }

    // ৪. ওয়াটারমার্ক লোগো
    if (withImages && config.showWatermark && logoImg) {
      ctx.save()
      ctx.globalAlpha = isLightCard ? 0.06 : 0.08
      const wmSize = 360
      ctx.drawImage(logoImg, W / 2 - wmSize / 2, H / 2 - wmSize / 2, wmSize, wmSize)
      ctx.restore()
    }

    // ৫. অ্যাকসেন্ট স্ট্রিপ (টেমপ্লেট-নির্দিষ্ট সৌন্দর্য)
    if (config.templateId === "world_diplomatic" || config.templateId === "investigative_dark") {
      ctx.fillStyle = config.accentColor
      ctx.fillRect(innerX, innerY, 16, innerH - footerBarH)
    }
    if (config.templateId === "kalbela_quote_card") {
      ctx.save()
      ctx.fillStyle = config.accentColor
      ctx.globalAlpha = 0.28
      ctx.font = `bold 210px Georgia, serif`
      ctx.textAlign = "left"
      ctx.fillText("“", innerX + 46, innerY + photoAreaH * 0.62)
      ctx.restore()
    }

    // ৬. টপ লোগো ও তারিখ বার
    if (config.showLogo && logoImg && withImages) {
      const lx = innerX + 34
      const ly = innerY + 26
      const ls = 76
      ctx.save()
      ctx.beginPath()
      ctx.arc(lx + ls / 2, ly + ls / 2, ls / 2 + 6, 0, Math.PI * 2)
      ctx.fillStyle = "#ffffff"
      ctx.fill()
      ctx.strokeStyle = config.accentColor
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(lx + ls / 2, ly + ls / 2, ls / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(logoImg, lx, ly, ls, ls)
      ctx.restore()
    }

    if (config.showDate && config.dateText.trim()) {
      ctx.font = `bold 22px ${config.fontFamily}`
      const dtText = config.dateText.trim()
      const dtW = ctx.measureText(dtText).width + 36
      const dtX = innerX + innerW - dtW - 30
      const dtY = innerY + 28
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)"
      drawRoundedRect(ctx, dtX, dtY, dtW, 44, 22)
      ctx.fill()
      ctx.fillStyle = "#ffffff"
      ctx.textAlign = "center"
      ctx.fillText(dtText, dtX + dtW / 2, dtY + 29)
    }

    // ৭. টেক্সট এলাকা (সাদা বটম কার্ড অথবা ডার্ক ওভারলে বটম)
    const textBoxTop = isLightCard ? innerY + photoAreaH + 28 : innerY + photoAreaH - 360
    const textMaxW = innerW - 110
    let curY = textBoxTop

    if (isLightCard) {
      ctx.fillStyle = config.accentColor
      ctx.fillRect(innerX, innerY + photoAreaH, innerW, 8)
    }

    // ক্যাটাগরি ব্যাজ
    if (config.showBadge && config.badgeText.trim()) {
      ctx.font = `bold 24px ${config.fontFamily}`
      const bTxt = config.badgeText.trim()
      const bW = Math.min(textMaxW, ctx.measureText(bTxt).width + 52)
      const bX = W / 2 - bW / 2
      ctx.fillStyle = config.badgeBgColor
      drawRoundedRect(ctx, bX, curY, bW, 48, 24)
      ctx.fill()
      ctx.fillStyle = config.badgeTextColor
      ctx.textAlign = "center"
      ctx.fillText(bTxt, W / 2, curY + 32)
      curY += 98
    } else {
      curY += 42
    }

    // মূল শিরোনাম (*হাইলাইট* সহ)
    curY = drawRichTitleOnCanvas(
      ctx,
      config.title,
      W / 2,
      curY,
      textMaxW,
      config.titleSize,
      config.fontFamily,
      config,
      "center"
    )

    // উপশিরোনাম / উক্তি
    if (config.subtitle.trim()) {
      curY += 12
      ctx.font = `600 ${config.subtitleSize}px ${config.fontFamily}`
      ctx.fillStyle = isLightCard ? "#475569" : "#e2e8f0"
      ctx.textAlign = "center"
      const subText = config.subtitle.trim().slice(0, 140)
      ctx.fillText(subText, W / 2, curY)
      curY += Math.round(config.subtitleSize * 1.45)
    }

    // বক্তা / প্রতিবেদকের নাম
    if (config.showAuthor && config.speakerOrAuthor.trim()) {
      const authY = Math.min(H - footerBarH - pad - 24, curY + 12)
      ctx.font = `bold 22px ${config.fontFamily}`
      ctx.fillStyle = config.accentColor
      ctx.textAlign = "center"
      ctx.fillText(`— ${config.speakerOrAuthor.trim()}`, W / 2, authY)
    }

    // ৮. বর্ডার ফ্রেম
    if (pad > 0) {
      ctx.strokeStyle = config.borderColor
      ctx.lineWidth = pad * 2
      ctx.strokeRect(0, 0, W, H)
    }

    // ৯. নিচের ফুটার ব্যান্ড
    if (config.showFooterBar) {
      const fY = H - footerBarH - pad
      ctx.fillStyle = isLightCard ? config.accentColor : "#020617"
      ctx.fillRect(innerX, fY, innerW, footerBarH)
      ctx.fillStyle = "#ffffff"
      ctx.textAlign = "left"
      ctx.font = `bold 24px ${config.fontFamily}`
      ctx.fillText(orgNameBn, innerX + 34, fY + 46)
      ctx.textAlign = "right"
      ctx.font = `bold 22px sans-serif`
      ctx.fillStyle = isLightCard ? "#ffffff" : "#67e8f9"
      ctx.fillText(config.footerText.trim() || `${orgNameEn} · mbsturu.me`, innerX + innerW - 34, fY + 45)
    }

    return canvas
  }

  const exportBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("ফটোকার্ড ইমেজ তৈরি করা যায়নি"))),
        format === "png" ? "image/png" : "image/jpeg",
        format === "png" ? undefined : 0.94
      )
    })

  try {
    return await exportBlob(drawToCanvas(true))
  } catch {
    return await exportBlob(drawToCanvas(false))
  }
}

export interface NewsPhotocardStudioProps {
  mode?: "standalone" | "modal"
  token: string
  isAdmin?: boolean
  authorName?: string
  categories?: string[]
  initialTitle?: string
  initialSubtitle?: string
  initialCategory?: string
  initialPhotoUrls?: string[]
  onClose?: () => void
  onAttachFile?: (file: File) => Promise<void> | void
}

export default function NewsPhotocardStudio({
  mode = "standalone",
  token,
  isAdmin = false,
  authorName = "মাভাবিপ্রবি প্রতিনিধি",
  categories = [],
  initialTitle = "",
  initialSubtitle = "",
  initialCategory = "",
  initialPhotoUrls = [],
  onClose,
  onAttachFile,
}: NewsPhotocardStudioProps) {
  const settings = useSiteSettings()
  const b = settings.branding
  const orgNameBn = b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
  const orgNameEn = b.orgNameEn || "MBSTU Reporters' Unity"
  const orgLogoUrl = b.orgLogoUrl || "/logo.png"

  const initialPreset = useMemo(() => matchTemplateForCategory(initialCategory), [initialCategory])

  const [savedCustomPresets, setSavedCustomPresets] = useState<
    Array<{ id: string; name: string; config: PhotocardDesignConfig }>
  >([])

  const [config, setConfig] = useState<PhotocardDesignConfig>(() => ({
    ...initialPreset.config,
    aspect: "square",
    collageLayout: initialPhotoUrls.length >= 2 ? "split_2" : "single",
    badgeText: initialCategory?.trim() || initialPreset.badgeDefault,
    title: initialTitle?.trim() || "মাভাবিপ্রবিতে *বস্তুনিষ্ঠ সাংবাদিকতা* ও ক্যাম্পাস উন্নয়নে নতুন উদ্যোগ",
    subtitle: initialSubtitle?.trim() || "",
    speakerOrAuthor: authorName,
    dateText: getTodayBn(),
    footerText: "mbsturu.me",
  }))

  const [photos, setPhotos] = useState<PhotocardPhotoSlot[]>(() =>
    initialPhotoUrls
      .filter(Boolean)
      .slice(0, 4)
      .map((url, idx) => ({
        uid: `init-${idx}-${Date.now()}`,
        url,
        zoom: 1,
        posX: 50,
        posY: 50,
      }))
  )

  const [editorTab, setEditorTab] = useState<"content" | "photos" | "design">("content")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const createdBlobUrlsRef = useRef<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      createdBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PRESETS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setSavedCustomPresets(parsed)
      }
    } catch {}

    fetch(`${SB_URL}/rest/v1/app_config?select=value&key=eq.${CUSTOM_PRESETS_CONFIG_KEY}`, {
      headers: { apikey: SB_KEY },
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Array<{ value?: string }>) => {
        if (rows[0]?.value) {
          const parsed = JSON.parse(rows[0].value)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSavedCustomPresets(parsed)
          }
        }
      })
      .catch(() => {})
  }, [])

  const applyTemplatePreset = useCallback(
    (tpl: PhotocardTemplatePreset, keepBadgeIfCategory?: string) => {
      setConfig((prev) => ({
        ...prev,
        ...tpl.config,
        badgeText: keepBadgeIfCategory?.trim() || tpl.badgeDefault,
      }))
    },
    []
  )

  function handlePickFiles(files: File[]) {
    const valid = files.filter((f) => f.type.startsWith("image/"))
    if (!valid.length) return

    const nextSlots: PhotocardPhotoSlot[] = valid.map((file) => {
      const url = URL.createObjectURL(file)
      createdBlobUrlsRef.current.push(url)
      return {
        uid: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url,
        file,
        zoom: 1,
        posX: 50,
        posY: 50,
      }
    })

    setPhotos((prev) => {
      const merged = [...prev, ...nextSlots].slice(0, 6)
      if (merged.length === 2 && config.collageLayout === "single") {
        setConfig((c) => ({ ...c, collageLayout: "split_2" }))
      } else if (merged.length === 3 && (config.collageLayout === "single" || config.collageLayout === "split_2")) {
        setConfig((c) => ({ ...c, collageLayout: "collage_3" }))
      } else if (merged.length >= 4 && config.collageLayout !== "grid_4") {
        setConfig((c) => ({ ...c, collageLayout: "grid_4" }))
      }
      return merged
    })
  }

  function removePhoto(uid: string) {
    setPhotos((prev) => prev.filter((p) => p.uid !== uid))
  }

  function movePhoto(idx: number, dir: -1 | 1) {
    const target = idx + dir
    if (target < 0 || target >= photos.length) return
    setPhotos((prev) => {
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }

  function updatePhotoSlot(uid: string, patch: Partial<PhotocardPhotoSlot>) {
    setPhotos((prev) => prev.map((p) => (p.uid === uid ? { ...p, ...patch } : p)))
  }

  async function handleDownload(format: "png" | "jpeg") {
    setBusy(true)
    setMsg("")
    try {
      const blob = await renderPhotocardCanvas(config, photos, orgNameBn, orgNameEn, orgLogoUrl, format)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `mbsturu-photocard-${config.aspect}-${Date.now()}.${format === "png" ? "png" : "jpg"}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      setMsg(`✅ ${format.toUpperCase()} ফটোকার্ড সফলভাবে ডাউনলোড হয়েছে!`)
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "ডাউনলোড করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleAttachToPost() {
    if (!onAttachFile) return
    setBusy(true)
    setMsg("ফটোকার্ড রেন্ডার ও সংযুক্ত হচ্ছে...")
    try {
      const blob = await renderPhotocardCanvas(config, photos, orgNameBn, orgNameEn, orgLogoUrl, "jpeg")
      const file = new File([blob], `photocard-${config.aspect}-${Date.now()}.jpg`, {
        type: "image/jpeg",
      })
      await onAttachFile(file)
      setMsg("✅ ফটোকার্ড সংবাদে যুক্ত হয়েছে!")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "যুক্ত করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleSaveCustomPreset() {
    const name = window.prompt("এই কাস্টম ডিজাইনের একটি নাম লিখুন:")?.trim()
    if (!name) return
    const nextEntry = { id: `cp-${Date.now()}`, name, config }
    const nextList = [nextEntry, ...savedCustomPresets]
    setSavedCustomPresets(nextList)
    try {
      localStorage.setItem(LOCAL_PRESETS_STORAGE_KEY, JSON.stringify(nextList))
    } catch {}
    if (isAdmin && token) {
      try {
        await fetch(`${SB_URL}/rest/v1/app_config`, {
          method: "POST",
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=minimal",
          },
          body: JSON.stringify({
            key: CUSTOM_PRESETS_CONFIG_KEY,
            value: JSON.stringify(nextList),
          }),
        })
      } catch {}
    }
    setMsg(`✅ "${name}" কাস্টম ডিজাইন প্রিসেট সংরক্ষিত হয়েছে!`)
  }

  const isLightPreview = isLightHex(config.bgColor1)
  const previewBgStyle = `linear-gradient(${config.gradientAngle}deg, ${config.bgColor1}, ${config.bgColor2})`
  const titleTokens = parseHighlightedTitle(config.title || "সংবাদের শিরোনাম")

  const renderPreviewPhotoSlot = (slotIdx: number, extraCls = "") => {
    const p = photos[slotIdx]
    if (!p) {
      return (
        <div
          key={`empty-${slotIdx}`}
          className={`flex items-center justify-center bg-slate-800/40 text-white/50 text-[11px] font-bold ${extraCls}`}
        >
          ছবি #{slotIdx + 1}
        </div>
      )
    }
    return (
      <div key={p.uid} className={`relative overflow-hidden bg-slate-900 ${extraCls}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.url}
          alt=""
          className="size-full object-cover transition-transform duration-150"
          style={{
            objectPosition: `${p.posX}% ${p.posY}%`,
            transform: `scale(${p.zoom})`,
          }}
        />
      </div>
    )
  }

  const studioBody = (
    <div className="space-y-4 text-slate-800">
      {/* হেডার ও শেপ সুইচার */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Palette className="size-5 text-indigo-700" />
              <span>নিউজ ফটোকার্ড ডিজাইন স্টুডিও</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              সব ক্যাটাগরির জন্য ১৬টি প্রফেশনাল টেমপ্লেট, স্কয়ার (১:১) ও ইউটিউব (১৬:৯) আকৃতি, একাধিক ছবি এবং পূর্ণ এডিট সুবিধা।
            </p>
          </div>
          {mode === "modal" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <X className="size-4" /> বন্ধ করুন
            </button>
          )}
        </div>

        {/* ১. আকৃতি ও ক্যাটাগরি থেকে অটো-টেমপ্লেট */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">কার্ডের আকৃতি (Aspect Ratio):</span>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setConfig((c) => ({ ...c, aspect: "square" }))}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 cursor-pointer transition ${
                  config.aspect === "square"
                    ? "bg-indigo-700 border-indigo-700 text-white shadow"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Square className="size-3.5" />
                <span>স্কয়ার (১০৮০×১০৮০)</span>
              </button>
              <button
                type="button"
                onClick={() => setConfig((c) => ({ ...c, aspect: "youtube" }))}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 cursor-pointer transition ${
                  config.aspect === "youtube"
                    ? "bg-rose-600 border-rose-600 text-white shadow"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Monitor className="size-3.5" />
                <span>ইউটিউব (১৯২০×১০৮০)</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">
              ক্যাটাগরি অনুযায়ী ডিফল্ট কার্ড বাছুন:
            </label>
            <select
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:outline-none"
              value=""
              onChange={(e) => {
                const cat = e.target.value
                if (!cat) return
                const matched = matchTemplateForCategory(cat)
                applyTemplatePreset(matched, cat)
              }}
            >
              <option value="">— ক্যাটাগরি নির্বাচন করে অটো-ডিজাইন দিন —</option>
              {Array.from(
                new Set([
                  ...categories,
                  ...PHOTOCARD_TEMPLATES.flatMap((t) => t.categories),
                ])
              ).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {msg && (
        <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold text-center">
          {msg}
        </div>
      )}

      {/* ২. মেইন ওয়ার্কস্পেস: বামে লাইভ প্রিভিউ, ডানে এডিটর টুল */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* লাইভ প্রিভিউ ক্যানভাস */}
        <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-3 sm:p-4 border border-slate-800 space-y-3 lg:sticky lg:top-4">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Eye className="size-4" />
              <span>লাইভ প্রিভিউ ({config.aspect === "square" ? "১:১ স্কয়ার" : "১৬:৯ ইউটিউব"})</span>
            </span>
            <span className="text-[10px] text-slate-400 font-normal">
              *শব্দ* লিখলে হাইলাইট হবে
            </span>
          </div>

          <div
            className={`relative w-full mx-auto overflow-hidden shadow-2xl flex flex-col justify-between select-none ${
              config.aspect === "youtube" ? "aspect-video max-w-[600px]" : "aspect-square max-w-[460px]"
            }`}
            style={{
              containerType: "inline-size",
              background: previewBgStyle,
              border: `${Math.max(0, Math.round(config.borderWidth / 2))}px solid ${config.borderColor}`,
              fontFamily: config.fontFamily,
            }}
          >
            {/* ছবি এলাকা */}
            <div
              className="relative w-full overflow-hidden"
              style={{
                height: isLightPreview
                  ? config.aspect === "youtube"
                    ? "50%"
                    : "48%"
                  : config.showFooterBar
                    ? "calc(100% - 7%)"
                    : "100%",
              }}
            >
              {photos.length === 0 ? (
                <div className="size-full flex flex-col items-center justify-center bg-slate-950/50 text-white/50 text-xs gap-1.5">
                  <ImagePlus className="size-7 opacity-60" />
                  <span>ছবি যোগ করতে "ছবি ও কোলাজ" ট্যাবে ক্লিক করুন</span>
                </div>
              ) : config.collageLayout === "split_2" && photos.length >= 2 ? (
                <div className="grid grid-cols-2 gap-0.5 size-full">
                  {renderPreviewPhotoSlot(0, "size-full")}
                  {renderPreviewPhotoSlot(1, "size-full")}
                </div>
              ) : config.collageLayout === "stack_2" && photos.length >= 2 ? (
                <div className="grid grid-rows-2 gap-0.5 size-full">
                  {renderPreviewPhotoSlot(0, "size-full")}
                  {renderPreviewPhotoSlot(1, "size-full")}
                </div>
              ) : config.collageLayout === "collage_3" && photos.length >= 3 ? (
                <div className="grid grid-cols-12 gap-0.5 size-full">
                  {renderPreviewPhotoSlot(0, "col-span-7 size-full")}
                  <div className="col-span-5 grid grid-rows-2 gap-0.5 size-full">
                    {renderPreviewPhotoSlot(1, "size-full")}
                    {renderPreviewPhotoSlot(2, "size-full")}
                  </div>
                </div>
              ) : config.collageLayout === "grid_4" && photos.length >= 4 ? (
                <div className="grid grid-cols-2 grid-rows-2 gap-0.5 size-full">
                  {renderPreviewPhotoSlot(0, "size-full")}
                  {renderPreviewPhotoSlot(1, "size-full")}
                  {renderPreviewPhotoSlot(2, "size-full")}
                  {renderPreviewPhotoSlot(3, "size-full")}
                </div>
              ) : (
                <div className="relative size-full">
                  {renderPreviewPhotoSlot(0, "size-full")}
                  {config.collageLayout === "inset_circle" && photos.length >= 2 && (
                    <div
                      className="absolute right-[3%] bottom-[6%] size-[22cqw] rounded-full overflow-hidden shadow-xl ring-2"
                      style={{ borderColor: config.accentColor }}
                    >
                      {renderPreviewPhotoSlot(1, "size-full rounded-full")}
                    </div>
                  )}
                </div>
              )}

              {/* ওভারলে */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: !isLightPreview
                    ? `linear-gradient(to bottom, rgba(0,0,0,0.08) 25%, rgba(2,6,23,${Math.min(0.95, config.overlayOpacity / 100)}))`
                    : `rgba(0,0,0,${config.overlayOpacity / 220})`,
                }}
              />
            </div>

            {/* বাম অ্যাকসেন্ট স্ট্রিপ */}
            {(config.templateId === "world_diplomatic" || config.templateId === "investigative_dark") && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-[1.5cqw] z-20"
                style={{ backgroundColor: config.accentColor }}
              />
            )}

            {/* টপ লোগো ও তারিখ */}
            <div className="pointer-events-none absolute inset-x-[3cqw] top-[2.4cqw] z-20 flex items-center justify-between gap-2">
              {config.showLogo ? (
                <div
                  className="size-[7cqw] rounded-full bg-white p-[0.4cqw] shadow-md border-2 shrink-0"
                  style={{ borderColor: config.accentColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={orgLogoUrl} alt="" className="size-full rounded-full object-contain" />
                </div>
              ) : (
                <span />
              )}

              {config.showDate && config.dateText.trim() && (
                <span className="rounded-full bg-slate-950/75 px-[1.8cqw] py-[0.5cqw] text-[1.9cqw] font-bold text-white backdrop-blur">
                  {config.dateText}
                </span>
              )}
            </div>

            {/* ওয়াটারমার্ক */}
            {config.showWatermark && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center opacity-[0.06]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={orgLogoUrl} alt="" className="w-1/3 object-contain" />
              </div>
            )}

            {/* টেক্সট ব্লক */}
            <div
              className={`z-20 px-[4cqw] flex flex-col items-center text-center justify-center ${
                isLightPreview
                  ? "flex-1 py-[1.4cqw] border-t-[0.7cqw]"
                  : "absolute inset-x-0 bottom-[8cqw] pb-[1.5cqw]"
              }`}
              style={isLightPreview ? { borderTopColor: config.accentColor } : undefined}
            >
              {config.showBadge && config.badgeText.trim() && (
                <span
                  className="mb-[1cqw] inline-block rounded-full px-[2cqw] py-[0.4cqw] text-[2.1cqw] font-extrabold shadow"
                  style={{ backgroundColor: config.badgeBgColor, color: config.badgeTextColor }}
                >
                  {config.badgeText}
                </span>
              )}

              <h3
                className="font-bold leading-[1.3] break-words"
                style={{
                  fontSize: `${(config.titleSize / 1080) * 100}cqw`,
                  color: config.textColor,
                }}
              >
                {titleTokens.map((tok, i) =>
                  tok.highlighted ? (
                    <span
                      key={i}
                      className={config.highlightStyle === "pill" ? "px-[0.7cqw] py-[0.1cqw] rounded-[0.8cqw] mx-[0.2cqw]" : ""}
                      style={{
                        color: config.highlightColor,
                        backgroundColor: config.highlightStyle === "pill" ? config.highlightBgColor : undefined,
                      }}
                    >
                      {tok.text}
                    </span>
                  ) : (
                    <span key={i}>{tok.text}</span>
                  )
                )}
              </h3>

              {config.subtitle.trim() && (
                <p
                  className="mt-[0.8cqw] font-semibold line-clamp-2"
                  style={{
                    fontSize: `${(config.subtitleSize / 1080) * 100}cqw`,
                    color: isLightPreview ? "#475569" : "#e2e8f0",
                  }}
                >
                  {config.subtitle}
                </p>
              )}

              {config.showAuthor && config.speakerOrAuthor.trim() && (
                <p
                  className="mt-[0.8cqw] text-[2cqw] font-bold"
                  style={{ color: config.accentColor }}
                >
                  — {config.speakerOrAuthor}
                </p>
              )}
            </div>

            {/* নিচের ফুটার */}
            {config.showFooterBar && (
              <div
                className="z-20 flex items-center justify-between px-[3cqw] py-[1cqw] text-white shrink-0"
                style={{ backgroundColor: isLightPreview ? config.accentColor : "#020617" }}
              >
                <span className="text-[2.1cqw] font-bold truncate">{orgNameBn}</span>
                <span
                  className="text-[1.9cqw] font-bold truncate"
                  style={{ color: isLightPreview ? "#ffffff" : "#67e8f9" }}
                >
                  {config.footerText}
                </span>
              </div>
            )}
          </div>

          {/* ডাউনলোড ও সংবাদে যুক্ত করার বাটনসমূহ */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDownload("png")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white py-2.5 text-xs font-bold shadow cursor-pointer disabled:opacity-50"
            >
              <Download className="size-3.5" />
              <span>PNG ডাউনলোড</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDownload("jpeg")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-xs font-bold shadow cursor-pointer disabled:opacity-50"
            >
              <Download className="size-3.5" />
              <span>JPEG ডাউনলোড</span>
            </button>
          </div>

          {onAttachFile && (
            <button
              type="button"
              disabled={busy}
              onClick={handleAttachToPost}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white py-3 text-xs sm:text-sm font-bold shadow-lg cursor-pointer disabled:opacity-50"
            >
              <Check className="size-4" />
              <span>{busy ? "সংযুক্ত হচ্ছে..." : "এই ফটোকার্ডটি সংবাদে যুক্ত করুন"}</span>
            </button>
          )}
        </div>

        {/* ডান পাশ: এডিটেবল কন্ট্রোল প্যানেল */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
          {/* ৩টি সাব-ট্যাব */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setEditorTab("content")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition ${
                editorTab === "content" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
              }`}
            >
              <Type className="size-3.5" />
              <span>লেখা ও তথ্য</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorTab("photos")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition ${
                editorTab === "photos" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
              }`}
            >
              <ImagePlus className="size-3.5" />
              <span>ছবি ({photos.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorTab("design")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition ${
                editorTab === "design" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
              }`}
            >
              <Sliders className="size-3.5" />
              <span>১৬টি ডিজাইন ও রঙ</span>
            </button>
          </div>

          {/* ট্যাব ১: লেখা ও তথ্য */}
          {editorTab === "content" && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  সংবাদের শিরোনাম (*শব্দ* লিখলে সেই অংশ হাইলাইট রঙ পাবে):
                </label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  value={config.title}
                  onChange={(e) => setConfig((c) => ({ ...c, title: e.target.value }))}
                  placeholder="যেমন: ক্যাম্পাসে *নতুন গবেষণা কেন্দ্র* উদ্বোধন"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  উপশিরোনাম / উক্তি / সংক্ষিপ্ত তথ্য (ঐচ্ছিক):
                </label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  value={config.subtitle}
                  onChange={(e) => setConfig((c) => ({ ...c, subtitle: e.target.value }))}
                  placeholder="অতিরিক্ত তথ্য বা বক্তার বক্তব্য"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">ক্যাটাগরি / ব্যাজ লেখা:</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    value={config.badgeText}
                    onChange={(e) => setConfig((c) => ({ ...c, badgeText: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">তারিখ:</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    value={config.dateText}
                    onChange={(e) => setConfig((c) => ({ ...c, dateText: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">বক্তা / প্রতিবেদকের নাম:</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    value={config.speakerOrAuthor}
                    onChange={(e) => setConfig((c) => ({ ...c, speakerOrAuthor: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">ফুটার ডানদিকের লেখা:</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    value={config.footerText}
                    onChange={(e) => setConfig((c) => ({ ...c, footerText: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-semibold text-[11px]">
                {[
                  { k: "showBadge", l: "ব্যাজ দেখান" },
                  { k: "showLogo", l: "লোগো দেখান" },
                  { k: "showWatermark", l: "ওয়াটারমার্ক" },
                  { k: "showDate", l: "তারিখ দেখান" },
                  { k: "showAuthor", l: "প্রতিবেদক/বক্তা" },
                  { k: "showFooterBar", l: "ফুটার বার" },
                ].map((sw) => (
                  <label
                    key={sw.k}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean((config as any)[sw.k])}
                      onChange={(e) => setConfig((c) => ({ ...c, [sw.k]: e.target.checked }))}
                      className="size-3.5 accent-indigo-700"
                    />
                    <span>{sw.l}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* ট্যাব ২: ছবি ও কোলাজ */}
          {editorTab === "photos" && (
            <div className="space-y-3 text-xs">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handlePickFiles(Array.from(e.target.files))
                    e.target.value = ""
                  }
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50 hover:bg-indigo-100 py-3 font-bold text-indigo-800 cursor-pointer transition"
              >
                <Upload className="size-4" />
                <span>মোবাইল / পিসি থেকে ছবি যোগ করুন (একাধিক বাছা যাবে)</span>
              </button>

              <div>
                <span className="font-bold text-slate-700 block mb-1.5">কোলাজ লেআউট নির্বাচন করুন:</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-semibold">
                  {(
                    [
                      { k: "single", l: "১টি পূর্ণ ছবি" },
                      { k: "split_2", l: "২টি পাশাপাশি" },
                      { k: "stack_2", l: "২টি উপর-নিচ" },
                      { k: "inset_circle", l: "১টি বড় + গোল ছবি" },
                      { k: "collage_3", l: "৩টি কোলাজ" },
                      { k: "grid_4", l: "৪টি গ্রিড" },
                    ] as const
                  ).map((lay) => (
                    <button
                      key={lay.k}
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, collageLayout: lay.k }))}
                      className={`rounded-xl border py-2 px-2 cursor-pointer transition ${
                        config.collageLayout === lay.k
                          ? "bg-indigo-700 border-indigo-700 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      {lay.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {photos.map((p, idx) => (
                  <div key={p.uid} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt="" className="size-11 rounded-lg object-cover border bg-white" />
                        <span className="font-bold text-slate-800">ছবি #{idx + 1}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => movePhoto(idx, -1)}
                          className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === photos.length - 1}
                          onClick={() => movePhoto(idx, 1)}
                          className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePhoto(p.uid)}
                          className="p-1 rounded border border-rose-200 bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div>
                        <span className="text-slate-600 block">জুম: {p.zoom.toFixed(1)}x</span>
                        <input
                          type="range"
                          min="1"
                          max="2.5"
                          step="0.1"
                          value={p.zoom}
                          onChange={(e) => updatePhotoSlot(p.uid, { zoom: Number(e.target.value) })}
                          className="w-full accent-indigo-700"
                        />
                      </div>
                      <div>
                        <span className="text-slate-600 block">ডানে-বামে: {p.posX}%</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={p.posX}
                          onChange={(e) => updatePhotoSlot(p.uid, { posX: Number(e.target.value) })}
                          className="w-full accent-indigo-700"
                        />
                      </div>
                      <div>
                        <span className="text-slate-600 block">উপরে-নিচে: {p.posY}%</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={p.posY}
                          onChange={(e) => updatePhotoSlot(p.uid, { posY: Number(e.target.value) })}
                          className="w-full accent-indigo-700"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ট্যাব ৩: ১৬টি ডিজাইন টেমপ্লেট ও কাস্টমাইজেশন */}
          {editorTab === "design" && (
            <div className="space-y-3.5 text-xs max-h-[540px] overflow-y-auto pr-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">১৬টি রেডিমেড নিউজ ফটোকার্ড ডিজাইন:</span>
                  <button
                    type="button"
                    onClick={handleSaveCustomPreset}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                  >
                    <Save className="size-3" /> প্রিসেট সেভ
                  </button>
                </div>

                {savedCustomPresets.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    {savedCustomPresets.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...cp.config,
                            title: prev.title,
                            subtitle: prev.subtitle,
                            aspect: prev.aspect,
                          }))
                        }
                        className="rounded-full border border-emerald-300 bg-emerald-50 text-emerald-900 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        ★ {cp.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {PHOTOCARD_TEMPLATES.map((tpl) => {
                    const active = config.templateId === tpl.id
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplatePreset(tpl)}
                        className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                          active
                            ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-500"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className="size-6 rounded-lg border shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${tpl.config.bgColor1} 50%, ${tpl.config.accentColor} 100%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[11px] text-slate-900 truncate">{tpl.nameBn}</p>
                          <p className="text-[10px] text-slate-500 truncate">{tpl.descBn}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* ফন্ট ও সাইজ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t pt-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">ফন্ট পরিবর্তন করুন:</label>
                  <select
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white text-xs"
                    value={config.fontFamily}
                    onChange={(e) => setConfig((c) => ({ ...c, fontFamily: e.target.value }))}
                  >
                    {PHOTOCARD_FONTS.map((f) => (
                      <option key={f.id} value={f.css}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">হাইলাইট ধরন:</label>
                  <select
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 bg-white text-xs"
                    value={config.highlightStyle}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, highlightStyle: e.target.value as "text" | "pill" }))
                    }
                  >
                    <option value="text">শুধু রঙিন অক্ষর</option>
                    <option value="pill">রঙিন ব্যাকগ্রাউন্ড পিল</option>
                  </select>
                </div>
              </div>

              {/* স্লাইডার কন্ট্রোল */}
              <div className="grid grid-cols-2 gap-3 p-2.5 rounded-xl bg-slate-50 border">
                <div>
                  <span className="text-[11px] font-semibold">শিরোনাম সাইজ: {config.titleSize}px</span>
                  <input
                    type="range"
                    min="34"
                    max="72"
                    value={config.titleSize}
                    onChange={(e) => setConfig((c) => ({ ...c, titleSize: Number(e.target.value) }))}
                    className="w-full accent-indigo-700"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-semibold">ওভারলে গাঢ়ত্ব: {config.overlayOpacity}%</span>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    value={config.overlayOpacity}
                    onChange={(e) => setConfig((c) => ({ ...c, overlayOpacity: Number(e.target.value) }))}
                    className="w-full accent-indigo-700"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-semibold">বর্ডার পুরুত্ব: {config.borderWidth}px</span>
                  <input
                    type="range"
                    min="0"
                    max="24"
                    value={config.borderWidth}
                    onChange={(e) => setConfig((c) => ({ ...c, borderWidth: Number(e.target.value) }))}
                    className="w-full accent-indigo-700"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-semibold">গ্রেডিয়েন্ট কোণ: {config.gradientAngle}°</span>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={config.gradientAngle}
                    onChange={(e) => setConfig((c) => ({ ...c, gradientAngle: Number(e.target.value) }))}
                    className="w-full accent-indigo-700"
                  />
                </div>
              </div>

              {/* কালার পিকার গ্রিড */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { k: "bgColor1", l: "ব্যাকগ্রাউন্ড ১" },
                  { k: "bgColor2", l: "ব্যাকগ্রাউন্ড ২" },
                  { k: "textColor", l: "লেখার রঙ" },
                  { k: "highlightColor", l: "হাইলাইট রঙ" },
                  { k: "highlightBgColor", l: "হাইলাইট পিল" },
                  { k: "badgeBgColor", l: "ব্যাজ রঙ" },
                  { k: "accentColor", l: "অ্যাকসেন্ট" },
                  { k: "borderColor", l: "বর্ডার রঙ" },
                ].map((c) => (
                  <label
                    key={c.k}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5 cursor-pointer"
                  >
                    <input
                      type="color"
                      value={(config as any)[c.k]}
                      onChange={(e) => setConfig((prev) => ({ ...prev, [c.k]: e.target.value }))}
                      className="size-6 rounded border bg-transparent cursor-pointer shrink-0"
                    />
                    <span className="text-[10px] font-bold truncate">{c.l}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  if (mode === "modal") {
    return (
      <div className="fixed inset-0 z-[1050] bg-slate-950/80 backdrop-blur-sm overflow-y-auto p-2 sm:p-6 flex items-start justify-center">
        <div className="w-full max-w-6xl rounded-3xl bg-slate-100 p-3 sm:p-5 shadow-2xl border border-slate-300 my-auto">
          {studioBody}
        </div>
      </div>
    )
  }

  return studioBody
}
