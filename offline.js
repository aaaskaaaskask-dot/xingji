(() => {
  const supported=window.isSecureContext&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)
  let text=supported?'正在准备离线档案':'请使用本机预览或 HTTPS 打开', active=null
  const set=value=>{
    text=value
    window.dispatchEvent(new Event('offlinechange'))
    return text
  }
  function render({count,total,bytes,busy,error,failed}){
    if(!total)return set('已缓存试用版，可离线打开')
    const size=Math.ceil(bytes/1048576)+' MiB'
    if(error)return set(error+' · 已存 '+count+'/'+total)
    if(busy)return set('正在缓存 '+Math.floor(count/total*100)+'% · '+count+'/'+total)
    if(count===total)return set('已可离线浏览 · '+size)
    if(count||failed)return set('继续下载 · 已存 '+count+'/'+total)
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
