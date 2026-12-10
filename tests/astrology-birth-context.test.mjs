import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const c={};vm.createContext(c);
for(const file of ['reading/astrology-birth-context.js','ui/astrology-birth-context.js','reading/calculation-readiness.js','reading/integrated-judgment-core.js','reading/app-narrative-engine.js','reading/method-interpretation.js','persona/conversation-adapter.js','ui/method-reading-overview.js'])vm.runInContext(await readFile('src/'+file,'utf8'),c);
const api=c.KOYOMI_ASTROLOGY_BIRTH_CONTEXT,ui=c.KOYOMI_ASTROLOGY_BIRTH_UI;
const source={birthDate:new Date(1990,0,1),birthTime:'12:00',lat:35,lon:135},options={timeAccuracy:'exact',utcOffset:9};
const verified=api.capture(source,options);assert.equal(api.assess(verified).available,true);assert.ok(Object.isFrozen(verified));
assert.equal(api.assess(api.capture(source,{...options,birthTime:'13:00'})).available,false,'live form time cannot relabel a model calculated for a different time');
assert.equal(api.assess(api.capture(source,{...options,birthTime:''})).available,false,'an empty field cannot certify a noon fallback');
const before=JSON.stringify(verified);source.lat=0;source.birthDate.setFullYear(2000);assert.equal(JSON.stringify(verified),before,'a later input mutation must not change the calculation snapshot');
for(const patch of [{birthTime:''},{birthTime:'24:00'},{birthTime:'12:60'},{timeAccuracy:'unknown'},{timeAccuracy:'approx'},{timeAccuracy:'within30'},{timeAccuracy:'verified'},{birthDate:'1990-02-30'},{latitude:null},{longitude:null},{latitude:91},{longitude:-181},{latitude:NaN},{utcOffset:null},{utcOffset:15},{version:2}]){
 const context={...verified,...patch};assert.equal(api.assess(context).available,false,JSON.stringify(patch));assert.match(api.withheldReading(context),/^【判定保留】/);
}
for(const context of [undefined,null,{},true,{available:true}, {...verified,birthDate:'not-a-date'}])assert.equal(api.assess(context).available,false);
for(const timeAccuracy of ['constructor','__proto__'])assert.doesNotMatch(api.withheldReading({...verified,timeAccuracy}),/function|\[object Object\]/);
for(const patch of [{lat:false},{lat:''},{lon:null}])assert.equal(api.assess(api.capture({...source,...patch},options)).available,false);
assert.equal(api.assess(api.capture({birthDate:'1990-01-01',birthTime:'00:00',lat:0,lon:0},{timeAccuracy:'exact',utcOffset:0})).available,true,'midnight, Greenwich and zero latitude are valid inputs');
assert.equal(api.assess(verified,{...verified}).available,true);
for(const patch of [{birthTime:'12:01'},{birthDate:'1990-01-02'},{latitude:36},{longitude:136},{timeAccuracy:'unknown'},{utcOffset:8}]){
 assert.equal(api.assess(verified,{...verified,...patch}).available,false);assert.match(api.withheldReading(verified,{...verified,...patch}),/鑑定時と異なる/);
}
assert.equal(api.assess(verified,undefined).available,false);

class Node{constructor(value=''){this.value=value;this.textContent='元の専門データ';this.children=[];}appendChild(node){this.children.push(node);}replaceChildren(...nodes){this.children=nodes;this.textContent=nodes.map(n=>n.textContent||n.children?.map(x=>x.textContent).join('')).join('');}}
const nodes=Object.fromEntries(Object.entries({birthDate:'1990-01-01',birthTime:'12:00',birthTimeAccuracy:'exact',latitude:'35',longitude:'135',timezoneOffset:'9'}).map(([id,value])=>[id,new Node(value)]));
for(const id of ['astrologyReading','astrologyMeta','astroAngles','astroDetails','astroBalance','aspectList','transitList','astroHouseTable','numerologyReading'])nodes[id]=new Node();
const doc={getElementById:id=>nodes[id]||null,createElement:()=>new Node()};c.document=doc;c.$=id=>nodes[id]||null;c.v191zEphemerisActive=()=>true;
const app=await readFile('app.html','utf8');vm.runInContext(app.split(/\r?\n/).find(line=>line.startsWith('function v191zConfidence(')),c);
const result={i:{birthDate:new Date(1990,0,1),birthTime:'12:00',lat:35,lon:135,place:'確認した地点'},astro:{birthContext:verified},divinations:{astrology:'確認した配置の解釈',numerology:'別の鑑定'}};
assert.equal(c.v191zConfidence(result,'astrology').available,true);assert.equal(c.v191zConfidence(result,'astrology').score,95);
ui.apply(result,doc);assert.equal(nodes.astroAngles.textContent,'元の専門データ');
nodes.birthTimeAccuracy.value='unknown';const unavailable=c.v191zConfidence(result,'astrology');assert.equal(unavailable.available,false);assert.equal(unavailable.predictiveAccuracy,null);
ui.apply(result,doc);assert.match(nodes.astrologyReading.textContent,/判定保留/);assert.match(nodes.astrologyReading.textContent,/鑑定時と異なる/);
for(const id of ['astroAngles','astroDetails','astroBalance','aspectList','transitList'])assert.match(nodes[id].textContent,/判定保留/);
assert.equal(nodes.astroHouseTable.children[0].children[0].colSpan,4);assert.equal(nodes.numerologyReading.textContent,'元の専門データ');assert.equal(result.divinations.numerology,'別の鑑定');
assert.equal(c.KOYOMI_METHOD_READING_OVERVIEW.describe('astrology',nodes.astrologyReading.textContent).status,'withheld');
assert.equal(c.KOYOMI_CALCULATION_READINESS.assess('shichu',{validDate:true,timeAccuracy:'unknown'}).available,true);
const signal={id:'shichu',score:80,confidence:80,evidence:['確認済み']},withheld={id:'astrology',score:100,confidence:unavailable,evidence:['仮の天体関係']};
const core=c.KOYOMI_INTEGRATED_JUDGMENT;
assert.equal(core.build({signals:[signal,withheld]}).score,core.build({signals:[signal]}).score,'unverified astrology must not vote in the combined result');
nodes.birthTimeAccuracy.value='exact';for(const id of ['astrologyReading','astroAngles','astroDetails','astroBalance','aspectList','transitList'])nodes[id].textContent='再計算した専門データ';
result.divinations.astrology='再計算した鑑定';ui.apply(result,doc);assert.equal(nodes.astrologyReading.textContent,'再計算した専門データ');assert.equal(c.v191zConfidence(result,'astrology').available,true);
assert.equal(c.v191zConfidence({...result,astro:{}},'astrology').available,false,'legacy results without calculation-time birth information are withheld');

for(const name of ['V191R_PLANET_WORDS','V191R_HOUSE_THEMES'])vm.runInContext(app.split(/\r?\n/).find(line=>line.startsWith('const '+name+'=')),c);
const bank=vm.runInContext('({planets:V191R_PLANET_WORDS,houses:V191R_HOUSE_THEMES})',c);
const input={methodId:'astrology',domain:'work',confidence:99,score:99,sourceFirst:true,level:'detailed',evidence:['調和トランジット強度0.0','緊張トランジット強度3.0','主要トランジット1件'],transitAssets:{birthContext:verified,transits:[{tp:'土星',np:'月',name:'スクエア',house:10,orb:1}],planetMeanings:bank.planets,houseMeanings:bank.houses}};
assert.ok(c.KOYOMI_METHOD_INTERPRETATION.interpret(input).story.transitReading);
for(const birthContext of [undefined,{...verified,timeAccuracy:'unknown'},{...verified,timeAccuracy:'within30'},{...verified,latitude:null}]){
 const limited={...input,transitAssets:{...input.transitAssets,birthContext}},original=JSON.stringify(limited);
 assert.equal(c.KOYOMI_METHOD_INTERPRETATION.interpret(limited),null);
 const out=c.KOYOMI_PERSONA_ADAPTER.applyDivination('第10室で必ず成功するという古い資料',limited);
 assert.equal(out.narrative.structure,'withheld');assert.equal(out.keepsake,null);assert.match(out.text,/判定保留/);assert.doesNotMatch(out.text,/必ず成功|第10室|今日のお守り/);assert.equal(JSON.stringify(limited),original);
 const medical=c.KOYOMI_PERSONA_ADAPTER.applyDivination('第10室で必ず成功するという古い資料',{...limited,domain:'health',action:'必要な受診を優先する',psychRisk:90});
 assert.match(medical.text,/受診|医療機関/);assert.doesNotMatch(medical.text,/必ず成功|第10室/);
}
for(const file of ['src/reading/astrology-birth-context.js','src/ui/astrology-birth-context.js'])assert.ok(app.includes(file));
const worker=await readFile('service-worker.js','utf8');for(const file of ['src/reading/astrology-birth-context.js','src/ui/astrology-birth-context.js'])assert.ok(worker.includes(file));
assert.ok(app.includes('個人の西洋占星術の詳細鑑定は出生情報の確認まで保留します。'));
assert.ok(app.includes('birthContext:r.astro.birthContext'));assert.ok(app.includes('KOYOMI_ASTROLOGY_BIRTH_UI?.apply(r,document)'));
console.log('Astrology birth context: immutable calculation snapshots, unknown/approximate/missing data, stale-input exclusion, withheld narratives/technical tables, recovered exact inputs, zero coordinates and medical guards passed');
