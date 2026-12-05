import assert from 'node:assert/strict';
import {DECK,SPREADS,tarotVerdict} from '../src/financial/tarot.js';
import {interpretEconomy} from '../src/financial/astrology-core.js';
import {codeCycleAt,readStockSymbolic} from '../src/financial/stock-reading-core.js';
import {interpretFinancialEvidence,combineFinancialInterpretations} from '../src/financial/financial-interpretation-core.js';
import {translateTarotFinancialReading,translateSkyFinancialReading,translateNumerologyFinancialReading,translateStockFinancialReading} from '../src/financial/financial-interpretation-adapters.js';
const ctx={subject:{scope:'person',key:'test',label:'お金の確認'},asOfDate:'2026-12-05',period:{from:'2026-12-05',to:'2026-12-05'}};
function traceable(result){
 assert.equal(result.available,true,JSON.stringify(result.issues));
 const ids=new Set(result.evidence.map(f=>f.id));
 assert.ok(result.claims.length>0);
 for(const claim of result.claims){assert.ok(claim.evidenceIds.length>0);for(const id of claim.evidenceIds)assert.ok(ids.has(id));assert.ok(claim.ruleId);assert.ok(result.text.includes(claim.text));}
 for(const item of [...result.actions,...result.checks])assert.ok(result.claims.includes(item));
 assert.equal(result.probability,null);assert.equal(result.marketDataUsed,false);
 assert.doesNotMatch(result.text,/undefined|NaN|必ず|確実に|買い推奨|売り推奨|\d\s*[%％]/);
}
let orientations=0;
for(const card of DECK)for(const reversed of [false,true]){
 const verdict=tarotVerdict('daily',[{id:card.id,reversed}]),before=JSON.stringify(verdict);
 const result=translateTarotFinancialReading(verdict,ctx);traceable(result);
 assert.equal(JSON.stringify(verdict),before,'translation never modifies the original calculation');
 assert.equal(result.evidence[0].tone,verdict.contributions[0].tone);
 assert.equal(result.sourceMode,verdict.mode);assert.equal(result.sourceScore,verdict.score);
 assert.ok(result.body.includes(verdict.contributions[0].meaning));
 assert.deepEqual(result,translateTarotFinancialReading(verdict,ctx),'same result and context produce the same text and trace');orientations++;
}
assert.equal(orientations,156);
const personReading=translateTarotFinancialReading(tarotVerdict('daily',[{id:'major-19',reversed:false}]),ctx);
const companyReading=translateTarotFinancialReading(tarotVerdict('daily',[{id:'major-19',reversed:false}]),{...ctx,subject:{scope:'company',key:'7203',label:'7203を調べる視点'}});
const marketReading=translateTarotFinancialReading(tarotVerdict('daily',[{id:'major-19',reversed:false}]),{...ctx,subject:{scope:'market',key:'world',label:'世界経済の象徴'}});
assert.notEqual(personReading.actions[0].text,companyReading.actions[0].text);
assert.match(companyReading.actions[0].text,/公表資料/);assert.match(marketReading.actions[0].text,/発表/);
assert.deepEqual(personReading.evidence,companyReading.evidence,'scope changes application, not source symbols');
const reversed=translateTarotFinancialReading(tarotVerdict('daily',[{id:'minor-2-9',reversed:true}]),ctx);
assert.match(reversed.body,/一時的な好転/);assert.doesNotMatch(reversed.body,/痛みを伴う終わり/);
assert.match(reversed.actions[0].text,/見積り|結果/);assert.doesNotMatch(reversed.text,/反発する|株価が回復/);
for(const [type,spec]of Object.entries(SPREADS)){
 const items=DECK.slice(0,spec.positions.length).map((card,i)=>({id:card.id,reversed:i%2===0}));
 const verdict=tarotVerdict(type,items),result=translateTarotFinancialReading(verdict,{...ctx,spread:type});traceable(result);
 for(let i=0;i<result.evidence.length;i++)assert.equal(result.evidence[i].role,spec.weights[i]===0?'advice':'judgment');
}
const forged=structuredClone(tarotVerdict('daily',[{id:'major-19',reversed:false}]));forged.contributions[0].meaning='必ず株価が上昇する';
assert.equal(translateTarotFinancialReading(forged,ctx).available,false,'unrecognized meanings cannot become financial claims');
assert.equal(translateTarotFinancialReading(null,ctx).available,false);
assert.equal(translateTarotFinancialReading(forged,{...ctx,spread:'toString'}).available,false);
assert.equal(translateTarotFinancialReading(tarotVerdict('daily',[{id:'major-19',reversed:false}]),{...ctx,period:{from:'2026-12-06',to:'2027-01-04'}}).available,false,'a daily card cannot silently acquire a 30-day forecast horizon');
const seen=new Set();
for(let offset=0;offset<3;offset++)for(let day=1;day<=9;day++){
 const cycle=codeCycleAt('7203','2026-12-'+String(day).padStart(2,'0'),offset),result=translateNumerologyFinancialReading(cycle,ctx);traceable(result);
 assert.ok(result.body.includes('今期の数'+cycle.number));assert.match(result.limitation,/識別子/);seen.add(cycle.number);
}
assert.equal(seen.size,9);assert.equal(translateNumerologyFinancialReading({number:0,mood:'吉'},ctx).available,false);
const aspects=[{bodies:['Venus','Jupiter'],type:'trine',orb:1,label:'金星 × 木星',aspect:'トライン'}];
const sky={date:'2026-12-05',calculatedAt:'2026-12-05T03:00:00Z',verdict:interpretEconomy(aspects,[],{label:'新月付近'})};
const skyText=translateSkyFinancialReading(sky,ctx);traceable(skyText);assert.match(skyText.body,/必要な資源|広げ方/);assert.match(skyText.actions[0].text,/必要費用|資金/);
assert.deepEqual(skyText,translateSkyFinancialReading(sky,{...ctx,method:'unsupported',mode:'caution',evidence:[],sourceScore:-99}),'context cannot replace computed evidence or ratings');
assert.equal(skyText.subject.scope,'market','shared sky does not turn into company-specific evidence');assert.match(skyText.limitation,/共通/);
const mercury={date:sky.date,verdict:interpretEconomy([],[{body:'Mercury',label:'水星'}],{label:'満月付近'})};
const mercuryText=translateSkyFinancialReading(mercury,ctx);traceable(mercuryText);assert.match(mercuryText.body,/情報|説明/);assert.notEqual(skyText.actions[0].text,mercuryText.actions[0].text);
assert.equal(translateSkyFinancialReading({date:sky.date,verdict:interpretEconomy([],[],{label:'新月付近'})}).available,false,'no factor is not a positive financial story');
const pack={method:'astrology',mode:'good',subject:ctx.subject,asOfDate:ctx.asOfDate,period:ctx.period,sourceScore:2,evidence:[
 {id:'support',theme:'growth',tone:1,weight:3,source:'木星の調和'},
 {id:'counter',theme:'cashflow',tone:-1,weight:1,source:'土星の緊張'}]};
const mixed=interpretFinancialEvidence(pack);traceable(mixed);assert.equal(mixed.status,'supportive');
assert.ok(mixed.claims.some(c=>c.kind==='counter'&&c.evidenceIds.includes('counter')));
assert.ok(mixed.actions.some(c=>c.evidenceIds.includes('counter')),'counterevidence also has a concrete financial check');
assert.deepEqual(mixed,interpretFinancialEvidence({...pack,prices:[{date:'2099-01-01',close:1e99}],probability:.99,confidence:99}),'price values and confidence fields cannot change symbolic prose or create probabilities');
const focused=interpretFinancialEvidence(pack,{focus:'contracts'});traceable(focused);assert.match(focused.actions[0].text,/解約条件/);assert.notEqual(focused.actions[0].text,mixed.actions[0].text);
assert.equal(interpretFinancialEvidence({...pack,mode:'caution'}).available,false);
assert.equal(interpretFinancialEvidence({...pack,sourceScore:100}).available,false);
assert.equal(interpretFinancialEvidence({...pack,method:'unsupported'}).available,false);
assert.equal(interpretFinancialEvidence({...pack,evidence:[...pack.evidence,pack.evidence[0]]}).available,false);
assert.equal(interpretFinancialEvidence({...pack,calculatedAt:'12'}).available,false);
assert.equal(interpretFinancialEvidence({...pack,calculatedAt:'2026-02-30T03:00:00Z'}).available,false);
assert.equal(interpretFinancialEvidence({...pack,period:{from:'2026-12-10',to:'2026-12-01'}}).available,false);
const mock={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:({body,date})=>({elon:date.getUTCFullYear()===2000?({Jupiter:40,Saturn:100}[body]??50):0})};
const reading=readStockSymbolic({stock:{code:'7203',name:'トヨタ自動車'},asOfDate:'2026-12-05',referenceDate:'2000-01-01',astronomy:mock});
const before=JSON.stringify(reading),combined=translateStockFinancialReading(reading,reading.periods[0]);
assert.equal(JSON.stringify(reading),before);assert.equal(combined.status,'divergent');assert.match(combined.summary,/分かれています/);assert.equal(combined.probability,null);
for(const section of combined.sections)traceable(section);
assert.deepEqual(combined.sections[0].period,{from:reading.periods[0].from,to:reading.periods[0].to});
const shifted={...combined.sections[1],period:{from:'2027-02-01',to:'2027-02-28'}};
assert.equal(combineFinancialInterpretations([combined.sections[0],shifted]).status,'separate-contexts');
const anonymous={...combined.sections[1],subject:{...combined.sections[1].subject,key:''}};
assert.equal(combineFinancialInterpretations([combined.sections[0],anonymous]).status,'separate-contexts');
const oneMissing=combineFinancialInterpretations([combined.sections[0],interpretFinancialEvidence({method:'tarot',mode:'mixed',evidence:[]})]);
assert.equal(oneMissing.status,'partial');assert.match(oneMissing.summary,/保留/);
assert.equal(translateStockFinancialReading(null,null).available,false);
assert.equal(combineFinancialInterpretations([{available:true,text:'unverified'}]).available,false);
const assets=await import('node:fs');const worker=assets.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
for(const name of ['financial-interpretation-core.js','financial-interpretation-adapters.js','financial-interpretation-rules.js','code-numerology-symbols.js'])assert.ok(worker.includes("'./src/financial/"+name+"'"));
console.log('Financial translation: 156 tarot orientations, all nine cycles, factor-specific prose, counterevidence/actions, source traces, period/role preservation, divergent methods, missing/malformed data and no price/probability leakage passed');
