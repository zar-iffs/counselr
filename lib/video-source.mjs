import {categoryFor} from './content-policy.mjs';
export function videoSource(value){
 let u;try{u=new URL(value)}catch{throw Error('Enter a valid HTTPS YouTube video or playlist URL.')}if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a public HTTPS YouTube video or playlist URL.');
 const host=u.hostname.replace(/^www\./,'').replace(/^m\./,'');
 let videoId='',playlistId='';
 if(['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
  if(host==='youtu.be'&&!/^\/[\w-]{11}\/?$/.test(u.pathname))throw Error('Use a youtu.be link containing one valid video ID.');
  if(host!=='youtu.be'&&!['/watch','/playlist','/watch/','/playlist/'].includes(u.pathname)&&!/^\/(shorts|embed|live)\/[\w-]{11}\/?$/.test(u.pathname))throw Error('Use a YouTube watch, Shorts, live video or playlist link.');
  playlistId=u.searchParams.get('list')||'';
  videoId=host==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.pathname.startsWith('/shorts/')||u.pathname.startsWith('/embed/')||u.pathname.startsWith('/live/')?u.pathname.split('/')[2]:u.searchParams.get('v')||'';
  if(videoId&&!/^[\w-]{11}$/.test(videoId))throw Error('This YouTube video ID is not valid.');
  if(playlistId&&!/^[\w-]{10,100}$/.test(playlistId))throw Error('This YouTube playlist ID is not valid.');
  if(!videoId&&!playlistId)throw Error('Paste a YouTube video or playlist URL.');
  return {url:playlistId?`https://www.youtube.com/playlist?list=${playlistId}`:`https://www.youtube.com/watch?v=${videoId}`,videoId:playlistId?'':videoId,playlistId};
 }
 throw Error('Unsupported link. Use a YouTube watch, Shorts, youtu.be or playlist URL.');
}
export function playlistItems(html){
 const found=new Map();
 const re=/"playlistVideoRenderer"\s*:/g;let m;
 while((m=re.exec(html))&&found.size<100){
  let start=html.indexOf('{',m.index+m[0].length),depth=0,quoted=false,escape=false,end=start;
  for(;end<html.length;end++){const c=html[end];if(escape){escape=false;continue}if(c==='\\'&&quoted){escape=true;continue}if(c==='"'){quoted=!quoted;continue}if(!quoted){if(c==='{')depth++;if(c==='}'&&!--depth)break}}
  try{const r=JSON.parse(html.slice(start,end+1)),id=r.videoId,title=r.title?.runs?.map(x=>x.text).join('')||r.title?.simpleText;if(id&&title&&/^[\w-]{11}$/.test(id))found.set(id,{title,videoId:id,playlistId:'',url:`https://www.youtube.com/watch?v=${id}`,category:categoryFor(title)})}catch{}
 }
 return [...found.values()];
}
export function videoEmbed(video){if(video.videoId&&/^[\w-]{11}$/.test(video.videoId))return `https://www.youtube-nocookie.com/embed/${video.videoId}`;if(video.playlistId&&/^[\w-]{10,100}$/.test(video.playlistId))return `https://www.youtube-nocookie.com/embed/videoseries?list=${video.playlistId}`;return '';}
