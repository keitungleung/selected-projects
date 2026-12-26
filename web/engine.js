// Pure calculations shared by the browser and the headless checks.
const Engine = (() => {
  function allocate(cents, shares) {
    if (!Number.isSafeInteger(cents) || !Array.isArray(shares) ||
        shares.some(n => !Number.isInteger(n) || n < 0 || !Number.isSafeInteger(n * cents)) ||
        shares.reduce((a, b) => a + b, 0) !== 10000) throw new RangeError('Invalid settlement')
    const products = shares.map(bp => Math.abs(cents) * bp)
    const parts = products.map(n => Math.floor(n / 10000))
    const rank = products.map((n, i) => ({ i, rest: n % 10000 }))
      .sort((a, b) => b.rest - a.rest || a.i - b.i)
    const left = Math.abs(cents) - parts.reduce((a, b) => a + b, 0)
    for (let i = 0; i < left; ++i) parts[rank[i].i]++
    return parts.map(n => n && cents < 0 ? -n : n)
  }

  function bid(lot, { repairs, freight, reserve, conservative }) {
    if (lot.estimate === null) return null
    if (![repairs, freight, reserve].every(n => Number.isSafeInteger(n) && n >= 0) ||
        reserve > 100) throw new RangeError('Invalid cost')
    const basis = conservative ? lot.low : lot.estimate
    const holdback = Math.ceil(basis * reserve / 100)
    const cap = Math.max(0, basis - holdback - freight - repairs)
    return { basis, holdback, cap, room: cap - lot.ask }
  }

  function rank(frame, mode, threshold) {
    return frame.flatMap((point, id) => point ? [{
      id, ...point, score: point[mode], alert: point[mode] >= threshold
    }] : []).sort((a, b) => b.score - a.score || a.id - b.id)
  }

  const line = note => `[${note.id} r${note.revision}] ${note.text}\n`
  const bytes = text => new TextEncoder().encode(text).length
  const compareIds = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0

  function latest(notes) {
    const ids = new Set()
    const records = new Map()
    for (const note of notes) {
      const key = `${note.id}/${note.revision}`
      if (ids.has(key) || !Number.isInteger(note.revision) || note.revision < 1 ||
          !Number.isInteger(note.weight) || note.weight < 1 || typeof note.text !== 'string' ||
          !/^[A-Z][0-9]{2}$/.test(note.id)) throw new Error('Conflicting or invalid evidence')
      ids.add(key)
      if (!records.has(note.id) || records.get(note.id).revision < note.revision)
        records.set(note.id, note)
    }
    return [...records.values()].sort(compareIds)
  }

  // One pass per candidate, descending capacity so each item can be taken at most once.
  function pack(notes, budget) {
    if (!Number.isInteger(budget) || budget < 0 || budget > 4096) throw new RangeError('Invalid budget')
    const best = Array(budget + 1).fill({ weight: 0, used: 0, ids: [] })
    for (const { id, weight, size } of notes) {
      for (let n = budget; n >= size; n--) {
        const prev = best[n - size], current = best[n]
        const score = prev.weight + weight, used = prev.used + size
        if (score > current.weight || (score === current.weight && used < current.used))
          best[n] = { weight: score, used, ids: [...prev.ids, id] }
      }
    }
    return best[budget]
  }

  function compile(notes, { audience, topic, budget, revoke }) {
    if (!['public', 'review'].includes(audience)) throw new Error('Invalid audience')
    const audit = latest(notes).map(note => {
      let reason = ''
      if (note.access === 'withdrawn' || note.id === revoke) reason = 'Withdrawn'
      else if (note.access !== 'public' && !(audience === 'review' && note.access === 'review'))
        reason = 'Restricted'
      else if (topic !== 'all' && note.area !== topic) reason = 'Other topic'
      else if (!note.text.trim()) reason = 'Empty'
      return { id: note.id, revision: note.revision, area: note.area, weight: note.weight, reason,
        size: reason ? 0 : bytes(line(note)), body: reason ? '' : line(note) }
    })
    const result = pack(audit.filter(r => !r.reason), budget)
    for (const r of audit) {
      if (!r.reason && !result.ids.includes(r.id)) r.reason = 'Over budget'
    }
    const text = audit.filter(r => !r.reason).map(r => r.body).join('')
    return { ...result, text, audit }
  }

  return { allocate, bid, rank, bytes, compile }
})()
if (typeof module !== 'undefined') module.exports = Engine
