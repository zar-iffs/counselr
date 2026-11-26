export function canRead(record, userId, legacyOwner = false) {
 if(record.visibility==='shared'&&record.ownerId)return true;
 if(record.ownerId)return !!userId&&record.ownerId===userId;
 return legacyOwner;
}
export function officialSource(source){try{const u=new URL(source);return u.protocol==='https:'&&['moh.gov.my','ginasthma.org','goldcopd.org','cdc.gov'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))}catch{return false}}
export function publicRecord(record){const {ownerId,...safe}=record;return {...safe,visibility:safe.visibility||'private'}}
export function categoryFor(text){
 const s=String(text||'').toLowerCase();
 for(const [pattern,category] of [
  [/tuberc|\btb\b|\btibi\b|rifampicin|rifampin|isoniazid|ethambutol|pyrazinamide|rifapentine|streptomycin/,'Tuberculosis'],
  [/\bprep\b|pre-exposure/,'PrEP / HIV prevention'],
  [/antiretroviral|anti-retroviral|\bhiv\b|abacavir|atazanavir|darunavir|dolutegravir|efavirenz|lopinavir|nevirapine|rilpivirine|zidovudine|lamivudine|tenofovir.*emtricitabine/,'Antiretrovirals'],
  [/insulin|diabet|sglt2|glp-1/,'Insulin & diabetes'],
  [/inhaler|accuhaler|turbuhaler|breezhaler|respimat|ellipta|holding chamber|spacer|asthma|copd/,'Inhalers'],
  [/methadone/,'Methadone'],
  [/warfarin|heparin|anticoag|fondaparinux|apixaban/,'Anticoagulation'],
  [/antibiotic|anti-infect|antimicrobial|antiviral|antifungal|clarithromycin|clofazimine|dapsone|levofloxacin|moxifloxacin|ofloxacin|ribavirin|entecavir|tenofovir|direct.acting antiviral|hepatitis|\binfections?\b/,'Anti-infectives'],
  [/nasal|eye drop|ear drop|throat/,'Drops & ENT'],
  [/nicotine|smoking|varenicline|cytisine|bupropion/,'Smoking cessation'],
  [/cream|topical|ointment|scabies|patch|lotion/,'Topical'],
  [/immunosuppress|tacrolimus|mycophenolate|everolimus|methotrexate|transplant/,'Immunosuppressants'],
  [/epoetin|erythropoietin|darbepoetin|anaemia|anemia|\biron\b|ferrous|deferasirox|deferiprone|desferrioxamine/,'Blood & anaemia'],
  [/phosphate binder|sevelamer|lanthanum|calcium carbonate|bisphosphonate|alendron|ibandron|osteopor/,'Kidney & bone'],
  [/paracetamol|nsaid|cox-2|opioid|morphine|oxycodone|tramadol|analges|\bpain\b/,'Pain relief'],
  [/antidepress|antipsychot|ssri|snri|benzodiazep|lithium|clozapine|mirtazapine|amitriptyline|methylphenidate|dementia|donepezil|rivastigmine|memantine|epilep|seizure|carbamazepine|lamotrigine|valpro|trihexyphenidyl/,'Mental health & neurology'],
  [/hypertens|blood pressure|angina|heart failure|arrhythm|statin|cholesterol|antiplatelet|aspirin|clopidogrel|ticagrelor|beta.blocker|amlodipine|nifedipine|felodipine|diltiazem|verapamil|digoxin|amiodarone|nitrate|diuretic|spironolactone|ace inhibitor/,'Cardiovascular']
 ])if(pattern.test(s))return String(category);
 return 'Other medicines';
}
// Migrate the retired combined topic at read time, preserving explicit custom topics.
export function normalizeCategory(category,title='',content=''){
 if(category==='TB')return 'Tuberculosis';
 if(category!=='TB & infections')return category;
 const primary=categoryFor(title),fallback=primary==='Other medicines'?categoryFor(content):primary;
 return fallback==='Other medicines'?'Anti-infectives':fallback;
}


export function canDeleteTemplate(record,userId){return !!userId&&record.ownerId===userId&&record.visibility==='private'&&record.author!=='KKM-derived library'}

export function topicFor(override,title,content=''){
 const chosen=typeof override==='string'?override.trim():'';
 if(chosen)return normalizeCategory(chosen,title,content).slice(0,80);
 const primary=categoryFor(String(title||''));
 return primary==='Other medicines'?categoryFor(String(content||'')):primary;
}
export function canonicalAuthor(title){return String(title||'').toLowerCase().replace(/[^a-z0-9]/g,'')==='kkspfzariff'?'PF Zariff':title}
export function authorProfiles(profiles){const seen=new Set();return profiles.map(p=>({...p,title:canonicalAuthor(p.title)})).filter(p=>{const key=p.title.trim().toLowerCase();if(seen.has(key))return false;seen.add(key);return true})}

// The library list leaves out the extracted text of other people's shared references; see lib/reference-text.mjs.
export function listedReference(record,userId){
 if(typeof record?.documentText!=='string'||(userId&&record.ownerId===userId))return record;
 const {documentText,...rest}=record;
 return {...rest,documentLength:documentText.length};
}
