import assert from 'node:assert/strict';
import {DECK,SPREADS,interpret,tarotVerdict} from '../src/financial/tarot.js';
import {interpretEconomy} from '../src/financial/astrology-core.js';
import {codeNumerology,codeCycleAt,readStockSymbolic} from '../src/financial/stock-reading-core.js';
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
