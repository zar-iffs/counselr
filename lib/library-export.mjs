export function libraryBackup({items=[],fav=[],profiles=[],userTopics=[],videos=[],personalReferences=[]},scope='all'){
 const favourites=items.filter(t=>fav.includes(t.id));
 const selected=scope==='favourites'?favourites:items;
 const references=scope==='favourites'?personalReferences.filter(r=>selected.some(t=>t.referenceId===r.id||(t.source&&t.source===r.url))):personalReferences;
 return {version:3,favourites:favourites.map(t=>({title:t.title,text:t.text})),templates:selected,profiles:scope==='favourites'?[]:profiles,topics:scope==='favourites'?[...new Set(selected.map(t=>t.category).filter(Boolean))]:userTopics,videos:scope==='favourites'?[]:videos,references};
}
