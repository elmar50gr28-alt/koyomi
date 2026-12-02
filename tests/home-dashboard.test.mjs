import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {homeLists,setupHome} from '../src/ui/home-dashboard.js';
const values=new Map(),store={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
assert.deepEqual(homeLists(store),{favorites:[],recent:[]});
store.setItem('koyomi-nav-favorites-v1','["stock","invalid","stock","tarot"]');
store.setItem('koyomi-nav-recent-v1','["settings","records","market","tarot"]');
assert.deepEqual(homeLists(store),{favorites:['stock','tarot'],recent:['market','tarot']});
assert.deepEqual(homeLists({getItem(){throw Error();}}),{favorites:[],recent:[]});
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.listeners={};}
 append(...els){this.children.push(...els);} replaceChildren(){this.children=[];}
 setAttribute(k,v){this[k]=v;}addEventListener(k,fn){this.listeners[k]=fn;}focus(){this.focused=true;}
}
const ids=Object.fromEntries(['home-favorites','home-recent','home-continue','home-purposes','home-clear-recent'].map(id=>[id,new Element('div')]));
const events={},window={Event:class{constructor(type){this.type=type;}},addEventListener:(k,fn)=>events[k]=fn,dispatchEvent:e=>events[e.type]?.()};
setupHome({document:{createElement:t=>new Element(t),getElementById:id=>ids[id]},window,store});
assert.equal(ids['home-continue'].hidden,false);
assert.ok(ids['home-continue'].children[1].href.endsWith('/market-outlook.html'));
assert.equal(ids['home-purposes'].children.length,4);
ids['home-favorites'].children[0].children[1].listeners.click();
assert.deepEqual(homeLists(store).favorites,['tarot']);
ids['home-clear-recent'].listeners.click();
assert.deepEqual(homeLists(store).recent,[]);
assert.equal(ids['home-continue'].hidden,true);
assert.deepEqual(homeLists(store).favorites,['tarot']);
const [html,worker]=await Promise.all(['index.html','service-worker.js'].map(p=>readFile(p,'utf8')));
for(const asset of ['home-dashboard.js','home-dashboard.css']){assert.ok(html.includes(asset));assert.ok(worker.includes(asset));}
console.log('Home dashboard: safe lists, favorite removal, continuation, history clearing and offline assets passed');
