(() => {
  const supported=!!(window.isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol))
  let text=supported?'正在准备离线档案':'请使用本机预览或 HTTPS 打开', active=null
  let state={supported,ready:false,busy:false,count:0,total:0,bytes:0,failed:0,error:''}
  const set=(value,patch)=>{
    const previous=state
    state={...state,...patch}
    if(text===value&&Object.keys(state).every(k=>state[k]===previous[k]))return text
    text=value
    window.dispatchEvent(new Event('offlinechange'))
    return text
  }
  function render({count,total,bytes,busy=false,error='',failed=0}){
    const patch={count,total,bytes,busy,error,failed,ready:true}
    const size=Math.ceil(bytes/1048576)+' MiB'
    if(error)return set(error+' · 已存 '+count+'/'+total,patch)
    if(busy)return set('正在缓存 '+Math.floor(count/total*100)+'% · '+count+'/'+total,patch)
    if(count===total)return set('已可离线浏览 · '+size,patch)
    if(count||failed)return set('已缓存 '+count+' / '+total+' · 全部约 '+size,patch)
    return set('下载离线素材 · '+size,patch)
  }
  let registered,heartbeat
  function request(action){
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel()
      let timer,closed=false
      const close=()=>{
        closed=true
        clearTimeout(timer)
        channel.port1.close()
        if(heartbeat===arm)heartbeat=null
      }
      const fail=()=>{close();reject(Error('离线服务未响应'))}
      // A download may take many minutes on a weak connection. Only an
      // unresponsive worker should time out, not one still making progress.
      const arm=()=>{
        clearTimeout(timer)
        timer=setTimeout(fail,action==='status'?15000:90000)
      }
      arm()
      if(action==='download')heartbeat=arm
      channel.port1.onmessage=e=>{
        close()
        resolve(action==='status'&&active?text:render(e.data))
      }
      registered.then(ok=>ok?navigator.serviceWorker.ready:null).then(reg=>{
        if(closed)return
        if(!reg?.active){fail();return}
        reg.active.postMessage(action,[channel.port2])
      }).catch(fail)
    })
  }
  const unavailable=()=>{
    const error='离线功能暂不可用，请刷新后重试'
    return set(error,{busy:false,ready:false,error})
  }
  const refresh=()=>!supported||active?Promise.resolve(text):request('status').catch(()=>active?text:unavailable())
  window.Offline={
    status:()=>text,
    snapshot:()=>({...state}),
    refresh,
    download(){
      if(!supported)return Promise.resolve(text)
      if(!active){
        active=request('download').catch(unavailable).finally(()=>{active=null})
        set('正在核对缓存…',{busy:true,failed:0,error:''})
      }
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
    if(e.data?.type==='offlinechange'){
      heartbeat?.()
      render(e.data.value)
    }
  })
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
