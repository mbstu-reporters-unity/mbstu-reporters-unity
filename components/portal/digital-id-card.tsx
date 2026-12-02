'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import QRCode from 'qrcode'
import {
  QrCode,
  Printer,
  Check,
  Copy,
  ShieldCheck,
  ExternalLink,
  Award,
  CreditCard,
  GraduationCap,
  Newspaper,
  Download,
  Droplet,
  Lock,
} from 'lucide-react'
import { POSITIONS } from '@/lib/sb'
import { getMemberSerialCode } from '@/lib/member-skills'
import { useLang } from '@/lib/i18n'
import { useSiteSettings } from './site-settings-context'
import { QrCodeImage } from './qr-code-image'

export interface DigitalMemberInfo {
  id: string
  full_name: string
  department?: string | null
  batch?: string | null
  newspaper_name?: string | null
  avatar_url?: string | null
  role?: string | null
  user_type?: string | null
  designation?: string | null
  executive_position_bn?: string | null
  blood_group?: string | null
  press_id?: string | null
  approved: boolean
  created_at?: string
}

const CANONICAL_BASE = 'https://mbsturu.me'

function getLoggedInUserId(): string | null {
  try {
    const t = localStorage.getItem('mbstu_admin_token')
    if (!t) return null
    const parts = t.split('.')
    if (parts.length !== 3) return null
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.exp && Date.now() >= payload.exp * 1000) return null
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

function formatMonthYear(iso: string | undefined, lang: 'bn' | 'en', addYears = 0): string {
  const base = iso ? new Date(iso) : new Date('2026-01-01T00:00:00Z')
  const safeDate = Number.isNaN(base.getTime()) ? new Date('2026-01-01T00:00:00Z') : base
  const target = new Date(safeDate.getTime())
  target.setFullYear(target.getFullYear() + addYears)

  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).format(target)
}

function resolveRoleLabels(member: DigitalMemberInfo): { bn: string; en: string } {
  if (member.executive_position_bn) {
    const matched = POSITIONS.find((p) => p.bn === member.executive_position_bn)
    return {
      bn: member.executive_position_bn,
      en: matched?.en || member.executive_position_bn,
    }
  }
  if (member.designation) {
    return { bn: member.designation, en: member.designation }
  }
  if (member.role === 'admin') {
    return { bn: 'প্রধান অ্যাডমিন ও সাংবাদিক', en: 'Chief Admin & Journalist' }
  }
  if (member.role === 'moderator') {
    return { bn: 'মডারেটর ও ক্যাম্পাস সাংবাদিক', en: 'Moderator & Campus Journalist' }
  }
  if (member.user_type === 'teacher') {
    return { bn: 'শিক্ষক কলামিস্ট', en: 'Faculty Columnist' }
  }
  if (member.user_type === 'staff') {
    return { bn: 'কর্মকর্তা সদস্য', en: 'Administrative Member' }
  }
  if (member.user_type === 'reporter' || member.newspaper_name) {
    return { bn: 'ক্যাম্পাস সাংবাদিক', en: 'Campus Journalist' }
  }
  return { bn: 'সাধারণ সদস্য', en: 'General Member' }
}

function withCacheBust(url: string): string {
  const sep = url.includes('?') ? '&' : '?'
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
    const timer = setTimeout(() => finish(null), 4000)
    const img = new Image()
    if (useCors) img.crossOrigin = 'anonymous'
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
    const timer = setTimeout(() => controller.abort(), 4500)
    const res = await fetch(src, { mode, cache: 'no-store', signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return null
    const blob = await res.blob()
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '')
      reader.onerror = () => resolve('')
      reader.readAsDataURL(blob)
    })
    if (!dataUrl) return null
    return await imageViaElement(dataUrl, false)
  } catch {
    return null
  }
}

async function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null
  if (src.startsWith('data:')) {
    return imageViaElement(src, false)
  }
  if (src.startsWith('/')) {
    const viaEl = await imageViaElement(withCacheBust(src), false)
    if (viaEl) return viaEl
    return imageViaFetch(withCacheBust(src), 'same-origin')
  }
  const direct = await imageViaFetch(withCacheBust(src), 'cors')
  if (direct) return direct

  if (/^https:\/\//i.test(src)) {
    const proxied = await imageViaFetch(
      `/api/card-image?url=${encodeURIComponent(src)}`,
      'same-origin'
    )
    if (proxied) return proxied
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

function measureLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'center'
): number {
  const lines = measureLines(ctx, text, maxWidth)
  ctx.textAlign = align
  lines.forEach((l, idx) => {
    ctx.fillText(l, x, y + idx * lineHeight)
  })
  return y + lines.length * lineHeight
}

export function DigitalIdCard({
  member,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  orgNameEn = "MBSTU Reporters' Unity",
  orgLogoUrl = '/logo.png',
  hideVerifyLink = false,
  allowDownload,
}: {
  member: DigitalMemberInfo
  orgNameBn?: string
  orgNameEn?: string
  orgLogoUrl?: string
  hideVerifyLink?: boolean
  allowDownload?: boolean
}) {
  const { lang, pick } = useLang()
  const settings = useSiteSettings()
  const sigs = settings.signatures || {}

  const [viewMode, setViewMode] = useState<'id_card' | 'certificate'>('id_card')
  const [origin, setOrigin] = useState(CANONICAL_BASE)
  const [copied, setCopied] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [printActive, setPrintActive] = useState(false)
  const [downloadingPng, setDownloadingPng] = useState(false)
  const [isOwnerLoggedIn, setIsOwnerLoggedIn] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined' && window.location.origin) {
      setOrigin(window.location.origin)
    }
    const uid = getLoggedInUserId()
    setIsOwnerLoggedIn(Boolean(uid && uid === member.id))
  }, [member.id])

  useEffect(() => {
    const cleanupPrint = () => {
      document.body.classList.remove('printing-id-card')
      setPrintActive(false)
    }
    window.addEventListener('afterprint', cleanupPrint)
    return () => {
      window.removeEventListener('afterprint', cleanupPrint)
      document.body.classList.remove('printing-id-card')
    }
  }, [])

  const canDownloadOrPrint = allowDownload ?? isOwnerLoggedIn
  const serialCode = getMemberSerialCode(member.id, member.press_id)
  const verifyPath = `/verify-member/${encodeURIComponent(member.id)}`
  const verifyFullUrl = `${origin || CANONICAL_BASE}${verifyPath}`

  const roles = resolveRoleLabels(member)
  const roleLabel = pick(roles.bn, roles.en)
  const issueText = formatMonthYear(member.created_at, lang, 0)
  const validThruText = formatMonthYear(member.created_at, lang, 1)

  const presidentDisplayName = pick(
    sigs.presidentNameBn || 'মো. আলিফ হোসেন',
    sigs.presidentNameEn || 'Md. Alif Hossain'
  )

  async function copyVerifyLink() {
    try {
      await navigator.clipboard.writeText(verifyFullUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  function handlePrintCard() {
    if (typeof window === 'undefined' || !canDownloadOrPrint) return
    setPrintActive(true)
    document.body.classList.add('printing-id-card')

    setTimeout(async () => {
      const portal = document.getElementById('mbstu-print-portal')
      if (portal) {
        const imgs = Array.from(portal.querySelectorAll('img'))
        await Promise.all(
          imgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                if (img.complete && img.naturalWidth > 0) {
                  img.decode().catch(() => {}).finally(resolve)
                  return
                }
                const done = () => {
                  img.decode().catch(() => {}).finally(resolve)
                }
                img.addEventListener('load', done, { once: true })
                img.addEventListener('error', () => resolve(), { once: true })
                setTimeout(resolve, 2500)
              })
          )
        )
      }
      window.print()
    }, 80)
  }

  async function handleDownloadPng() {
    if (downloadingPng || !canDownloadOrPrint) return
    setDownloadingPng(true)
    try {
      const qrDataUrl = await QRCode.toDataURL(verifyFullUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 300,
        color: { dark: '#000000', light: '#FFFFFF' },
      })

      const [qrImg, logoImg, avatarImg, presSigImg, sealImg] = await Promise.all([
        loadCanvasImage(qrDataUrl),
        loadCanvasImage(orgLogoUrl || '/logo.png'),
        member.avatar_url ? loadCanvasImage(member.avatar_url) : Promise.resolve(null),
        sigs.presidentSignatureUrl ? loadCanvasImage(sigs.presidentSignatureUrl) : Promise.resolve(null),
        sigs.sealUrl ? loadCanvasImage(sigs.sealUrl) : Promise.resolve(null),
      ])

      const drawCard = (includeImages: boolean) => {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')!

        if (viewMode === 'id_card') {
          ctx.font = 'bold 34px sans-serif'
          const nameLines = measureLines(ctx, member.full_name, 660)
          const afterNameY = 428 + nameLines.length * 40
          const boxY = afterNameY + 66

          ctx.font = 'bold 20px sans-serif'
          const deptStr = member.department
            ? `${member.department}${member.batch ? ` (${member.batch})` : ''}`
            : ''
          const deptLines = deptStr ? measureLines(ctx, deptStr, 608) : []
          const paperLines = member.newspaper_name
            ? measureLines(ctx, member.newspaper_name, 608)
            : []

          let contentRowsH = 26
          if (deptLines.length > 0) contentRowsH += deptLines.length * 26 + 10
          if (paperLines.length > 0) contentRowsH += paperLines.length * 26 + 10
          if (member.blood_group) contentRowsH += 30
          const boxH = Math.max(185, contentRowsH + 54)
          const qrBoxY = boxY + boxH + 22
          const authY = qrBoxY + 210 + 38
          const totalH = authY + 62

          canvas.width = 760
          canvas.height = totalH

          const bg = ctx.createLinearGradient(0, 0, 760, totalH)
          bg.addColorStop(0, '#07143a')
          bg.addColorStop(0.55, '#0b2559')
          bg.addColorStop(1, '#083344')
          ctx.fillStyle = bg
          drawRoundedRect(ctx, 0, 0, 760, totalH, 36)
          ctx.fill()

          const hdr = ctx.createLinearGradient(0, 0, 760, 145)
          hdr.addColorStop(0, '#06b6d4')
          hdr.addColorStop(0.5, '#2563eb')
          hdr.addColorStop(1, '#4338ca')
          ctx.save()
          drawRoundedRect(ctx, 0, 0, 760, 150, 36)
          ctx.clip()
          ctx.fillStyle = hdr
          ctx.fillRect(0, 0, 760, 150)
          ctx.restore()

          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(76, 75, 40, 0, Math.PI * 2)
          ctx.fill()
          if (includeImages && logoImg) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(76, 75, 36, 0, Math.PI * 2)
            ctx.clip()
            ctx.drawImage(logoImg, 40, 39, 72, 72)
            ctx.restore()
          }

          ctx.fillStyle = '#ffffff'
          ctx.textAlign = 'left'
          ctx.font = 'bold 24px sans-serif'
          ctx.fillText(pick(orgNameBn, orgNameEn), 132, 68)
          ctx.fillStyle = '#cffafe'
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText(`${orgNameEn.toUpperCase()} • PRESS ID`, 132, 98)

          ctx.fillStyle = '#ffffff'
          drawRoundedRect(ctx, 616, 52, 112, 44, 22)
          ctx.fill()
          ctx.fillStyle = '#be123c'
          ctx.textAlign = 'center'
          ctx.font = 'bold 18px sans-serif'
          ctx.fillText('PRESS', 672, 81)

          ctx.strokeStyle = '#22d3ee'
          ctx.lineWidth = 6
          drawRoundedRect(ctx, 290, 195, 180, 180, 28)
          ctx.stroke()
          ctx.save()
          drawRoundedRect(ctx, 293, 198, 174, 174, 25)
          ctx.clip()
          if (includeImages && avatarImg) {
            const scale = Math.max(174 / avatarImg.width, 174 / avatarImg.height)
            const dw = avatarImg.width * scale
            const dh = avatarImg.height * scale
            ctx.drawImage(avatarImg, 293 + (174 - dw) / 2, 198, dw, dh)
          } else {
            ctx.fillStyle = '#0284c7'
            ctx.fillRect(293, 198, 174, 174)
            ctx.fillStyle = '#ffffff'
            ctx.textAlign = 'center'
            ctx.font = 'bold 72px sans-serif'
            ctx.fillText(member.full_name.charAt(0), 380, 308)
          }
          ctx.restore()

          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 34px sans-serif'
          wrapCanvasText(ctx, member.full_name, 380, 428, 660, 40, 'center')

          ctx.fillStyle = 'rgba(34, 211, 238, 0.22)'
          drawRoundedRect(ctx, 180, afterNameY + 4, 400, 42, 21)
          ctx.fill()
          ctx.fillStyle = '#a5f3fc'
          ctx.font = 'bold 20px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(roleLabel, 380, afterNameY + 32)

          ctx.fillStyle = 'rgba(255, 255, 255, 0.09)'
          drawRoundedRect(ctx, 48, boxY, 664, boxH, 24)
          ctx.fill()

          ctx.textAlign = 'left'
          let infoY = boxY + 42
          if (deptStr) {
            ctx.fillStyle = '#f1f5f9'
            ctx.font = 'bold 20px sans-serif'
            infoY = wrapCanvasText(ctx, deptStr, 76, infoY, 608, 26, 'left') + 10
          }
          if (member.newspaper_name) {
            ctx.fillStyle = '#fde68a'
            ctx.font = 'bold 20px sans-serif'
            infoY = wrapCanvasText(ctx, member.newspaper_name, 76, infoY, 608, 26, 'left') + 10
          }
          if (member.blood_group) {
            ctx.fillStyle = '#fda4af'
            ctx.font = 'bold 19px sans-serif'
            ctx.fillText(
              `${pick('রক্তের গ্রুপ:', 'Blood Group:')} ${member.blood_group}`,
              76,
              infoY
            )
          }

          const bottomLineY = boxY + boxH - 22
          ctx.strokeStyle = 'rgba(255,255,255,0.16)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(76, bottomLineY - 26)
          ctx.lineTo(684, bottomLineY - 26)
          ctx.stroke()

          ctx.fillStyle = '#67e8f9'
          ctx.font = 'bold 17px monospace'
          ctx.fillText(`ID: ${serialCode}`, 76, bottomLineY)
          ctx.textAlign = 'right'
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText(
            `${pick('ইস্যু:', 'Issued:')} ${issueText}  |  ${pick('মেয়াদ:', 'Valid:')} ${validThruText}`,
            684,
            bottomLineY
          )

          ctx.fillStyle = '#ffffff'
          drawRoundedRect(ctx, 48, qrBoxY, 664, 210, 24)
          ctx.fill()
          if (qrImg) ctx.drawImage(qrImg, 70, qrBoxY + 18, 174, 174)

          ctx.textAlign = 'left'
          ctx.fillStyle = '#0f172a'
          ctx.font = 'bold 24px sans-serif'
          ctx.fillText(pick('স্ক্যান করে যাচাই করুন', 'Scan to Verify'), 270, qrBoxY + 56)
          ctx.fillStyle = '#475569'
          ctx.font = '18px sans-serif'
          wrapCanvasText(
            ctx,
            pick(
              'এই QR কোড স্ক্যান করলে সদস্যের অফিশিয়াল স্ট্যাটাস সরাসরি যাচাই করা যাবে।',
              'Scan this QR code to verify official active membership status online.'
            ),
            270,
            qrBoxY + 92,
            418,
            25,
            'left'
          )

          ctx.fillStyle = '#d1fae5'
          drawRoundedRect(ctx, 270, qrBoxY + 150, 210, 34, 17)
          ctx.fill()
          ctx.fillStyle = '#065f46'
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText('● Active & Verified', 292, qrBoxY + 173)

          ctx.textAlign = 'left'
          ctx.fillStyle = '#cbd5e1'
          ctx.font = '16px sans-serif'
          ctx.fillText(pick('কর্তৃপক্ষের অনুমোদন:', 'Authorised By:'), 52, authY)
          ctx.textAlign = 'right'
          ctx.fillStyle = '#a5f3fc'
          ctx.font = 'bold 16px sans-serif'
          ctx.fillText(
            pick('কার্যনির্বাহী পরিষদ, MBSTURU', 'Executive Council, MBSTURU'),
            708,
            authY
          )

          ctx.fillStyle = '#94a3b8'
          ctx.textAlign = 'center'
          ctx.font = '15px sans-serif'
          ctx.fillText(
            pick(
              'মাভাবিপ্রবি, সন্তোষ, টাঙ্গাইল-১৯০২ · অফিশিয়াল ডিজিটাল প্রেস কার্ড',
              'MBSTU, Santosh, Tangail-1902 · Official Digital Press Card'
            ),
            380,
            totalH - 22
          )
        } else {
          canvas.width = 1200
          canvas.height = 860

          const bg = ctx.createLinearGradient(0, 0, 1200, 860)
          bg.addColorStop(0, '#081235')
          bg.addColorStop(0.5, '#0c1e4a')
          bg.addColorStop(1, '#0f172a')
          ctx.fillStyle = bg
          ctx.fillRect(0, 0, 1200, 860)

          ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)'
          ctx.lineWidth = 10
          ctx.strokeRect(24, 24, 1152, 812)
          ctx.strokeStyle = 'rgba(252, 211, 77, 0.35)'
          ctx.lineWidth = 2
          ctx.strokeRect(42, 42, 1116, 776)

          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(600, 110, 44, 0, Math.PI * 2)
          ctx.fill()
          if (includeImages && logoImg) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(600, 110, 40, 0, Math.PI * 2)
            ctx.clip()
            ctx.drawImage(logoImg, 560, 70, 80, 80)
            ctx.restore()
          }

          ctx.textAlign = 'center'
          ctx.fillStyle = '#fcd34d'
          ctx.font = 'bold 18px sans-serif'
          ctx.fillText(orgNameEn.toUpperCase(), 600, 182)

          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 38px serif'
          ctx.fillText(pick(orgNameBn, orgNameEn), 600, 232)

          ctx.fillStyle = 'rgba(251, 191, 36, 0.2)'
          drawRoundedRect(ctx, 350, 256, 500, 44, 22)
          ctx.fill()
          ctx.fillStyle = '#fde68a'
          ctx.font = 'bold 18px sans-serif'
          ctx.fillText(
            pick(
              'অফিশিয়াল সদস্যপদ সনদপত্র (Certificate of Membership)',
              'OFFICIAL CERTIFICATE OF MEMBERSHIP'
            ),
            600,
            284
          )

          ctx.fillStyle = '#e2e8f0'
          ctx.font = '22px sans-serif'
          ctx.fillText(
            pick('এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', 'This is to certify that'),
            600,
            352
          )

          ctx.fillStyle = '#67e8f9'
          ctx.font = 'bold 42px serif'
          ctx.fillText(member.full_name, 600, 408)

          ctx.fillStyle = '#e2e8f0'
          ctx.font = '21px sans-serif'
          const bodyLine = pick(certificateTextBn, certificateTextEn)
          wrapCanvasText(ctx, bodyLine, 600, 464, 960, 32, 'center')

          ctx.textAlign = 'left'
          ctx.fillStyle = '#67e8f9'
          ctx.font = 'bold 18px monospace'
          ctx.fillText(`${pick('সনদ নং:', 'Cert ID:')} ${serialCode}`, 90, 668)
          ctx.fillStyle = '#cbd5e1'
          ctx.font = '18px sans-serif'
          ctx.fillText(
            `${pick('প্রদান:', 'Issued:')} ${issueText}  |  ${pick('মেয়াদ:', 'Valid:')} ${validThruText}`,
            90,
            702
          )
          ctx.fillStyle = '#6ee7b7'
          ctx.font = 'bold 18px sans-serif'
          ctx.fillText(
            pick('স্ট্যাটাস: ✓ যাচাইকৃত ও কার্যকর', 'Status: Verified & Active'),
            90,
            736
          )

          // স্বাক্ষর বা সিল ক্যানভাসে আঁকা
          if (includeImages && presSigImg) {
            ctx.drawImage(presSigImg, 480, 620, 160, 70)
          }
          if (includeImages && sealImg) {
            ctx.drawImage(sealImg, 670, 600, 90, 90)
          }

          ctx.textAlign = 'center'
          ctx.fillStyle = '#fde68a'
          ctx.font = 'bold 17px sans-serif'
          ctx.fillText(presidentDisplayName, 605, 714)
          ctx.strokeStyle = 'rgba(252,211,77,0.55)'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(475, 724)
          ctx.lineTo(735, 724)
          ctx.stroke()
          ctx.fillStyle = '#fcd34d'
          ctx.font = 'bold 17px sans-serif'
          ctx.fillText(
            pick('অনুমোদিত স্বাক্ষর ও সিল', 'Authorised Signatory'),
            605,
            752
          )
          ctx.fillStyle = '#cbd5e1'
          ctx.font = '15px sans-serif'
          ctx.fillText(
            pick('কার্যনির্বাহী পরিষদ, মাভাবিপ্রবি রিপোর্টার্স ইউনিটি', `Executive Council, ${orgNameEn}`),
            605,
            778
          )

          ctx.fillStyle = '#ffffff'
          drawRoundedRect(ctx, 940, 610, 165, 165, 16)
          ctx.fill()
          if (qrImg) ctx.drawImage(qrImg, 952, 622, 141, 141)
        }

        return canvas.toDataURL('image/png')
      }

      let dataUrl = ''
      try {
        dataUrl = drawCard(true)
      } catch {
        dataUrl = drawCard(false)
      }

      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${serialCode}-${viewMode === 'id_card' ? 'press-card' : 'certificate'}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } finally {
      setDownloadingPng(false)
    }
  }

  const certificateTextBn = (() => {
    const identityPart =
      member.user_type === 'teacher'
        ? `মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের${member.department ? ` ${member.department} বিভাগের` : ''} সম্মানিত শিক্ষক`
        : member.user_type === 'staff'
          ? 'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের কর্মকর্তা'
          : `মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের${member.department ? ` ${member.department}${member.batch ? ` (${member.batch})` : ''}-এর শিক্ষার্থী` : ' একজন শিক্ষার্থী'}`

    const mediaPart = member.newspaper_name
      ? ` এবং ${member.newspaper_name}-এর ক্যাম্পাস প্রতিনিধি`
      : ''

    const rolePart = member.executive_position_bn
      ? `। তিনি ${orgNameBn}-এর অনুমোদিত সদস্য ও বর্তমান ${member.executive_position_bn} হিসেবে দায়িত্ব পালন করছেন।`
      : `। তিনি ${orgNameBn}-এর একজন নিয়মিত ও অনুমোদিত ${roles.bn}।`

    return `${identityPart}${mediaPart}${rolePart}`
  })()

  const certificateTextEn = (() => {
    const identityPart =
      member.user_type === 'teacher'
        ? `Faculty Member${member.department ? `, Department of ${member.department}` : ''}, Mawlana Bhashani Science and Technology University`
        : member.user_type === 'staff'
          ? 'Administrative Official, Mawlana Bhashani Science and Technology University'
          : `${member.department ? `Student, Department of ${member.department}${member.batch ? ` (${member.batch})` : ''}, ` : ''}Mawlana Bhashani Science and Technology University`

    const mediaPart = member.newspaper_name ? `, representing ${member.newspaper_name},` : ''
    return `${identityPart}${mediaPart} is a verified and active member of ${orgNameEn}, serving as ${roles.en}.`
  })()

  const renderCardOrCertificate = (isPrint = false) =>
    viewMode === 'id_card' ? (
      <div
        className={`hero-daylight-dark-surface w-full max-w-sm rounded-3xl overflow-hidden border-2 border-cyan-400/60 bg-gradient-to-br from-[#07143a] via-[#0b2559] to-[#083344] text-white shadow-2xl ${
          isPrint ? 'mx-auto shadow-none' : ''
        }`}
      >
        <div className="bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-700 px-4 py-3.5 flex items-center gap-3 border-b border-white/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={orgLogoUrl || '/logo.png'}
            alt={orgNameEn}
            loading="eager"
            decoding="sync"
            className="size-11 rounded-full object-cover bg-white p-0.5 ring-2 ring-white/85 shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-serif text-[13px] sm:text-sm font-bold text-white leading-snug break-words">
              {pick(orgNameBn, orgNameEn)}
            </p>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-cyan-100 leading-tight break-words">
              {orgNameEn} • PRESS ID
            </p>
          </div>
          <span className="rounded-full bg-white text-rose-700 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider shrink-0 shadow">
            PRESS
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="relative">
              {member.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={member.avatar_url}
                  alt={member.full_name}
                  loading="eager"
                  decoding="sync"
                  className="size-24 rounded-2xl object-cover object-top ring-4 ring-cyan-400/70 shadow-xl bg-slate-900"
                />
              ) : (
                <div className="size-24 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-3xl flex items-center justify-center ring-4 ring-cyan-400/70 shadow-xl">
                  {member.full_name.charAt(0)}
                </div>
              )}

              {member.approved && (
                <span
                  className="absolute -bottom-2 -right-2 size-7 rounded-full bg-emerald-500 text-white ring-2 ring-slate-950 flex items-center justify-center shadow"
                  title={pick('যাচাইকৃত সদস্য', 'Verified Member')}
                >
                  <ShieldCheck className="size-4" />
                </span>
              )}
            </div>

            <div className="pt-1 space-y-1.5">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-white leading-snug break-words">
                {member.full_name}
              </h3>
              <span className="inline-block rounded-full bg-cyan-400/20 border border-cyan-400/40 text-cyan-200 px-3.5 py-0.5 text-xs font-bold">
                {roleLabel}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-2 text-xs">
            {member.department && (
              <p className="flex items-start gap-2 text-slate-100 leading-snug">
                <GraduationCap className="size-3.5 text-cyan-300 shrink-0 mt-0.5" />
                <span className="break-words">
                  {member.department}
                  {member.batch ? ` (${member.batch})` : ''}
                </span>
              </p>
            )}

            {member.newspaper_name && (
              <p className="flex items-start gap-2 text-amber-200 font-semibold leading-snug">
                <Newspaper className="size-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span className="break-words">{member.newspaper_name}</span>
              </p>
            )}

            {member.blood_group && (
              <p className="flex items-center gap-2 text-rose-200 font-semibold leading-snug">
                <Droplet className="size-3.5 text-rose-300 shrink-0" />
                <span>
                  {pick('রক্তের গ্রুপ:', 'Blood Group:')} {member.blood_group}
                </span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2 border-t border-white/15 text-[11px] text-cyan-200 font-mono">
              <span>ID: {serialCode}</span>
              <span>
                {pick('ইস্যু:', 'Issued:')} {issueText}
              </span>
              <span className="text-emerald-300 font-semibold">
                {pick('মেয়াদ:', 'Valid:')} {validThruText}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-inner">
            <div className="size-24 sm:size-28 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
              <QrCodeImage
                value={verifyFullUrl}
                alt={pick('সদস্য যাচাইয়ের QR কোড', 'Member verification QR code')}
                className="size-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1">
                <QrCode className="size-3.5 text-blue-600 shrink-0" />
                <span>{pick('স্ক্যান করে যাচাই করুন', 'Scan to Verify')}</span>
              </p>
              <p className="text-[10px] text-slate-600 leading-snug">
                {pick(
                  'এই QR কোড স্ক্যান করলে সদস্যের অফিশিয়াল স্ট্যাটাস ও পোর্টফোলিও সরাসরি যাচাই করা যাবে।',
                  'Scan this QR code to verify official active membership and portfolio.'
                )}
              </p>
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  member.approved
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {member.approved ? '● Active & Verified' : '● Inactive'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between px-1 pt-1 text-[10px] text-slate-300">
            <span>{pick('কর্তৃপক্ষের অনুমোদন:', 'Authorised By:')}</span>
            <span className="font-semibold text-cyan-200 border-t border-cyan-300/40 pt-0.5">
              {pick('কার্যনির্বাহী পরিষদ, MBSTURU', 'Executive Council, MBSTURU')}
            </span>
          </div>
        </div>

        <div className="bg-slate-950/85 px-4 py-2.5 text-center border-t border-white/10 flex items-center justify-between gap-2 text-[10px] text-slate-300">
          <span>{pick('মাভাবিপ্রবি, সন্তোষ, টাঙ্গাইল-১৯০২', 'MBSTU, Santosh, Tangail-1902')}</span>
          {!hideVerifyLink && !isPrint && (
            <Link
              href={verifyPath}
              className="inline-flex items-center gap-1 text-cyan-300 font-bold hover:underline"
            >
              <span>{pick('ভেরিফাই পেজ', 'Verify Page')}</span>
              <ExternalLink className="size-2.5" />
            </Link>
          )}
        </div>
      </div>
    ) : (
      <div
        className={`hero-daylight-dark-surface w-full min-w-0 max-w-2xl rounded-3xl border-4 border-amber-400/75 bg-gradient-to-br from-[#081235] via-[#0c1e4a] to-[#0f172a] p-3 sm:p-8 text-white shadow-2xl relative overflow-hidden ${
          isPrint ? 'mx-auto shadow-none' : ''
        }`}
      >
        <div className="rounded-2xl border border-amber-300/40 p-4 sm:p-7 space-y-5 text-center relative z-10">
          <div className="flex flex-col items-center space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orgLogoUrl || '/logo.png'}
              alt={orgNameEn}
              loading="eager"
              decoding="sync"
              className="size-14 rounded-full object-cover bg-white p-0.5 ring-2 ring-amber-400 shadow-lg"
            />
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
              {orgNameEn}
            </p>
            <h3 className="font-serif text-lg sm:text-3xl font-bold text-white leading-snug">
              {pick(orgNameBn, orgNameEn)}
            </h3>
            <span className="inline-block rounded-full bg-amber-400/20 border border-amber-300/50 px-4 py-1 text-[11px] sm:text-xs font-bold text-amber-200">
              {pick(
                'অফিশিয়াল সদস্যপদ সনদপত্র (Certificate of Membership)',
                'Official Certificate of Membership'
              )}
            </span>
          </div>

          <div className="space-y-3 py-2 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl mx-auto">
            <p>{pick('এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', 'This is to certify that')}</p>
            <p className="font-serif text-xl sm:text-2xl font-bold text-cyan-300">
              {member.full_name}
            </p>
            <p className="text-slate-100 leading-relaxed">
              {pick(certificateTextBn, certificateTextEn)}
            </p>
            <p className="text-xs text-slate-300">
              {pick(
                'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় ক্যাম্পাসে বস্তুনিষ্ঠ, নৈতিক ও দায়িত্বশীল সাংবাদিকতা চর্চায় তিনি সক্রিয়ভাবে নিযুক্ত রয়েছেন।',
                'They remain actively committed to objective, ethical, and responsible campus journalism at Mawlana Bhashani Science and Technology University.'
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/15 pt-4 text-xs">
            <div className="text-center sm:text-left space-y-1 min-w-0">
              <p className="font-mono text-cyan-300 font-bold">
                {pick('সনদ নং:', 'Cert ID:')} {serialCode}
              </p>
              <p className="text-[11px] text-slate-300">
                {pick('প্রদান:', 'Issued:')} {issueText} · {pick('মেয়াদ:', 'Valid:')} {validThruText}
              </p>
              <p className="text-[11px] text-emerald-300 font-bold">
                {pick('স্ট্যাটাস:', 'Status:')}{' '}
                {member.approved
                  ? pick('✓ যাচাইকৃত ও কার্যকর', '✓ Verified & Active')
                  : pick('নিষ্ক্রিয়', 'Inactive')}
              </p>
            </div>

            {/* সনদের নিচে ডিজিটাল স্বাক্ষর ও সিল */}
            <div className="text-center space-y-1 px-2 shrink-0">
              <div className="h-12 w-36 mx-auto flex items-center justify-center">
                {sigs.presidentSignatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sigs.presidentSignatureUrl}
                    alt="President Signature"
                    className="max-h-full max-w-full object-contain filter invert contrast-200"
                  />
                ) : (
                  <span className="font-serif italic text-amber-200 text-xs">
                    {orgNameEn}
                  </span>
                )}
              </div>
              <div className="w-36 border-b border-amber-300/60 pb-0.5" />
              <p className="text-[10px] font-bold text-amber-300">
                {presidentDisplayName}
              </p>
              <p className="text-[9.5px] text-slate-300">
                {pick('সভাপতি, কার্যনির্বাহী পরিষদ', 'President, Executive Council')}
              </p>
            </div>

            <div className="flex items-center gap-2 bg-white rounded-xl p-2 text-slate-900 shadow shrink-0 max-w-full">
              <QrCodeImage
                value={verifyFullUrl}
                alt={pick('সদস্য সনদ যাচাইয়ের QR কোড', 'Certificate verification QR code')}
                className="size-16 sm:size-20 shrink-0 object-contain"
              />
              <div className="text-left text-[10px] leading-tight pr-1.5 w-20">
                <p className="font-bold text-slate-900">{pick('QR যাচাই', 'QR Verify')}</p>
                <p className="text-slate-600">{pick('স্ক্যান করে সনদের', 'Scan to verify')}</p>
                <p className="text-slate-600">{pick('সত্যতা দেখুন', 'authenticity')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )

  return (
    <div className="space-y-4">
      <style>{`
        @media print {
          @page {
            size: auto;
            margin: 6mm;
          }
          html:has(body.printing-id-card),
          body.printing-id-card {
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body.printing-id-card > *:not(#mbstu-print-portal) {
            display: none !important;
          }
          body.printing-id-card #mbstu-print-portal {
            display: flex !important;
            justify-content: center !important;
            align-items: flex-start !important;
            width: 100% !important;
            height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          body.printing-id-card #mbstu-print-portal > * {
            max-height: 252mm !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          body.printing-id-card #mbstu-print-portal * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* মোড সুইচার ও অ্যাকশন বাটন */}
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="hero-daylight-dark-surface flex w-full sm:w-auto bg-slate-900 border border-slate-700 rounded-2xl p-1 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setViewMode('id_card')}
            className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-xl cursor-pointer transition ${
              viewMode === 'id_card'
                ? 'bg-cyan-400 text-slate-950 shadow font-extrabold'
                : 'text-slate-100 hover:bg-white/10'
            }`}
          >
            <CreditCard className="size-3.5 shrink-0" />
            <span className="text-center text-[11px] leading-tight sm:whitespace-nowrap sm:text-xs">
              {pick('ডিজিটাল প্রেস কার্ড', 'Press ID Card')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('certificate')}
            className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-xl cursor-pointer transition ${
              viewMode === 'certificate'
                ? 'bg-amber-400 text-slate-950 shadow font-extrabold'
                : 'text-slate-100 hover:bg-white/10'
            }`}
          >
            <Award className="size-3.5 shrink-0" />
            <span className="text-center text-[11px] leading-tight sm:whitespace-nowrap sm:text-xs">
              {pick('সদস্য সনদপত্র', 'Certificate')}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold w-full sm:w-auto">
          <button
            type="button"
            onClick={copyVerifyLink}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white px-3 py-2 cursor-pointer transition"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-emerald-300" />
                <span>{pick('লিংক কপি হয়েছে', 'Link Copied')}</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5 text-cyan-300" />
                <span>{pick('ভেরিফাই লিংক', 'Verify Link')}</span>
              </>
            )}
          </button>

          {/* ডাউনলোড ও প্রিন্ট শুধুমাত্র লগইন থাকা কার্ডের মালিকের জন্য */}
          {canDownloadOrPrint ? (
            <>
              <button
                type="button"
                disabled={downloadingPng}
                onClick={handleDownloadPng}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white px-3.5 py-2 shadow cursor-pointer transition disabled:opacity-50"
              >
                <Download className="size-3.5" />
                <span>{downloadingPng ? '...' : pick('ছবি সেভ (PNG)', 'Save PNG')}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintCard}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 shadow cursor-pointer transition"
              >
                <Printer className="size-3.5" />
                <span>{pick('প্রিন্ট / PDF', 'Print / PDF')}</span>
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800/80 border border-slate-600 text-slate-200 px-3 py-2 text-[11px] font-semibold">
              <Lock className="size-3.5 text-amber-300 shrink-0" />
              <span>
                {pick(
                  'ডাউনলোড/প্রিন্ট শুধু কার্ডের মালিকের জন্য',
                  'Download restricted to card holder'
                )}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* স্ক্রিনে প্রিভিউ */}
      <div className="flex justify-center">{renderCardOrCertificate(false)}</div>

      {/* প্রিন্টের জন্য আইসোলেটেড পোর্টাল */}
      {mounted &&
        printActive &&
        canDownloadOrPrint &&
        createPortal(
          <div id="mbstu-print-portal" className="hidden">
            {renderCardOrCertificate(true)}
          </div>,
          document.body
        )}
    </div>
  )
}
