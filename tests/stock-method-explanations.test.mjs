import assert from 'node:assert/strict';
import {translateStockMethodDetails,translateStockTarotDetails} from '../src/financial/stock-method-explanations.js';
import {readStockSymbolic,codeCycleAt} from '../src/financial/stock-reading-core.js';
import {COMPANY_ASTROLOGY_POLICY,COMPANY_ASPECTS,companyAspectScore,companyPeriodMood,summarizeCompanyEvidence} from '../src/financial/company-astrology-rules.js';
import {shiftFinancialDay} from '../src/financial/financial-time.js';
import {DECK,tarotVerdict} from '../src/financial/tarot.js';
const astronomy={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:()=>({elon:0})};
const reading=readStockSymbolic({stock:{code:'6480',name:'日本トムソン'},asOfDate:'2026-12-13',referenceDate:'2000-01-01',astronomy}),base=reading.periods[0];
function factor(transitBody,natalBody,aspect){const score=companyAspectScore(transitBody,natalBody,aspect);return {transitBody,natalBody,aspect,score,totalScore:score*30,days:30,date:base.from,orb:0,activeDates:Array.from({length:30},(_,i)=>shiftFinancialDay(base.from,i))};}
function periodFor(evidence){const summary=summarizeCompanyEvidence(evidence,base.from,base.to);return {...base,astrologyEvidence:evidence,astrologySummary:summary,astrologyScore:summary.averageScore,mood:companyPeriodMood(summary.averageScore)};}
let astroCases=0;const astroTexts=new Set();
for(const transit of COMPANY_ASTROLOGY_POLICY.transitBodies)for(const natal of COMPANY_ASTROLOGY_POLICY.natalBodies)for(const aspect of COMPANY_ASPECTS){
 const f=factor(transit,natal,aspect.kind),period=periodFor([f]),before=JSON.stringify(period),result=translateStockMethodDetails(reading,period),section=result.sections.find(x=>x.method==='company-astrology');
 assert.equal(section.available,true);assert.equal(section.explanations.length,1);const explanation=section.explanations[0];
 assert.ok(section.evidence.some(x=>x.id===explanation.evidenceId));assert.ok(explanation.text.includes(aspect.label));assert.ok(explanation.example.length>30);
 if(f.score===0)assert.match(explanation.text,/吉凶を配点していません/);else assert.match(explanation.text,f.score>0?/支えの象徴/:/注意の象徴/);
 assert.equal(JSON.stringify(period),before);astroTexts.add(explanation.text);astroCases++;
}
assert.equal(astroTexts.size,60);
const mixed=periodFor([factor('Jupiter','Sun','trine'),factor('Jupiter','Jupiter','trine'),factor('Saturn','Sun','square')]);
const counter=translateStockMethodDetails(reading,mixed).sections[0].explanations.find(x=>x.kind==='counter');assert.ok(counter);assert.match(counter.text,/異なる側面/);
const bad=structuredClone(mixed);bad.astrologyEvidence[0].score=-1;
assert.deepEqual(translateStockMethodDetails(reading,bad).sections[0].explanations,[]);
const pairs=new Set();
for(let digit=1;digit<=9;digit++)for(let day=1;day<=27;day++){
 const code='100'+digit,date='2026-12-'+String(day).padStart(2,'0'),cycle=codeCycleAt(code,date,0),pair=cycle.coreNumber+'|'+cycle.number;
 if(pairs.has(pair))continue;pairs.add(pair);
 const result=translateStockMethodDetails({stock:{code,name:'検査用'},asOfDate:date},{codeCycle:cycle,...cycle.period,companySpecific:false}),section=result.sections[0],text=section.explanations[0];
 assert.match(text.text,new RegExp('基礎数'+cycle.coreNumber));assert.match(text.text,new RegExp('今期の数'+cycle.number));assert.match(text.text,/固定のテーマ/);assert.match(text.text,/30日区間/);
 assert.match(text.example,cycle.coreNumber===cycle.number?/倍になる意味ではありません/:/役割の違い/);
}
assert.equal(pairs.size,81);
const context={subject:{scope:'company',key:'6480',label:'6480 日本トムソン'},asOfDate:'2026-12-13'};let tarotCases=0;const tarotTexts=new Set();
for(const card of DECK)for(const reversed of [false,true]){
 const verdict=tarotVerdict('daily',[{id:card.id,reversed}]),before=JSON.stringify(verdict),result=translateStockTarotDetails(verdict,context),explanation=result.explanations[0];
 assert.equal(result.available,true);assert.equal(result.explanations.length,1);assert.ok(explanation.text.includes(card.name));assert.ok(explanation.text.includes(reversed?card.caution:card.positive));assert.ok(explanation.text.includes(reversed?'逆位置':'正位置'));
 assert.ok(result.evidence.some(x=>x.id===explanation.evidenceId));assert.match(explanation.example,/確認例：/);assert.equal(result.probability,null);assert.equal(JSON.stringify(verdict),before);tarotTexts.add(explanation.text);
 const forged=structuredClone(verdict);forged.contributions[0].meaning='別のカードの解釈';assert.deepEqual(translateStockTarotDetails(forged,context).explanations,[]);
 assert.deepEqual(translateStockTarotDetails({...verdict,prices:[999],probability:.99},context),result);tarotCases++;
}
assert.equal(tarotTexts.size,156);
const verdict=tarotVerdict('daily',[{id:'major-0',reversed:false}]);
assert.deepEqual(translateStockTarotDetails(verdict,{...context,subject:{scope:'person',key:'me'}}).explanations,[]);
assert.deepEqual(translateStockTarotDetails(verdict,{...context,asOfDate:'2026-02-30'}).explanations,[]);
assert.deepEqual(translateStockMethodDetails(null,null).sections[0].explanations,[]);
console.log(`Stock method explanations: ${astroCases} planet/aspect readings, ${pairs.size} fixed/period number pairs, ${tarotCases} card orientations; source traces, counterevidence, neutral scoring, immutable/invalid inputs and no price/probability leakage passed`);
