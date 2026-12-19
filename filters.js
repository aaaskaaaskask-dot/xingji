// A draft lives only in the sheet. Full selections are stored as null so that
// newly imported years and record types automatically join an unrestricted view.
window.TimelineFilters=(()=>{
 'use strict'
 const sections=[
   ['svt','从者',['meet','crown','appointment']],
   ['ce','概念礼装',['memo','bond','storyCE','holiday']],
   ['quest','关卡',['story','side','event','interlude','strengthen','challenge','advanced','encounter']],
   ['all','旅程',['achievement','ten']]
 ]
 function open(j,state,modal,apply){
   const here=j.events.filter(e=>Journal.inTab(e,state.tab))
   const kinds=new Set(here.map(e=>e.type)),years=[...new Set(here.map(e=>e.y))]
   const pick=(name,key,label)=>'<label class="pick"><input type="checkbox" name="'+name+'" value="'+key+'" '+
     (!state[name]||state[name].includes(key)?'checked':'')+'><span>'+label+'</span></label>'
   const bulk=name=>'<div class="filter-bulk"><button type="button" id="all-'+name+'" data-bulk="all">全选</button>'+
     '<button type="button" id="clear-'+name+'" data-bulk="clear">清空</button></div>'
   const available=sections.map(([icon,title,keys])=>[icon,title,keys.filter(k=>kinds.has(k))]).filter(([, ,keys])=>keys.length)
   const other=Object.keys(Journal.types).filter(k=>kinds.has(k)&&!available.some(([, ,keys])=>keys.includes(k)))
   if(other.length)available.push(['all','其他',other])
   const chips=available.map(([icon,title,keys])=>{
     const heading=available.length>1?'<button class="pick-group" type="button" data-bulk="group" data-label="'+title+'" >'+
       '<svg aria-hidden="true"><use href="#'+icon+'"/></svg>'+title+'<i></i><span></span></button>':''
     return '<section class="pick-section">'+heading+'<div class="picks">'+keys.map(k=>pick('kind',k,Journal.types[k])).join('')+'</div></section>'
   }).join('')
   modal('筛选记录','<form id="filters">'+
     '<input id="query" type="search" aria-label="关键词检索" placeholder="搜索从者、礼装、活动或日期" enterkeyhint="search">'+
     '<details id="year"'+(state.year?' open':'')+'><summary>年份<span></span></summary>'+
       '<div class="between"><small>可多选</small>'+bulk('year')+'</div>'+
       '<div class="picks">'+years.map(y=>pick('year',y,y)).join('')+'</div></details>'+
     '<section id="kind" aria-label="记录类型"><div class="between filter-heading">记录类型<small></small>'+bulk('kind')+'</div>'+chips+'</section>'+
     '<div class="filter-actions"><button type="button" class="link" id="filterReset">重置</button>'+
       '<button class="action primary" type="submit" aria-live="polite">显示结果</button></div></form>')
   const form=document.querySelector('#filters'),find=s=>form.querySelector(s)
   const query=find('#query'),submit=find('[type=submit]')
   query.value=state.query
   const boxes=root=>[...root.querySelectorAll('input[type=checkbox]')]
   const fields=Object.fromEntries(['year','kind'].map(name=>[name,boxes(find('#'+name))]))
   function selected(name){
     const all=fields[name],checked=all.filter(el=>el.checked)
     return checked.length===all.length?null:checked.map(el=>el.value)
   }
   function read(){return {query:query.value.trim(),kind:selected('kind'),year:selected('year')}}
   function update(){
     const draft=read()
     find('#year summary span').textContent=!draft.year?'全部年份':draft.year.length>2?'已选 '+draft.year.length+' 年':draft.year.join('、')||'未选择'
     find('.filter-heading small').textContent=(draft.kind?.length??fields.kind.length)+' / '+fields.kind.length
     for(const name of ['year','kind']){
       find('#all-'+name).disabled=!draft[name]
       find('#clear-'+name).disabled=!fields[name].some(el=>el.checked)
     }
     for(const b of form.querySelectorAll('.pick-group')){
       const all=boxes(b.parentElement).every(el=>el.checked)
       b.querySelector('span').textContent=all?'取消本组':'选中本组'
       b.setAttribute('aria-label',(all?'取消':'选中')+b.dataset.label+'组')
     }
     const match=Journal.matcher(j,draft)
     let n=0
     for(const e of here)if(match(e))n++
     submit.textContent=draft.year?.length===0?'请先选择年份':draft.kind?.length===0?'请先选择类型':
       n?'显示结果 · '+n+' 条':'暂无匹配记录'
     submit.disabled=!n
   }
   form.addEventListener('click',e=>{
     const b=e.target.closest('button')
     if(!b)return
     if(b.id==='filterReset'){
       query.value=''
       for(const box of boxes(form))box.checked=true
       find('#year').open=false
     }else if(b.dataset.bulk){
       const group=b.dataset.bulk==='group'
       const inputs=boxes(b.closest(group?'.pick-section':'#year,#kind'))
       const on=group?!inputs.every(el=>el.checked):b.dataset.bulk==='all'
       for(const input of inputs)input.checked=on
     }else return
     update()
   })
   form.oninput=update
   form.onsubmit=e=>{e.preventDefault();if(!submit.disabled)apply(read())}
   update()
 }
 return {open}
})()
