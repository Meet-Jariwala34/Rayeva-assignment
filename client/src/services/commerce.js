export const money=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(paise||0)/100);
export const stages=['Packaging','Shipped','On the Way','Delivered'];
export const safeReturn=value=>typeof value==='string'&&/^\/(cart|orders|account|shop(?:\/[a-f0-9]{24})?|user\/chats)(?:\?|$)/.test(value)?value:'/shop';
export function authReturn(path){return '/login?next='+encodeURIComponent(safeReturn(path));}
