// Achievements never change the real quest history. Only dated unlocks enter the timeline.
window.Awards=(()=>{
 const index=window.AwardIndex
 const done=(rows,id)=>!!rows.get(id)?.cleared
 function build(data,base,anniversary){
  const rows=Quests.rowsOf(data),medals=[],activities=[]
  const sources=new Map()
  for(const e of base){
   if(e.questId&&e.type!=='encounter')sources.set(e.questId,e.key)
   for(const q of e.details||[])sources.set(q.id,e.key)
  }
  const add=(key,title,description,group,earned,opts={})=>{
   const m={key,title,description,group,earned,...opts}
   if(!earned||!m.t)delete m.t
   medals.push(m)
  }
  // Multiple required clears use the latest recorded time. An alternative route
  // must be complete by itself. A missing date must never become an invented date.
  function clearedSet(ids){
   if(!ids.length||!ids.every(id=>done(rows,id)))return null
   if(ids.some(id=>!rows.get(id).completedAt))return {t:0}
   const id=ids.reduce((a,b)=>rows.get(a).completedAt>rows.get(b).completedAt?a:b)
   return {id,t:rows.get(id).completedAt,anchor:sources.get(id),origin:index.names[id]||Wars.quests[id]?.[1]}
  }
  const earliest=choices=>choices.filter(Boolean).sort((a,b)=>(a.t||Infinity)-(b.t||Infinity))[0]
  for(const rule of index.story){
   const hit=clearedSet([rule.id])
   add(rule.key,rule.title,rule.description,'剧情',!!hit,{...hit,gold:rule.gold,part:Wars.warNames[Wars.quests[rule.id][0]],origin:index.names[rule.id],
    basis:({story9:'档案不含对话选项。',story10:'档案不含对话选项。',story13:'按剧情纪念，无法核实当时的出战阵容。',story19:'以本章末尾记录近似定位。',story25:'无法核实当时的对话选项。'}[rule.key]||'')})
  }
  for(const b of index.beasts){
   const hit=earliest(b.ids.map(id=>clearedSet([id])))
   add(b.key,'Beast '+b.number+' · '+b.name,(b.key==='beast6s'?'击退':'击败')+b.name+'。','Beast',!!hit,
     {...hit,gold:true,number:b.number,basis:b.key==='beast6s'?'此战记录的是魔兽赫·真体，德拉科为助战。':'同一 Beast 的不同版本仅计一次。',origin:hit?.origin||index.names[b.ids[0]]})
  }
  for(const event of index.events){
   const choices=event.alternatives||[[]]
   const hit=earliest(choices.map(ids=>clearedSet([...event.ids,...ids])))
   if(hit)activities.push({...hit,event:event.id,name:event.name})
  }
  activities.sort((a,b)=>(a.t||Infinity)-(b.t||Infinity)||a.event-b.event)
  const dated=activities.every(a=>a.t)
  for(const n of [10,30,50,100]){
   const hit=dated?activities[n-1]:null
   add('events'+n,'通关 '+n+' 场活动','完成 '+n+' 场不同的原版活动。','活动',activities.length>=n,
    {t:hit?.t,anchor:hit?.anchor,origin:hit?.name,progress:activities.length+' / '+n,gold:n===100,
    basis:'按活动主剧情收尾关卡统计。上下篇合并，复刻与主线物语不计。'})
  }
  const grails=clearedSet(Wars.grails)
  add('grails','圣杯回收者','通关图鉴内所有标注圣杯奖励的主线关卡。','旅程',!!grails,
   {...grails,gold:true,progress:Wars.grails.filter(id=>done(rows,id)).length+' / '+Wars.grails.length})
  const bond=data.ces.filter(c=>c.kind==='bond').sort((a,b)=>a.t-b.t)
  for(const n of [1,100]){
   const hit=bond[n-1]
   add(n===1?'bond':'hundred',n===1?'羁绊的见证':'百份羁绊','收藏 '+n+' 种羁绊礼装。','旅程',!!hit,
    {t:hit?.t,cat:'ce',anchor:hit&&'bond-'+hit.id,origin:hit?.name,gold:n===100,progress:bond.length+' / '+n,basis:'按最早留存的礼装获得记录判定。'})
  }
  const hard=base.filter(e=>e.type==='challenge'&&e.details&&e.total>0&&e.cleared===e.total)
  const first=hard[0]
  add('hard','祭典的胜者','完成同一期活动的全部高难关卡。','活动',!!first,
    {t:first?.t,anchor:first?.key,origin:first?.title,basis:'按该组关卡的最后更新记录判定。'})
  const g=new Set(data.grand.map(x=>x.slot).filter(n=>n>=10001&&n<=10009)).size
  for(const [key,label,desc,value,target,known] of [
    ['firstGrand','冠位指定','至少一席冠位已有从者。',g,1,data.hasGrand],
    ['grand','冠位御主','七个基础职阶及两个额外职阶均有冠位。',g,9,data.hasGrand],
    ['login','千日之约','累计登录 1,000 天。',data.logins,1000,data.logins],
    ['login3','三千个清晨','累计登录 3,000 天。',data.logins,3000,data.logins]
  ])add(key,label,desc,'旅程',!!known&&value>=target,{progress:known?value+' / '+target:'记录不足',gold:key==='grand',
    basis:'快照仅提供当前状态，无法确定首次达成日期。'})
  const ten=anniversary(data.createdAt)
  add('ten','十年同行','迎来启程十周年。','旅程',ten<=data.at,{t:ten,anchor:'ten',cat:'all',gold:true,basis:'按启程日期计算。'})
  // Part I ends at Solomon §15, 回归. A challenge or a prior boss clear is insufficient.
  const ranked=done(rows,1000822)
  return {medals,activities,ranked}
 }
 function timeline(medals,base){
  const linked=new Map(),independent=[]
  const byKey=new Map(base.map(e=>[e.key,e]))
  for(const [i,m] of medals.entries()){
   if(!m.t||!m.earned)continue
   const parent=byKey.get(m.anchor)
   const item={key:'award:'+m.key,type:'achievement',title:m.title,sub:m.description,
    t:m.t,cat:parent?.cat||m.cat||'quest',medal:i,anchor:m.anchor,aliases:['成就',m.group,m.part,m.origin,m.gold?'金色':''].join(' ')}
   if(parent&&parent.t===item.t){
    if(!linked.has(parent.key))linked.set(parent.key,[])
    linked.get(parent.key).push(item)
   }else independent.push(item)
  }
  return base.flatMap(e=>[e,...(linked.get(e.key)||[])]).concat(independent).sort((a,b)=>a.t-b.t)
 }
 return {build,timeline}
})()
