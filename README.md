# 🎄 Wish Book

**Live permanent site:** https://jules.vercel.app
**Source:** https://github.com/Jonathan1005Magdy/Jules (Vercel project `jules`, auto-deploys on push to `main`)

A Christmas wish book that fills your stocking with tailored gift ideas.
You write **something you would love to do or achieve this year**, add interests
(and optionally a public profile link you choose to paste), and the book suggests
gifts that actually help that goal.

Built with **Vite + React + TypeScript**, an Express API, and **Neon Postgres**.
This repo replaces the previous contents of `Jonathan1005Magdy/Jules` entirely.

## How it works

1. Visitor writes a goal for the year (“Run my first 10k”, “Learn Japanese before my trip”, “Build my first website”…).
2. Visitor picks interests, a budget and a vibe, and may optionally paste a public profile link (X, TikTok, Instagram, LinkedIn, GitHub…).
3. The API generates tailored gift ideas from the goal + interests and saves the wish and its gifts to Neon.
4. The Wish Wall lists every saved wish, newest first.

Honest by design: the app only uses what the visitor typed. It never claims to
have read a profile that is unavailable, and it never orders gifts — suggestions only.

## Neon database

- Project: **wishbook** (`nameless-sun-98729238`), region `aws-us-east-1`, database `neondb`
- Tables: `wishes` and `gift_items` (see [`db/schema.sql`](./db/schema.sql))
- Seed data: 3 example wishes (Maya / Omar / Sofia) with gift ideas each

## Run locally

```bash
npm install
cp .env.example .env   # then paste your Neon DATABASE_URL from the Neon console
npm run dev:server     # API on http://localhost:8787
npm run dev            # Vite on http://localhost:5173 (proxies /api to the API)
```

Open http://localhost:5173 — submit a wish and it will appear on the Wish Wall,
persisted in Neon. Refresh and it is still there.

## Permanent deployment (Vercel)

Production runs on Vercel as serverless functions (`api/wishes.ts`, `api/health.ts`)
backed by Neon via the encrypted `DATABASE_URL` project env var. Every push to
`main` on GitHub triggers a new production deployment at https://jules.vercel.app.

## Build

```bash
npm run build
```

## Project structure

```
index.html            Vite entry
vite.config.ts        React plugin + /api proxy to :8787
src/App.tsx           Wish form (“do or achieve this year”) + Wish Wall
src/index.css         Christmas styling + snowfall
server/index.ts       Express API: GET/POST /api/wishes backed by Neon
server/gifts.ts       Goal/interests → tailored gift ideas
db/schema.sql         Neon schema
```

## Environment

| Variable       | Where  | Notes                                   |
| -------------- | ------ | --------------------------------------- |
| `DATABASE_URL` | server | Neon connection string. Server-only; never commit `.env`. |
| `PORT`         | server | Defaults to `8787`.                     |
