// Offline archive. Account fields are explicitly selected, never copy an entire capture.
;(function (root) {
  'use strict'
  const db = root.CH_DB
  if (!db) throw new Error('请先载入本地图鉴 db.js。')
  const num = x => Number.isSafeInteger(+x) && +x > 0 ? +x : 0
  const list = a => Array.isArray(a) ? a : []
  const day = t => Math.floor((t + 28800) / 86400)
  const byTime = (a,b) => a.t - b.t || (a.id || 0) - (b.id || 0)
  const byId = items => new Map(items.map(item => [item.id, item]))
  const series = {英灵正装:'二', 英灵旅装:'三', 英灵祭装:'四', 英灵纪行:'五', 英灵巡游:'六', 英灵梦装:'七', 英灵催装:'八', 英灵博装:'九', 英灵祝装:'十'}
  const giftByOwner = new Map()
  for (const card of Object.values(db.ce)) {
    if (card.kind !== 'gift' || !card.owner) continue
    if (!giftByOwner.has(card.owner)) giftByOwner.set(card.owner, [])
    giftByOwner.get(card.owner).push(card)
  }

  function read(json) {
    if (typeof json === 'string') {
      try { json = JSON.parse(json.replace(/^\uFEFF/, '')) }
      catch { throw new Error('无法解析 JSON，请检查文件是否完整。') }
    }
    const cache = json?.cache
    const r = cache?.replaced
    const user = r?.userGame?.[0]
    const at = num(cache?.serverTime), createdAt = num(user?.createdAt)
    if (!user || !Array.isArray(r.userSvt) || !/^\d+$/.test(String(user.userId)) || !at || !createdAt || at < createdAt || at > 9999999999) {
      throw new Error('未找到可用的国服账号档案，请导入完整的统计 JSON。')
    }
    const held = new Map(), ceMap = new Map(), svtMap = new Map()
    const collection = new Map(list(r.userSvtCollection).filter(Boolean).map(x=>[+x.svtId,x]))
    // A bond belongs to a servant, including those no longer held. Never
    // count duplicate instances or derive rank 15 from bond CE ownership.
    const bond15 = Array.isArray(r.userSvtCollection)
      ? [...new Set(r.userSvtCollection.filter(x=>db.svt[x?.svtId] && num(x?.friendshipRank)===15).map(x=>+x.svtId))]
      : null
    const cards = [...r.userSvt,...list(r.userSvtStorage)]
    for (const c of cards) {
      const id = num(c?.svtId), t = num(c?.createdAt)
      if (!id || !t || t > at) continue
      const svt = db.svt[id], ce = db.ce[id]
      if (svt) {
        const lv = num(c.lv), grail = num(c.exceedCount)
        const old = svtMap.get(id)
        // The oldest surviving copy anchors the date. Current level belongs to the most developed copy.
        const best = !old || lv > old.lv || (lv === old.lv && grail > old.grail)
        if (c.id) held.set(String(c.id), {t, lv, grail})
        svtMap.set(id, {id, t: Math.min(old?.t ?? t, t), ...svt, lv:best ? lv : old.lv,
          grail:best ? grail : old.grail, bond:num(collection.get(id)?.friendshipRank)})
      } else if (ce) {
        // Lv.80 without limit breaks is an additional clue, never assume missing counts are zero.
        const candidate = ce.rarity===4 && num(c.lv)===80 && (c.limitCount===0 || c.limitCount==='0')
        if (!ce.kind && !candidate) continue
        if ((ceMap.get(id)?.t ?? Infinity) <= t) continue
        ceMap.set(id, {id, t, ...ce, owner:ce.owner || 0, kind:ce.kind || 'memo', candidate:!ce.kind})
      }
    }
    const hasGrand = Array.isArray(r.userSvtGrand)
    const grand = list(r.userSvtGrand).filter(x=>num(x?.grandSvt) && num(x.grandGraphId) && num(x.svtId)).map(x=>{
      const slot = num(x.grandGraphId), id = num(x.svtId), card = held.get(String(x.userSvtId))
      return {slot, id, lv:num(x.lv)||card?.lv||0, grail:num(x.exceedCount)||card?.grail||0,
        firstSeen:at, instanceAt:card?.t || 0}
    }).sort((a,b)=>a.slot-b.slot)
    const quests = list(r.userQuest).filter(q=>num(q?.questId)).map(q=>({
      questId:num(q.questId), questPhase:num(q.questPhase), clearNum:num(q.clearNum),
      challengeNum:num(q.challengeNum), updatedAt:num(q.updatedAt)
    }))
    const login = cache.updated?.userLogin?.[0] || r.userLogin?.[0]
    return {
      id:String(user.userId), name:String(user.name || '御主').slice(0,80), lv:num(user.lv),
      friendCode:String(user.friendCode || '').replace(/\D/g,'').slice(0,20), at, createdAt,
      logins:num(login?.totalLoginCount), hasGrand, grand, quests, bond15,
      paladin:list(collection.get(800100)?.costumeIds).some(x=>Number(x)===17),
      servants:[...svtMap.values()].sort(byTime), ces:[...ceMap.values()].sort(byTime)
    }
  }

  function merge(a,b) {
    if (!a || !b) return a || b || null
    if (a.id !== b.id) throw new Error('不能合并不同御主的记录。')
    const [old, latest] = a.at <= b.at ? [a,b] : [b,a]
    // Historical minima survive re-imports. Only the latest inventory determines kept gifts.
    function history(older, current) {
      const combined = byId(current)
      for (const x of older) {
        if (x.kind === 'gift') continue
        const y = combined.get(x.id)
        if (!y || x.t < y.t) combined.set(x.id,{...(y || x), t:x.t})
      }
      return [...combined.values()].sort(byTime)
    }
    const quests = new Map()
    for (const q of [...old.quests,...latest.quests]) {
      const previous = quests.get(+q.questId)
      if (!previous || previous.updatedAt <= q.updatedAt) quests.set(+q.questId,q)
    }
    return {...latest,
      paladin:!!(old.paladin||latest.paladin),
      quests:[...quests.values()], servants:history(old.servants,latest.servants),
      ces:history(old.ces,latest.ces), grand:latest.grand.map(x=>{
        const prev=old.grand.find(y=>y.slot===x.slot && y.id===x.id)
        return prev ? {...x, firstSeen:Math.min(x.firstSeen,prev.firstSeen)} : x
      })
    }
  }

  function gifts(data) {
    const chocolate = new Map(), white = new Map()
    for (const x of data.ces) {
      if (x.kind !== 'gift' || !x.owner) continue
      const group = x.white ? white : chocolate
      if (!group.has(x.owner) || x.t < group.get(x.owner).t)
        group.set(x.owner,{id:x.owner, t:x.t, ceId:x.id})
    }
    return { chocolate:[...chocolate.values()].sort(byTime), white:[...white.values()].sort(byTime) }
  }

  function holidays(data) {
    const result = new Map()
    for (const s of data.servants) {
      const choices = giftByOwner.get(s.id)
      if (!choices) continue
      // One eligible occasion per servant, even if both kinds of gift exist.
      const h = db.holidays.find(h => s.t < h.until && h.from <= data.at &&
        choices.some(c=>c.white===h.white && c.year<=h.year))
      if (!h) continue
      const t = Math.max(s.t, h.from)
      const key = 'holiday-'+h.year+(h.white ? '-white' : '-valentine')
      if (!result.has(key)) result.set(key, {
        key, cat:'ce', type:'holiday', t, white:h.white, year:h.year, ids:[], dates:{},
        title:h.white ? '白色情人节' : '情人节', inferred:true
      })
      const e = result.get(key)
      e.t = Math.min(e.t, t)
      e.ids.push(s.id)
      e.dates[s.id] = t
    }
    for (const e of result.values()) e.sub='这一年，有 '+e.ids.length+' 位从者第一次与你共度'+e.title+'。'
    return [...result.values()]
  }

  function events(data) {
    const meet = data.servants.map(s=>({
      cat:'svt', type:'meet', key:'meet-'+s.id, id:s.id, t:s.t, title:s.name,
      sub:'与'+s.name+'初次相遇。', source:'最早留存记录'
    }))
    const grouped = new Map(), owners = byId(data.servants)
    for (const c of data.ces) {
      if (c.kind === 'gift') continue
      const group = c.group
      const key = group ? 'memo-'+group+'-'+day(c.t) : c.kind+'-'+c.id
      if (grouped.has(key)) {
        grouped.get(key).ids.push(c.id)
        continue
      }
      const item = {cat:'ce', type:c.kind, key, id:c.id, t:c.t, owner:c.owner, title:c.name}
      if (c.kind==='bond') {
        const owner = owners.get(c.owner)
        item.sub='羁绊的见证'
        if (owner && c.t>=owner.t) {
          item.days = Math.floor((c.t-owner.t)/86400)
          item.sub = item.days ? '与'+owner.name+'相伴 '+item.days+' 天' : '初次相遇，却仿佛已相识许久。'
        }
      } else if (group) {
        item.ids = [c.id]
        item.group = group
        item.title = series[group] ? '迦勒底'+series[group]+'周年' : group
        item.sub = series[group] ? '那一年，你选择了……' : '纪念礼装'
      } else item.sub=c.candidate ? '活动礼装候选' : '纪念礼装'
      grouped.set(key,item)
    }
    return [...meet,...grouped.values(),...holidays(data)].sort(byTime)
  }
  root.Records = { db, read, merge, events, gifts }
})(window)
