import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {positionsAt,planetaryMotionsAt,retrogradesAt,findAspects,readFinancialSky} from '../src/financial/astrology-core.js';
import {codeNumerology,codeCycleAt,readStockSymbolic,STOCK_READING_META} from '../src/financial/stock-reading-core.js';
import {DECK,interpret,tarotVerdict,TAROT_METHOD} from '../src/financial/tarot.js';
const context={module:{exports:{}},exports:{},Date,Math};
vm.runInNewContext(fs.readFileSync(new URL('../vendor/astronomy-engine/2.1.19/astronomy.browser.min.js',import.meta.url),'utf8'),context);
const astronomy=context.module.exports;
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/financial-jpl-longitudes.json',import.meta.url),'utf8'));
const difference=(a,b)=>Math.abs(((a-b+540)%360)-180);
let maxError=0,count=0;
for(const obs of fixture.observations)for(const p of obs.positions){
 const actual=positionsAt(new Date(p.instant),astronomy)[obs.body],error=difference(actual,p.longitude);
 assert.ok(error<fixture.toleranceDegrees,obs.body+' '+p.instant+' longitude error '+error);
 maxError=Math.max(maxError,error);count++;
}
assert.equal(count,50);
assert.deepEqual(Object.keys(positionsAt(new Date('2026-01-01T00:00:00Z'),astronomy,['Sun','Saturn'])),['Sun','Saturn']);
assert.throws(()=>positionsAt(new Date('2026-01-01T00:00:00Z'),astronomy,['unknown']));
const instant=new Date('2026-01-01T00:00:00Z');
const sky=readFinancialSky(instant,astronomy);assert.equal(sky.calculatedAt,instant.toISOString());
// Synthetic turn with the station 0.001 day later: the instantaneous derivative
// is negative, but the former +/-1 day average would be positive.
const t=d=>(d-instant)/86400000;
let curve=d=>100-.001*t(d)+.5*t(d)**2+.01*t(d)**3;
const mock={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:v=>({elon:curve(v.date)})};
assert.ok(retrogradesAt(instant,mock).some(x=>x.body==='Mercury'));
curve=d=>100+.5*t(d)**2;
assert.ok(planetaryMotionsAt(instant,mock).every(p=>p.motion==='stationary'));
assert.equal(retrogradesAt(instant,mock).length,0);
curve=d=>359.99+t(d);
assert.ok(planetaryMotionsAt(instant,mock).every(p=>p.motion==='direct'&&Math.abs(p.speedDegreesPerDay-1)<1e-8),'longitude wrap does not invert direction');
assert.equal(findAspects({Sun:359,Moon:3})[0].type,'conjunction');
assert.equal(findAspects({Sun:0,Moon:4.001}).length,0,'orb boundary is explicit');
assert.deepEqual(codeNumerology('7203').reduction,[12,3]);
assert.deepEqual(codeNumerology('１３７Ａ').reduction,[12,3]);
assert.deepEqual(codeNumerology('1190').reduction,[11,2],'identifier roots reduce master-like sums, not life paths');
assert.match(STOCK_READING_META.numerologyMethod,/独自/);
assert.match(codeCycleAt('7203','2026-01-01').method,/独自/);
assert.throws(()=>codeNumerology('0000'));
assert.throws(()=>codeCycleAt('0000','2026-01-01'));
const stock=readStockSymbolic({stock:{code:'7203',name:'トヨタ自動車'},asOfDate:'2026-01-01',referenceDate:'2000-01-01',astronomy});
const boundary=readStockSymbolic({stock:{code:'7203',name:'境界テスト'},asOfDate:'2099-09-30',referenceDate:'2000-01-01',astronomy});
assert.equal(boundary.periods.at(-1).to,'2099-12-29');
assert.ok(stock.periods.every(p=>p.scanDays===30),'company aspects scan every day of each window');
for(const suit of [0,1,2,3]){
 const cards=DECK.filter(c=>c.id.startsWith('minor-'+suit+'-'));
 assert.equal(new Set(cards.map(c=>c.positive)).size,14);
 assert.equal(new Set(cards.map(c=>c.caution)).size,14);
}
assert.match(interpret({id:'minor-2-2',reversed:false},'注意点').meaning,/別離|中断/,'Three of Swords is not generic positive information advice');
assert.match(interpret({id:'minor-0-9',reversed:false},'現状').meaning,/負担/,'Ten of Wands is burden, not a generic positive suit');
assert.match(interpret({id:'minor-1-9',reversed:false},'現状').meaning,/調和|充足/,'Ten of Cups differs from Ten of Wands');
for(const id of ['major-19','minor-0-3','minor-2-9'])assert.equal(tarotVerdict('daily',[{id,reversed:true}]).mode,'good','reversals are not automatically bad: '+id);
assert.notEqual(interpret({id:'major-19',reversed:false},'向き合う課題').message,interpret({id:'major-19',reversed:false},'今日の一手').message);
assert.match(TAROT_METHOD.scoringPolicy,/独自/);
assert.throws(()=>interpret({id:'major-1',reversed:'false'},'現状'));
assert.throws(()=>tarotVerdict('personal',Array(3).fill({id:'major-1',reversed:false})),/Duplicate/);
const verdict=tarotVerdict('personal',[{id:'major-1',reversed:false},{id:'major-16',reversed:false},{id:'major-19',reversed:true}]);
assert.equal(verdict.contributions[1].weight,0);assert.match(verdict.reason,/課題・注意の位置は助言/);
const worker=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');assert.ok(worker.includes("'./src/financial/tarot-card-meanings.js'"));
console.log('Financial method accuracy: '+count+' independent NASA/JPL longitudes; max error '+maxError.toFixed(6)+' deg. Station/wrap, daily company scan, numeric reduction, card-specific RWS meanings/reversals and spread roles passed.');
