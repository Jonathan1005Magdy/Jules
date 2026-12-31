import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createWish, errorResponse } from './_lib.js'

// Privacy: wishes are private. This endpoint only accepts new wishes (POST)
// and returns the submitter's own wish to them. There is intentionally NO
// way to list or read other people's wishes through the public API.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(204).end()

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Wishes are private — wishes cannot be listed or viewed here.' })
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as Record<string, unknown>
    const wish = await createWish(body)
    return res.status(201).json(wish)
  } catch (err) {
    console.error(err)
    const { status, message } = errorResponse(err)
    return res.status(status).json({ error: message })
  }
}
