import {FINANCIAL_THEME_PROSE} from '../src/financial/financial-interpretation-language.js';
import assert from 'node:assert/strict';
import {DECK,SPREADS,tarotVerdict} from '../src/financial/tarot.js';
import {interpretEconomy,BODY_LABELS,ASPECT_DEFINITIONS} from '../src/financial/astrology-core.js';
import {codeCycleAt,readStockSymbolic} from '../src/financial/stock-reading-core.js';
import {interpretFinancialEvidence,combineFinancialInterpretations} from '../src/financial/financial-interpretation-core.js';
import {translateTarotFinancialReading,translateSkyFinancialReading,translateNumerologyFinancialReading,translateStockFinancialReading} from '../src/financial/financial-interpretation-adapters.js';
import {FINANCIAL_THEMES,MINOR_FINANCE_THEMES,tarotFinanceTheme} from '../src/financial/financial-interpretation-rules.js';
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
 const cycle=codeCycleAt('7203','2026-12-'+String(day).padStart(2,'0'),offset),result=translateNumerologyFinancialReading(cycle);traceable(result);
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
for(const name of ['financial-interpretation-core.js','financial-interpretation-adapters.js','financial-interpretation-rules.js','code-numerology-symbols.js','company-astrology-rules.js','financial-interpretation-language.js'])assert.ok(worker.includes("'./src/financial/"+name+"'"));
console.log('Financial translation: 156 tarot orientations, all nine cycles, factor-specific prose, counterevidence/actions, source traces, period/role preservation, divergent methods, missing/malformed data and no price/probability leakage passed');

// Card-specific applications must distinguish rank and orientation, without
// changing the canonical meanings or source scoring.
assert.equal(MINOR_FINANCE_THEMES.length,4);
for(const suit of MINOR_FINANCE_THEMES){assert.equal(suit.length,14);assert.ok(Object.isFrozen(suit));}
for(const card of DECK)for(const reversed of [false,true])assert.ok(Object.hasOwn(FINANCIAL_THEMES,tarotFinanceTheme(card.id,reversed)));
for(const id of ['minor-0-14','minor-0-01','major-22','major-01','bad'])assert.equal(tarotFinanceTheme(id,false),null);
const cardTheme=(id,reversed=false)=>translateTarotFinancialReading(tarotVerdict('daily',[{id,reversed}]),ctx).evidence[0].theme;
assert.equal(cardTheme('minor-0-10'),'information','Wands Page is news, not generic execution');
assert.equal(cardTheme('minor-1-4'),'resilience','Cups Five preserves loss and remaining support');
assert.equal(cardTheme('minor-1-4',true),'cooperation','Cups Five reversed concerns returning connections');
assert.equal(cardTheme('minor-2-3'),'capacity');assert.equal(cardTheme('minor-2-3',true),'budget');
assert.equal(cardTheme('minor-3-2'),'resources','Pentacles Three is skill and collaboration');
assert.equal(cardTheme('major-10',true),'budget','reversed Wheel concerns surplus, not an invented downturn');
const worldItems=['major-19','minor-0-10','minor-1-4','major-14','major-21'].map(id=>({id,reversed:false}));
const world=translateTarotFinancialReading(tarotVerdict('world',worldItems),{...ctx,spread:'world'});traceable(world);
const advice=world.evidence.filter(f=>f.role==='advice');assert.equal(advice.length,2);
for(const f of advice){const claim=world.claims.find(c=>c.kind==='advice'&&c.evidenceIds.includes(f.id));assert.ok(claim);assert.match(claim.text,/吉凶の集計に加えない/);}
const duplicate=structuredClone(tarotVerdict('world',worldItems));
Object.assign(duplicate.contributions[2],{...duplicate.contributions[1],position:SPREADS.world.positions[2]});
assert.equal(translateTarotFinancialReading(duplicate,{...ctx,spread:'world'}).available,false,'duplicates are impossible in a single deck spread');
for(const mutate of [v=>delete v.score,v=>v.mode='mixed',v=>v.contributions[0].score=99]){
 const verdict=tarotVerdict('daily',[{id:'major-19',reversed:false}]);mutate(verdict);
 assert.equal(translateTarotFinancialReading(verdict,ctx).available,false);
}
for(const mutate of [s=>delete s.verdict.score,s=>s.verdict.mode='mixed',s=>s.verdict.factors[0].direction=-1,s=>s.verdict.factors.push({id:'unknown'})]){
 const input=structuredClone(sky);mutate(input);assert.equal(translateSkyFinancialReading(input,ctx).available,false);
}
const malformedPeriod=structuredClone(reading.periods[0]);malformedPeriod.astrologyEvidence.push({id:'unrecognized',totalScore:0});
assert.equal(translateStockFinancialReading(reading,malformedPeriod).sections[0].available,false,'malformed factors cannot be silently dropped even when their net score is zero');
const divergentPartial=combineFinancialInterpretations([...combined.sections,interpretFinancialEvidence({method:'tarot',mode:'mixed',evidence:[]})]);
assert.equal(divergentPartial.status,'divergent');assert.equal(divergentPartial.hasWithheld,true);assert.match(divergentPartial.summary,/保留/);
console.log('Detailed symbolism: all 156 theme mappings, orientation-specific examples, both world advice positions, malformed/duplicate sources and withheld disagreement passed');

const tied=interpretFinancialEvidence({...pack,sourceScore:4,evidence:[
 {id:'z-source-first',theme:'growth',tone:1,weight:2,source:'最初の計算根拠'},
 {id:'a-source-second',theme:'budget',tone:1,weight:2,source:'次の計算根拠'}]});
assert.equal(tied.claims.find(c=>c.kind==='interpretation').evidenceIds[0],'z-source-first','equal strengths preserve calculator order, not alphabetical IDs');
for(const mutate of [s=>s.verdict.factors[0].orb=-1,s=>s.verdict.factors[0].orb=5,s=>s.verdict.factors[0].bodies=['Jupiter','Jupiter'],s=>{const f=structuredClone(s.verdict.factors[0]);f.id+='-copy';f.bodies.reverse();s.verdict.factors.push(f);s.verdict.score*=2;}]){
 const input=structuredClone(sky);mutate(input);assert.equal(translateSkyFinancialReading(input,ctx).available,false);
}
const missingRetro=structuredClone(mercury);missingRetro.verdict.factors[0].bodies=['Mars'];
assert.equal(translateSkyFinancialReading(missingRetro,ctx).available,false,'Mars retrograde cannot acquire the Mercury/Venus caution coefficient');

// Bind numerical evidence to the actual identifier, anchor and 30-day bucket.
const anchored=codeCycleAt('7203','2026-12-05',0);
assert.deepEqual([anchored.coreNumber,anchored.positionRoot,anchored.dateRoot,anchored.sum,anchored.number],[3,5,9,17,8]);
assert.deepEqual(anchored.period,{from:'2026-12-06',to:'2027-01-04'});
assert.equal(codeCycleAt('130A','2026-12-05',0).number,7);
for(let offset=0;offset<3;offset++){
 const cycle=codeCycleAt('7203','2026-12-05',offset),result=translateNumerologyFinancialReading(cycle);traceable(result);
 assert.equal(result.subject.scope,'company');assert.equal(result.subject.key,'7203');assert.equal(result.asOfDate,'2026-12-05');
 assert.deepEqual(result.period,cycle.period);assert.match(result.body,/基礎数3＋加重数5＋基準日数9/);
 assert.deepEqual(result,translateNumerologyFinancialReading(cycle,{subject:result.subject,asOfDate:result.asOfDate,period:result.period}));
}
for(const context of [{subject:{scope:'company',key:'6758'}},{subject:{scope:'market',key:'7203'}},{asOfDate:'2026-12-06'},{period:{from:'2026-12-06',to:'2027-02-03'}}]){
 assert.equal(translateNumerologyFinancialReading(anchored,context).available,false,'a cycle cannot be relabelled as another target/date/horizon');
}
for(const mutate of [c=>c.sum++,c=>c.positionRoot=1,c=>c.anchorDate='2026-12-06',c=>c.periodOffset=1,c=>c.period.to='2027-01-05',c=>delete c.ticker,c=>delete c.anchorDate,c=>c.methodId='unknown']){
 const cycle=structuredClone(anchored);mutate(cycle);assert.equal(translateNumerologyFinancialReading(cycle).available,false,'all arithmetic/provenance must agree');
}
assert.equal(translateSkyFinancialReading(sky,{period:{from:sky.date,to:'2027-01-04'}}).available,false,'instantaneous sky cannot acquire a month-long reading');
assert.equal(translateSkyFinancialReading(sky,{asOfDate:'2026-12-06'}).available,false);
for(const mutate of [p=>p.from='2026-12-07',p=>p.to='2027-01-05',p=>p.scanDays=29,p=>p.astrologyContext.timeZone='Asia/Tokyo',p=>delete p.astrologyContext]){
 const period=structuredClone(reading.periods[0]);mutate(period);assert.equal(translateStockFinancialReading(reading,period).sections[0].available,false);
}
const otherReference={...reading,referenceDate:'2000-01-02'};
assert.equal(translateStockFinancialReading(otherReference,reading.periods[0]).sections[0].available,false,'an old chart cannot be presented as a new enterprise date');
const leap=codeCycleAt('7203','2024-02-28',0);assert.deepEqual(leap.period,{from:'2024-02-29',to:'2024-03-29'});
assert.throws(()=>codeCycleAt('7203','2026-02-29',0));
console.log('Bound reading context: hand-calculated numeric examples, all 3 buckets, altered targets/dates/arithmetic, leap-day boundaries and single-instant sky horizon passed');

const jstSky={...sky,date:'2026-12-06',calculatedAt:'2026-12-05T15:30:00Z',calendarTimeZone:'Asia/Tokyo'};
traceable(translateSkyFinancialReading(jstSky));
assert.equal(translateSkyFinancialReading({...jstSky,date:'2026-12-05'}).available,false,'date labels must agree with the instant in the selected zone');
assert.equal(translateSkyFinancialReading({...jstSky,calendarTimeZone:'unsupported'}).available,false);

// Vocabulary varies with the actual theme/tone, never with random dates.
assert.deepEqual(Object.keys(FINANCIAL_THEME_PROSE).sort(),Object.keys(FINANCIAL_THEMES).sort());
const languageSamples=new Set();
for(const [theme,variants]of Object.entries(FINANCIAL_THEME_PROSE)){
 assert.equal(variants.length,3);assert.ok(Object.isFrozen(variants));
 for(const [index,tone]of [1,-1,0].entries())for(const scope of ['person','company','market']){
  const sample={method:'tarot',mode:tone>0?'good':tone<0?'caution':'mixed',subject:{scope,key:'language-test',label:'表現確認'},evidence:[{id:'symbol-'+theme,theme,tone,weight:2,source:'元の象徴ABC'}]};
  const result=interpretFinancialEvidence(sample);traceable(result);
  assert.equal(result.normalizedScore,tone*2);assert.equal(result.sourceMode,sample.mode);
  assert.equal(result.reading,'今回の読みでは、'+variants[index]);
  assert.ok(result.reading.length<=180,'single-source interpretation remains concise');
  assert.ok(result.reading.split('。').filter(Boolean).length>=2);
  assert.doesNotMatch(result.reading,/という視点へ読み替えます|元の象徴ABC|株価が上がる|確実に/);
  assert.match(result.body,/手がかり：「元の象徴ABC」/);
  assert.ok(result.claims.some(c=>c.reading===result.reading&&c.evidenceIds.includes('symbol-'+theme)));
  assert.deepEqual(result,interpretFinancialEvidence(sample));languageSamples.add(result.reading);
 }
}
assert.equal(languageSamples.size,48,'all sixteen themes have distinct supportive/cautionary/neutral prose');
assert.ok(mixed.claims.find(c=>c.kind==='counter').reading.startsWith('一方、'));
for(const claim of world.claims.filter(c=>c.kind==='advice'))assert.match(claim.reading,/吉凶の集計に加えない助言/);
console.log('Readable language: 48 theme/tone passages across 3 scopes, concise sentences, deterministic output, source traces and unchanged scoring passed');

let skyCases=0;const skyPassages=new Set(),bodies=Object.keys(BODY_LABELS),overviewStories=new Map(),sourceReadings=new Map();
function checkBeginnerOverview(lenses){
 for(const lens of lenses){
  if(!lens.available){assert.equal(lens.plain,'');assert.equal(lens.story,'');assert.deepEqual(lens.steps,[]);assert.equal(lens.words,'');assert.equal(lens.followup,'');continue;}
  assert.match(lens.plain,/今回のテーマ/);assert.match(lens.story,/^説明のための架空の例：/);
  assert.equal(lens.steps.length,3);assert.ok(lens.steps.every(s=>s.length>15));assert.ok(lens.words.length>30);
  assert.doesNotMatch(lens.story,/必ず|買い推奨|売り推奨|\d\s*[%％]/);
  overviewStories.set(lens.id+':'+lens.state,lens.story);
  assert.ok(lens.followup.length>60);assert.match(lens.followup,/確認|未確認/);
  for(const source of [...lens.support,...lens.caution]){
   assert.ok(source.reading.length>40);assert.doesNotMatch(source.reading,/undefined|NaN|必ず|確実に/);
   if(sourceReadings.has(source.id))assert.equal(sourceReadings.get(source.id),source.reading);
   sourceReadings.set(source.id,source.reading);
  }
 }
}
for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)for(const aspect of ASPECT_DEFINITIONS){
 const pair=[bodies[i],bodies[j]],verdict=interpretEconomy([{bodies:pair,type:aspect.id,orb:1,label:pair.map(b=>BODY_LABELS[b]).join('と'),aspect:aspect.label}],[],{label:''});
 const input={...sky,verdict},before=JSON.stringify(input),result=translateSkyFinancialReading(input,ctx);
 assert.equal(JSON.stringify(input),before);
 if(!verdict.factors.length){assert.equal(result.available,false);continue;}
 traceable(result);assert.match(result.reading,/配置から読む理由/);assert.match(result.reading,/具体例/);
 for(const body of pair)assert.ok(result.reading.includes(BODY_LABELS[body]));
 assert.ok(result.reading.includes(aspect.label));assert.match(result.reading,/実際に起きていると判断したものではありません/);
 assert.equal(result.sourceScore,verdict.score);assert.equal(result.sourceMode,verdict.mode);
 assert.equal(result.economicOverview.length,3);
 checkBeginnerOverview(result.economicOverview);
 assert.equal(result.economicSynthesis.sourceMode,verdict.mode);
 assert.equal(result.economicSynthesis.asOfDate,sky.date);
 assert.equal(result.economicSynthesis.calculatedAt,result.calculatedAt);
 assert.ok(result.economicSynthesis.paragraphs.length>=2);
 for(const paragraph of result.economicSynthesis.paragraphs){
  assert.ok(paragraph.text.length>60);
  for(const id of paragraph.evidenceIds)assert.ok(result.evidence.some(f=>f.id===id));
  assert.doesNotMatch(paragraph.text,/undefined|NaN|必ず|確実に|\d\s*[%％]/);
 }
 for(const lens of result.economicOverview){
  for(const source of [...lens.support,...lens.caution])assert.ok(result.evidence.some(f=>f.id===source.id&&f.source===source.text));
  assert.equal(lens.available,lens.support.length+lens.caution.length>0);
  if(lens.available){assert.ok(lens.example.length>70);assert.ok(lens.question.length>20);}else{assert.match(lens.reading,/保留/);assert.equal(lens.example,'');}
  assert.match(lens.limitation,/観測した結果ではありません/);
 }
 assert.deepEqual(result,translateSkyFinancialReading(input,ctx));skyPassages.add(result.reading);skyCases++;
 const forged=structuredClone(input);forged.verdict.factors[0].strength+=1;
 assert.equal(translateSkyFinancialReading(forged,ctx).available,false);
}
assert.equal(skyPassages.size,skyCases,'each verified planet pair and angle keeps its own explanation');
for(const body of ['Mercury','Venus']){
 const result=translateSkyFinancialReading({...sky,verdict:interpretEconomy([],[{body,label:BODY_LABELS[body]}],{label:''})},ctx);
 traceable(result);assert.match(result.reading,/見かけの動き/);assert.match(result.reading,/以前の説明と現在の資料/);
}
const opposedSky=translateSkyFinancialReading({...sky,verdict:interpretEconomy([...aspects,{bodies:['Venus','Mars'],type:'sextile',orb:1,label:'金星と火星',aspect:'セクスタイル'},{bodies:['Mercury','Saturn'],type:'square',orb:2,label:'水星と土星',aspect:'スクエア'}],[],{label:''})},ctx);
traceable(opposedSky);assert.ok(opposedSky.claims.some(c=>c.kind==='counter'&&c.reading.includes('水星')&&c.reading.includes('土星')));
checkBeginnerOverview(opposedSky.economicOverview);
checkBeginnerOverview(translateSkyFinancialReading({...sky,verdict:interpretEconomy([...aspects,{bodies:['Mars','Saturn'],type:'square',orb:1,label:'火星と土星',aspect:'スクエア'}],[],{label:''})},ctx).economicOverview);
assert.equal(overviewStories.size,9);assert.equal(new Set(overviewStories.values()).size,9);
console.log('Sky depth: '+skyCases+' verified planet/aspect explanations, both retrogrades, counterevidence, unchanged sources and forged-factor rejection passed');
assert.equal(new Set([...sourceReadings.entries()].filter(([id])=>id.startsWith('aspect:')).map(([,text])=>text)).size,skyCases);
assert.ok(opposedSky.economicOverview.some(lens=>lens.state==='mixed'&&lens.support.length&&lens.caution.length));
const onlyFunding=translateSkyFinancialReading({...sky,verdict:interpretEconomy([{bodies:['Saturn','Pluto'],type:'trine',orb:1,label:'土星と冥王星',aspect:'トライン'}],[],{label:''})},ctx);
assert.equal(onlyFunding.economicOverview.find(x=>x.id==='activity').available,false);
assert.equal(onlyFunding.economicOverview.find(x=>x.id==='sentiment').available,false);
assert.equal(onlyFunding.economicOverview.find(x=>x.id==='funding').available,true);
assert.match(onlyFunding.economicSynthesis.paragraphs.find(x=>x.title==='経済と資金を合わせて読む範囲').text,/保留/);
assert.ok(!onlyFunding.economicSynthesis.paragraphs.some(x=>x.title==='相場運としての受け止め方'));
checkBeginnerOverview(onlyFunding.economicOverview);
const editableOverview=translateSkyFinancialReading(sky,ctx);editableOverview.economicOverview[0].steps[0]='書き換え';
assert.notEqual(translateSkyFinancialReading(sky,ctx).economicOverview[0].steps[0],'書き換え');
assert.deepEqual(translateSkyFinancialReading({...sky,prices:[999],sentiment:'強気'},ctx).economicOverview,skyText.economicOverview);
assert.equal(translateSkyFinancialReading({...sky,verdict:{...sky.verdict,score:999}},ctx).economicOverview,undefined);
assert.equal(translateSkyFinancialReading({...sky,verdict:{...sky.verdict,score:999}},ctx).economicSynthesis,undefined);
assert.deepEqual(translateSkyFinancialReading({...sky,prices:[999],sentiment:'強気'},ctx).economicSynthesis,skyText.economicSynthesis);
assert.match(opposedSky.economicSynthesis.paragraphs.find(x=>x.title==='経済の動きと、お金の条件をつなぐと').text,/計画の魅力.*続けられる条件/);
console.log('Economic overview: three source-linked lenses across all verified sky pairs, mixed/withheld fields, unchanged scoring and no market-data inference passed');
