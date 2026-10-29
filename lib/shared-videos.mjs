// Official bundled videos remain available while account/library requests load or fail.
export function mergeSharedVideos(core, records = []) {
 const videos = new Map(core.map(video => [video.id, video]));
 for (const video of records) if (!videos.has(video.id)) videos.set(video.id, video);
 return [...videos.values()];
}
