// Requests go out through the user's own email app. Counselr itself sends nothing.
export const requestEmail='zariff.shahrom@moh.gov.my';
const footer=['','Please do not include patient details.'];
// kind: 'checklist' (default), 'video' or 'reference'. A checklist argument means "report an update" for that checklist.
export function requestMessage({checklist,query='',kind='checklist'}={}){
 if(checklist)return {subject:`Counselr: update for ${checklist.title}`,body:[`Checklist: ${checklist.title}`,`Current source: ${checklist.sourceName||'not shown'}`,'','What needs updating:','','New guideline or source (title, edition, link and page):',...footer].join('\n')};
 const name=query.trim();
 if(kind==='video')return {subject:name?`Counselr: video suggestion for ${name}`:'Counselr: video suggestion',body:[`Video or playlist link: `,`Medicine, device or topic: ${name}`,'Publisher (e.g. BPF KKM):','','Why it helps counselling:',...footer].join('\n')};
 if(kind==='reference')return {subject:name?`Counselr: reference suggestion for ${name}`:'Counselr: reference suggestion',body:['Reference title and edition:','Publisher:','Link:',`Topic: ${name}`,'','What it adds or updates:',...footer].join('\n')};
 return {subject:name?`Counselr: new checklist for ${name}`:'Counselr: new checklist request',body:[`Medicine, device or topic: ${name}`,'','What the checklist should cover:','','Guideline or source (title, edition, link and page):',...footer].join('\n')};
}
export function requestMailto(options){const {subject,body}=requestMessage(options);return `mailto:${requestEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
export function requestText(options){const {subject,body}=requestMessage(options);return `To: ${requestEmail}\nSubject: ${subject}\n\n${body}`}
// Button and dialog wording per section.
export const requestCopy={
 checklist:{label:'Request a checklist',eyebrow:'GROW THE LIBRARY',title:'Request a checklist',intro:'Missing a medicine, device or topic? Tell us what you need and, if you can, the guideline it should follow.',result:'new checklists appear for everyone'},
 video:{label:'Suggest a video',eyebrow:'COUNSELLING VIDEOS',title:'Suggest a video',intro:'Know a demonstration video or playlist that helps patients? Send the link and the medicine or device it shows. KKM and other official sources are preferred.',result:'added videos appear for everyone'},
 reference:{label:'Suggest a reference',eyebrow:'REFERENCE LIBRARY',title:'Suggest a reference',intro:'Know a newer edition or a guideline that should be here? Send its title, edition and link.',result:'added references appear for everyone'}
};
