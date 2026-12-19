(() => {
  const supported=!!(window.isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol))
  let text=supported?'正在准备离线档案':'请使用本机预览或 HTTPS 打开', active=null
  let state={supported,ready:false,busy:false,count:0,total:0,bytes:0,failed:0,error:'',
    cancelling:false,clearing:false,cancelled:false}
  let operation=0,actionInFlight='',workerId,latest=0
  const set=(value,patch)=>{
    const previous=state
    state={...state,...patch}
    if(text===value&&Object.keys(state).every(k=>state[k]===previous[k]))return text
    text=value
    window.dispatchEvent(new Event('offlinechange'))
    return text
  }
  function render({count,total,bytes,busy=false,error='',failed=0,cancelling=false,clearing=false,
    cancelled=false,worker,revision=0}){
    if(worker!==workerId){workerId=worker;latest=0}
    if(revision<latest)return text
    latest=revision
    const patch={count,total,bytes,busy,error,failed,ready:true,cancelling,clearing,cancelled}
    const size=Math.ceil(bytes/1048576)+' MiB'
    if(clearing)return set('正在清除图片缓存…',patch)
    if(cancelling)return set('正在取消加载…',patch)
    if(error)return set(error+' · 已存 '+count+'/'+total,patch)
    if(cancelled)return set('已取消加载 · 已保留 '+count+' / '+total,patch)
    if(busy)return set('正在缓存 '+Math.floor(count/total*100)+'% · '+count+'/'+total,patch)
    if(count===total)return set('已可离线浏览 · '+size,patch)
    if(count||failed)return set('已缓存 '+count+' / '+total+' · 全部约 '+size,patch)
    return set('下载离线素材 · '+size,patch)
  }
  let registered,heartbeat
  function request(action){
    const token=operation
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
        timer=setTimeout(fail,action==='download'?90000:action==='status'?15000:6000)
      }
      arm()
      if(action==='download')heartbeat=arm
      channel.port1.onmessage=e=>{
        close()
        resolve(token!==operation?text:render(e.data))
      }
      const post=worker=>{
        if(closed)return
        if(token!==operation){close();resolve(text);return}
        if(!worker){fail();return}
        worker.postMessage(action,[channel.port2])
      }
      const worker=navigator.serviceWorker.controller
      if(worker?.state==='activated')post(worker)
      else registered.then(ok=>ok?navigator.serviceWorker.ready:null).then(reg=>post(reg?.active)).catch(fail)
    })
  }
  const unavailable=()=>{
    const error='离线功能暂不可用，请刷新后重试'
    return set(error,{busy:false,cancelling:false,clearing:false,cancelled:false,ready:false,error})
  }
  const refresh=()=>!supported||active?Promise.resolve(text):request('status').catch(()=>active?text:unavailable())
  function run(action){
    if(!supported)return Promise.resolve(text)
    if(active&&(actionInFlight===action||action==='download'||actionInFlight==='clear'))return active
    const token=++operation
    actionInFlight=action
    active=request(action).catch(()=>token===operation?unavailable():text).finally(()=>{
      if(token===operation){active=null;actionInFlight=''}
    })
    const clearing=action==='clear',cancelling=action==='cancel'
    set(clearing?'正在清除图片缓存…':cancelling?'正在取消加载…':'正在核对缓存…',
      {busy:!clearing,cancelling,clearing,cancelled:false,failed:0,error:''})
    return active
  }
  window.Offline={
    status:()=>text,
    snapshot:()=>({...state}),
    refresh,
    download:()=>run('download'),
    cancel:()=>run('cancel'),
    clear:()=>run('clear')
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
    if(e.data?.type==='offlinechange'&&e.source===navigator.serviceWorker.controller){
      heartbeat?.()
      const next=e.data.value
      if(actionInFlight==='clear'&&!next.clearing)return
      if(actionInFlight==='cancel'&&next.busy&&!next.cancelling)return
      render(next)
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
