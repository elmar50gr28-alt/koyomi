import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const c={};vm.createContext(c);
for(const path of ['src/shared/traditional-calendar-core.js','src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js','src/reading/calculation-readiness.js','src/reading/integrated-judgment-core.js'])vm.runInContext(await readFile(path,'utf8'),c);
const app=await readFile('app.html','utf8'),lines=app.split(/\r?\n/);
for(const name of ['SUKUYO','SUKUYO_KEY'])vm.runInContext(lines.find(x=>x.startsWith('const '+name+'=')),c);
const names=vm.runInContext('SUKUYO',c),keywords=vm.runInContext('SUKUYO_KEY',c),api=c.KOYOMI_METHOD_INTERPRETATION;
const relations={命:'似た癖が強く出る距離',業胎:'長い縁や課題を感じやすい距離',栄親:'支え合いやすい距離',友衰:'親しさと甘えが出やすい距離',危成:'刺激と役割分担の距離',安壊:'惹かれるが揺れも出やすい距離'};
const fixture=(birth,day)=>{
 const group=c.KOYOMI_TRADITIONAL_CALENDAR.relation(birth,day).group,evidence=['本人'+names[birth],'選択日'+names[day],group+'：'+relations[group],'本人：旧暦の計算資料','選択日：旧暦の計算資料'];
 return {methodId:'sukuyo',domain:'work',confidence:80,score:60,date:'2026-12-10',generatedAction:true,action:'用件を確認する',evidence,interpretationAssets:api.sukuyoAssets(evidence,names,keywords)};
};
let count=0;const birthReadings=new Set();
for(let birth=0;birth<27;birth++)for(let day=0;day<27;day++){
 const input=fixture(birth,day),before=JSON.stringify(input),parsed=api.interpret(input);
 assert.equal(api.sourceIssue(input),'');assert.ok(parsed.story.readingBody.includes('本命宿は'+names[birth]));assert.ok(parsed.story.readingBody.includes(keywords[birth]));assert.ok(parsed.story.readingBody.includes('選択日'+names[day]));
 if(day===0)birthReadings.add(parsed.story.readingBody.split('\n\n')[0]);
 const reversed={...input,evidence:[...input.evidence].reverse(),interpretationAssets:[...input.interpretationAssets].reverse()};
 assert.equal(api.interpret(reversed).key,parsed.key);assert.equal(api.interpret(reversed).story.readingBody,parsed.story.readingBody);assert.equal(JSON.stringify(input),before);
 for(const domain of ['overall','work','money','relationship','growth'])for(const mode of ['sister','zubat']){
  const out=c.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',{...input,domain,mode,sourceFirst:true});
  assert.equal(out.narrative.quality.pass,true,`${birth}/${day}/${domain}/${mode}: ${out.narrative.quality.issues}`);
  assert.ok(out.text.includes(keywords[birth]));assert.ok(out.text.includes('本命宿は'+names[birth]));assert.match(out.text,/相手の気持ちではありません/);count++;
 }
}
assert.equal(birthReadings.size,27);
const valid=fixture(0,1);
for(const input of [
 {...valid,interpretationAssets:[]},
 {...valid,evidence:[...valid.evidence,valid.evidence[0]]},
 {...valid,interpretationAssets:[...valid.interpretationAssets,valid.interpretationAssets[0]]},
 {...valid,interpretationAssets:valid.interpretationAssets.map((x,i)=>i?x:{...x,meaning:keywords[1]})},
 {...valid,evidence:valid.evidence.map((x,i)=>i===2?'安壊：'+relations.安壊:x)},
 {...valid,evidence:valid.evidence.map((x,i)=>i===0?'本人未知宿':x)},
]){
 const issue=api.sourceIssue(input);assert.match(issue,/判定保留/);assert.equal(api.interpret(input),null);
 const readiness=c.KOYOMI_CALCULATION_READINESS.assess('sukuyo',{validDate:true,lunarAvailable:true,sukuyoSourceIssue:issue});assert.equal(readiness.available,false);
 const aggregate=c.KOYOMI_INTEGRATED_JUDGMENT.build({domain:'overall',signals:[{id:'sukuyo',score:99,available:readiness.available,confidence:readiness},{id:'shichu',score:50,available:true,confidence:80}]});assert.equal(aggregate.score,50);
 assert.match(c.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',input).text,/判定保留/);
}
assert.equal(api.sukuyoIssue(valid.evidence,names,keywords),'');assert.match(api.sukuyoIssue(valid.evidence,[],[]),/判定保留/);
assert.equal(api.sukuyoIssue(undefined,names,keywords),'','legacy readiness calls remain compatible');
assert.ok(api.interpret({...valid,evidence:[valid.evidence[2]],interpretationAssets:undefined}),'legacy distance-only input remains compatible');
const care=c.KOYOMI_PERSONA_ADAPTER.applyDivination('元資料',{...valid,domain:'health',psychRisk:95,action:'必要な受診を優先する'});assert.match(care.text,/受診|医療機関/);assert.notEqual(care.narrative.structure,'symbolic-story');
c.window=c;c.key='sukuyo';c.method={factors:valid.evidence};
const expression=app.match(/:key==='sukuyo'\?(window\.KOYOMI_METHOD_INTERPRETATION\?\.sukuyoAssets\(.+?\)):key==='timing'/)[1];
assert.equal(JSON.stringify(vm.runInContext(expression,c)),JSON.stringify(valid.interpretationAssets));
c.$=()=>null;c.v191zEphemerisActive=()=>false;c.selectedDate=new Date('2026-12-10T00:00:00+09:00');c.sukuyo=()=>({calendar:{}});
vm.runInContext(lines.find(x=>x.startsWith('function v191zConfidence(')),c);
const person={i:{birthDate:new Date('1990-01-01')},su:{calendar:{}}};
assert.equal(c.v191zConfidence(person,'sukuyo',valid.evidence).available,true);
assert.equal(c.v191zConfidence(person,'sukuyo',[...valid.evidence,valid.evidence[0]]).available,false);
console.log(`Sukuyo lodge readings: ${count} renders, all 27 birth lodges × 27 selected-day lodges, source validation, unchanged inputs, real renderer/readiness and medical guards passed`);
