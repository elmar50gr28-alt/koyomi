import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const c={};vm.createContext(c);
for(const file of ['src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js'])vm.runInContext(await readFile(file,'utf8'),c);
const app=await readFile('app.html','utf8');vm.runInContext(app.split(/\r?\n/).find(x=>x.startsWith('const ROKUSEI_MEAN=')),c);
const meanings=vm.runInContext('ROKUSEI_MEAN',c),stages=Object.keys(meanings),api=c.KOYOMI_METHOD_INTERPRETATION;
const protectedStages=new Set(['健弱','乱気','陰影','停止','減退']);
const inputFor=(year,month,domain='work',confidence=35)=>({methodId:'rokusei',domain,confidence,score:80,date:'2026-12-10',generatedAction:true,action:'予定を確認する',evidence:[...(year?['年運'+year]:[]),...(month?['月運'+month]:[])],interpretationAssets:[...(year?[{basis:'年運'+year,meaning:meanings[year]}]:[]),...(month?[{basis:'月運'+month,meaning:meanings[month]}]:[])]});
let count=0;const yearScenes=new Map(),monthScenes=new Map();
for(const year of stages)for(const month of stages){
 const input=inputFor(year,month),before=JSON.stringify(input),parsed=api.interpret(input),body=parsed.story.readingBody;
 const yearScene=body.split('\n\n').find(x=>x.startsWith('一年を通して見る')),monthScene=body.split('\n\n').find(x=>x.startsWith('今月に重ねる'));
 assert.ok(yearScene.includes('「'+year+'」'));assert.ok(monthScene.includes('「'+month+'」'));
 if(yearScenes.has(year))assert.equal(yearScene,yearScenes.get(year));else yearScenes.set(year,yearScene);
 if(monthScenes.has(month))assert.equal(monthScene,monthScenes.get(month));else monthScenes.set(month,monthScene);
 const reversed={...input,evidence:[...input.evidence].reverse(),interpretationAssets:[...input.interpretationAssets].reverse()};
 assert.equal(api.interpret(reversed).story.readingBody,body);assert.equal(JSON.stringify(input),before);
 if(protectedStages.has(month)){assert.match(body,/今月は負担や未確認の条件を先に/);assert.equal(parsed.cycleGuidance.direction,'protect');}
 else if(protectedStages.has(year)){assert.match(body,/年の注意を残し/);assert.notEqual(parsed.cycleGuidance.direction,'forward');}
 else if(year===month)assert.match(body,/効果や成功率が倍になる意味ではありません/);
 for(const domain of ['overall','work','money','relationship','growth'])for(const confidence of [35,80])for(const mode of ['sister','zubat']){
  const out=c.KOYOMI_PERSONA_ADAPTER.applyDivination('資料',{...input,domain,confidence,mode,sourceFirst:true});
  assert.equal(out.narrative.quality.pass,true,`${year}/${month}/${domain}/${confidence}/${mode}: ${out.narrative.quality.issues}`);
  assert.ok(out.text.includes(yearScene));assert.ok(out.text.includes(monthScene));assert.match(out.text,/本アプリ独自の近似周期/);
  if(confidence===35){assert.notEqual(out.narrative.structure,'symbolic-story');assert.match(out.text,/確定した見通しではなく/);assert.notEqual(out.narrative.vocabulary.direction,'forward');}
  count++;
 }
}
assert.equal(new Set(yearScenes.values()).size,12);assert.equal(new Set(monthScenes.values()).size,12);
for(const stage of stages){
 const onlyYear=api.interpret(inputFor(stage,'')),onlyMonth=api.interpret(inputFor('',stage));
 assert.match(onlyYear.story.readingBody,/一年を通して見る/);assert.doesNotMatch(onlyYear.story.readingBody,/今月に重ねる/);
 assert.match(onlyMonth.story.readingBody,/今月に重ねる/);assert.doesNotMatch(onlyMonth.story.readingBody,/一年を通して見る/);
}
const care=c.KOYOMI_PERSONA_ADAPTER.applyDivination('資料',{...inputFor('達成','財成'),domain:'health',psychRisk:95,action:'必要な受診を優先する'});assert.match(care.text,/受診|医療機関/);assert.notEqual(care.narrative.structure,'symbolic-story');
console.log(`Cycle scope depth: ${count} renders, 144 annual/monthly combinations, 24 distinct scope examples, actual reference confidence, missing-period and medical guards passed`);
