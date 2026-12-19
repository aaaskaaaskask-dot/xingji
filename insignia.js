// Monoline motifs from the story worksheet, drawn on the same 32 unit grid.
window.Insignia=(()=>{
 const motifs={
  story6:'M1 11l6-4 6 2m-10 9 4 2m23-10-5-3-5 2M7 7l-4 12m22-12 4 12-4 2M8 20l8 6q2 1 4-1l5-6-8-7-5 4q-4 0-3-3l5-5h6l4 2M12 18l7 7m-3-9 6 6',
  story7:'M3 7h26v20H3zM12 7V4h8v6h-8V7m2 16v-10l-6 7h8m5-2c-4-3-2-6 1-6s5 3 1 6c5 3 2 6-1 6s-6-3-1-6h2',
  story8:'M5 27l6-6M6 16l10 10M11 18L24 4l5-1-1 5-14 13M14 19L26 6M3 22l7 7m-7-4v4h4M5 11l-3-2 3-2 1-4 2 4 3 2-4 1z',
  story9:'M2 26h28M4 25V11h4v4h4V8h3v4h3V8h3v7h4v-4h3v14M13 26v-6q3-4 6 0v6M7 19h2m14 0h2M10 5h12',
  story10:'M5 5l11 9 8-6m-8 6-2 8m0-5 7 4m-6-3-7 5M15 24a2 2 0 1 1-4 0 2 2 0 0 1 4 0M3 13l4 3M21 3l-5 4m12 10-4 9',
  story11:'M16 3L5 7v9q1 9 11 14 10-5 11-14V7ZM16 9v13m-6-10 12 7m0-7-12 7m4-9 2 2 2-2m-4 11 2-2 2 2',
  story12:'M9 17L7 7q0-3 3-3h11q3 0 3 3l-2 10M7 17h17v4H7zM15 21v6m-8 2 8-2 9 2M3 12h4m-2 0v7h2m16-7h5m-2 0v7h-2',
  story13:'M12 10q-1-8 4-8t4 8l-2 3h-4zM6 29l1-11 6-5m6 0 6 5 1 11M4 23l8-4 5 2 10-4M12 21l1 8m7-9-1 9',
  story14:'M2 25l9-13 6 8 5-5 8 10M8 17l3 1 3-2m0-3a5 5 0 0 1 10 0M19 2v3m6 1 2-2M13 6l-2-2M5 28h21',
  story15:'M3 29l8-26m-3 26 6-26m15 26L21 3m3 26L18 3M8 14l3 1m-5 5 4 2m-6 3 5 2m15-13-3 1m5 5-4 2m6 3-5 2',
  story16:'M7 23q0-3 5-7 4-5 8 0 11 10 1 10l-5-1c-5 1-9 3-9-2ZM6 16q-5-2-3-6 4-2 5 4zM12 12q-5-1-3-8 5-1 5 6zM20 12q5-1 3-8-5-1-5 6zM26 16q5-2 3-6-4-2-5 4z',
  story17:'M19 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 10l-2 8-7 3-4-2m11-1 8 4 6-2M5 6l9 7 5-1 8-9M12 27h8m-5 2h3',
  story18:'M6 28 23 9m-3 3q-1-6 8-9-1 8-8 9ZM14 18q-6-6 0-13 3 6 0 13Zm-5 5q-6-5-1-12 4 6 1 12Zm5-5q6-3 13 0-7 6-13 0Zm-5 5q6-2 12 1-6 5-12-1Z',
  story19:'M3 7l11-2-2 8 3 7-3 7-9 1zM20 4l9-1v22l-11 2 2-7-3-7zM5 23q4-10 7-1M10 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 21q3-11 6-2m-1-8a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  story20:'M5 28l-2-2 8-8 3 3zM9 15l8 8M12 17 26 3l3 1-1 4-14 12m5-6 4-3M4 29l-2-2',
  story21:'M2 21l6 6h16l6-6H2ZM16 20V3l7 2-7 2M12 7 5 17h7l-2-4 3 1zm7 2 7 8-5-1-2 2zM8 30h16',
  story22:'M4 28 22 10l1-4 7-4-4 7-4 1M6 21l5 5M5 16C-6 6 18 1 24 13S8 32 5 21m5-13 1-6 2 5 5 1-5 1-2 5z',
  story23:'M2 25l7-8-1-9q1-2 3 1l2 4 3-10q2-2 2 1l-1 8 5-8q3-1 1 3l-3 7 6-5q3 0 1 2l-5 7-5 5-7 6M12 18l4-3 2 3-4 3zM2 19l3 1-2-6m14 15 5-3 5 2-1-5 4-4',
  story24:'M9 29 17 14C5 4 25-2 25 8c0 7-10 8-8 1q1-4 4-2M11 19l6 3M4 8l3-1 1-4 1 4 3 1-3 1-1 3-1-3z',
  story25:'M2 8l11 4 5 8 4-13 7-5-3 10-2-1-2 11-7 8-1-6-6-9zM5 22l10 4M10 5l4 5m10 9 5-3m-7 9 6-1',
  story26:'M6 21h20m-17 6 15-5m-16 0 15 5M14 19c-9-1 0-11 0-11l1 4c4-2 4-6 3-10 9 10 6 15 2 17M2 11h6m17 4h5M3 16h3',
  story27:'M2 7q8 1 11 7l1-4 2 2 2-2 1 4q3-6 11-7l-2 12q-4-4-7 2-3-2-5 5-2-7-5-5-3-6-7-2zM13 15l3 4 3-4',
  story28:'M9 18C1 5 30 2 23 18l-3 2v4h-8v-4zM12 15h1m6 0h1M16 21v3m-7-7-7 5 1-5-1-5 6 3m15 2 7 5-1-5 1-5-6 3',
  story29:'M2 16a14 14 0 1 0 28 0 14 14 0 1 0-28 0M5 16a11 11 0 1 0 22 0 11 11 0 1 0-22 0M16 5 6 21h20ZM16 27 6 11h20ZM14 16l2-3 2 3-2 3z',
  story30:'M16 3 7 16h5L5 24h22l-7-8h5ZM16 19v11m-9-9H2l5-9 2 2m16 7h5l-5-9-2 2',
  story31:'M2 11l10 2 4-9 4 9 10-2-4 9-6 1-4 7-4-7-6-1ZM5 15l8 2 3-5 3 5 8-2m-11 3v5',
  story32:'M16 2l3 11 11 3-11 3-3 11-3-11-11-3 11-3zM4 5l4 4m16 15 4 4M5 27l4-4M24 8l4-4'
 }
 // Beast crests pair distinct silhouettes with the numbered seat.
 const crest={
   beast1:'M16 5V1M8 7 6 3m18 4 2-4M3 12l-2-2m28 2 2-2M5 18a11 11 0 1 0 22 0 11 11 0 1 0-22 0M12 10q4-2 8 0',
   beast2:'M11 11C5 10 4 6 6 2-2 6 2 15 6 17L9 24l7 5 7-5 3-7c5-3 7-11 0-15 2 4 1 8-5 9M4 26q4-2 7 1m10 0q3-3 7-1',
   beast3r:'M4 13 2 7l9 4 5-9 5 9 9-4-2 6M4 16Q3 27 16 30q13-3 12-14M5 22l-4-3 2 7 9 2m15-6 4-3-2 7-9 2',
   beast3l:'M16 11C1-4-7 16 16 30 39 16 31-4 16 11ZM13 4l3-3 3 3m7 19 4 5m-28 0 4-5',
   beast4:'M16 30 6 22 5 12l-3-9 9 9 5-3 5 3 9-9-3 9-1 10ZM4 19 1 15l1 7 7 6m19-9 3-4-1 7-7 6',
   beast6s:'M2 13l4 11 10 6 10-6 4-11-7-3 5-8-8 4-4 5-4-5-8-4 5 8zM2 17l-1 7 6 5m23-12 1 7-6 5'
 }
 const other={grails:'prize',bond:'heart',hundred:'rose',hard:'prize',firstGrand:'svt',grand:'all',login:'clock',login3:'moon',ten:'star'}
 return m=>{
   let body
   if(m.number){
     const size=m.number.includes('/')?8:10
     body='<path d="'+crest[m.key]+'"/><text x="16" y="21" text-anchor="middle" font-family="Georgia,serif" font-size="'+size+'" font-weight="bold" stroke="none" fill="currentColor">'+m.number+'</text>'
   }else if(m.key.startsWith('events')){
     body='<path d="M2 4h28M5 4v20l11 6 11-6V4M3 2v5m26-5v5M11 8h10"/><text x="16" y="21" text-anchor="middle" font-size="10" font-family="Georgia,serif" font-weight="bold" stroke="none" fill="currentColor">'+m.key.slice(6)+'</text>'
   }else if(motifs[m.key])body='<path d="'+motifs[m.key]+'"/>'
   else return '<svg aria-hidden="true"><use href="#'+(other[m.key]||'festival')+'"/></svg>'
   return '<svg aria-hidden="true" viewBox="0 0 32 32">'+body+'</svg>'
 }
})()
