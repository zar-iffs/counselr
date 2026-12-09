// Requests go out through the user's own email app. Counselr itself sends nothing.
export const requestEmail='zariff.shahrom@moh.gov.my';
export function requestMessage({checklist,query=''}={}){
 if(checklist)return {subject:`Counselr: update for ${checklist.title}`,body:[`Checklist: ${checklist.title}`,`Current source: ${checklist.sourceName||'not shown'}`,'','What needs updating:','','New guideline or source (title, edition, link and page):','','Please do not include patient details.'].join('\n')};
 const name=query.trim();
 return {subject:name?`Counselr: new checklist for ${name}`:'Counselr: new checklist request',body:[`Medicine, device or topic: ${name}`,'','What the checklist should cover:','','Guideline or source (title, edition, link and page):','','Please do not include patient details.'].join('\n')};
}
export function requestMailto(options){const {subject,body}=requestMessage(options);return `mailto:${requestEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
export function requestText(options){const {subject,body}=requestMessage(options);return `To: ${requestEmail}\nSubject: ${subject}\n\n${body}`}
