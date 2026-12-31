import { useEffect, useState } from 'react'

type Gift = { id: string; title: string; why: string; price_hint: string; category: string }
type Wish = {
  id: string; name: string; goal: string; interests: string[]
  profile_url: string | null; profile_platform: string | null
  budget: string; vibe: string; created_at: string; gifts: Gift[]
}

const FLAKES = Array.from({ length: 48 }, (_, i) => ({
  left: (i * 23.7) % 100,
  delay: (i * 1.37) % 12,
  duration: 9 + (i % 7) * 2.2,
  size: 10 + (i % 5) * 5,
  char: i % 3 === 0 ? '❄' : '•',
}))

const LIGHTS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffd166', '#ef476f', '#06d6a0', '#118ab2']

export default function App() {
  const [wishes, setWishes] = useState<Wish[]>([])
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState('')

  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/wishes')
      const data = await r.json()
      if (!r.ok) throw new Error(data.error ?? 'Could not load wishes.')
      setWishes(data)
      setDbError('')
    } catch (e) {
      setDbError(e instanceof Error ? e.message : 'Could not load the Wish Book right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    setError('')
    setSaved(false)
    if (!name.trim()) {
      setError('Please write your name — every wish in the book needs a name on it.')
      return
    }
    if (!goal.trim()) {
      setError('Please write something you want to achieve this year — that is the heart of your wish.')
      return
    }
    setSaving(true)
    try {
      const r = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), goal: goal.trim() }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error ?? 'Could not save your wish.')
      setWishes((w) => [data, ...w])
      setSaved(true)
      setName('')
      setGoal('')
      setTimeout(() => {
        document.getElementById(`wish-${data.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 150)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong saving your wish.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="snow" aria-hidden="true">
        {FLAKES.map((f, i) => (
          <span key={i} className="flake" style={{
            left: `${f.left}%`, fontSize: f.size,
            animationDelay: `${f.delay}s`, animationDuration: `${f.duration}s`,
          }}>{f.char}</span>
        ))}
      </div>

      <div className="lights" aria-hidden="true">
        {LIGHTS.map((c, i) => (
          <span key={i} className="bulb" style={{ background: c, boxShadow: `0 0 14px 3px ${c}`, animationDelay: `${i * 0.35}s` }} />
        ))}
      </div>

      <div className="wrap">
        <header className="hero">
          <div className="tree" aria-hidden="true">🎄</div>
          <p className="kicker">✦ Christmas Wish Book ✦</p>
          <h1>Our Christmas<br />Wish Book</h1>
          <p className="sub">Settle in by the fire, warm drink in hand —<br />write your name and one thing you&apos;d love<br />to achieve this year.</p>
        </header>

        <main className="book">
          <div className="book-top" aria-hidden="true">
            <span>🧦</span><span className="book-title">Write your wish</span><span>🕯️</span>
          </div>

          <form onSubmit={submit} noValidate>
            <label className="field" htmlFor="name">✏️ Your name</label>
            <input
              id="name" type="text" maxLength={60} autoComplete="name"
              placeholder="e.g. Jonathan"
              value={name} onChange={(e) => setName(e.target.value)}
            />

            <label className="field" htmlFor="goal">⭐ Something you want to achieve this year</label>
            <textarea
              id="goal" rows={4} maxLength={500}
              placeholder="e.g. Learn to play piano, run my first 10k, save for a trip to Japan, read 24 books, start my own little business…"
              value={goal} onChange={(e) => setGoal(e.target.value)}
            />
            <div className="hint">{goal.length}/500 — dream big or keep it small and true. Both belong in this book.</div>

            {error && <div className="error" role="alert">🎄 {error}</div>}
            {saved && (
              <div className="note" role="status">
                🎉 <b>Your wish is in the book!</b> Scroll down to see it hanging with everyone else&apos;s wishes. We even tucked a few cozy gift ideas under it for you.
              </div>
            )}

            <button className="btn" type="submit" disabled={saving}>
              {saving ? '🕯️ Placing your wish in the book…' : '🎁 Put My Wish in the Book'}
            </button>
            <p className="tiny">Your name and wish are saved in our Wish Book (Neon database) so everyone can read the wall below.</p>
          </form>
        </main>

        <section aria-label="Wishes">
          <h2 className="wall-title">🎅 Everyone&apos;s Wishes</h2>
          <p className="wall-sub">Hung on the wall with love · newest first</p>

          {loading && <p className="status">🕯️ Opening the Wish Book…</p>}
          {dbError && (
            <div className="empty">
              <p className="empty-icon">🧦</p>
              <b>We couldn&apos;t open the book just now</b>
              <p className="hint">{dbError}</p>
              <button className="retry" onClick={load}>Try again</button>
            </div>
          )}
          {!loading && !dbError && wishes.length === 0 && (
            <div className="empty">
              <p className="empty-icon">🎄</p>
              <b>The book is waiting for its first wish</b>
              <p className="hint">Be the first — write your name and what you want to achieve this year above.</p>
            </div>
          )}

          <div className="wishes">
            {wishes.map((w) => (
              <article className="wish-card" key={w.id} id={`wish-${w.id}`}>
                <div className="pin" aria-hidden="true">📌</div>
                <h3>{w.name}</h3>
                <p className="goal">“{w.goal}”</p>
                <p className="meta">{new Date(w.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                {w.gifts?.length > 0 && (
                  <div className="gifts">
                    <p className="gifts-title">🎁 Little ideas to help you get there</p>
                    {w.gifts.map((g) => (
                      <div className="gift" key={g.id}>
                        <b>{g.title}</b> <span className="price">{g.price_hint}</span>
                        <div className="why">{g.why}</div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <footer className="footer">
          <span aria-hidden="true">🎄 🕯️ 🧦 🎄</span><br />
          Made with love for Christmas · Vite + Neon<br />
          <span className="footer-small">Gift ideas are sweet suggestions only — nothing is ordered for you.</span>
        </footer>
      </div>
    </>
  )
}
