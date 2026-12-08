import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const context={};vm.createContext(context);
for(const file of ['src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js','src/ui/method-reading-overview.js'])vm.runInContext(await readFile(file,'utf8'),context);
const app=await readFile('app.html','utf8');
vm.runInContext(app.split(/\r?\n/).find(line=>line.startsWith('const NUM_FULL=')),context);
const meanings=vm.runInContext('NUM_FULL',context),interpret=context.KOYOMI_METHOD_INTERPRETATION.interpret;
const inputFor=(birth,name)=>({methodId:'kabbalah',domain:'work',date:'2026-12-08',score:55,confidence:55,generatedAction:true,sourceFirst:true,evidence:[`生年月日核${birth}`,`名前核${name}`,`橋数${Math.abs(birth-name)}`],interpretationAssets:[{basis:`生年月日核${birth}`,meaning:meanings[birth]},{basis:`名前核${name}`,meaning:meanings[name]}]});
const principles=new Set(),examples=new Set();
for(let birth=1;birth<=9;birth++)for(let name=1;name<=9;name++){
 const input=inputFor(birth,name),before=JSON.stringify(input),story=interpret(input).story,connection=story.roleConnection;
 assert.ok(connection,`${birth}/${name} needs a grounded connection`);
 assert.equal(connection.basis,`生年月日核${birth}／名前核${name}`);assert.equal(connection.birth,birth);assert.equal(connection.name,name);
 assert.equal(connection.relation,birth===name?'shared':'different');
 assert.ok(story.readingBody.startsWith(connection.reading));assert.ok(story.readingBody.includes(meanings[birth]));assert.ok(story.readingBody.includes(meanings[name]));
 assert.match(story.readingBody,/良し悪しの点数ではありません/);
 assert.equal(interpret({...input,date:'2026-12-09',score:95}).story.readingBody,story.readingBody,'source interpretation does not change with date or score');
 const reverse=interpret(inputFor(name,birth)).story.roleConnection;
 assert.equal(reverse.principle,connection.principle);assert.equal(reverse.example,connection.example);
 if(birth!==name)assert.notEqual(reverse.basis,connection.basis,'swapping sources preserves their distinct roles');
 for(const domain of ['work','relationship','money','overall','health']){
  const out=context.KOYOMI_PERSONA_ADAPTER.applyDivination('計算済み資料',{...input,domain});
  assert.equal(out.narrative.quality.pass,true,`${birth}/${name}/${domain}: ${out.narrative.quality.issues}`);
  if(domain!=='health'){
   assert.ok(out.text.includes(connection.reading));
   const view=context.KOYOMI_METHOD_READING_OVERVIEW.describe('kabbalah',out.text);
   assert.equal(view.status,'ready');assert.ok(view.preview.includes(connection.principle),'overview surfaces the synthesis before the individual explanations');
  }
 }
 assert.equal(JSON.stringify(input),before);principles.add(connection.principle);examples.add(connection.example);
}
assert.equal(principles.size,45,'36 distinct pairs and 9 shared themes');assert.equal(examples.size,45);
assert.notEqual(interpret(inputFor(1,2)).story.roleConnection.principle,interpret(inputFor(4,5)).story.roleConnection.principle,'equal bridge numbers do not select the same interpretation');
assert.match(interpret(inputFor(1,6)).story.roleConnection.principle,/自分の希望.*責任/);
assert.match(interpret(inputFor(4,5)).story.roleConnection.principle,/守る土台.*変える部分/);
assert.match(interpret(inputFor(3,7)).story.roleConnection.example,/感想.*根拠/);
for(const patch of [
 {interpretationAssets:[]},
 {interpretationAssets:[{basis:'生年月日核1',meaning:'未知'},{basis:'名前核6',meaning:meanings[6]}]},
 {evidence:['生年月日核1','名前核6','橋数0']},
 {evidence:['生年月日核1','生年月日核2','名前核6','橋数5']},
 {evidence:['生年月日核0','名前核6','橋数6']},
 {evidence:['生年月日核01','名前核6','橋数5']},
 {evidence:['生年月日核1','名前核6','橋数05']},
 {interpretationAssets:[{basis:'生年月日核1',meaning:meanings[1]},{basis:'生年月日核1',meaning:meanings[1]},{basis:'名前核6',meaning:meanings[6]}]}
]){
 const story=interpret({...inputFor(1,6),...patch}).story;
 assert.equal(story.roleConnection,null);assert.doesNotMatch(story.readingBody,/を合わせて読むと/);
}
assert.equal(interpret({...inputFor(1,6),evidence:['判定保留','ローマ字名が未入力']}),null);
assert.equal(interpret({...inputFor(1,6),evidence:['生年月日核1','名前核6']}),null);
for(const patch of [{confidence:15},{psychRisk:90}]){
 const out=context.KOYOMI_PERSONA_ADAPTER.applyDivination('計算済み資料',{...inputFor(1,6),...patch});
 assert.notEqual(out.narrative.structure,'symbolic-story');assert.equal(out.narrative.quality.pass,true);
}
console.log('Kabbalah source synthesis: all 81 ordered pairs, 45 distinct readings/examples, source-first overview, unchanged facts and invalid/safety guards passed');
