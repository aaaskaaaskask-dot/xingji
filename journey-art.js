// The chart uses only totals, public names and dates. All graphics are local
// drawing commands, so the canvas also exports from file:// without CORS.
window.JourneyArt=(()=>{
 'use strict'
 const tau=2*Math.PI,W=1080,X=W/2
 const gold='#ffe4a4',ink='#eef8ff',blue='#a4d2fa',dim='#8cb0d5'
 const serif='Georgia,"Songti SC","STSong","SimSun",serif'
 const date=t=>Journal.day(t).replaceAll('-','.')
 const num=n=>String(n).padStart(2,'0')
 const fields=[
  ['meet','初遇从者','svt','初遇'],['story','主线小节','book','主线'],
  ['activities','原版活动','festival','活动'],['bond','羁绊礼装','ce','羁绊'],
  ['awards','成就解锁','prize','成就']
 ]
 // The white Chaldea insignia uses the same paths as ui/mark.svg.
 function mark(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size/128,size/128)
  c.fillStyle=c.strokeStyle='#fff';c.lineWidth=1.3
  c.stroke(new Path2D('M115 79A54 54 0 1 1 109 35M101 34A40 40 0 1 0 101 93'))
  const leaf=new Path2D('M4 0Q-12-15 2-32Q0-24 6-15Q10-9 4 0')
  for(const [x,y,a,k] of [[12,52,-5,.85],[22,32,10,.88],[38,20,28,.78],[56,12,54,.76],[78,14,80,.76],[95,23,102,.76],[110,39,130,.65],[10,70,179,-.90],[17,90,160,-.92],[33,106,145,-.98],[56,117,116,-1.1],[81,115,92,-1.1],[103,100,60,-1],[112,86,40,-.79]]){
    c.save();c.translate(x,y);c.rotate(a*tau/360);c.scale(k,Math.abs(k));c.fill(leaf);c.restore()
  }
  c.beginPath();c.arc(10,63,5,0,tau);c.fill()
  c.fill(new Path2D('M102 57C97 8 22 16 27 69C31 110 84 120 109 68C92 89 55 88 55 58C55 28 92 26 102 57Z M99 37Q108 46 105 66Q113 45 99 37Z'))
  c.restore()
 }
 function highlights(j,year){
  const inYear=t=>t>=year.start&&(year.complete?t<year.end:t<=year.end)
  const rows=j.events.filter(e=>inYear(e.t)),out=[]
  const add=(entry,label,icon,title=entry?.title)=>{if(entry&&title)out.push({t:entry.t,label,icon,title})}
  add(rows.find(e=>e.type==='meet'),'初次相遇','svt')
  const story=rows.filter(e=>e.type==='story'&&e.status==='cleared')
  add(story.at(-1),'主线足迹','book')
  const activity=j.activities.find(e=>inYear(e.t))
  add(activity,'原版活动','festival',activity?.name)
  add(rows.find(e=>e.type==='bond'),'羁绊礼装','ce')
  const medals=rows.filter(e=>e.type==='achievement')
  const badge=medals.find(e=>j.medals[e.medal].gold)||medals[0]
  add(badge,'达成成就','prize')
  return out.sort((a,b)=>a.t-b.t)
 }
 function render(d,j,report,index=0){
  const selected=index?report.years[index-1]:null,values=selected||report.totals
  const moments=selected?highlights(j,selected):null
  const rows=report.years
  const H=selected?Math.max(1610,1435+moments.length*108):1438+rows.length*68
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d',{alpha:false})
  let seed=68191
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function text(s,x,y,size,color=ink,align='center',font=serif,max=1000,tracking=0){
    s=String(s)
    c.fillStyle=color;c.font=size+'px '+font;c.textBaseline='middle';c.textAlign=align
    if('letterSpacing' in c)c.letterSpacing=tracking+'px'
    c.fillText(s,x,y,max)
    if('letterSpacing' in c)c.letterSpacing='0px'
  }
  function line(x,y,a,b,col,width=1){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  }
  function circle(x,y,r,col,width=1,from=0,to=tau){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(x,y,r,from,to);c.stroke()
  }
  function glow(x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h)
    const fill=c.createRadialGradient(0,0,0,0,0,1)
    fill.addColorStop(0,color);fill.addColorStop(1,'transparent')
    c.fillStyle=fill;c.fillRect(-1,-1,2,2);c.restore()
  }
  function star(x,y,r,color,flare=false){
    if(flare){
      glow(x,y,r*3.8,r*3.8,'#ffbe5470')
      glow(x,y,r*1.8,r*1.8,'#ffda75b0')
      glow(x,y,r*5,r*.13,'#fff4d7d0')
      glow(x,y,r*.16,r*4,'#fff4d7bc')
    }
    c.fillStyle=color;c.beginPath()
    for(let i=0;i<8;i++){
      const k=i%2===0?1:.224
      c.lineTo(x+Math.cos(i*tau/8)*r*k,y+Math.sin(i*tau/8)*r*k*1.23)
    }
    c.closePath();c.fill()
  }
  function glyph(id,x,y,size,color=blue){
    c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24)
    c.strokeStyle=color;c.lineWidth=1.45;c.lineCap=c.lineJoin='round'
    for(const path of document.querySelectorAll('#'+id+' path'))c.stroke(new Path2D(path.getAttribute('d')))
    c.restore()
  }
  function sky(){
    const bg=c.createLinearGradient(0,0,0,H)
    for(const [t,color] of [[0,'#040c20'],[.24,'#0a2141'],[.59,'#081832'],[1,'#030b1d']])bg.addColorStop(t,color)
    c.fillStyle=bg;c.fillRect(0,0,W,H)
    glow(550,572,700,575,'#204883ae')
    glow(910,662,430,600,'#185b934a')
    glow(90,677,410,545,'#24468866')
    // A tilted band of dust behind the dial, with a quiet centre for the digits.
    c.save();c.translate(505,530);c.rotate(-.52)
    for(let i=0;i<125;i++){
      const x=random()*1540-770,y=(random()+random()-1)*145+46*Math.sin(x/144)
      glow(x,y,50+random()*144,16+random()*47,i%3?'#669fff0c':'#aabfff12')
    }
    for(let i=0;i<3900;i++){
      const x=random()*1600-800,y=(random()+random()+random()-1.5)*170+42*Math.sin(x/144)
      c.globalAlpha=.03+random()*.34;c.fillStyle='#b9dbff';c.fillRect(x,y,random()*2+.45,1.25)
    }
    c.restore()
    for(let i=0;i<1550;i++){
      const x=random()*W,y=random()*H,r=random()**5
      c.globalAlpha=(random()*.74+.16)*(y>920?.24:1)
      if(r>.918)star(x,y,1.4+r*2.6,'#c5e3ff')
      else{c.fillStyle='#d1edff';c.fillRect(x,y,.7+r*2,.7+r*2)}
    }
    c.globalAlpha=1
    for(const [x,y,len] of [[75,399,230],[105,737,115],[850,334,160],[903,645,280],[110,807,195],[768,215,220]]){
      let g=c.createLinearGradient(x,y,x+len,y-len*.62)
      g.addColorStop(0,'#b7e0ffbe');g.addColorStop(1,'#80caff00')
      line(x,y,x+len,y-len*.62,g,1.2)
      glow(x,y,16,16,'#82c5ff96');star(x,y,4,ink)
    }
    // Glowing curved horizon, rendered at the final export resolution.
    const horizon=x=>940+(x-X)*(x-X)*.00017
    for(let i=0;i<=W;i+=2){
      const h=horizon(i),depth=78+118*(1-Math.abs(i-X)/X)
      const g=c.createLinearGradient(0,h-depth,0,h+86)
      g.addColorStop(0,'#2871ff00');g.addColorStop(.64*depth/(depth+86),'#2962a775')
      g.addColorStop((depth-12)/(depth+86),'#44b2ffbd')
      g.addColorStop(depth/(depth+86),'#b9faff')
      g.addColorStop((depth+4)/(depth+86),'#123f71')
      g.addColorStop(1,'#071a3700')
      c.fillStyle=g;c.fillRect(i,h-depth,2,depth+86)
    }
    glow(X,939,340,52,'#6cd9ffab');glow(X,940,165,9,'#f2ffff')
    star(X,939,10,'white')
  }
  function dial(){
    const y=568,r=260
    const first=Math.max(0,+Journal.day(d.createdAt).slice(0,4)-2016)
    const starting=!report.anniversaries&&!selected
    const count=Math.max(10,first+report.anniversaries+(starting||selected&&!selected.complete?1:0))
    const pos=(i,rad)=>[X+Math.sin(i*tau/count)*rad,y-Math.cos(i*tau/count)*rad]
    glow(X,y,350,350,'#3c96e594')
    for(const [radius,col] of [[164,'#bbdfff75'],[171,'#f6ce8d88'],[248,'#85c8ff70'],[265,'#ffe5a765'],[289,'#aed8ff78'],[307,'#95b7f64c']])circle(X,y,radius,col)
    for(let i=0;i<180;i++){
      const a=i*tau/180
      const p=(radius)=>[X+Math.cos(a)*radius,y+Math.sin(a)*radius]
      line(...p(289),...p(i%15?i%5?295:299:305),i%15?'#b4d9ff88':gold,i%15?1.35:2.5)
    }
    for(let i=0;i<count;i++){
      const j=i-first,year=rows[j],live=year?.complete
      line(...pos(i,r),...pos(i+1,r),live?'#ffe4a2aa':'#b8d8f959',1.8)
      line(...pos(i,r),...pos(i+3,r),'#b0dcff52',1.4)
    }
    glow(X,y,206,206,'#081f43de')
    for(let i=0;i<count;i++){
      const year=rows[i-first],live=year?.complete,focus=year&&(selected===year||starting)
      const [x,sy]=pos(i,r),highlight=live&&(!selected||focus)
      if(focus)circle(x,sy,28,live?gold:blue,1.6)
      star(x,sy,highlight?18:focus?15:live?11:7,highlight?'#fff8de':live?gold:focus?ink:'#8db7da',highlight)
      if(!live&&!focus)continue
      if(count<=16){
        text(num(year.index),...pos(i,214),23,highlight||focus?gold:'#9bbdd7')
        if(!selected||focus)text(year.total,...pos(i,336),34,highlight?gold:ink)
      }
    }
    text(selected?'本年记录':'相伴天数',X,y-76,28,'#c2dcf5','center',serif,264,6)
    text((selected?selected.total:report.days).toLocaleString('en-US'),X,y-4,97,'#fff2cd','center',serif,276)
    text(selected?(selected.complete?'第 '+index+' 颗星':'进行中'):starting?'启程未满一年':report.anniversaries+' 周年',X,y+80,30,gold,'center',serif,240,2)
  }
  function header(){
   mark(c,68,54,58)
   text('CHALDEA',149,85,26,ink,'left',serif,260,5)
   const from=selected?.start??d.createdAt,to=selected?.end??d.at
   text(date(from)+'  —  '+date(to),1006,85,26,'#b7d6f3','right',serif,524,1.7)
   const title=selected?'旅途第 '+index+' 年':'旅途星图'
   for(const dir of [-1,1]){
     line(X+dir*192,157,X+dir*357,157,'#82c1f373')
     star(X+dir*192,157,6,gold)
   }
   text(title,X,157,56,ink,'center',serif,340,11)
  }
  function totals(){
   fields.forEach(([name,title,id],i)=>{
     const x=160+i*190
     if(i)line(x-95,1043,x-95,1137,'#7193c64c')
     glyph(id,x,1021,39)
     text(values[name],x,1082,52,ink)
     text(title,x,1138,27,'#b4d6f3','center',serif,172,1)
   })
   const phrase=selected?(moments.length?'这一年的足迹':'这一年') : (report.anniversaries?report.anniversaries+' 颗周年星':'第 1 年进行中')+'　·　共 '+values.total.toLocaleString('en-US')+' 条记录'
   text(phrase,X,1211,32,gold,'center',serif,620,1.5)
   for(const dir of [-1,1]){
     line(X+dir*290,1211,X+dir*463,1211,'#83bafda3')
     star(X+dir*290,1211,6,'#c3ddff')
   }
  }
  function ledger(){
   const cols=[306,441,576,711,846]
   const y=1277
   c.fillStyle='#2753864a';c.fillRect(64,y-30,952,60)
   text('旅途',143,y,26,blue)
   fields.forEach(([,,,title],i)=>text(title,cols[i],y,26,blue))
   text('合计',961,y,26,gold)
   for(const year of rows){
     const h=y+63+(year.index-1)*68
     const color=year.complete?ink:'#93deff'
     if(!year.complete){c.fillStyle='#2686c525';c.fillRect(64,h-34,952,68)}
     star(96,h,year.complete?9:6,year.complete?gold:'#a4dfff')
     text(year.complete?'第 '+num(year.index)+' 年':'进行中',126,h,27,color,'left',serif,122)
     fields.forEach(([key],i)=>text(year[key]||'–',cols[i],h,30,year[key]?color:'#7896b6'))
     text(year.total,961,h,31,year.complete?gold:color)
     line(64,h+34,1016,h+34,'#89bbf639')
   }
  }
  function memories(){
    if(!moments.length)text('这一年暂无以上五类记录',X,1365,32,blue)
    for(const [i,item] of moments.entries()){
      const y=1314+i*108
      glyph(item.icon,105,y,42,gold)
      text(date(item.t),155,y-21,24,blue,'left')
      text(item.label,155,y+19,27,ink,'left')
      line(326,y-25,326,y+25,'#7193c670')
      const parts=['']
      c.font='31px '+serif
      for(const ch of item.title){
        if(c.measureText(parts.at(-1)+ch).width>630){
          if(parts.length===2){parts[1]=parts[1].slice(0,-1)+'…';break}
          parts.push('')
        }
        parts[parts.length-1]+=ch
      }
      parts.forEach((part,n)=>text(part,360,y+(parts.length===2?n*41-20:0),31,ink,'left',serif,638))
      line(68,y+54,1012,y+54,'#89bbf645')
    }
  }
  function border(){
   c.strokeStyle='#6aafe178';c.lineWidth=1.6
   c.stroke(new Path2D('M26 26H1054V'+(H-80)+'L1000 '+(H-26)+'H26Z'))
   c.lineWidth=1;c.strokeStyle='#699cd859'
   c.stroke(new Path2D('M34 34H1046V'+(H-84)+'L996 '+(H-34)+'H34Z'))
   for(const dx of [1,-1]){
    const x=dx===1?26:1054
    line(x,26,x+dx*100,26,'#c8eaff',2);line(x,26,x,112,'#c8eaff',2)
    star(x,26,7,ink)
   }
   text(selected?(moments.length?'每类选取一则当年留存的记录':'统计截至导入的档案快照'):'按启程日划分每一年，星旁数字为当年五项之和',X,H-73,24,dim,'center',serif,921,1)
  }
  sky();header();dial();totals()
  if(selected)memories()
  else ledger()
  border()
  return canvas
 }
 return {render}
})()
