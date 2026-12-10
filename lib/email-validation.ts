const TYPO_DOMAIN_SUGGESTIONS: Record<string, string> = {
  'gail.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.cim': 'gmail.com',
  'gmaul.com': 'gmail.com',
  'gmsil.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'yaoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmil.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'icloud.con': 'icloud.com',
  'icoud.com': 'icloud.com',
  'iclod.com': 'icloud.com',
  'protonmal.com': 'protonmail.com',
  'protonmial.com': 'protonmail.com',
  'mbstu.ac': 'mbstu.ac.bd',
  'mbstu.bd': 'mbstu.ac.bd',
  'mbstu.ac.db': 'mbstu.ac.bd',
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'throwawaymail.com',
  'trashmail.com',
  'fakeinbox.com',
  'getnada.com',
  'example.com',
  'example.org',
  'test.com',
])

export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
}

export function validateEmailFormatAndTypos(rawEmail: string): string | null {
  const email = rawEmail.trim().toLowerCase()
  if (!email) {
    return 'অনুগ্রহ করে ইমেইল ঠিকানা লিখুন'
  }
  if (/\s/.test(rawEmail.trim())) {
    return 'ইমেইল ঠিকানায় কোনো ফাঁকা স্থান (space) থাকতে পারবে না'
  }
  if (email.length > 254) {
    return 'ইমেইল ঠিকানাটি অতিরিক্ত দীর্ঘ'
  }

  const emailRe = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i
  if (!emailRe.test(email)) {
    return 'সঠিক ইমেইল ঠিকানা দিন (যেমন: name@gmail.com)'
  }

  const atIndex = email.indexOf('@')
  const local = email.slice(0, atIndex)
  const domain = email.slice(atIndex + 1)

  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..')
  ) {
    return 'ইমেইল ঠিকানার ফরম্যাট সঠিক নয়'
  }

  if (!domain || domain.length > 253 || domain.includes('..')) {
    return 'ইমেইলের ডোমেইন সঠিক নয়'
  }

  const domainParts = domain.split('.')
  const tld = domainParts[domainParts.length - 1] || ''
  if (!/^[a-z]{2,}$/i.test(tld)) {
    return 'ইমেইলের ডোমেইন এক্সটেনশন সঠিক নয় (যেমন: .com, .ac.bd)'
  }

  const suggested = TYPO_DOMAIN_SUGGESTIONS[domain]
  if (suggested) {
    return `ইমেইল ডোমেইন "${domain}" সঠিক নয়। আপনি কি "${local}@${suggested}" লিখতে চেয়েছিলেন?`
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return 'অস্থায়ী বা ভুয়া ইমেইল দিয়ে নিবন্ধন করা যাবে না। অনুগ্রহ করে আপনার আসল ইমেইল দিন।'
  }

  return null
}
