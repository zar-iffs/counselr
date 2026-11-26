// Smart Tips visibility: the pharmacist's saved choice wins; with no choice yet, tips start hidden on phones.
export const tipsKey='cm-tips';
export function initialTipsOn(saved,isPhone){return saved==='on'?true:saved==='off'?false:!isPhone}
