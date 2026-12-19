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
 // Read and merge in one transaction so a backup preview cannot silently
 // overwrite a later note edit or resurrect a removed account in another tab.
 function updateNotes(id,merge){
  function apply(row){
   if(!row)throw Error('档案已移除，请重新导入统计 JSON。')
   return {...row,prefs:{...row.prefs,notes:merge(row.prefs?.notes)}}
  }
  if(!db){memory.set(id,apply(memory.get(id)));return}
  return new Promise((ok,no)=>{
   const tx=db.transaction('masters','readwrite'),store=tx.objectStore('masters')
   const get=store.get(id)
   let reason
   get.onsuccess=()=>{
    try{store.put(apply(get.result))}
    catch(err){reason=err;tx.abort()}
   }
   tx.oncomplete=()=>ok()
   tx.onabort=()=>no(reason||Error('保存失败，请检查浏览器可用空间后重试。'))
  })
 }
 return {init,get,set,persistent:()=>!!db,list:()=>run('readonly','getAll'),save:p=>run('readwrite','put',p),remove,updateNotes}
})()
