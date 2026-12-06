import {summarizeCompanyEvidence,companyPeriodMessage,companyAspectScore} from '../src/financial/company-astrology-rules.js';
import {translateStockFinancialReading} from '../src/financial/financial-interpretation-adapters.js';
import {shiftFinancialDay} from '../src/financial/financial-time.js';
import assert from 'node:assert/strict';
import {DECK,SPREADS,interpret,tarotVerdict} from '../src/financial/tarot.js';
import {interpretEconomy} from '../src/financial/astrology-core.js';
import {codeNumerology,codeCycleAt,readStockSymbolic,companyDateAspects} from '../src/financial/stock-reading-core.js';
import {BUILTIN_STOCKS} from '../src/financial/stock-directory.js';
// Check the entire public deck, including the edge case of positive reversals:
// the detail, evidence and summary must refer to the very same orientation.
let orientations=0;
for(const card of DECK)for(const reversed of [false,true]){
 const item={id:card.id,reversed},reading=interpret(item,'今日のメッセージ'),verdict=tarotVerdict('daily',[item]);
 assert.equal(verdict.dominant.meaning,reading.meaning);
 assert.equal(verdict.dominant.theme,reading.theme);
 assert.equal(verdict.dominant.orientation,reading.orientation);
 assert.equal(verdict.score,reading.tone*2);
 assert.equal(verdict.score,verdict.supportScore-verdict.cautionScore);
 assert.ok(verdict.action.includes(reading.meaning));
 assert.ok(reading.theme.endsWith(reading.meaning));
 orientations++;
}
assert.equal(orientations,156);
const reversedSwords=interpret({id:'minor-2-9',reversed:true},'今日のメッセージ');
assert.match(reversedSwords.theme,/一時的な好転/);
assert.doesNotMatch(reversedSwords.theme,/痛みを伴う終わり/);
const neutral=tarotVerdict('daily',[{id:'major-0',reversed:false}]);
assert.equal(neutral.evidenceState,'neutral');assert.equal(neutral.label,'平');assert.match(neutral.reason,/偏りを示す集計材料はありません/);
assert.doesNotMatch(neutral.action,/好機と注意が混じる/);
// A neutral current card must not be cited as the cause of a negative verdict
// that actually comes from the turn and long-term positions.
const world=[{id:'major-0',reversed:false},{id:'major-19',reversed:false},{id:'major-3',reversed:false},{id:'major-16',reversed:false},{id:'major-15',reversed:false}];
const caution=tarotVerdict('world',world);
assert.equal(caution.mode,'caution');assert.equal(caution.dominant.tone,-1);assert.equal(caution.dominant.card,'塔');
assert.ok(caution.reason.includes('転換の象徴の塔'));assert.ok(caution.action.includes(caution.dominant.meaning));
const changedAdvice=tarotVerdict('world',world.map((c,i)=>i===1?{id:'minor-2-9',reversed:false}:c));
assert.equal(changedAdvice.score,caution.score,'advice-only positions do not silently change scoring');
assert.throws(()=>{DECK[0].positive='changed';},TypeError);
assert.throws(()=>{SPREADS.world.weights[0]=0;},TypeError);
const phase={label:'新月付近'};
const aspect=(label,type,orb)=>({bodies:['Venus','Saturn'],type,orb,label,aspect:type});
const economy=interpretEconomy([aspect('支持の角度','trine',1),aspect('注意A','square',1),aspect('注意B','opposition',1)],[],phase);
assert.equal(economy.score,economy.supportScore-economy.cautionScore);
assert.equal(economy.mode,'caution');assert.equal(economy.dominant.direction,-1);
assert.ok(economy.reason.includes('注意'));assert.ok(!economy.reason.startsWith('根拠：支持の角度'));
const missing=interpretEconomy([],[],phase);
assert.equal(missing.evidenceState,'none');assert.equal(missing.dominant,null);
assert.match(missing.conclusion,/材料がありません/);assert.doesNotMatch(missing.conclusion,/拮抗/);
assert.equal(missing.phaseRole,'context-only');
const weak=interpretEconomy([aspect('弱い支持','trine',3)],[],phase);
assert.equal(weak.mode,'mixed');assert.equal(weak.evidenceState,'one-sided');assert.doesNotMatch(weak.conclusion,/拮抗/);
// Independently verify the visible 1-based interval and the actual 0-based
// offset agree; check digital roots with modulo rather than the production loop.
for(const stock of BUILTIN_STOCKS)for(const date of ['2024-02-29','2026-12-31','2027-01-01'])for(let offset=0;offset<3;offset++){
 const cycle=codeCycleAt(stock.code,date,offset);
 assert.equal(cycle.coreNumber,codeNumerology(stock.code).number);
 assert.equal(cycle.sum,cycle.coreNumber+cycle.positionRoot+cycle.dateRoot+offset);
 assert.equal(cycle.number,(cycle.sum-1)%9+1);
 assert.match(cycle.basis,new RegExp('区間補正'+offset+'（'+(offset+1)+'区間目）'));
 assert.ok(cycle.basis.includes(' = '+cycle.sum+' → '+cycle.number));
}
let balanced=false;
const mock={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:({body,date})=>({elon:date.getUTCFullYear()===2000?({Jupiter:40,Saturn:100}[body]??50):({Jupiter:0,Saturn:0,Uranus:balanced?50:0,Mars:balanced?50:0}[body]??50)})};
const params={stock:{code:'7203',name:'企業テスト'},asOfDate:'2026-01-01',referenceDate:'2000-01-01',astronomy:mock};
for(const p of readStockSymbolic(params).periods){
 assert.equal(p.mood,'慎重');assert.ok(p.astrologyEvidence[0].totalScore<0);
 assert.ok(!p.grounds[0].includes('発展・組み合わせ'));assert.ok(p.grounds.some(g=>g.startsWith('反対の象徴：')&&g.includes('木星')));
 assert.equal(p.astrologyScore,p.astrologyEvidence.reduce((s,e)=>s+e.totalScore,0)/p.scanDays);
}
balanced=true;
for(const p of readStockSymbolic(params).periods){
 assert.equal(p.mood,'平');assert.equal(p.astrologyScore,0);
 assert.ok(p.grounds.some(g=>g.includes('木星')));assert.ok(p.grounds.some(g=>g.includes('土星')));
}
console.log('Financial consistency: 156 tarot orientations, neutral/opposed evidence, dominant causes, protected rules, numeric visible formulas, company-period aggregation and counterevidence passed');

// Independently enumerate the calculator's daily outputs and compare the
// grouped ledger, rather than just comparing two copies of the period total.
const balancedReading=readStockSymbolic(params);
for(const period of balancedReading.periods){
 const daily=Array.from({length:30},(_,i)=>({date:shiftFinancialDay(period.from,i),aspects:companyDateAspects(params.referenceDate,shiftFinancialDay(period.from,i),mock)}));
 const support=daily.reduce((s,d)=>s+d.aspects.filter(a=>a.score>0).length,0),caution=daily.reduce((s,d)=>s+d.aspects.filter(a=>a.score<0).length,0);
 assert.equal(period.astrologySummary.supportPoints,support);assert.equal(period.astrologySummary.cautionPoints,caution);
 assert.equal(period.astrologySummary.supportDays,daily.filter(d=>d.aspects.some(a=>a.score>0)).length);
 assert.equal(period.astrologySummary.opposedDays,daily.filter(d=>d.aspects.some(a=>a.score>0)&&d.aspects.some(a=>a.score<0)).length);
 assert.equal(period.astrologySummary.state,'opposed');assert.match(period.message,/併存/);
 for(const f of period.astrologyEvidence){
  assert.deepEqual(f.activeDates,daily.filter(d=>d.aspects.some(a=>a.transitBody===f.transitBody&&a.natalBody===f.natalBody&&a.aspect===f.aspect)).map(d=>d.date));
  assert.equal(f.days,f.activeDates.length);assert.ok(f.activeDates.includes(f.date));
 }
}
const from='2026-01-02',to='2026-01-31';
const factor=(transitBody,natalBody,aspect,score,activeDates)=>({transitBody,natalBody,aspect,score,activeDates,orb:1,date:activeDates[0],days:activeDates.length,totalScore:score*activeDates.length});
const positive=factor('Jupiter','Sun','trine',1,[from]);
const other=factor('Jupiter','Saturn','sextile',1,[from]);
const simultaneous=summarizeCompanyEvidence([positive,other],from,to);
assert.equal(simultaneous.supportPoints,2);assert.equal(simultaneous.supportDays,1);assert.equal(simultaneous.quietDays,29);assert.equal(simultaneous.averageScore,2/30);
const sparse=factor('Saturn','Sun','square',-1,['2026-01-03','2026-01-31']);
const staggered=summarizeCompanyEvidence([positive,sparse],from,to);
assert.equal(staggered.state,'opposed');assert.equal(staggered.opposedDays,0);assert.equal(staggered.cautionDays,2);assert.equal(staggered.quietDays,27);assert.equal(staggered.averageScore,-1/30);
assert.match(companyPeriodMessage(staggered),/併存/);
for(const mutate of [f=>f.activeDates.push(from),f=>f.activeDates[0]='2026-02-01',f=>f.date='2026-01-10',f=>f.score=-1,f=>f.orb=3.001,f=>f.transitBody='Moon']){
 const broken=structuredClone(positive);mutate(broken);assert.equal(summarizeCompanyEvidence([broken],from,to),null);
}
assert.equal(summarizeCompanyEvidence([positive,positive],from,to),null);
assert.equal(summarizeCompanyEvidence([positive,{...positive,aspect:'conjunction'}],from,to),null,'one pair cannot have two different major aspects within a 3 degree orb on the same date');
assert.equal(summarizeCompanyEvidence([],from,'2026-01-30'),null);
assert.equal(companyAspectScore('Moon','Sun','conjunction'),null);
const stateMock=transits=>({SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:({body,date})=>({elon:date.getUTCFullYear()===2000?0:transits[body]})});
const noFactors=readStockSymbolic({...params,astronomy:stateMock({Jupiter:20,Saturn:20,Uranus:20,Mars:20})});
const neutralPeriod=readStockSymbolic({...params,astronomy:stateMock({Jupiter:90,Saturn:60,Uranus:120,Mars:60})});
for(const p of noFactors.periods){assert.equal(p.astrologySummary.state,'none');assert.match(p.message,/材料がありません/);assert.equal(translateStockFinancialReading(noFactors,p).sections[0].available,false);}
for(const p of neutralPeriod.periods){assert.equal(p.astrologySummary.state,'neutral');assert.match(p.message,/中立/);assert.equal(p.astrologySummary.quietDays,30);assert.equal(translateStockFinancialReading(neutralPeriod,p).sections[0].status,'neutral');}
for(const mutate of [p=>p.mood='吉',p=>p.astrologySummary.supportPoints++,p=>p.astrologyEvidence[0].activeDates[0]='2025-01-01']){
 const p=structuredClone(balancedReading.periods[0]);mutate(p);assert.equal(translateStockFinancialReading(balancedReading,p).sections[0].available,false);
}
console.log('Company period evidence: independent daily enumeration, sparse/simultaneous dates, points vs days, opposing/absent/neutral states and invalid-ledger withholding passed');

const movingMock={SunPosition:()=>({elon:0}),EclipticGeoMoon:()=>({lon:0}),GeoVector:(body,date)=>({body,date}),Ecliptic:({body,date})=>({elon:date.getUTCFullYear()===2000?0:body==='Jupiter'?120+date.getUTCDate()-3:20})};
const briefPeriod=readStockSymbolic({...params,astronomy:movingMock}).periods[0];
assert.equal(briefPeriod.astrologySummary.supportPoints,15);assert.equal(briefPeriod.astrologySummary.supportDays,5);assert.equal(briefPeriod.astrologySummary.quietDays,25);
assert.equal(briefPeriod.astrologyScore,0.5);assert.equal(briefPeriod.mood,'平');assert.match(briefPeriod.message,/一方向/);
for(const f of briefPeriod.astrologyEvidence){assert.deepEqual(f.activeDates,['2026-01-02','2026-01-03','2026-01-04','2026-01-05','2026-01-06']);assert.equal(f.date,'2026-01-03');assert.equal(f.orb,0);}
