import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getSql } from './_lib.js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(200).json({ ok: true, db: Boolean(getSql()) })
}
