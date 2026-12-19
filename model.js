// Declarative additions belong here. The view only deals in dates and typed events.
window.Journal=(()=>{
 const day=t=>new Date((+t+28800)*1000).toISOString().slice(0,10)
 const time=t=>new Date((+t+28800)*1000).toISOString().slice(11,19)
 const stamp=(d,h='00:00:00')=>Date.parse(d+'T'+h+'+08:00')/1000
 function anniversary(start,years=10) {
   const d=new Date((start+28800)*1000),m=d.getUTCMonth()
   d.setUTCFullYear(d.getUTCFullYear()+years)
   if(d.getUTCMonth()!==m)d.setUTCDate(0)
   return d.valueOf()/1000-28800
 }
 // Stars count from CN launch, clockwise from noon. A new account has one
 // active star even in its first year. Extend the ring past the first decade.
 const elapsedDays=(start,end=Date.now()/1000)=>Math.max(0,Math.floor((end+28800)/86400)-Math.floor((start+28800)/86400))
 function journey(createdAt,asOf=Date.now()/1000){
   const year=+day(createdAt).slice(0,4),first=Math.max(0,year-2016)
   let years=Math.max(0,+day(asOf).slice(0,4)-year)
   if(years && asOf<anniversary(createdAt,years))years--
   const lit=Math.max(1,years)
   return {year,years,days:elapsedDays(createdAt,asOf),first,lit,total:Math.max(10,first+lit)}
 }
 const categories={all:'全部',svt:'从者',ce:'概念礼装',quest:'关卡'}
 const types={achievement:'达成成就',meet:'初次相遇',crown:'冠位认定战',appointment:'戴冠纪念',encounter:'剧情初遇',storyCE:'主线通关礼装',memo:'纪念礼装',bond:'羁绊礼装',holiday:'初次共度',story:'主线剧情',side:'一次性自由关卡',event:'活动关卡',interlude:'幕间物语',strengthen:'强化关卡',challenge:'高难关卡',advanced:'进阶关卡',ten:'十周年'}
 const slots=['Saber','Archer','Lancer','Rider','Caster','Assassin','Berserker','EX1','EX2']
 const demo=()=>{
   const createdAt=stamp('2016-10-13','19:06:23'),ids=[800100,601100,100300,701100,300100,200100,100100,500100,101700]
   const servants=ids.map((id,i)=>({id,...Records.db.svt[id],t:createdAt+[21,551,1900,87000,172800,174000,350000,864000,52130000][i],lv:[80,45,80,70,70,80,100,70,90][i],grail:i===6?5:0}))
   const ces=[9302930,9302940,9300010].map((id,i)=>({id,t:stamp(i===2?'2019-03-15':'2019-09-03')+2400+i,...Records.db.ce[id]}))
   const quests=[[1000000,30],[1000001,120],[1000002,246],[1000003,410],[1000008,5700],[94000501,3900000],
     [94000502,3900200],[94000503,3900500],[1000011,5500000],[1000632,17320000],[1000822,39600000],[3000002,70100000],[3000008,70400000],[3000301,101000000],[4000529,307000000],
     [94145410,310000000]].map(([questId,delta])=>({questId,clearNum:1,challengeNum:1,updatedAt:createdAt+delta}))
   return {id:'demo',name:'藤丸立香',friendCode:'',lv:150,createdAt,at:stamp('2026-12-01'),logins:3124,servants,ces,quests,hasGrand:true,grand:[{id:100100,slot:10001,lv:100,grail:5}]}
 }
 const extraRules=[(d,p)=>Object.entries(p.dates||{}).flatMap(([id,t])=>{
   const s=d.servants.find(x=>x.id===+id)
   return s&&t>=s.t&&t<=d.at?[{t,cat:'svt',type:'appointment',id:s.id,title:'为'+s.name+'戴冠',key:'manual-'+id,sub:'自行记录的戴冠日期'}]:[]
 }),d=>{
   const t=anniversary(d.createdAt)
   return t<=d.at?[{cat:'all',t,key:'ten',type:'ten',title:'与你走过的十年',sub:'十周年纪念 · 重温此刻'}]:[]
 }]
 // §2.1 A section always sits under its chapter, including single quests,
 // search results, individual detail sheets and posters. Keep source names for runs.
 function chapterHeading(e){
   if(!['story','event','challenge','side'].includes(e.type)||e.grouped)return
   if(e.war===9999&&!e.campaign)return
   const chapter=Wars.warNames[e.campaign]||Wars.warNames[e.war]
   if(!chapter || chapter===e.title)return
   e.sectionTitle=e.title
   const prefix=e.type==='side'?'一次性自由关卡 · ':
     e.section&&!/^第\s*[一二三四五六七八九十百零〇\d０-９]+\s*[节幕话夜章]/.test(e.title)?'第 '+e.section+' 节　':''
   e.sub=prefix+e.sectionTitle
   e.title=chapter
 }
 // Derive the reward from a completed finale, even if the player has since
 // consumed the CE. Keep its real inventory timestamp separate from the quest.
 function withRewards(rows){
   const rewards=Wars.rewards||{}
   const attached=new Set(rows.filter(e=>e.type==='story'&&e.status==='cleared'&&rewards[e.questId])
      .map(e=>rewards[e.questId].id))
   return rows.flatMap(e=>{
     if(e.type==='memo'&&!e.group&&attached.has(+e.id))return []
     const card=e.type==='story'&&e.status==='cleared'&&rewards[e.questId]
     if(!card)return [e]
     const chapter=Wars.warNames[e.war]
     return [e,{type:'storyCE',cat:'ce',id:card.id,key:'memo-'+card.id,t:e.t,
       title:card.name,sub:chapter,chapter,war:e.war,anchor:e.key,finale:e.questId,
       aliases:'通关赠礼 '+card.name.normalize('NFKC')+' '+card.no+' '+e.title,
       source:'日期取自末关的最后更新时间，无法确定礼装的实际领取时间。'}]
   })
 }
 function build(d,p){
   const base=[...Records.events(d),...Quests.events(d),...extraRules.flatMap(fn=>fn(d,p))]
     .sort((a,b)=>a.t-b.t||(a.questId||0)-(b.questId||0)||(a.order||0)-(b.order||0)||a.key.localeCompare(b.key))
   const {medals,activities,ranked}=Awards.build(d,base,anniversary)
   const events=withRewards(Awards.timeline(medals,base))
   const years=new Map(),index=new Map(),roster=new Map(d.servants.map(s=>[s.id,s])),ces=new Map(d.ces.map(s=>[s.id,s]))
   // Keep the first encounter intact even for archived accounts with old rarity metadata.
   const paladinAt=events.find(e=>e.questId===4000529 && e.status==='cleared')?.t
   if(roster.has(800100))roster.set(800100,{...roster.get(800100),rarity:4})
   let lastQuest=null
   for(const [n,e] of events.entries()){
    chapterHeading(e)
    e.n=n;e.day=day(e.t);e.y=e.day.slice(0,4);index.set(e.key,e)
    // Record adjacency before filtering so hiding a different campaign cannot join two runs.
    if(e.questId && e.type!=='encounter'){e.previousQuest=lastQuest;lastQuest=e.n}
    if(!years.has(e.y))years.set(e.y,[])
    years.get(e.y).push(e)
   }
   const gifts=Records.gifts(d)
   // Pre-1.7 saves stored friendship ranks only on the servant rows.
   const known=Array.isArray(d.bond15)||d.servants.some(s=>s.bond>0)||d.id==='demo'
   const maxBond=known?[...new Set(d.bond15??d.servants.filter(s=>s.bond===15).map(s=>s.id))]
     .sort((a,b)=>(roster.get(a)?.t??Infinity)-(roster.get(b)?.t??Infinity)):null
   return {events,index,years,medals,activities,ranked,maxBond,gifts,roster,ces,paladinAt,hasPaladin:!!(paladinAt||d.paladin)}
 }
 function section(e){
   if(e.section)return e.section
   const text=(e.sectionTitle||e.title).match(/^第\s*([一二三四五六七八九十零〇\d]+)\s*节/)?.[1]
   if(!text)return 0
   if(/^\d+$/.test(text))return +text
   const num=c=>Math.max(0,'零一二三四五六七八九'.indexOf(c))
   const [ten,one]=text.split('十')
   return one===undefined?num(ten):(num(ten)||1)*10+num(one)
 }
 function runRange(rows){
   const a=rows[0],start=section(a),name=a.sectionTitle||a.title
   if(/^(序章|序幕)$/.test(name)&&rows.slice(1).every((e,i)=>section(e)===i+1))
     return name+'至第 '+(rows.length-1)+' 节'
   const range=start && rows.every((e,i)=>section(e)===start+i)
   return range?'第 '+start+'–'+(start+rows.length-1)+' 节':'连续 '+rows.length+' 关'
 }
 function runs(chronology,reverse=false){
   const items=[]
   const ordinary=e=>e.status==='cleared' && (e.type==='story'||e.type==='event') && (e.war!==9999||e.campaign)
   // A meeting occupies its actual place in the story. Filtering to story
   // quests alone still allows adjacent chapters to fold as usual.
   // Keep the unlock immediately below its trigger, also when browsing backwards.
   const visible=new Set(chronology.map(e=>e.key)),after=new Map()
   const rows=chronology.filter(e=>{
     if(!['achievement','storyCE'].includes(e.type)||!visible.has(e.anchor))return true
     if(!after.has(e.anchor))after.set(e.anchor,[])
     after.get(e.anchor).push(e)
     return false
   })
   function award(e){
     const cards=after.get(e.key)
     if(cards)items.push(...(reverse?cards.reverse():cards))
   }
   for(let i=0;i<rows.length;){
     const a=rows[i++]
     if(!ordinary(a)){items.push(a);award(a);continue}
     const part=[a]
     while(i<rows.length){
       const b=rows[i],last=part.at(-1)
       if(after.has(reverse?b.key:last.key)||!ordinary(b)||b.day!==a.day||b.war!==a.war||b.type!==a.type||b.campaign!==a.campaign||
          (reverse?last.previousQuest!==b.n:b.previousQuest!==last.n))break
       part.push(b);i++
     }
     if(part.length===1){items.push(a);award(a);continue}
     if(reverse)part.reverse()
     const first=part[0],end=part.at(-1)
     items.push({...first,run:part,
       sub:runRange(part)+'　'+(first.sectionTitle||first.title)+' → '+(end.sectionTitle||end.title)})
     award(end)
   }
   return dailySummaries(items,after,reverse)
 }
 // Fold each kind separately after filtering. Leave attempts and achievement
 // triggers in place. Chronological children retain their own keys and notes.
 function dailySummaries(items,after,reverse){
   const members=new Map()
   for(const e of items){
     if(!['interlude','strengthen'].includes(e.type)||e.status!=='cleared'||after.has(e.key))continue
     if(!members.has(e.type))members.set(e.type,[])
     members.get(e.type).push(e)
   }
   const result=[]
   for(const e of items){
     const batch=members.get(e.type)
     if(!batch||batch.length<2||e.status!=='cleared'||after.has(e.key)){result.push(e);continue}
     if(e!==batch[0])continue
     const run=reverse?[...batch].reverse():batch
     const owners=[...new Set(run.map(x=>x.owner).filter(Boolean))]
     const title='今日完成 '+run.length+' 个'+(e.type==='interlude'?'幕间':'强化任务')
     result.push({...run[0],daily:true,title,sub:'',owners,run})
   }
   return result
 }
 const inTab=(e,tab)=>tab==='all'||e.cat===tab||(tab==='quest'&&e.type==='storyCE')
 // A null set means unrestricted. Empty sets match nothing while the player
 // is building a selection. Share this predicate with the filter's live count.
 const searchText=new WeakMap()
 function matcher(j,{tab='all',kind,year,query=''}){
   const asSet=value=>Array.isArray(value)?new Set(value):value?new Set([value]):null
   const kinds=asSet(kind),years=asSet(year)
   // Keep the original single-kind API for chapter reports. In the picker
   // every chip has its own vote, including the chapter's reward.
   if(kind==='story')kinds.add('storyCE')
   const q=query.trim().toLowerCase()
   return e=>{
     if(!inTab(e,tab)||kinds&&!kinds.has(e.type)||years&&!years.has(e.y))return false
     if(!q)return true
     if(!searchText.has(e)){
       searchText.set(e,[e.title,e.sub,e.day,e.day.replaceAll('-','.'),e.chapter,e.aliases,types[e.type],
         Records.db.svt[e.owner]?.name,...(e.ids||[]).map(id=>(j.roster.get(id)||j.ces.get(id))?.name)].join(' ').toLowerCase())
     }
     return searchText.get(e).includes(q)
   }
 }
 // Compare calendar months, not elapsed days. Ties select the earlier
 // month regardless of display direction, including December / January.
 function nearestDate(groups,key){
   const month=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7))
   const target=month(key),day=Number(key.slice(8))
   let best,bestMonth=Infinity,delta=Infinity,dayDelta=Infinity
   for(const g of groups){
     if(g.type!=='day')continue
     if(g.k===key)return key
     const m=month(g.k),diff=Math.abs(m-target)
     // In the source month prefer a nearby day. For a neighbouring
     // month start with its first record in the current reading direction.
     const gap=m===target?Math.abs(Number(g.k.slice(8))-day):0
     if(diff<delta||diff===delta&&(m<bestMonth||m===bestMonth&&gap<dayDelta)){
       best=g.k;bestMonth=m;delta=diff;dayDelta=gap
     }
   }
   return best
 }
 function list(j,options){
   const {mode,reverse}=options,groups=[],matched=matcher(j,options)
   for(let [y,rows] of reverse?[...j.years].reverse():j.years){
    rows=rows.filter(matched)
    if(!rows.length)continue
    groups.push({type:'year',k:y,y,count:rows.length})
    if(mode){
     let current
     for(const e of reverse?rows.reverse():rows){
      if(current?.k!==e.day){current={type:'day',k:e.day,y,rows:[]};groups.push(current)}
      current.rows.push(e)
     }
    }
    groups.push({type:'review',k:y+'-end',y,rows})
   }
   for(const group of groups)if(group.type==='day')group.items=runs(group.rows,reverse)
   return groups
 }
 return {build,list,inTab,matcher,nearestDate,day,time,stamp,anniversary,journey,elapsedDays,types,slots,categories,extraRules,demo}
})()
