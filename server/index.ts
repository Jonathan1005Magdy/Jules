import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { neon } from '@neondatabase/serverless'
import { giftIdeasFor } from './gifts.js'

const app = express()
app.use(cors())
app.use(express.json())

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL — copy .env.example to .env and add your Neon connection string.')
}
const sql = DATABASE_URL ? neon(DATABASE_URL) : null

type WishRow = {
  id: string; name: string; goal: string; interests: string[]
  profile_url: string | null; profile_platform: string | null
  budget: string; vibe: string; created_at: string
}
type GiftRow = { id: string; title: string; why: string; price_hint: string; category: string }

function platformOf(url: string): string {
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

app.get('/api/health', (_req, res) => res.json({ ok: true, db: Boolean(sql) }))

app.get('/api/wishes', async (_req, res) => {
  if (!sql) return res.status(503).json({ error: 'Database not configured. Set DATABASE_URL in .env.' })
  try {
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
    res.json(wishes.map((w) => ({ ...w, gifts: byWish.get(w.id) ?? [] })))
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Could not load wishes from Neon.' })
  }
})

app.post('/api/wishes', async (req, res) => {
  if (!sql) return res.status(503).json({ error: 'Database not configured. Set DATABASE_URL in .env.' })
  const { name, goal, interests, profileUrl, budget, vibe } = req.body ?? {}
  const cleanGoal = String(goal ?? '').trim()
  if (!cleanGoal) return res.status(400).json({ error: 'Tell us what you would love to do or achieve this year.' })
  if (cleanGoal.length > 500) return res.status(400).json({ error: 'That goal is a bit long — keep it under 500 characters.' })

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
      return res.status(400).json({ error: 'That profile link does not look valid. Paste a full public link like https://instagram.com/you — or leave it blank.' })
    }
  }
  const cleanBudget = ['Under $50', '$50-$150', '$150+', 'Any'].includes(budget) ? budget : 'Any'
  const cleanVibe = ['Cozy', 'Playful', 'Elegant', 'Practical'].includes(vibe) ? vibe : 'Cozy'

  const gifts = giftIdeasFor({ goal: cleanGoal, interests: cleanInterests, budget: cleanBudget, vibe: cleanVibe })

  try {
    const rows = (await sql`
      INSERT INTO wishes (name, goal, interests, profile_url, profile_platform, budget, vibe)
      VALUES (${cleanName}, ${cleanGoal}, ${cleanInterests}, ${cleanProfile || null}, ${profilePlatform}, ${cleanBudget}, ${cleanVibe})
      RETURNING id, name, goal, interests, profile_url, profile_platform, budget, vibe, created_at`) as unknown as WishRow[]
    const wish = rows[0]
    const saved = []
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i]
      const r = (await sql`
        INSERT INTO gift_items (wish_id, title, why, price_hint, category, sort_order)
        VALUES (${wish.id}, ${g.title}, ${g.why}, ${g.price_hint}, ${g.category}, ${i + 1})
        RETURNING id, title, why, price_hint, category`) as unknown as GiftRow[]
      saved.push(r[0])
    }
    res.status(201).json({ ...wish, gifts: saved })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Could not save to Neon. Check DATABASE_URL and try again.' })
  }
})

const port = Number(process.env.PORT ?? 8787)
app.listen(port, () => console.log(`Wish Book API on http://localhost:${port}`))
