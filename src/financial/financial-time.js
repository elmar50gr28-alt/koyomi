// Fixed-offset civil time for reproducible financial charts. No host timezone or DST.
export const FINANCIAL_TIME_ZONES=Object.freeze({
 'Asia/Tokyo':Object.freeze({minutes:540,label:'日本時間（JST / UTC+09:00）'}),
 UTC:Object.freeze({minutes:0,label:'協定世界時（UTC）'})
});
function zoneOf(zone){const item=FINANCIAL_TIME_ZONES[zone];if(!Object.hasOwn(FINANCIAL_TIME_ZONES,zone))throw new RangeError('時間帯は日本時間またはUTCを選んでください。');return item;}
function dayMs(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw new RangeError('日付を確認してください。');
 const ms=Date.parse(day+'T00:00:00Z');
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==day)throw new RangeError('実在する日付を選んでください。');
 return ms;
}
export function financialInstant(day,time='12:00',zone='Asia/Tokyo'){
 const ms=dayMs(day),offset=zoneOf(zone).minutes;
 if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('時刻は00:00〜23:59で指定してください。');
 const [hour,minute]=time.split(':').map(Number);
 return new Date(ms+((hour*60+minute)-offset)*60000);
}
export function financialDateKey(date,zone='UTC'){
 if(!(date instanceof Date)||!Number.isFinite(date.getTime()))throw new RangeError('有効な日付を指定してください。');
 return new Date(date.getTime()+zoneOf(zone).minutes*60000).toISOString().slice(0,10);
}
export function shiftFinancialDay(day,offset){
 if(!Number.isInteger(offset))throw new RangeError('日数を確認してください。');
 return new Date(dayMs(day)+offset*86400000).toISOString().slice(0,10);
}
