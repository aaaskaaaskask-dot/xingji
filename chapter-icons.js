// Chapter emblems use the original CN map banner where a separate emblem
// is unavailable. The viewBox and silhouette are in 450 × 134 banner pixels.
// Keep the SVG definitions outside the virtualized list to avoid duplicate IDs.
window.ChapterIcons=(()=>{
 const fragments={
  307:['163 13 117 117','M221 17L226 20 235 43 250 36 246 56 276 57 277 60 251 79 269 91 268 94 251 95 257 121 253 124 231 109 223 126 218 126 211 109 189 124 185 122 191 95 174 94 173 91 191 79 164 59 166 56 197 56 192 36 206 43 216 19Z'],
  309:['34 6 115 116','M66 12Q76 11 79 24 Q90 16 98 19Q103 18 102 11Q114 5 109 28 Q124 38 134 28 Q136 40 125 45 Q135 50 136 61 L144 68 Q136 75 126 69 Q129 86 122 94 L132 100 Q117 108 106 103 Q97 104 99 119 Q88 123 85 106 Q74 101 59 111 Q54 106 61 94 Q49 78 38 81 Q40 70 54 70 Q48 54 40 44 Q43 39 57 45 Q56 31 66 29 Q71 23 61 16Z M69 58Q72 39 87 42Q110 38 114 61Q115 87 90 87 Q68 83 69 58Z'],
  310:['144 -9 155 155','M147 84L158 82 163 65 169 78 172 52 176 51 182 27 188 33 190 12 195 11 199 22 202 8 207 8 211 42Q219 24 230 33L235 47 238 8 243 8 246 19 249 12 254 12 256 33 262 26 268 55 272 51 276 81 282 65 287 82 297 84 286 91 283 99 275 97 270 101 265 98Q276 118 245 112L222 122 197 112Q168 118 179 98L174 101 167 97 160 100 155 90Z'],
  311:['36 13 111 111','M91 21 Q104 19 111 25 L128 35 138 51 143 72 139 91 141 100 128 101 126 108 91 117 53 108 52 101 41 100 42 91 Q30 64 54 39 L67 30Z'],
  402:['305 8 118 118','M322 53A42 42 0 1 1 381 94Q386 123 364 124Q341 124 346 94Q326 83 322 64Q313 60 322 53Z'],
  403:['41 13 109 110','M54 45Q43 25 56 29Q67 8 79 18Q70 26 84 28L91 42 85 30Q99 33 93 50Q79 62 95 76 Q112 62 98 50Q95 33 108 30L102 45 109 29Q123 26 112 18Q126 8 135 29Q149 26 137 45L145 69Q149 78 136 90L128 87Q141 115 120 117L111 111 Q105 118 112 121Q94 120 98 99L93 99Q97 118 80 121Q88 108 76 111Q55 121 60 97L65 87 55 89 Q40 82 48 65Z'],
  404:['305 11 117 117','M359 18L364 16 372 21 373 27 381 32 381 38 388 44 388 49 394 54 394 67 401 72 401 103 394 100 391 113 386 111 384 119 378 118 374 126 352 126 349 117 342 119 340 111 336 113 333 101 326 102 326 72 334 66 334 53 340 49 340 43 347 38 347 31 354 26Z'],
  405:['33 6 125 125','M35 50Q58 57 75 51L74 37 66 18Q69 11 83 20L95 28 109 19Q131 7 119 28L114 52Q132 57 155 49Q154 60 143 64L135 72 125 73 133 83 115 82Q126 99 118 107Q107 124 96 119Q79 125 69 105Q66 97 75 82L57 83 65 72Q40 69 35 50Z']
 }
 const independent=new Set([201,202,203,204,301,302,303,304,305,306,308])
 // The two introductory Ordeal Call records lack a separate map crest.
 // Reuse the shard motif printed above the CN prologue title.
 const shards='<clipPath id="cut-ordeal"><path d="M249 109L252 116 249 123 246 116Z M265 104L268 109 265 114 262 109Z M260 116L264 123 260 131 257 123Z"/></clipPath>'
 const definitions=shards+Object.entries(fragments).map(([id,[,path]])=>
   '<clipPath id="cut-'+id+'"><path clip-rule="evenodd" d="'+path+'"/></clipPath>').join('')
 if(typeof document!=='undefined')document.body.insertAdjacentHTML('beforeend',
   '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>'+definitions+'</defs></svg>')
 function render(e,art,image){
   if(!['story','side','challenge'].includes(e.type)||!(e.war<500))return ''
   const war=e.questId===4000600?406:e.war
   let body='',cls=''
   if(war>=100&&war<=108){
     const i=war-100
     body='<span style="background-position:'+((i%3)*50)+'% '+(Math.floor(i/3)*50)+'%"></span>'
     cls=' first-arc'
   }else if(independent.has(war)){
     body=image('ui/mini-'+war+'.webp')
     if(war>300)cls=' lostbelt'
   }else if(fragments[war]){
     const [view]=fragments[war]
     body='<svg viewBox="'+view+'"><image clip-path="url(#cut-'+war+')" width="450" height="'+(war===309?139:134)+'" preserveAspectRatio="none" href="'+art.war[war]+'"/></svg>'
   }else if(war===400||war===401){
     body='<svg viewBox="243 102 29 31"><image clip-path="url(#cut-ordeal)" width="800" height="300" href="'+art.title[400]+'"/></svg>'
   }else if([300,406,407].includes(war)){
     body=image('ui/mini-300.webp')
     cls=' chaldea'
   }else return ''
   return '<span aria-hidden="true" data-war="'+war+'" class="book chapter-symbol'+cls+'">'+body+'</span>'
 }
 return {render}
})()
