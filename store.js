// Store only normalized snapshots. The source export and its credentials never enter IndexedDB.
window.Vault=(()=>{
 let db, memory=new Map()
 const prefs=key=>'archive-v1:'+key
 function get(k,def){try{return JSON.parse(localStorage.getItem(prefs(k)))??def}catch{return def}}
 function set(k,v){try{localStorage.setItem(prefs(k),JSON.stringify(v));return true}catch{return false}}
 async function init(){
  try{db=await new Promise((ok,no)=>{
   const r=indexedDB.open('chaldea-archive',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('masters',{keyPath:'id'})
   r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=no
  })}catch{db=null}
 }
 function run(mode,method,...args){
  if(!db)return Promise.resolve(method==='getAll'?[...memory.values()]:method==='delete'?memory.delete(args[0]):memory.set(args[0].id,args[0]))
  return new Promise((ok,no)=>{
   let tx=db.transaction('masters',mode),r=tx.objectStore('masters')[method](...args)
   tx.oncomplete=()=>ok(r.result);tx.onabort=tx.onerror=()=>no(tx.error)
  })
 }
 async function remove(id){
  await run('readwrite','delete',id)
  if(get('active')===id){
   try{localStorage.removeItem(prefs('active'))}catch{}
  }
 }
 return {init,get,set,persistent:()=>!!db,list:()=>run('readonly','getAll'),save:p=>run('readwrite','put',p),remove}
})()
