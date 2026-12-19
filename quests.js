// Read-only quest rules. updatedAt is the snapshot's last update, never a first clear.
(function (win) {
  'use strict';
  const db = win.Wars;
  if (db?.version !== 1) throw new Error('请先载入匹配的国服关卡图鉴');
  const omitted = new Set(db.omitted);
  const count = n => Number.isSafeInteger(+n) && +n > 0 ? +n : 0;
  const rowsOf = data => {
    const rows = new Map();
    for (const row of data?.quests || []) {
      const id = count(row?.questId);
      if (!id) continue;
      const old = rows.get(id);
      const t = count(row.updatedAt);
      // Overlapping imports are snapshots of one cumulative counter.
      // Only date a meeting from a snapshot that itself records completion.
      const completedAt=count(row.clearNum) && t<253402300800 ? t : 0;
      rows.set(id, {id,completedAt:Math.max(old?.completedAt||0,completedAt), t: Math.max(old?.t || 0, t < 253402300800 ? t : 0),
        cleared: Math.max(old?.cleared || 0, count(row.clearNum)),
        attempts: Math.max(old?.attempts || 0, count(row.challengeNum))});
    }
    return rows;
  };
  // First in-person meetings in CN story order. Each group shares the quest's
  // recorded day. Dialogue is a short excerpt, never an account timestamp.
  // Source scripts: 0100000011, 0100001111, 0300000210, 0300000810, 0300030110.
  const meetings = new Map([
    [1000000, [
      ['mash','玛修','玛修·基列莱特 马修','现在不是早晨，也没到晚上，快醒醒，前辈。'],
      ['olga','所长奥尔加玛丽','奥尔加玛丽·阿尼姆斯菲亚 老所长','欢迎来到特务机构迦勒底。我是所长奥尔加玛丽·阿尼姆斯菲亚。'],
      ['roman','罗曼医生','罗玛尼·阿其曼 罗马尼','我是医疗部门的负责人，罗玛尼·阿其曼。不知为何大家都简称我为罗曼医生。']
    ]],
    [1000011, [
      ['vinci','达·芬奇','莱昂纳多·达·芬奇 达芬奇 大达芬奇','我还是第一次像这样和你直接对话呢。']
    ]],
    [3000002, [
      ['gordolf','新所长戈尔德鲁夫','戈尔德鲁夫·穆吉克 胖所长','哦哦。傲然站立在那里的就是报告中提到的从者吗。']
    ]],
    [3000008, [
      ['vinci-rider','小达·芬奇','小达芬奇 莱昂纳多·达·芬奇','哟！　早上好，大家好，迦勒底的各位！是不是应该说初次见面呢？']
    ]],
    [3000301, [
      ['sion','紫苑（希翁）','希翁·艾尔特纳姆·索卡里斯','承蒙夸奖，不胜荣幸。'],
      ['nemo','尼莫船长','船长 无名氏','……干嘛。这么直勾勾地盯着我的脸。你真是个没礼貌的人啊。']
    ]]
  ]);
  const aliases = {side:'一次性自由关卡',story:'主线剧情',event:'活动关卡',challenge:'高难关卡',
    interlude:'幕间物语',strengthen:'强化关卡',advanced:'进阶关卡',crown:'冠位认定战'};
  function events(data) {
    const rows = rowsOf(data), list = [], pools = new Set();
    const roster = new Map((data.servants || []).map(s => [+s.id,s.name]));
    for (const {id,t,cleared,attempts,completedAt} of rows.values()) {
      const def = db.quests[id];
      if (!def || (!attempts && !cleared)) continue;
      const [war,name,kind,owner,campaign,pool] = def;
      if (pool) { pools.add(pool); continue; }
      if (!t) continue;
      // A failed attempt is still a record, but it must not show a coronation.
      const type = kind === 'crown' && !cleared ? 'challenge' : kind;
      const title = name || aliases[type];
      let sub = db.warNames[campaign] || db.warNames[war] || aliases[type];
      if (type === 'interlude' || type === 'strengthen') {
        const who = roster.get(owner) || win.Records?.db.svt[owner]?.name;
        sub = aliases[type] + (who && !title.includes(who) ? ' · '+who : '');
      }
      if (type === 'crown') sub = '认定战通关记录 · 展示当前冠位';
      const card = {key:'quest:'+id, questId:id, t, cat:type === 'crown' ? 'svt':'quest',
        type, title, sub, war, attempts, cleared:cleared ? 1:0, total:1,
        status:cleared?'cleared':'attempted'};
      if (campaign) card.campaign = campaign;
      if (db.sections?.[id]) card.section = db.sections[id];
      if (type === 'crown') card.slot = owner;
      else if (kind !== 'crown' && owner) card.owner = owner;
      if (kind === 'challenge' && war < 500) card.main = true;
      list.push(card);
      if (completedAt && meetings.has(id)) {
        meetings.get(id).forEach(([person,label,aliases,quote],order)=>{
          list.push({key:'encounter:'+person,type:'encounter',cat:'quest',questId:id,
            war,t:completedAt,order:order+1,label,title:'与'+label+'初次相遇',sub:title,chapter:sub,
            aliases,quote,source:'剧情初遇 · 关卡记录日期'});
        });
      }
    }
    for (const campaign of pools) {
      const all = db.groups[campaign];
      const hits = all.map(id=>rows.get(id)).filter(r=>r && (r.attempts || r.cleared));
      hits.sort((a,b)=>b.t-a.t || b.id-a.id);
      const latest = hits[0];
      if (!latest?.t) continue;
      const [war,name] = db.quests[latest.id];
      const cleared = hits.filter(r=>r.cleared>0).length;
      const attempts = hits.reduce((n,r)=>n+r.attempts,0);
      const title = db.warNames[campaign] || db.warNames[war];
      const sub = name;
      list.push({key:'cup:'+campaign,questId:latest.id,t:latest.t,cat:'quest',type:'challenge',
        title,sub,campaign,war,cleared,total:all.length,attempts,
        status:cleared===all.length?'cleared':'attempted', grouped:true,
        details:all.map(id=>({id,title:db.quests[id][1],t:rows.get(id)?.t||0,
          attempts:rows.get(id)?.attempts||0, cleared:!!rows.get(id)?.cleared}))});
    }
    return list.sort((a,b)=>a.t-b.t || a.questId-b.questId);
  }

  function stats(data) {
    const rows = rowsOf(data);
    let matched = 0, filtered = 0;
    for (const id of rows.keys()) {
      if (db.quests[id]) matched++;
      else if (omitted.has(id)) { matched++; filtered++; }
    }
    return {matched,unmatched:rows.size-matched,total:rows.size,filtered};
  }
  win.Quests = Object.freeze({events,rowsOf,stats});
})(window);
