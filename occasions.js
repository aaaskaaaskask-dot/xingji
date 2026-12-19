// CN event IDs and map IDs. Reissues and Main Interludes keep the original occasion.
// Never infer a season from the date of the record or a quest's subtitle.
(function (root) {
  'use strict'
  const kinds = new Map()
  const add = (kind, campaigns, maps) => {
    for (const id of [...campaigns, ...maps]) kinds.set(id, kind)
  }
  add('xmas',
    [940012,80005,80034,80035,80075,80084,80221,80223,80264,80280,80303,80306,80347,80409,80455,80506,80507],
    [8088,8091,8183,8188,8308,8313,8351,8354,8357,8358,8365,8380,8387,8390,8391])
  add('newyear',
    [80007,80036,80039,80081,80225,80270,80271,80310,80354,80413,80420,80458,80512],
    [9051,9074])
  add('heart',
    [940018,80010,80043,80051,80089,80233,80276,80313,80356,80414,80460,80514,80603],
    [8098,8208,8335,8353,8360,8366,8382,8388,8392])
  add('rose',
    [80012,80045,80052,80094,80237,80243,80278,80279,80314,80317,80359,80366,80422,80427,80430,80462,80520,80604],
    [8346,8355,8361,8367,8383,8389,8393])
  add('summer',
    [80023,80024,80060,80061,80064,80065,80108,80109,80112,80251,80254,80291,80294,80326,80331,80384,80442,80474,80485,80518,80558],
    [9005,9006,9014,9015,9018,9021,9035,9040,9046,9069,9071,9087,9091,9113,9119,9143,9160,9168,9171,9189,9193])
  add('pumpkin',
    [80002,80030,80031,80069,80073,80118,80119,80262,80340,80343,80400,80580],
    [9001,9008,9009,9022,9029,9049,9050,9072,9120,9125,8376,9195])

  // War 9999 is shared by unrelated gate quests. Handle these by ID, including
  // the later messages in Takasugi's series whose titles no longer say White Day.
  function gate(id) {
    if (id === 94001890) return 'festival'
    if (id >= 94082101 && id <= 94082108) return 'rose'
    if (id === 94014310) return 'summer'
    if ((id >= 94019401 && id <= 94019404) ||
        [94009401,94032801,94055801,94081301].includes(id)) return 'newyear'
    return kinds.get(Math.floor(id / 100)) || 'festival'
  }
  function icon(e = {}) {
    if (e.type === 'holiday' || e.type === 'gift') return e.white ? 'rose' : 'heart'
    const id = +e.questId
    const quest = root.Wars?.quests?.[id]
    const campaign = +e.campaign || quest?.[4]
    const war = +e.war || quest?.[0]
    if (kinds.has(campaign)) return kinds.get(campaign)
    if (war === 9999 || (!war && id)) return gate(id)
    if (kinds.has(war)) return kinds.get(war)
    if (campaign || war || quest) return 'festival'
    // Fallback only for records without a catalog ID. Normal quest titles may reference
    // another event, e.g. a song from Halloween during a summer festival.
    const name = String(e.type === 'event' ? e.sub || '' : e.title || '')
    if (/白色情人节|白色情人節|迦勒底男性精选|\bCBC\s*\d/i.test(name)) return 'rose'
    if (/情人节|情人節|Valentino|Valentine|巧克力小姐/i.test(name)) return 'heart'
    if (/圣诞|聖誕|Christmas|クリスマス/i.test(name)) return 'xmas'
    if (/新年|除夕|新春|春节|阎魔亭繁盛记/.test(name)) return 'newyear'
    if (/夏日(?!祭)|泳装剑豪|夏令营|盛夏魔园/.test(name)) return 'summer'
    if (/万圣节|万圣夜|南瓜城|Halloween|ONILAND/i.test(name)) return 'pumpkin'
    return 'festival'
  }
  root.Occasions = Object.freeze({icon})
})(window)
