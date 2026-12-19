(()=>{
'use strict'
const $=s=>document.querySelector(s),{build,list,types,slots,categories,day,time,stamp,anniversary}=Journal
const stage=$('#stage'),sc=$('#scroll'),head=$('#head'),tl=$('#timeline'),bar=$('#bar'),rail=$('#rail'),sheet=$('#sheet'),paper=$('#paper'),tail=$('#tail'),desk=$('#desktop')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const divider='<div class="divider">'+icon('star')+'</div>'
const button=(act,text,id='',cls='action')=>'<button class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'">'+text+'</button>'
const link=(act,text,id)=>button(act,text,id,'link')
const minute=t=>time(t).slice(0,5)
const dot=t=>day(t).replaceAll('-','.'),dt=t=>dot(t)+'　'+minute(t)
const image=(src,alt='',cls='')=>src?'<img class="'+cls+'" loading="lazy" decoding="async" src="'+esc(src)+'" alt="'+esc(alt)+'">':''
const byId=(id)=>j.roster.get(+id)||Records.db.svt[id]||{name:'未知从者'}
const ceName=id=>Records.db.ce[id]?.name||'纪念礼装'
// BOX portraits use the actual servant class, including both Extra seats.
const crestClasses=new Set(['saber','archer','lancer','rider','caster','assassin','berserker','shielder','ruler','alterego','avenger','mooncancer','foreigner','pretender','unbeast'])
function grandFace(g,s,src){
 const cls=(s.cls||'').toLowerCase().replace(/\s/g,'')
 const crest=crestClasses.has(cls)?cls:'extra'
 const level=g.lv||'—'
 return '<span class="face crowned" role="img" aria-label="'+esc(s.name+'，'+(s.cls||'冠位')+'，等级 '+level+(g.grail?'，圣杯转临':''))+'">'+
   image(src,'','box-photo')+image('ui/grand-'+crest+'.png','','box-class')+
   '<b><span>Lv.</span>'+level+'</b>'+(g.grail?image('ui/grail.png','','cup'):'')+
   '<span class="box-stars">'+'★'.repeat(Math.min(5,s.rarity||0))+'</span><span class="box-band">Grand Servant</span></span>'
}
const portrait=(id,ce=false,grand=null,paladin=false)=>{
 let s=ce?Records.db.ce[id]:byId(id),src=paladin?'ui/paladin.png':ART[ce?'ce':'svt'][id]
 if(!src)return '<span class="book">'+icon(ce?'ce':'svt')+'</span>'
 if(grand)return grandFace(grand,s,src)
 const glow=!ce&&(paladin||s?.rarity===5)
 return '<span class="face'+(glow?' ssr':'')+'" data-tier="'+(s?.rarity<3?1:s?.rarity===3?2:3)+'">'+image(src,s?.name)+'</span>'
}
const companion=(id,t,kind='')=>{
 const s=j.roster.get(+id);if(!s||s.t>t)return '相遇日期尚待补全'
 const days=Math.floor((t-s.t)/86400)
 if(days)return '相伴 '+days.toLocaleString('zh-CN')+' 天'
 return '✦ '+(kind==='gift'?'才刚刚相遇，就已经为你准备好了心意。':kind==='crown'?'命运，似乎早已为你们做出了选择。':'初次见面，却仿佛已经相识了很久。')
}
const unfiltered=()=>({kind:null,year:null,query:''})
function blank(){return {tab:'all',...unfiltered(),mode:2,reverse:false,filters:new Map()}}
function profilePrefs(prefs){
 // Retain personal notes from the retired growth rows on the original quest.
 const notes={...prefs?.notes}
 for(const key of Object.keys(notes)){
   if(!/^mash:\d+$/.test(key))continue
   const dest=key.replace('mash:','quest:')
   notes[dest]=[notes[dest],notes[key]].filter(Boolean).join('\n\n')
   delete notes[key]
 }
 return {notes,dates:prefs?.dates||{}}
}
let d,j,p,accounts=[],state=blank(),groups=[],expanded=new Set(),toastHandle,activeDay=null
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toastHandle);toastHandle=setTimeout(()=>el.classList.remove('on'),3500)}
function modal(title,body,back=''){
 clearTimeout(toastHandle);$('#toast').classList.remove('on')
 paper.innerHTML='<div class="between sheetTitle">'+(back?button(back,'‹ 返回','','link'):'')+'<h2>'+esc(title)+'</h2><button aria-label="关闭" data-act="close">×</button></div><div class="inner">'+body+'</div>'
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function close(){if(sheet.open){ArchiveImport.clear();sheet.close()}}
sheet.addEventListener('close',()=>{if(!sheet.open)ArchiveImport.clear()})
window.addEventListener('pagehide',()=>{if($('#wechat-text')||$('.note-transfer textarea:not([hidden])'))close()})
const finished=m=>m.earned
const clsFor=n=>slots[(n%9+9)%9].toLowerCase()
function emblem(m,i){
 const cls=m.earned?' achieved'+(m.gold?' gilded':''):' locked'
 return '<span aria-hidden="true" class="emblem'+cls+'" style="--back:url(ui/badge-'+clsFor(i)+'.webp)">'+Insignia(m)+'</span>'
}
function badge(m,i){
 const caption=m.number?esc(m.title).replace(' · ','<br>'):esc(m.title)
 return button('medal',emblem(m,i)+'<span>'+caption+'</span>',i,'badge'+(m.earned?' lit':'')+(m.earned&&m.gold?' gilded':''))
}
function medalGroups(){
 return ['剧情','Beast','活动','旅程'].map(label=>{
   const subset=j.medals.filter(m=>m.group===label)
   return '<section class="award-group"><h3>'+label+'<small>'+subset.filter(finished).length+' / '+subset.length+'</small></h3>'+
     (label==='活动'?button('activities','已通关原版活动　'+j.activities.length+' / '+AwardIndex.events.length+' 场　›','','activity-link'):'')+
     '<div class="badges">'+subset.map(m=>badge(m,j.medals.indexOf(m))).join('')+'</div></section>'
 }).join('')
}
function activitiesView(){
 const completed=new Set(j.activities.map(x=>x.event))
 const remaining=AwardIndex.events.filter(e=>!completed.has(e.id))
 const other=remaining.length?'<details class="remaining-events"><summary>未确认通关　'+remaining.length+' 场</summary><p>当前档案缺少这些活动的完整末关通关记录。</p>'+remaining.map(e=>'<div>'+esc(e.name)+'</div>').join('')+'</details>':''
 modal('已通关原版活动','<div class="stamp">通关 '+j.activities.length+' 场　·　图鉴收录 '+AwardIndex.events.length+' 场</div><p>只统计已收录的国服首发剧情活动。上下篇需全部完成，复刻与主线物语不重复计入。</p>'+other+
   j.activities.map((a,i)=>{
    const ref=j.index.get(a.anchor)
    const line='<small>'+(i+1)+'</small><span>'+esc(a.name)+'<small>'+(a.t?dt(a.t):'时间未记录')+'</small></span>'
    return ref?button('event',line,ref.n,'listitem'):'<div class="listitem">'+line+'</div>'
   }).join(''))
}
function medalView(i){
 const m=j.medals[i],earned=m.earned,item=j.index.get('award:'+m.key),ref=j.index.get(m.anchor)
 const detail=[...new Set([m.part,m.origin].filter(Boolean))].map(esc).join(' · ')
 const basis=m.basis||(m.group==='Beast'?'按对应决战的通关记录判定。':'')
 const title=earned?(m.gold?'金色成就':'达成成就'):'尚未达成'
 modal(title,'<div class="lead award-detail">'+emblem(m,i)+'<h2>'+esc(m.title)+'</h2><p class="award-description">'+esc(m.description)+'</p>'+
  (m.progress?'<small>'+esc(m.progress)+'</small>':'')+
  (m.t?'<div class="stamp">'+dt(m.t)+'</div>':earned?'<small>达成时间未记录</small>':'')+'</div>'+
  (detail?'<p>'+detail+'</p>':'')+
  '<small class="help">'+esc(basis)+(m.t&&m.cat!=='ce'&&m.key!=='ten'?'按通关记录判定，时间取自关卡最后更新。':m.group==='剧情'&&!m.earned?'通关对应剧情后解锁。':'')+'</small>'+
  (m.key.startsWith('events')?button('activities','查看已通关活动　›'):'')+
  (ref&&ref.type!=='ten'?button('event','查看对应记录　›',ref.n):'')+
  (item?(p.notes[item.key]?'<blockquote>'+esc(p.notes[item.key])+'</blockquote>':'')+
    '<div class="row wrap">'+button('locate','定位这一天',item.n,'pill')+button('note',icon('pen')+(p.notes[item.key]?' 修改手记':' 写下手记'),item.n,'pill')+'</div>':''))
}
const count=(a,t)=>a.filter(e=>e.type===t).length
function header(){
 const code=d.friendCode.replace(/(\d{3})(?=\d)/g,'$1 '),demo=d.id==='demo'
 head.innerHTML='<div class="between"><div class="row">'+image('ui/mark.svg','迦勒底','logo')+'<div class="code">'+(demo?'示例档案':'<span>工号 </span><b class="secret">'+esc(code||'未记录')+'</b>')+'</div></div>'+button(demo?'import':'accounts',icon('switch')+(demo?'导入 JSON':'切换御主'),'',demo?'pill primary':'pill')+'</div>'+
 '<div class="identity"><div class="name"><div class="eyebrow">御主候补 No.48</div><div class="level">MASTER　─　Lv. '+d.lv+'</div><h1>'+esc(d.name)+'</h1></div>'+
 (j.ranked?'<div class="rank">'+image('ui/rank.svg','开位')+'<span>开位</span></div>':'')+'</div>'+
 '<div class="head-meta"><div class="meta">'+dot(d.createdAt)+' 启程<i class="sep"></i>累计登录 '+(d.logins||'—')+' 天</div>'+
 (showPack?button('cacheInfo',icon('savePack')+'<span>缓存</span>','','pill pack-pick'):'')+'</div>'
 updatePack()
}
function controls(){
 const filtered=state.kind||state.year||state.query
 stage.dataset.mode=state.mode
 bar.innerHTML='<nav class="tabs">'+Object.entries(categories).map(([k,v])=>button('tab',icon(k)+v,k,'tab'+(state.tab===k?' on':''))).join('')+'</nav>'+
 '<div class="between toolbar">'+link('filter',icon('filter')+(filtered?'已筛选':'筛选')+' ﹀')+
 '<div class="row">'+link('zoom',['年份','紧凑','标准','详细'][state.mode])+
 link('reverse',icon('sort')+(state.reverse?'从新到旧':'从旧到新'))+
 '<button class="link" data-act="menu" aria-label="更多">'+icon('more')+'</button></div></div>'
 desk.innerHTML='<small>CHALDEA　/　档案</small>'+[...j.years.keys()].map(y=>button('goYear',y,y,'')).join('')+'<section>'+['年份概览','紧凑日期','标准时间轴','详细回忆'].map((t,i)=>button('mode',t,i,state.mode===i?'on':'')).join('')+button('end','总结','','')+'</section>'
}
const occasionLabels={festival:'活动',xmas:'圣诞',newyear:'新年',heart:'情人节',rose:'白色情人节',summer:'夏日',pumpkin:'万圣节'}
const isActivity=e=>e.type==='event'||e.type==='challenge'&&!e.main&&(e.grouped||e.campaign||e.war>=500)
function eventIcon(e){
 const key=Occasions.icon(e)
 return '<span class="book occasion oc-'+key+'" role="img" aria-label="'+occasionLabels[key]+'">'+icon(key)+'</span>'
}
function art(e){
 return e.war<500&&(e.type==='story'||e.main)?ART.title?.[e.war]||ART.war?.[e.war]:''
}
const crest=e=>ChapterIcons.render(e,ART,image)
const questMark=e=>crest(e)||'<span class="book">'+icon(({challenge:'prize',advanced:'all'})[e.type]||'book')+'</span>'
const questLink=q=>button('event',questMark(q)+'<span>'+esc(q.title)+'<small>'+esc(q.sub)+'</small></span><span class="chev">›</span>',q.n,'listitem')
const rewardFace=e=>'<span class="face">'+image('ui/ce-'+e.id+'-face.webp',e.title)+'</span>'
const encounterIcon=()=>'<span class="book meeting">'+icon('encounter')+'</span>'
const illustration=e=>e.type==='encounter'?encounterIcon():isActivity(e)?eventIcon(e):image(art(e),'','ribbon')
const recordStamp=e=>e.inferred||e.type==='appointment'||e.type==='encounter'?dot(e.t):dt(e.t)
const blueName=label=>'<span class="person-name">'+esc(label)+'</span>'
const encounterTitle=e=>'与'+blueName(e.label)+'<span class="meeting-end">初次相遇</span>'
const meetingQuote=e=>'<blockquote class="dialogue">'+esc(e.quote)+'</blockquote>'
const challenge=e=>'<span class="sub">'+(e.cleared===e.total&&e.total?'<span class="gold">✦ '+(e.details?'全部高难关卡制霸':'挑战完成')+' ✦</span><br>':'')+'完成 '+e.cleared+' / '+e.total+'　累计挑战 '+e.attempts+' 次</span>'
const rankOf=e=>d.grand.find(g=>g.slot===e.slot||e.type==='appointment'&&e.id===g.id)
const memoPreview=id=>'ui/memo-'+id+'.webp'
const clothes=(e,preview=false)=>'<span class="illustrations">'+e.ids.map(id=>'<span>'+image(ART.large[id]?(preview?memoPreview(id):ART.large[id]):ART.ce[id],ceName(id))+'<small>'+esc(ceName(id).split(/[：:]/).pop())+'</small></span>').join('')+'</span>'
const starLine=s=>'<span class="sub">'+esc(s.cls)+'<span class="stars">'+'★'.repeat(s.rarity||0)+'</span></span>'
// §2.1 / §3.6 The count leads. Four portraits and an overflow count open one list.
function dayPortraits(ids){
 const visible=ids.slice(0,4),rest=ids.length-visible.length
 return '<span class="day-portraits">'+visible.map(id=>image(ART.svt[id],byId(id).name)).join('')+
   (rest?'<span aria-label="另有 '+rest+' 位从者">+'+rest+'</span>':'')+'</span>'
}
function entry(e){
 let tall=state.mode===3,hero='',detail='',name=esc(e.title),sub=esc(e.sub),when=e.inferred?'推算':e.type==='appointment'?'手记':minute(e.t)
 if(e.daily){
   tall=false
   detail=dayPortraits(e.owners)
 }else if(e.type==='achievement'){
   const m=j.medals[e.medal]
   hero=emblem(m,e.medal)
   name='<span class="award-kicker'+(m.gold?' gold':'')+'">获得成就</span><span class="award-name'+(m.gold?' gold':'')+'">'+name+'</span>'
   detail='<span class="sub award-caption">'+sub+'</span>'
 }else if(e.type==='meet'){
   const s=byId(e.id);hero=portrait(e.id);name=blueName(e.title);detail=starLine(s)
   if(tall)detail+='<span class="sub">'+sub+'</span>'
 }else if(e.type==='encounter'){
   name=encounterIcon()+encounterTitle(e)
   when='初遇'
   tall=false
   detail='<span class="sub">'+sub+'</span>'+(state.mode===3?'<span class="dialogue">'+esc(e.quote)+'</span>':'')
 }else if(e.type==='crown'||e.type==='appointment'){
   let g=rankOf(e)
   hero=g?portrait(g.id,false,g):e.id?portrait(e.id):'<span class="book">'+icon('prize')+'</span>'
   detail='<span class="sub">'+(g?'当前 · '+esc(byId(g.id).name)+'<br>'+companion(g.id,d.at,'crown'):sub)+'</span>'
 }else if(e.type==='holiday'){
   tall=true;name=icon(e.white?'rose':'heart')+' '+name
   detail='<span class="sub">'+sub+'</span><span class="matrix">'+e.ids.slice(0,10).map(id=>portrait(id)).join('')+'</span><span class="more">查看全部 '+e.ids.length+' 位　›</span>'
 }else if(e.group){
   tall=true;detail='<span class="sub">'+sub+'</span>'+clothes(e,true)+'<span class="more">'+esc(e.group)+'　›</span>'
 }else if(e.type==='storyCE'){
   const gift=Wars.rewards[e.finale]
   when='赠礼'
   hero=rewardFace(e)
   name='<span class="reward-caption">主线通关礼装</span>'+name
   detail='<span class="sub reward-preview">'+esc(gift.text.split(/\n\s*\n/)[0])+'</span>'
     +(state.tab==='ce'||state.kind?.includes('storyCE')?'<span class="sub">'+sub+'</span>':'')
 }else if(e.cat==='ce'){
   hero=portrait(e.id,true);detail='<span class="sub">'+sub+'</span>'
 }else if(isActivity(e)){
   name=eventIcon(e)+name;tall=false
   detail='<span class="sub">'+sub+'</span>'+(e.details?challenge(e):'')
 }else{
   const src=tall?art(e):''
   if(e.owner)hero=portrait(e.owner)
   else if(e.type!=='ten'){
     name=questMark(e)+name
     tall=false
   }
   else{tall=true;name=icon('all')+' '+name}
   detail='<span class="sub">'+sub+'</span>'+image(src,'','ribbon')
 }
 if(e.run){
   const end=minute(e.run.at(-1).t)
   if(when!==end)when+='<br>'+end
 }
 if(e.status==='attempted'&&!e.details)detail+='<span class="sub">留有挑战记录</span>'
 if(e.run){
   const total=e.run.filter(x=>p.notes[x.key]).length
   if(total)detail+='<span class="sub note">'+icon('pen')+' '+total+' 篇手记</span>'
 }else if(p.notes[e.key])detail+='<span class="sub note">'+icon('pen')+' '+esc(p.notes[e.key])+'</span>'
 return button(e.run?'run':'event','<span class="time">'+when+'</span>'+hero+'<span class="copy"><span class="title">'+name+'</span>'+detail+'</span><span class="chev">›</span>',e.n,'entry '+e.type+(e.run?' run':'')+(e.daily?' daily':'')+(tall&&!hero?' tall':'')+(e.white?' white':''))
}
function dayLimit(g){
 if(expanded.has(g.k))return g.items.length
 let limit=6
 while(limit<g.items.length&&['encounter','achievement','storyCE'].includes(g.items[limit].type))limit++
 return limit
}
function block(g){
 if(g.type==='year')return '<div class="year">'+button('goYear',g.y,g.y,'')+icon('star')+'<i></i><span>旅途第 '+(+g.y-Number(day(d.createdAt).slice(0,4))+1)+' 年 · '+g.count+' 条</span></div>'
 if(g.type==='review'){
  const n=count(g.rows,'meet'),k=g.rows.filter(e=>e.cat==='quest'&&!['encounter','achievement'].includes(e.type)).length
  return '<div class="review">'+button('review',icon('clock')+'　'+g.y+' 年度回顾　›'+(state.mode===0?'<small>相遇 '+n+' 位　关卡 '+k+' 条</small>':''),g.y,'')+'</div>'
 }
 const a=g.items,on=expanded.has(g.k),compact=state.mode===1&&!on,limit=dayLimit(g)
 const rows=compact?button('openDay','<span class="title">'+(isActivity(a[0])?eventIcon(a[0]):crest(a[0]))+(a[0].type==='achievement'?'获得成就 · ':'')+esc(a[0].title)+(a.length>1?' 等 '+a.length+' 条':'')+'</span><span class="chev">›</span>',g.k,'entry'):a.slice(0,limit).map(entry).join('')
 return '<div class="day"><span class="date">'+g.k.slice(5).replace('-','.')+'</span>'+TimelineImages.defer(rows)+(!compact&&(a.length>limit||on)?button('expand',on?'收起当日　⌃':'展开当日全部 '+a.length+' 条　⌄',g.k,'expand'):'')+'</div>'
}
function sinceMeeting(id,short=false){
 const met=j.roster.get(+id)?.t
 if(!met||met>Date.now()/1000)return short?'待补全':'相遇日期尚待补全'
 const days=Journal.elapsedDays(met)
 if(!days)return '今日相遇'
 return (short?'':'相识至今 ')+days+' 天'
}
function souvenir(x){
 return button('gift',portrait(x.id)+'<small data-since="'+x.id+'">'+sinceMeeting(x.id,true)+'</small>',x.ceId,'souvenir')
}
// Refresh a long-lived page after midnight, without rebuilding the scroll list.
function updateKeepsakes(){
 if(!j||document.hidden)return
 for(const el of tail.querySelectorAll('[data-since]'))el.textContent=sinceMeeting(el.dataset.since,true)
}
document.addEventListener('visibilitychange',updateKeepsakes)
function journeySummary(){
 const metric=(value,label)=>'<strong>'+value+'</strong><small>'+label+'</small>'
 const bond=metric(j.maxBond?.length??'—','羁绊 15')
 const stats='<div class="journey-stats"><div>'+metric(d.servants.length,'相遇从者')+'</div><div>'+metric(count(j.events,'bond'),'羁绊礼装')+'</div>'+
   (j.maxBond?.length?button('maxBond',bond,'','bond-stat'):'<div>'+bond+'</div>')+'</div>'
 if(!d.grand.length)return stats
 const portraits=d.grand.map(g=>button('grandOne',portrait(g.id,false,g),g.slot,'grand-seat')).join('')
 return stats+'<section class="grand-showcase">'+button('grand','<span>冠位展示　'+d.grand.length+' / 9　›</span>','','grand-heading')+
   '<div class="grand-roster">'+portraits+'</div></section>'
}
function maxBondList(){
 modal('羁绊 15','<div class="stamp">截至 '+dot(d.at)+'　·　'+j.maxBond.length+' 位</div>'+j.maxBond.map(id=>{
   const met=j.index.get('meet-'+id)
   const line=portrait(id)+'<span>'+blueName(byId(id).name)+'<small>'+sinceMeeting(id)+'</small></span>'
   return met?button('event',line,met.n,'listitem'):'<div class="listitem">'+line+'</div>'
 }).join(''))
}
// Activate badge textures only as the summary approaches the viewport.
const summaryArt=new IntersectionObserver(entries=>{
 if(entries.some(x=>x.isIntersecting)){
   tail.classList.add('nearby')
   summaryArt.disconnect()
 }
},{root:sc,rootMargin:'550px 0px'})
function footer(){
 const {medals,gifts}=j
 if(!tail.classList.contains('nearby'))summaryArt.observe(tail)
 const keeps=(a,w)=>!a.length?'':'<section class="kept"><h2>'+icon(w?'rose':'heart')+'　'+(w?'珍藏的回礼':'时至今日')+'</h2><p>'+(w?'这些从者为您准备的回礼，您也一直好好地珍藏着。':'您依然珍藏着这些从者赠予您的巧克力。')+'</p><h3 class="since-label">相识至今</h3><div class="matrix">'+a.slice(0,10).map(souvenir).join('')+'</div>'+link('gifts','查看全部 '+a.length+' 位　›',+w)+(w?'':'<p>那一定是令您难以忘怀的回忆吧。</p>')+'</section>'
 tail.innerHTML=divider+'<small>截至 '+dt(d.at)+' · 北京时间</small><h2>旅途的见证</h2>'+journeySummary()+
 keeps(gifts.chocolate,false)+keeps(gifts.white,true)+divider+
 '<h2>旅程成就</h2><p>'+medals.filter(finished).length+' / '+medals.length+'　已达成</p>'+medalGroups()+
 divider+button('exportChart',icon('all')+'　导出旅途星图','','action primary')+button('intro',icon('star')+'　重温启程星盘')+link('start','回到启程之日')
}

// Virtualize by day. Keep a measured anchor under the fingers on every scale change.
let heights=[],offsets=[],lo=-1,hi=-1,railY=0
function estimate(g){
 if(g.type==='year')return 70
 if(g.type==='review')return state.mode===0?98:84
 if(state.mode===1&&!expanded.has(g.k))return 45
 const rows=g.items,limit=dayLimit(g)
 return rows.slice(0,limit).reduce((sum,e)=>sum+(e.type==='holiday'?250:e.group?300:e.type==='achievement'?119:e.type==='storyCE'?118:e.run?104:state.mode===3?115:82),rows.length>limit||expanded.has(g.k)?38:0)
}
function indexHeights(){
 offsets=[0];for(const h of heights)offsets.push(offsets.at(-1)+h)
}
function groupAt(top){
 let a=0,b=groups.length-1
 while(a<b){let m=(a+b)>>1;if(offsets[m+1]<=top)a=m+1;else b=m}
 return a
}
const origin=()=>head.offsetHeight+bar.offsetHeight
function windowRows(force=false,center=null,ahead=0){
 if(!groups.length)return
 // While changing density, only build the visible screen and a small safety
 // margin. Resume normal overscan on the first scroll after the gesture.
 const zooming=pinch.active(),margin=zooming ? .16 : .6,pad=zooming?1:3
 const y=center??(sc.scrollTop-origin()),h=sc.clientHeight,near=groupAt(y+bar.offsetHeight)
 const a=groupAt(y-h*(ahead<0?2:margin)),b=groupAt(y+h*(ahead>0?3:1+margin))+1
 if(!force&&a>=lo&&b<=hi)return
 const begin=Math.max(0,a-pad),end=Math.min(b+pad,groups.length)
 focusFx.disconnect()
 const anchor=offsets[near],scrollBefore=sc.scrollTop
 // Reuse overlapping groups, including any focused or expanded row.
 if(force||begin>=hi||end<=lo){
   tl.innerHTML=groups.slice(begin,end).map((g,i)=>'<div data-group="'+(i+begin)+'">'+block(g)+'</div>').join('')
 }else{
   while(lo<begin){tl.firstChild.remove();lo++}
   while(hi>end){tl.lastChild.remove();hi--}
   while(lo>begin){--lo;tl.insertAdjacentHTML('afterbegin','<div data-group="'+lo+'">'+block(groups[lo])+'</div>')}
   while(hi<end){tl.insertAdjacentHTML('beforeend','<div data-group="'+hi+'">'+block(groups[hi])+'</div>');hi++}
 }
 lo=begin;hi=end
 // Uniform preview scale must never leak into the virtual height map.
 const live=tl.style.scale||changeFx?.playState==='running'||releaseFx?.playState==='running'
 const factor=live&&tl.offsetHeight?tl.getBoundingClientRect().height/tl.offsetHeight:1
 for(const el of tl.children)heights[+el.dataset.group]=el.getBoundingClientRect().height/(factor||1)
 indexHeights()
 $('#spacer').style.height=offsets[begin]+'px'
 $('#below').style.height=(offsets.at(-1)-offsets[end])+'px'
 // Removing off-screen rows can clamp scrollTop during measurement.
 // Restore the old anchor, including when the estimate happened to be exact.
 if(center===null&&scrollBefore>head.offsetHeight){
   const adjusted=scrollBefore+offsets[near]-anchor
   if(Math.abs(sc.scrollTop-adjusted)>.5)sc.scrollTop=adjusted
 }
 tl.querySelectorAll('.crown:not(.glitter)').forEach(el=>focusFx.observe(el))
 TimelineImages.rowsChanged()
}
const focusFx=new IntersectionObserver(changes=>{
 for(const {target,isIntersecting} of changes)if(isIntersecting){target.classList.add('glitter');focusFx.unobserve(target)}
},{root:sc})
let readingRoom=0
function setReadingRoom(size){
 if(readingRoom===size)return
 readingRoom=size
 sc.style.setProperty('--reading-room',size+'px')
}
function onScroll(){
 windowRows()
 TimelineImages.track()
 if(readingRoom&&sc.scrollTop+sc.clientHeight<=sc.scrollHeight-readingRoom)setReadingRoom(0)
 const y=sc.scrollTop, f=y/Math.max(1,sc.scrollHeight-sc.clientHeight),pos=groupAt(y-origin()+bar.offsetHeight+sc.clientHeight*.19)
 const g=groups[pos],atSummary=!tail.hidden&&y+bar.offsetHeight>=tail.offsetTop
 const label=atSummary?'总结':g?.k||''
 const tip=atSummary?'总结':g?.type==='day'?g.k.slice(0,7).replace('-','.'):g?.y||'暂无记录'
 railY=Math.max(0,(rail.clientHeight-50)*f)
 rail.firstElementChild.style.transform='translateY('+railY+'px)'
 if(rail.classList.contains('drag'))rail.lastElementChild.style.top=railY+'px'
 if(rail.lastElementChild.textContent!==tip){
   rail.lastElementChild.textContent=tip
   rail.setAttribute('aria-valuetext',tip)
 }
 rail.setAttribute('aria-valuenow',String(Math.round(f*100)))
 if(remember&&Math.abs(y-remember.y)>2)remember=null
 if(label!==activeDay){
   activeDay=label
   desk.querySelectorAll('[data-act="goYear"]').forEach(el=>el.classList.toggle('on',el.dataset.id===g?.y))
   // Reviews contain a whole year of rows. Never infer their ambience
   // (or the summary's) from a crown or seasonal event months earlier.
   Effects.theme(!atSummary&&g?.type==='day'?g.rows:null)
 }
}
let projection,layouts=new Map()
function redraw(spot=null,zoomOnly=false){
 setReadingRoom(0)
 activeDay=null
 if(zoomOnly){
   stage.dataset.mode=state.mode
   bar.querySelector('[data-act=zoom]').textContent=['年份','紧凑','标准','详细'][state.mode]
 }else{
   pinch.cancel();clearMotion();remember=null;layouts.clear()
   controls()
 }
 const signature=JSON.stringify([state.tab,state.kind,state.year,state.query,state.reverse])
 if(projection?.journal!==j||projection?.signature!==signature){
   // Collapsing to years is a view of exactly the same filtered records.
   const days=list(j,{...state,mode:2})
   projection={journal:j,signature,days,years:days.filter(g=>g.type!=='day')}
   layouts.clear()
 }
 groups=state.mode?projection.days:projection.years
 lo=hi=-1
 if(!layouts.has(state.mode))layouts.set(state.mode,groups.map(estimate))
 heights=layouts.get(state.mode)
 indexHeights()
 tail.hidden=!!(state.year||state.query||state.kind||state.tab!=='all')
 if(!groups.length){
   focusFx.disconnect()
   $('#spacer').style.height=$('#below').style.height='0px'
   tl.innerHTML='<div class="empty">这段时间没有匹配的记录。'+button('clear','清除筛选')+'</div>'
   TimelineImages.rowsChanged()
   sc.scrollTop=0
 }else if(spot?.tail&&!tail.hidden){
   windowRows(true,offsets.at(-1));sc.scrollTop=tail.offsetTop+spot.inside
 }else if(spot?.key)jump(spot)
 else{sc.scrollTop=0;windowRows(true)}
 onScroll()
}
function jump({key,offset=bar.offsetHeight+6,ratio=0,entry,part,reading,atStart}){
 if(reading){
   if(state.mode)key=Journal.nearestDate(groups,key)||key
   offset=bar.offsetHeight
 }
 let target=groups.findIndex(g=>g.k===key)
 if(target<0)target=groups.findIndex(g=>g.y===key.slice(0,4))
 if(target<0)target=groups.reduce((best,g,i)=>Math.abs(g.y-Number(key.slice(0,4)))<Math.abs(groups[best].y-Number(key.slice(0,4)))?i:best,0)
 if(atStart&&target<=(state.mode?1:0)){
   sc.scrollTop=0;windowRows(true);return
 }
 const height=heights[target],rough=offsets[target]+height*ratio-offset
 windowRows(true,rough)
 let within=heights[target]*ratio
 if(entry!==undefined&&state.mode>=2&&lo<=target&&target<hi){
   const row=tl.children[target-lo].querySelector('.entry[data-id="'+entry+'"]')
   if(row)within=row.offsetTop+row.offsetHeight*part
 }
 const dest=origin()+offsets[target]+within-offset
 // Near the last record the browser would clamp to the previous month.
 // Add exactly the missing room until scrolling back into the normal range.
 if(reading&&tail.hidden)setReadingRoom(Math.max(0,Math.ceil(dest+sc.clientHeight-sc.scrollHeight)))
 sc.scrollTop=dest
}
// Reuse the first pair's logical anchor through compact days and the year
// overview. The event's fractional position is more precise than a whole day.
function capture(offset=bar.offsetHeight+25){
 const y=sc.scrollTop+offset-origin()
 if(y<0||!groups.length)return null
 if(y>=offsets.at(-1)&&!tail.hidden)return {tail:true,inside:sc.scrollTop-tail.offsetTop}
 const i=groupAt(y),g=groups[i]
 const spot={key:g.k,offset,ratio:Math.min(1,(y-offsets[i])/Math.max(heights[i],1))}
 if(g.type==='day'&&i>=lo&&i<hi&&state.mode>=2){
   const node=tl.children[i-lo],dy=y-offsets[i]
   for(const row of node.querySelectorAll('.entry')){
     if(dy>=row.offsetTop&&dy<row.offsetTop+row.offsetHeight){
       spot.entry=row.dataset.id;spot.part=(dy-row.offsetTop)/row.offsetHeight;break
     }
   }
 }
 return spot
}
const meter=$('#scaleMeter')
let meterTimer,changeFx,releaseFx,remember=null
function hint(value,level,hold){
 clearTimeout(meterTimer)
 if(!meter.classList.contains('open'))meter.classList.add('open')
 const position=Math.min(3,Math.max(0,value))
 meter.style.setProperty('--step',position.toFixed(3))
 if(meter.dataset.level!==String(level)){
   meter.dataset.level=level
   for(let i=0;i<4;i++)meter.children[i].classList.toggle('on',i===level)
 }
 if(!hold)meterTimer=setTimeout(()=>meter.classList.remove('open'),650)
}
function clearMotion(){
 changeFx?.cancel();releaseFx?.cancel()
 changeFx=releaseFx=null
 tl.style.removeProperty('scale')
}
function originAt(x,y){
 tl.style.transformOrigin=x+'px '+(y+sc.scrollTop-tl.offsetTop)+'px'
}
function scale(mode,at,g){
 mode=Math.max(0,Math.min(mode,3))
 if(state.mode===mode)return
 const offset=at??sc.clientHeight*.45
 const current=g?g.spot:zoomSpot(offset)
 const dir=Math.sign(mode-state.mode)
 clearMotion()
 state.mode=mode
 if(expanded.size){expanded.clear();layouts.clear()}
 redraw(current,true)
 if(current)remember={spot:current,y:sc.scrollTop}
 if(!g)hint(mode,mode,false)
 if(!Effects.reduced()&&!current?.tail&&groups.length&&tl.animate){
   originAt(g?.x??sc.clientWidth/2,offset)
   changeFx=tl.animate([
     {transform:'scale('+(1-dir*.035)+')',opacity:.8},
     {transform:'scale('+(1+dir*.004)+')',opacity:1,offset:.72},
     {transform:'scale(1)',opacity:1}
   ],{duration:195,easing:'cubic-bezier(.22,.67,.26,1)'})
 }
}
function zoomSpot(offset){
 // Reopening the same year restores the day selected before folding it.
 if(remember&&Math.abs(sc.scrollTop-remember.y)<2&&Math.abs(remember.spot.offset-offset)<65)
   return {...remember.spot,offset}
 return capture(offset)
}
function goYear(y){
 if(!groups.some(g=>g.k===y)){state=blank();redraw()}
 if(!state.mode)state.mode=1
 redraw({key:y})
}
function toEnd(){
 if(tail.hidden){state=blank();redraw()}
 windowRows(true,offsets.at(-1))
 sc.scrollTop=tail.offsetTop-bar.offsetHeight
}
// Native scroll is already synchronized to painting. Large jumps must update
// before the next paint, without an additional animation frame of blank space.
sc.addEventListener('scroll',onScroll,{passive:true})
let lastW=sc.clientWidth
new ResizeObserver(()=>{if(j&&lastW!==sc.clientWidth){lastW=sc.clientWidth;redraw(capture())}}).observe(sc)
function slide(ev){
 const r=rail.getBoundingClientRect(),fraction=Math.min(1,Math.max(0,(ev.clientY-r.top-25)/(r.height-50)))
 // Render around the intended destination before committing the scroll.
 // The virtual spacers change height when newly visited days are measured.
 windowRows(false,fraction*(sc.scrollHeight-sc.clientHeight)-origin())
 sc.scrollTop=fraction*(sc.scrollHeight-sc.clientHeight)
 onScroll()
}
rail.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 e.preventDefault()
 rail.setPointerCapture(e.pointerId)
 rail.classList.add('drag');slide(e)
}
rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId))slide(e)}
rail.onlostpointercapture=e=>{if(e.target===rail){rail.classList.remove('drag');TimelineImages.resume()}}
rail.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();sc.scrollTop+=({ArrowUp:-1,ArrowDown:1,Home:-9999,End:9999})[e.key]*sc.clientHeight*.8}}
let mouse,skipClick=false,pressTimer,wheelTime=-Infinity
const pinch=TimelinePinch.attach(sc,{
 enabled:()=>!!j&&!sheet.open&&$('#show').hidden&&groups.length>0,
 level:()=>state.mode,
 start(g){
   clearTimeout(pressTimer);mouse=null;skipClick=true;clearMotion()
   g.spot=zoomSpot(g.y)
   g.reduced=Effects.reduced()
   hint(g.level,g.level,true)
 },
 move(g){
   if(g.level!==state.mode){
     if(g.spot)g.spot.offset=g.y
     scale(g.level,g.y,g)
   }
   hint(g.position,g.level,true)
   if(!g.reduced&&!g.spot?.tail){
     originAt(g.x,g.y)
     g.scale=1+(g.position-g.level)*.097
     tl.style.scale=String(g.scale)
   }
 },
 finish(g,cancelled){
   TimelineImages.resume()
   if(cancelled){
     clearMotion();meter.classList.remove('open');return
   }
   hint(state.mode,state.mode,false)
   if(g.scale&&g.scale!==1&&!g.reduced&&tl.animate){
     releaseFx=tl.animate([{scale:g.scale},{scale:1+(1-g.scale)*.06,offset:.77},{scale:1}],
       {duration:175,easing:'cubic-bezier(.22,.61,.36,1)'})
   }
   tl.style.removeProperty('scale')
 }
})
sc.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.altKey)return
 e.preventDefault()
 if(performance.now()-wheelTime>210){scale(state.mode+(e.deltaY<0?1:-1),e.clientY-sc.getBoundingClientRect().top);wheelTime=performance.now()}
},{passive:false})
sc.ondragstart=e=>e.preventDefault()
sc.onpointerdown=e=>{
 if(pinch.active())return
 skipClick=false;clearTimeout(pressTimer)
 const row=e.target.closest('[data-act=event]')
 if(row)pressTimer=setTimeout(()=>{skipClick=true;note(+row.dataset.id)},610)
 mouse={x:e.clientX,y:e.clientY,top:sc.scrollTop,drag:false}
}
sc.onpointermove=e=>{
 if(!mouse)return
 if(Math.hypot(mouse.y-e.clientY,mouse.x-e.clientX)>7){
  clearTimeout(pressTimer)
  if(e.pointerType==='mouse'&&e.buttons===1){
   sc.setPointerCapture(e.pointerId);skipClick=mouse.drag=true
   sc.scrollTop=mouse.top+mouse.y-e.clientY
  }
 }
}
sc.onpointercancel=sc.onpointerup=()=>{clearTimeout(pressTimer);mouse=null}
sc.addEventListener('click',e=>{if(skipClick){e.stopPropagation();e.preventDefault();skipClick=false}},true)
sc.oncontextmenu=e=>{if(e.target.closest('.entry'))e.preventDefault()}
window.addEventListener('keydown',e=>{
 if(sheet.open)return
 if(e.key==='Escape'){if(stage.classList.contains('shot'))shot(false);else skip();return}
 if(!$('#show').hidden)return
 if(!e.ctrlKey&&['-','=','+'].includes(e.key))scale(state.mode+(e.key==='-'?-1:1))
})


function review(y){
 const rows=j.years.get(y)||[],n=t=>count(rows,t)
 const campaigns=new Set()
 const highlights=rows.filter(e=>{
   if(e.type==='event'&&e.campaign&&!campaigns.has(e.campaign)){campaigns.add(e.campaign);return true}
   return e.type==='crown'||e.type==='encounter'||e.type==='achievement'||e.group||e.type==='challenge'&&e.grouped
 })
 modal(y+' 年度回顾','<div class="lead"><div class="numbers"><b>'+n('meet')+'<small>初次相遇</small></b><b>'+n('bond')+'<small>羁绊礼装</small></b><b>'+rows.filter(e=>e.cat==='quest'&&!['encounter','achievement'].includes(e.type)).length+'<small>关卡记录</small></b></div>'+
 '<p>这一年，我们一起度过了 '+new Set(rows.map(e=>e.day)).size+' 个有记录的日子。</p></div>'+
 '<div class="matrix">'+rows.filter(e=>e.type==='meet').map(e=>button('event',portrait(e.id),e.n,'')).join('')+'</div>'+divider+
 (highlights.length?highlights:rows.slice(0,5)).map(e=>button('event','<small>'+e.day.slice(5).replace('-','.')+'</small><span>'+esc(e.title)+'<small>'+esc(e.sub)+'</small></span>',e.n,'listitem')).join('')+
 button('goYear','回到这一年',y))
}
function gifts(white){
 let a=white?j.gifts.white:j.gifts.chocolate
 modal(white?'一直珍藏的回礼':'一直珍藏的巧克力','<p>截至 '+dot(d.at)+'，按最新快照中仍持有的最早一份统计。</p>'+
 a.map(x=>button('gift',portrait(x.id)+'<span>'+esc(byId(x.id).name)+'<small class="met-today">'+sinceMeeting(x.id)+'</small><small>'+dot(x.t)+'　已珍藏 '+Math.floor((d.at-x.t)/86400)+' 天</small></span>',x.ceId,'listitem')).join(''))
}
function grandCard(g){
 const i=g.slot-10001
 return '<div class="grandcard"><div class="backcard">'+image('ui/back-'+clsFor(i)+'.png',slots[i])+'</div><div>'+portrait(g.id,false,g)+'<small>'+slots[i]+'　·　当前冠位</small><h3>'+esc(byId(g.id).name)+'</h3><p>'+companion(g.id,d.at,'crown')+'</p></div></div>'
}
function grand(){
 modal('冠位展示','<p>相伴天数从最早留存的相遇记录算至 '+dot(d.at)+'。认定战日期只对应职阶。</p>'+
 (d.grand.length?d.grand.map(g=>button('grandOne',grandCard(g),g.slot,'grandline')).join(''):'<p>这份快照没有可展示的冠位资料。</p>'),'menu')
}
function grandOne(g){
 const meet=j.roster.get(g.id)?.t,when=p.dates[g.id]
 modal(slots[g.slot-10001]+'　冠位',grandCard(g)+
 '<p>首次在导入档案中见到这位冠位从者</p><small>'+dt(g.firstSeen||d.at)+'</small>'+
 '<label>自己记得的戴冠日期<input id="date" type="date" min="'+day(meet||d.createdAt)+'" max="'+day(d.at)+'" value="'+(when?day(when):'')+'"></label>'+
 '<small>手动添加的记录会在从者时间轴中标记为手记。清空日期后保存可移除。</small>'+button('setDate','保存日期',g.id),'grand')
}
function runView(n){
 const batch=groups.find(g=>g.k===j.events[n].day)?.items.find(x=>x.n===n)
 if(!batch?.run)return eventView(n)
 const entries=state.reverse?[...batch.run].reverse():batch.run
 const detail=entries.map(x=>{
   const who=batch.daily&&x.owner?byId(x.owner).name:''
   const heading=who?blueName(who)+'<small>'+esc(x.title)+'</small>':esc(x.sectionTitle?x.sub:x.title)
   return button('event',(who?portrait(x.owner):'')+'<span class="copy">'+heading+
    (p.notes[x.key]?'<small class="note">'+icon('pen')+' '+esc(p.notes[x.key])+'</small>':'')+'</span><small>'+minute(x.t)+'</small><span class="chev">›</span>',x.n,'listitem quest-step')
 }).join('')
 modal(batch.daily?types[batch.type]:'连续通关','<div class="stamp">'+dot(batch.t)+(batch.daily?'':'　·　'+entries.length+' 关')+'</div>'+illustration(batch)+'<h2>'+esc(batch.title)+'</h2>'+
   '<small>按关卡记录更新时间排列。轻触单关可查看详情或写手记。</small>'+detail)
}
function eventView(n){
 const e=j.events[n]
 if(e.type==='ten')return play('ten')
 if(e.type==='achievement')return medalView(e.medal)
 let hero='',content='',help=e.source||'',g=rankOf(e)
 if(e.type==='meet'){
  const s=byId(e.id),cg=d.grand.find(x=>x.id===e.id)
  hero='<div class="lead">'+portrait(e.id)+starLine(s)+'<h2>与'+blueName(e.title)+'初次相遇。</h2><p>'+companion(e.id,d.at)+'</p></div>'
  content='<p>Lv. '+(s.lv||'—')+(s.bond?'　羁绊 '+s.bond:'')+'</p>'+(cg?button('grandOne','查看当前冠位',cg.slot):'')
  if(e.id===800100&&j.hasPaladin){
   const unlocked=j.paladinAt&&j.index.get('quest:4000529')
   const outfit=portrait(800100,false,null,true)+'<span>已解锁圣骑士灵衣'+starLine({cls:'圣骑士',rarity:5})+
     '<small>'+(unlocked?dot(unlocked.t)+'　奏章Ⅳ · 尾声':'快照未包含解锁日期')+'</small></span>'
   content+=unlocked?button('event',outfit,unlocked.n,'listitem'):'<div class="listitem">'+outfit+'</div>'
  }
  const ce=d.ces.filter(x=>x.owner===e.id)
  for(const c of ce){
   let next=j.index.get('bond-'+c.id)
   if(next)content+=button('event',portrait(c.id,true)+'<span>'+esc(c.name)+'<small>'+esc(next.sub)+'</small></span>',next.n,'listitem')
   else if(c.kind==='gift')content+=button('gift',icon(c.white?'rose':'heart')+'　'+esc(c.name),c.id,'listitem')
  }
  help='最早留存的获得时间。若更早的卡片已经售出或被消耗，实际初遇可能更早。'
 }else if(e.type==='encounter'){
   const q=j.index.get('quest:'+e.questId)
   hero='<div class="lead">'+encounterIcon()+'<h2>'+encounterTitle(e)+'</h2></div>'+meetingQuote(e)
   help='按首次当面相遇的剧情定位。日期取自对应关卡的最后更新时间。'
   if(q)content=questLink(q)
 }else if(e.type==='holiday'){
   hero='<div class="lead holiday '+(e.white?'white':'')+'">'+icon(e.white?'rose':'heart')+'<h2>'+esc(e.title)+'</h2><p>'+esc(e.sub)+'</p></div>'
   help='以国服档期及最早相遇日期推算首次共度的节日。没有据此统计实际收送份数。'
   content=e.ids.map(id=>button('event',portrait(id)+'<span>'+esc(byId(id).name)+'<small>'+companion(id,e.dates[id],'gift')+'</small></span>',j.index.get('meet-'+id)?.n,'listitem')).join('')
 }else if(e.type==='storyCE'){
   const gift=Wars.rewards[e.finale],parent=j.index.get(e.anchor)
   hero='<article class="reward-page">'+image('ui/ce-'+gift.id+'-card.webp',gift.name,'reward-art')+
     '<small>No. '+gift.no+'　·　绘师　'+esc(gift.illustrator)+'</small><h2>'+esc(gift.name)+'</h2>'+
     '<div class="reward-lore">'+esc(gift.text)+'</div></article>'
   if(parent)content=questLink(parent)
 }else if(e.cat==='ce'){
   if(e.group)hero='<h2>'+esc(e.title)+'</h2><p>'+e.sub+'</p>'+clothes(e)
   else hero='<div class="lead">'+image(ART.large[e.id]||ART.ce[e.id],e.title,'cehero')+'<h2>'+esc(e.title)+'</h2><p>'+esc(e.sub)+'</p></div>'
   for(const id of e.ids||[e.id])content+='<p>'+esc(ceName(id))+'<small>'+dt(j.ces.get(id).t)+'</small></p>'
   if(e.owner&&j.index.has('meet-'+e.owner))content+=button('event',portrait(e.owner)+'<span>'+dot(byId(e.owner).t)+'　初次相遇<br>'+esc(byId(e.owner).name)+'</span>',j.index.get('meet-'+e.owner).n,'listitem')
   help='根据持有栏与第二保管室的最早留存记录。'
 }else{
   hero=illustration(e)+'<h2>'+esc(e.title)+'</h2><p>'+esc(e.sub)+'</p>'
   if(e.type==='crown'||e.type==='appointment'){
    if(g)content+=button('grandOne',grandCard(g),g.slot,'grandline')
    help=e.type==='crown'?'此处展示快照中的当前冠位人选。认定战记录的更新时间无法证明个人戴冠日期。':'由御主手动补录。'
   }else{
    help='关卡最后更新时间，无法据此确认首次通关时刻。'
    if(e.questId===93000009)content+='<p>冬木第 8 节通关后开放。完成此关可解锁未确认坐标 X－G 的「熊熊燃烧的森林」。</p>'
   }
   if(e.type==='challenge')content+=challenge(e)
   else if(e.attempts)content+='<p>挑战 '+e.attempts+' 次　'+(e.status==='cleared'?'已通关':'留有挑战记录')+'</p>'
   if(e.details)content+=e.details.map(x=>'<div class="listitem"><span class="gold">'+(x.cleared?'✦':'◇')+'</span><div>'+esc(x.title)+'<small>'+(!x.t?'暂无记录':dt(x.t)+'　'+x.attempts+' 次')+'</small></div></div>').join('')
 }
 modal(types[e.type]||'旅途记录','<div class="stamp">'+recordStamp(e)+'</div>'+hero+'<small class="help">'+esc(help)+'</small>'+
 (p.notes[e.key]?'<blockquote>'+esc(p.notes[e.key])+'</blockquote>':'')+
 '<div class="row wrap">'+button('note',icon('pen')+(p.notes[e.key]?'修改手记':'写下手记'),n,'pill')+button('locate','定位这一天',n,'pill')+button('poster','纪念卡',n,'pill')+'</div>'+content)
}
function note(n){
 const e=j.events[n]
 modal('私人手记','<small>'+dot(e.t)+'</small><h3>'+esc(e.title)+'</h3>'+(e.sectionTitle?'<small>'+esc(e.sub)+'</small>':'')+'<textarea maxlength="1600" rows="6" placeholder="那天，你还记得什么？">'+esc(p.notes[e.key]||'')+'</textarea><small>仅存于当前浏览器，清空后保存可删除。</small>'+button('saveNote','保存手记',n))
 $('textarea').focus()
}
// Persist the topmost visible day rather than the centre of the viewport or
// the scroll thumb. The two ranges can span different years on sparse tabs.
function readingSpot(){
 if(!groups.length)return state.lastReading
 const atStart=sc.scrollTop<1
 const top=bar.getBoundingClientRect().bottom,bottom=sc.getBoundingClientRect().bottom
 const wanted=state.mode?'day':'year'
 for(const row of tl.children){
   const g=groups[+row.dataset.group]
   if(!g||state.mode&&g.type!=='day')continue
   const box=row.getBoundingClientRect()
   if(box.bottom<=top+1)continue
   if(box.top>=bottom)break
   return {key:state.mode?g.k:g.y,reading:true,atStart}
 }
 // In the summary or an annual divider, fall back to the last day read.
 for(let i=groupAt(sc.scrollTop+bar.offsetHeight-origin());i>=0;i--){
   if(groups[i].type===wanted)return {key:groups[i].k,reading:true}
 }
 return null
}
function changeView(fields){
 const spot=readingSpot()
 Object.assign(state,fields)
 state.lastReading=spot
 expanded.clear()
 redraw(spot)
}
function switchTab(tab){
 if(tab===state.tab)return
 const {kind,year,query}=state
 state.filters.set(state.tab,{kind,year,query})
 changeView({tab,...(state.filters.get(tab)||unfiltered())})
}
function filter(){
 TimelineFilters.open(j,state,modal,fields=>{close();changeView(fields)})
}
const showPack=location.protocol.startsWith('http')
function cacheInfo(from){
 modal('缓存',
  '<section class="pack-info"><p>网络较慢或不稳定时，可以提前把全部图片保存到当前浏览器。如果图片能稳定显示，可以跳过这一步。</p>'+
  '<div class="pack-box"><div class="between"><strong id="pack-state" role="status"></strong><b id="pack-percent"></b></div>'+
  '<progress id="pack-meter" aria-label="图片缓存进度"></progress><div class="between"><span id="pack-count"></span><span id="pack-size"></span></div></div>'+
  '<p id="pack-tip"></p><div id="pack-actions" class="pack-options">'+
  button('download','开始缓存','','action primary')+
  button('askDeletePack',icon('packTrash')+'删除全部缓存','','action pack-remove')+'</div>'+
  '<section class="pack-confirm" aria-labelledby="pack-question" hidden><h3 id="pack-question">删除全部缓存？</h3>'+
  '<p>这会停止缓存并删除当前浏览器里所有御主共用的离线图片。御主档案、手记和设置都会保留。下次浏览时，图片会按需重新加载。</p>'+
  '<div class="pack-options">'+button('keepPack','保留缓存')+button('deletePack','确认删除','','action pack-delete')+'</div></section></section>',from)
 updatePack()
 Offline.refresh()
}
function confirmPack(show){
 const pane=paper.querySelector('.pack-info')
 if(!pane)return
 pane.querySelector('.pack-confirm').hidden=!show
 $('#pack-actions').hidden=show
 const target=pane.querySelector(show?'[data-act=keepPack]':'[data-act=askDeletePack]')
 target.focus()
}
async function clearPack(){
 const pane=paper.querySelector('.pack-info')
 if(!pane||pane.querySelector('.pack-confirm').hidden)return
 confirmPack(false)
 await Offline.clear()
 const s=Offline.snapshot()
 if(pane.isConnected&&!s.error&&s.ready&&!s.count){
   pane.dataset.cleared='true'
   updatePack()
 }
}
function packMessage(s,complete,cleared){
 if(!s.supported)return ['当前浏览器不支持离线缓存','请用手机自带浏览器打开同一个网址再试。换浏览器后需要重新导入档案。']
 if(s.clearing)return ['正在删除缓存','只清理图片，御主档案、手记和设置都会保留。']
 if(s.cancelling)return ['正在取消缓存','正在停止下载，已经保存的图片会保留。']
 if(s.busy)return [s.total&&s.count<s.total?'正在缓存图片':'正在核对缓存','可以关掉此窗口继续浏览。点「取消缓存」只会停止下载，已缓存的图片会保留。']
 if(s.error||s.failed)return ['缓存未完成',(s.error||'部分图片未缓存')+'。'+(s.total>s.count?'还差 '+(s.total-s.count)+' 项，已保存的图片会保留。':'')]
 if(!s.ready)return ['正在检查缓存','正在读取本机已缓存的图片数量。']
 if(complete)return ['全部图片已缓存','现在断网也能查看图片。删除图片缓存不会影响御主档案和手记。']
 if(s.cancelled)return ['已取消缓存','已缓存的图片会保留。再次点「开始缓存」时，只下载缺少的图片。']
 if(cleared)return ['已删除全部缓存','御主档案和手记已保留。继续浏览时，图片会按需重新加载。']
 return [s.count?'已缓存部分图片':'图片缓存','建议连接 Wi-Fi 后开始。优先缓存从者头像，只下载缺少的图片。']
}
function updatePack(){
 if(!showPack)return
 const s=Offline.snapshot()
 const {ready,supported,count,total,bytes,busy,cancelling,clearing,error,failed}=s
 const changing=cancelling||clearing
 const complete=ready&&total>0&&count===total&&!busy&&!changing&&!error&&!failed
 const percent=total?Math.min(complete?100:99.9,Math.floor(count/total*1000)/10):0
 const pick=head.querySelector('.pack-pick')
 if(pick){
   if(pick.classList.contains('saved')!==complete){
     pick.classList.toggle('saved',complete)
     pick.innerHTML=icon(complete?'packReady':'savePack')+'<span>缓存</span>'
   }
   pick.classList.toggle('loading',busy&&!changing)
   pick.style.setProperty('--progress',String(percent/100))
 }
 if(!sheet.open)return
 if($('#status'))$('#status').textContent=Offline.status()
 const pane=paper.querySelector('.pack-info')
 if(!pane)return
 if(busy||count)delete pane.dataset.cleared
 const meter=$('#pack-meter'),start=pane.querySelector('[data-act=download]')
 const hint=$('#pack-tip'),status=$('#pack-state')
 const [title,tip]=packMessage(s,complete,pane.dataset.cleared)
 if(status.textContent!==title)status.textContent=title
 if(hint.textContent!==tip)hint.textContent=tip
 pane.classList.toggle('done',complete)
 $('#pack-percent').textContent=total?percent+'%':''
 meter.hidden=!supported
 if(total){meter.max=total;meter.value=count}else meter.removeAttribute('value')
 $('#pack-count').textContent=total?count.toLocaleString('zh-CN')+' / '+total.toLocaleString('zh-CN')+' 项':''
 $('#pack-size').textContent=bytes?'全部约 '+Math.ceil(bytes/1048576)+' MiB':''
 const action=busy?'取消缓存':!ready&&error?'重新检查':'开始缓存'
 if(start.textContent!==action)start.textContent=action
 start.disabled=!supported||changing||complete||(!busy&&!ready&&!error)
 const locked=!supported||changing||(!busy&&(!ready||!count))
 pane.querySelector('[data-act=askDeletePack]').disabled=locked
 pane.querySelector('[data-act=deletePack]').disabled=locked
}
function menu(){
 const stats=Quests.stats(d)
 modal('档案管理','<div class="grid">'+[['accounts','切换御主'],['grand','冠位展示'],['zoom','浏览与缩放'],['notes','私人手记'],['shot','截图模式'],['end','总结与成就'],['intro','启程星盘'],['exportChart','导出旅途星图']].map(([a,t])=>button(a,t)).join('')+'</div>'+
 '<label class="row"><input type="checkbox" id="still" '+(Effects.reduced()?'checked':'')+'>减少动态效果</label>'+
 '<label class="row"><input type="checkbox" id="opening" '+(Vault.get('opening',true)?'checked':'')+'>启动和切换御主时显示星盘</label>'+
 '<h3>离线资源</h3><p id="status">'+esc(window.Offline?.status()||'本地文件')+'</p>'+ (showPack?button('cacheInfo','缓存','menu'):'')+
 '<h3>档案说明</h3><p>JSON 在本机解析，工号、原文件和手记不上传。在线加载图片时，托管服务可看到请求的素材路径。请保留原始 JSON，清理浏览器数据会删除本地档案和手记。</p><p>时间均为北京时间。关卡匹配 '+stats.matched+' / '+stats.total+'，默认略去普通周回与日常；未知编号 '+stats.unmatched+' 个。成就按可核实的记录计算。</p>'+
 '<small>非官方个人纪念档案，仅供交流学习。图鉴与素材参考 Atlas Academy、Mooncell、Chaldea，相关权利归原权利人所有。</small>')
 $('#still').onchange=e=>{Vault.set('still',e.target.checked);Effects.setStill(e.target.checked)}
 $('#opening').onchange=e=>Vault.set('opening',e.target.checked)
}
window.addEventListener('offlinechange',updatePack)
function accountView(){
 modal('御主档案',accounts.map(({data:x})=>'<div class="between">'+button('choose','<div>'+esc(x.name)+'<small>Lv. '+x.lv+' · '+dot(x.at)+'</small></div>'+(x.id===d.id?'✦':''),x.id,'listitem')+link('forget','移除',x.id)+'</div>').join('')+
 button('import',icon('switch')+(ArchiveImport.wechat?' 从微信导入 JSON':' 导入一份或多份 JSON'),'','action primary')+
 noteTools('accounts')+
 '<p>可继续导入同一账号的快照，合并更早的相遇时间，并保留最新的持有状态。切换御主不会混合记录。</p>'+
 '<small>原始 JSON 仅在本机解析，不会上传或存入档案。'+(Vault.persistent()?'档案保存在当前浏览器。':'浏览器存储不可用，本次仅临时显示。')+'</small>')
}
function zoomView(){
 modal('浏览与缩放','<p>单指上下滑动。双指张开看细节，捏合看年份。手指不离屏也能反复切换，缩放时以两指之间的记录为中心。电脑上拖动画面或滚动，按住 Ctrl 或 Alt 再滚动可缩放。右侧蓝色滑块可快速跨年。</p>'+
 '<div class="grid">'+['年份概览','紧凑日期','标准时间轴','详细回忆'].map((s,i)=>button('mode',s,i,'action'+(i===state.mode?' primary':''))).join('')+'</div>'+
 '<h3>跳至年份</h3><div class="grid years">'+[...j.years.keys()].map(y=>button('goYear',y,y)).join('')+'</div>')
}


function useAccount(a){
 d=a.data;p=a.prefs=profilePrefs(a.prefs);j=build(d,p);state=blank();expanded.clear()
 if(d.id!=='demo')Vault.set('active',d.id)
 header();footer();redraw();scheduleAnniversary()
}
async function persist(){
 if(d.id==='demo')return true
 try{await Vault.save({data:d,id:d.id,prefs:p});return Vault.persistent()}
 catch{modal('浏览器空间不足','<p>这次变动暂时只在当前页面有效，请保留原始 JSON。</p>');return false}
}
let importing=false
async function importFiles(files){
 if(importing||!files.length)return
 importing=true
 const problems=[];let latest
 try{
  for(const [i,file] of [...files].entries()){
   toast('正在本机整理 '+(i+1)+' / '+files.length+' …')
   try{
    const raw=await ArchiveImport.read(file)
    let json
    try{json=JSON.parse(raw.replace(/^\uFEFF/,''))}
    catch{throw Error('无法解析 JSON，请检查文件是否完整。')}
    if(json?.type===NoteBackup.type){
      if(files.length!==1)throw Error('请切换到对应的御主，再单独导入笔记备份。')
      NoteBackup.restore(noteContext('import'),json)
      return
    }
    const parsed=Records.read(json),last=accounts.find(a=>a.id===parsed.id)
    const a={id:parsed.id,data:Records.merge(last?.data,parsed),prefs:profilePrefs(last?.prefs)}
    await Vault.save(a)
    accounts=accounts.filter(m=>m.id!==a.id);accounts.push(a);latest=a
   }catch(err){problems.push((file.name||'粘贴的 JSON')+'　'+(err.name==='QuotaExceededError'?'设备空间不足':err.message))}
  }
  if(latest){
   close();useAccount(latest)
   toast(Vault.persistent()?'已整理 '+j.events.length+' 条旅途记录':'浏览器禁止存储，仅本次会话可用')
  }
  if(problems.length)modal('有档案未能导入','<p>'+problems.map(esc).join('</p><p>')+'</p>'+button('import','重新选择'))
  else if(latest)welcome()
 }finally{$('#file').value='';importing=false}
}
$('#file').onchange=e=>importFiles(e.target.files)
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();importFiles(e.dataTransfer.files)}
function noteTools(from){
 const count=Object.keys(p.notes).length
 return '<div class="note-tools"><div class="between"><span>'+icon('pen')+' 御主笔记</span><small>'+
   esc(d.id==='demo'?'示例档案':d.name)+' · '+count+' 篇</small></div><div class="grid">'+
   button('importNotes','导入御主笔记',from)+
   '<button class="action" data-act="exportNotes" data-id="'+from+'"'+(count?'':' disabled')+'>导出御主笔记</button></div></div>'
}
function noteContext(back){
 const current=p,id=d.id
 const normalize=notes=>profilePrefs({notes}).notes
 return {id,name:d.name,local:p.notes,index:j.index,normalize,modal,back,
   async commit(merged){
     if(current!==p)throw Error('御主已切换，请重新选择备份。')
     const before=current.notes
     if(id!=='demo')await Vault.updateNotes(id,stored=>{
       const saved=normalize(stored)
       if(Object.keys(saved).length!==Object.keys(before).length||
          Object.keys(saved).some(k=>saved[k]!==before[k]))
         throw Error('本机笔记已有变动，请刷新后重新核对备份。')
       return merged
     })
     current.notes=merged
     if(current===p)redraw(capture())
     return id!=='demo'&&Vault.persistent()
   }
 }
}
function notes(){
 const a=j.events.filter(e=>p.notes[e.key])
 const pending=Object.entries(p.notes).filter(([key])=>!j.index.has(key))
 const list=a.map(e=>button('event','<span>'+dot(e.t)+'　'+esc(e.title)+(e.sectionTitle?'<small>'+esc(e.sub)+'</small>':'')+'<small>'+esc(p.notes[e.key])+'</small></span>',e.n,'listitem')).join('')
 const other=pending.length?'<h3>暂未匹配的笔记</h3><small>补全对应的时间轴记录后，笔记会自动归位。</small>'+
   pending.map(([,note])=>'<blockquote>'+esc(note)+'</blockquote>').join(''):''
 modal('私人手记',noteTools('notes')+(list+other||'<p>长按时间轴记录，或在详情中点「写下手记」。</p>'),'menu')
}
function shot(on){
 close();stage.classList.toggle('shot',on);$('#exitShot').hidden=!on
 if(on)toast('已隐藏御主名、工号和手记，轻触退出')
}
function poster(n){
 const e=j.events[n]
 // No card contains the account number, the account name or a note.
 modal('纪念卡','<article class="poster">'+image('ui/mark.svg','迦勒底','logo')+'<small>CHALDEA　 /　 MEMORY</small><div class="stamp">'+recordStamp(e)+'</div>'+
 (e.type==='meet'?portrait(e.id):e.group?clothes(e):e.type==='holiday'?'<div class="matrix">'+e.ids.slice(0,10).map(id=>portrait(id)).join('')+'</div>':e.type==='crown'&&rankOf(e)?grandCard(rankOf(e)):e.type==='storyCE'?rewardFace(e):e.cat==='ce'?portrait(e.id,true):illustration(e))+
 '<h2>'+(e.type==='encounter'?encounterTitle(e):e.type==='meet'?blueName(e.title):esc(e.title))+'</h2><p>'+esc(e.sub)+'</p>'+(e.type==='encounter'?meetingQuote(e):'')+divider+
 '<small>'+esc(e.source||(e.inferred?'相遇后的第一个节日 · 推算':e.cat==='quest'||e.type==='crown'?'关卡记录更新':'迦勒底纪念档案'))+'</small></article><p>可截屏留存。卡片不含工号、御主名与私人手记。</p>')
}
// Keep the milestone alarm only for a live crossing. An older account
// gets the current-year opening once, with no second modal on dismissal.
let tenTimer
function scheduleAnniversary(){
 clearTimeout(tenTimer)
 if(d.id==='demo')return
 const at=anniversary(d.createdAt)
 if(Date.now()>=at*1000)return
 const check=()=>{
   const left=at*1000-Date.now()
   if(left>0)tenTimer=setTimeout(check,Math.min(2147400000,left))
   else if(sheet.open||!$('#show').hidden||document.hidden)tenTimer=setTimeout(check,2000)
   else if(!Effects.reduced())play('ten')
 }
 check()
}
function welcome(){
 if(Vault.get('opening',true))play('welcome')
}
function play(kind){
 close()
 Cinema.play(kind,d)
}
function skip(){Cinema.skip()}
async function act(a,id){
 const n=+id
 switch(a){
 case 'close':close();break
 case 'tab':close();switchTab(id);break
 case 'filter':filter();break
 case 'clear':close();changeView(unfiltered());break
 case 'reverse':state.reverse=!state.reverse;redraw();break
 case 'goYear':close();goYear(id);break
 case 'start':close();state=blank();redraw();break
 case 'end':close();toEnd();break
 case 'zoom':zoomView();break
 case 'mode':close();scale(n);break
 case 'openDay':close();state.mode=2;expanded.add(id);redraw({key:id});break
 case 'expand':expanded.has(id)?expanded.delete(id):expanded.add(id);redraw({key:id});break
 case 'review':review(id);break
 case 'menu':menu();break
 case 'accounts':accountView();break
 case 'choose':close();useAccount(accounts.find(x=>x.id===id));welcome();break
 case 'forget':modal('移除本地档案','<p>移除 '+esc(accounts.find(x=>x.id===id).data.name)+' 的浏览器档案及私人手记？原始文件将保留。</p>'+button('remove','确认移除',id)+button('accounts','取消'));break
 case 'remove':
   await Vault.remove(id);accounts=accounts.filter(x=>x.id!==id)
   if(id===d.id)useAccount(accounts[0]||demoMaster())
   accountView();break
 case 'import':ArchiveImport.open(modal,importFiles,noteTools('import'));break
 case 'exportNotes':await NoteBackup.download(noteContext(id));break
 case 'importNotes':NoteBackup.restore(noteContext(id));break
 case 'intro':play('replay');break
 case 'exportChart':JourneyExport.open(d,j,modal);break
 case 'shot':shot(true);break
 case 'shotExit':shot(false);break
 case 'cacheInfo':cacheInfo(id);break
 case 'download':{
   const s=Offline.snapshot()
   if(s.busy)await Offline.cancel()
   else if(s.ready)await Offline.download()
   else await Offline.refresh()
   break
 }
 case 'askDeletePack':confirmPack(true);break
 case 'keepPack':confirmPack(false);break
 case 'deletePack':await clearPack();break
 case 'medal':medalView(n);break
 case 'activities':activitiesView();break
 case 'grand':grand();break
 case 'maxBond':maxBondList();break
 case 'grandOne':grandOne(d.grand.find(x=>x.slot===n));break
 case 'setDate':{
  const el=$('#date');if(!el.reportValidity())break
  if(el.value)p.dates[id]=Math.max(stamp(el.value),byId(n).t||d.createdAt)
  else delete p.dates[id]
  j=build(d,p);close();redraw(capture());await persist();break
 }
 case 'gifts':gifts(n);break
 case 'gift':{
   const c=j.ces.get(n)
   modal(c.white?'回礼':'巧克力','<div class="lead">'+portrait(c.owner)+'<h2>'+esc(byId(c.owner).name)+'</h2><p>'+esc(c.name)+'</p>'+image(ART.large[c.id]||ART.ce[c.id],c.name,'cehero')+'<p class="met-today">'+sinceMeeting(c.owner)+'</p><small>收到这份礼物时　'+companion(c.owner,c.t,'gift')+'</small><small>仍持有的最早一份　'+dt(c.t)+'</small></div>')
   break
 }
 case 'event':eventView(n);break
 case 'run':runView(n);break
 case 'note':note(n);break
 case 'notes':notes();break
 case 'poster':poster(n);break
 case 'saveNote':{
   let e=j.events[n],value=$('textarea').value.trim()
   if(value)p.notes[e.key]=value;else delete p.notes[e.key]
   close();redraw(capture());const ok=await persist()
   toast(d.id==='demo'?'示例手记仅在本次预览保留':!ok?'未能持久保存':value?'手记已保存':'手记已移除')
   break
 }
 case 'locate':{
   const k=j.events[n].day
   close();state=blank();expanded.add(k);redraw({key:k})
   const group=groups.find(g=>g.k===k)
   const batch=group?.items.find(e=>e.run?.some(x=>x.n===n))
   const row=tl.querySelector('.entry[data-id="'+(batch?.n??n)+'"]')
   if(row)sc.scrollTop+=row.getBoundingClientRect().top-sc.getBoundingClientRect().top-bar.offsetHeight-8
   break
 }
 case 'ten':play(a);break
 }
}
sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)close()})
document.addEventListener('click',e=>{
 if(stage.classList.contains('shot')){shot(false);return}
 const btn=e.target.closest('[data-act]')
 if(btn){e.preventDefault();act(btn.dataset.act,btn.dataset.id||'').catch(err=>{console.error(err);toast('操作未完成，请重试')})}
})
const demoMaster=()=>({data:Journal.demo(),prefs:profilePrefs()})
async function init(){
 TimelineImages.attach(sc,tl,{
   dragging:()=>rail.classList.contains('drag'),scaling:()=>pinch.active(),
   extend:dir=>windowRows(false,null,dir)
 })
 Effects.setStill(Vault.get('still',matchMedia('(prefers-reduced-motion: reduce)').matches))
 await Vault.init()
 try{accounts=await Vault.list()}catch{toast('未能读取设备档案，请重新导入')}
 useAccount(accounts.find(x=>x.id===Vault.get('active',''))||accounts[0]||demoMaster())
 welcome()
}
init().catch(err=>{console.error(err);toast('档案初始化失败，请检查本地文件是否完整')})
})()

