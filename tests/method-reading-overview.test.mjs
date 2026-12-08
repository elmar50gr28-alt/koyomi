import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={};vm.createContext(context);
for(const file of ['src/reading/daily/daily-reading-core.js','src/reading/app-narrative-engine.js','src/reading/method-interpretation.js','src/reading/method-reading-continuity.js','src/persona/conversation-adapter.js','src/ui/method-reading-overview.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const api=context.KOYOMI_METHOD_READING_OVERVIEW,adapter=context.KOYOMI_PERSONA_ADAPTER;
const outputs={};
for(const methodId of Object.keys(api.METHODS)){
 const input={methodId,domain:'work',date:'2026-12-06',score:55,confidence:80,generatedAction:true,action:'担当と期限を確認する',sourceFirst:true,
  evidence:['shichu','timing'].includes(methodId)?['大運55','流年55','選択日55']:methodId==='astrology'?['調和トランジット強度1.0','緊張トランジット強度6.0']:methodId==='numerology'?['個人年4','秩序を作り、積み上げる数']:methodId==='sukuyo'?['栄親：支え合いやすい距離']:methodId==='kabbalah'?['生年月日核4','名前核7','橋数3']:[],
  interpretationAssets:[{basis:'計算済みの分類',meaning:'辞書にある象徴の意味'}],symbols:[{pos:methodId==='tarot'?'自分の立場':'次の一手',name:methodId==='tarot'?'月':'イサ',meaning:'停止・集中'}]};
 const before=JSON.stringify(input),out=adapter.applyDivination('元の資料',input),original=adapter.applyDivination('元の資料',{...input,sourceFirst:false});
 assert.equal(JSON.stringify(input),before);assert.ok(out.text.startsWith('【この占術から読み取れること】'),methodId);
 assert.equal(out.narrative.quality.pass,true,methodId);assert.equal(out.narrative.sourceFirst,true);
 const moved=api.sections(out.text).find(s=>s.heading==='この占術から読み取れること');
 assert.equal(moved.text,api.sections(original.text).find(s=>s.heading==='読みの根拠').text,'the actual interpretation is moved, not rewritten or invented');
 const view=api.describe(methodId,out.text);assert.equal(view.status,'ready');assert.equal(view.meaning,moved.text);assert.ok(view.action);assert.ok(view.caution);
 assert.ok(view.preview.length<=181);assert.ok(out.text.includes(view.preview.replace(/…$/,'')));outputs[methodId]=out.text;
}
const withheld=api.describe('name','【判定保留】\n未登録の文字があり、画数を確認できません。');
assert.equal(withheld.status,'withheld');assert.match(withheld.meaning,/未登録/);assert.equal(withheld.action,'');
assert.equal(api.describe('name','本鑑定後に表示します。').status,'pending');
assert.equal(api.describe('name','【結論】\n吉 80点。').status,'limited','a score alone is never presented as a concrete interpretation');
assert.equal(api.describe('name','【読みの根拠】\n人格15／地格24／総合80点').status,'limited','a heading cannot turn numeric data into an interpretation');
assert.equal(api.describe('name',outputs.name,{stale:true}).status,'stale');
assert.equal(api.describe('unknown',outputs.name),null);
assert.equal(api.describe('shichu','【総合結論】\n計算した命式の読みです。\n確度：70%\n【時期の重ね読み】\n時期の説明').meaning,'計算した命式の読みです。');
const health=adapter.applyDivination('資料',{methodId:'numerology',domain:'health',score:80,confidence:80,risk:90,sourceFirst:true,action:'医療機関へ相談する',evidence:['個人年4','秩序を作り、積み上げる数']});
assert.ok(!health.text.startsWith('【この占術から読み取れること】'),'medical and high-risk instructions stay first');

class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this._text='';this.hidden=false;this.classList={add:()=>{}};}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}}
 replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes);}
 insertBefore(node,before){node.parentElement=this;const i=this.children.indexOf(before);this.children.splice(i<0?this.children.length:i,0,node);}
 setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}
 querySelectorAll(){return this.children;}
}
const index=new Element('nav'),nodes={},docEvents={},winEvents={};
for(const method of Object.keys(api.METHODS)){
 const anchor=new Element('a');anchor.setAttribute('href','#reading-'+method);index.append(anchor);
 const panel=new Element('details'),target=new Element();target.textContent=outputs[method];panel.append(new Element('summary'),target);nodes['reading-'+method]=panel;nodes[method+'Reading']=target;
}
let stale=false,hasReading=true,observed=0,onMutation;
const document={querySelector:()=>index,getElementById:id=>nodes[id],createElement:tag=>new Element(tag),addEventListener:(event,fn)=>docEvents[event]=fn};
const window={KOYOMI_APP_NAVIGATION:{context:()=>({stale}),hasReading:()=>hasReading},MutationObserver:class{constructor(fn){onMutation=fn;}observe(){observed++;}disconnect(){}},addEventListener:(event,fn)=>winEvents[event]=fn};
const ui=api.setup(document,window);assert.equal(observed,11);
assert.equal(index.children.length,11);
for(const [i,method]of Object.keys(api.METHODS).entries()){
 assert.equal(index.children[i].dataset.readingStatus,'ready');assert.ok(index.children[i].textContent.includes(api.describe(method,outputs[method]).preview));
 assert.equal(nodes['reading-'+method].children[1].className,'method-reading-intro','concrete meaning precedes calculation tables and score summaries');
}
stale=true;docEvents.input();assert.equal(index.children[0].dataset.readingStatus,'stale');assert.equal(nodes['reading-shichu'].children[1].hidden,true);
stale=false;winEvents['koyomi:reading-context']();assert.equal(nodes['reading-shichu'].children[1].hidden,false);
nodes.shichuReading.textContent='【総合結論】\n精密計算で更新した解釈です。';onMutation();assert.match(index.children[0].textContent,/精密計算で更新/);
nodes.nameReading.textContent='【判定保留】\n文字の画数を確認してください。';onMutation();assert.equal(index.children[6].dataset.readingStatus,'withheld');assert.match(nodes['reading-name'].children[1].textContent,/画数/);
hasReading=false;ui.sync();assert.equal(index.children[0].dataset.readingStatus,'pending');assert.equal(nodes['reading-shichu'].children[1].hidden,true);
const app=fs.readFileSync('app.html','utf8'),sw=fs.readFileSync('service-worker.js','utf8');
assert.ok(app.includes('generatedAction:true,sourceFirst:true,action:plan[0]'));
for(const file of ['method-reading-overview.js','method-reading-overview.css']){assert.ok(app.includes(file));assert.ok(sw.includes("'./src/ui/"+file+"'"));}
console.log('Method reading visibility: all 11 source-first interpretations, concrete overview/intro, withheld/score-only states, stale input, async precision updates and unchanged evidence passed');

const preciseFields={conclusion:['この占術の結論','精密命式では土を活かす読みです。'],evidence:['主な根拠','計算した日主と中和の傾向を合わせて読んでいます。'],action:['今日の行動','役割分担を整理する。'],caution:['注意点','一つの根拠で決めつけない。']};
const precise={textContent:'数値表のあとにHTMLの鑑定があります。',querySelector:selector=>{const row=preciseFields[selector.split('.').at(-1)];return row?{textContent:row.join(''),querySelector:()=>({textContent:row[0]})}:null;}};
const preciseView=api.describe('shichu',api.targetText('shichu',precise));
assert.equal(preciseView.status,'ready');assert.match(preciseView.meaning,/精密命式では土/);assert.equal(preciseView.action,'役割分担を整理する。');
