// IndexNow submission for Bing, DuckDuckGo and other participating engines.
//
// Google ignores IndexNow, so this does not replace Search Console; it is a
// cheap way to get the sitemap URLs in front of the engines that do honour it.
// Protected by the admin key so it cannot be used as an open relay.
import { NextResponse } from 'next/server'
import { isAdminKey } from '@/lib/adminAccess'
import { guides } from '@/lib/guideData'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'
const KEY = 'a7f3c9e2b8d14f60a1c3e5d7b9f20486'

function sitemapUrls() {
  const staticPaths = [
    '/', '/about', '/welfare-schemes', '/grievance-redressal', '/aadhaar-ekyc',
    '/communities', '/verify', '/support', '/feedback', '/login',
  ]
  return [
    ...staticPaths.map((p) => `${SITE_URL}${p}`),
    ...guides.map((g) => `${SITE_URL}/scheme/${g.slug}`),
  ]
}

export async function POST(req) {
  if (!isAdminKey(req.headers.get('x-admin-key') || '')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const host = new URL(SITE_URL).host
  const urlList = sitemapUrls()

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: KEY,
        keyLocation: `${SITE_URL}/${KEY}.txt`,
        urlList,
      }),
    })
    // IndexNow answers 200/202 on acceptance; anything else is surfaced so the
    // caller can see what the engine said instead of assuming success.
    return NextResponse.json({
      ok: res.status === 200 || res.status === 202,
      status: res.status,
      submitted: urlList.length,
      host,
    })
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err?.message || err) }, { status: 502 })
  }
}
