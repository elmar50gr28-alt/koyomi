import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setupStockPriceOutlook} from '../src/financial/stock-price-outlook.js';
class Element{
 constructor(){this.hidden=false;this.textContent='';this.value='';this.children=[];this.listeners={};}
 append(...els){this.children.push(...els);}replaceChildren(){this.children=[];}addEventListener(type,fn){this.listeners[type]=fn;}
}
const keys=['Result','Source','Status','Run','Horizon','Heading','Direction','Reason','Anchor','Indicators','Analogs','Validation','ValidationDetail','Cases'];
const els=Object.fromEntries(keys.map(k=>['stockOutlook'+k,new Element()]));els.stockDate=new Element();els.stockOutlookHorizon.value='5';
const ui=setupStockPriceOutlook({document:{getElementById:id=>els[id],createElement:()=>new Element()}});
assert.equal(els.stockOutlookResult.hidden,true);ui.run();assert.equal(els.stockOutlookResult.hidden,true);
const rows=[];let d=new Date('2023-01-02'),close=100;
while(rows.length<500){if(![0,6].includes(d.getUTCDay())){const i=rows.length;close*=Math.exp(.0001+.006*Math.sin(i/13));rows.push({date:d.toISOString().slice(0,10),close});}d=new Date(+d+86400000);}
els.stockDate.value=rows.at(-1).date;ui.setData({code:'7203',name:'テスト銘柄'},rows,'7203.csv');
assert.equal(els.stockOutlookResult.hidden,false);assert.match(els.stockOutlookHeading.textContent,/7203/);assert.equal(els.stockOutlookIndicators.children.length,6);
els.stockOutlookHorizon.value='20';els.stockOutlookHorizon.listeners.change();assert.match(els.stockOutlookHeading.textContent,/20取引日/);
els.stockDate.value=rows[350].date;ui.run();assert.ok(els.stockOutlookAnchor.textContent.includes(rows[350].date));
const anchor=els.stockOutlookAnchor.textContent;
ui.setData({code:'7203',name:'テスト銘柄'},rows.map(r=>({...r,close:r.date>els.stockDate.value?r.close*10:r.close})),'7203.csv');assert.equal(els.stockOutlookAnchor.textContent,anchor);
els.stockDate.value='2026-02-30';ui.run();assert.equal(els.stockOutlookResult.hidden,true);assert.match(els.stockOutlookStatus.textContent,/方向推定できません/);
ui.clear();assert.equal(els.stockOutlookSource.textContent,'');els.stockDate.value=rows.at(-1).date;ui.run();assert.equal(els.stockOutlookResult.hidden,true);
ui.setData({code:'6758',name:'別の銘柄'},rows.slice(-2),'6758.csv');assert.equal(els.stockOutlookResult.hidden,true);assert.match(els.stockOutlookSource.textContent,/6758/);
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');for(const file of ['outlook-result-view.js','stock-price-outlook.js'])assert.ok(sw.includes("'./src/financial/"+file+"'"));
console.log('Stock price outlook: per-stock rendering, horizon/date updates, future exclusion, missing/invalid CSV and offline shell passed');
