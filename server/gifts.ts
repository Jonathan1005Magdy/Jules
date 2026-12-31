export type GiftInput = { goal: string; interests: string[]; budget: string; vibe: string }
export type Gift = { title: string; why: string; price_hint: string; category: string }

const CATALOG: { keys: string[]; title: string; why: string; price_hint: string; category: string }[] = [
  { keys: ['run', '10k', 'marathon', 'fitness', 'gym', 'exercise', 'walk'], title: 'Cushioned running socks', why: 'Small upgrade, huge difference on training days', price_hint: '~$15', category: 'Gear' },
  { keys: ['run', '10k', 'marathon', 'fitness', 'gym', 'exercise'], title: 'A trusty water bottle', why: 'Staying hydrated makes every session easier', price_hint: '~$20', category: 'Gear' },
  { keys: ['run', 'fitness', 'gym', 'exercise', 'yoga'], title: 'Recovery foam roller', why: 'Consistency beats intensity — recover well', price_hint: '~$25', category: 'Wellness' },
  { keys: ['code', 'coding', 'website', 'app', 'program', 'software', 'developer'], title: 'A great beginner coding book', why: 'Structured projects beat random tutorials', price_hint: '~$30', category: 'Learn' },
  { keys: ['code', 'coding', 'website', 'app', 'program'], title: 'Mechanical keyboard', why: 'Makes long coding sessions much comfier', price_hint: '~$80', category: 'Gear' },
  { keys: ['code', 'coding', 'study', 'read', 'book'], title: 'A desk lamp with warm light', why: 'Late-night sessions, but cozy', price_hint: '~$35', category: 'Home' },
  { keys: ['travel', 'trip', 'japan', 'visit', 'abroad'], title: 'A travel sketchbook', why: 'Draw the places you go, not just photos of them', price_hint: '~$18', category: 'Art' },
  { keys: ['travel', 'trip', 'japan', 'language', 'learn'], title: 'Phrasebook + audio course', why: 'Ten minutes a day adds up before you fly', price_hint: '~$25', category: 'Learn' },
  { keys: ['cook', 'cooking', 'bake', 'baking', 'kitchen', 'sushi'], title: 'A hands-on cooking kit', why: 'Learn by making something delicious', price_hint: '~$45', category: 'Cooking' },
  { keys: ['cook', 'cooking', 'bake', 'baking'], title: 'A beautiful new cookbook', why: 'For the next skill you want to master', price_hint: '~$30', category: 'Books' },
  { keys: ['art', 'draw', 'paint', 'sketch', 'design', 'photo'], title: 'A quality sketchbook set', why: 'Good paper makes practice feel rewarding', price_hint: '~$22', category: 'Art' },
  { keys: ['music', 'guitar', 'piano', 'sing', 'instrument'], title: 'Tuner + capo starter bundle', why: 'The small tools that keep practice fun', price_hint: '~$28', category: 'Music' },
  { keys: ['music', 'playlist', 'listen'], title: 'Wireless earbuds upgrade', why: 'Your favourite playlists, everywhere', price_hint: '~$60', category: 'Gear' },
  { keys: ['read', 'book', 'novel', 'story'], title: 'A curated reading journal', why: 'Keep track of what moved you this year', price_hint: '~$16', category: 'Books' },
  { keys: ['game', 'gaming', 'play'], title: "A new game you'll actually finish", why: 'Pick one, savour it, no backlog guilt', price_hint: '~$40', category: 'Gaming' },
  { keys: ['garden', 'plant', 'green'], title: 'A starter herb garden kit', why: 'Watch something you grew on your plate', price_hint: '~$32', category: 'Home' },
  { keys: ['learn', 'study', 'language', 'school', 'exam'], title: 'A guided course voucher', why: 'Structure turns motivation into progress', price_hint: '~$50', category: 'Learn' },
  { keys: ['photo', 'camera', 'photography'], title: 'A phone photography lens kit', why: 'New angles without a new camera', price_hint: '~$35', category: 'Gear' },
  { keys: ['write', 'writing', 'blog', 'journal', 'story'], title: 'A beautiful notebook + pen', why: 'Ideas land better on good paper', price_hint: '~$24', category: 'Stationery' },
  { keys: ['save', 'money', 'budget', 'finance'], title: 'A budgeting journal', why: 'Small habits, real momentum', price_hint: '~$14', category: 'Learn' },
]

const FALLBACK: Gift[] = [
  { title: 'A beautiful notebook for this goal', why: 'Write down tiny wins — they compound', price_hint: '~$18', category: 'Stationery' },
  { title: 'A cozy gift card for supplies', why: 'Freedom to pick exactly what the goal needs', price_hint: '~$25', category: 'Gift card' },
  { title: 'A book chosen for your goal', why: 'One great guide beats ten tabs open', price_hint: '~$28', category: 'Books' },
  { title: 'Something warm for slow evenings', why: 'Rest is part of the plan, too', price_hint: '~$20', category: 'Home' },
]

function withinBudget(price: string, budget: string): boolean {
  const n = parseInt(price.replace(/[^0-9]/g, ''), 10)
  if (Number.isNaN(n)) return true
  if (budget === 'Under $50') return n <= 50
  if (budget === '$50-$150') return n <= 150
  if (budget === '$150+') return true
  return true
}

export function giftIdeasFor(input: GiftInput): Gift[] {
  const text = `${input.goal} ${input.interests.join(' ')}`.toLowerCase()
  const scored = CATALOG.map((item) => ({
    item,
    score: item.keys.filter((k) => text.includes(k)).length,
  })).filter((s) => s.score > 0).sort((a, b) => b.score - a.score)

  const picks: Gift[] = []
  for (const { item } of scored) {
    if (picks.length >= 5) break
    if (!withinBudget(item.price_hint, input.budget)) continue
    picks.push({ title: item.title, why: item.why, price_hint: item.price_hint, category: item.category })
  }
  for (const f of FALLBACK) {
    if (picks.length >= 5) break
    if (picks.some((p) => p.title === f.title)) continue
    if (!withinBudget(f.price_hint, input.budget)) continue
    picks.push(f)
  }
  if (input.vibe === 'Elegant' && picks.length > 2) {
    picks[2] = { title: 'Something elegant for the journey', why: 'A small keepsake for a year you will remember', price_hint: '~$40', category: 'Keepsake' }
  }
  return picks.slice(0, 5)
}
