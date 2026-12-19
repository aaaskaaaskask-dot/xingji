// All ambient effects share one low-resolution, frame-limited canvas.
window.Effects=(()=>{
 const cvs=document.getElementById('dust'),ctx=cvs.getContext('2d'),tint=document.getElementById('tint')
 const movie=document.getElementById('show'),sheet=document.getElementById('sheet')
 let current='space',still=false,frame=0,timer=0,last=0,progress=0,w=0,h=0,away=false,dirty=true
 const rnd=()=>Math.random(),dots=Array.from({length:105},(_,i)=>{
   const z=.35+rnd()*.85,s=i*19.23
   return {x:rnd(),y:rnd(),z,alpha:.22+.29*z,cos:Math.cos(s),sin:Math.sin(s),
     size:i%8===0?Math.SQRT2*z:0,bright:i%6===0}
 }).sort((a,b)=>Number(a.bright)-Number(b.bright))
 let waves
 const shades={snow:'#1864a7',sun:'#067995',white:'#82a8e7',rose:'#ad467a',gold:'#95601c',crown:'#0471dc'}
 // Background-image changes are discrete. Cross-fade fixed gradients instead.
 const lights={}
 for(const [name,color] of Object.entries(shades)){
   const layer=document.createElement('i')
   layer.style.background='radial-gradient(ellipse at 73% 40%,'+color+',transparent 68%)'
   lights[name]=layer
   tint.append(layer)
 }
 let pending='space',switchTimer
 function resize([entry]){
  const r=Math.min(window.devicePixelRatio||1,1.5)
  const {width,height}=entry.contentRect
  const cw=Math.round(width*r),ch=Math.round(height*r)
  if(!cw||!ch){w=h=0;sync();return}
  if(w===width&&h===height&&cvs.width===cw&&cvs.height===ch)return
  if(w!==width)waves=null
  w=width;h=height
  if(cvs.width!==cw)cvs.width=cw
  if(cvs.height!==ch)cvs.height=ch
  ctx.setTransform(cw/w,0,0,ch/h,0,0)
  dirty=true
  // Setting the canvas size clears it, even between two scheduled frames.
  if(!blocked())paint()
  sync()
 }
 function water(t){
  // Each sample is A*sin(t)+B*cos(t). The two spatial frequencies are fixed until resize.
  if(!waves){
    waves=Array.from({length:8},(_,i)=>{
      const row=new Float32Array((Math.floor(w/4)+1)*2)
      for(let k=0;k<row.length;k+=2){
        const x=k*2
        row[k]=7*Math.cos(x*.028+i)+20*Math.cos(x*.012)
        row[k+1]=7*Math.sin(x*.028+i)+20*Math.sin(x*.012)
      }
      return row
    })
  }
  const a=Math.sin(t),b=Math.cos(t)
  ctx.globalAlpha=.11;ctx.strokeStyle='#67eafb';ctx.beginPath()
  for(let i=0;i<waves.length;i++){
    const row=waves[i],y=h*.73+i*13
    ctx.moveTo(0,y+row[0]*a+row[1]*b)
    for(let k=2;k<row.length;k+=2)ctx.lineTo(k*2,y+row[k]*a+row[k+1]*b)
  }
  ctx.stroke()
 }
 function paint(){
  const t=progress,sin=Math.sin(t*.28),cos=Math.cos(t*.28)
  dirty=false
  ctx.clearRect(0,0,w,h)
  let bright=false
  ctx.fillStyle='#99caff'
  // The same rising blue particles stay in place when a date changes the ambient light.
  for(let i=0;i<dots.length;i++){
    const p=dots[i],{x,y,z,size}=p,drift=sin*p.cos+cos*p.sin
    const a=w*x+5*drift,b=(y*h-((t*z*6)%h)+h)%h
    ctx.globalAlpha=p.alpha+.14*drift
    if(!bright&&p.bright){bright=true;ctx.fillStyle='#d7ecff'}
    if(size){
      ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+size,b+size)
      ctx.lineTo(a,b+2*size);ctx.lineTo(a-size,b+size);ctx.fill()
    }
    else ctx.fillRect(a,b,z,z)
  }
  if(current==='sun')water(t)
  ctx.globalAlpha=1
 }
 function blocked(){return !w||!h||away||document.hidden||movie?.hidden===false||sheet?.open}
 function draw(ts){
   frame=0
   if(still||blocked()){last=0;return}
   if(last)progress+=Math.min(100,ts-last)*.001
   paint();last=ts
   // No polling on 90/120 Hz screens. One synchronized paint roughly every 40–50 ms.
   timer=setTimeout(()=>{timer=0;sync()},33)
 }
 function sync(){
   if(still||blocked()){
     if(frame)cancelAnimationFrame(frame)
     if(timer)clearTimeout(timer)
     frame=timer=last=0
     if(still&&dirty&&!blocked())paint()
   }else if(!timer&&!frame)frame=requestAnimationFrame(draw)
 }
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{away=true;sync()})
 window.addEventListener('pageshow',()=>{away=false;sync()})
 const overlays=new MutationObserver(sync)
 if(movie)overlays.observe(movie,{attributes:true,attributeFilter:['hidden']})
 if(sheet)overlays.observe(sheet,{attributes:true,attributeFilter:['open']})
 new ResizeObserver(resize).observe(cvs)
 function theme(rows){
   const occasion=rows?.find(e=>e.type==='holiday')||rows?.find(e=>e.type==='event'||e.type==='challenge'&&!e.main)
   const accent=occasion&&({xmas:'snow',newyear:'gold',summer:'sun',heart:'rose',rose:'white',pumpkin:'gold'})[Occasions.icon(occasion)]
   const next=rows?.some(e=>e.type==='crown')?'crown':accent||'space'
   if(next===pending)return
   pending=next
   clearTimeout(switchTimer)
   if(next===current)return
   // Ignore days crossed briefly during a fling or a scrub.
   switchTimer=setTimeout(()=>{
     const redraw=current==='sun'||next==='sun'
     lights[current]?.classList.remove('on')
     lights[next]?.classList.add('on')
     current=next
     if(redraw){dirty=true;sync()}
   },180)
 }
 return {setStill:v=>{still=!!v;document.body.classList.toggle('still',still);sync()},reduced:()=>still,theme}
})()
