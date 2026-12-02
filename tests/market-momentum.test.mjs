import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {momentumLevel,readMarketMomentum,renderMarketMomentum} from '../src/financial/market-momentum.js';
for(const [score,level] of [[-100,-3],[-60,-2],[-30,-1],[-10,0],[0,0],[10,0],[30,1],[60,2],[100,3],[-60.1,-3],[-30.1,-2],[-10.1,-1],[10.1,1],[30.1,2],[60.1,3]])assert.equal(momentumLevel(score).level,level);
assert.throws(()=>momentumLevel(NaN));
function series(fn){return Array.from({length:120},(_,i)=>({date:new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),close:fn(i)}));}
const up=series(i=>100*Math.exp(.004*i)),down=series(i=>100*Math.exp(-.004*i)),flat=series(()=>100);
const run=prices=>readMarketMomentum({prices,asOfDate:prices.at(-1).date});
assert.equal(run(up).level,3);assert.equal(run(down).level,-3);assert.equal(run(flat).level,0);assert.equal(run(flat).score,0);
assert.ok(run(up).components.every(r=>Number.isFinite(r.value)&&Math.abs(r.contribution)<=25));
const past=up[95].date;assert.deepEqual(readMarketMomentum({prices:up,asOfDate:past}),readMarketMomentum({prices:up.slice(0,96),asOfDate:past}));
assert.equal(readMarketMomentum({prices:up.slice(0,64),asOfDate:up[63].date}).available,false);
assert.equal(readMarketMomentum({prices:up,asOfDate:'2026-12-01'}).available,false);
const weekly=up.map((r,i)=>({...r,date:new Date(Date.UTC(2023,0,1+i*7)).toISOString().slice(0,10)}));assert.equal(run(weekly).available,false);
const fading=series(i=>100*Math.exp(.004*Math.min(i,100)));assert.match(run(fading).change,/弱まって/);
class Element{constructor(){this.children=[];this.attrs={};}replaceChildren(){this.children=[];}append(e){this.children.push(e);}setAttribute(k,v){this.attrs[k]=v;}}
const els=Object.fromEntries(['momentumResult','momentumScale','momentumFactors','momentumHeading','momentumChange','momentumDate'].map(id=>[id,new Element()]));
const document={getElementById:id=>els[id],createElement:()=>new Element()};
renderMarketMomentum({document,result:run(up)});assert.equal(els.momentumScale.children.length,7);assert.equal(els.momentumScale.children.filter(e=>e.attrs['aria-current']).length,1);assert.equal(els.momentumFactors.children.length,4);
renderMarketMomentum({document,result:{available:false,reason:'不足'}});assert.equal(els.momentumScale.children.length,0);assert.equal(els.momentumFactors.children.length,0);assert.equal(els.momentumChange.textContent,'不足');
assert.ok((await readFile('service-worker.js','utf8')).includes('./src/financial/market-momentum.js'));
console.log('Momentum: seven signed boundary levels, constant/up/down, fading, future exclusion, short/stale/weekly rejection and accessible UI passed');
