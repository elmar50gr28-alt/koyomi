import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';import {execFileSync} from 'node:child_process';
import {financialInstant,financialDateKey,shiftFinancialDay} from '../src/financial/financial-time.js';
import {findAspects,interpretEconomy,positionsAt,readFinancialSky,readFinancialWindow} from '../src/financial/astrology-core.js';
import {marketDaySignal} from '../src/financial/market-direction.js';
assert.equal(financialInstant('2026-12-05').toISOString(),'2026-12-05T03:00:00.000Z');
assert.equal(financialInstant('2026-12-05','00:30').toISOString(),'2026-12-04T15:30:00.000Z');
assert.equal(financialInstant('2026-12-05','12:00','UTC').toISOString(),'2026-12-05T12:00:00.000Z');
assert.equal(financialDateKey(new Date('2026-12-04T15:30:00Z'),'Asia/Tokyo'),'2026-12-05');
assert.equal(shiftFinancialDay('2024-02-28',1),'2024-02-29');assert.equal(shiftFinancialDay('2026-12-31',1),'2027-01-01');
for(const [day,time,zone]of [['2026-02-30','12:00','UTC'],['2026-12-05','24:00','UTC'],['2026-12-05','','UTC'],['2026-12-05','12:00','toString']])assert.throws(()=>financialInstant(day,time,zone));
// Exact strength and event-count boundaries must never use display rounding.
for(const orb of [1.499,1.5,1.501,1.504]){
 const aspects=findAspects({Sun:60+orb,Venus:0});
 assert.equal(aspects.length,1);assert.ok(Math.abs(aspects[0].orb-orb)<1e-10);
 const strong=orb<=1.5;
 assert.equal(interpretEconomy(aspects,[],{label:'新月付近'}).score,strong?2:1);
 assert.equal(marketDaySignal({date:'2026-12-05',aspects,retrogrades:[]}).direction,strong?'up':'unclear');
}
const countBoundary=findAspects({Sun:0,Moon:2.004})[0];assert.ok(countBoundary.orb>2);assert.equal(Number(countBoundary.orb.toFixed(2)),2);
assert.equal(findAspects({Sun:0,Moon:4.0001}).length,0);
// Run the same public APIs in distinct process timezones, including DST and
// both sides of the UTC date line. Compare actual instants and calendar labels.
const timeUrl=new URL('../src/financial/financial-time.js',import.meta.url).href;
const skyUrl=new URL('../src/financial/astrology-core.js',import.meta.url).href;
const child=`import {financialInstant} from ${JSON.stringify(timeUrl)};
import {readFinancialSky,readFinancialWindow,positionsAt} from ${JSON.stringify(skyUrl)};
const a={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:45}),GeoVector:(body,date)=>({body,date}),Ecliptic:()=>({elon:80})};
const start=financialInstant('2026-03-07','00:30');
const rows=readFinancialWindow(start,a,4,{timeZone:'Asia/Tokyo'});
positionsAt(new Date('1900-01-01T00:00:00Z'),a);positionsAt(new Date('2099-12-31T23:59:00Z'),a);
const end=readFinancialWindow(financialInstant('2099-12-31','00:30'),a,14,{timeZone:'Asia/Tokyo'});
if(end.length!==1)throw new Error('calendar end boundary');
console.log(JSON.stringify({start:start.toISOString(),rows:rows.map(r=>({date:r.date,instant:r.calculatedAt})),utc:readFinancialSky(start,a).date}));`;
const zones=['UTC','Asia/Tokyo','America/New_York','Pacific/Kiritimati'];
const snapshots=zones.map(TZ=>JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',child],{encoding:'utf8',env:{...process.env,TZ}})));
for(const snapshot of snapshots)assert.deepEqual(snapshot,snapshots[0]);
assert.deepEqual(snapshots[0].rows.map(r=>r.date),['2026-03-07','2026-03-08','2026-03-09','2026-03-10']);
for(let i=1;i<4;i++)assert.equal(Date.parse(snapshots[0].rows[i].instant)-Date.parse(snapshots[0].rows[i-1].instant),86400000);
const context={module:{exports:{}},exports:{},Date,Math};vm.runInNewContext(fs.readFileSync(new URL('../vendor/astronomy-engine/2.1.19/astronomy.browser.min.js',import.meta.url),'utf8'),context);
const astronomy=context.module.exports;
const reference=JSON.parse(fs.readFileSync(new URL('./fixtures/financial-jpl-intraday.json',import.meta.url),'utf8'));
let maxError=0,n=0;
for(const body of reference.observations)for(const row of body.positions){
 const value=positionsAt(new Date(row.instant),astronomy)[body.body];
 const error=Math.abs(((value-row.longitude+540)%360)-180);maxError=Math.max(maxError,error);n++;
 assert.ok(error<reference.toleranceDegrees,body.body+' '+row.instant+' error '+error);
}
assert.equal(n,18);
const utc=financialInstant('2026-01-01','12:00','UTC'),jst=financialInstant('2026-01-01','21:00','Asia/Tokyo');
assert.deepEqual(positionsAt(utc,astronomy),positionsAt(jst,astronomy),'two civil representations of one instant give identical sky positions');
const midnight=positionsAt(financialInstant('2026-01-01','00:00','UTC'),astronomy).Moon,noon=positionsAt(utc,astronomy).Moon;
assert.ok(Math.abs(noon-midnight)>5,'time selection materially affects the Moon rather than changing only a label');
const sw=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');assert.ok(sw.includes("'./src/financial/financial-time.js'"));
console.log('Financial astrology precision: exact orb thresholds, 4 host timezones/DST/date boundaries, identical instants, 18 intraday NASA/JPL checks (max error '+maxError.toFixed(6)+' deg) passed');
