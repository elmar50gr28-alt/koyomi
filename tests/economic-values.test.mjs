import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {economicValuesUrl,setupEconomicValues} from '../src/financial/economic-values.js';
for(const [country,currency] of [['all','USD,JPY'],['JP','JPY'],['US','USD']]){
 const url=new URL(economicValuesUrl(country));
 assert.equal(url.origin,'https://www.tradingview-widget.com');assert.equal(url.pathname,'/embed-widget/events/');
 assert.equal(url.search,'?locale=ja');
 const config=JSON.parse(decodeURIComponent(url.hash.slice(1)));
 assert.equal(config.currencyFilter,currency);
 assert.deepEqual(Object.keys(config).sort(),['colorTheme','currencyFilter','height','importanceFilter','isTransparent','width'].sort(),'no company or reading information is transmitted');
}
assert.throws(()=>economicValuesUrl('unknown'));
class Element{
 constructor(){this.textContent='';this.value='';this.children=[];this.listeners={};this.attributes={};this.hidden=false;}
 append(child){this.children.push(child);}replaceChildren(){this.children=[];}
 setAttribute(name,value){this.attributes[name]=value;}addEventListener(name,fn){this.listeners[name]=fn;}
}
function fixture(online=true){
 const elements=Object.fromEntries(['economicValuesLoad','economicValuesFrameHost','economicValuesStatus','economicValuesCountry'].map(id=>[id,new Element()]));
 elements.economicValuesCountry.value='all';elements.economicValuesFrameHost.hidden=true;
 const nav={onLine:online},timers=new Map();let id=0;
 setupEconomicValues({document:{getElementById:key=>elements[key],createElement:()=>new Element()},navigator:nav,
  setTimer:fn=>{timers.set(++id,fn);return id;},clearTimer:id=>timers.delete(id)});
 return {elements,nav,timers};
}
const {elements:e,nav,timers}=fixture();
assert.equal(e.economicValuesFrameHost.children.length,0,'third-party connection requires the display action');
e.economicValuesLoad.listeners.click();
assert.equal(e.economicValuesFrameHost.children.length,1);assert.equal(e.economicValuesLoad.disabled,true);
const first=e.economicValuesFrameHost.children[0];assert.equal(first.referrerPolicy,'no-referrer');
assert.equal(first.attributes.sandbox,'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
assert.match(first.title,/結果・予想・前回値/);
first.listeners.load();assert.equal(e.economicValuesLoad.disabled,false);assert.equal(timers.size,0);
e.economicValuesCountry.value='JP';e.economicValuesCountry.listeners.change();
const second=e.economicValuesFrameHost.children[0];assert.notEqual(first,second);assert.equal(e.economicValuesFrameHost.children.length,1);
assert.equal(JSON.parse(decodeURIComponent(new URL(second.src).hash.slice(1))).currencyFilter,'JPY');
first.listeners.error();assert.match(e.economicValuesStatus.textContent,/読み込んでいます/,'old frame events cannot change current state');
second.listeners.error();assert.equal(e.economicValuesLoad.disabled,false);assert.match(e.economicValuesStatus.textContent,/読み込めません/);
e.economicValuesLoad.listeners.click();[...timers.values()][0]();assert.match(e.economicValuesStatus.textContent,/時間がかかっています/);assert.equal(e.economicValuesLoad.disabled,false);
nav.onLine=false;e.economicValuesLoad.listeners.click();assert.equal(e.economicValuesFrameHost.children.length,0);assert.equal(e.economicValuesFrameHost.hidden,true);assert.match(e.economicValuesStatus.textContent,/オンライン/);
nav.onLine=true;e.economicValuesLoad.listeners.click();assert.equal(e.economicValuesFrameHost.children.length,1);
const html=readFileSync(new URL('../stock-reading.html',import.meta.url),'utf8');
assert.ok(html.includes('結果 → 予想 → 前回'));assert.ok(html.includes('0ではありません'));assert.ok(html.includes('とは連動しません'));
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');assert.ok(sw.includes("'./src/financial/economic-values.js'"));
assert.ok(!sw.includes("'https://www.tradingview-widget.com"),'online values are never presented as offline snapshots');
console.log('Economic values: provider filters, lazy loading, frame isolation, retries, timeout, offline recovery and column guidance passed');
