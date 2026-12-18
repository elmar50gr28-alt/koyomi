import assert from 'node:assert/strict';
import {translateStockMethodDetails,translateStockTarotDetails} from '../src/financial/stock-method-explanations.js';
import {readStockSymbolic,codeCycleAt} from '../src/financial/stock-reading-core.js';
import {COMPANY_ASTROLOGY_POLICY,COMPANY_ASPECTS,companyAspectScore,companyPeriodMood,summarizeCompanyEvidence} from '../src/financial/company-astrology-rules.js';
import {shiftFinancialDay} from '../src/financial/financial-time.js';
import {DECK,tarotVerdict} from '../src/financial/tarot.js';
import {STOCK_DOCUMENT_GUIDES} from '../src/financial/stock-document-guides.js';
import {FINANCIAL_THEMES} from '../src/financial/financial-interpretation-rules.js';
import {summarizeStockPeriod} from '../src/financial/stock-reading-summary.js';
assert.deepEqual(Object.keys(STOCK_DOCUMENT_GUIDES).sort(),Object.keys(FINANCIAL_THEMES).sort());
assert.equal(new Set(Object.values(STOCK_DOCUMENT_GUIDES).map(x=>x.question)).size,16);
const guideThemes=new Set();let guideCases=0;
function checkGuides(section){
 assert.ok(section.documentGuides.length>0&&section.documentGuides.length<=2);
 for(const guide of section.documentGuides){
  for(const field of ['question','document','compare','term','unknown','framing'])assert.ok(typeof guide[field]==='string'&&guide[field].length>8);
  for(const id of guide.evidenceIds){assert.ok(section.evidence.some(x=>x.id===id&&x.theme===guide.theme));assert.ok(section.claims.some(x=>['interpretation','counter','advice'].includes(x.kind)&&x.evidenceIds.includes(id)));}
  if(guide.kind==='counter')assert.ok(section.claims.some(x=>x.kind==='counter'&&x.evidenceIds.some(id=>guide.evidenceIds.includes(id))));
  guideThemes.add(guide.theme);guideCases++;
 }
}
const astronomy={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:()=>({elon:0})};
const reading=readStockSymbolic({stock:{code:'6480',name:'日本トムソン'},asOfDate:'2026-12-13',referenceDate:'2000-01-01',astronomy}),base=reading.periods[0];
function factor(transitBody,natalBody,aspect){const score=companyAspectScore(transitBody,natalBody,aspect);return {transitBody,natalBody,aspect,score,totalScore:score*30,days:30,date:base.from,orb:0,activeDates:Array.from({length:30},(_,i)=>shiftFinancialDay(base.from,i))};}
function periodFor(evidence){const summary=summarizeCompanyEvidence(evidence,base.from,base.to);return {...base,astrologyEvidence:evidence,astrologySummary:summary,astrologyScore:summary.averageScore,mood:companyPeriodMood(summary.averageScore)};}
let astroCases=0;const astroTexts=new Set(),astroQuestions=new Set(),astroScenes=new Set();
for(const transit of COMPANY_ASTROLOGY_POLICY.transitBodies)for(const natal of COMPANY_ASTROLOGY_POLICY.natalBodies)for(const aspect of COMPANY_ASPECTS){
 const f=factor(transit,natal,aspect.kind),period=periodFor([f]),before=JSON.stringify(period),result=translateStockMethodDetails(reading,period),section=result.sections.find(x=>x.method==='company-astrology');
 assert.equal(section.available,true);assert.equal(section.explanations.length,1);const explanation=section.explanations[0];
 checkGuides(section);
 assert.ok(section.evidence.some(x=>x.id===explanation.evidenceId));assert.ok(explanation.text.includes(aspect.label));assert.ok(explanation.example.length>30);
 if(f.score===0)assert.match(explanation.text,/吉凶を配点していません/);else assert.match(explanation.text,f.score>0?/支えの象徴/:/注意の象徴/);
 assert.equal(JSON.stringify(period),before);astroTexts.add(explanation.text);astroCases++;
 assert.ok(explanation.focus.length>8);assert.ok(explanation.scenario.length>30);assert.ok(explanation.question.length>30);
 astroQuestions.add(explanation.question);astroScenes.add(explanation.scenario);
 const visible=summarizeStockPeriod(reading,period).sections.find(x=>x.method==='company-astrology').astrologyHighlights;
 assert.equal(visible.length,1);assert.equal(visible[0].evidenceId,explanation.evidenceId);
 assert.equal(visible[0].scenario,explanation.scenario);
}
assert.equal(astroTexts.size,60);
assert.equal(astroQuestions.size,60);assert.equal(astroScenes.size,12);
const mixed=periodFor([factor('Jupiter','Sun','trine'),factor('Jupiter','Jupiter','trine'),factor('Saturn','Sun','square')]);
const counter=translateStockMethodDetails(reading,mixed).sections[0].explanations.find(x=>x.kind==='counter');assert.ok(counter);assert.match(counter.text,/異なる側面/);
const mixedSection=translateStockMethodDetails(reading,mixed).sections[0];checkGuides(mixedSection);assert.ok(mixedSection.documentGuides.some(x=>x.kind==='counter'),'primary and counter questions both remain visible');
const visibleMixed=summarizeStockPeriod(reading,mixed).sections[0].astrologyHighlights;
assert.equal(visibleMixed.length,2);assert.equal(visibleMixed[1].kind,'counter');
const bad=structuredClone(mixed);bad.astrologyEvidence[0].score=-1;
assert.deepEqual(translateStockMethodDetails(reading,bad).sections[0].explanations,[]);
assert.deepEqual(translateStockMethodDetails(reading,bad).sections[0].documentGuides,[]);
assert.deepEqual(summarizeStockPeriod(reading,bad).sections[0].astrologyHighlights,[]);
const pairs=new Set();
for(let digit=1;digit<=9;digit++)for(let day=1;day<=27;day++){
 const code='100'+digit,date='2026-12-'+String(day).padStart(2,'0'),cycle=codeCycleAt(code,date,0),pair=cycle.coreNumber+'|'+cycle.number;
 if(pairs.has(pair))continue;pairs.add(pair);
 const result=translateStockMethodDetails({stock:{code,name:'検査用'},asOfDate:date},{codeCycle:cycle,...cycle.period,companySpecific:false}),section=result.sections[0],text=section.explanations[0];
 checkGuides(section);
 assert.match(text.text,new RegExp('基礎数'+cycle.coreNumber));assert.match(text.text,new RegExp('今期の数'+cycle.number));assert.match(text.text,/固定のテーマ/);assert.match(text.text,/30日区間/);
 assert.match(text.example,cycle.coreNumber===cycle.number?/倍になる意味ではありません/:/役割の違い/);
}
assert.equal(pairs.size,81);
const context={subject:{scope:'company',key:'6480',label:'6480 日本トムソン'},asOfDate:'2026-12-13'};let tarotCases=0;const tarotTexts=new Set();
for(const card of DECK)for(const reversed of [false,true]){
 const verdict=tarotVerdict('daily',[{id:card.id,reversed}]),before=JSON.stringify(verdict),result=translateStockTarotDetails(verdict,context),explanation=result.explanations[0];
 assert.equal(result.available,true);assert.equal(result.explanations.length,1);assert.ok(explanation.text.includes(card.name));assert.ok(explanation.text.includes(reversed?card.caution:card.positive));assert.ok(explanation.text.includes(reversed?'逆位置':'正位置'));
 checkGuides(result);
 assert.ok(result.evidence.some(x=>x.id===explanation.evidenceId));assert.match(explanation.example,/確認例：/);assert.equal(result.probability,null);assert.equal(JSON.stringify(verdict),before);tarotTexts.add(explanation.text);
 const forged=structuredClone(verdict);forged.contributions[0].meaning='別のカードの解釈';assert.deepEqual(translateStockTarotDetails(forged,context).explanations,[]);
 assert.deepEqual(translateStockTarotDetails(forged,context).documentGuides,[]);
 assert.deepEqual(translateStockTarotDetails({...verdict,prices:[999],probability:.99},context),result);tarotCases++;
}
assert.equal(tarotTexts.size,156);
const verdict=tarotVerdict('daily',[{id:'major-0',reversed:false}]);
assert.deepEqual(translateStockTarotDetails(verdict,{...context,subject:{scope:'person',key:'me'}}).explanations,[]);
assert.deepEqual(translateStockTarotDetails(verdict,{...context,asOfDate:'2026-02-30'}).explanations,[]);
assert.deepEqual(translateStockMethodDetails(null,null).sections[0].explanations,[]);
assert.deepEqual(translateStockTarotDetails(verdict,{...context,subject:{scope:'person',key:'me'}}).documentGuides,[]);
assert.equal(guideThemes.size,16);
const editable=translateStockTarotDetails(verdict,context),question=editable.documentGuides[0].question;editable.documentGuides[0].question='出力側で変更';assert.equal(translateStockTarotDetails(verdict,context).documentGuides[0].question,question);
console.log(`Stock method explanations: ${astroCases} planet/aspect readings, ${pairs.size} fixed/period number pairs, ${tarotCases} card orientations; source traces, counterevidence, neutral scoring, immutable/invalid inputs and no price/probability leakage passed`);
console.log(`Document reading guides: all ${guideThemes.size} themes, ${guideCases} source-linked guides, main/counter questions, vocabulary and unknown-information policies passed`);
