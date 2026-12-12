const DB_NAME = 'vocabulary-master';
const VERSION = 1;
const STORES = ['vocabulary','wordProgress','quizHistory','mistakes','bookmarks','sourceConfig'];
let dbPromise;
export function openDB(){
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  if (!dbPromise) dbPromise = new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,VERSION);
    req.onupgradeneeded=()=>{ const db=req.result; STORES.forEach(s=>{ if(!db.objectStoreNames.contains(s)) db.createObjectStore(s,{keyPath:'id'}); }); };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
  return dbPromise;
}
export async function getAll(store){ const db=await openDB(); return new Promise((res,rej)=>{const r=db.transaction(store,'readonly').objectStore(store).getAll(); r.onsuccess=()=>res(r.result||[]); r.onerror=()=>rej(r.error);}); }
export async function put(store,value){ const db=await openDB(); return new Promise((res,rej)=>{const r=db.transaction(store,'readwrite').objectStore(store).put(value); r.onsuccess=()=>res(value); r.onerror=()=>rej(r.error);}); }
export async function putMany(store,values){ const db=await openDB(); return new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite'); values.forEach(v=>tx.objectStore(store).put(v)); tx.oncomplete=()=>res(values); tx.onerror=()=>rej(tx.error);}); }
export async function clearStore(store){ const db=await openDB(); return new Promise((res,rej)=>{const r=db.transaction(store,'readwrite').objectStore(store).clear(); r.onsuccess=()=>res(); r.onerror=()=>rej(r.error);}); }
export async function remove(store,id){ const db=await openDB(); return new Promise((res,rej)=>{const r=db.transaction(store,'readwrite').objectStore(store).delete(id); r.onsuccess=()=>res(); r.onerror=()=>rej(r.error);}); }
export {STORES};
