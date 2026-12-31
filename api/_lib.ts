import { neon } from '@neondatabase/serverless'
import { giftIdeasFor } from '../server/gifts.js'

export type WishRow = {
  id: string; name: string; goal: string; interests: string[]
  profile_url: string | null; profile_platform: string | null
  budget: string; vibe: string; created_at: string
}
export type GiftRow = { id: string; title: string; why: string; price_hint: string; category: string }

export function getSql() {
  const url = process.env.DATABASE_URL
  if (!url) return null
  return neon(url)
}

export function platformOf(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '')
    if (h.includes('instagram')) return 'Instagram'
    if (h.includes('tiktok')) return 'TikTok'
    if (h.includes('twitter') || h.includes('x.com')) return 'X'
    if (h.includes('linkedin')) return 'LinkedIn'
    if (h.includes('github')) return 'GitHub'
    if (h.includes('pinterest')) return 'Pinterest'
    if (h.includes('youtube')) return 'YouTube'
    return h
  } catch { return 'Web' }
}

export async function listWishes() {
  const sql = getSql()
  if (!sql) throw new Error('db-not-configured')
  const wishes = (await sql`
    SELECT id, name, goal, interests, profile_url, profile_platform, budget, vibe, created_at
    FROM wishes ORDER BY created_at DESC LIMIT 60`) as unknown as WishRow[]
  const gifts = (await sql`
    SELECT id, wish_id, title, why, price_hint, category FROM gift_items ORDER BY wish_id, sort_order`) as unknown as (GiftRow & { wish_id: string })[]
  const byWish = new Map<string, GiftRow[]>()
  for (const g of gifts) {
    const arr = byWish.get(g.wish_id) ?? []
    arr.push({ id: g.id, title: g.title, why: g.why, price_hint: g.price_hint, category: g.category })
    byWish.set(g.wish_id, arr)
  }
  return wishes.map((w) => ({ ...w, gifts: byWish.get(w.id) ?? [] }))
}

export async function createWish(body: Record<string, unknown>) {
  const sql = getSql()
  if (!sql) throw new Error('db-not-configured')
  const { name, goal, interests, profileUrl, budget, vibe } = body ?? {}
  const cleanGoal = String(goal ?? '').trim()
  if (!cleanGoal) throw new Error('goal-required')
  if (cleanGoal.length > 500) throw new Error('goal-too-long')

  const cleanName = String(name ?? '').trim().slice(0, 60) || 'Anonymous'
  const cleanInterests: string[] = Array.isArray(interests)
    ? interests.map((i: unknown) => String(i).trim()).filter(Boolean).slice(0, 8)
    : []
  const cleanProfile = String(profileUrl ?? '').trim().slice(0, 300)
  let profilePlatform: string | null = null
  if (cleanProfile) {
    try {
      const u = new URL(cleanProfile)
      if (!['http:', 'https:'].includes(u.protocol)) throw new Error('bad protocol')
      profilePlatform = platformOf(cleanProfile)
    } catch {
      throw new Error('profile-invalid')
    }
  }
  const cleanBudget = ['Under $50', '$50-$150', '$150+', 'Any'].includes(budget as string) ? (budget as string) : 'Any'
  const cleanVibe = ['Cozy', 'Playful', 'Elegant', 'Practical'].includes(vibe as string) ? (vibe as string) : 'Cozy'

  const gifts = giftIdeasFor({ goal: cleanGoal, interests: cleanInterests, budget: cleanBudget, vibe: cleanVibe })

  const rows = (await sql`
    INSERT INTO wishes (name, goal, interests, profile_url, profile_platform, budget, vibe)
    VALUES (${cleanName}, ${cleanGoal}, ${cleanInterests}, ${cleanProfile || null}, ${profilePlatform}, ${cleanBudget}, ${cleanVibe})
    RETURNING id, name, goal, interests, profile_url, profile_platform, budget, vibe, created_at`) as unknown as WishRow[]
  const wish = rows[0]
  const saved: GiftRow[] = []
  for (let i = 0; i < gifts.length; i++) {
    const g = gifts[i]
    const r = (await sql`
      INSERT INTO gift_items (wish_id, title, why, price_hint, category, sort_order)
      VALUES (${wish.id}, ${g.title}, ${g.why}, ${g.price_hint}, ${g.category}, ${i + 1})
      RETURNING id, title, why, price_hint, category`) as unknown as GiftRow[]
    saved.push(r[0])
  }
  return { ...wish, gifts: saved }
}

export function errorResponse(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'unknown'
  if (msg === 'db-not-configured') return { status: 503, message: 'Database not configured. Set DATABASE_URL in Vercel project settings.' }
  if (msg === 'goal-required') return { status: 400, message: 'Tell us what you would love to do or achieve this year.' }
  if (msg === 'goal-too-long') return { status: 400, message: 'That goal is a bit long — keep it under 500 characters.' }
  if (msg === 'profile-invalid') return { status: 400, message: 'That profile link does not look valid. Paste a full public link like https://instagram.com/you — or leave it blank.' }
  return { status: 500, message: 'Something went wrong with Neon. Please try again.' }
}
