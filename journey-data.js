// Statistics for the complete archive. Keep them independent of display
// grouping, label filters, the viewer's time zone and the current date.
window.JourneyData = (() => {
  'use strict'
  const counters = () => ({meet:0, story:0, activities:0, bond:0, awards:0, total:0})

  function build(d, j) {
    const {anniversary, elapsedDays} = window.Journal
    const start = Number(d.createdAt), at = Number(d.at)
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(at) ||
        start <= 0 || at < start || at > 9999999999) {
      throw new RangeError('启程时间或快照时间无效。')
    }

    // Recalculate from registration, never from the preceding anniversary.
    // A leap-day account thus returns to February 29 in the next leap year.
    const years = [], totals = counters()
    let from = start
    for (let index = 1; ; index++) {
      const next = anniversary(start, index)
      const complete = next <= at
      years.push({index, start:from, end:complete ? next : at, complete, ...counters()})
      if (!complete) break
      from = next
    }

    // Each completed interval is [start, end); the final one is [start, at].
    // A snapshot exactly on an anniversary has a new, one-instant final row.
    const seen = new Set()
    function add(kind, stamp, id) {
      const t = Number(stamp)
      if (!Number.isSafeInteger(t) || t < start || t > at) return
      if (id != null) {
        const key = kind + ':' + id
        if (seen.has(key)) return
        seen.add(key)
      }
      let i = years.length-1
      while (years[i].start > t) i--
      years[i][kind]++
      years[i].total++
      totals[kind]++
      totals.total++
    }

    // Journal.events are the canonical uncollapsed rows. Encounter blurbs,
    // CE rewards, cup summaries and generated achievement cards are not clears.
    for (const e of j.events) {
      if (e.type === 'meet' || e.type === 'bond') add(e.type, e.t, e.id ?? e.key)
      if (e.type === 'story' && e.status === 'cleared') add('story', e.t, e.questId ?? e.key)
    }
    // Awards already unifies multipart campaigns and alternative endings.
    for (const e of j.activities) add('activities', e.t, e.event)
    for (const m of j.medals) if (m.earned) add('awards', m.t, m.key)
    return {years, totals, days:elapsedDays(start, at), anniversaries:years.length-1}
  }
  return {build}
})()
