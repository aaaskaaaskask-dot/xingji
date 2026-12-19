// Images in recycled timeline rows have a shorter lifetime than pages or dialogs.
// Keep recently displayed thumbnails available across virtual-list rebuilds.
window.TimelineImages=(()=>{
 'use strict'
 let sc,rows,view,observer,quiet,last=0,direction=1
 let local=false,retried=new WeakSet()
 const site=new URL('./',location.href).href
 const mounted=new Set(),recent=new Map()
 // Budget at most 96 small 128px portraits (roughly 6 MiB of RGBA pixels).
 // Never keep a detached day, a full-size card, or the entire pack in memory.
 const maxPixels=96*128*128
 let pixels=0
 function take(src){
   const saved=recent.get(src)
   if(saved){
     recent.delete(src)
     pixels-=saved.size
     return saved.img
   }
 }
 function recycle(){
   for(const img of mounted){
     if(img.isConnected)continue
     mounted.delete(img)
     const size=img.naturalWidth*img.naturalHeight,src=img.getAttribute('src')
     if(!size||size>65536||!src||src.startsWith('data:'))continue
     img.remove()
     take(src)
     recent.set(src,{img,size})
     pixels+=size
     while(recent.size>96||pixels>maxPixels)take(recent.keys().next().value)
   }
 }
 function retry(img){
   if(!img.complete||img.naturalWidth||retried.has(img)||!img.src.startsWith(site))return
   const path=img.src.slice(site.length)
   if(!/^(ui|art)\/[\w/-]+\.(webp|png|jpe?g|svg|gif)$/i.test(path))return
   retried.add(img)
   img.src=path
 }
 function retryBroken(){
   retried=new WeakSet()
   for(const img of document.images)retry(img)
 }
 function cacheChanged(){
   const status=window.Offline?.snapshot?.()
   if(status?.clearing){recent.clear();pixels=0}
   const full=!!(status?.total>0&&status.count===status.total&&!status.busy&&!status.clearing&&!status.error&&!status.failed)
   if(full===local)return
   local=full
   if(local)retryBroken()
   rowsChanged()
 }
 const defer=html=>html.replace(/(<img\b[^>]*?) src="/g,'$1 data-src="')
 function request(img,priority){
   if(!img.dataset.src)return
   observer.unobserve(img)
   img.fetchPriority=priority
   img.loading='eager'
   img.src=img.dataset.src
   delete img.dataset.src
 }
 function attach(scroll,timeline,controls){
   sc=scroll;rows=timeline;view=controls
   observer=new IntersectionObserver(changes=>{
     if(view.dragging()&&!local)return
     for(const {target,isIntersecting} of changes){
       if(isIntersecting&&target.isConnected)request(target,'high')
     }
   },{root:sc,rootMargin:'160px 0px'})
   rows.addEventListener('load',({target})=>{
     if(target instanceof HTMLImageElement)mounted.add(target)
   },true)
   // A request started before pack completion can fail even after the
   // successful download. Retry it from local storage once, including dialogs.
   document.addEventListener('error',({target})=>{
     if(local&&target instanceof HTMLImageElement)retry(target)
   },true)
   window.addEventListener('online',retryBroken)
   window.addEventListener('offlinechange',cacheChanged)
   cacheChanged()
 }
 function rowsChanged(){
   observer.disconnect()
   recycle()
   const pending=rows.querySelectorAll('img[data-src]'),drag=view.dragging()
   for(const el of pending){
     const img=take(el.dataset.src)
     if(img){
       img.alt=el.alt
       img.className=el.className
       el.replaceWith(img)
       mounted.add(img)
     }else if(local&&!drag&&pending.length<=48){
       // Read the virtual window from disk before it scrolls into view.
       // Expanded days and fast rail jumps still load visible rows first.
       request(el,'auto')
     }else if(local||!drag)observer.observe(el)
   }
 }
 function track(){
   clearTimeout(quiet)
   const y=sc.scrollTop
   if(y<=0)direction=1
   else if(y!==last)direction=y<last?-1:1
   last=y
   if(!view.scaling())quiet=setTimeout(()=>nearby(view.dragging()?0:direction),130)
 }
 function resume(){
   // The gesture controller releases its lock at the end of the current event.
   requestAnimationFrame(()=>{rowsChanged();track()})
 }
 function nearby(dir,opening=false){
   if(view.scaling())return []
   // A pause with the scrubber still held loads only the visible screen.
   if(dir) view.extend(dir)
   const {top,bottom,height}=sc.getBoundingClientRect()
   const min=top-(dir<0?2*height:0),max=bottom+(dir>0?2*height:0)
   const now=[],next=[]
   const nodes=opening?sc.querySelectorAll('#head img,#timeline img'):rows.querySelectorAll('img[data-src]')
   // Batch geometry reads before any writes to avoid reflow in the scroll path.
   for(const img of nodes){
     const box=img.getBoundingClientRect()
     if(!box.width||box.bottom<=min||box.top>=max)continue
     if(box.top<bottom&&box.bottom>top)now.push(img)
     else next.push(img)
   }
   for(const img of now)request(img,'high')
   for(const img of next)request(img,'low')
   return now.concat(next)
 }
 function watchOpening(listener){
   // Track actual DOM images, not a second set of preload requests. Repeated
   // portraits count once. An error or timeout never prevents entry.
   const pending=new Map()
   for(const img of nearby(1,true))if(img.src&&!pending.has(img.src))pending.set(img.src,img)
   const total=pending.size
   let timeout
   function stop(){
     clearTimeout(timeout)
     for(const img of pending.values())detach(img)
     pending.clear()
   }
   function detach(img){
     img.removeEventListener('load',settle)
     img.removeEventListener('error',settle)
   }
   function publish(finished){
     listener({done:total-pending.size,total,finished})
     if(finished)stop()
   }
   function settle({target}){
     detach(target)
     if(pending.delete(target.src))publish(!pending.size)
   }
   for(const [src,img] of pending){
     if(img.complete){pending.delete(src);continue}
     img.addEventListener('load',settle)
     img.addEventListener('error',settle)
   }
   if(pending.size)timeout=setTimeout(()=>publish(true),3500)
   publish(!pending.size)
   return stop
 }
 return {attach,defer,rowsChanged,track,resume,watchOpening}
})()
