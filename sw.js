const BUILD = {"core":["achievements.js","archive.css","archive.js","art-index.js","award-index.js","chapter-icons.js","cinema.css","cinema.js","db.js","effects.js","filters.js","index.html","insignia.js","journey-art.js","journey-data.js","journey-export.js","manifest.webmanifest","model.js","occasions.js","offline.js","pinch.js","quests.js","records.js","store.js","ui/icon.png","ui/icon192.png","ui/icon512.png","ui/mark.svg","ui/rank.svg","wars.js"],"coreRev":"0c6e40b3668c72cc","pack":[],"packRev":"trial","bytes":0};
// The first line is replaced by tools/offline.cjs. Only the exact public paths below are cacheable.
const scope = self.registration.scope
const prefix = 'archive:' + scope + ':'
const coreName = prefix + 'shell:' + BUILD.coreRev
const packName = prefix + 'pack:' + BUILD.packRev
const url = path => new URL(path,scope).href
const core = new Set(BUILD.core.map(url))
const pack = new Set(BUILD.pack.map(url))
const home = url('index.html')
const preview = self.location.hostname === '127.0.0.1' || self.location.hostname === 'localhost'

self.addEventListener('install', event => event.waitUntil((async()=>{
  const cache=await caches.open(coreName)
  await cache.addAll([...core].map(u=>new Request(u,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const key of await caches.keys()){
    if (key.startsWith(prefix) && key!==coreName && key!==packName) await caches.delete(key)
  }
  await self.clients.claim()
})()))

function partial(request,blob){
  const size=blob.size
  const match=/^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('range').trim())
  if(!match || (!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
  const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(blob.slice(start,end+1),{status:206,headers:{
    'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),
    'Accept-Ranges':'bytes','Content-Type':blob.type||'video/mp4'
  }})
}

self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(scope))return
  const raw=req.url.split('?')[0]
  const resource=raw===scope?home:raw
  const shell=core.has(resource)
  if(!shell&&!pack.has(resource))return
  event.respondWith((async()=>{
    // Always show local edits while previewing. A stopped preview server falls back to the installed shell.
    if(shell&&preview){
      try{const r=await fetch(req);if(r.ok)return r}catch{}
    }
    const cache=await caches.open(shell?coreName:packName)
    const hit=await cache.match(resource)
    if(!hit)return fetch(req)
    if(req.headers.has('range'))return partial(req,await hit.blob())
    return hit
  })())
})

let job=null, progress=null
const snapshot=(count,failed=0,busy=false,error='')=>({count,total:pack.size,bytes:BUILD.bytes,failed,busy,error})
async function report(){
  if(job&&progress)return progress
  const cache=await caches.open(packName)
  return snapshot((await cache.keys()).filter(req=>pack.has(req.url)).length)
}
async function broadcast(value){
  progress=value
  for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
    if(client.url.startsWith(scope))client.postMessage({type:'offlinechange',value})
  }
}
async function download(){
  const cache=await caches.open(packName)
  const found=new Set((await cache.keys()).map(req=>req.url))
  const todo=[...pack].filter(u=>!found.has(u)).sort((a,b)=>Number(b.endsWith('.mp4'))-Number(a.endsWith('.mp4')))
  let count=pack.size-todo.length, failed=0, error='', cursor=0, last=0
  await broadcast(snapshot(count,failed,true))
  async function worker(){
    while(cursor<todo.length&&!error){
      const file=todo[cursor++]
      try{
        const response=await fetch(file,{credentials:'same-origin',cache:'no-store'})
        if(response.status!==200||/text\/html/i.test(response.headers.get('content-type')||''))throw Error('Missing resource')
        await cache.put(file,response)
        count++
      }catch(e){
        failed++
        if(e.name==='QuotaExceededError')error='设备可用空间不足'
        else if(!self.navigator.onLine || (failed>=10&&count===pack.size-todo.length))error='请恢复网络后续传'
      }
      if(Date.now()-last>250){last=Date.now();await broadcast(snapshot(count,failed,true))}
    }
  }
  await Promise.all(Array.from({length:5},worker))
  const state=snapshot(count,failed,false,error)
  await broadcast(state)
  return state
}
self.addEventListener('message',event=>{
  if(!event.ports[0]||!['download','status'].includes(event.data))return
  const port=event.ports[0]
  event.waitUntil((async()=>{
    try{
      if(event.data==='download'&&!job)job=download().finally(()=>{job=null})
      port.postMessage(await (event.data==='download'?job:report()))
    }catch(e){port.postMessage(snapshot(0,0,false,'离线存储暂不可用'))}
  })())
})
