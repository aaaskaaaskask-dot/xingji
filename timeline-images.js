// Images in recycled timeline rows have a shorter lifetime than pages or dialogs.
// Delay assigning src until a row is on screen or in the current reading direction.
window.TimelineImages=(()=>{
 'use strict'
 let sc,rows,view,observer,quiet,last=0,direction=1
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
     if(view.dragging())return
     for(const {target,isIntersecting} of changes){
       if(isIntersecting&&target.isConnected)request(target,'high')
     }
   },{root:sc,rootMargin:'160px 0px'})
 }
 function rowsChanged(){
   // Drop references to days that have left the virtual list.
   observer.disconnect()
   if(!view.dragging())for(const el of rows.querySelectorAll('img[data-src]'))observer.observe(el)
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
