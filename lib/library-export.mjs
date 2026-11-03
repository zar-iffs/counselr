export function libraryBackup({items=[],fav=[],profiles=[],userTopics=[],videos=[],personalReferences=[]}){
 return {version:3,favourites:items.filter(t=>fav.includes(t.id)).map(t=>({title:t.title,text:t.text})),templates:items,profiles,topics:userTopics,videos,references:personalReferences};
}
