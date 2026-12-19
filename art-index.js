// Web trial. All badges are drawn locally from the fixed public catalogue.
// No requests for particular entries are sent to the host.
window.ART=(()=>{
 const tones=[['#184877','#a8e5ff'],['#514377','#ded0ff'],['#1a5262','#aceadc'],
  ['#684143','#ffdcc1'],['#413f67','#d4dfff'],['#355279','#c4e8ff']]
 const encode=svg=>'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg)
 const star='<path fill="currentColor" d="M0-7 1.5-1.5 7 0 1.5 1.5 0 7-1.5 1.5-7 0-1.5-1.5Z"/>'
 function badge(item,id,kind){
   const card=kind==='large'||kind==='rank',rank=kind==='rank'
   const [blue,ink]=tones[rank?0:id%tones.length]
   const h=card?218:128
   const label=rank?item.name:[...item.name.replace(/[^\p{L}\p{N}]/gu,'')].slice(0,card?5:1).join('')||'✦'
   const tag=rank?'GRAND':kind==='svt'?item.cls?.slice(0,3):'CE'
   const motif=kind==='svt'?'<circle r="49"/><circle r="44" opacity=".46"/>':'<path d="M0-56 51 0 0 56-51 0Z M0-50 45 0 0 50-45 0Z"/>'
   return encode('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="'+h+'" viewBox="0 0 128 '+h+'" color="'+ink+'">'+
    '<defs><radialGradient id="b" cy=".4" r=".73"><stop stop-color="'+blue+'"/><stop offset="1" stop-color="#08162f"/></radialGradient></defs>'+
    '<rect width="128" height="'+h+'" fill="url(#b)"/><rect x="4" y="4" width="120" height="'+(h-8)+'" rx="6" fill="none" stroke="'+ink+'" opacity=".35"/>'+
    '<g transform="translate(64 '+(h/2)+')"><g fill="none" stroke="'+ink+'" opacity=".48">'+motif+'</g>'+
    '<g transform="translate(0 -48)">'+star+'</g><g transform="translate(0 48)">'+star+'</g>'+
    '<g font-family="Georgia,serif" text-anchor="middle"><text fill="#f2f8ff" font-size="'+(card?Math.min(28,96/label.length):53)+'" y="'+(card?7:12)+'">'+label+'</text>'+
    '<text y="34" fill="'+ink+'" font-size="11" letter-spacing="2">'+(tag||'')+'</text></g></g></svg>')
 }
 function catalogue(map,kind){
   return new Proxy(Object.create(null),{get(cache,id){
     if(typeof id!=='string'||!/^\d+$/.test(id)||!map[id])return ''
     return cache[id]??=badge(map[id],+id,kind)
   }})
 }
 return {svt:catalogue(Records.db.svt,'svt'),ce:catalogue(Records.db.ce,'ce'),large:catalogue(Records.db.ce,'large'),
   rank:name=>badge({name},0,'rank'),war:{},title:{}}
})()
