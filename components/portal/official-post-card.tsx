"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Download, ExternalLink, Pin, CalendarDays, FileCheck2 } from "lucide-react"
import {
  getOfficialDesign,
  getOfficialPreset,
  type OfficialPostItem,
} from "@/lib/official-posts"
import type { SiteSettings } from "@/lib/site-settings"
import { useSiteSettings } from "./site-settings-context"
import { normalizeImageInputUrl } from "@/lib/emergency"

export type OfficialCardDraft = Omit<
  OfficialPostItem,
  "id" | "post_id" | "created_at" | "updated_at"
> & { id?: string; post_id?: string | null }

// A4 @ 300 DPI exact pixel dimensions
export const A4_300DPI_WIDTH = 2480
export const A4_300DPI_HEIGHT = 3508

function withCacheBust(url: string): string {
  const sep = url.includes("?") ? "&" : "?"
  return `${url}${sep}_cb=${Date.now()}`
}

function imageViaElement(src: string, useCors: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    let done = false
    const finish = (val: HTMLImageElement | null) => {
      if (done) return
      done = true
      resolve(val)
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

async function imageViaFetch(src: string, mode: RequestMode): Promise<HTMLImageElement | null> {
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
    return await imageViaElement(dataUrl, false)
  } catch {
    return null
  }
}

async function loadSafeCanvasImage(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src || !src.trim()) return null
  const clean = normalizeImageInputUrl(src)
  if (!clean) return null
  if (clean.startsWith("data:") || clean.startsWith("blob:")) {
    return imageViaElement(clean, false)
  }
  if (clean.startsWith("/")) {
    const el = await imageViaElement(withCacheBust(clean), false)
    if (el) return el
    return imageViaFetch(withCacheBust(clean), "same-origin")
  }
  const direct = await imageViaFetch(withCacheBust(clean), "cors")
  if (direct) return direct

  if (/^https:\/\//i.test(clean)) {
    const proxied = await imageViaFetch(
      `/api/card-image?url=${encodeURIComponent(clean)}`,
      "same-origin"
    )
    if (proxied) return proxied
  }
  return null
}

/** JPEG ফাইলের JFIF APP0 হেডারে প্রকৃত 300 × 300 DPI মেটাডাটা সেট করা */
async function setJpeg300DpiMetadata(blob: Blob): Promise<Blob> {
  try {
    const buf = await blob.arrayBuffer()
    const bytes = new Uint8Array(buf)
    if (
      bytes.length >= 20 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff &&
      bytes[3] === 0xe0 &&
      bytes[6] === 0x4a && // 'J'
      bytes[7] === 0x46 && // 'F'
      bytes[8] === 0x49 && // 'I'
      bytes[9] === 0x46 && // 'F'
      bytes[10] === 0x00
    ) {
      bytes[13] = 1 // Density unit: 1 = dots per inch (DPI)
      bytes[14] = (300 >> 8) & 0xff
      bytes[15] = 300 & 0xff
      bytes[16] = (300 >> 8) & 0xff
      bytes[17] = 300 & 0xff
      return new Blob([bytes], { type: "image/jpeg" })
    }
  } catch {}
  return blob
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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split(/\r?\n/)
  const out: string[] = []
  for (const p of paragraphs) {
    const trimmed = p.trim()
    if (!trimmed) {
      out.push("")
      continue
    }
    const words = trimmed.split(/\s+/)
    let line = ""
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line)
        line = w
      } else {
        line = test
      }
    }
    if (line) out.push(line)
  }
  return out
}

/**
 * প্রকৃত A4 300 DPI (2480 × 3508 px) High Quality JPEG তৈরি করে
 */
export async function generateOfficialPostA4Jpeg(
  item: OfficialCardDraft,
  settings: SiteSettings,
  options?: { quality?: number; localPhotoSrc?: string | null }
): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {})
  }

  const theme = getOfficialDesign(item.design_id)
  const preset = getOfficialPreset(item.post_type)
  const b = settings.branding
  const f = settings.footer
  const s = settings.signatures || {}

  const W = A4_300DPI_WIDTH
  const H = A4_300DPI_HEIGHT
  const photoToLoad = options?.localPhotoSrc || item.photo_url

  const [orgLogoImg, univLogoImg, postPhotoImg, presSigImg, gsSigImg, sealImg] =
    await Promise.all([
      item.show_org_logo ? loadSafeCanvasImage(b.orgLogoUrl || "/logo.png") : Promise.resolve(null),
      item.show_univ_logo ? loadSafeCanvasImage(b.univLogoUrl) : Promise.resolve(null),
      photoToLoad ? loadSafeCanvasImage(photoToLoad) : Promise.resolve(null),
      item.signatory_mode === "both" || item.signatory_mode === "president"
        ? loadSafeCanvasImage(s.presidentSignatureUrl)
        : Promise.resolve(null),
      item.signatory_mode === "both" || item.signatory_mode === "gs"
        ? loadSafeCanvasImage(s.gsSignatureUrl)
        : Promise.resolve(null),
      item.show_seal ? loadSafeCanvasImage(s.sealUrl) : Promise.resolve(null),
    ])

  const renderCanvas = (allowExternalImages: boolean): HTMLCanvasElement => {
    const canvas = document.createElement("canvas")
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext("2d")!

    // ১. পেজ ব্যাকগ্রাউন্ড ও দ্বিস্তর বর্ডার
    ctx.fillStyle = theme.paperBg
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = theme.border
    ctx.lineWidth = 10
    ctx.strokeRect(48, 48, W - 96, H - 96)

    ctx.strokeStyle = theme.accent
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 3
    ctx.strokeRect(68, 68, W - 136, H - 136)
    ctx.globalAlpha = 1

    // ২. হেডার ব্যান্ড
    const headerH = 390
    ctx.fillStyle = theme.headerBg
    ctx.fillRect(70, 70, W - 140, headerH)

    ctx.fillStyle = theme.accent
    ctx.fillRect(70, 70 + headerH, W - 140, 8)

    // সংগঠনের লোগো (বামে)
    if (allowExternalImages && orgLogoImg) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(230, 265, 112, 0, Math.PI * 2)
      ctx.fillStyle = "#ffffff"
      ctx.fill()
      ctx.clip()
      ctx.drawImage(orgLogoImg, 122, 157, 216, 216)
      ctx.restore()
    }

    // বিশ্ববিদ্যালয়ের লোগো (ডানে)
    if (allowExternalImages && univLogoImg) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(W - 230, 265, 102, 0, Math.PI * 2)
      ctx.fillStyle = "#ffffff"
      ctx.fill()
      ctx.clip()
      ctx.drawImage(univLogoImg, W - 328, 167, 196, 196)
      ctx.restore()
    }

    // সংগঠনের নাম ও ঠিকানা (মাঝে)
    ctx.textAlign = "center"
    ctx.fillStyle = theme.headerText
    ctx.font = "bold 74px 'SolaimanLipi', sans-serif"
    ctx.fillText(b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি", W / 2, 215)

    ctx.font = "bold 36px sans-serif"
    ctx.globalAlpha = 0.9
    ctx.fillText((b.orgNameEn || "MBSTU Reporters' Unity").toUpperCase(), W / 2, 278)
    ctx.globalAlpha = 1

    if (item.show_address) {
      ctx.font = "28px 'SolaimanLipi', sans-serif"
      ctx.globalAlpha = 0.88
      ctx.fillText(
        b.orgNameBn
          ? f.addressBn || "সন্তোষ, টাঙ্গাইল-১৯০২"
          : f.addressEn || "Santosh, Tangail-1902",
        W / 2,
        345
      )
      ctx.font = "26px 'SolaimanLipi', sans-serif"
      ctx.fillText(`ফোন: ${f.phone || ""}   |   ইমেইল: ${f.email || ""}`, W / 2, 398)
      ctx.globalAlpha = 1
    }

    // মাঝের জলছাপ (Watermark)
    if (allowExternalImages && orgLogoImg) {
      ctx.save()
      ctx.globalAlpha = 0.05
      ctx.drawImage(orgLogoImg, W / 2 - 480, H / 2 - 420, 960, 960)
      ctx.restore()
    }

    // ৩. স্মারক নম্বর ও তারিখ
    let curY = 545
    ctx.font = "bold 34px 'SolaimanLipi', sans-serif"
    ctx.fillStyle = theme.textMuted
    if (item.ref_number?.trim()) {
      ctx.textAlign = "left"
      ctx.fillText(`স্মারক নং: ${item.ref_number.trim()}`, 150, curY)
    }
    ctx.textAlign = "right"
    ctx.fillText(`তারিখ: ${item.issue_date}`, W - 150, curY)

    curY += 40
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.25
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(150, curY)
    ctx.lineTo(W - 150, curY)
    ctx.stroke()
    ctx.globalAlpha = 1

    // ৪. ধরন ব্যাজ (প্রেস বিজ্ঞপ্তি / সংবর্ধনা / অভিনন্দন ইত্যাদি)
    curY += 70
    ctx.font = "bold 34px 'SolaimanLipi', sans-serif"
    const badgeW = Math.min(1400, ctx.measureText(preset.badgeText).width + 120)
    ctx.fillStyle = theme.badgeBg
    drawRoundedRect(ctx, (W - badgeW) / 2, curY, badgeW, 74, 37)
    ctx.fill()

    ctx.fillStyle = theme.badgeText
    ctx.textAlign = "center"
    ctx.fillText(preset.badgeText, W / 2, curY + 49)
    curY += 135

    // ৫. শিরোনাম ও উপশিরোনাম
    ctx.fillStyle = theme.textMain
    ctx.font = "bold 62px 'SolaimanLipi', serif"
    const titleLines = wrapLines(ctx, item.title.trim(), W - 320)
    for (const line of titleLines) {
      ctx.fillText(line, W / 2, curY)
      curY += 80
    }

    if (item.subtitle?.trim()) {
      curY += 8
      ctx.fillStyle = theme.accent
      ctx.font = "bold 38px 'SolaimanLipi', sans-serif"
      const subLines = wrapLines(ctx, item.subtitle.trim(), W - 360)
      for (const line of subLines) {
        ctx.fillText(line, W / 2, curY)
        curY += 52
      }
    }

    // ৬. ঐচ্ছিক প্রাপক / সম্মাননা বক্স
    if (item.recipient_name?.trim()) {
      curY += 20
      const boxW = W - 460
      const boxH = item.recipient_designation?.trim() ? 145 : 95
      ctx.fillStyle = "rgba(11, 110, 125, 0.08)"
      drawRoundedRect(ctx, 230, curY, boxW, boxH, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.fillStyle = theme.textMain
      ctx.font = "bold 44px 'SolaimanLipi', sans-serif"
      ctx.fillText(item.recipient_name.trim(), W / 2, curY + 60)
      if (item.recipient_designation?.trim()) {
        ctx.fillStyle = theme.textMuted
        ctx.font = "32px 'SolaimanLipi', sans-serif"
        ctx.fillText(item.recipient_designation.trim(), W / 2, curY + 112)
      }
      curY += boxH + 30
    }

    // ৭. ঐচ্ছিক ছবি (ফাইল বা লিংক থেকে)
    if (allowExternalImages && postPhotoImg) {
      curY += 15
      const maxImgW = 1480
      const maxImgH = 640
      const ratio = Math.min(maxImgW / postPhotoImg.width, maxImgH / postPhotoImg.height)
      const drawW = Math.round(postPhotoImg.width * ratio)
      const drawH = Math.round(postPhotoImg.height * ratio)
      const drawX = Math.round((W - drawW) / 2)

      ctx.save()
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 24)
      ctx.clip()
      ctx.drawImage(postPhotoImg, drawX, curY, drawW, drawH)
      ctx.restore()

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 4
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 24)
      ctx.stroke()

      curY += drawH + 45
    } else {
      curY += 25
    }

    // ৮. মূল বক্তব্য / বডি টেক্সট (অটো-ফিট সাইজ যাতে কখনো স্বাক্ষরের উপর না যায়)
    const footerStartY = H - 560
    const availBodyH = Math.max(300, footerStartY - curY)
    const bodyMaxW = W - 340

    const fontSizes = [44, 40, 36, 32, 28]
    let chosenFont = 36
    let chosenLineH = 58
    let bodyLines: string[] = []

    for (const fs of fontSizes) {
      const lh = Math.round(fs * 1.56)
      ctx.font = `${fs}px 'SolaimanLipi', sans-serif`
      const lines = wrapLines(ctx, item.body.trim(), bodyMaxW)
      if (lines.length * lh <= availBodyH || fs === fontSizes[fontSizes.length - 1]) {
        chosenFont = fs
        chosenLineH = lh
        bodyLines = lines
        break
      }
    }

    ctx.font = `${chosenFont}px 'SolaimanLipi', sans-serif`
    ctx.fillStyle = theme.textMain
    ctx.textAlign = "left"

    for (const line of bodyLines) {
      if (curY + chosenLineH > footerStartY) break
      if (line === "") {
        curY += Math.round(chosenLineH * 0.55)
      } else {
        ctx.fillText(line, 170, curY)
        curY += chosenLineH
      }
    }

    // ৯. নিচের স্বাক্ষর ও সিল সেকশন
    const sigBaseY = H - 250
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.25
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(150, H - 520)
    ctx.lineTo(W - 150, H - 520)
    ctx.stroke()
    ctx.globalAlpha = 1

    const drawSigBlock = (
      cx: number,
      sigImg: HTMLImageElement | null,
      name: string,
      roleTitle: string
    ) => {
      if (allowExternalImages && sigImg) {
        ctx.drawImage(sigImg, cx - 170, sigBaseY - 190, 340, 125)
      }
      ctx.strokeStyle = theme.textMuted
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(cx - 230, sigBaseY - 45)
      ctx.lineTo(cx + 230, sigBaseY - 45)
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = "bold 34px 'SolaimanLipi', sans-serif"
      ctx.fillText(name, cx, sigBaseY + 10)
      ctx.fillStyle = theme.textMuted
      ctx.font = "28px 'SolaimanLipi', sans-serif"
      ctx.fillText(roleTitle, cx, sigBaseY + 52)
    }

    if (item.signatory_mode === "both") {
      drawSigBlock(
        480,
        presSigImg,
        s.presidentNameBn || "সভাপতি",
        `সভাপতি, ${b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`
      )
      drawSigBlock(
        W - 480,
        gsSigImg,
        s.gsNameBn || "সাধারণ সম্পাদক",
        `সাধারণ সম্পাদক, ${b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`
      )
    } else if (item.signatory_mode === "president") {
      drawSigBlock(
        W - 480,
        presSigImg,
        s.presidentNameBn || "সভাপতি",
        `সভাপতি, ${b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`
      )
    } else if (item.signatory_mode === "gs") {
      drawSigBlock(
        W - 480,
        gsSigImg,
        s.gsNameBn || "সাধারণ সম্পাদক",
        `সাধারণ সম্পাদক, ${b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`
      )
    } else if (item.signatory_mode === "custom" && item.custom_signatory_name?.trim()) {
      drawSigBlock(
        W - 480,
        null,
        item.custom_signatory_name.trim(),
        item.custom_signatory_title?.trim() || b.orgNameBn || ""
      )
    }

    // অফিশিয়াল সিল (মাঝে নিচে)
    if (allowExternalImages && sealImg && item.signatory_mode !== "none") {
      ctx.drawImage(sealImg, W / 2 - 120, sigBaseY - 220, 240, 240)
    }

    // ১০. সর্বনিম্ন ওয়েবসাইট ফুটার স্ট্রিপ
    ctx.fillStyle = theme.headerBg
    ctx.fillRect(70, H - 140, W - 140, 70)
    ctx.textAlign = "center"
    ctx.fillStyle = theme.headerText
    ctx.font = "bold 24px sans-serif"
    ctx.fillText(
      `Official Document • ${b.orgNameEn || "MBSTU Reporters' Unity"} • https://mbsturu.me/official-posts`,
      W / 2,
      H - 96
    )

    return canvas
  }

  const exportCanvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("JPEG তৈরি করা যায়নি"))),
        "image/jpeg",
        options?.quality ?? 0.96
      )
    })

  let rawBlob: Blob
  try {
    const canvas = renderCanvas(true)
    rawBlob = await exportCanvasToBlob(canvas)
  } catch {
    // যদি বাইরের কোনো ছবি লিংক CORS ব্লক করে, তখন ছবি ছাড়াই নিরাপদে JPEG তৈরি
    const safeCanvas = renderCanvas(false)
    rawBlob = await exportCanvasToBlob(safeCanvas)
  }

  return await setJpeg300DpiMetadata(rawBlob)
}

export function OfficialPostCard({
  item,
  settings: propSettings,
  previewOnly = false,
}: {
  item: OfficialCardDraft
  settings?: SiteSettings
  previewOnly?: boolean
}) {
  const ctxSettings = useSiteSettings()
  const settings = propSettings || ctxSettings
  const theme = getOfficialDesign(item.design_id)
  const preset = getOfficialPreset(item.post_type)
  const b = settings.branding
  const f = settings.footer
  const s = settings.signatures || {}

  const [downloading, setDownloading] = useState(false)
  const [dlError, setDlError] = useState("")

  async function handleDownloadJpeg() {
    if (downloading) return
    setDownloading(true)
    setDlError("")
    try {
      const blob = await generateOfficialPostA4Jpeg(item, settings, { quality: 0.96 })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      const cleanRef = (item.ref_number || item.post_type || "official-post")
        .replace(/[^a-zA-Z0-9-_]/g, "-")
        .toLowerCase()
      a.href = url
      a.download = `mbsturu-a4-300dpi-${cleanRef}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch (e: any) {
      setDlError(e?.message || "JPEG ডাউনলোড করা যায়নি")
    }
    setDownloading(false)
  }

  const displayPhoto = item.photo_url ? normalizeImageInputUrl(item.photo_url) : ""

  return (
    <div className="space-y-3 w-full">
      {/* A4 অনুপাত প্রিভিউ (210 : 297) */}
      <article
        className="relative w-full max-w-[680px] mx-auto aspect-[210/297] shadow-2xl overflow-hidden flex flex-col justify-between select-text"
        style={{
          backgroundColor: theme.paperBg,
          color: theme.textMain,
          border: `3px solid ${theme.border}`,
        }}
      >
        {/* ভেতরের সূক্ষ্ম বর্ডার */}
        <div
          className="pointer-events-none absolute inset-1.5 border opacity-35"
          style={{ borderColor: theme.accent }}
        />

        {/* মাঝের জলছাপ */}
        {item.show_org_logo && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.05]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.orgLogoUrl || "/logo.png"} alt="" className="w-1/2 object-contain" />
          </div>
        )}

        {/* ১. হেডার */}
        <header
          className="relative z-10 px-3 sm:px-6 py-2.5 sm:py-4 flex items-center justify-between gap-2 border-b-4"
          style={{
            backgroundColor: theme.headerBg,
            color: theme.headerText,
            borderBottomColor: theme.accent,
          }}
        >
          {item.show_org_logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={b.orgLogoUrl || "/logo.png"}
              alt={b.orgNameEn}
              className="size-10 sm:size-16 rounded-full object-cover bg-white p-0.5 shrink-0 shadow"
            />
          ) : (
            <span className="size-10 sm:size-16 shrink-0" />
          )}

          <div className="min-w-0 flex-1 text-center space-y-0.5">
            <h3
              className="font-serif text-xs sm:text-xl font-black leading-tight truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
            </h3>
            <p
              className="text-[8px] sm:text-xs font-bold uppercase tracking-wider opacity-90 truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameEn || "MBSTU Reporters' Unity"}
            </p>
            {item.show_address && (
              <p
                className="text-[7px] sm:text-[10px] opacity-85 line-clamp-1"
                style={{ color: theme.headerText }}
              >
                {f.addressBn} · {f.phone}
              </p>
            )}
          </div>

          {item.show_univ_logo && b.univLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={b.univLogoUrl}
              alt="MBSTU"
              className="size-9 sm:size-14 rounded-full object-cover bg-white p-0.5 shrink-0 shadow"
            />
          ) : (
            <span className="size-9 sm:size-14 shrink-0" />
          )}
        </header>

        {/* ২. মূল কন্টেন্ট */}
        <div className="relative z-10 flex-1 px-4 sm:px-8 py-2.5 sm:py-4 flex flex-col justify-between min-h-0">
          <div className="space-y-2 sm:space-y-3">
            {/* স্মারক নম্বর ও তারিখ */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-xs font-bold border-b pb-1.5"
              style={{ color: theme.textMuted, borderColor: `${theme.border}33` }}
            >
              <span>{item.ref_number ? `স্মারক নং: ${item.ref_number}` : ""}</span>
              <span className="inline-flex items-center gap-1 ml-auto">
                <CalendarDays className="size-3 shrink-0" />
                <span>তারিখ: {item.issue_date}</span>
              </span>
            </div>

            {/* ধরন ব্যাজ */}
            <div className="text-center">
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 sm:px-5 py-0.5 sm:py-1 text-[9px] sm:text-xs font-extrabold shadow-xs"
                style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
              >
                {item.is_pinned && <Pin className="size-2.5 sm:size-3" />}
                <span>{preset.badgeText}</span>
              </span>
            </div>

            {/* শিরোনাম ও উপশিরোনাম */}
            <div className="text-center space-y-1">
              <h2
                className="font-serif text-sm sm:text-2xl font-black leading-snug"
                style={{ color: theme.textMain }}
              >
                {item.title}
              </h2>
              {item.subtitle && (
                <p
                  className="text-[10px] sm:text-sm font-bold leading-snug"
                  style={{ color: theme.accent }}
                >
                  {item.subtitle}
                </p>
              )}
            </div>

            {/* প্রাপক বা সম্মানিত ব্যক্তি বক্স */}
            {item.recipient_name && (
              <div
                className="mx-auto max-w-md rounded-xl border px-3 py-1.5 text-center"
                style={{
                  borderColor: theme.accent,
                  backgroundColor: "rgba(11, 110, 125, 0.06)",
                }}
              >
                <p
                  className="font-bold text-xs sm:text-base"
                  style={{ color: theme.textMain }}
                >
                  {item.recipient_name}
                </p>
                {item.recipient_designation && (
                  <p
                    className="text-[9px] sm:text-xs"
                    style={{ color: theme.textMuted }}
                  >
                    {item.recipient_designation}
                  </p>
                )}
              </div>
            )}

            {/* ঐচ্ছিক ছবি */}
            {displayPhoto && (
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayPhoto}
                  alt={item.title}
                  className="max-h-28 sm:max-h-48 w-auto max-w-full rounded-xl object-contain border-2 shadow-sm"
                  style={{ borderColor: theme.border }}
                />
              </div>
            )}

            {/* মূল লেখা */}
            <div
              className="text-[10px] sm:text-[13.5px] leading-relaxed whitespace-pre-line text-left line-clamp-[12]"
              style={{ color: theme.textMain }}
            >
              {item.body}
            </div>
          </div>

          {/* ৩. স্বাক্ষর ও সিল */}
          {item.signatory_mode !== "none" && (
            <div
              className="mt-2 pt-2 border-t flex items-end justify-between gap-2 text-center"
              style={{ borderColor: `${theme.border}33` }}
            >
              {(item.signatory_mode === "both" || item.signatory_mode === "president") ? (
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="h-6 sm:h-10 flex items-center justify-center">
                    {s.presidentSignatureUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.presidentSignatureUrl}
                        alt="President Signature"
                        className="max-h-full max-w-24 object-contain"
                      />
                    )}
                  </div>
                  <div className="mx-auto w-24 sm:w-36 border-t" style={{ borderColor: theme.textMuted }} />
                  <p className="text-[9px] sm:text-xs font-bold truncate" style={{ color: theme.textMain }}>
                    {s.presidentNameBn || "সভাপতি"}
                  </p>
                  <p className="text-[7.5px] sm:text-[10px] truncate" style={{ color: theme.textMuted }}>
                    সভাপতি, {b.orgNameBn}
                  </p>
                </div>
              ) : (
                <div className="flex-1" />
              )}

              {item.show_seal && s.sealUrl && (
                <div className="shrink-0 px-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.sealUrl}
                    alt="Official Seal"
                    className="size-10 sm:size-16 object-contain opacity-90"
                  />
                </div>
              )}

              {(item.signatory_mode === "both" || item.signatory_mode === "gs") ? (
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="h-6 sm:h-10 flex items-center justify-center">
                    {s.gsSignatureUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.gsSignatureUrl}
                        alt="GS Signature"
                        className="max-h-full max-w-24 object-contain"
                      />
                    )}
                  </div>
                  <div className="mx-auto w-24 sm:w-36 border-t" style={{ borderColor: theme.textMuted }} />
                  <p className="text-[9px] sm:text-xs font-bold truncate" style={{ color: theme.textMain }}>
                    {s.gsNameBn || "সাধারণ সম্পাদক"}
                  </p>
                  <p className="text-[7.5px] sm:text-[10px] truncate" style={{ color: theme.textMuted }}>
                    সাধারণ সম্পাদক, {b.orgNameBn}
                  </p>
                </div>
              ) : item.signatory_mode === "custom" && item.custom_signatory_name ? (
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="h-6 sm:h-10" />
                  <div className="mx-auto w-24 sm:w-36 border-t" style={{ borderColor: theme.textMuted }} />
                  <p className="text-[9px] sm:text-xs font-bold truncate" style={{ color: theme.textMain }}>
                    {item.custom_signatory_name}
                  </p>
                  <p className="text-[7.5px] sm:text-[10px] truncate" style={{ color: theme.textMuted }}>
                    {item.custom_signatory_title || b.orgNameBn}
                  </p>
                </div>
              ) : (
                <div className="flex-1" />
              )}
            </div>
          )}
        </div>

        {/* ৪. ফুটার স্ট্রিপ */}
        <footer
          className="relative z-10 py-1 sm:py-1.5 px-3 text-center text-[7px] sm:text-[10px] font-bold tracking-wide"
          style={{ backgroundColor: theme.headerBg, color: theme.headerText }}
        >
          Official Document · {b.orgNameEn || "MBSTU Reporters' Unity"} · https://mbsturu.me/official-posts
        </footer>
      </article>

      {/* ডাউনলোড ও সংবাদ লিংক বাটন */}
      {!previewOnly && (
        <div className="max-w-[680px] mx-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadJpeg}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-4 py-2.5 text-xs font-bold shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <Download className="size-4" />
            <span>
              {downloading
                ? "A4 300 DPI JPEG তৈরি হচ্ছে..."
                : "A4 ডাউনলোড করুন (300 DPI JPEG)"}
            </span>
          </button>

          {item.post_id && (
            <Link
              href={`/post/${item.post_id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] text-[var(--theme-text-title)] px-4 py-2.5 text-xs font-bold transition"
            >
              <FileCheck2 className="size-4 text-[var(--theme-brand)]" />
              <span>সংবাদ আকারে পড়ুন</span>
              <ExternalLink className="size-3.5" />
            </Link>
          )}
        </div>
      )}

      {dlError && (
        <p className="text-center text-xs font-bold text-rose-500">{dlError}</p>
      )}
    </div>
  )
}
