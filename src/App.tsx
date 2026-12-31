import { useEffect, useMemo, useState } from 'react'

type Gift = { id: string; title: string; why: string; price_hint: string; category: string }
type Wish = {
  id: string; name: string; goal: string; interests: string[]
  profile_url: string | null; profile_platform: string | null
  budget: string; vibe: string; created_at: string; gifts: Gift[]
}

const INTERESTS = ['Running', 'Music', 'Art', 'Coding', 'Books', 'Travel', 'Cooking', 'Gaming', 'Photography', 'Gardening', 'Learning', 'Fitness']
const FLAKES = Array.from({ length: 42 }, (_, i) => ({
  left: (i * 23.7) % 100,
  delay: (i * 1.37) % 12,
  duration: 9 + (i % 7) * 2.2,
  size: 10 + (i % 5) * 5,
  char: i % 3 === 0 ? '❄' : '•',
}))

export default function App() {
  const [wishes, setWishes] = useState<Wish[]>([])
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState('')

  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [profileUrl, setProfileUrl] = useState('')
  const [budget, setBudget] = useState('Any')
  const [vibe, setVibe] = useState('Cozy')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [justAddedId, setJustAddedId] = useState('')

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/wishes')
      const data = await r.json()
      if (!r.ok) throw new Error(data.error ?? 'Could not load wishes.')
      setWishes(data)
      setDbError('')
    } catch (e) {
      setDbError(e instanceof Error ? e.message : 'Could not reach the Wish Book server. Is the API running on port 8787?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const stocking = useMemo(() => {
    const g = wishes.reduce((n, w) => n + (w.gifts?.length ?? 0), 0)
    return '🧦'.repeat(0) + '🎁'.repeat(Math.min(5, Math.max(1, Math.ceil(g / 3) || 1)))
  }, [wishes])

  function toggleInterest(i: string) {
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(0, 8)))
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    setError('')
    if (!goal.trim()) {
      setError('Write something you would love to do or achieve this year first — that is the heart of your wish.')
      return
    }
    setSaving(true)
    try {
      const r = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, goal, interests: picked, profileUrl, budget, vibe }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error ?? 'Could not save your wish.')
      setWishes((w) => [data, ...w])
      setJustAddedId(data.id)
      setGoal('')
      document.getElementById(`wish-${data.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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

      <div className="wrap">
        <div className="topbar">
          <b>🎄 Manus Christmas 2026</b>
          <span>Wish Book · saved in Neon</span>
        </div>

        <header className="hero">
          <div className="kicker">Christmas Wish Book</div>
          <h1>Wish Book</h1>
          <p>Your stocking is empty. Let&apos;s fix that — tell us what you&apos;d love to do or achieve this year, and we&apos;ll fill it with gift ideas that help you get there.</p>
          <div className="stocking" aria-hidden="true">🧦</div>
        </header>

        <div className="grid2">
          <form className="card" onSubmit={submit}>
            <label className="field" htmlFor="goal">What would you love to do or achieve this year? *</label>
            <textarea
              id="goal" rows={3} maxLength={500}
              placeholder="e.g. Run my first 10k, learn to bake sourdough, save for a trip to Japan, finally learn guitar…"
              value={goal} onChange={(e) => setGoal(e.target.value)}
            />
            <div className="hint">{goal.length}/500 characters. Be as specific as you like — the more honest, the better the gifts.</div>

            <label className="field">Your interests</label>
            <div className="chips">
              {INTERESTS.map((i) => (
                <button type="button" key={i} className={`chip${picked.includes(i) ? ' on' : ''}`} onClick={() => toggleInterest(i)}>{i}</button>
              ))}
            </div>
            <div className="hint">Pick up to 8. These tailor your gift ideas.</div>

            <label className="field" htmlFor="profile">Public profile link (optional)</label>
            <input
              id="profile" type="url" placeholder="https://instagram.com/you — only if you want to share it"
              value={profileUrl} onChange={(e) => setProfileUrl(e.target.value)}
            />
            <div className="hint">
              X, TikTok, Instagram, LinkedIn, GitHub and other public profiles only — and only a link you paste yourself.
              We never claim to have read a profile we cannot access, and we never order gifts for you.
            </div>

            <div className="row2">
              <div>
                <label className="field" htmlFor="budget">Gift budget</label>
                <select id="budget" value={budget} onChange={(e) => setBudget(e.target.value)}>
                  <option>Under $50</option>
                  <option>$50-$150</option>
                  <option>$150+</option>
                  <option>Any</option>
                </select>
              </div>
              <div>
                <label className="field" htmlFor="vibe">Vibe</label>
                <select id="vibe" value={vibe} onChange={(e) => setVibe(e.target.value)}>
                  <option>Cozy</option>
                  <option>Playful</option>
                  <option>Elegant</option>
                  <option>Practical</option>
                </select>
              </div>
            </div>

            <label className="field" htmlFor="name">Your name (optional)</label>
            <input id="name" type="text" placeholder="Anonymous" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />

            {error && <div className="error" role="alert">{error}</div>}
            {justAddedId && !error && (
              <div className="note">🎉 Your wish is in the book below — your stocking now has gifts in it. No gifts were ordered; these are ideas for you or your Secret Santa.</div>
            )}

            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Filling your stocking…' : 'Fill My Stocking 🎄'}
            </button>
          </form>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>How it works</h2>
            <p style={{ lineHeight: 1.6, fontFamily: 'system-ui, sans-serif', fontSize: 15 }}>
              <b>1.</b> Write one thing you would love to <i>do or achieve</i> this year — a goal, a trip, a skill, a habit.<br /><br />
              <b>2.</b> Add interests, and optionally a public profile link <i>you</i> choose to paste.<br /><br />
              <b>3.</b> We suggest gifts that genuinely help that goal — a running sock for the 10k, a phrasebook for Japan, a coding book for your first website.<br /><br />
              <b>4.</b> Everything saves to a Neon Postgres database and appears on the wall below.
            </p>
            <p className="stocking-fill" aria-label="stocking filling up">{stocking}</p>
            <p className="hint">{wishes.length} {wishes.length === 1 ? 'wish' : 'wishes'} in the book so far · {wishes.reduce((n, w) => n + (w.gifts?.length ?? 0), 0)} gift ideas suggested</p>
            <div className="note">
              Honest by design: we only use what you type here. If a profile link can&apos;t be opened publicly, we won&apos;t pretend we read it — and nothing here places an order.
            </div>
            <h3 style={{ marginBottom: 4 }}>Need inspiration?</h3>
            <p className="hint" style={{ marginTop: 0 }}>
              “Learn piano this year” · “Read 24 books” · “Plant a garden” · “Build my first app” · “Travel solo once” · “Get stronger, gently”
            </p>
          </div>
        </div>

        <h2 className="wall-title">🎅 The Wish Wall</h2>
        <p className="wall-sub">Real wishes saved in Neon — newest first. Yours could be next.</p>

        {loading && <p style={{ color: '#fff', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>Loading the Wish Book…</p>}
        {dbError && (
          <div className="card" style={{ textAlign: 'center' }}>
            <b>Couldn&apos;t load wishes yet.</b>
            <p className="hint">{dbError}</p>
            <p className="hint">Start the API with <code>npm run dev:server</code> (needs <code>DATABASE_URL</code> in <code>.env</code>), then refresh.</p>
            <button className="chip on" onClick={load}>Try again</button>
          </div>
        )}
        {!loading && !dbError && wishes.length === 0 && (
          <div className="card" style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 40, margin: '6px 0' }}>🧦</p>
            <b>The book is empty — be the first wish!</b>
            <p className="hint">Write what you&apos;d love to do or achieve this year above.</p>
          </div>
        )}

        <div className="wishes">
          {wishes.map((w) => (
            <article className="wish-card" key={w.id} id={`wish-${w.id}`}>
              <h3>{w.name}</h3>
              <p className="goal">“{w.goal}”</p>
              <div className="meta">
                {w.vibe} · {w.budget} budget · {new Date(w.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                {w.profile_url && (
                  <> · <a className="profile-link" href={w.profile_url} target="_blank" rel="noreferrer">Public {w.profile_platform ?? 'profile'} ↗</a></>
                )}
              </div>
              {w.interests?.length > 0 && (
                <div className="tags">{w.interests.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
              )}
              {w.gifts?.map((g) => (
                <div className="gift" key={g.id}>
                  <b>🎁 {g.title}</b> <span className="price">{g.price_hint}</span>
                  <div className="why">{g.why} · <i>{g.category}</i></div>
                </div>
              ))}
            </article>
          ))}
        </div>

        <p className="footer">
          Wish Book · Made with Vite + React + Neon Postgres<br />
          Gift ideas are suggestions only — nothing is ordered for you, and we never claim to have read a profile that isn&apos;t public.
        </p>
      </div>
    </>
  )
}
