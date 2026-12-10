import crypto from 'crypto'
import { resolveMx, resolve4 } from 'dns/promises'

function getOtpSecret(): string {
  return (
    process.env.OTP_SECRET ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim()
}

function hashOtp(email: string, otp: string, exp: number, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${email.toLowerCase()}|${otp}|${exp}`)
    .digest('hex')
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url')
}

export function createSignedOtpToken(
  email: string,
  otp: string,
  ttlMs = 10 * 60 * 1000
): string {
  const secret = getOtpSecret()
  if (!secret) {
    throw new Error('OTP_SECRET অথবা GMAIL_APP_PASSWORD কনফিগার করা নেই')
  }
  const cleanEmail = email.trim().toLowerCase()
  const exp = Date.now() + ttlMs
  const payload = {
    e: cleanEmail,
    h: hashOtp(cleanEmail, otp, exp, secret),
    x: exp,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = signPayload(encoded, secret)
  return `${encoded}.${sig}`
}

export function verifySignedOtpToken(
  token: string,
  email: string,
  otp: string
): { ok: boolean; error?: string } {
  const secret = getOtpSecret()
  if (!secret) {
    return { ok: false, error: 'সার্ভার কনফিগারেশন ত্রুটি' }
  }

  const parts = (token || '').split('.')
  if (parts.length !== 2) {
    return { ok: false, error: 'যাচাইকরণ টোকেনটি সঠিক নয়। আবার কোড পাঠান।' }
  }

  const [encoded, providedSig] = parts
  const expectedSig = signPayload(encoded, secret)

  const sigBufA = Buffer.from(providedSig)
  const sigBufB = Buffer.from(expectedSig)
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return { ok: false, error: 'যাচাইকরণ টোকেনটি বৈধ নয়। আবার কোড পাঠান।' }
  }

  let parsed: { e?: string; h?: string; x?: number }
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, error: 'যাচাইকরণ টোকেন পড়া যায়নি।' }
  }

  if (!parsed.e || !parsed.h || !parsed.x) {
    return { ok: false, error: 'যাচাইকরণ টোকেন অসম্পূর্ণ।' }
  }

  if (Date.now() > parsed.x) {
    return { ok: false, error: 'কোডটির মেয়াদ (১০ মিনিট) শেষ হয়ে গেছে। অনুগ্রহ করে নতুন কোড নিন।' }
  }

  const cleanEmail = email.trim().toLowerCase()
  if (parsed.e !== cleanEmail) {
    return { ok: false, error: 'ইমেইল ঠিকানা পরিবর্তন হয়েছে। অনুগ্রহ করে নতুন করে কোড নিন।' }
  }

  const candidateHash = hashOtp(cleanEmail, otp.trim(), parsed.x, secret)
  const hashBufA = Buffer.from(parsed.h)
  const hashBufB = Buffer.from(candidateHash)
  if (hashBufA.length !== hashBufB.length || !crypto.timingSafeEqual(hashBufA, hashBufB)) {
    return {
      ok: false,
      error: 'ভুল যাচাইকরণ কোড। আপনার ইমেইল ইনবক্স চেক করে সঠিক ৬ ডিজিটের কোড দিন।',
    }
  }

  return { ok: true }
}

export async function verifyEmailDomainHasMx(email: string): Promise<boolean> {
  const domain = email.split('@')[1]?.trim().toLowerCase()
  if (!domain) return false

  try {
    const mx = await resolveMx(domain)
    if (Array.isArray(mx) && mx.length > 0 && mx.some((r) => Boolean(r.exchange))) {
      return true
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code && code !== 'ENOTFOUND' && code !== 'ENODATA' && code !== 'EAI_NONAME') {
      // সাময়িক DNS নেটওয়ার্ক সমস্যা হলে SMTP ধাপে যাচাই হবে
      return true
    }
  }

  try {
    const a4 = await resolve4(domain)
    if (Array.isArray(a4) && a4.length > 0) return true
  } catch {}

  return false
}
