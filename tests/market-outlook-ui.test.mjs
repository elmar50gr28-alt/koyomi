import assert from 'node:assert/strict';
import {setupMarketOutlook} from '../src/financial/market-outlook-page.js';
class Element{
 constructor(){this.value='';this.textContent='';this.hidden=false;this.listeners={};this.children=[];this.files=[];}
 append(...children){this.children.push(...children);}replaceChildren(){this.children=[];}addEventListener(type,fn){this.listeners[type]=fn;}setAttribute(k,v){this[k]=v;}
}
const names=['momentumResult','momentumHeading','momentumChange','momentumDate','momentumScale','momentumFactors','outlookMarket','outlookHorizon','outlookDate','outlookDateLabel','outlookRun','outlookRefresh','outlookCSV','outlookStatus','outlookSource','outlookResult','outlookHeading','outlookDirection','outlookReason','outlookAnchor','outlookIndicators','outlookAnalogs','outlookValidation','outlookValidationDetail','outlookCases'];
const elements=Object.fromEntries(names.map(n=>[n,new Element()]));elements.outlookMarket.value='nikkei';elements.outlookHorizon.value='5';
const rows=[];let price=100,date=new Date('2023-01-02');
while(rows.length<600){if(![0,6].includes(date.getUTCDay())){const i=rows.length;price*=Math.exp(.0001+.006*Math.sin(i/14));rows.push({date:date.toISOString().slice(0,10),close:price});}date=new Date(+date+86400000);}
const data={market:'nikkei',instrument:'NIKKEI225',source:'検証用の日次終値',rows};
const map=new Map([['koyomi-market-outlook-v1-nikkei',JSON.stringify(data)]]),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const nav={onLine:false};let fetches=0;
const controller=setupMarketOutlook({document:{getElementById:id=>elements[id],createElement:()=>new Element()},store,navigator:nav,fetchMarket:async()=>{fetches++;return data;}});
elements.outlookDate.value=rows.at(-1).date;controller.run();
assert.equal(elements.outlookResult.hidden,false);assert.equal(elements.outlookIndicators.children.length,6);assert.equal(elements.momentumResult.hidden,false);assert.equal(elements.momentumScale.children.length,7);assert.match(elements.outlookHeading.textContent,/日経平均/);assert.match(elements.outlookSource.textContent,/検証用/);
elements.outlookHorizon.value='20';elements.outlookHorizon.listeners.change();assert.match(elements.outlookHeading.textContent,/20取引日/);
elements.outlookMarket.value='nasdaq';elements.outlookMarket.listeners.change();assert.equal(elements.outlookResult.hidden,true);assert.match(elements.outlookStatus.textContent,/取得するか/);assert.equal(elements.momentumResult.hidden,true);
await controller.refresh();assert.equal(fetches,0,'offline does not request external data');
elements.outlookMarket.value='nikkei';elements.outlookMarket.listeners.change();assert.equal(elements.outlookResult.hidden,false);
elements.outlookDate.value='';controller.run();assert.equal(elements.outlookResult.hidden,true);assert.match(elements.outlookStatus.textContent,/計算できません/);
elements.outlookDate.value=rows.at(-1).date;
const text='Date,Close\n'+rows.map(r=>r.date+','+r.close).join('\n');elements.outlookCSV.files=[{name:'nikkei.csv',size:text.length,text:async()=>text}];await elements.outlookCSV.listeners.change();
assert.match(elements.outlookSource.textContent,/手動CSV/);assert.equal(elements.outlookResult.hidden,false);
elements.outlookCSV.files=[{name:'bad.csv',size:5,text:async()=>'wrong'}];await elements.outlookCSV.listeners.change();assert.equal(elements.outlookResult.hidden,true);assert.match(elements.outlookStatus.textContent,/CSVを読み込めません/);
assert.match(elements.outlookSource.textContent,/取得時刻/);
nav.onLine=true;
controller.refreshIfDue();
await new Promise(r=>setTimeout(r,0));
assert.equal(fetches,0,'recent CSV is not immediately replaced');
// A separate online startup with old stored history must attempt refresh once.
let refreshCount=0;
const onlineController=setupMarketOutlook({document:{getElementById:id=>elements[id],createElement:()=>new Element()},store:{getItem:k=>k.endsWith('nikkei')?JSON.stringify(data):null,setItem(){}},navigator:{onLine:true},fetchMarket:async()=>{refreshCount++;throw new Error('provider offline');}});
await new Promise(r=>setTimeout(r,0));
assert.equal(refreshCount,1);
onlineController.refreshIfDue();assert.equal(refreshCount,1,'failed requests are throttled');
onlineController.destroy();controller.destroy();
console.log('Market outlook UI: offline restored prices, market isolation, horizon/date changes, CSV import and invalidation passed');
