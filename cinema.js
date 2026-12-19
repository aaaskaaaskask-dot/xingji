// A shared year dial for the active profile and historical anniversary milestones.
window.Cinema = (() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => (n=clamp(n),n*n*(3-2*n));
  const phase = (t,a,b) => ease((t-a)/(b-a));
  const show = document.getElementById('show');
  const canvas = document.getElementById('movie');
  const panel = document.getElementById('words');
  const button = show.querySelector('.cin-enter');
  const ctx = canvas.getContext('2d');
  let current;
  function random(seed) {
    return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function glow(context,x,y,r,inner,outer) {
    const fill=context.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,inner);
    fill.addColorStop(1,outer);
    context.fillStyle=fill;
    context.fillRect(x-r,y-r,2*r,2*r);
  }
  function path(c,points,fill,line,weight=1) {
    c.beginPath(); c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
    if (line) { c.strokeStyle=line; c.lineWidth=weight; c.stroke(); }
  }
  function ring(c,x,y,r,color,width=1,a=0,b=TAU) {
    c.beginPath(); c.arc(x,y,r,a,b); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function sparkle(c,x,y,r,color) {
    c.save(); c.translate(x,y); c.scale(r,r);
    path(c,[0,-1.3,.16,-.18,.93,0,.16,.18,0,1.3,-.16,.18,-.93,0,-.16,-.18],color);
    c.restore();
  }
  function constellation({first,lit,total}) {
    const rnd=random(2026);
    const stars=Array.from({length:224},()=>[rnd(),rnd(),rnd(),rnd()]);
    const points=Array.from({length:total},(_,i)=>i*TAU/total-Math.PI/2);
    return (t,w,h) => {
      ctx.clearRect(0,0,w,h);
      const horizontal=h<=440&&w/h>=1.2;
      const x=w*(horizontal?.28:.5),y=h*(horizontal?.47:h<=535?.33:.37);
      const r=Math.min(w*(horizontal?.169:.365),h*(horizontal?.302:h<=535?.191:.213),198);
      const elapsed=phase(t,0,2.3);
      glow(ctx,x,y,r*1.95,'#397fc356','#18488700');
      for(const [sx,sy,size,n] of stars) {
        const px=sx*w, py=(sy-t*.008*(.1+size)+2)%1*h;
        ctx.globalAlpha=(.42+Math.sin(n*26+t*1.4)*.2)*(.26+size*.74);
        if(size>.93)sparkle(ctx,px,py,size*2.7,'#c7eaff');
        else {ctx.fillStyle='#ecf8ff';ctx.fillRect(px,py,.65+size,.65+size);}
      }
      ctx.globalAlpha=1;
      ctx.save();ctx.translate(x,y);
      const dawn=phase(t,.35,1.75);
      ctx.scale(.78+elapsed*.22,.78+elapsed*.22);
      glow(ctx,0,0,r*1.34,'#559ed452','#7ba8ce00');
      ctx.lineCap='round';ctx.globalAlpha=phase(t,0,.5);
      ring(ctx,0,0,r*.94,'#95d3ff65',.7);
      ring(ctx,0,0,r*1.08,'#a7ceea8a',.7);
      ring(ctx,0,0,r*1.2,'#8ed2ff32',.65);
      for(let i=0;i<120;i++) {
        const a=i*TAU/120+t*.027,co=Math.cos(a),si=Math.sin(a),major=i%10===0;
        const inner=r*(major?1.081:i%5===0?1.096:1.11);
        path(ctx,[co*inner,si*inner,co*r*1.14,si*r*1.14],null,
          major?'#ffe3aeed':'#94c8e491',major?1.3:.75);
      }
      for(let i=0;i<3;i++) {
        const a=t*.065+i*TAU/3;
        ring(ctx,0,0,r*1.2,'#c2eaff8c',1.1,a,a+.41);
        sparkle(ctx,Math.cos(a)*r*1.2,Math.sin(a)*r*1.2,3,'#d8eeff');
      }
      // Muted stars retain the positions of years before registration.
      const step=Math.min(.17,1.65/lit)
      for(let i=0;i<total;i++) {
        const a=points[i],b=points[(i+1)%total],c=points[(i+3)%total];
        const px=r*Math.cos(a),py=r*Math.sin(a);
        ctx.globalAlpha=phase(t,0,.5);
        path(ctx,[px,py,r*Math.cos(b),r*Math.sin(b)],null,'#95d3ff47',.8);
        ctx.globalAlpha=dawn;
        path(ctx,[px,py,r*Math.cos(c),r*Math.sin(c)],null,'#afd6fe40',.8);
        sparkle(ctx,px,py,r*.033,'#aacae898');
        if(i<first||i>=first+lit)continue;
        const start=.12+(i-first)*step,pulse=phase(t,start,start+.28);
        if(!pulse)continue;
        if(i+1<first+lit || lit===total){
          const reach=phase(t,start,start+step+.08);
          ctx.globalAlpha=reach;
          path(ctx,[px,py,px+(r*Math.cos(b)-px)*reach,py+(r*Math.sin(b)-py)*reach],null,'#fde8bdad',1);
        }
        ctx.globalAlpha=pulse;
        const size=(.052+.035*(1-phase(t,start+.18,start+.78))+.005*Math.sin(t*2+i))*r;
        glow(ctx,px,py,size*3,'#ffe4a0b9','#ffd77a00');
        sparkle(ctx,px,py,size,'#fff7d3');
      }
      ctx.globalAlpha=dawn;
      ring(ctx,0,0,r*.56,'#fce7ac66',.7);
      ring(ctx,0,0,r*.515,'#cfeafd30',.7);
      ctx.restore();
    };
  }

  function captions(data,journey) {
    const {years,days}=journey;
    const date=Journal.day(data.createdAt).replaceAll('-','.');
    const digits='零一二三四五六七八九';
    const label=years<10?digits[years]:years<20?'十'+(years===10?'':digits[years%10]):String(years);
    function line(css,text,parent=panel){
      const el=document.createElement('div');
      el.className='cin-'+css;
      el.textContent=text;parent.appendChild(el);
      return el;
    }
    const number=years||Math.max(1,days);
    const dial=line('dial',String(number));
    dial.classList.toggle('wide',number>=100);
    const unit=document.createElement('small');
    unit.textContent=(years?'YEAR':'DAY')+(number===1?'':'S');
    dial.appendChild(unit);
    const letter=line('letter','');
    line('year',years?'相伴'+label+'年':days?'旅途伊始':'启程之日',letter).id='journey-title';
    line('date',date+'　启程',letter);
    const demo=data.id==='demo';
    line('name',(demo?'示例档案':'御主')+'　'+String(data.name||'').slice(0,80),letter);
    line('salute',demo?'导入御主档案，点亮自己的星盘。':
      years?'自那天起，我们已一起走过 '+days.toLocaleString('zh-CN')+' 天。':'欢迎来到迦勒底，御主。',letter);
    return line('hint','轻触任意位置继续');
  }

  // This indicator observes the opening viewport only. The full-screen button
  // works throughout, and entering the timeline leaves image loading running.
  function watchOpening(s,hint) {
    const prompt=hint.textContent;
    let track,fill,percent;
    return TimelineImages.watchOpening(({done,total,finished})=>{
      if(current!==s)return;
      if(finished||!total||done>=total){
        if(track){
          hint.classList.remove('syncing');
          hint.textContent=prompt;
          track=null;
        }
        return;
      }
      if(!track){
        hint.classList.add('syncing');
        hint.innerHTML='<span class="cin-track" role="progressbar" aria-label="灵子记录同步中"><i></i></span>'+
          '<span aria-hidden="true">灵子记录同步中 <b></b></span><span class="cin-skip">轻触跳过</span>';
        track=hint.querySelector('.cin-track');
        fill=track.firstElementChild;
        percent=hint.querySelector('b');
      }
      const ratio=clamp(done/total),value=Math.floor(ratio*100);
      fill.style.transform='translateX('+(ratio-1)*100+'%)';
      track.setAttribute('aria-valuenow',String(value));
      percent.textContent=value+'%';
    });
  }

  function skip() {
    const s=current;
    if (!s) return;
    current=null;
    s.stopOpening?.();
    cancelAnimationFrame(s.frame);
    window.removeEventListener('resize',s.fit);
    show.removeEventListener('click',s.close);
    show.removeEventListener('keydown',s.key);
    document.removeEventListener('visibilitychange',s.visibility);
    s.motion.removeEventListener?.('change',s.fit);
    show.hidden=true;
    panel.replaceChildren();
    show.classList.remove('ready','static','keyboard');
    canvas.width=canvas.height=1;
    for(const node of s.behind)node.inert=false;
    if (s.focus?.isConnected) s.focus.focus?.({preventScroll:true});
    s.finish?.();
  }
  function play(mode,data,finish) {
    if(current)skip();
    const asOf=mode==='ten'?Journal.anniversary(data.createdAt):Date.now()/1000;
    const journey=Journal.journey(data.createdAt,asOf);
    const s={motion:matchMedia('(prefers-reduced-motion: reduce)'),finish,
      focus:document.activeElement,frame:0,
      behind:[...show.parentElement.children].filter(node=>node!==show&&!node.inert)};
    const renderFilm=constellation(journey);
    const duration=2.8;
    let start=performance.now(),pausedAt=null,w,h,finished=false;
    current=s;
    show.dataset.mode=mode;
    show.dataset.firstStar=journey.first+1;
    show.dataset.lit=journey.lit;
    show.dataset.total=journey.total;
    const hint=captions(data,journey);
    show.classList.toggle('static',s.motion.matches||!!window.Effects?.reduced());
    for(const node of s.behind)node.inert=true;
    show.hidden=false;
    button.focus({preventScroll:true});

    function frame(now) {
      if(s!==current)return;
      const t=s.motion.matches || window.Effects?.reduced() || finished || !ctx ? duration : Math.min(duration,(now-start)/1000);
      if(ctx)renderFilm(t,w,h);
      if(t>=duration) {
        finished=true;
        show.classList.add('ready');
      } else if(pausedAt===null) s.frame=requestAnimationFrame(frame);
    }
    s.fit=()=>{
      cancelAnimationFrame(s.frame);
      w=show.clientWidth||window.innerWidth;h=show.clientHeight||window.innerHeight;
      const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1800000/(w*h)));
      canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
      ctx?.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      frame(pausedAt??performance.now());
    };
    s.visibility=()=>{
      if(document.hidden && pausedAt===null){
        pausedAt=performance.now();cancelAnimationFrame(s.frame);
      }else if(!document.hidden && pausedAt!==null){
        start+=performance.now()-pausedAt;pausedAt=null;s.fit();
      }
    };
    s.close=e=>{e.stopPropagation();skip();};
    s.key=e=>{
      if(e.key==='Tab') { e.preventDefault();show.classList.add('keyboard');button.focus({preventScroll:true}); }
      if(e.key==='Escape') {e.preventDefault(); e.stopPropagation(); skip();}
    };
    window.addEventListener('resize',s.fit);
    show.addEventListener('click',s.close);
    show.addEventListener('keydown',s.key);
    document.addEventListener('visibilitychange',s.visibility);
    s.motion.addEventListener?.('change',s.fit);
    s.fit();
    if(mode==='welcome'&&window.TimelineImages?.watchOpening)s.stopOpening=watchOpening(s,hint);
  }
  return Object.freeze({play,skip});
})();
