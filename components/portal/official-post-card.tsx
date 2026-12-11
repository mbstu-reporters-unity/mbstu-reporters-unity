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

export const A4_300DPI_WIDTH = 2480
export const A4_300DPI_HEIGHT = 3508
const CARD_WEBSITE_URL = "https://mbsturu.me/official-posts"

function resolveSignatories(item: OfficialCardDraft, settings: SiteSettings) {
  const orgNameBn = settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
  const s = settings.signatures || {}

  const presName =
    item.president_name_override !== undefined && item.president_name_override !== null
      ? item.president_name_override.trim()
      : s.presidentNameBn || "সভাপতি"
  const presTitle =
    item.president_title_override !== undefined && item.president_title_override !== null
      ? item.president_title_override.trim()
      : `সভাপতি, ${orgNameBn}`
  const presSig =
    item.president_signature_override !== undefined && item.president_signature_override !== null
      ? item.president_signature_override
      : s.presidentSignatureUrl || ""

  const gsName =
    item.gs_name_override !== undefined && item.gs_name_override !== null
      ? item.gs_name_override.trim()
      : s.gsNameBn || "সাধারণ সম্পাদক"
  const gsTitle =
    item.gs_title_override !== undefined && item.gs_title_override !== null
      ? item.gs_title_override.trim()
      : `সাধারণ সম্পাদক, ${orgNameBn}`
  const gsSig =
    item.gs_signature_override !== undefined && item.gs_signature_override !== null
      ? item.gs_signature_override
      : s.gsSignatureUrl || ""

  const customName = item.custom_signatory_name?.trim() || ""
  const customTitle = item.custom_signatory_title?.trim() || orgNameBn
  const customSig = item.custom_signatory_signature || ""

  return {
    presName,
    presTitle,
    presSig,
    gsName,
    gsTitle,
    gsSig,
    customName,
    customTitle,
    customSig,
  }
}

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

function drawFittedSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  fontWeight: string,
  fontStack: string,
  align: CanvasTextAlign = "center"
) {
  let size = baseSize
  while (size > 16) {
    ctx.font = `${fontWeight} ${size}px ${fontStack}`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 2
  }
  ctx.textAlign = align
  ctx.fillText(text, x, y)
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
  const badgeLabel = item.custom_type_label?.trim() || preset.badgeText

  const b = settings.branding
  const f = settings.footer
  const s = settings.signatures || {}
  const sig = resolveSignatories(item, settings)

  const W = A4_300DPI_WIDTH
  const H = A4_300DPI_HEIGHT
  const photoToLoad = options?.localPhotoSrc || item.photo_url

  const [orgLogoImg, univLogoImg, postPhotoImg, presSigImg, gsSigImg, customSigImg, sealImg] =
    await Promise.all([
      item.show_org_logo ? loadSafeCanvasImage(b.orgLogoUrl || "/logo.png") : Promise.resolve(null),
      item.show_univ_logo ? loadSafeCanvasImage(b.univLogoUrl) : Promise.resolve(null),
      photoToLoad ? loadSafeCanvasImage(photoToLoad) : Promise.resolve(null),
      (item.signatory_mode === "both" || item.signatory_mode === "president") && sig.presSig
        ? loadSafeCanvasImage(sig.presSig)
        : Promise.resolve(null),
      (item.signatory_mode === "both" || item.signatory_mode === "gs") && sig.gsSig
        ? loadSafeCanvasImage(sig.gsSig)
        : Promise.resolve(null),
      item.signatory_mode === "custom" && sig.customSig
        ? loadSafeCanvasImage(sig.customSig)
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

    if (layoutId === "classic_seal_ruled") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 6
      ctx.strokeRect(52, 52, W - 104, H - 104)

      ctx.fillStyle = theme.accent
      ctx.fillRect(52, 52, 26, H - 104)

      leftMargin = 175
      rightMargin = W - 150

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, leftMargin + 105, 235, 195, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, rightMargin - 105, 235, 175, theme.border)
      }

      const textMaxW = W - 740
      ctx.fillStyle = theme.textMain
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 195, textMaxW, 72, "bold", fontStack, "center")

      ctx.fillStyle = theme.accent
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 255, textMaxW, 30, "bold", "sans-serif", "center")

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(ctx, addrLine, W / 2, 315, textMaxW, 25, "normal", fontStack, "center")
        drawFittedSingleLine(ctx, contactLine, W / 2, 358, textMaxW, 24, "normal", fontStack, "center")
      }

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(leftMargin, 412)
      ctx.lineTo(rightMargin, 412)
      ctx.stroke()

      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(leftMargin, 424)
      ctx.lineTo(rightMargin, 424)
      ctx.stroke()

      headerBottomY = 450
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
      drawRoundedRect(ctx, 110, 100, W - 220, 350, 24)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 250, 275, 195, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 250, 275, 175, theme.accent)
      }

      ctx.fillStyle = theme.accent
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 180, W - 780, 28, "bold", "sans-serif", "center")

      ctx.fillStyle = theme.textMain
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 260, W - 780, 70, "bold", fontStack, "center")

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(ctx, addrLine, W / 2, 320, W - 760, 26, "normal", fontStack, "center")
        drawFittedSingleLine(ctx, contactLine, W / 2, 365, W - 760, 25, "normal", fontStack, "center")
      }
      headerBottomY = 485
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
        drawUnclippedLogo(ctx, orgLogoImg, 260, 205, 185, spineColor)
        textStartX = 385
      }
      const textMaxW = W - textStartX - 310

      ctx.fillStyle = theme.textMain
      drawFittedSingleLine(ctx, orgNameBn, textStartX, 190, textMaxW, 64, "bold", fontStack, "left")

      ctx.fillStyle = theme.accent
      drawFittedSingleLine(ctx, orgNameEn, textStartX, 238, textMaxW, 28, "bold", "sans-serif", "left")

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 190, 195, 150, theme.border)
      }

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(
          ctx,
          `${addrLine}  ·  ${f.phone || ""}`,
          textStartX,
          290,
          textMaxW,
          24,
          "normal",
          fontStack,
          "left"
        )
      }

      ctx.fillStyle = spineColor
      ctx.fillRect(leftMargin, 350, rightMargin - leftMargin, 6)
      headerBottomY = 395
    } else if (layoutId === "split_banner_ribbon") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 6
      ctx.strokeRect(48, 48, W - 96, H - 96)

      const splitW = Math.round(W * 0.62)
      ctx.fillStyle = theme.headerBg
      ctx.fillRect(48, 48, splitW - 48, 340)

      ctx.fillStyle = theme.accent
      ctx.fillRect(splitW, 48, W - 48 - splitW, 340)

      ctx.fillStyle = theme.accent
      ctx.fillRect(48, 388, W - 96, 8)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 185, 218, 185, theme.isDarkHeader ? "#ffffff" : theme.accent)
      }

      const leftTextX = 315
      const leftMaxW = splitW - leftTextX - 35
      ctx.fillStyle = theme.headerText
      drawFittedSingleLine(ctx, orgNameBn, leftTextX, 200, leftMaxW, 56, "bold", fontStack, "left")

      ctx.fillStyle = theme.isDarkHeader ? "#bae6fd" : theme.accent
      drawFittedSingleLine(ctx, orgNameEn, leftTextX, 255, leftMaxW, 26, "bold", "sans-serif", "left")

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 165, 218, 155, "#ffffff")
      }

      if (item.show_address) {
        const rightTextRight = allowExternalImages && univLogoImg ? W - 280 : W - 85
        const rightMaxW = Math.max(240, rightTextRight - splitW - 28)
        ctx.fillStyle = "#ffffff"
        ctx.font = `22px ${fontStack}`
        const addrLines = wrapLines(ctx, addrLine, rightMaxW).slice(0, 2)
        const totalLines = addrLines.length + (f.phone ? 1 : 0)
        let ry = 218 - ((totalLines - 1) * 32) / 2 + 8
        ctx.textAlign = "right"
        for (const al of addrLines) {
          ctx.fillText(al, rightTextRight, ry)
          ry += 32
        }
        if (f.phone) {
          ctx.font = `bold 23px ${fontStack}`
          ctx.fillText(f.phone, rightTextRight, ry)
        }
      }

      headerBottomY = 430
    } else if (layoutId === "top_bottom_accent_bar") {
      ctx.fillStyle = theme.accent
      ctx.fillRect(0, 0, W, 36)
      ctx.fillRect(0, H - 36, W, 36)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 210, 205, 200, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 210, 205, 180, theme.border)
      }

      ctx.fillStyle = theme.textMain
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 185, W - 740, 72, "bold", fontStack, "center")

      ctx.fillStyle = theme.accent
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 240, W - 740, 30, "bold", "sans-serif", "center")

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(
          ctx,
          `${addrLine}  ·  ${contactLine}`,
          W / 2,
          295,
          W - 720,
          24,
          "normal",
          fontStack,
          "center"
        )
      }

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(leftMargin, 340)
      ctx.lineTo(rightMargin, 340)
      ctx.stroke()
      headerBottomY = 385
    } else if (layoutId === "arch_crest_certificate") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 8
      ctx.strokeRect(52, 52, W - 104, H - 104)

      const archBg = theme.isDarkHeader ? theme.headerBg : theme.accent
      ctx.save()
      ctx.fillStyle = archBg
      ctx.beginPath()
      ctx.moveTo(52, 52)
      ctx.lineTo(W - 52, 52)
      ctx.lineTo(W - 52, 340)
      ctx.quadraticCurveTo(W / 2, 490, 52, 340)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 220, 205, 190, "#ffffff")
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 220, 205, 170, "#ffffff")
      }

      const maxArchTextW = W - 740
      ctx.fillStyle = "#ffffff"
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 190, maxArchTextW, 72, "bold", fontStack, "center")

      ctx.fillStyle = "#fde047"
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 248, maxArchTextW, 30, "bold", "sans-serif", "center")

      if (item.show_address) {
        ctx.fillStyle = "#e2e8f0"
        drawFittedSingleLine(
          ctx,
          `${addrLine}  ·  ${f.phone || ""}`,
          W / 2,
          305,
          maxArchTextW,
          24,
          "normal",
          fontStack,
          "center"
        )
      }

      ctx.strokeStyle = theme.accent
      ctx.globalAlpha = 0.28
      ctx.lineWidth = 3
      drawRoundedRect(ctx, 110, 475, W - 220, H - 640, 24)
      ctx.stroke()
      ctx.globalAlpha = 1

      headerBottomY = 475
    } else if (layoutId === "minimal_editorial_grid") {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 8
      ctx.strokeRect(60, 60, W - 120, H - 120)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 205, 195, 195, theme.accent)
      }
      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 205, 195, 175, theme.border)
      }

      const maxTitleW = W - 740
      ctx.fillStyle = theme.textMain
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 175, maxTitleW, 70, "bold", fontStack, "center")

      ctx.fillStyle = theme.accent
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 230, maxTitleW, 30, "bold", "sans-serif", "center")

      if (item.show_address) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(
          ctx,
          `${addrLine}  ·  ${contactLine}`,
          W / 2,
          285,
          maxTitleW,
          24,
          "normal",
          fontStack,
          "center"
        )
      }

      ctx.fillStyle = theme.border
      ctx.fillRect(leftMargin, 335, rightMargin - leftMargin, 5)
      headerBottomY = 375
    } else {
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
      ctx.fillRect(70, 70 + headerH, W - 140, 10)

      if (allowExternalImages && orgLogoImg) {
        drawUnclippedLogo(ctx, orgLogoImg, 210, 260, 210)
      }

      if (allowExternalImages && univLogoImg) {
        drawUnclippedLogo(ctx, univLogoImg, W - 210, 260, 190)
      }

      ctx.fillStyle = theme.headerText
      drawFittedSingleLine(ctx, orgNameBn, W / 2, 210, W - 760, 78, "bold", fontStack, "center")

      ctx.globalAlpha = 0.95
      drawFittedSingleLine(ctx, orgNameEn, W / 2, 275, W - 760, 36, "bold", "sans-serif", "center")
      ctx.globalAlpha = 1

      if (item.show_address) {
        drawFittedSingleLine(ctx, addrLine, W / 2, 340, W - 740, 28, "normal", fontStack, "center")
        drawFittedSingleLine(ctx, contactLine, W / 2, 392, W - 740, 26, "normal", fontStack, "center")
      }
      headerBottomY = 510
    }

    if (allowExternalImages && orgLogoImg) {
      ctx.save()
      ctx.globalAlpha = 0.05
      ctx.drawImage(orgLogoImg, W / 2 - 500, H / 2 - 450, 1000, 1000)
      ctx.restore()
    }

    let curY = headerBottomY + 55
    ctx.font = `bold 36px ${fontStack}`
    ctx.fillStyle = theme.textMuted
    if (item.ref_number?.trim()) {
      ctx.textAlign = "left"
      ctx.fillText(`স্মারক নং: ${item.ref_number.trim()}`, leftMargin, curY)
    }
    ctx.textAlign = "right"
    ctx.fillText(`তারিখ: ${item.issue_date}`, rightMargin, curY)

    curY += 38
    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(leftMargin, curY)
    ctx.lineTo(rightMargin, curY)
    ctx.stroke()
    ctx.globalAlpha = 1

    curY += 60
    ctx.font = `bold 38px ${fontStack}`
    const badgeW = Math.min(1600, ctx.measureText(badgeLabel).width + 140)
    const badgeX = layoutId === "modern_sidebar_press" ? leftMargin : (W - badgeW) / 2
    ctx.fillStyle = theme.badgeBg
    drawRoundedRect(ctx, badgeX, curY, badgeW, 78, 39)
    ctx.fill()

    ctx.fillStyle = theme.badgeText
    ctx.textAlign = "center"
    ctx.fillText(badgeLabel, badgeX + badgeW / 2, curY + 52)
    curY += 145

    const titleAlign: CanvasTextAlign = layoutId === "modern_sidebar_press" ? "left" : "center"
    const titleX = layoutId === "modern_sidebar_press" ? leftMargin : W / 2
    const titleMaxW = rightMargin - leftMargin - 40

    ctx.fillStyle = theme.textMain
    ctx.font = `bold 72px ${fontStack}`
    const titleLines = wrapLines(ctx, item.title.trim(), titleMaxW)
    ctx.textAlign = titleAlign
    for (const line of titleLines) {
      ctx.fillText(line, titleX, curY)
      curY += 92
    }

    if (item.subtitle?.trim()) {
      curY += 6
      ctx.fillStyle = theme.accent
      ctx.font = `bold 42px ${fontStack}`
      const subLines = wrapLines(ctx, item.subtitle.trim(), titleMaxW)
      for (const line of subLines) {
        ctx.fillText(line, titleX, curY)
        curY += 58
      }
    }

    if (item.recipient_name?.trim()) {
      curY += 22
      const boxW = rightMargin - leftMargin - 100
      const boxX = (leftMargin + rightMargin - boxW) / 2
      const boxH = item.recipient_designation?.trim() ? 155 : 104
      ctx.fillStyle = "rgba(11, 110, 125, 0.08)"
      drawRoundedRect(ctx, boxX, curY, boxW, boxH, 22)
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 3
      ctx.stroke()

      ctx.textAlign = "center"
      ctx.fillStyle = theme.textMain
      ctx.font = `bold 48px ${fontStack}`
      ctx.fillText(item.recipient_name.trim(), (leftMargin + rightMargin) / 2, curY + 64)
      if (item.recipient_designation?.trim()) {
        ctx.fillStyle = theme.textMuted
        ctx.font = `34px ${fontStack}`
        ctx.fillText(item.recipient_designation.trim(), (leftMargin + rightMargin) / 2, curY + 122)
      }
      curY += boxH + 34
    }

    if (allowExternalImages && postPhotoImg) {
      curY += 16
      const maxImgW = 1520
      const maxImgH = 620
      const ratio = Math.min(maxImgW / postPhotoImg.width, maxImgH / postPhotoImg.height)
      const drawW = Math.round(postPhotoImg.width * ratio)
      const drawH = Math.round(postPhotoImg.height * ratio)
      const drawX = Math.round((leftMargin + rightMargin - drawW) / 2)

      ctx.save()
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 20)
      ctx.clip()
      ctx.drawImage(postPhotoImg, drawX, curY, drawW, drawH)
      ctx.restore()

      ctx.strokeStyle = theme.border
      ctx.lineWidth = 3.5
      drawRoundedRect(ctx, drawX, curY, drawW, drawH, 20)
      ctx.stroke()

      curY += drawH + 34

      if (item.photo_caption?.trim()) {
        ctx.textAlign = "center"
        ctx.fillStyle = theme.textMuted
        ctx.font = `italic 32px ${fontStack}`
        const capLines = wrapLines(ctx, `ছবি: ${item.photo_caption.trim()}`, rightMargin - leftMargin - 60)
        for (const cl of capLines) {
          ctx.fillText(cl, (leftMargin + rightMargin) / 2, curY)
          curY += 42
        }
        curY += 18
      } else {
        curY += 18
      }
    } else {
      curY += 32
    }

    const sigBaseY = H - 200
    const footerStartY = sigBaseY - 175
    const availBodyH = Math.max(250, footerStartY - curY)
    const bodyMaxW = rightMargin - leftMargin - 30

    const fontSizes = [58, 54, 50, 46, 42, 38, 34]
    let chosenFont = 48
    let chosenLineH = 78
    let bodyLines: string[] = []

    for (const fs of fontSizes) {
      const lh = Math.round(fs * 1.62)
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

    ctx.strokeStyle = theme.border
    ctx.globalAlpha = 0.28
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(leftMargin, sigBaseY - 140)
    ctx.lineTo(rightMargin, sigBaseY - 140)
    ctx.stroke()
    ctx.globalAlpha = 1

    const drawSigBlock = (
      cx: number,
      sigImg: HTMLImageElement | null,
      name: string,
      roleTitle: string
    ) => {
      if (allowExternalImages && sigImg) {
        const ratio = Math.min(320 / sigImg.width, 108 / sigImg.height)
        const sw = Math.round(sigImg.width * ratio)
        const sh = Math.round(sigImg.height * ratio)
        ctx.drawImage(sigImg, cx - sw / 2, sigBaseY - 34 - sh, sw, sh)
      }
      ctx.strokeStyle = theme.textMuted
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(cx - 220, sigBaseY - 30)
      ctx.lineTo(cx + 220, sigBaseY - 30)
      ctx.stroke()

      if (name) {
        ctx.fillStyle = theme.textMain
        drawFittedSingleLine(ctx, name, cx, sigBaseY + 12, 460, 35, "bold", fontStack, "center")
      }
      if (roleTitle) {
        ctx.fillStyle = theme.textMuted
        drawFittedSingleLine(ctx, roleTitle, cx, sigBaseY + 48, 460, 27, "normal", fontStack, "center")
      }
    }

    const leftSigX = leftMargin + 330
    const rightSigX = rightMargin - 330

    if (item.signatory_mode === "both") {
      drawSigBlock(leftSigX, presSigImg, sig.presName, sig.presTitle)
      drawSigBlock(rightSigX, gsSigImg, sig.gsName, sig.gsTitle)
    } else if (item.signatory_mode === "president") {
      drawSigBlock(rightSigX, presSigImg, sig.presName, sig.presTitle)
    } else if (item.signatory_mode === "gs") {
      drawSigBlock(rightSigX, gsSigImg, sig.gsName, sig.gsTitle)
    } else if (item.signatory_mode === "custom" && (sig.customName || sig.customTitle || customSigImg)) {
      drawSigBlock(rightSigX, customSigImg, sig.customName, sig.customTitle)
    }

    if (allowExternalImages && sealImg && item.signatory_mode !== "none") {
      const sealX = Math.round((leftMargin + rightMargin) / 2 - 110)
      ctx.drawImage(sealImg, sealX, sigBaseY - 150, 220, 220)
    }

    const footX = layoutId === "modern_sidebar_press" ? 80 : 60
    const footW = layoutId === "modern_sidebar_press" ? W - 132 : W - 120
    const footBg =
      layoutId === "classic_seal_ruled" ||
      layoutId === "corner_crest_frame" ||
      layoutId === "arch_crest_certificate"
        ? theme.isDarkHeader && layoutId === "arch_crest_certificate"
          ? theme.headerBg
          : theme.accent
        : theme.headerBg
    const footText =
      layoutId === "classic_seal_ruled" ||
      layoutId === "corner_crest_frame" ||
      layoutId === "arch_crest_certificate"
        ? "#ffffff"
        : theme.headerText

    ctx.fillStyle = footBg
    ctx.fillRect(footX, H - 130, footW, 74)
    ctx.textAlign = "center"
    ctx.fillStyle = footText
    ctx.font = "bold 28px sans-serif"
    ctx.fillText(
      `${b.orgNameEn || "MBSTU Reporters' Unity"} · ${CARD_WEBSITE_URL}`,
      footX + footW / 2,
      H - 83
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
  const sig = resolveSignatories(item, settings)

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
      ? "text-[2.05cqw] leading-[1.58]"
      : bodyLen > 420
        ? "text-[2.3cqw] leading-[1.64]"
        : displayPhoto
          ? "text-[2.35cqw] leading-[1.65]"
          : "text-[2.65cqw] leading-[1.72]"

  const isSidebarLayout = layoutId === "modern_sidebar_press"
  const isRuledLayout = layoutId === "classic_seal_ruled"
  const isCornerLayout = layoutId === "corner_crest_frame"
  const isSplitRibbon = layoutId === "split_banner_ribbon"
  const isTopBottomBar = layoutId === "top_bottom_accent_bar"
  const isArchCrest = layoutId === "arch_crest_certificate"
  const isMinimalGrid = layoutId === "minimal_editorial_grid"

  const archHeaderBg = theme.isDarkHeader ? theme.headerBg : theme.accent
  const splitSubColor = theme.isDarkHeader ? "#bae6fd" : theme.accent

  const cardElement = (
    <article
      className={`relative w-full ${maxWidthClass} mx-auto aspect-[210/297] shadow-2xl overflow-hidden flex flex-col justify-between select-text`}
      style={{
        containerType: "inline-size",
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
          className="pointer-events-none absolute inset-y-0 left-0 w-[1.4cqw] z-20"
          style={{ backgroundColor: theme.accent }}
        />
      )}
      {isSidebarLayout && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[3.4cqw] z-20 flex"
          style={{ backgroundColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}
        >
          <span className="ml-auto h-full w-[0.55cqw]" style={{ backgroundColor: theme.accent }} />
        </div>
      )}
      {isTopBottomBar && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.4cqw] z-20" style={{ backgroundColor: theme.accent }} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.4cqw] z-20" style={{ backgroundColor: theme.accent }} />
        </>
      )}

      {/* ভেতরের সূক্ষ্ম বর্ডার */}
      {!isSidebarLayout && !isTopBottomBar && (
        <div
          className="pointer-events-none absolute inset-[1cqw] border opacity-30"
          style={{ borderColor: theme.accent }}
        />
      )}

      {/* কর্নার ফ্রেম ব্র্যাকেট */}
      {isCornerLayout && (
        <>
          <span className="pointer-events-none absolute top-[0.7cqw] left-[0.7cqw] size-[4.8cqw] border-t-[0.7cqw] border-l-[0.7cqw] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute top-[0.7cqw] right-[0.7cqw] size-[4.8cqw] border-t-[0.7cqw] border-r-[0.7cqw] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute bottom-[0.7cqw] left-[0.7cqw] size-[4.8cqw] border-b-[0.7cqw] border-l-[0.7cqw] z-20" style={{ borderColor: theme.accent }} />
          <span className="pointer-events-none absolute bottom-[0.7cqw] right-[0.7cqw] size-[4.8cqw] border-b-[0.7cqw] border-r-[0.7cqw] z-20" style={{ borderColor: theme.accent }} />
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
        <header className="relative z-10 pl-[5.5cqw] pr-[4cqw] pt-[2.4cqw] pb-[0.8cqw] shrink-0">
          <div className="flex items-center justify-between gap-[2cqw]">
            {item.show_org_logo ? (
              <div
                className="size-[10cqw] rounded-full bg-white p-[0.6cqw] shadow-md flex items-center justify-center border-2 shrink-0"
                style={{ borderColor: theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[10cqw] shrink-0" />
            )}

            <div className="min-w-0 flex-1 text-center space-y-[0.35cqw]">
              <h3
                className="font-serif text-[3.1cqw] font-black leading-tight truncate"
                style={{ color: theme.textMain }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p
                className="text-[1.55cqw] font-bold uppercase tracking-wider truncate"
                style={{ color: theme.accent }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              {item.show_address && (
                <p className="text-[1.2cqw] line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div
                className="size-[9cqw] rounded-full bg-white p-[0.6cqw] shadow-md flex items-center justify-center border shrink-0"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[9cqw] shrink-0" />
            )}
          </div>
          <div className="pt-[1.2cqw] space-y-[0.3cqw]">
            <div className="h-[0.25cqw] w-full" style={{ backgroundColor: theme.border }} />
            <div className="h-[0.16cqw] w-full" style={{ backgroundColor: theme.accent }} />
          </div>
        </header>
      ) : isCornerLayout ? (
        <header className="relative z-10 px-[4cqw] pt-[3cqw] shrink-0">
          <div
            className="rounded-xl border px-[2.8cqw] py-[2cqw] flex items-center justify-between gap-[2cqw] shadow-2xs"
            style={{ borderColor: theme.accent, backgroundColor: "rgba(11, 110, 125, 0.06)" }}
          >
            {item.show_org_logo ? (
              <div
                className="size-[10cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[10cqw] shrink-0" />
            )}

            <div className="min-w-0 flex-1 text-center space-y-[0.4cqw]">
              <p
                className="text-[1.5cqw] font-extrabold uppercase tracking-widest truncate"
                style={{ color: theme.accent }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              <h3
                className="font-serif text-[3.1cqw] font-black leading-tight truncate"
                style={{ color: theme.textMain }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              {item.show_address && (
                <p className="text-[1.25cqw] line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div
                className="size-[9cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[9cqw] shrink-0" />
            )}
          </div>
        </header>
      ) : isSidebarLayout ? (
        <header className="relative z-10 pl-[6cqw] pr-[3.8cqw] pt-[2.8cqw] pb-[1cqw] shrink-0">
          <div
            className="flex items-center justify-between gap-[2cqw] pb-[1.6cqw] border-b-[0.45cqw]"
            style={{ borderBottomColor: theme.isDarkHeader ? theme.headerBg : theme.accent }}
          >
            <div className="flex items-center gap-[2cqw] min-w-0 flex-1">
              {item.show_org_logo && (
                <div
                  className="size-[10cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border-2"
                  style={{ borderColor: theme.accent }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
                </div>
              )}
              <div className="min-w-0 flex-1 text-left space-y-[0.4cqw]">
                <h3
                  className="font-serif text-[3cqw] font-black leading-tight truncate"
                  style={{ color: theme.textMain }}
                >
                  {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
                </h3>
                <p
                  className="text-[1.5cqw] font-bold uppercase tracking-wider truncate"
                  style={{ color: theme.accent }}
                >
                  {b.orgNameEn || "MBSTU Reporters' Unity"}
                </p>
                {item.show_address && (
                  <p className="text-[1.25cqw] line-clamp-1" style={{ color: theme.textMuted }}>
                    {f.addressBn} · {f.phone}
                  </p>
                )}
              </div>
            </div>
            {item.show_univ_logo && b.univLogoUrl && (
              <div
                className="size-[8.8cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
        </header>
      ) : isSplitRibbon ? (
        <header
          className="relative z-10 flex flex-row items-stretch border-b-[0.45cqw] shrink-0"
          style={{ borderBottomColor: theme.accent }}
        >
          <div
            className="w-[62%] px-[2.6cqw] py-[2.2cqw] flex items-center gap-[1.8cqw] min-w-0"
            style={{ backgroundColor: theme.headerBg, color: theme.headerText }}
          >
            {item.show_org_logo && (
              <div
                className="size-[9.5cqw] rounded-full bg-white p-[0.55cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.isDarkHeader ? "#ffffff" : theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-[0.35cqw]">
              <h3
                className="font-serif text-[2.65cqw] font-black leading-tight truncate"
                style={{ color: theme.headerText }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p
                className="text-[1.4cqw] font-bold uppercase tracking-wider truncate"
                style={{ color: splitSubColor }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
            </div>
          </div>

          <div
            className="w-[38%] px-[2.2cqw] py-[2.2cqw] flex items-center justify-end gap-[1.5cqw] min-w-0"
            style={{ backgroundColor: theme.accent, color: "#ffffff" }}
          >
            {item.show_address && (
              <div className="min-w-0 flex-1 text-right text-[1.2cqw] leading-snug text-white space-y-[0.2cqw]">
                <p className="line-clamp-2">{f.addressBn}</p>
                <p className="font-bold truncate">{f.phone}</p>
              </div>
            )}
            {item.show_univ_logo && b.univLogoUrl && (
              <div className="size-[8.5cqw] rounded-full bg-white p-[0.55cqw] shadow flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            )}
          </div>
        </header>
      ) : isTopBottomBar ? (
        <header
          className="relative z-10 px-[3.5cqw] pt-[2.8cqw] pb-[1.5cqw] border-b shrink-0"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center justify-between gap-[2cqw]">
            {item.show_org_logo ? (
              <div
                className="size-[10cqw] rounded-full bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border-2"
                style={{ borderColor: theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[10cqw] shrink-0" />
            )}

            <div className="text-center min-w-0 flex-1 space-y-[0.4cqw]">
              <h3
                className="font-serif text-[3.1cqw] font-black leading-tight truncate"
                style={{ color: theme.textMain }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p
                className="text-[1.55cqw] font-bold uppercase tracking-wider truncate"
                style={{ color: theme.accent }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              {item.show_address && (
                <p className="text-[1.25cqw] line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div
                className="size-[9cqw] rounded-full bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[9cqw] shrink-0" />
            )}
          </div>
        </header>
      ) : isArchCrest ? (
        <header
          className="relative z-10 px-[4.5cqw] pt-[2.4cqw] pb-[3.6cqw] shrink-0 rounded-b-[50%_24%] shadow-sm"
          style={{ backgroundColor: archHeaderBg, color: "#ffffff" }}
        >
          <div className="flex items-center justify-between gap-[2cqw]">
            {item.show_org_logo ? (
              <div
                className="size-[9.8cqw] rounded-full bg-white p-[0.6cqw] shadow-lg flex items-center justify-center border-2 shrink-0"
                style={{ borderColor: "#ffffff" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[9.8cqw] shrink-0" />
            )}

            <div className="min-w-0 flex-1 text-center space-y-[0.3cqw]">
              <h3
                className="font-serif text-[3.1cqw] font-black leading-tight truncate"
                style={{ color: "#ffffff" }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p
                className="text-[1.55cqw] font-bold uppercase tracking-wider truncate"
                style={{ color: "#fde047" }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              {item.show_address && (
                <p className="text-[1.2cqw] line-clamp-1 opacity-90" style={{ color: "#e2e8f0" }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div
                className="size-[8.8cqw] rounded-full bg-white p-[0.55cqw] shadow-md flex items-center justify-center border border-white/80 shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[8.8cqw] shrink-0" />
            )}
          </div>
        </header>
      ) : isMinimalGrid ? (
        <header
          className="relative z-10 px-[3.8cqw] py-[2.2cqw] border-b-[0.45cqw] shrink-0"
          style={{ borderBottomColor: theme.border }}
        >
          <div className="flex items-center justify-between gap-[2cqw]">
            {item.show_org_logo ? (
              <div
                className="size-[9.8cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.accent }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.orgLogoUrl || "/logo.png"} alt={b.orgNameEn} className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[9.8cqw] shrink-0" />
            )}

            <div className="min-w-0 flex-1 text-center space-y-[0.3cqw]">
              <h3
                className="font-serif text-[3.1cqw] font-black leading-tight truncate"
                style={{ color: theme.textMain }}
              >
                {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
              </h3>
              <p
                className="text-[1.55cqw] font-bold uppercase tracking-wider truncate"
                style={{ color: theme.accent }}
              >
                {b.orgNameEn || "MBSTU Reporters' Unity"}
              </p>
              {item.show_address && (
                <p className="text-[1.25cqw] line-clamp-1" style={{ color: theme.textMuted }}>
                  {f.addressBn} · {f.phone}
                </p>
              )}
            </div>

            {item.show_univ_logo && b.univLogoUrl ? (
              <div
                className="size-[8.8cqw] rounded-xl bg-white p-[0.6cqw] shadow flex items-center justify-center shrink-0 border"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.univLogoUrl} alt="MBSTU" className="size-full object-contain" />
              </div>
            ) : (
              <span className="size-[8.8cqw] shrink-0" />
            )}
          </div>
        </header>
      ) : (
        <header
          className="relative z-10 px-[3.8cqw] py-[2.4cqw] flex items-center justify-between gap-[2cqw] border-b-[0.45cqw] shrink-0"
          style={{
            backgroundColor: theme.headerBg,
            color: theme.headerText,
            borderBottomColor: theme.accent,
          }}
        >
          {item.show_org_logo ? (
            <div className="size-[10.5cqw] rounded-full bg-white p-[0.65cqw] shadow-md flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.orgLogoUrl || "/logo.png"}
                alt={b.orgNameEn}
                className="size-full object-contain"
              />
            </div>
          ) : (
            <span className="size-[10.5cqw] shrink-0" />
          )}

          <div className="min-w-0 flex-1 text-center space-y-[0.35cqw]">
            <h3
              className="font-serif text-[3.2cqw] font-black leading-tight truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
            </h3>
            <p
              className="text-[1.6cqw] font-bold uppercase tracking-wider opacity-95 truncate"
              style={{ color: theme.headerText }}
            >
              {b.orgNameEn || "MBSTU Reporters' Unity"}
            </p>
            {item.show_address && (
              <p
                className="text-[1.25cqw] opacity-90 line-clamp-1"
                style={{ color: theme.headerText }}
              >
                {f.addressBn} · {f.phone}
              </p>
            )}
          </div>

          {item.show_univ_logo && b.univLogoUrl ? (
            <div className="size-[9.5cqw] rounded-full bg-white p-[0.65cqw] shadow-md flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.univLogoUrl}
                alt="MBSTU"
                className="size-full object-contain"
              />
            </div>
          ) : (
            <span className="size-[9.5cqw] shrink-0" />
          )}
        </header>
      )}

      {/* ==================== ২. মূল কন্টেন্ট ==================== */}
      <div
        className={`relative z-10 flex-1 ${
          isSidebarLayout
            ? "pl-[6cqw] pr-[4cqw]"
            : isRuledLayout
              ? "pl-[5.5cqw] pr-[4cqw]"
              : isArchCrest
                ? "px-[4.8cqw]"
                : "px-[4.2cqw]"
        } py-[2cqw] flex flex-col justify-between min-h-0`}
      >
        <div
          className={`flex-1 flex flex-col space-y-[1.4cqw] min-h-0 overflow-hidden ${
            isArchCrest ? "rounded-xl border p-[2.2cqw]" : ""
          }`}
          style={
            isArchCrest
              ? { borderColor: `${theme.accent}44`, backgroundColor: "rgba(255,255,255,0.4)" }
              : undefined
          }
        >
          <div
            className="flex items-center justify-between gap-[1.5cqw] text-[1.6cqw] font-bold border-b pb-[0.8cqw] shrink-0"
            style={{ color: theme.textMuted, borderColor: `${theme.border}33` }}
          >
            <span className="truncate">{item.ref_number ? `স্মারক নং: ${item.ref_number}` : ""}</span>
            <span className="inline-flex items-center gap-[0.6cqw] ml-auto shrink-0">
              <CalendarDays className="size-[1.7cqw] shrink-0" />
              <span>তারিখ: {item.issue_date}</span>
            </span>
          </div>

          <div className={`${isSidebarLayout ? "text-left" : "text-center"} shrink-0`}>
            <span
              className={`inline-flex items-center gap-[0.6cqw] ${
                isRuledLayout ? "rounded-md" : "rounded-full"
              } px-[2.4cqw] py-[0.55cqw] text-[1.65cqw] font-extrabold shadow-2xs`}
              style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
            >
              {item.is_pinned && <Pin className="size-[1.5cqw]" />}
              <span>{badgeText}</span>
            </span>
          </div>

          <div className={`${isSidebarLayout ? "text-left" : "text-center"} space-y-[0.55cqw] shrink-0`}>
            <h2
              className="font-serif text-[3.1cqw] font-black leading-snug"
              style={{ color: theme.textMain }}
            >
              {item.title}
            </h2>
            {item.subtitle && (
              <p
                className="text-[1.95cqw] font-bold leading-snug"
                style={{ color: theme.accent }}
              >
                {item.subtitle}
              </p>
            )}
          </div>

          {item.recipient_name && (
            <div
              className="mx-auto w-full max-w-[85%] rounded-xl border px-[2.5cqw] py-[1cqw] text-center shrink-0"
              style={{
                borderColor: theme.accent,
                backgroundColor: "rgba(11, 110, 125, 0.08)",
              }}
            >
              <p className="font-bold text-[2.3cqw]" style={{ color: theme.textMain }}>
                {item.recipient_name}
              </p>
              {item.recipient_designation && (
                <p className="text-[1.6cqw]" style={{ color: theme.textMuted }}>
                  {item.recipient_designation}
                </p>
              )}
            </div>
          )}

          {displayPhoto && (
            <figure className="flex flex-col items-center space-y-[0.5cqw] my-[0.3cqw] shrink-0">
              <div
                className="p-[0.5cqw] rounded-xl bg-white border shadow-2xs max-w-full"
                style={{ borderColor: theme.border }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayPhoto}
                  alt={item.photo_caption || item.title}
                  className="max-h-[24cqw] w-auto max-w-full rounded-lg object-contain"
                />
              </div>
              {item.photo_caption && (
                <figcaption
                  className="text-[1.45cqw] italic font-semibold text-center px-[1.5cqw]"
                  style={{ color: theme.textMuted }}
                >
                  ছবি: {item.photo_caption}
                </figcaption>
              )}
            </figure>
          )}

          <div
            className={`whitespace-pre-line text-left font-medium min-h-0 flex-1 overflow-hidden ${bodySizeCls}`}
            style={{ color: theme.textMain }}
          >
            {item.body}
          </div>
        </div>

        {/* ==================== ৩. স্বাক্ষর ও সিল ==================== */}
        {item.signatory_mode !== "none" && (
          <div
            className="mt-[1.4cqw] pt-[1.2cqw] border-t flex items-end justify-between gap-[1.5cqw] text-center shrink-0"
            style={{ borderColor: `${theme.border}33` }}
          >
            {item.signatory_mode === "both" || item.signatory_mode === "president" ? (
              <div className="flex-1 min-w-0 space-y-[0.35cqw]">
                <div className="h-[5.2cqw] flex items-center justify-center">
                  {sig.presSig && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sig.presSig}
                      alt={sig.presName}
                      className="max-h-full max-w-[18cqw] object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto w-[22cqw] border-t-[0.22cqw]" style={{ borderColor: theme.textMuted }} />
                <p className="text-[1.75cqw] font-bold truncate" style={{ color: theme.textMain }}>
                  {sig.presName}
                </p>
                <p className="text-[1.35cqw] truncate" style={{ color: theme.textMuted }}>
                  {sig.presTitle}
                </p>
              </div>
            ) : (
              <div className="flex-1" />
            )}

            {item.show_seal && s.sealUrl && (
              <div className="shrink-0 px-[0.4cqw]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.sealUrl}
                  alt="Official Seal"
                  className="size-[9.5cqw] object-contain opacity-95"
                />
              </div>
            )}

            {item.signatory_mode === "both" || item.signatory_mode === "gs" ? (
              <div className="flex-1 min-w-0 space-y-[0.35cqw]">
                <div className="h-[5.2cqw] flex items-center justify-center">
                  {sig.gsSig && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sig.gsSig}
                      alt={sig.gsName}
                      className="max-h-full max-w-[18cqw] object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto w-[22cqw] border-t-[0.22cqw]" style={{ borderColor: theme.textMuted }} />
                <p className="text-[1.75cqw] font-bold truncate" style={{ color: theme.textMain }}>
                  {sig.gsName}
                </p>
                <p className="text-[1.35cqw] truncate" style={{ color: theme.textMuted }}>
                  {sig.gsTitle}
                </p>
              </div>
            ) : item.signatory_mode === "custom" && (sig.customName || sig.customTitle || sig.customSig) ? (
              <div className="flex-1 min-w-0 space-y-[0.35cqw]">
                <div className="h-[5.2cqw] flex items-center justify-center">
                  {sig.customSig && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sig.customSig}
                      alt={sig.customName}
                      className="max-h-full max-w-[18cqw] object-contain"
                    />
                  )}
                </div>
                <div className="mx-auto w-[22cqw] border-t-[0.22cqw]" style={{ borderColor: theme.textMuted }} />
                <p className="text-[1.75cqw] font-bold truncate" style={{ color: theme.textMain }}>
                  {sig.customName}
                </p>
                <p className="text-[1.35cqw] truncate" style={{ color: theme.textMuted }}>
                  {sig.customTitle}
                </p>
              </div>
            ) : (
              <div className="flex-1" />
            )}
          </div>
        )}
      </div>

      {/* ==================== ৪. ফুটার বার ==================== */}
      <footer
        className={`relative z-10 py-[1.1cqw] ${
          isSidebarLayout ? "pl-[6cqw] pr-[3.5cqw]" : "px-[3.5cqw]"
        } text-center text-[1.45cqw] font-bold tracking-wide shrink-0`}
        style={{
          backgroundColor:
            isRuledLayout || isCornerLayout || isArchCrest
              ? theme.isDarkHeader && isArchCrest
                ? theme.headerBg
                : theme.accent
              : theme.headerBg,
          color:
            isRuledLayout || isCornerLayout || isArchCrest
              ? "#ffffff"
              : theme.headerText,
        }}
      >
        {`${b.orgNameEn || "MBSTU Reporters' Unity"} · ${CARD_WEBSITE_URL}`}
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
              <span>বিস্তারিত</span>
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
