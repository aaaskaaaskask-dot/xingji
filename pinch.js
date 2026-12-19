// Logarithmic travel makes opening and closing symmetric. The separate
// thresholds keep a stationary hand near a boundary from alternating modes.
window.TimelinePinch=(()=>{
 const step=Math.log(1.43),threshold=.63
 function travel(state,distance){
   if(distance<10)return
   const delta=Math.log(distance/state.distance)/step
   state.distance=distance
   state.position=Math.max(-.16,Math.min(3.16,state.position+delta))
   while(state.level<3&&state.position-state.level>=threshold)state.level++
   while(state.level>0&&state.position-state.level<=-threshold)state.level--
 }
 function attach(surface,view){
   let gesture=null,frame=0,seen=null
   function sample(touches,ids){
     const pair=ids?ids.map(id=>Array.from(touches).find(t=>t.identifier===id)):Array.from(touches)
     const [a,b]=pair
     if(!a||!b)return null
     return {distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),
       x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}
   }
   function draw(){
     frame=0
     if(gesture)view.move(gesture)
   }
   function move(e){
     if(!gesture||e===seen)return
     seen=e
     if(e.cancelable)e.preventDefault()
     const now=sample(e.touches,gesture.ids)
     if(!now)return
     travel(gesture,now.distance)
     gesture.x=now.x-gesture.left
     gesture.y=now.y-gesture.top
     if(!frame)frame=requestAnimationFrame(draw)
   }
   function end(e){
     if(!gesture)return
     if(e.type==='touchend'&&sample(e.touches,gesture.ids))return
     const g=gesture
     const cancelled=e.type!=='touchend'
     for(const target of g.targets){
       target.removeEventListener('touchmove',move,true)
       target.removeEventListener('touchend',end,true)
       target.removeEventListener('touchcancel',end,true)
     }
     if(frame){
       cancelAnimationFrame(frame);frame=0
       if(!cancelled)draw()
     }
     gesture=null;seen=null
     view.finish(g,cancelled)
   }
   surface.addEventListener('touchstart',e=>{
     if(gesture){if(e.cancelable)e.preventDefault();return}
     if(e.touches.length!==2||!view.enabled())return
     const pair=Array.from(e.touches)
     if(!pair.every(t=>surface.contains(t.target)))return
     if(e.cancelable)e.preventDefault()
     const rect=surface.getBoundingClientRect(),at=sample(pair)
     // A layout switch can detach either original touch target. Keep the
     // listeners on both targets too until the user lifts or cancels.
     const targets=new Set([document,...pair.map(t=>t.target)])
     const level=view.level()
     gesture={ids:pair.map(t=>t.identifier),distance:Math.max(10,at.distance),level,position:level,
       left:rect.left,top:rect.top,x:at.x-rect.left,y:at.y-rect.top,targets}
     for(const target of targets){
       target.addEventListener('touchmove',move,{passive:false,capture:true})
       target.addEventListener('touchend',end,{passive:true,capture:true})
       target.addEventListener('touchcancel',end,{passive:true,capture:true})
     }
     view.start(gesture)
   },{passive:false,capture:true})
   const abort=()=>end({type:'cancel'})
   window.addEventListener('blur',abort)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
   return {active:()=>!!gesture,cancel:abort}
 }
 return {attach,travel}
})()
