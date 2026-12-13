import assert from 'node:assert/strict';
import {readStockSymbolic} from '../src/financial/stock-reading-core.js';
import {summarizeStockPeriod} from '../src/financial/stock-reading-summary.js';
import {CYCLE_THEMES} from '../src/financial/code-numerology-symbols.js';
const astronomy={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:({body,date})=>({elon:date.getUTCFullYear()===2000?({Jupiter:40,Saturn:100}[body]??50):0})};
const examples=new Map();let count=0;
for(const stock of [{code:'6480',name:'日本トムソン'},{code:'7203',name:'トヨタ自動車'},{code:'130A',name:'確認用の英字コード'}])for(let day=1;day<=27;day++)for(const referenceDate of [null,'2000-01-01']){
 const reading=readStockSymbolic({stock,asOfDate:'2026-12-'+String(day).padStart(2,'0'),referenceDate,astronomy}),before=JSON.stringify(reading);
 for(const period of reading.periods){
  const plain=summarizeStockPeriod(reading,period),number=period.codeCycle.number;
  assert.equal(plain.subject,stock.code+' '+stock.name);assert.equal(plain.asOfDate,reading.asOfDate);assert.equal(plain.from,period.from);assert.equal(plain.to,period.to);
  assert.ok(plain.title.includes(CYCLE_THEMES[number].title));assert.equal(plain.caution,CYCLE_THEMES[number].caution);assert.equal(plain.probability,null);
  assert.ok(plain.example.length>40);assert.match(plain.limitation,/取得・確認した結果や、株価の上昇・下落の予測ではありません/);
  if(examples.has(number))assert.equal(plain.example,examples.get(number));else examples.set(number,plain.example);
  for(const source of plain.translated.sections){
   const section=plain.sections.find(x=>x.method===source.method);assert.equal(section.available,source.available);
   assert.equal(section.reading,source.available?source.reading:source.body);
  }
  if(plain.translated.status==='divergent')assert.match(plain.relationship,/見立てが分かれ/);
  if(!referenceDate){assert.match(plain.relationship,/今回はコード数秘/);assert.equal(plain.sections.length,1);}
  assert.deepEqual(summarizeStockPeriod({...reading,prices:[{close:1e20}],probability:.99},period),plain,'market values and confidence do not invent symbolic findings or probabilities');
  count++;
 }
 assert.equal(JSON.stringify(reading),before);
}
assert.equal(examples.size,9);assert.equal(new Set(examples.values()).size,9);
const reading=readStockSymbolic({stock:{code:'7203',name:'トヨタ自動車'},asOfDate:'2026-12-05',referenceDate:'2000-01-01',astronomy});
assert.match(summarizeStockPeriod(reading,reading.periods[0]).relationship,/見立てが分かれ/);
const broken=structuredClone(reading.periods[0]);broken.codeCycle.number=broken.codeCycle.number%9+1;
const held=summarizeStockPeriod(reading,broken);assert.equal(held.example,'');assert.match(held.title,/根拠を確認/);
const stale={...reading,stock:{code:'6480',name:'日本トムソン'}};assert.equal(summarizeStockPeriod(stale,reading.periods[0]).example,'','a previous ticker cannot acquire a new ticker-specific example');
const partial=structuredClone(reading.periods[0]);partial.astrologyContext.referenceDate='2001-01-01';
const uncertain=summarizeStockPeriod(reading,partial);assert.match(uncertain.relationship,/材料不足/);assert.equal(uncertain.sections.find(x=>x.method==='company-astrology').available,false);
assert.equal(summarizeStockPeriod(null,null).example,'');
console.log(`Stock plain summaries: ${count} dated stock/period cases, all nine source-linked examples, enterprise/code separation, divergent/partial/invalid contexts, immutable evidence and no price/probability leakage passed`);
