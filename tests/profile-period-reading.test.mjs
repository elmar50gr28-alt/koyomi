import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const context={};vm.createContext(context);
for(const path of ['src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js','src/reading/calculation-readiness.js','src/reading/integrated-judgment-core.js'])vm.runInContext(await readFile(path,'utf8'),context);
const app=await readFile('app.html','utf8');
for(const name of ['NUM_FULL','NINE_STAR_FULL'])vm.runInContext(app.split('\n').find(line=>line.startsWith('const '+name+'=')),context);
const numbers=vm.runInContext('NUM_FULL',context),stars=vm.runInContext('NINE_STAR_FULL',context),names=Object.keys(stars);
const api=context.KOYOMI_METHOD_INTERPRETATION;
const base={domain:'work',confidence:80,score:80,system:'今日の流れ',action:'担当と期限を確認する',generatedAction:true,date:'2026-12-10'};
const fixture=(methodId,birth,period)=>{
 const evidence=methodId==='numerology'?['ライフパス'+birth,'個人年'+period,numbers[period]]:['本命'+birth+'（'+names[birth-1]+'）','日盤'+period+'（'+names[period-1]+'）'];
 return {...base,methodId,evidence,interpretationAssets:api.profilePeriodAssets(methodId,evidence,numbers,stars)};
};
let cases=0;
for(const methodId of ['numerology','kyusei']){
 const values=methodId==='numerology'?Object.keys(numbers).map(Number):names.map((_,i)=>i+1);
 for(const birth of values)for(const period of values){
  const input=fixture(methodId,birth,period),before=JSON.stringify(input),parsed=api.interpret(input);
  assert.equal(api.sourceIssue(input),'');assert.ok(parsed.story.profilePeriod);
  assert.equal(parsed.story.profilePeriod.birth.number,birth);assert.equal(parsed.story.profilePeriod.period.number,period);
  for(const asset of input.interpretationAssets)for(const part of asset.meaning.split('／'))assert.ok(parsed.story.body.includes(part),asset.basis);
  assert.ok(parsed.story.readingBody.includes(input.evidence[0]));assert.ok(parsed.story.readingBody.includes(input.evidence[1]));
  const reversed={...input,evidence:[...input.evidence].reverse(),interpretationAssets:[...input.interpretationAssets].reverse()};
  assert.equal(api.interpret(reversed).key,parsed.key);assert.equal(api.interpret(reversed).story.readingBody,parsed.story.readingBody);
  assert.equal(JSON.stringify(input),before);
  for(const domain of ['overall','work','money','relationship','growth'])for(const mode of ['sister','zubat']){
   const out=context.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',{...input,domain,mode});
   assert.equal(out.narrative.quality.pass,true,`${methodId}/${birth}/${period}/${domain}/${mode}: ${out.narrative.quality.issues}`);
   assert.ok(out.text.includes(parsed.story.profilePeriod.reading));cases++;
  }
  const changed=fixture(methodId,values[(values.indexOf(birth)+1)%values.length],period);
  assert.notEqual(api.interpret(changed).key,parsed.key,'birth classification participates even with identical year/day');
  const next=api.interpret(fixture(methodId,birth,values[(values.indexOf(period)+1)%values.length]));
  assert.equal(next.story.profilePeriod.birth.basis,parsed.story.profilePeriod.birth.basis);
  assert.notEqual(next.key,parsed.key);
 }
 const valid=fixture(methodId,1,2);
 const invalid=[
  {...valid,interpretationAssets:valid.interpretationAssets.slice(1)},
  {...valid,interpretationAssets:[...valid.interpretationAssets,valid.interpretationAssets[0]]},
  {...valid,evidence:[...valid.evidence,valid.evidence[0]]},
  {...valid,interpretationAssets:valid.interpretationAssets.map((x,i)=>i?x:{...x,meaning:'未確認の意味'})},
  {...valid,evidence:valid.evidence.map((x,i)=>i?x:methodId==='numerology'?'ライフパス777':'本命1（九紫火星）')},
 ];
 for(const input of invalid){
  const issue=api.sourceIssue(input);assert.match(issue,/判定保留/);assert.equal(api.interpret(input),null);
  const readiness=context.KOYOMI_CALCULATION_READINESS.assess(methodId,{validDate:true,nineStarAvailable:true,profilePeriodSourceIssue:issue});
  assert.equal(readiness.available,false);assert.equal(readiness.predictiveAccuracy,null);
  const aggregate=context.KOYOMI_INTEGRATED_JUDGMENT.build({domain:'overall',signals:[{id:methodId,score:99,available:readiness.available,confidence:readiness},{id:'shichu',score:50,available:true,confidence:80}]});
  assert.equal(aggregate.signals.find(x=>x.id===methodId).available,false);assert.equal(aggregate.score,50);
  const out=context.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',input);assert.match(out.text,/判定保留/);
 }
 assert.equal(api.profilePeriodIssue(methodId,valid.evidence,numbers,stars),'');
 assert.match(api.profilePeriodIssue(methodId,valid.evidence,{},{}),/判定保留/);
 assert.equal(api.profilePeriodIssue(methodId,undefined,numbers,stars),'','legacy readiness calls do not invent a source error');
 const care=context.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',{...valid,domain:'health',action:'必要な受診を優先する',psychRisk:95});
 assert.match(care.text,/受診|医療機関/);assert.notEqual(care.narrative.structure,'symbolic-story');
}
// Exercise the exact renderer expression rather than a duplicate test-side adapter.
context.window=context;
const expression=app.match(/interpretationAssets:(\['numerology','kyusei'\]\.includes\(key\)\?.*?):key==='timing'/)[1]+':undefined';
for(const key of ['numerology','kyusei']){
 const input=fixture(key,1,2);context.key=key;context.method={factors:input.evidence};
 assert.equal(JSON.stringify(vm.runInContext(expression,context)),JSON.stringify(input.interpretationAssets));
}
assert.match(app,/const conf=v191zConfidence\(c,key,factors\),available=/);
assert.match(app,/profilePeriodSourceIssue:globalThis\.KOYOMI_METHOD_INTERPRETATION\?\.profilePeriodIssue\?\.\(key,factors,/);
context.$=()=>null;context.v191zEphemerisActive=()=>false;context.selectedDate=new Date('2026-12-10T00:00:00+09:00');
context.KOYOMI_TRADITIONAL_CALENDAR={kyusei:()=>({available:true})};
vm.runInContext(app.split('\n').find(line=>line.startsWith('function v191zConfidence(')),context);
const person={i:{birthDate:new Date('1990-06-15T00:00:00+09:00')}};
for(const key of ['numerology','kyusei']){
 const valid=fixture(key,1,2);
 assert.equal(context.v191zConfidence(person,key,valid.evidence).available,true);
 assert.equal(context.v191zConfidence(person,key,[...valid.evidence,valid.evidence[0]]).available,false);
 assert.equal(context.v191zConfidence(person,key).available,true);
}
console.log(`Profile/period reading passed: ${cases} paired numerology/nine-star voice/domain cases, source validation and renderer integration`);
