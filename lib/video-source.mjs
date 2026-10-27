import {categoryFor} from './content-policy.mjs';
export function videoSource(value){
 const u=new URL(value);if(u.protocol!=='https:')throw Error('Use an HTTPS video URL.');
 const host=u.hostname.replace(/^www\./,'').replace(/^m\./,'');
 let videoId='',playlistId='';
 if(['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
  playlistId=u.searchParams.get('list')||'';
  videoId=host==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.pathname.startsWith('/shorts/')||u.pathname.startsWith('/embed/')?u.pathname.split('/')[2]:u.searchParams.get('v')||'';
  if(videoId&&!/^[\w-]{11}$/.test(videoId))throw Error('This YouTube video ID is not valid.');
  if(playlistId&&!/^[\w-]{10,100}$/.test(playlistId))throw Error('This YouTube playlist ID is not valid.');
  if(!videoId&&!playlistId)throw Error('Paste a YouTube video or playlist URL.');
  return {url:playlistId?`https://www.youtube.com/playlist?list=${playlistId}`:`https://www.youtube.com/watch?v=${videoId}`,videoId,playlistId};
 }
 return {url:u.href,videoId,playlistId};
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
