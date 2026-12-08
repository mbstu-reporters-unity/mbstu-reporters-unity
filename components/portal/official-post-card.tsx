"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Download, ExternalLink, Pin, CalendarDays, FileCheck2 } from "lucide-react"
import {
  OFFICIAL_FONTS,
  getOfficialDesign,
  getOfficialPreset,
  type OfficialPostItem,
  type OfficialPreset,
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

function resolveSafePhotoUrl(src?: string | null): string {
  const t = (src || "").trim()
  if (!t) return ""
  if (t.startsWith("data:") || t.startsWith("blob:")) return t
  return normalizeImageInputUrl(t)
}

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
  const clean = resolveSafePhotoUrl(src)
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
 * ৪টি লেটারহেড ডিজাইন, কাস্টম ফন্ট ও ছবির ক্যাপশন সাপোর্টসহ
 */
export async function generateOfficialPostA4Jpeg(
  item: OfficialCardDraft,
  settings: SiteSettings,
  options?: { quality?: number; localPhotoSrc?: string | null; presets?: OfficialPreset[] }
): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {})
  }

  const theme = getOfficialDesign(item.design_id)
  const layoutId = item.layout_id || "band_pad"
  const fontStack = item.font_family || OFFICIAL_FONTS[0].cssFont
  const preset = getOfficialPreset(item.post_type, options?.presets)
  const badgeLabel = item.custom_badge_text?.trim() || preset.badgeText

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

    const orgNameBn = b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
    const orgNameEn = (b.orgNameEn || "MBSTU Reporters' Unity").toUpperCase()
    const addrLine = b.orgNameBn
      ? f.addressBn || "সন্তোষ, টাঙ্গাইল-১৯০২"
      : f.addressEn || "Santosh, Tangail-1902"
    const contactLine = `ফোন: ${f.phone || ""}   |   ইমেইল: ${f.email || ""}`

    // ১. পেজ ব্যাকগ্রাউন্ড
    ctx.fillStyle = theme.paperBg
    ctx.fillRect(0, 0, W, H)

    let leftMargin = 150
    let rightMargin = W - 150

    // ২. ৪টি আলাদা লেটারহেড বর্ডার ও হেডার রেন্ডারিং
    if (layoutId === "classic_seal_ruled") {
      // লেআউট ২: বাম স্পাইন + কেন্দ্রীয় লোগো + ডাবল হরাইজন্টাল রুল
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 6
      ctx.strokeRect(52, 52, W - 104, H - 104)

      ctx.fillStyle = theme.accent
      ctx.fillRect(52, 52, 26, H - 104)

      leftMargin = 165
      rightMargin = W - 150

      if (allowExternalImages && orgLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(W / 2, 175, 92, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = theme.accent
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(orgLogoImg, W / 2 - 86, 89, 172, 172)
        ctx.restore()
      }

      if (allowExternalImages && univLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(W - 210, 175, 76, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = theme.border
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(univLogoImg, W - 282, 103, 144, 144)
        ctx.restore()
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 68px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 326)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 30px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 376)

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `24px ${fontStack}`
        ctx.fillText(`${addrLine}  ·  ${contactLine}`, W / 2, 424)
      }

      // ডাবল রুল ডিভাইডার
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(leftMargin, 464)
      ctx.lineTo(rightMargin, 464)
      ctx.stroke()

      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(leftMargin, 478)
      ctx.lineTo(rightMargin, 478)
      ctx.stroke()
    } else if (layoutId === "corner_crest_frame") {
      // লেআউট ৩: রাজকীয় কর্নার-বর্ডার ও আর্কাইভাল সনদ ফ্রেম
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 4
      ctx.strokeRect(64, 64, W - 128, H - 128)

      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.45
      ctx.lineWidth = 2
      ctx.strokeRect(86, 86, W - 172, H - 172)
      ctx.globalAlpha = 1

      // ৪ কোণায় L-আকৃতির কর্নার ব্র্যাকেট
      const cLen = 155
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 18
      const corners = [
        [54, 54, 1, 1],
        [W - 54, 54, -1, 1],
        [54, H - 54, 1, -1],
        [W - 54, H - 54, -1, -1],
      ]
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath()
        ctx.moveTo(cx, cy + dy * cLen)
        ctx.lineTo(cx, cy)
        ctx.lineTo(cx + dx * cLen, cy)
        ctx.stroke()
      }

      // হেডার আর্কাইভাল ব্যান্ড
      ctx.fillStyle = "rgba(11, 110, 125, 0.06)"
      drawRoundedRect(ctx, 120, 115, W - 240, 345, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      if (allowExternalImages && orgLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(265, 288, 102, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = theme.accent
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(orgLogoImg, 169, 192, 192, 192)
        ctx.restore()
      }

      if (allowExternalImages && univLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(W - 265, 288, 96, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = theme.accent
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(univLogoImg, W - 355, 198, 180, 180)
        ctx.restore()
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.accent
      ctx.font = "bold 26px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 200)

      ctx.fillStyle = theme.textMain
      ctx.font = `bold 66px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 280)

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `24px ${fontStack}`
        ctx.fillText(addrLine, W / 2, 345)
        ctx.fillText(contactLine, W / 2, 392)
      }
    } else if (layoutId === "modern_sidebar_press") {
      // লেআউট ৪: আধুনিক সাইড-স্পাইন ও অ্যাসিমেট্রিক প্রেস প্যাড
      const spineColor = theme.isDarkHeader ? theme.headerBg : theme.accent
      ctx.fillStyle = spineColor
      ctx.fillRect(0, 0, 74, H)

      ctx.fillStyle = theme.accent
      ctx.fillRect(74, 0, 10, H)

      ctx.strokeStyle = theme.border
      ctx.globalAlpha = 0.25
      ctx.lineWidth = 3
      ctx.strokeRect(84, 38, W - 122, H - 76)
      ctx.globalAlpha = 1

      leftMargin = 165
      rightMargin = W - 120

      let textStartX = 165
      if (allowExternalImages && orgLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(245, 215, 86, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = spineColor
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(orgLogoImg, 165, 135, 160, 160)
        ctx.restore()
        textStartX = 360
      }

      ctx.textAlign = "left"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 58px ${fontStack}`
      ctx.fillText(orgNameBn, textStartX, 202)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 28px sans-serif"
      ctx.fillText(orgNameEn, textStartX, 250)

      if (allowExternalImages && univLogoImg) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(W - 195, 195, 70, 0, Math.PI * 2)
        ctx.fillStyle = "#ffffff"
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = theme.border
        ctx.stroke()
        ctx.clip()
        ctx.drawImage(univLogoImg, W - 260, 130, 130, 130)
        ctx.restore()
      }

      if (item.show_address) {
        ctx.textAlign = "left"
        ctx.fillStyle = theme.textMuted
        ctx.font = `24px ${fontStack}`
        ctx.fillText(`${addrLine}   ·   ${contactLine}`, textStartX, 302)
      }

      ctx.fillStyle = spineColor
      ctx.fillRect(leftMargin, 375, rightMargin - leftMargin, 10)
    } else {
      // লেআউট ১ (ডিফল্ট): বিদ্যমান ক্লাসিক হেডার ব্যান্ড প্যাড
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 10
      ctx.strokeRect(48, 48, W - 96, H - 96)

      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.35
      ctx.lineWidth = 3
      ctx.strokeRect(68, 68, W - 136, H - 136)
      ctx.globalAlpha = 1

      const headerH = 390
      ctx.fillStyle = theme.headerBg
      ctx.fillRect(70, 70, W - 140, headerH)

      ctx.fillStyle = theme.accent
      ctx.fillRect(70, 70 + headerH, W - 140, 8)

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

      ctx.textAlign = "center"
      ctx.fillStyle = theme.headerText
      ctx.font = `bold 74px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 215)

      ctx.font = "bold 36px sans-serif"
      ctx.globalAlpha = 0.9
      ctx.fillText(orgNameEn, W / 2, 278)
      ctx.globalAlpha = 1

      if (item.show_address) {
        ctx.font = `28px ${fontStack}`
        ctx.globalAlpha = 0.88
        ctx.fillText(addrLine, W / 2, 345)
        ctx.font = `26px ${fontStack}`
        ctx.fillText(contactLine, W / 2, 398)
        ctx.globalAlpha = 1
      }
    }

    // মাঝের জলছাপ (Watermark)
    if (allowExternalImages && orgLogoImg) {
      ctx.save()
      ctx.globalAlpha = 0.05
      ctx.drawImage(orgLogoImg, W / 2 - 480, H / 2 - 420, 960, 960)
      ctx.restore()
    }

    // ৩. স্মারক নম্বর ও তারিখ
    let curY = layoutId === "modern_sidebar_press" ? 465 : 545
    ctx.font = `bold 34px ${fontStack}`
    ctx.fillStyle = theme.textMuted
    if (item.ref_number?.trim()) {
      ctx.textAlign = "left"
      ctx.fillText(`স্মারক নং: ${item.ref_number.trim()}`, leftMargin, curY)
    }
    ctx.textAlign = "right"
    ctx.fillText(`তারিখ: ${item.issue_date}`, rightMargin, curY)

    curY += 38
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.25
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(leftMargin, curY)
    ctx.lineTo(rightMargin, curY)
    ctx.stroke()
    ctx.globalAlpha = 1

    // ৪. ধরন ব্যাজ
    curY += 64
    ctx.font = `bold 34px ${fontStack}`
    const badgeW = Math.min(1480, ctx.measureText(badgeLabel).width + 120)
    const badgeX =
      layoutId === "modern_sidebar_press" ? leftMargin : (W - badgeW) / 2
    ctx.fillStyle = theme.badgeBg
    drawRoundedRect(
      ctx,
      badgeX,
      curY,
      badgeW,
      74,
      layoutId === "classic_seal_ruled" ? 14 : 37
    )
    ctx.fill()

    ctx.fillStyle = theme.badgeText
    ctx.textAlign = "center"
    ctx.fillText(badgeLabel, badgeX + badgeW / 2, curY + 49)
    curY += 132

    // ৫. শিরোনাম ও উপশিরোনাম
    const titleAlign: CanvasTextAlign =
      layoutId === "modern_sidebar_press" ? "left" : "center"
    const titleX = layoutId === "modern_sidebar_press" ? leftMargin : W / 2
    const titleMaxW = rightMargin - leftMargin - 20

    ctx.fillStyle = theme.textMain
    ctx.font = `bold 60px ${fontStack}`
    const titleLines = wrapLines(ctx, item.title.trim(), titleMaxW)
    ctx.textAlign = titleAlign
    for (const line of titleLines) {
      ctx.fillText(line, titleX, curY)
      curY += 78
    }

    if (item.subtitle?.trim()) {
      curY += 6
      ctx.fillStyle = theme.accent
      ctx.font = `bold 36px ${fontStack}`
      const subLines = wrapLines(ctx, item.subtitle.trim(), titleMaxW)
      for (const line of subLines) {
        ctx.fillText(line, titleX, curY)
        curY += 50
      }
    }

    // ৬. ঐচ্ছিক প্রাপক / সম্মাননা বক্স
    if (item.recipient_name?.trim()) {
      curY += 18
      const boxW = rightMargin - leftMargin - 140
      const boxX = (leftMargin + rightMargin - boxW) / 2
      const boxH = item.recipient_designation?.trim() ? 145 : 95
      ctx.fillStyle = "rgba(11, 110, 125, 0.08)"
      drawRoundedRect(ctx, boxX, curY, boxW, boxH, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 42px ${fontStack}`
      ctx.fillText(item.recipient_name.trim(), (leftMargin + rightMargin) / 2, curY + 58)
      if (item.recipient_designation?.trim()) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `30px ${fontStack}`
        ctx.fillText(
          item.recipient_designation.trim(),
          (leftMargin + rightMargin) / 2,
          curY + 110
        )
      }
      curY += boxH + 28
    }

    // ৭. ঐচ্ছিক ছবি ও ছবির ক্যাপশন
    if (allowExternalImages && postPhotoImg) {
      curY += 14
      const maxImgW = 1480
      const maxImgH = 600
      const ratio = Math.min(maxImgW / postPhotoImg.width, maxImgH / postPhotoImg.height)
      const drawW = Math.round(postPhotoImg.width * ratio)
      const drawH = Math.round(postPhotoImg.height * ratio)
      const drawX = Math.round((leftMargin + rightMargin - drawW) / 2)

      ctx.save()
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 24)
      ctx.clip()
      ctx.drawImage(postPhotoImg, drawX, curY, drawW, drawH)
      ctx.restore()

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 4
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 24)
      ctx.stroke()

      curY += drawH + 34

      if (item.photo_caption?.trim()) {
        ctx.textAlign = "center"
        ctx.fillStyle = theme.textMuted
        ctx.font = `italic 28px ${fontStack}`
        const capLines = wrapLines(ctx, `ছবি: ${item.photo_caption.trim()}`, rightMargin - leftMargin - 80)
        for (const cl of capLines) {
          ctx.fillText(cl, (leftMargin + rightMargin) / 2, curY)
          curY += 38
        }
        curY += 14
      } else {
        curY += 14
      }
    } else {
      curY += 22
    }

    // ৮. মূল বক্তব্য / বডি টেক্সট (অটো-ফিট সাইজ যাতে কখনো স্বাক্ষরের উপর না যায়)
    const footerStartY = H - 560
    const availBodyH = Math.max(280, footerStartY - curY)
    const bodyMaxW = rightMargin - leftMargin - 40

    const fontSizes = [44, 40, 36, 32, 28, 24]
    let chosenFont = 36
    let chosenLineH = 56
    let bodyLines: string[] = []

    for (const fs of fontSizes) {
      const lh = Math.round(fs * 1.56)
      ctx.font = `${fs}px ${fontStack}`
      const lines = wrapLines(ctx, item.body.trim(), bodyMaxW)
      if (lines.length * lh <= availBodyH || fs === fontSizes[fontSizes.length - 1]) {
        chosenFont = fs
        chosenLineH = lh
        bodyLines = lines
        break
      }
    }

    ctx.font = `${chosenFont}px ${fontStack}`
    ctx.fillStyle = theme.textMain
    ctx.textAlign = "left"

    for (const line of bodyLines) {
      if (curY + chosenLineH > footerStartY) break
      if (line === "") {
        curY += Math.round(chosenLineH * 0.55)
      } else {
        ctx.fillText(line, leftMargin + 20, curY)
        curY += chosenLineH
      }
    }

    // ৯. নিচের স্বাক্ষর ও সিল সেকশন
    const sigBaseY = H - 250
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.25
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(leftMargin, H - 520)
    ctx.lineTo(rightMargin, H - 520)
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
      ctx.font = `bold 34px ${fontStack}`
      ctx.fillText(name, cx, sigBaseY + 10)
      ctx.fillStyle = theme.textMuted
      ctx.font = `28px ${fontStack}`
      ctx.fillText(roleTitle, cx, sigBaseY + 52)
    }

    const leftSigX = leftMargin + 320
    const rightSigX = rightMargin - 320

    if (item.signatory_mode === "both") {
      drawSigBlock(
        leftSigX,
        presSigImg,
        s.presidentNameBn || "সভাপতি",
        `সভাপতি, ${orgNameBn}`
      )
      drawSigBlock(
        rightSigX,
        gsSigImg,
        s.gsNameBn || "সাধারণ সম্পাদক",
        `সাধারণ সম্পাদক, ${orgNameBn}`
      )
    } else if (item.signatory_mode === "president") {
      drawSigBlock(
        rightSigX,
        presSigImg,
        s.presidentNameBn || "সভাপতি",
        `সভাপতি, ${orgNameBn}`
      )
    } else if (item.signatory_mode === "gs") {
      drawSigBlock(
        rightSigX,
        gsSigImg,
        s.gsNameBn || "সাধারণ সম্পাদক",
        `সাধারণ সম্পাদক, ${orgNameBn}`
      )
    } else if (item.signatory_mode === "custom" && item.custom_signatory_name?.trim()) {
      drawSigBlock(
        rightSigX,
        null,
        item.custom_signatory_name.trim(),
        item.custom_signatory_title?.trim() || orgNameBn
      )
    }

    if (allowExternalImages && sealImg && item.signatory_mode !== "none") {
      const sealX = Math.round((leftMargin + rightMargin) / 2 - 120)
      ctx.drawImage(sealImg, sealX, sigBaseY - 220, 240, 240)
    }

    // ১০. সর্বনিম্ন ওয়েবসাইট ফুটার স্ট্রিপ
    const footX = layoutId === "modern_sidebar_press" ? 84 : 70
    const footW = layoutId === "modern_sidebar_press" ? W - 122 : W - 140
    const footBg =
      layoutId === "classic_seal_ruled" || layoutId === "corner_crest_frame"
        ? theme.accent
        : theme.headerBg
    const footText =
      layoutId === "classic_seal_ruled" || layoutId === "corner_crest_frame"
        ? "#ffffff"
        : theme.headerText

    ctx.fillStyle = footBg
    ctx.fillRect(footX, H - 140, footW, 70)
    ctx.textAlign = "center"
    ctx.fillStyle = footText
    ctx.font = "bold 24px sans-serif"
    ctx.fillText(
      `Official Document • ${b.orgNameEn || "MBSTU Reporters' Unity"} • https://mbsturu.me/official-posts`,
      footX + footW / 2,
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
    const safeCanvas = renderCanvas(false)
    rawBlob = await exportCanvasToBlob(safeCanvas)
  }

  return await setJpeg300DpiMetadata(rawBlob)
}

export function OfficialPostCard({
  item,
  settings: propSettings,
  presets,
  previewOnly = false,
  hideReadLink = false,
  cardHref,
  maxWidthClass = "max-w-[680px]",
}: {
  item: OfficialCardDraft
  settings?: SiteSettings
  presets?: OfficialPreset[]
  previewOnly?: boolean
  hideReadLink?: boolean
  cardHref?: string
  maxWidthClass?: string
}) {
  const ctxSettings = useSiteSettings()
  const settings = propSettings || ctxSettings
  const theme = getOfficialDesign(item.design_id)
  const layoutId = item.layout_id || "band_pad"
  const fontFamily = item.font_family || OFFICIAL_FONTS[0].cssFont
  const preset = getOfficialPreset(item.post_type, presets)
  const badgeText = item.custom_badge_text?.trim() || preset.badgeText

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
      const blob = await generateOfficialPostA4Jpeg(item, settings, {
        quality: 0.96,
        presets,
      })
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

  const displayPhoto = resolveSafePhotoUrl(item.photo_url)
  const bodyLen = (item.body || "").length
  const bodySizeCls =
    bodyLen > 750
      ? "text-[8.5px] sm:text-[11.5px] leading-[1.45]"
      : bodyLen > 420
        ? "text-[9.5px] sm:text-[12.5px] leading-[1.52]"
        : "text-[10.5px] sm:text-[13.5px] leading-[1.6]"

  const isSidebarLayout = layoutId === "modern_sidebar_press"
  const isRuledLayout = layoutId === "classic_seal_ruled"
  const isCornerLayout = layoutId === "corner_crest_frame"

  const cardElement = (
    <article
      className={`relative w-full ${maxWidthClass} mx-auto aspect-[210/297] shadow-2xl overflow-hidden flex flex-col justify-between select-text`}
      style={{
        backgroundColor: theme.paperBg,
        color: theme.textMain,
        fontFamily,
        border: isSidebarLayout
          ? `1.5px solid ${theme.border}`
          : `3px solid ${theme.border}`,
      }}
    >
      {/* লেআউট ২ ও ৪: বাম পাশের উল্লম্ব স্পাইন */}
      {isRuledLayout && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1.5 sm:w-2.5 z-20"
          style={{ backgroundColor: theme.accent }}
        />
      )}
      {isSidebarLayout && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 sm:w-5 z-20 flex"
          style={{ backgroundColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}
        >
          <span
            className="ml-auto h-full w-0.5 sm:w-1"
            style={{ backgroundColor: theme.accent }}
          />
        </div>
      )}

      {/* লেআউট ১ ও ৩: ভেতরের সূক্ষ্ম বর্ডার */}
      {!isSidebarLayout && (
        <div
          className="pointer-events-none absolute inset-1.5 border opacity-35"
          style={{ borderColor: theme.accent }}
        />
      )}

      {/* লেআউট ৩: চার কোণায় রাজকীয় L-কর্নার ব্র্যাকেট */}
      {isCornerLayout && (
        <>
          <span
            className="pointer-events-none absolute top-1 left-1 size-5 sm:size-8 border-t-4 border-l-4 z-20"
            style={{ borderColor: theme.accent }}
          />
          <span
            className="pointer-events-none absolute top-1 right-1 size-5 sm:size-8 border-t-4 border-r-4 z-20"
            style={{ borderColor: theme.accent }}
          />
          <span
            className="pointer-events-none absolute bottom-1 left-1 size-5 sm:size-8 border-b-4 border-l-4 z-20"
            style={{ borderColor: theme.accent }}
          />
          <span
            className="pointer-events-none absolute bottom-1 right-1 size-5 sm:size-8 border-b-4 border-r-4 z-20"
            style={{ borderColor: theme.accent }}
          />
        </>
      )}

      {/* মাঝের জলছাপ */}
      {item.show_org_logo && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.05]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.orgLogoUrl || "/logo.png"} alt="" className="w-1/2 object-contain" />
        </div>
      )}

      {/* ==================== ১. হেডার (৪টি আলাদা ডিজাইন) ==================== */}
      {isRuledLayout ? (
        <header
          className="relative z-10 pl-5 pr-4 sm:pl-10 sm:pr-8 pt-3 sm:pt-5 pb-2.5 sm:pb-3.5 text-center space-y-1"
          style={{ color: theme.textMain }}
        >
          <div className="relative flex items-center justify-center">
            {item.show_org_logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.orgLogoUrl || "/logo.png"}
                alt={b.orgNameEn}
                className="size-10 sm:size-15 rounded-full object-cover bg-white p-0.5 border-2 shadow"
                style={{ borderColor: theme.accent }}
              />
            )}
            {item.show_univ_logo && b.univLogoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.univLogoUrl}
                alt="MBSTU"
                className="absolute right-0 top-0 size-8 sm:size-12 rounded-full object-cover bg-white p-0.5 border shadow"
                style={{ borderColor: theme.border }}
              />
            )}
          </div>
          <h3 className="font-serif text-xs sm:text-xl font-black leading-tight truncate">
            {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
          </h3>
          <p
            className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider truncate"
            style={{ color: theme.accent }}
          >
            {b.orgNameEn || "MBSTU Reporters' Unity"}
          </p>
          {item.show_address && (
            <p className="text-[7px] sm:text-[10px] line-clamp-1" style={{ color: theme.textMuted }}>
              {f.addressBn} · {f.phone}
            </p>
          )}
          <div className="pt-1 space-y-0.5">
            <div className="h-[3px] w-full" style={{ backgroundColor: theme.border }} />
            <div className="h-[1.5px] w-full" style={{ backgroundColor: theme.accent }} />
          </div>
        </header>
      ) : isCornerLayout ? (
        <header className="relative z-10 px-4 sm:px-8 pt-3.5 sm:pt-5">
          <div
            className="rounded-xl border px-3 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2"
            style={{
              borderColor: theme.accent,
              backgroundColor: "rgba(11, 110, 125, 0.06)",
            }}
          >
            {item.show_org_logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.orgLogoUrl || "/logo.png"}
                alt={b.orgNameEn}
                className="size-9 sm:size-14 rounded-full object-cover bg-white p-0.5 border-2 shrink-0 shadow"
                style={{ borderColor: theme.accent }}
              />
            ) : (
              <span className="size-9 sm:size-14 shrink-0" />
            )}

            <div className="min-w-0 flex-1 text-center space-y-0.5">
              <p
                className="text-[7.5px] sm:text-[10px] font-extrabold uppercase tracking-widest truncate"
                style={{ color: theme.accent }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              <h3
                className="font-serif text-xs sm:text-xl font-black leading-tight truncate"
                style={{ color: theme.textMain }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              {item.show_address && (
                <p className="text-[7px] sm:text-[10px] line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.univLogoUrl}
                alt="MBSTU"
                className="size-9 sm:size-14 rounded-full object-cover bg-white p-0.5 border-2 shrink-0 shadow"
                style={{ borderColor: theme.accent }}
              />
            ) : (
              <span className="size-9 sm:size-14 shrink-0" />
            )}
          </div>
        </header>
      ) : isSidebarLayout ? (
        <header className="relative z-10 pl-5 pr-3 sm:pl-9 sm:pr-7 pt-3 sm:pt-5 pb-2">
          <div
            className="flex items-center justify-between gap-2.5 pb-2 border-b-4"
            style={{ borderBottomColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}
          >
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              {item.show_org_logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={b.orgLogoUrl || "/logo.png"}
                  alt={b.orgNameEn}
                  className="size-10 sm:size-14 rounded-full object-cover bg-white p-0.5 border-2 shrink-0 shadow"
                  style={{ borderColor: theme.accent }}
                />
              )}
              <div className="min-w-0 flex-1 text-left space-y-0.5">
                <h3
                  className="font-serif text-xs sm:text-lg font-black leading-tight truncate"
                  style={{ color: theme.textMain }}
                >
                  {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
                </h3>
                <p
                  className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider truncate"
                  style={{ color: theme.accent }}
                >
                  {b.orgNameEn || "MBSTU Reporters' Unity"}
                </p>
                {item.show_address && (
                  <p className="text-[7px] sm:text-[10px] line-clamp-1" style={{ color: theme.textMuted }}>
                    {f.addressBn} · {f.phone}
                  </p>
                )}
              </div>
            </div>

            {item.show_univ_logo && b.univLogoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.univLogoUrl}
                alt="MBSTU"
                className="size-8 sm:size-12 rounded-full object-cover bg-white p-0.5 border shrink-0 shadow"
                style={{ borderColor: theme.border }}
              />
            )}
          </div>
        </header>
      ) : (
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
      )}

      {/* ==================== ২. মূল কন্টেন্ট ==================== */}
      <div
        className={`relative z-10 flex-1 ${
          isSidebarLayout
            ? "pl-5 pr-3 sm:pl-9 sm:pr-7"
            : isRuledLayout
              ? "pl-5 pr-4 sm:pl-10 sm:pr-8"
              : "px-4 sm:px-8"
        } py-2 sm:py-3.5 flex flex-col justify-between min-h-0`}
      >
        <div className="space-y-1.5 sm:space-y-2.5 min-h-0">
          {/* স্মারক নম্বর ও তারিখ */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-[8.5px] sm:text-xs font-bold border-b pb-1"
            style={{ color: theme.textMuted, borderColor: `${theme.border}33` }}
          >
            <span>{item.ref_number ? `স্মারক নং: ${item.ref_number}` : ""}</span>
            <span className="inline-flex items-center gap-1 ml-auto">
              <CalendarDays className="size-2.5 sm:size-3 shrink-0" />
              <span>তারিখ: {item.issue_date}</span>
            </span>
          </div>

          {/* ধরন ব্যাজ */}
          <div className={isSidebarLayout ? "text-left" : "text-center"}>
            <span
              className={`inline-flex items-center gap-1 ${
                isRuledLayout ? "rounded-md" : "rounded-full"
              } px-2.5 sm:px-5 py-0.5 sm:py-1 text-[8.5px] sm:text-xs font-extrabold shadow-xs`}
              style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
            >
              {item.is_pinned && <Pin className="size-2.5 sm:size-3" />}
              <span>{badgeText}</span>
            </span>
          </div>

          {/* শিরোনাম ও উপশিরোনাম */}
          <div className={`${isSidebarLayout ? "text-left" : "text-center"} space-y-0.5 sm:space-y-1`}>
            <h2
              className="font-serif text-[13px] sm:text-[22px] font-black leading-snug"
              style={{ color: theme.textMain }}
            >
              {item.title}
            </h2>
            {item.subtitle && (
              <p
                className="text-[9.5px] sm:text-sm font-bold leading-snug"
                style={{ color: theme.accent }}
              >
                {item.subtitle}
              </p>
            )}
          </div>

          {/* প্রাপক বা সম্মানিত ব্যক্তি বক্স */}
          {item.recipient_name && (
            <div
              className="mx-auto max-w-md rounded-xl border px-3 py-1 sm:py-1.5 text-center"
              style={{
                borderColor: theme.accent,
                backgroundColor: "rgba(11, 110, 125, 0.06)",
              }}
            >
              <p
                className="font-bold text-[11px] sm:text-base"
                style={{ color: theme.textMain }}
              >
                {item.recipient_name}
              </p>
              {item.recipient_designation && (
                <p
                  className="text-[8.5px] sm:text-xs"
                  style={{ color: theme.textMuted }}
                >
                  {item.recipient_designation}
                </p>
              )}
            </div>
          )}

          {/* ঐচ্ছিক ছবি ও ক্যাপশন */}
          {displayPhoto && (
            <figure className="flex flex-col items-center space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayPhoto}
                alt={item.photo_caption || item.title}
                className="max-h-24 sm:max-h-44 w-auto max-w-full rounded-xl object-contain border-2 shadow-sm"
                style={{ borderColor: theme.border }}
              />
              {item.photo_caption && (
                <figcaption
                  className="text-[8px] sm:text-[11px] italic font-semibold text-center px-2"
                  style={{ color: theme.textMuted }}
                >
                  ছবি: {item.photo_caption}
                </figcaption>
              )}
            </figure>
          )}

          {/* মূল লেখা */}
          <div
            className={`whitespace-pre-line text-left ${bodySizeCls}`}
            style={{ color: theme.textMain }}
          >
            {item.body}
          </div>
        </div>

        {/* ==================== ৩. স্বাক্ষর ও সিল ==================== */}
        {item.signatory_mode !== "none" && (
          <div
            className="mt-2 pt-2 border-t flex items-end justify-between gap-2 text-center shrink-0"
            style={{ borderColor: `${theme.border}33` }}
          >
            {item.signatory_mode === "both" || item.signatory_mode === "president" ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-5 sm:h-10 flex items-center justify-center">
                  {s.presidentSignatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.presidentSignatureUrl}
                      alt="President Signature"
                      className="max-h-full max-w-24 object-contain"
                    />
                  )}
                </div>
                <div
                  className="mx-auto w-20 sm:w-36 border-t"
                  style={{ borderColor: theme.textMuted }}
                />
                <p
                  className="text-[8.5px] sm:text-xs font-bold truncate"
                  style={{ color: theme.textMain }}
                >
                  {s.presidentNameBn || "সভাপতি"}
                </p>
                <p
                  className="text-[7px] sm:text-[10px] truncate"
                  style={{ color: theme.textMuted }}
                >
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
                  className="size-9 sm:size-15 object-contain opacity-90"
                />
              </div>
            )}

            {item.signatory_mode === "both" || item.signatory_mode === "gs" ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-5 sm:h-10 flex items-center justify-center">
                  {s.gsSignatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.gsSignatureUrl}
                      alt="GS Signature"
                      className="max-h-full max-w-24 object-contain"
                    />
                  )}
                </div>
                <div
                  className="mx-auto w-20 sm:w-36 border-t"
                  style={{ borderColor: theme.textMuted }}
                />
                <p
                  className="text-[8.5px] sm:text-xs font-bold truncate"
                  style={{ color: theme.textMain }}
                >
                  {s.gsNameBn || "সাধারণ সম্পাদক"}
                </p>
                <p
                  className="text-[7px] sm:text-[10px] truncate"
                  style={{ color: theme.textMuted }}
                >
                  সাধারণ সম্পাদক, {b.orgNameBn}
                </p>
              </div>
            ) : item.signatory_mode === "custom" && item.custom_signatory_name ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-5 sm:h-10" />
                <div
                  className="mx-auto w-20 sm:w-36 border-t"
                  style={{ borderColor: theme.textMuted }}
                />
                <p
                  className="text-[8.5px] sm:text-xs font-bold truncate"
                  style={{ color: theme.textMain }}
                >
                  {item.custom_signatory_name}
                </p>
                <p
                  className="text-[7px] sm:text-[10px] truncate"
                  style={{ color: theme.textMuted }}
                >
                  {item.custom_signatory_title || b.orgNameBn}
                </p>
              </div>
            ) : (
              <div className="flex-1" />
            )}
          </div>
        )}
      </div>

      {/* ==================== ৪. ফুটার স্ট্রিপ ==================== */}
      <footer
        className={`relative z-10 py-1 sm:py-1.5 ${
          isSidebarLayout ? "pl-5 pr-3 sm:pl-9 sm:pr-7" : "px-3"
        } text-center text-[6.5px] sm:text-[10px] font-bold tracking-wide`}
        style={{
          backgroundColor:
            isRuledLayout || isCornerLayout ? theme.accent : theme.headerBg,
          color: isRuledLayout || isCornerLayout ? "#ffffff" : theme.headerText,
        }}
      >
        Official Document · {b.orgNameEn || "MBSTU Reporters' Unity"} · https://mbsturu.me/official-posts
      </footer>
    </article>
  )

  return (
    <div className="space-y-3 w-full">
      {cardHref ? (
        <Link href={cardHref} className="block transition hover:opacity-95">
          {cardElement}
        </Link>
      ) : (
        cardElement
      )}

      {/* ডাউনলোড ও সংবাদ লিংক বাটন */}
      {!previewOnly && (
        <div className={`${maxWidthClass} mx-auto flex flex-wrap items-center justify-between gap-2 pt-1`}>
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

          {!hideReadLink && item.post_id && (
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
