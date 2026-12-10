import crypto from 'crypto'
import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { validateEmailFormatAndTypos } from '@/lib/email-validation'
import { createSignedOtpToken, verifyEmailDomainHasMx } from '@/lib/otp-token'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const ipRl = checkRateLimit(`auth-otp-ip:${ip}`, 6, 15 * 60 * 1000)
    if (!ipRl.allowed) {
      return NextResponse.json(
        {
          error: `অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে ${ipRl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const rawEmail = typeof body.email === 'string' ? body.email : ''
    const cleanEmail = rawEmail.trim().toLowerCase()

    const formatError = validateEmailFormatAndTypos(rawEmail)
    if (formatError) {
      return NextResponse.json({ error: formatError }, { status: 400 })
    }

    const emailRl = checkRateLimit(`auth-otp-email:${cleanEmail}`, 3, 10 * 60 * 1000)
    if (!emailRl.allowed) {
      return NextResponse.json(
        {
          error: `এই ইমেইলে ইতিমধ্যে কোড পাঠানো হয়েছে। ${emailRl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429 }
      )
    }

    const hasMx = await verifyEmailDomainHasMx(cleanEmail)
    if (!hasMx) {
      return NextResponse.json(
        {
          error:
            'এই ইমেইল ডোমেইনটির কোনো সক্রিয় মেইল সার্ভার পাওয়া যায়নি। অনুগ্রহ করে সঠিক ইমেইল দিন।',
        },
        { status: 400 }
      )
    }

    const gmailUser = (process.env.GMAIL_USER || '').trim()
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').trim()
    if (!gmailUser || !gmailPass) {
      return NextResponse.json(
        {
          error:
            'সার্ভারে ইমেইল ভেরিফিকেশন কনফিগার করা নেই (GMAIL_USER / GMAIL_APP_PASSWORD)। অ্যাডমিনের সাথে যোগাযোগ করুন।',
        },
        { status: 500 }
      )
    }

    const otp = crypto.randomInt(100000, 1000000).toString()
    const otpToken = createSignedOtpToken(cleanEmail, otp)

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPass },
    })

    await transporter.sendMail({
      from: `"MBSTU Reporters' Unity" <${gmailUser}>`,
      to: cleanEmail,
      subject: `[MBSTURU] ইমেইল যাচাইকরণ কোড: ${otp}`,
      text: `মাভাবিপ্রবি রিপোর্টার্স ইউনিটি পোর্টালে নিবন্ধনের জন্য আপনার ৬ ডিজিটের যাচাইকরণ কোড হলো: ${otp}\n\nএই কোডটির মেয়াদ ১০ মিনিট। আপনি অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#ffffff;color:#0f172a;">
          <div style="background:#071030;color:#ffffff;padding:18px 22px;text-align:center;">
            <h2 style="margin:0;font-size:18px;color:#67e8f9;">মাভাবিপ্রবি রিপোর্টার্স ইউনিটি</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#cbd5e1;">ইমেইল যাচাইকরণ কোড</p>
          </div>
          <div style="padding:22px;text-align:center;line-height:1.6;">
            <p style="margin:0 0 12px;font-size:14px;">নতুন একাউন্ট নিবন্ধন সম্পন্ন করতে নিচের ৬ ডিজিটের কোডটি ওয়েবসাইটে বসান:</p>
            <div style="display:inline-block;padding:12px 28px;border-radius:12px;background:#f0f9ff;border:2px dashed #0284c7;font-size:28px;font-weight:bold;letter-spacing:6px;color:#0369a1;font-family:monospace;">
              ${otp}
            </div>
            <p style="margin:14px 0 0;font-size:12px;color:#64748b;">এই কোডটি আগামী ১০ মিনিট কার্যকর থাকবে। আপনি নিবন্ধনের চেষ্টা না করে থাকলে ইমেইলটি উপেক্ষা করুন।</p>
          </div>
        </div>
      `,
    })

    return NextResponse.json({ ok: true, otpToken })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'ইমেইলে যাচাইকরণ কোড পাঠানো যায়নি'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
