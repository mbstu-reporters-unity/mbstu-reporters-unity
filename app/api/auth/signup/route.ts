import { NextResponse } from 'next/server'
import { SB_URL, SB_KEY, type SignupInfo, type UserType } from '@/lib/sb'
import { normalizeDigits, validateEmailFormatAndTypos } from '@/lib/email-validation'
import { verifySignedOtpToken } from '@/lib/otp-token'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const VALID_USER_TYPES = new Set<UserType>(['student', 'teacher', 'staff', 'reporter'])
const BUCKET = 'post-images'

async function uploadSignupAvatar(
  accessToken: string,
  userId: string,
  dataUrl: string
): Promise<string | null> {
  try {
    const m = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
    if (!m) return null
    const rawExt = m[1].toLowerCase()
    const base64 = m[2]
    if (base64.length > 650_000) return null

    const ext = rawExt === 'png' ? 'png' : rawExt === 'webp' ? 'webp' : 'jpg'
    const contentType =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'

    const buf = Buffer.from(base64, 'base64')
    const fileName = `avatar-${userId}-${Date.now()}.${ext}`

    const res = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${fileName}`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType,
      },
      body: buf,
    })

    if (!res.ok) return null
    return `${SB_URL}/storage/v1/object/public/${BUCKET}/${fileName}`
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const rl = checkRateLimit(`auth-signup-ip:${ip}`, 8, 15 * 60 * 1000)
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `অতিরিক্ত চেষ্টা করা হয়েছে। অনুগ্রহ করে ${rl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const rawEmail = typeof body.email === 'string' ? body.email : ''
    const cleanEmail = rawEmail.trim().toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    const rawOtp = typeof body.otp === 'string' ? body.otp : ''
    const cleanOtp = normalizeDigits(rawOtp).replace(/\s+/g, '')
    const otpToken = typeof body.otpToken === 'string' ? body.otpToken.trim() : ''
    const info = (body.info || {}) as Partial<SignupInfo>

    const emailErr = validateEmailFormatAndTypos(rawEmail)
    if (emailErr) {
      return NextResponse.json({ error: emailErr }, { status: 400 })
    }

    if (!/^\d{6}$/.test(cleanOtp)) {
      return NextResponse.json(
        { error: 'অনুগ্রহ করে ৬ ডিজিটের যাচাইকরণ কোড দিন' },
        { status: 400 }
      )
    }

    const tokenCheck = verifySignedOtpToken(otpToken, cleanEmail, cleanOtp)
    if (!tokenCheck.ok) {
      return NextResponse.json(
        { error: tokenCheck.error || 'কোড যাচাই করা যায়নি' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' },
        { status: 400 }
      )
    }

    const userType: UserType =
      info.user_type && VALID_USER_TYPES.has(info.user_type) ? info.user_type : 'student'
    const fullName = typeof info.full_name === 'string' ? info.full_name.trim() : ''
    const cleanPhone =
      typeof info.phone === 'string' ? info.phone.replace(/[\s-]/g, '').trim() : ''
    const avatarDataUrl =
      typeof info.avatar_data_url === 'string' ? info.avatar_data_url.trim() : ''

    if (fullName.length < 2 || !/^(\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: 'সঠিক নাম ও ১১ ডিজিটের মোবাইল নম্বর দিন' },
        { status: 400 }
      )
    }

    const cleanInfo: SignupInfo = {
      full_name: fullName,
      user_type: userType,
      department: typeof info.department === 'string' ? info.department.trim() || undefined : undefined,
      batch: typeof info.batch === 'string' ? info.batch.trim() || undefined : undefined,
      student_id: typeof info.student_id === 'string' ? info.student_id.trim() || undefined : undefined,
      designation: typeof info.designation === 'string' ? info.designation.trim() || undefined : undefined,
      office_section:
        typeof info.office_section === 'string' ? info.office_section.trim() || undefined : undefined,
      staff_id: typeof info.staff_id === 'string' ? info.staff_id.trim() || undefined : undefined,
      phone: cleanPhone,
      newspaper_name:
        typeof info.newspaper_name === 'string' ? info.newspaper_name.trim() || undefined : undefined,
    }

    const autoApproved = userType === 'student'

    const sbRes = await fetch(`${SB_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: cleanEmail,
        password,
        data: {
          ...cleanInfo,
          approved: autoApproved,
          role: 'user',
        },
      }),
    })

    const userObj = await sbRes.json().catch(() => ({}))
    if (!sbRes.ok) {
      const sbMsg = userObj?.msg || userObj?.message || userObj?.error_description || ''
      if (/already registered|already exists/i.test(sbMsg)) {
        return NextResponse.json(
          { error: 'এই ইমেইল দিয়ে আগেই একাউন্ট খোলা হয়েছে। অনুগ্রহ করে লগইন করুন।' },
          { status: 409 }
        )
      }
      return NextResponse.json(
        { error: sbMsg || `নিবন্ধন করা যায়নি (${sbRes.status})` },
        { status: sbRes.status >= 400 && sbRes.status < 500 ? sbRes.status : 500 }
      )
    }

    if (Array.isArray(userObj?.user?.identities) && userObj.user.identities.length === 0) {
      return NextResponse.json(
        { error: 'এই ইমেইল দিয়ে আগেই একাউন্ট খোলা হয়েছে। অনুগ্রহ করে লগইন করুন।' },
        { status: 409 }
      )
    }

    if (userObj?.user?.id && userObj?.access_token) {
      let uploadedAvatarUrl: string | null = null
      if (avatarDataUrl) {
        uploadedAvatarUrl = await uploadSignupAvatar(
          userObj.access_token,
          userObj.user.id,
          avatarDataUrl
        )
      }

      const profilePayload = {
        id: userObj.user.id,
        email: cleanEmail,
        full_name: cleanInfo.full_name,
        user_type: cleanInfo.user_type,
        department: cleanInfo.department || null,
        batch: cleanInfo.batch || null,
        student_id: cleanInfo.student_id || null,
        designation: cleanInfo.designation || null,
        office_section: cleanInfo.office_section || null,
        staff_id: cleanInfo.staff_id || null,
        phone: cleanInfo.phone,
        newspaper_name: cleanInfo.newspaper_name || null,
        avatar_url: uploadedAvatarUrl,
        approved: autoApproved,
        role: 'user',
      }

      await fetch(`${SB_URL}/rest/v1/profiles`, {
        method: 'POST',
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${userObj.access_token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(profilePayload),
      }).catch(() => {})
    }

    return NextResponse.json({ ok: true, autoApproved })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'সার্ভারে সমস্যা হয়েছে'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
