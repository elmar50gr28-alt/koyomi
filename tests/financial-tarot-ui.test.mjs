import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

class Element {
  constructor(){this.children=[];this.attributes={};this.listeners={};this.textContent='';this.hidden=false;this.dataset={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,fn){this.listeners[name]=fn;}
  click(){this.listeners.click();}
  scrollIntoView(){}
}
const ids=Object.fromEntries(['results','resultTitle','cards','reading','evidence','description','draw','tarotVerdict'].map(id=>[id,new Element()]));
const buttons=['daily','personal','world'].map(spread=>Object.assign(new Element(),{dataset:{spread}}));
const registered=[];
const originalNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
globalThis.document={getElementById:id=>ids[id],querySelectorAll:()=>buttons,createElement:()=>new Element()};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{serviceWorker:{register:url=>{registered.push(url);return Promise.resolve();}}}});
globalThis.localStorage={getItem:()=>JSON.stringify([{id:"minor-2-9",reversed:true}]),setItem:()=>{}};
try {
  const {SPREADS}=await import('../src/financial/tarot.js?ui');
  assert.equal(registered.length,1,'direct entry registers the offline worker');
  assert.ok(registered[0].pathname.endsWith('/service-worker.js'));
  assert.equal(ids.results.hidden,true);
  let daily;
  for(const button of buttons){
    button.click();
    const type=button.dataset.spread,spread=SPREADS[type];
    assert.equal(button.attributes['aria-pressed'],'true');
    assert.equal(buttons.filter(b=>b.attributes['aria-pressed']==='true').length,1);
    assert.equal(ids.results.hidden,true,'switching spread clears stale results');
    assert.equal(ids.description.textContent,spread.description);
    ids.draw.click();
    assert.equal(ids.results.hidden,false);
    assert.match(ids.tarotVerdict.textContent,/運は|財運は/);
    assert.ok(['good','mixed','caution'].includes(ids.tarotVerdict.dataset.mode));
    assert.equal(ids.resultTitle.textContent,spread.title);
    assert.equal(ids.cards.children.length,spread.positions.length);
    assert.equal(ids.evidence.children.length,spread.positions.length);
    assert.equal(new Set(ids.cards.children.map(c=>c.children[2].textContent)).size,spread.positions.length);
    for(const position of spread.positions)assert.ok(ids.reading.textContent.includes(position));
    assert.ok(!ids.reading.textContent.includes('undefined'));
    assert.match(ids.reading.textContent,/今回の読みでは/);
    assert.match(ids.reading.textContent,/確認する条件/);
    assert.match(ids.reading.textContent,/今回のテーマ\n/);
    assert.match(ids.reading.textContent,/お金の場面で読むと\n/);
    assert.match(ids.reading.textContent,/吉は利益、凶は損失を予告するものではありません/);
    assert.ok(ids.reading.textContent.indexOf('確認する一手')<ids.reading.textContent.indexOf('判定の根拠'));
    if(type==='daily'){
      daily=ids.reading.textContent;
      assert.match(ids.evidence.children[0].textContent,/一時的な好転/);
      assert.doesNotMatch(ids.evidence.children[0].textContent,/痛みを伴う終わり/);
      assert.ok(ids.reading.textContent.includes('一時的な好転'));
    }
  }
  buttons[0].click();ids.draw.click();
  assert.equal(ids.reading.textContent,daily,'daily result remains stable across spread changes');
} finally {
  delete globalThis.document;delete globalThis.localStorage;
  if(originalNavigator)Object.defineProperty(globalThis,'navigator',originalNavigator);else delete globalThis.navigator;
}
const html=await readFile(new URL('../financial.html',import.meta.url),'utf8');
const home=await readFile(new URL('../index.html',import.meta.url),'utf8');
assert.match(home,/href="financial.html"/);
assert.match(html,/href="\.\/index.html"/);
assert.match(html,/name="viewport"/);
assert.match(html,/flex-wrap:wrap/);
assert.match(html,/min-height:48px/);
assert.match(html,/aria-live="polite"/);
assert.match(html,/id="tarotVerdict"/);
assert.match(html,/:focus-visible/);
console.log('Financial tarot UI interaction, navigation and mobile contracts passed');
