import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ALLOWED_HOSTS = new Set([
  'pdualebabnvkoaqaqcut.supabase.co',
  'mbsturu.me',
  'www.mbsturu.me',
  'mbstu.ac.bd',
  'www.mbstu.ac.bd',
])

const MAX_BYTES = 5 * 1024 * 1024

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const rawUrl = (searchParams.get('url') || '').trim()
    if (!rawUrl) {
      return NextResponse.json({ error: 'Missing url' }, { status: 400 })
    }

    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      return NextResponse.json({ error: 'Invalid url' }, { status: 400 })
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
      return NextResponse.json({ error: 'Host not allowed' }, { status: 403 })
    }

    const res = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    })
    if (!res.ok) {
      return NextResponse.json({ error: 'Upstream error' }, { status: 502 })
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    if (!contentType.startsWith('image/')) {
      return NextResponse.json({ error: 'Not an image' }, { status: 415 })
    }

    const buf = await res.arrayBuffer()
    if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: 'Image size invalid' }, { status: 413 })
    }

    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Failed to load image' }, { status: 500 })
  }
}
