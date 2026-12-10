import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const c={};vm.createContext(c);
for(const file of ['src/reading/calculation-readiness.js','src/reading/integrated-judgment-core.js','src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/persona/conversation-adapter.js','src/ui/method-reading-overview.js'])vm.runInContext(await readFile(file,'utf8'),c);
const app=(await readFile('app.html','utf8')).split(/\r?\n/);
for(const name of ['RUNES','RUNE_MEAN','TAROT_MAJOR','SUITS','TAROT'])vm.runInContext(app.find(line=>line.startsWith('const '+name+'=')),c);
const hashLine=app.find(line=>line.includes('function hash(s)'));vm.runInContext(hashLine.slice(hashLine.indexOf('function hash(s)'),hashLine.indexOf('function mod(')),c);
for(const name of ['tarotSpread','runeSpread'])vm.runInContext(app.find(line=>line.startsWith('function '+name+'(')),c);
const names=vm.runInContext('RUNES',c),meanings=vm.runInContext('RUNE_MEAN',c),api=c.KOYOMI_METHOD_INTERPRETATION,adapter=c.KOYOMI_PERSONA_ADAPTER;
c.$=()=>null;c.v191zEphemerisActive=()=>false;
vm.runInContext(app.find(line=>line.startsWith('function v191zConfidence(')),c);
const base={domain:'work',date:'2026-12-10',confidence:80,score:80,generatedAction:true,sourceFirst:true};
const rune=(index,pos,reversed=false)=>({pos,name:names[index],meaning:meanings[index],reversed});
let cases=0;
for(let next=0;next<24;next++)for(let challenge=0;challenge<24;challenge++)for(let mask=0;mask<8;mask++){
 const symbols=[rune((next+challenge)%24,'現在の核',Boolean(mask&1)),rune(challenge,'越える課題',Boolean(mask&2)),rune(next,'次の一手',Boolean(mask&4))];
 const input={...base,methodId:'runes',symbols},before=JSON.stringify(input),parsed=api.interpret(input),connection=parsed.story.spreadConnection;
 assert.equal(connection.sources.length,3);assert.equal(JSON.stringify(connection.sources),JSON.stringify(symbols.map(x=>({role:x.pos,name:x.name,meaning:x.meaning,reversed:x.reversed}))));
 assert.ok(parsed.story.readingBody.startsWith(connection.reading));
 for(const symbol of symbols){assert.ok(parsed.story.readingBody.includes(symbol.name));assert.ok(parsed.story.readingBody.includes(symbol.meaning));}
 if(mask)assert.match(parsed.story.readingBody,/反転の表示は、本アプリでは/);
 const out=adapter.applyDivination('算出済みの象徴',input);assert.equal(out.narrative.quality.pass,true,`${next}/${challenge}/${mask}: ${out.narrative.quality.issues}`);
 assert.equal(out.narrative.vocabulary.direction,parsed.story.livingContext.direction,'rendering direction follows the source combination, even with a high legacy score');
 assert.ok(out.text.includes(connection.reading));assert.equal(JSON.stringify(input),before);cases++;
}
for(let index=0;index<24;index++)for(const reversed of [false,true])for(const pos of ['現在の核','越える課題','次の一手'])for(const domain of ['work','relationship','money','overall','health']){
 const input={...base,methodId:'runes',domain,symbols:[rune(index,pos,reversed)]},parsed=api.interpret(input),out=adapter.applyDivination('算出済み資料',input);
 assert.equal(parsed.story.spreadConnection,null,'partial positions must not acquire a complete spread');assert.match(parsed.story.readingBody,/補足：/);
 assert.equal(out.narrative.quality.pass,true,`${index}/${pos}/${reversed}/${domain}: ${out.narrative.quality.issues}`);cases++;
}
const starting=rune(23,'次の一手');
assert.equal(api.interpret({...base,methodId:'runes',symbols:[starting]}).story.livingContext.direction,'forward');
for(const symbols of [[{...starting,reversed:true}],[rune(10,'越える課題'),starting],[rune(10,'現在の核'),starting],[rune(15,'現在の核',true),starting]]){
 const parsed=api.interpret({...base,methodId:'runes',symbols});assert.equal(parsed.story.symbolicFocus.caution,true);assert.equal(parsed.story.livingContext.direction,'test');assert.doesNotMatch(parsed.story.symbolicFocus.bridge,/実際に始める/);
 assert.doesNotMatch(parsed.story.presentation.conversation.body,/申し込みや相談など、準備のできたところを動かして/);
}
const roles={tarot:['自分の立場','障害','最終結果'],runes:['現在の核','越える課題','次の一手']},orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
for(const methodId of ['tarot','runes'])for(let day=1;day<=30;day++){
 const date=`2026-11-${String(day).padStart(2,'0')}`,all=methodId==='tarot'?c.tarotSpread('組合せ確認|'+date):c.runeSpread('組合せ確認|'+date),symbols=roles[methodId].map(role=>all.find(x=>x.pos===role));
 const input={...base,methodId,date,symbols},initial=api.interpret(input),initialText=adapter.applyDivination('元資料',input).text;
 const model={i:{birthDate:new Date(1990,0,1)},[methodId==='tarot'?'tarot':'runes']:symbols};
 assert.equal(c.v191zConfidence(model,methodId).available,true);assert.equal(c.v191zConfidence(model,methodId).score,50);
 assert.ok(initial.story.spreadConnection);assert.equal(initial.story.readingBody,api.interpret({...input,date:'2026-12-10'}).story.readingBody);
 for(const order of orders){const current={...input,symbols:order.map(i=>symbols[i])},parsed=api.interpret(current);assert.equal(parsed.key,initial.key);assert.equal(parsed.story.readingBody,initial.story.readingBody);assert.equal(adapter.applyDivination('元資料',current).text,initialText);}
 const view=c.KOYOMI_METHOD_READING_OVERVIEW.describe(methodId,initialText);assert.equal(view.status,'ready');assert.ok(view.preview.includes(symbols[0].name));
 for(let missing=0;missing<3;missing++)assert.equal(api.interpret({...input,symbols:symbols.filter((_,i)=>i!==missing)}).story.spreadConnection,null);
 for(const bad of [[symbols[0],symbols[0],...symbols.slice(1)],symbols.map((x,i)=>i===1?{...x,reversed:'false'}:x)]){
  const current={...input,symbols:bad};assert.equal(api.interpret(current),null);assert.match(api.sourceIssue(current),/判定保留/);
  const conf=c.v191zConfidence({...model,[methodId==='tarot'?'tarot':'runes']:bad},methodId);assert.equal(conf.available,false);
  const valid={id:'shichu',score:80,confidence:80,evidence:['確認済み']},unavailable={id:methodId,score:100,confidence:conf,evidence:['不整合資料']},core=c.KOYOMI_INTEGRATED_JUDGMENT;
  assert.equal(core.build({signals:[valid,unavailable]}).score,core.build({signals:[valid]}).score);
  const out=adapter.applyDivination('古い断定的な資料',current);assert.equal(out.narrative.structure,'withheld');assert.doesNotMatch(out.text,/古い断定的|今日のお守り/);
  const medical=adapter.applyDivination('古い断定的な資料',{...current,domain:'health',psychRisk:90,action:'必要な受診を優先する'});assert.match(medical.text,/受診|医療機関/);assert.doesNotMatch(medical.text,/古い断定的/);
 }
 cases++;
}
const unknown=api.interpret({...base,methodId:'runes',symbols:[{pos:'次の一手',name:'ダガズ',meaning:'未知の意味',reversed:false}]});assert.doesNotMatch(unknown.story.readingBody,/補足：/);
const unknownChallenge=api.interpret({...base,methodId:'runes',symbols:[rune(0,'現在の核'),{...rune(10,'越える課題'),meaning:'未知の意味'},starting]});assert.equal(unknownChallenge.story.spreadConnection.challengeIntent,null);assert.match(unknownChallenge.story.spreadConnection.reading,/元の資料で確認/);
const shared=api.interpret({...base,methodId:'runes',symbols:roles.runes.map(role=>rune(10,role))});assert.equal(shared.story.readingBody.split('今確かめる用件に意識を向ける').length-1,1,'repeated symbols share their extra explanation while preserving positions');
assert.equal(api.sourceIssue({...base,methodId:'numerology',symbols:[starting,starting]}),'');
console.log(`Oracle spread synthesis: ${cases} rendered cases, 24 runes × two orientations, actual 30-day tarot/rune spreads, position ordering, partial/ambiguous inputs, caution and medical guards passed`);
