// The rendered record lives in a media element so playback can outlive the page's audio context.
export function restoreRecord(storage,tracks){
 try{const s=JSON.parse(storage.getItem('album')||'null'),index=tracks.findIndex(t=>t.id===s?.id);
  return index<0?null:{index,offset:Number.isFinite(s.offset)&&s.offset>=0?s.offset:0,muted:s.muted===true};
 }catch{return null;}
}
export function saveRecord(storage,id,offset,muted){try{storage.setItem('album',JSON.stringify({id,offset,muted}));}catch{}}
export function mediaControls(session,metadata,actions){
 if(!session)return;
 try{session.metadata=metadata;}catch{}
 for(const [name,action] of Object.entries(actions))try{session.setActionHandler(name,action);}catch{}
}
export function linkedRecord(hash,tracks){const match=/^#track=([a-z]+)$/.exec(hash);return match?tracks.findIndex(t=>t.id===match[1]):-1;}
