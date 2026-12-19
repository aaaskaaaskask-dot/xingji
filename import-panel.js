// In a WeChat webview the host owns the file chooser. No chat API, analytics,
// remote conversion or clipboard-read permission is needed to import a file.
window.ArchiveImport=(()=>{
 'use strict'
 const $=selector=>document.querySelector(selector)
 const wechat=/MicroMessenger/i.test(navigator.userAgent)
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||
   (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const maxBytes=128*1024*1024
 const sizeError='文件超过 128 MB，已跳过'
 const help=apple?
   '在「文件传输助手」里打开 JSON，点分享或右上角「···」，选择「存储到“文件”」。回来后点上方按钮，在「浏览」里找到它。':
   '在「文件传输助手」里打开 JSON，点右上角「···」保存文件。回来后点上方按钮，在「最近」或「下载」里找到它。'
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
 function open(modal,importFiles){
   if(!wechat){$('#file').click();return}
   modal('从微信导入','<section class="wx-import">'+
     '<p class="wx-intro">选择一份国服统计 JSON。若选择器中有「聊天文件」，可从「文件传输助手」选取。</p>'+
     '<label class="action primary wx-select" for="wechat-file"><svg aria-hidden="true"><use href="#switch"/></svg>选择 JSON 文件'+
     '<input id="wechat-file" type="file" aria-label="选择 JSON 文件"></label>'+
     '<button id="wechat-paste" type="button" class="action">粘贴 JSON 文本</button>'+
     '<div class="wx-guide"><h3>找不到聊天文件？</h3><p>'+help+'</p>'+
     '<p>如果只能选照片，请从微信右上角菜单用系统浏览器打开本页。</p></div>'+
     '<small>仅在本机解析。微信和系统浏览器的档案各自保存。</small></section>')
   // Keep a real, unrestricted, single-file input in the dialog. Some webviews
   // filter extensionless content: URIs or map JSON to application/octet-stream.
   const input=$('#wechat-file')
   input.onchange=()=>{
     const file=input.files?.[0]
     input.value=''
     if(file)importFiles([file])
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
