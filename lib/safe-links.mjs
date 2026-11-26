// Links shown to users are rebuilt from validated fields, so a stored record cannot point an
// "Open source" or "Watch" link somewhere other than what the record claims to be.
export function safeHttpsUrl(value){
 try{const u=new URL(String(value||''));return u.protocol==='https:'&&!u.username&&!u.password?u.href:undefined}catch{return undefined}
}
export function videoLink(video){
 if(/^[\w-]{10,100}$/.test(video?.playlistId||''))return `https://www.youtube.com/playlist?list=${video.playlistId}`;
 if(/^[\w-]{11}$/.test(video?.videoId||''))return `https://www.youtube.com/watch?v=${video.videoId}`;
 return safeHttpsUrl(video?.url);
}
