// In a WeChat webview the host owns the file chooser. No chat API, analytics,
// remote conversion or clipboard-read permission is needed to import a file.
window.ArchiveImport=(()=>{
 'use strict'
 const $=selector=>document.querySelector(selector)
 const wechat=/MicroMessenger/i.test(navigator.userAgent)
 const ipad=/iPad/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const apple=ipad||/iPhone|iPod/i.test(navigator.userAgent)
 const mobile=wechat||apple||/Android|Mobile|HarmonyOS/i.test(navigator.userAgent)||navigator.userAgentData?.mobile
 const maxBytes=128*1024*1024
 const sizeError='文件超过 128 MB，已跳过'
 const menuIcon='<svg class="wx-menu" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
 const guides={
   android:'<li>在微信「文件传输助手」中打开 JSON，点右上角「···」，将文件保存到手机。</li>'+
     '<li>回到这里点「选择 JSON 文件」，再点左上角的 '+menuIcon+' 菜单，依次打开<span class="wx-path">下载内容 → WeiXin</span></li>'+
     '<li>按<strong>修改时间</strong>排序，选刚保存的最新 <strong>.json</strong>。</li>',
   ios:'<li>在微信「文件传输助手」中打开 JSON，点右上角「···」，打开系统分享菜单。</li>'+
     '<li>选<strong>「存储到“文件”」</strong>，记下所选文件夹的位置，再点「存储」。</li>'+
     '<li>回来点「选择 JSON 文件」，从<strong>「浏览」</strong>进入「我的 '+(ipad?'iPad':'iPhone')+'」或「iCloud 云盘」，在原文件夹中选刚保存的 <strong>.json</strong> 文件。</li>'
 }
 let device=apple?'ios':'android'
 function showGuide(key){
   device=key
   for(const button of document.querySelectorAll('.wx-devices button')){
     button.setAttribute('aria-pressed',String(button.dataset.device===key))
   }
   $('#wx-steps').innerHTML=guides[key]
 }
 const read=async file=>{
   if(file.size>maxBytes)throw Error(sizeError)
   if(!file.size)throw Error('文件为空，请先在微信里下载完整文件。')
   try{
     if(typeof file.text==='function')return await file.text()
     return await new Promise((resolve,reject)=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result)
       reader.onerror=reader.onabort=()=>reject(Error())
       reader.readAsText(file,'UTF-8')
     })
   }catch{throw Error('读取失败，请先将文件存到手机再选择。')}
 }
 function open(modal,importFiles,noteTools){
   const intro=wechat?'若有「聊天文件」，可直接选国服统计 JSON。<br>找不到时，请按下方步骤保存后再选。':
     mobile?'可选择一份或多份国服统计 JSON。文件还在微信里时，请按下方步骤保存。':'可选择一份或多份国服统计 JSON。同一御主的快照会自动合并。'
   modal(wechat?'从微信导入':'导入 JSON','<section class="wx-import">'+
     '<p class="wx-intro">'+intro+'</p>'+
     '<label class="action primary wx-select" for="wechat-file"><svg aria-hidden="true"><use href="#switch"/></svg>选择 JSON 文件'+
     '<input id="wechat-file" type="file" aria-label="选择 JSON 文件"'+(wechat?'':' multiple')+'></label>'+
     '<button id="wechat-paste" type="button" class="action">粘贴 JSON 文本</button>'+
     noteTools+
     (mobile?'<div class="wx-guide"><div class="wx-devices" role="group" aria-label="选择设备查看步骤">'+
     '<button type="button" data-device="android" aria-controls="wx-steps">安卓</button>'+
     '<button type="button" data-device="ios" aria-controls="wx-steps">iPhone / iPad</button></div>'+
     '<ol id="wx-steps" aria-live="polite"></ol>'+
     (wechat?'<p>如果只能选照片，请从微信右上角菜单用系统浏览器打开本页。</p>':'')+'</div>':'')+
     '<small>仅在本机解析。'+(mobile?'微信和系统浏览器的档案各自保存。':'请自行保留原始文件。')+'</small></section>')
   for(const button of document.querySelectorAll('.wx-devices button')){
     button.onclick=()=>showGuide(button.dataset.device)
   }
   if(mobile)showGuide(device)
   // Some WeChat versions only support single-file selection. Leave MIME
   // unrestricted because file providers can label JSON as octet-stream.
   const input=$('#wechat-file')
   input.onchange=()=>{
     const files=Array.from(input.files||[])
     input.value=''
     if(files.length)importFiles(files)
   }
   $('#wechat-paste').onclick=()=>pastePanel(modal,importFiles)
 }
 function pastePanel(modal,importFiles){
   modal('粘贴 JSON','<section class="wx-import"><p class="wx-intro">请长按下方输入框，粘贴完整的国服统计 JSON。内容仅在本机解析。</p>'+
     '<textarea id="wechat-text" aria-label="JSON 文本" placeholder="在这里粘贴 JSON" rows="4" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>'+
     '<small role="status" id="wechat-hint">粘贴后将隐藏原文。请勿把账号文件发给他人。</small>'+
     '<button type="button" class="action primary" id="wechat-confirm" disabled>确认导入</button></section>','import')
   const input=$('#wechat-text'),confirm=$('#wechat-confirm'),hint=$('#wechat-hint')
   // Avoid painting megabytes of private text or leaving it in a closed sheet.
   let pending=null
   function hold(value){
     input.value=''
     pending=value?new Blob([value],{type:'application/json'}):null
     const large=pending?.size>maxBytes
     if(large)pending=null
     input.placeholder=pending?'已粘贴，原文已隐藏。可重新粘贴替换。':'在这里粘贴 JSON'
     hint.textContent=large?sizeError:pending?'已接收 '+Math.ceil(pending.size/1024)+' KB · 确认后在本机解析':'请粘贴完整的 JSON 文本。'
     confirm.disabled=!pending
   }
   input.onpaste=e=>{
     const value=e.clipboardData?.getData('text/plain')
     if(value){e.preventDefault();hold(value)}
   }
   input.oninput=()=>{if(input.value)hold(input.value)}
   confirm.onclick=()=>{
     if(!pending)return
     const data=pending
     pending=null;confirm.disabled=true
     importFiles([data])
   }
   input.focus()
 }
 function clear(){
   const panel=$('.wx-import')
   if(panel)panel.remove()
 }
 return {wechat,read,open,clear}
})()
