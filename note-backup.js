// A notes backup is separate from an account snapshot. Only stable event keys
// and the user's own writing belong here. A profile tag prevents mix-ups even
// when two accounts have the same name. It is not an encryption mechanism.
window.NoteBackup=(()=>{
 'use strict'
 const type='xingji-notes'
 const validKey=/^(?:ten|(?:meet|bond|memo|manual)-\d+|memo-[\u3400-\u9fff]{1,32}-\d+|holiday-\d{4}-(?:valentine|white)|(?:quest|cup|mash):\d+|(?:award|encounter):[a-zA-Z0-9_-]+)$/
 async function tag(id){
   if(!window.crypto?.subtle)throw Error('请用支持 HTTPS 的浏览器打开行迹，再试一次。')
   const data=new TextEncoder().encode(type+':'+id)
   const hash=await crypto.subtle.digest('SHA-256',data)
   return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 }
 function validate(data){
   if(data?.type!==type||data.version!==1||typeof data.owner!=='string'||
      !/^[0-9a-f]{64}$/.test(data.owner)||!data.notes||typeof data.notes!=='object'||Array.isArray(data.notes))
     throw Error('备份格式无效，请选择由行迹导出的御主笔记 JSON。')
   const entries=Object.entries(data.notes)
   if(!entries.length||entries.length>30000)throw Error('备份中的笔记数量无效，请检查文件。')
   // Old Mash growth notes could have been joined to a 1600-character quest note.
   for(const [key,value] of entries){
     if(key.length>100||!validKey.test(key)||typeof value!=='string'||!value.trim()||value.length>3202)
       throw Error('备份中有无效的记录或笔记，未导入任何内容。')
   }
 }
 const $=s=>document.querySelector(s)
 const picker='<label class="action primary wx-select" for="notes-file">选择笔记 JSON 文件'+
   '<input id="notes-file" type="file" aria-label="选择笔记 JSON 文件"></label>'
 const status='<p id="notes-feedback" role="status"></p>'
 function frame(ctx,title,content){
   ctx.modal(title,'<section class="wx-import note-transfer"><div class="note-profile"><span></span><small></small></div>'+
     content+'</section>',ctx.back)
   const panel=$('.note-transfer')
   panel.querySelector('.note-profile span').textContent=ctx.id==='demo'?'示例档案':ctx.name
   panel.querySelector('.note-profile small').textContent='本机 '+Object.keys(ctx.local).length+' 篇'
   return panel
 }
 async function download(ctx){
   const panel=frame(ctx,'导出御主笔记',
     '<p>备份包含当前御主的私人手记和对应记录标识，不含工号或原始账号档案。笔记为明文，请妥善保管。</p>'+
     '<button class="action primary" id="notes-download" disabled>下载笔记 JSON</button>'+
     '<button class="action" id="notes-copy" disabled>复制备份文本</button>'+
     '<textarea hidden readonly rows="4" aria-label="备份文本"></textarea>'+status+
     '<small>换设备时，请先导入同一御主的统计 JSON，再导入这份笔记。如果微信无法下载，可以复制备份文本。</small>')
   const tell=panel.querySelector('#notes-feedback')
   try{
     const backup={type,version:1,owner:await tag(ctx.id),exportedAt:new Date().toISOString(),notes:ctx.local}
     if(!panel.isConnected)return
     validate(backup)
     const text=JSON.stringify(backup,null,2)
     const save=$('#notes-download'),copy=$('#notes-copy'),manual=panel.querySelector('textarea')
     save.disabled=copy.disabled=false
     save.onclick=()=>{
       try{
         const a=document.createElement('a')
         const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
         setTimeout(()=>URL.revokeObjectURL(url),60000)
         a.href=url
         a.download='行迹-御主笔记-'+backup.exportedAt.slice(0,19).replace(/[:T]/g,'-')+'.json'
         panel.append(a)
         a.click()
         a.remove()
         tell.textContent='请在下载列表中确认文件已保存。'
       }catch{tell.textContent='无法下载，请改用「复制备份文本」。'}
     }
     copy.onclick=async()=>{
       try{
         await navigator.clipboard.writeText(text)
         tell.textContent='已复制。请将完整的备份文本保存到安全的位置。'
       }catch{
         manual.hidden=false;manual.value=text;manual.focus();manual.select()
         tell.textContent='请在文本框内全选并复制。'
       }
     }
   }catch(err){tell.textContent=err.message}
 }
 function restore(ctx,data){
   const panel=frame(ctx,'导入御主笔记',
     '<p>请选择同一御主的笔记备份。确认前不会修改本机手记。</p>'+picker+
     '<button id="notes-paste" class="action">粘贴备份文本</button>'+
     '<textarea hidden aria-label="备份文本" autocomplete="off" spellcheck="false" rows="3" placeholder="在这里粘贴完整的笔记 JSON"></textarea>'+
     status+'<div id="notes-plan" hidden><div class="note-stats"></div>'+
     '<details class="note-diff" hidden><summary>对比不同的笔记</summary><div></div></details>'+
     '<label hidden><input type="checkbox" id="notes-replace">用备份替换内容不同的本机笔记</label>'+
     '<small id="notes-pending"></small><button class="action primary" id="notes-apply">确认导入</button></div>'+
     '<small class="note-hint">'+(ctx.id==='demo'?'当前是示例档案。要恢复自己的笔记，请先导入御主的统计 JSON。':'仅在本机读取。备份中没有的笔记会保留。')+'</small>')
   const tell=$('#notes-feedback'),plan=$('#notes-plan'),replace=$('#notes-replace'),apply=$('#notes-apply')
   const diff=plan.querySelector('.note-diff'),versions=diff.querySelector('div')
   const file=$('#notes-file'),paste=$('#notes-paste'),input=panel.querySelector('textarea')
   let sequence=0
   async function review(source){
     const ticket=++sequence
     plan.hidden=true;apply.onclick=null;replace.checked=false
     diff.open=false;versions.replaceChildren()
     tell.textContent='正在检查笔记备份…'
     try{
       let parsed=source
       if(source instanceof Blob){
         const raw=await ArchiveImport.read(source)
         try{parsed=JSON.parse(raw.replace(/^\uFEFF/,''))}
         catch{throw Error('备份格式无效，请确认 JSON 文件完整。')}
       }
       validate(parsed)
       if(parsed.owner!==await tag(ctx.id))throw Error('这份笔记属于另一位御主，请先切换到对应的御主或导入其统计 JSON。')
       if(ticket!==sequence||!panel.isConnected)return
       const incoming=ctx.normalize(parsed.notes)
       if(Object.keys(parsed.notes).some(key=>key.startsWith('mash:')))validate({...parsed,notes:incoming})
       const added=[],changed=[]
       let same=0
       for(const [key,value] of Object.entries(incoming)){
         if(ctx.local[key]===value)same++
         else if(ctx.local[key])changed.push(key)
         else added.push(key)
       }
       input.hidden=true
       tell.textContent=changed.length?'有 '+changed.length+' 篇内容不同，默认保留本机版本。':
         added.length?'请核对导入数量。':'所有笔记均与本机相同，无需导入。'
       plan.querySelector('.note-stats').textContent='新增 '+added.length+' 篇　相同 '+same+' 篇　不同 '+changed.length+' 篇'
       replace.parentElement.hidden=!changed.length
       diff.hidden=!changed.length
       diff.ontoggle=()=>{
         versions.replaceChildren()
         if(!diff.open||ticket!==sequence)return
         for(const key of changed){
           const event=ctx.index.get(key),row=document.createElement('article')
           row.innerHTML='<strong></strong><small>本机</small><p></p><small>备份</small><p></p>'
           row.querySelector('strong').textContent=event?event.day+'　'+event.title:'暂未匹配 · '+key
           row.querySelector('p').textContent=ctx.local[key]
           row.querySelector('p:last-child').textContent=incoming[key]
           versions.append(row)
         }
       }
       const selected=()=>replace.checked?added.concat(changed):added
       function update(){
         const keys=selected(),pending=keys.filter(key=>!ctx.index.has(key)).length
         apply.disabled=!keys.length
         apply.textContent=keys.length?'确认导入 '+keys.length+' 篇':'无需导入'
         $('#notes-pending').textContent=pending?'其中 '+pending+' 篇暂未匹配时间轴，导入后可在「私人手记」查看。':''
       }
       replace.onchange=update
       update()
       plan.hidden=false
       apply.onclick=async()=>{
         if(apply.disabled||ticket!==sequence)return
         const keys=selected()
         const merged={...ctx.local}
         for(const key of keys)merged[key]=incoming[key]
         apply.disabled=file.disabled=paste.disabled=replace.disabled=true
         try{
           const persisted=await ctx.commit(merged)
           ctx.local=merged
           if(!panel.isConnected)return
           plan.hidden=true;diff.open=false;versions.replaceChildren()
           panel.querySelector('.note-profile small').textContent='本机 '+Object.keys(merged).length+' 篇'
           tell.textContent='已导入 '+keys.length+' 篇御主笔记。'+(persisted?'':'本次仅在当前页面有效，请保留备份。')
           panel.querySelector('.note-hint').innerHTML='<button class="action" data-act="notes">查看私人手记</button>'
         }catch(err){
           tell.textContent=err.message
           apply.disabled=false
         }finally{file.disabled=paste.disabled=replace.disabled=false}
       }
     }catch(err){
       if(ticket===sequence&&panel.isConnected)tell.textContent=err.message
     }
   }
   file.onchange=()=>{
     const chosen=file.files[0]
     file.value=''
     if(chosen){input.value='';input.hidden=true;review(chosen)}
   }
   paste.onclick=()=>{
     sequence++;plan.hidden=true;tell.textContent=''
     input.hidden=false;input.focus()
   }
   input.oninput=()=>{
     if(!input.value.trim())return
     const blob=new Blob([input.value])
     input.value=''
     review(blob)
   }
   if(data)review(data)
 }
 return {type,download,restore}
})()
