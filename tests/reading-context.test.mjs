import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contextText,setupReadingContext} from '../src/ui/reading-context.js';
assert.equal(contextText({}).person,'人物未選択');
assert.match(contextText({stale:true}).notice,/再鑑定/);
assert.match(contextText({resultName:'A',resultDate:'2026-12-02'}).notice,/A ／ 2026-12-02/);
class Element{constructor(){this.children=[];this.listeners={};this.classList={toggle(){}};}append(...c){this.children.push(...c);}setAttribute(){}addEventListener(k,fn){this.listeners[k]=fn;}after(e){this.next=e;}}
const toolbar=new Element(),listeners={},docListeners={};let context={page:'personal',name:'<script>test</script>',date:'2026-12-02'},personChanges=0,dateChanges=0;
const document={getElementById:id=>id==='kn-toolbar'?toolbar:null,createElement:()=>new Element(),addEventListener:(k,fn)=>docListeners[k]=fn};
const window={KOYOMI_APP_NAVIGATION:{context:()=>context,changePerson:()=>personChanges++,changeReadingDate:()=>dateChanges++},addEventListener:(k,fn)=>listeners[k]=fn};
setupReadingContext({document,window});const bar=toolbar.next;
assert.equal(bar.hidden,false);assert.equal(bar.children[1].textContent,'人物：<script>test</script>');
bar.children[2].listeners.click();bar.children[4].listeners.click();assert.equal(personChanges,1);assert.equal(dateChanges,1);
context={...context,date:'2026-12-03',stale:true};listeners['koyomi:reading-context']();assert.equal(bar.children[3].textContent,'基準日：2026-12-03');assert.match(bar.children[5].textContent,/再鑑定/);
context={...context,page:'compat'};listeners['koyomi:page-change']();assert.equal(bar.hidden,true);
const app=await readFile('app.html','utf8'),worker=await readFile('service-worker.js','utf8');
for(const path of ['reading-context.js','reading-context.css']){assert.ok(app.includes(path));assert.ok(worker.includes(path));}
assert.ok(app.includes('lastPersonalContext.fields!==koyomiContextFields()'));
assert.ok(app.includes('lastPersonalContext.date!==fmtIso(selectedDate)'));
assert.ok(app.includes("parent.tagName==='DETAILS')parent.open=true"));
console.log('Reading context: empty state, literal names, updates, stale results, actions, scope and offline assets passed');
