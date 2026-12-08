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
      bytes[6] === 0x4a &&
      bytes[7] === 0x46 &&
      bytes[8] === 0x49 &&
      bytes[9] === 0x46 &&
      bytes[10] === 0x00
    ) {
      bytes[13] = 1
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

function drawUnclippedLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxSize: number,
  borderColor?: string
) {
  ctx.save()
  const pad = 12
  const r = maxSize / 2 + pad
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  if (borderColor) {
    ctx.strokeStyle = borderColor
    ctx.lineWidth = 4
    ctx.stroke()
  }

  const ratio = Math.min(maxSize / img.width, maxSize / img.height)
  const drawW = Math.round(img.width * ratio)
  const drawH = Math.round(img.height * ratio)
  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH)
  ctx.restore()
}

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

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"

    const orgNameBn = b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
    const orgNameEn = (b.orgNameEn || "MBSTU Reporters' Unity").toUpperCase()
    const addrLine = b.orgNameBn
      ? f.addressBn || "সন্তোষ, টাঙ্গাইল-১৯০২"
      : f.addressEn || "Santosh, Tangail-1902"
    const contactLine = `ফোন: ${f.phone || ""}   |   ইমেইল: ${f.email || ""}`

    ctx.fillStyle = theme.paperBg
    ctx.fillRect(0, 0, W, H)

    let leftMargin = 150
    let rightMargin = W - 150
    let headerBottomY = 480

    // ৮টি লেটারহেড ডিজাইনের ক্যানভাস রেন্ডারিং
    if (layoutId === "classic_seal_ruled") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 6
      ctx.strokeRect(52, 52, W - 104, H - 104)

      ctx.fillStyle = theme.accent
      ctx.fillRect(52, 52, 26, H - 104)

      leftMargin = 175
      rightMargin = W - 150

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, W / 2, 195, 205, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 220, 195, 165, theme.border)
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 76px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 350)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 34px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 404)

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `28px ${fontStack}`
        ctx.fillText(`${addrLine}  ·  ${contactLine}`, W / 2, 456)
      }

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(leftMargin, 498)
      ctx.lineTo(rightMargin, 498)
      ctx.stroke()

      headerBottomY = 530
    } else if (layoutId === "corner_crest_frame") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 5
      ctx.strokeRect(60, 60, W - 120, H - 120)

      const cLen = 170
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

      ctx.fillStyle = "rgba(11, 110, 125, 0.08)"
      drawRoundedRect(ctx, 110, 105, W - 220, 370, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 260, 290, 215, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 260, 290, 195, theme.accent)
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.accent
      ctx.font = "bold 30px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 200)

      ctx.fillStyle = theme.textMain
      ctx.font = `bold 76px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 285)

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `28px ${fontStack}`
        ctx.fillText(addrLine, W / 2, 355)
        ctx.fillText(contactLine, W / 2, 405)
      }
      headerBottomY = 530
    } else if (layoutId === "modern_sidebar_press") {
      const spineColor = theme.isDarkHeader ? theme.headerBg : theme.accent
      ctx.fillStyle = spineColor
      ctx.fillRect(0, 0, 80, H)

      ctx.fillStyle = theme.accent
      ctx.fillRect(80, 0, 12, H)

      leftMargin = 175
      rightMargin = W - 120

      let textStartX = 175
      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 260, 225, 195, spineColor)
        textStartX = 390
      }

      ctx.textAlign = "left"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 68px ${fontStack}`
      ctx.fillText(orgNameBn, textStartX, 210)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 30px sans-serif"
      ctx.fillText(orgNameEn, textStartX, 262)

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 200, 210, 160, theme.border)
      }

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `26px ${fontStack}`
        ctx.fillText(`${addrLine}   ·   ${contactLine}`, textStartX, 320)
      }

      ctx.fillStyle = spineColor
      ctx.fillRect(leftMargin, 395, rightMargin - leftMargin, 8)
      headerBottomY = 445
    } else if (layoutId === "split_banner_ribbon") {
      const splitW = Math.round(W * 0.62)
      ctx.fillStyle = theme.headerBg
      ctx.fillRect(0, 0, splitW, 400)

      ctx.fillStyle = theme.accent
      ctx.fillRect(splitW, 0, W - splitW, 400)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 220, 200, 210, "#ffffff")
      }
      ctx.textAlign = "left"
      ctx.fillStyle = theme.headerText
      ctx.font = `bold 66px ${fontStack}`
      ctx.fillText(orgNameBn, 350, 190)

      ctx.fillStyle = "#e0f2fe"
      ctx.font = "bold 30px sans-serif"
      ctx.fillText(orgNameEn, 350, 245)

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 200, 200, 180, "#ffffff")
      }

      if (item.show_address) {
        ctx.textAlign = "right"
        ctx.fillStyle = "#ffffff"
        ctx.font = `24px ${fontStack}`
        ctx.fillText(addrLine, W - 320, 190)
        ctx.fillText(f.phone || "", W - 320, 235)
      }

      headerBottomY = 460
    } else if (layoutId === "top_bottom_accent_bar") {
      ctx.fillStyle = theme.accent
      ctx.fillRect(0, 0, W, 40)
      ctx.fillRect(0, H - 40, W, 40)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 230, 220, 220, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 230, 220, 200, theme.border)
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 78px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 195)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 32px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 255)

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `26px ${fontStack}`
        ctx.fillText(`${addrLine}  ·  ${contactLine}`, W / 2, 315)
      }

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(leftMargin, 365)
      ctx.lineTo(rightMargin, 365)
      ctx.stroke()
      headerBottomY = 415
    } else if (layoutId === "arch_crest_certificate") {
      ctx.save()
      ctx.fillStyle = theme.headerBg
      ctx.beginPath()
      ctx.moveTo(80, 0)
      ctx.lineTo(W - 80, 0)
      ctx.lineTo(W - 80, 280)
      ctx.quadraticCurveTo(W / 2, 440, 80, 280)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, W / 2, 150, 210, "#ffffff")
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.headerText
      ctx.font = `bold 74px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 310)

      ctx.fillStyle = "#fde047"
      ctx.font = "bold 30px sans-serif"
      ctx.fillText(orgNameEn, W / 2, 365)

      headerBottomY = 475
    } else if (layoutId === "minimal_editorial_grid") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 8
      ctx.strokeRect(60, 60, W - 120, H - 120)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 220, 190, 200, theme.accent)
      }
      ctx.textAlign = "left"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 74px ${fontStack}`
      ctx.fillText(orgNameBn, 350, 185)

      ctx.fillStyle = theme.accent
      ctx.font = "bold 32px sans-serif"
      ctx.fillText(orgNameEn, 350, 240)

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 220, 190, 180, theme.border)
      }

      ctx.fillStyle = theme.border
      ctx.fillRect(leftMargin, 330, rightMargin - leftMargin, 6)
      headerBottomY = 380
    } else {
      // band_pad (ডিফল্ট)
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 10
      ctx.strokeRect(48, 48, W - 96, H - 96)

      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.35
      ctx.lineWidth = 3
      ctx.strokeRect(68, 68, W - 136, H - 136)
      ctx.globalAlpha = 1

      const headerH = 410
      ctx.fillStyle = theme.headerBg
      ctx.fillRect(70, 70, W - 140, headerH)

      ctx.fillStyle = theme.accent
      ctx.fillRect(70, 70 + headerH, W - 140, 10)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 230, 275, 230)
      }

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 230, 275, 210)
      }

      ctx.textAlign = "center"
      ctx.fillStyle = theme.headerText
      ctx.font = `bold 82px ${fontStack}`
      ctx.fillText(orgNameBn, W / 2, 225)

      ctx.font = "bold 38px sans-serif"
      ctx.globalAlpha = 0.95
      ctx.fillText(orgNameEn, W / 2, 292)
      ctx.globalAlpha = 1

      if (item.show_address) {
        ctx.font = `30px ${fontStack}`
        ctx.fillText(addrLine, W / 2, 362)
        ctx.font = `28px ${fontStack}`
        ctx.fillText(contactLine, W / 2, 418)
      }
      headerBottomY = 540
    }

    // জলছাপ (Watermark)
    if (allowExternalImages && orgLogoImg) {
      ctx.save()
      ctx.globalAlpha = 0.05
      ctx.drawImage(orgLogoImg, W / 2 - 500, H / 2 - 450, 1000, 1000)
      ctx.restore()
    }

    // ৩. স্মারক নম্বর ও তারিখ (বড় ও স্পষ্ট)
    let curY = headerBottomY + 50
    ctx.font = `bold 38px ${fontStack}`
    ctx.fillStyle = theme.textMuted
    if (item.ref_number?.trim()) {
      ctx.textAlign = "left"
      ctx.fillText(`স্মারক নং: ${item.ref_number.trim()}`, leftMargin, curY)
    }
    ctx.textAlign = "right"
    ctx.fillText(`তারিখ: ${item.issue_date}`, rightMargin, curY)

    curY += 42
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(leftMargin, curY)
    ctx.lineTo(rightMargin, curY)
    ctx.stroke()
    ctx.globalAlpha = 1

    // ৪. ধরন ব্যাজ (স্পষ্ট ও উজ্জ্বল)
    curY += 70
    ctx.font = `bold 38px ${fontStack}`
    const badgeW = Math.min(1600, ctx.measureText(badgeLabel).width + 140)
    const badgeX = layoutId === "modern_sidebar_press" ? leftMargin : (W - badgeW) / 2
    ctx.fillStyle = theme.badgeBg
    drawRoundedRect(ctx, badgeX, curY, badgeW, 82, 41)
    ctx.fill()

    ctx.fillStyle = theme.badgeText
    ctx.textAlign = "center"
    ctx.fillText(badgeLabel, badgeX + badgeW / 2, curY + 54)
    curY += 145

    // ৫. শিরোনাম ও উপশিরোনাম (খুব বড় ফন্টে যাতে সহজেই পড়া যায়)
    const titleAlign: CanvasTextAlign = layoutId === "modern_sidebar_press" ? "left" : "center"
    const titleX = layoutId === "modern_sidebar_press" ? leftMargin : W / 2
    const titleMaxW = rightMargin - leftMargin - 30

    ctx.fillStyle = theme.textMain
    ctx.font = `bold 72px ${fontStack}`
    const titleLines = wrapLines(ctx, item.title.trim(), titleMaxW)
    ctx.textAlign = titleAlign
    for (const line of titleLines) {
      ctx.fillText(line, titleX, curY)
      curY += 92
    }

    if (item.subtitle?.trim()) {
      curY += 8
      ctx.fillStyle = theme.accent
      ctx.font = `bold 42px ${fontStack}`
      const subLines = wrapLines(ctx, item.subtitle.trim(), titleMaxW)
      for (const line of subLines) {
        ctx.fillText(line, titleX, curY)
        curY += 58
      }
    }

    // ৬. প্রাপক বা সম্মানিত ব্যক্তি বক্স
    if (item.recipient_name?.trim()) {
      curY += 20
      const boxW = rightMargin - leftMargin - 120
      const boxX = (leftMargin + rightMargin - boxW) / 2
      const boxH = item.recipient_designation?.trim() ? 160 : 105
      ctx.fillStyle = "rgba(11, 110, 125, 0.08)"
      drawRoundedRect(ctx, boxX, curY, boxW, boxH, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3.5
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 48px ${fontStack}`
      ctx.fillText(item.recipient_name.trim(), (leftMargin + rightMargin) / 2, curY + 65)
      if (item.recipient_designation?.trim()) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `34px ${fontStack}`
        ctx.fillText(item.recipient_designation.trim(), (leftMargin + rightMargin) / 2, curY + 125)
      }
      curY += boxH + 32
    }

    // ৭. ছবি ও ছবির ক্যাপশন (উচ্চ রেজোলিউশন ও পূর্ণ দৃশ্যমানতা)
    if (allowExternalImages && postPhotoImg) {
      curY += 15
      const maxImgW = 1580
      const maxImgH = 650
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

      curY += drawH + 36

      if (item.photo_caption?.trim()) {
        ctx.textAlign = "center"
        ctx.fillStyle = theme.textMuted
        ctx.font = `italic 32px ${fontStack}`
        const capLines = wrapLines(ctx, `ছবি: ${item.photo_caption.trim()}`, rightMargin - leftMargin - 60)
        for (const cl of capLines) {
          ctx.fillText(cl, (leftMargin + rightMargin) / 2, curY)
          curY += 44
        }
        curY += 15
      } else {
        curY += 15
      }
    } else {
      curY += 28
    }

    // ৮. মূল বক্তব্য / বডি টেক্সট (বড় ফন্ট ৫২px-৪০px যাতে জুম না করেই পড়া যায়)
    const footerStartY = H - 580
    const availBodyH = Math.max(300, footerStartY - curY)
    const bodyMaxW = rightMargin - leftMargin - 30

    const fontSizes = [54, 48, 44, 40, 36]
    let chosenFont = 48
    let chosenLineH = 76
    let bodyLines: string[] = []

    for (const fs of fontSizes) {
      const lh = Math.round(fs * 1.58)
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
        ctx.fillText(line, leftMargin + 15, curY)
        curY += chosenLineH
      }
    }

    // ৯. স্বাক্ষর ও সিল সেকশন
    const sigBaseY = H - 240
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(leftMargin, H - 530)
    ctx.lineTo(rightMargin, H - 530)
    ctx.stroke()
    ctx.globalAlpha = 1

    const drawSigBlock = (
      cx: number,
      sigImg: HTMLImageElement | null,
      name: string,
      roleTitle: string
    ) => {
      if (allowExternalImages && sigImg) {
        ctx.drawImage(sigImg, cx - 180, sigBaseY - 200, 360, 135)
      }
      ctx.strokeStyle = theme.textMuted
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(cx - 240, sigBaseY - 45)
      ctx.lineTo(cx + 240, sigBaseY - 45)
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 38px ${fontStack}`
      ctx.fillText(name, cx, sigBaseY + 12)
      ctx.fillStyle = theme.textMuted
      ctx.font = `30px ${fontStack}`
      ctx.fillText(roleTitle, cx, sigBaseY + 56)
    }

    const leftSigX = leftMargin + 340
    const rightSigX = rightMargin - 340

    if (item.signatory_mode === "both") {
      drawSigBlock(leftSigX, presSigImg, s.presidentNameBn || "সভাপতি", `সভাপতি, ${orgNameBn}`)
      drawSigBlock(rightSigX, gsSigImg, s.gsNameBn || "সাধারণ সম্পাদক", `সাধারণ সম্পাদক, ${orgNameBn}`)
    } else if (item.signatory_mode === "president") {
      drawSigBlock(rightSigX, presSigImg, s.presidentNameBn || "সভাপতি", `সভাপতি, ${orgNameBn}`)
    } else if (item.signatory_mode === "gs") {
      drawSigBlock(rightSigX, gsSigImg, s.gsNameBn || "সাধারণ সম্পাদক", `সাধারণ সম্পাদক, ${orgNameBn}`)
    } else if (item.signatory_mode === "custom" && item.custom_signatory_name?.trim()) {
      drawSigBlock(rightSigX, null, item.custom_signatory_name.trim(), item.custom_signatory_title?.trim() || orgNameBn)
    }

    if (allowExternalImages && sealImg && item.signatory_mode !== "none") {
      const sealX = Math.round((leftMargin + rightMargin) / 2 - 130)
      ctx.drawImage(sealImg, sealX, sigBaseY - 230, 260, 260)
    }

    // ১০. সর্বনিম্ন ফুটার বার
    const footX = layoutId === "modern_sidebar_press" ? 80 : 60
    const footW = layoutId === "modern_sidebar_press" ? W - 120 : W - 120
    const footBg =
      layoutId === "classic_seal_ruled" || layoutId === "corner_crest_frame"
        ? theme.accent
        : theme.headerBg
    const footText =
      layoutId === "classic_seal_ruled" || layoutId === "corner_crest_frame"
        ? "#ffffff"
        : theme.headerText

    ctx.fillStyle = footBg
    ctx.fillRect(footX, H - 130, footW, 70)
    ctx.textAlign = "center"
    ctx.fillStyle = footText
    ctx.font = "bold 26px sans-serif"
    ctx.fillText(
      `Official Document • ${b.orgNameEn || "MBSTU Reporters' Unity"} • https://mbsturu.me/official-posts`,
      footX + footW / 2,
      H - 85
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
  maxWidthClass = "max-w-[720px]",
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
    bodyLen > 700
      ? "text-[11px] sm:text-[14px] leading-[1.6]"
      : bodyLen > 380
        ? "text-[12px] sm:text-[15.5px] leading-[1.68]"
        : "text-[13px] sm:text-[17px] leading-[1.75]"

  const isSidebarLayout = layoutId === "modern_sidebar_press"
  const isRuledLayout = layoutId === "classic_seal_ruled"
  const isCornerLayout = layoutId === "corner_crest_frame"
  const isSplitRibbon = layoutId === "split_banner_ribbon"
  const isTopBottomBar = layoutId === "top_bottom_accent_bar"
  const isArchCrest = layoutId === "arch_crest_certificate"
  const isMinimalGrid = layoutId === "minimal_editorial_grid"

  const cardElement = (
    <article
      className={`relative w-full ${maxWidthClass} mx-auto aspect-[210/297] shadow-2xl overflow-hidden flex flex-col justify-between select-text`}
      style={{
        backgroundColor: theme.paperBg,
        color: theme.textMain,
        fontFamily,
        border: isSidebarLayout
          ? `2px solid ${theme.border}`
          : isTopBottomBar
            ? `1.5px solid ${theme.border}`
            : `3.5px solid ${theme.border}`,
      }}
    >
      {/* স্পাইন ও সাইডবার */}
      {isRuledLayout && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-2 sm:w-3 z-20"
          style={{ backgroundColor: theme.accent }}
        />
      )}
      {isSidebarLayout && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-3 sm:w-6 z-20 flex"
          style={{ backgroundColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}
        >
          <span className="ml-auto h-full w-1" style={{ backgroundColor: theme.accent }} />
        </div>
      )}
      {isTopBottomBar && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 sm:h-2.5 z-20" style={{ backgroundColor: theme.accent }} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 sm:h-2.5 z-20" style={{ backgroundColor: theme.accent }} />
        </>
      )}

      {/* ভেতরের সূক্ষ্ম বর্ডার */}
      {!isSidebarLayout && !isTopBottomBar && (
        <div
          className="pointer-events-none absolute inset-2 border opacity-30"
          style={{ borderColor: theme.accent }}
        />
      )}

      {/* কর্নার ফ্রেম ব্র্যাকেট */}
      {isCornerLayout && (
        <>
          <span className="pointer-events-none absolute top-1.5 left-1.5 size-6 sm:size-10 border-t-[5px] border-l-[5px] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute top-1.5 right-1.5 size-6 sm:size-10 border-t-[5px] border-r-[5px] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 size-6 sm:size-10 border-b-[5px] border-l-[5px] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 size-6 sm:size-10 border-b-[5px] border-r-[5px] z-20" style={{ borderColor: theme.accent }} />
        </>
      )}

      {/* ওয়াটারমার্ক */}
      {item.show_org_logo && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.05]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.orgLogoUrl || "/logo.png"} alt="" className="w-1/2 object-contain" />
        </div>
      )}

      {/* ==================== ১. হেডার (৮টি লেটারহেড ডিজাইন) ==================== */}
      {isRuledLayout ? (
        <header className="relative z-10 pl-6 pr-4 sm:pl-12 sm:pr-8 pt-4 sm:pt-6 pb-2 text-center space-y-1.5">
          <div className="relative flex items-center justify-center">
            {item.show_org_logo && (
              <div className="size-14 sm:size-20 rounded-full bg-white p-1.5 shadow-md flex items-center justify-center border-2" style={{ borderColor: theme.accent }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            )}
            {item.show_univ_logo && b.univLogoUrl && (
              <div className="absolute right-0 top-0 size-11 sm:size-16 rounded-full bg-white p-1.5 shadow-md flex items-center justify-center border" style={{ borderColor: theme.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
          <h3 className="font-serif text-sm sm:text-2xl font-black leading-tight truncate">
            {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
          </h3>
          <p className="text-[9px] sm:text-xs font-bold uppercase tracking-wider truncate" style={{ color: theme.accent }}>
            {b.orgNameEn || "MBSTU Reporters' Unity"}
          </p>
          {item.show_address && (
            <p className="text-[8px] sm:text-xs line-clamp-1" style={{ color: theme.textMuted }}>
              {f.addressBn} · {f.phone}
            </p>
          )}
          <div className="pt-1.5 space-y-0.5">
            <div className="h-1 w-full" style={{ backgroundColor: theme.border }} />
            <div className="h-0.5 w-full" style={{ backgroundColor: theme.accent }} />
          </div>
        </header>
      ) : isCornerLayout ? (
        <header className="relative z-10 px-5 sm:px-10 pt-4 sm:pt-6">
          <div className="rounded-2xl border px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-3 shadow-xs" style={{ borderColor: theme.accent, backgroundColor: "rgba(11, 110, 125, 0.06)" }}>
            {item.show_org_logo ? (
              <div className="size-12 sm:size-18 rounded-2xl bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.accent }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : <span className="size-12 sm:size-18 shrink-0" />}

            <div className="min-w-0 flex-1 text-center space-y-0.5">
              <p className="text-[8.5px] sm:text-xs font-extrabold uppercase tracking-widest truncate" style={{ color: theme.accent }}>
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              <h3 className="font-serif text-sm sm:text-2xl font-black leading-tight truncate" style={{ color: theme.textMain }}>
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              {item.show_address && (
                <p className="text-[8px] sm:text-xs line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div className="size-11 sm:size-16 rounded-2xl bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.accent }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : <span className="size-11 sm:size-16 shrink-0" />}
          </div>
        </header>
      ) : isSidebarLayout ? (
        <header className="relative z-10 pl-6 pr-4 sm:pl-10 sm:pr-8 pt-4 sm:pt-6 pb-2">
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b-4" style={{ borderBottomColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}>
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
              {item.show_org_logo && (
                <div className="size-13 sm:size-18 rounded-2xl bg-white p-1 shadow flex items-center justify-center shrink-0 border-2" style={{ borderColor: theme.accent }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
                </div>
              )}
              <div className="min-w-0 flex-1 text-left space-y-0.5">
                <h3 className="font-serif text-sm sm:text-xl font-black leading-tight truncate" style={{ color: theme.textMain }}>
                  {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
                </h3>
                <p className="text-[8.5px] sm:text-xs font-bold uppercase tracking-wider truncate" style={{ color: theme.accent }}>
                  {b.orgNameEn || "MBSTU Reporters' Unity"}
                </p>
                {item.show_address && (
                  <p className="text-[8px] sm:text-xs line-clamp-1" style={{ color: theme.textMuted }}>
                    {f.addressBn} · {f.phone}
                  </p>
                )}
              </div>
            </div>
            {item.show_univ_logo && b.univLogoUrl && (
              <div className="size-10 sm:size-14 rounded-2xl bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
        </header>
      ) : isSplitRibbon ? (
        <header className="relative z-10 flex flex-col sm:flex-row items-stretch border-b-4" style={{ borderBottomColor: theme.accent }}>
          <div className="flex-1 px-4 sm:px-6 py-3 flex items-center gap-3" style={{ backgroundColor: theme.headerBg, color: theme.headerText }}>
            {item.show_org_logo && (
              <div className="size-12 sm:size-16 rounded-full bg-white p-1 shadow flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt="" className="size-full object-contain" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-serif text-xs sm:text-xl font-black leading-tight truncate" style={{ color: theme.headerText }}>
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p className="text-[8px] sm:text-[11px] font-bold uppercase tracking-wider opacity-90 truncate" style={{ color: theme.headerText }}>
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
            </div>
          </div>
          <div className="px-4 py-2 sm:py-3 flex items-center justify-between sm:justify-end gap-3" style={{ backgroundColor: theme.accent, color: "#ffffff" }}>
            {item.show_address && (
              <div className="text-right text-[7.5px] sm:text-[10px] hidden sm:block">
                <p>{f.addressBn}</p>
                <p>{f.phone}</p>
              </div>
            )}
            {item.show_univ_logo && b.univLogoUrl && (
              <div className="size-10 sm:size-14 rounded-full bg-white p-1 shadow flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
        </header>
      ) : isTopBottomBar ? (
        <header className="relative z-10 px-4 sm:px-8 pt-4 pb-2 border-b-2" style={{ borderColor: theme.border }}>
          <div className="flex items-center justify-between gap-3">
            {item.show_org_logo ? (
              <div className="size-13 sm:size-18 rounded-full bg-white p-1 shadow flex items-center justify-center shrink-0 border-2" style={{ borderColor: theme.accent }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt="" className="size-full object-contain" />
              </div>
            ) : <span className="size-13 sm:size-18 shrink-0" />}

            <div className="text-center min-w-0 flex-1 space-y-0.5">
              <h3 className="font-serif text-sm sm:text-2xl font-black leading-tight truncate" style={{ color: theme.textMain }}>
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p className="text-[9px] sm:text-xs font-bold uppercase tracking-wider truncate" style={{ color: theme.accent }}>
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              {item.show_address && (
                <p className="text-[7.5px] sm:text-[10.5px]" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div className="size-11 sm:size-16 rounded-full bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : <span className="size-11 sm:size-16 shrink-0" />}
          </div>
        </header>
      ) : isArchCrest ? (
        <header className="relative z-10 px-4 sm:px-8 pt-3 pb-3 text-center" style={{ backgroundColor: theme.headerBg, color: theme.headerText }}>
          {item.show_org_logo && (
            <div className="size-14 sm:size-20 mx-auto rounded-full bg-white p-1.5 shadow-lg flex items-center justify-center border-2" style={{ borderColor: theme.accent }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.orgLogoUrl || "/logo.png"} alt="" className="size-full object-contain" />
            </div>
          )}
          <h3 className="font-serif text-sm sm:text-2xl font-black leading-tight mt-1.5 truncate" style={{ color: theme.headerText }}>
            {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
          </h3>
          <p className="text-[8.5px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 truncate">
            {b.orgNameEn || "MBSTU Reporters' Unity"}
          </p>
        </header>
      ) : isMinimalGrid ? (
        <header className="relative z-10 px-4 sm:px-8 py-3.5 border-b-4" style={{ borderBottomColor: theme.border }}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {item.show_org_logo && (
                <div className="size-13 sm:size-18 rounded-xl bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.accent }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.orgLogoUrl || "/logo.png"} alt="" className="size-full object-contain" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="font-serif text-sm sm:text-2xl font-black leading-tight truncate" style={{ color: theme.textMain }}>
                  {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
                </h3>
                <p className="text-[8.5px] sm:text-xs font-bold uppercase tracking-wider truncate" style={{ color: theme.accent }}>
                  {b.orgNameEn || "MBSTU Reporters' Unity"}
                </p>
              </div>
            </div>
            {item.show_univ_logo && b.univLogoUrl && (
              <div className="size-11 sm:size-15 rounded-xl bg-white p-1 shadow flex items-center justify-center shrink-0 border" style={{ borderColor: theme.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
        </header>
      ) : (
        <header
          className="relative z-10 px-4 sm:px-8 py-3.5 sm:py-5 flex items-center justify-between gap-3 border-b-4"
          style={{
            backgroundColor: theme.headerBg,
            color: theme.headerText,
            borderBottomColor: theme.accent,
          }}
        >
          {item.show_org_logo ? (
            <div className="size-13 sm:size-20 rounded-full bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.orgLogoUrl || "/logo.png"}
                alt={b.orgNameEn}
                className="size-full object-contain"
              />
            </div>
          ) : (
            <span className="size-13 sm:size-20 shrink-0" />
          )}

          <div className="min-w-0 flex-1 text-center space-y-0.5 sm:space-y-1">
            <h3
              className="font-serif text-sm sm:text-2xl md:text-3xl font-black leading-tight truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
            </h3>
            <p
              className="text-[9px] sm:text-sm font-bold uppercase tracking-wider opacity-95 truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameEn || "MBSTU Reporters' Unity"}
            </p>
            {item.show_address && (
              <p
                className="text-[8px] sm:text-xs opacity-90 line-clamp-1"
                style={{ color: theme.headerText }}
              >
                {f.addressBn} · {f.phone}
              </p>
            )}
          </div>

          {item.show_univ_logo && b.univLogoUrl ? (
            <div className="size-12 sm:size-18 rounded-full bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.univLogoUrl}
                alt="MBSTU"
                className="size-full object-contain"
              />
            </div>
          ) : (
            <span className="size-12 sm:size-18 shrink-0" />
          )}
        </header>
      )}

      {/* ==================== ২. মূল কন্টেন্ট ==================== */}
      <div
        className={`relative z-10 flex-1 ${
          isSidebarLayout
            ? "pl-6 pr-4 sm:pl-10 sm:pr-8"
            : isRuledLayout
              ? "pl-6 pr-4 sm:pl-11 sm:pr-8"
              : "px-4 sm:px-8"
        } py-3 sm:py-5 flex flex-col justify-between min-h-0`}
      >
        <div className="space-y-2 sm:space-y-3.5 min-h-0">
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-xs font-bold border-b pb-1.5"
            style={{ color: theme.textMuted, borderColor: `${theme.border}33` }}
          >
            <span>{item.ref_number ? `স্মারক নং: ${item.ref_number}` : ""}</span>
            <span className="inline-flex items-center gap-1 ml-auto">
              <CalendarDays className="size-3 shrink-0" />
              <span>তারিখ: {item.issue_date}</span>
            </span>
          </div>

          <div className={isSidebarLayout ? "text-left" : "text-center"}>
            <span
              className={`inline-flex items-center gap-1.5 ${
                isRuledLayout ? "rounded-md" : "rounded-full"
              } px-3 sm:px-6 py-1 sm:py-1.5 text-[10px] sm:text-xs font-extrabold shadow-xs`}
              style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
            >
              {item.is_pinned && <Pin className="size-3" />}
              <span>{badgeText}</span>
            </span>
          </div>

          <div className={`${isSidebarLayout ? "text-left" : "text-center"} space-y-1 sm:space-y-1.5`}>
            <h2
              className="font-serif text-[15px] sm:text-[25px] font-black leading-snug"
              style={{ color: theme.textMain }}
            >
              {item.title}
            </h2>
            {item.subtitle && (
              <p
                className="text-[11px] sm:text-base font-bold leading-snug"
                style={{ color: theme.accent }}
              >
                {item.subtitle}
              </p>
            )}
          </div>

          {item.recipient_name && (
            <div
              className="mx-auto max-w-lg rounded-xl border px-4 py-2 text-center"
              style={{
                borderColor: theme.accent,
                backgroundColor: "rgba(11, 110, 125, 0.08)",
              }}
            >
              <p className="font-bold text-xs sm:text-lg" style={{ color: theme.textMain }}>
                {item.recipient_name}
              </p>
              {item.recipient_designation && (
                <p className="text-[10px] sm:text-sm" style={{ color: theme.textMuted }}>
                  {item.recipient_designation}
                </p>
              )}
            </div>
          )}

          {displayPhoto && (
            <figure className="flex flex-col items-center space-y-1.5 my-1">
              <div
                className="p-1 rounded-xl bg-white border-2 shadow-sm max-w-full"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayPhoto}
                  alt={item.photo_caption || item.title}
                  className="max-h-28 sm:max-h-52 w-auto max-w-full rounded-lg object-contain"
                />
              </div>
              {item.photo_caption && (
                <figcaption
                  className="text-[10px] sm:text-xs italic font-semibold text-center px-3"
                  style={{ color: theme.textMuted }}
                >
                  ছবি: {item.photo_caption}
                </figcaption>
              )}
            </figure>
          )}

          <div
            className={`whitespace-pre-line text-left font-medium ${bodySizeCls}`}
            style={{ color: theme.textMain }}
          >
            {item.body}
          </div>
        </div>

        {/* ==================== ৩. স্বাক্ষর ও সিল ==================== */}
        {item.signatory_mode !== "none" && (
          <div
            className="mt-3 pt-2.5 border-t flex items-end justify-between gap-3 text-center shrink-0"
            style={{ borderColor: `${theme.border}33` }}
          >
            {item.signatory_mode === "both" || item.signatory_mode === "president" ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-6 sm:h-12 flex items-center justify-center">
                  {s.presidentSignatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.presidentSignatureUrl}
                      alt="President Signature"
                      className="max-h-full max-w-28 sm:max-w-36 object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto w-24 sm:w-44 border-t-2" style={{ borderColor: theme.textMuted }} />
                <p className="text-[9.5px] sm:text-sm font-bold truncate" style={{ color: theme.textMain }}>
                  {s.presidentNameBn || "সভাপতি"}
                </p>
                <p className="text-[8px] sm:text-xs truncate" style={{ color: theme.textMuted }}>
                  সভাপতি, {b.orgNameBn}
                </p>
              </div>
            ) : <div className="flex-1" />}

            {item.show_seal && s.sealUrl && (
              <div className="shrink-0 px-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.sealUrl}
                  alt="Official Seal"
                  className="size-11 sm:size-18 object-contain opacity-95"
                />
              </div>
            )}

            {item.signatory_mode === "both" || item.signatory_mode === "gs" ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-6 sm:h-12 flex items-center justify-center">
                  {s.gsSignatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.gsSignatureUrl}
                      alt="GS Signature"
                      className="max-h-full max-w-28 sm:max-w-36 object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto w-24 sm:w-44 border-t-2" style={{ borderColor: theme.textMuted }} />
                <p className="text-[9.5px] sm:text-sm font-bold truncate" style={{ color: theme.textMain }}>
                  {s.gsNameBn || "সাধারণ সম্পাদক"}
                </p>
                <p className="text-[8px] sm:text-xs truncate" style={{ color: theme.textMuted }}>
                  সাধারণ সম্পাদক, {b.orgNameBn}
                </p>
              </div>
            ) : item.signatory_mode === "custom" && item.custom_signatory_name ? (
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="h-6 sm:h-12" />
                <div className="mx-auto w-24 sm:w-44 border-t-2" style={{ borderColor: theme.textMuted }} />
                <p className="text-[9.5px] sm:text-sm font-bold truncate" style={{ color: theme.textMain }}>
                  {item.custom_signatory_name}
                </p>
                <p className="text-[8px] sm:text-xs truncate" style={{ color: theme.textMuted }}>
                  {item.custom_signatory_title || b.orgNameBn}
                </p>
              </div>
            ) : <div className="flex-1" />}
          </div>
        )}
      </div>

      {/* ==================== ৪. ফুটার বার ==================== */}
      <footer
        className={`relative z-10 py-1.5 sm:py-2 ${
          isSidebarLayout ? "pl-6 pr-4 sm:pl-10 sm:pr-8" : "px-4"
        } text-center text-[7.5px] sm:text-xs font-bold tracking-wide`}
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

      {!previewOnly && (
        <div className={`${maxWidthClass} mx-auto flex flex-wrap items-center justify-between gap-2 pt-1`}>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadJpeg}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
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
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] hover:border-[var(--theme-brand)] text-[var(--theme-text-title)] px-4 py-2.5 text-xs sm:text-sm font-bold transition"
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
