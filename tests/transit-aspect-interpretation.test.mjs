import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const context={};vm.createContext(context);
for(const file of ['src/reading/astrology-birth-context.js','src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js','src/ui/method-reading-overview.js'])vm.runInContext(await readFile(file,'utf8'),context);
const app=await readFile('app.html','utf8');
for(const name of ['V191R_PLANET_WORDS','V191R_HOUSE_THEMES'])vm.runInContext(app.split(/\r?\n/).find(line=>line.startsWith('const '+name+'=')),context);
const planets=vm.runInContext('V191R_PLANET_WORDS',context),houses=vm.runInContext('V191R_HOUSE_THEMES',context);
const scoreLine=app.split(/\r?\n/).find(line=>line.includes("if(key==='astrology'){let soft="));
const birthContext=context.KOYOMI_ASTROLOGY_BIRTH_CONTEXT.capture({birthDate:new Date(1990,0,1),birthTime:'12:00',lat:35,lon:135},{timeAccuracy:'exact',utcOffset:9});
const inputFor=transits=>{
 const actual=vm.runInNewContext("let score,factors;const key='astrology',a={transits};"+scoreLine+';({score,factors})',{transits,v191zEphemerisName:()=> 'local'});
 return {methodId:'astrology',domain:'work',date:'2026-12-08',score:Math.max(10,Math.min(96,actual.score)),confidence:72,sourceFirst:true,generatedAction:true,evidence:actual.factors,transitAssets:{birthContext,transits,planetMeanings:planets,houseMeanings:houses}};
};
const interpret=context.KOYOMI_METHOD_INTERPRETATION.interpret,adapter=context.KOYOMI_PERSONA_ADAPTER;
const aspects=[['合',0,3],['セクスタイル',60,2.5],['スクエア',90,3],['トライン',120,3],['オポジション',180,3]],principles=new Set(),examples=new Set();
let cases=0;
for(const [name,angle] of aspects)for(let house=1;house<=12;house++){
 const input=inputFor([{tp:'土星',np:'月',name,house,orb:1}]),before=JSON.stringify(input),parsed=interpret(input),detail=parsed.story.transitReading;
 assert.ok(detail);assert.equal(detail.referenceAngle,angle);assert.equal(detail.orb,1);assert.equal(detail.basis,`土星→出生月 ${name}（第${house}室）`);
 assert.ok(parsed.story.readingBody.includes(`基準角${angle}°`));assert.ok(parsed.story.readingBody.includes(`出生図の${house}番目の生活分野`));assert.ok(parsed.story.readingBody.includes(detail.example));
 assert.match(parsed.story.readingBody,/オーブは基準角からのずれで、的中率ではありません/);
 assert.equal(interpret({...input,date:'2026-12-09',score:95}).story.readingBody,parsed.story.readingBody);
 for(const domain of ['work','relationship','money','overall','health'])for(const mode of ['sister','zubat']){
  const out=adapter.applyDivination('計算済み資料',{...input,domain,mode});
  assert.equal(out.narrative.quality.pass,true,`${name}/${house}/${domain}/${mode}: ${out.narrative.quality.issues}`);
  if(domain!=='health'){
   assert.ok(out.text.includes(detail.principle));assert.ok(out.text.includes(detail.example));
   const view=context.KOYOMI_METHOD_READING_OVERVIEW.describe('astrology',out.text);
   assert.equal(view.status,'ready');assert.ok(view.preview.includes(`基準角${angle}°`));
  }
  assert.doesNotMatch(out.text,/undefined|必ず成功|病気になる/);cases++;
 }
 assert.equal(JSON.stringify(input),before);principles.add(detail.principle);examples.add(detail.example);
}
assert.equal(principles.size,5);assert.equal(examples.size,60);
const agreementExample=name=>interpret(inputFor([{tp:'土星',np:'月',name,house:7,orb:1}])).story.transitReading.example;
assert.match(agreementExample('合'),/自分の希望と相手の条件/);
assert.match(agreementExample('セクスタイル'),/協力してほしい点.*提案/);
assert.match(agreementExample('スクエア'),/認識が違う.*担当と期限を決め直し/);
assert.match(agreementExample('トライン'),/合意できている分担.*準備済み/);
assert.match(agreementExample('オポジション'),/相手に合わせる部分と自分が選ぶ部分/);
// All planet pairs retain their actual ordered roles while gaining the same
// angle/house explanation. This table never computes replacement positions.
for(const tp of Object.keys(planets))for(const np of Object.keys(planets)){
 for(const [name] of aspects)for(let house=1;house<=12;house++){
  const input=inputFor([{tp,np,name,house,orb:1}]),story=interpret(input).story;
  assert.equal(story.transitReading.basis,`${tp}→出生${np} ${name}（第${house}室）`);
  assert.ok(story.readingBody.includes(`選択日の${tp}と、生まれた時の${np}`));
  const out=adapter.applyDivination('計算済み資料',input);
  assert.equal(out.narrative.quality.pass,true,`${tp}/${np}/${name}/${house}: ${out.narrative.quality.issues}`);cases++;
 }
}
for(const [name,,limit] of aspects){
 assert.ok(interpret(inputFor([{tp:'水星',np:'金星',name,house:7,orb:limit}])).story.transitReading);
 const story=interpret(inputFor([{tp:'水星',np:'金星',name,house:7,orb:limit+0.00001}])).story;
 assert.equal(story.transitReading,null);assert.equal(story.profileFocus,null);
}
for(const orb of [0,0.00001,0.0005,0.001,0.123456,2.99999]){
 const detail=interpret(inputFor([{tp:'木星',np:'太陽',name:'トライン',house:10,orb}])).story.transitReading;
 assert.equal(detail.orb,orb);
 if(orb>0)assert.notEqual(detail.orbText,'0°','display rounding must not turn a near-exact aspect into an exact one');
 if(orb>0&&orb<0.001)assert.equal(detail.orbText,'0.001°未満');
}
const tied=[{tp:'水星',np:'金星',name:'トライン',house:10,orb:1},{tp:'月',np:'火星',name:'スクエア',house:10,orb:1},{tp:'太陽',np:'土星',name:'合',house:10,orb:1}];
const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const expected=interpret(inputFor(tied)).story;
for(const order of orders){
 const input=inputFor(order.map(i=>tied[i])),before=JSON.stringify(input),story=interpret(input).story;
 assert.deepEqual(story.profileFocus.transitFocus,expected.profileFocus.transitFocus);assert.equal(story.readingBody,expected.readingBody);assert.equal(story.transitReading.basis,expected.transitReading.basis);assert.equal(JSON.stringify(input),before);
}
const sameTransit=[{tp:'土星',np:'月',name:'スクエア',house:10,orb:1},{tp:'土星',np:'太陽',name:'トライン',house:10,orb:1}];
assert.equal(interpret(inputFor(sameTransit)).story.profileFocus.transitFocus.np,'太陽');
assert.equal(interpret(inputFor([...sameTransit].reverse())).story.profileFocus.transitFocus.np,'太陽');
const moneyRelevant=[{tp:'土星',np:'太陽',name:'スクエア',house:2,orb:2},{tp:'木星',np:'月',name:'トライン',house:10,orb:0.1}];
assert.equal(interpret({...inputFor(moneyRelevant),domain:'money'}).story.profileFocus.transitFocus.house,2,'domain relevance still precedes orb');
for(const patch of [{transitAssets:undefined},{evidence:['調和トランジット強度0.0','緊張トランジット強度0.0','主要トランジット3件']},{transitAssets:{transits:tied}}]){
 const parsed=interpret({...inputFor(tied),...patch});assert.ok(!parsed||parsed.story.transitReading===null,'missing or inconsistent evidence never produces an aspect explanation');
}
assert.equal(interpret(inputFor([tied[0],tied[0]])).story.transitReading,null);
for(const patch of [{confidence:20},{psychRisk:90}]){
 const out=adapter.applyDivination('計算済み資料',{...inputFor(tied),...patch});assert.notEqual(out.narrative.structure,'symbolic-story');assert.equal(out.narrative.quality.pass,true);
}
console.log(`Transit aspect interpretation: ${cases} renders, five distinct aspects × 12 houses, 100 planet pairs, orb boundaries/precision, permutation invariance and source/safety guards passed`);
