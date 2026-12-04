import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forecastMarketOutlook,marketFeatures,OUTLOOK_POLICY} from '../src/financial/market-outlook-core.js';
function series(n,flat=false){
 const rows=[];let price=100,day=new Date('2020-01-01T00:00:00Z');
 while(rows.length<n){if(![0,6].includes(day.getUTCDay())){const i=rows.length;price*=Math.exp(flat?0:.0002+.008*Math.sin(i/17)+.004*Math.sin(i/3.7));rows.push({date:day.toISOString().slice(0,10),close:price});}day=new Date(+day+86400000);}
 return rows;
}
const prices=series(900),asOfDate=prices[650].date;
for(const horizon of OUTLOOK_POLICY.horizons){
 const r=forecastMarketOutlook({prices,asOfDate,horizon});assert.equal(r.available,true);assert.equal(r.indicators.length,6);
 assert.equal(r.analog.neighbors,30);assert.equal(Object.values(r.analog.counts).reduce((a,b)=>a+b),30);
 assert.ok(r.validation.n>=8);assert.ok(r.validation.n<=OUTLOOK_POLICY.maxValidation);
 assert.ok(r.validation.cases.every(c=>c.trainEnd<c.date&&c.end<=asOfDate));
 for(let i=1;i<r.validation.cases.length;i++)assert.ok(r.validation.cases[i-1].end<=r.validation.cases[i].date,'validation windows never overlap');
 const truncated=forecastMarketOutlook({prices:prices.filter(r=>r.date<=asOfDate),asOfDate,horizon});assert.deepEqual(r,truncated,'future rows never affect prediction or validation');
 const changed=prices.map(r=>({...r,close:r.date>asOfDate?r.close*500:r.close}));assert.deepEqual(forecastMarketOutlook({prices:changed,asOfDate,horizon}),r);
 const flat=series(650,true),f=forecastMarketOutlook({prices:flat,asOfDate:flat.at(-1).date,horizon});
 assert.equal(f.direction,'hold','perfect but trivial flat history cannot justify superiority');assert.equal(f.analog.counts.flat,30);assert.ok(f.indicators.every(x=>Number.isFinite(x.value)));
}
const one=marketFeatures(prices,120),scaled=marketFeatures(prices.map(r=>({...r,close:r.close*10})),120);
assert.ok(one.vector.every((v,i)=>Math.abs(v-scaled.vector[i])<1e-8),'indicator features are price-level invariant');
assert.equal(forecastMarketOutlook({prices:prices.slice(0,100),asOfDate:prices[99].date}).available,false);
assert.equal(forecastMarketOutlook({prices,asOfDate:'2030-01-01'}).available,false,'stale prices do not produce current forecasts');
assert.throws(()=>forecastMarketOutlook({prices,asOfDate:'2026-02-30'}));
assert.throws(()=>forecastMarketOutlook({prices,asOfDate,horizon:7}));
assert.throws(()=>forecastMarketOutlook({prices:[...prices].reverse(),asOfDate}));
const weekly=prices.map((r,i)=>({...r,date:new Date(Date.UTC(2000,0,1)+i*7*86400000).toISOString().slice(0,10)}));
assert.equal(forecastMarketOutlook({prices:weekly,asOfDate:weekly.at(-1).date}).available,false);
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
for(const file of ['market-outlook.html','src/financial/market-outlook-core.js','src/financial/market-outlook-page.js','src/financial/market-outlook.css'])assert.ok(sw.includes("'./"+file+"'"));
assert.ok(readFileSync(new URL('../financial-astrology.html',import.meta.url),'utf8').includes('./market-outlook.html'));
console.log('Market outlook: six indicators, horizon embargo, non-overlap, future invariance, baseline gate, stale/invalid/sparse data passed');
