import {readStockSymbolic} from '../src/financial/stock-reading-core.js';
import {formatDatesInText} from '../src/shared/japanese-date-display.js';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
const economicData=JSON.parse(readFileSync(new URL('../data/financial/economic-calendar.json',import.meta.url),'utf8'));
if(!globalThis.crypto)globalThis.crypto=webcrypto;
class Element{
 constructor(){
  this.textContent='';this.value='';this.hidden=false;this.dataset={};this.listeners={};this.children=[];
  this.attributes={};this.files=[];this.type='button';
 }
 addEventListener(type,fn){this.listeners[type]=fn;}
 append(...elements){this.children.push(...elements);}
 replaceChildren(...elements){this.children=elements;}
 setAttribute(key,value){this.attributes[key]=value;}
 focus(){this.focused=true;}
 select(){this.selected=true;}
 scrollIntoView(){this.scrolled=true;}
}
const keys=['stockOutlookResult','stockOutlookSource','stockOutlookStatus','stockOutlookRun','stockOutlookHorizon','stockOutlookHeading','stockOutlookDirection','stockOutlookReason','stockOutlookAnchor','stockOutlookIndicators','stockOutlookAnalogs','stockOutlookValidation','stockOutlookValidationDetail','stockOutlookCases','economicValuesLoad','economicValuesFrameHost','economicValuesStatus','economicValuesCountry','economicCalendarList','economicCalendarMore','economicCalendarRange','economicCalendarStatus','economicCalendarCoverage','economicCalendarCountry','economicCalendarDays','economicCalendarRefresh','stockDateDisplay','stockReferenceDateDisplay','stockQuery','stockSearchStatus','stockResults','stockManualCode','stockManualName',
 'stockManualSave','stockReading','selectedStockName','selectedStockCode','selectedStockSector',
 'selectedStockSource','stockFavorite','stockDate','stockReferenceType','stockReferenceDate',
 'stockRead','stockStatus','stockForecast','stockForecastHeading','stockBasis','stockMonths','stockReferenceExplanation',
 'stockNumerology','stockNumerologyText','stockNumerologyReason','stockTarotDraw','stockTarotResult',
 'stockCSV','stockPriceStatus','stockPriceResult','stockLastClose','stockPriceDate','stockPriceWarning'];
const els=Object.fromEntries(keys.map(k=>[k,new Element()]));
const descendants=element=>element.children.flatMap(child=>[child,...descendants(child)]);
const byClass=(element,name)=>descendants(element).find(child=>child.className===name);
els.stockSearchRead=new Element();els.stockQuickChoices=new Element();
for(const key of ['stockPeriodControls','stockPeriodStatus','stockChangeSelection','stockSearchPanel'])els[key]=new Element();
for(const key of ['stockEditSettings','stockReferenceSettings','stockCompanySettings'])els[key]=new Element();
els.stockReferenceType.value='listing';els.stockOutlookHorizon.value='5';
els.economicValuesCountry.value='all';els.economicCalendarCountry.value='all';els.economicCalendarDays.value='30';
const storage=new Map(),originals=Object.fromEntries(
 ['document','window','navigator','fetch','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const declare=(name,value)=>Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});
const start=new Date('2026-01-01T12:00:00Z');
const diff=d=>(d-start)/86400000;
const longs={Mercury:50,Venus:60,Mars:20,Jupiter:220,Saturn:300,Uranus:15,Neptune:35,Pluto:235};
const astrology={
 Body:Object.fromEntries(Object.keys(longs).map(k=>[k,k])),
 SunPosition:d=>({elon:(100+diff(d))%360}),
 EclipticGeoMoon:d=>({lon:(90+diff(d)*12)%360}),
 GeoVector:(body,date)=>({body,date}),
 Ecliptic:v=>({elon:longs[v.body]})
};
const fakeCSV=['コード,銘柄名,33業種区分'];
for(let i=1300;i<2400;i++)fakeCSV.push(i+',企業'+i+',業種未分類');
declare('document',{getElementById:id=>els[id],createElement:()=>new Element()});
declare('window',{Astronomy:astrology,location:{search:'?code=6480'}});
declare('navigator',{serviceWorker:{register:async()=>{}}});
declare('localStorage',{getItem:k=>storage.get(k)||null,
 setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)});
declare('fetch',async(url,opts)=>{
 if(String(url).includes('/data/financial/economic-calendar.json'))return {ok:true,json:async()=>economicData};
 assert.ok(url.includes('ticker-master-japan'));
 assert.equal(opts.credentials,'omit');
 return {ok:true,headers:{get:()=>null},text:async()=>fakeCSV.join('\n')};
});
try{
 await import('../src/financial/stock-reading-page.js?test-ui');
 assert.equal(els.stockReading.hidden,false,'query parameter selects the known equity');
 assert.equal(els.selectedStockCode.textContent,'6480');
 assert.equal(els.selectedStockName.textContent,'日本トムソン');
 assert.equal(els.stockForecast.hidden,false);
 assert.equal(els.stockMonths.children.length,3);
 assert.deepEqual(els.stockMonths.children.map(x=>x.hidden),[false,true,true]);
 assert.deepEqual(els.stockPeriodControls.children.map(x=>x.attributes['aria-pressed']),['true','false','false']);
 els.stockPeriodControls.children[2].listeners.click();
 assert.deepEqual(els.stockMonths.children.map(x=>x.hidden),[true,true,false]);assert.match(els.stockPeriodStatus.textContent,/6480.*61〜90日後/);
 assert.equal(els.stockPeriodControls.children[2].attributes['aria-controls'],els.stockMonths.children[2].id);
 els.stockDate.listeners.change();assert.deepEqual(els.stockMonths.children.map(x=>x.hidden),[true,true,false],'date/settings updates preserve the chosen period');
 const initialDate=els.stockDate.value;els.stockDate.value='';els.stockDate.listeners.change();
 assert.equal(els.stockForecast.hidden,true);assert.match(els.stockStatus.textContent,/鑑定できません/);
 els.stockQuery.value='6480';els.stockSearchRead.listeners.click();assert.equal(els.selectedStockName.focused,true,'invalid date keeps focus near editable settings instead of hidden results');
 els.stockDate.value=initialDate;els.stockDate.listeners.change();assert.equal(els.stockForecast.hidden,false);
 assert.ok(els.stockMonths.children.every(card=>card.children.some(child=>child.className==='financial-translation'&&child.children.some(part=>part.textContent.includes('今回の読みでは')))));
 assert.match(els.stockBasis.textContent,/コード数秘/,'unknown founding date is not fabricated');
 assert.match(els.stockForecastHeading.textContent,/日本トムソンの鑑定結果/);
 assert.ok(byClass(els.stockMonths.children[0],'period-number'));
 const firstCardNumerology=byClass(els.stockMonths.children[0],'period-number').textContent;
 assert.ok(els.stockMonths.children.every(el=>descendants(el).some(child=>
   child.className==='market-context')),
   'universal market astrology is labeled as shared context, not a company-specific result');
 assert.equal(String(els.stockNumerology.textContent),'9','ticker-based numerology is separate');
 assert.ok(els.stockQuickChoices.children.some(section=>section.children[0].textContent==='最近見た銘柄'));
 assert.ok(els.stockQuickChoices.children.some(section=>section.children[0].textContent==='銘柄を選んですぐ鑑定'));
 els.stockQuery.value='トヨタ自動車';els.stockSearchRead.listeners.click();
 assert.equal(els.selectedStockCode.textContent,'7203');assert.equal(els.stockForecast.hidden,false);
 assert.equal(els.stockForecastHeading.focused,true);assert.equal(els.stockForecast.scrolled,true);
 assert.deepEqual(els.stockMonths.children.map(x=>x.hidden),[false,true,true],'a new stock starts at the first period');
 els.stockChangeSelection.listeners.click();assert.equal(els.stockQuery.focused,true);assert.equal(els.stockQuery.selected,true);assert.equal(els.stockSearchPanel.scrolled,true);
 els.stockEditSettings.listeners.click();assert.equal(els.stockDate.focused,true);assert.equal(els.stockReferenceSettings.open,true);assert.equal(els.stockCompanySettings.scrolled,true);
 els.stockQuery.value='ソフトバンク';els.stockQuery.listeners.keydown({key:'Enter',isComposing:true});
 assert.equal(els.selectedStockCode.textContent,'7203','IME confirmation does not submit');
 els.stockQuery.value='企業13';els.stockSearchRead.listeners.click();
 // Packaged catalog has no such names until the asynchronous online refresh.
 assert.equal(els.selectedStockCode.textContent,'7203');
 els.stockQuery.value='日本トム';els.stockSearchRead.listeners.click();
 assert.equal(els.selectedStockCode.textContent,'6480','a unique partial name can be submitted directly');
 const shortcut=els.stockQuickChoices.children.find(section=>section.children[0].textContent==='最近見た銘柄').children[1].children.find(button=>button.children[0].textContent==='7203');
 shortcut.listeners.click();assert.equal(els.selectedStockCode.textContent,'7203');
 els.stockQuery.value='６４８０';els.stockQuery.listeners.keydown({key:'Enter'});
 assert.equal(els.selectedStockCode.textContent,'6480');
 assert.deepEqual(JSON.parse(storage.get('koyomi-stock-reading-recent-v1')).slice(0,2),['6480','7203']);
 els.stockReferenceDate.value='2020-01-01';
 els.stockReferenceDate.listeners.change();
 assert.match(els.stockBasis.textContent,/企業の上場日/);
 const currentReading=readStockSymbolic({stock:{code:'6480',name:'日本トムソン'},asOfDate:els.stockDate.value,referenceDate:'2020-01-01',astronomy:astrology});
 for(const [i,period]of currentReading.periods.entries()){
  const card=els.stockMonths.children[i];
  assert.ok(byClass(card,'period-calculation').children.some(child=>child.textContent.startsWith('企業占星術：')));
  assert.equal(byClass(card,'period-astrology-basis').textContent,period.astrologySummary.text,'point totals and distinct-day counts remain available');
  assert.ok(byClass(card,'period-number').textContent.includes('数秘の見立て：'+period.codeCycle.mood));
  assert.ok(byClass(card,'period-example').textContent.length>35,'concrete document-reading examples are visible without opening details');
  assert.match(byClass(card,'period-subject').textContent,/6480.*日本トムソン/);
  assert.equal(byClass(card,'period-calculation').attributes.open,undefined);
  assert.ok(descendants(card).some(x=>x.className==='method-symbol-reading'&&x.textContent.includes('固定のテーマ')));
  if(period.astrologyEvidence.length)assert.ok(descendants(card).some(x=>x.className==='method-symbol-reading'&&x.textContent.includes('企業基準日')));
  assert.ok(byClass(card,'method-document-question').textContent.includes('問い：'));
  const guide=byClass(card,'method-document-guide');assert.equal(guide.attributes.open,undefined);
  assert.ok(byClass(card,'method-more'));assert.equal(byClass(card,'method-more').attributes.open,undefined);
  assert.deepEqual(descendants(guide).filter(x=>x.textContent==='見る資料の例'||x.textContent==='比べるポイント'||x.textContent==='言葉の意味'||x.textContent==='分からない時').length,4);
  for(const ground of period.grounds)assert.ok(descendants(card).some(child=>child.textContent===formatDatesInText(ground)),'all calculated grounds remain available');
 }
 assert.equal(els.stockReferenceDateDisplay.textContent,'2020-01-01（令和2年1月1日）');
 els.stockReferenceDate.value='1989-01-08';
 els.stockDate.value='2019-04-29';els.stockDate.listeners.change();
 assert.match(els.stockStatus.textContent,/2019-04-29（平成31年4月29日）/);
 assert.match(els.stockMonths.children[0].children[0].textContent,/2019-05-29（令和元年5月29日）/);
 els.stockDate.value='2019-05-01';els.stockDate.listeners.change();
 assert.equal(els.stockDateDisplay.textContent,'2019-05-01（令和元年5月1日）');
 els.stockReferenceDate.value='';els.stockReferenceDate.listeners.input();
 assert.equal(els.stockReferenceDateDisplay.textContent,'');
 assert.match(els.stockBasis.textContent,/企業の上場日/);
 els.stockFavorite.listeners.click();
 assert.equal(els.stockFavorite.attributes['aria-pressed'],'true');
 const favoriteSection=els.stockQuickChoices.children.find(section=>section.children[0].textContent==='お気に入り');
 assert.equal(favoriteSection.children[1].children[0].children[0].textContent,'6480');
 els.stockTarotDraw.listeners.click();
 assert.ok(els.stockTarotResult.textContent.includes('カードの意味：'));assert.match(els.stockTarotResult.textContent,/株価/);
 assert.match(els.stockTarotResult.textContent,/この銘柄を調べる際/);assert.match(els.stockTarotResult.textContent,/確認例：/);assert.match(els.stockTarotResult.textContent,/6480 日本トムソン.*鑑定日/);
 assert.match(els.stockTarotResult.textContent,/調べる問い：/);assert.match(els.stockTarotResult.textContent,/見る資料の例：/);assert.match(els.stockTarotResult.textContent,/比べるポイント：/);assert.match(els.stockTarotResult.textContent,/分からない時：/);
 const csv='Date,Close\n2026-11-19,100\n2026-11-20,98';
 els.stockCSV.files=[{name:'6480.csv',size:csv.length,text:async()=>csv}];
 await els.stockCSV.listeners.change();
 assert.equal(els.stockPriceResult.hidden,false);
 assert.equal(els.stockLastClose.textContent,'98');
 assert.equal(els.stockPriceDate.textContent,'2026-11-20（令和8年11月20日） 終値');
 assert.ok(storage.get('koyomi-stock-reading-close-v1-6480'));
 els.stockManualCode.value='555A';els.stockManualName.value='テスト企業';
 els.stockManualSave.listeners.click();
 assert.equal(els.selectedStockCode.textContent,'555A');
 assert.equal(els.stockPriceResult.hidden,true,'another ticker never inherits previous close data');
 assert.match(els.stockBasis.textContent,/555A/);
 assert.notEqual(byClass(els.stockMonths.children[0],'period-number').textContent,firstCardNumerology,
  'different ticker should change visible numerological cycle evidence');
 assert.match(els.stockPriceStatus.textContent,/未取得/);
 await new Promise(r=>setTimeout(r,20));
 els.stockQuery.value='日本トムソン';
 els.stockQuery.listeners.input();
 assert.ok(els.stockResults.children.some(b=>b.children[0].textContent==='6480'),
   '83 packaged equities remain accessible even after online catalog refresh');
 assert.ok(els.stockSearchStatus.textContent);
 els.stockQuery.value='企業13';els.stockSearchRead.listeners.click();
 assert.equal(els.selectedStockCode.textContent,'555A','ambiguous search never changes the selected stock');
 assert.match(els.stockSearchStatus.textContent,/候補が複数/);assert.equal(els.stockResults.hidden,false);
 assert.match(els.economicCalendarRange.textContent,/2019-05-01/,'calendar follows changed reading date');
 const daily=[];let day=new Date('2026-11-20T00:00:00Z');
 while(daily.length<500){if(![0,6].includes(day.getUTCDay()))daily.unshift(day.toISOString().slice(0,10));day=new Date(+day-86400000);}
 const longCSV='Date,Close\n'+daily.map((date,i)=>date+','+(100+20*Math.sin(i/17)+i/20)).join('\n');
 els.stockDate.value='2026-11-20';els.stockDate.listeners.change();
 els.stockCSV.files=[{name:'555A.csv',size:longCSV.length,text:async()=>longCSV}];await els.stockCSV.listeners.change();
 assert.equal(els.stockOutlookResult.hidden,false);assert.match(els.stockOutlookHeading.textContent,/555A/);
 assert.equal(els.stockOutlookIndicators.children.length,6);
 els.stockOutlookHorizon.value='20';els.stockOutlookHorizon.listeners.change();assert.match(els.stockOutlookHeading.textContent,/20取引日/);
 const firstStockClose=els.stockLastClose.textContent;
 els.stockQuery.value='6480';els.stockQuery.listeners.keydown({key:'Enter'});
 assert.equal(els.stockOutlookResult.hidden,true,'short history cannot inherit another stock prediction');
 let resolveCSV;const deferred=new Promise(r=>{resolveCSV=r;});
 els.stockCSV.files=[{name:'6480-delayed.csv',size:csv.length,text:()=>deferred}];const importing=els.stockCSV.listeners.change();
 els.stockQuery.value='555A';els.stockQuery.listeners.keydown({key:'Enter'});
 assert.match(els.stockOutlookHeading.textContent,/555A/);
 resolveCSV(csv.replace(',98',',333'));await importing;
 assert.equal(els.stockLastClose.textContent,firstStockClose,'late file cannot replace the displayed stock close');
 assert.equal(JSON.parse(storage.get('koyomi-stock-reading-close-v1-6480')).rows.at(-1)[1],333,'late file is saved only under its original stock');
 assert.match(els.stockOutlookHeading.textContent,/555A/);
 // Newer import for the same stock wins even if an older read finishes last.
 let resolveOld;const oldRead=new Promise(r=>{resolveOld=r;});
 els.stockCSV.files=[{name:'old.csv',size:csv.length,text:()=>oldRead}];const older=els.stockCSV.listeners.change();
 els.stockCSV.files=[{name:'latest-555A.csv',size:longCSV.length,text:async()=>longCSV}];await els.stockCSV.listeners.change();
 resolveOld(csv);await older;assert.match(JSON.parse(storage.get('koyomi-stock-reading-close-v1-555A')).source,/latest-555A/);
 assert.equal(els.stockOutlookResult.hidden,false);
 els.stockCSV.files=[{name:'bad.csv',size:5,text:async()=>'wrong'}];await els.stockCSV.listeners.change();
 assert.equal(els.stockOutlookResult.hidden,true,'failed import clears displayed prediction');
 els.stockOutlookRun.listeners.click();assert.equal(els.stockOutlookResult.hidden,true);
 window.location.search='?code=555A';
 declare('fetch',async()=>{throw new Error('offline');});
 await import('../src/financial/stock-reading-page.js?test-offline');
 await new Promise(r=>setTimeout(r,20));
 assert.equal(els.selectedStockCode.textContent,'555A');
 els.stockDate.value='2026-11-20';els.stockDate.listeners.change();
 assert.equal(els.stockOutlookResult.hidden,false,'saved stock CSV works offline');
 assert.match(els.stockOutlookHeading.textContent,/555A/);
 assert.equal(els.stockPriceDate.textContent,'2026-11-20（令和8年11月20日） 終値');
 assert.match(els.stockDateDisplay.textContent,/令和/);
 assert.match(els.economicCalendarStatus.textContent,/保存済みデータ/,'offline calendar restores validated local snapshot');
 assert.equal(els.stockForecast.hidden,false);
 assert.ok(els.stockQuickChoices.children.find(section=>section.children[0].textContent==='お気に入り'));
 // A late catalog refresh must not restore the old URL stock over a new user choice.
 storage.delete('koyomi-stock-catalog-v1');window.location.search='?code=6480';
 let finishCatalog;const delayedCatalog=new Promise(resolve=>{finishCatalog=resolve;});
 declare('fetch',async url=>String(url).includes('/data/financial/economic-calendar.json')?{ok:true,json:async()=>economicData}:{ok:true,headers:{get:()=>null},text:()=>delayedCatalog});
 await import('../src/financial/stock-reading-page.js?test-late-catalog');
 els.stockQuery.value='555A';els.stockSearchRead.listeners.click();
 assert.equal(els.selectedStockCode.textContent,'555A');
 finishCatalog(fakeCSV.join('\n'));await new Promise(resolve=>setTimeout(resolve,20));
 assert.equal(els.selectedStockCode.textContent,'555A');assert.match(els.stockSearchStatus.textContent,/555A/);
 console.log('Stock browser UI: query selection, company date, forecast, tarot, favorites, price isolation, cached full-list lookup passed');
}finally{
 for(const [name,descriptor]of Object.entries(originals)){
  if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];
 }
}
