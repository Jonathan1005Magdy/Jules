import type { VercelRequest, VercelResponse } from '@vercel/node'
import { listWishes, createWish, errorResponse } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(204).end()

  try {
    if (req.method === 'GET') {
      const wishes = await listWishes()
      return res.status(200).json(wishes)
    }
    if (req.method === 'POST') {
      const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}) as Record<string, unknown>
      const wish = await createWish(body)
      return res.status(201).json(wish)
    }
    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error(err)
    const { status, message } = errorResponse(err)
    return res.status(status).json({ error: message })
  }
}
