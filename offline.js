(() => {
  const supported=window.isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)
  let text=supported?'正在准备离线档案':'请使用本机预览或 HTTPS 打开', active=null
  const set=value=>{
    if(text===value)return text
    text=value
    window.dispatchEvent(new Event('offlinechange'))
    return text
  }
  function render({count,total,bytes,busy,error,failed}){
    const size=Math.ceil(bytes/1048576)+' MiB'
    if(error)return set(error+' · 已存 '+count+'/'+total)
    if(busy)return set('正在缓存 '+Math.floor(count/total*100)+'% · '+count+'/'+total)
    if(count===total)return set('已可离线浏览 · '+size)
    if(count||failed)return set('已缓存 '+count+' / '+total+' · 全部约 '+size)
    return set('下载离线素材 · '+size)
  }
  function request(action){
    return navigator.serviceWorker.ready.then(reg=>new Promise((resolve,reject)=>{
      if(!reg.active){reject(Error('离线服务未就绪'));return}
      const channel=new MessageChannel()
      const timer=setTimeout(()=>{channel.port1.close();reject(Error('离线请求超时'))},action==='status'?12000:1200000)
      channel.port1.onmessage=e=>{
        clearTimeout(timer)
        channel.port1.close()
        resolve(render(e.data))
      }
      reg.active.postMessage(action,[channel.port2])
    }))
  }
  let registered
  const unavailable=()=>set('离线功能暂不可用，请刷新后重试')
  window.Offline={
    status:()=>text,
    download(){
      if(!supported)return Promise.resolve(text)
      if(!active)active=registered.then(ok=>ok?request('download'):unavailable()).catch(unavailable).finally(()=>{active=null})
      return active
    }
  }
  if(!supported)return
  if(!navigator.serviceWorker.controller){
    // Catch only the opening images that the newly activated worker missed.
    // Transfer static paths to our own worker, never blobs or query strings.
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      const root=new URL('./',location.href).href
      const images=new Set()
      const send=files=>navigator.serviceWorker.controller?.postMessage({type:'first-images',files})
      const publicImage=src=>src.startsWith(root)&&/^(ui|art)\/[\w/-]+\.(webp|png|jpe?g|svg|gif)$/i.test(src.slice(root.length))
      const keep=src=>{
        if(publicImage(src))images.add(src)
      }
      for(const entry of performance.getEntriesByType?.('resource')||[])keep(entry.name)
      // On a slow connection the worker can take over halfway through a
      // portrait request. Adopt it from the HTTP cache once it actually lands.
      const pending=new Set()
      for(const el of document.images){
        const src=el.currentSrc||el.src
        if(el.complete){if(el.naturalWidth)keep(src);continue}
        if(el.loading==='lazy'||!publicImage(src)||pending.has(src)||pending.size>=96)continue
        pending.add(src)
        el.addEventListener('load',()=>send([src]),{once:true})
      }
      if(images.size)send([...images].slice(0,96))
    },{once:true})
  }
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data?.type==='offlinechange')render(e.data.value)
  })
  const refresh=()=>{if(!active)request('status').catch(unavailable)}
  navigator.serviceWorker.addEventListener('controllerchange',refresh)
  registered=navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
    if(reg.active)refresh()
    else reg.installing?.addEventListener('statechange',e=>{
      if(e.target.state==='redundant')unavailable()
    })
    return true
  }).catch(()=>{unavailable();return false})
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh()})
})()
