import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NAV_ROUTES,searchRoutes,routeURL,currentRoute,readRouteList} from '../src/ui/navigation-routes.js';
import {setupSharedNavigation} from '../src/ui/shared-navigation.js';
const base='https://example.test/koyomi/';
for(const r of NAV_ROUTES){const u=new URL(routeURL(r.id,base));assert.equal(u.origin,'https://example.test');assert.ok(u.pathname.startsWith('/koyomi/'));assert.equal(currentRoute(u.href).id,r.id);}
assert.ok(searchRoutes('しちゅう').some(r=>r.id==='shichu'));assert.ok(searchRoutes('NASDAQ').some(r=>r.id==='market'));assert.equal(searchRoutes('存在しない検索').length,0);
assert.equal(currentRoute(base+'app.html?nav=shichu#qimen').id,'qimen','stale method parameter must not mask actual route');
assert.throws(()=>routeURL('https://evil.test',base));
assert.deepEqual(readRouteList({getItem:()=>JSON.stringify(['shichu','evil','shichu','tarot'])},'x'),['shichu','tarot']);
assert.deepEqual(readRouteList({getItem:()=>{throw new Error('denied');}},'x'),[]);
class Element{
 constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.children=[];this.attributes={};this.dataset={};this.listeners={};this.classes=new Set();this.classList={add:x=>this.classes.add(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};this.textContent='';this.value='';this.open=false;}
 set className(s){this.classes=new Set(s.split(' '));}get className(){return [...this.classes].join(' ');}
 set id(id){this._id=id;this.doc.ids.set(id,this);}get id(){return this._id;}
 setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k]??null;}removeAttribute(k){delete this.attributes[k];}
 append(...els){for(const e of els){e.parent=this;this.children.push(e);}}prepend(e){e.parent=this;this.children.unshift(e);}replaceChildren(){this.children=[];}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}focus(){this.doc.activeElement=this;}
 showModal(){this.open=true;}close(){this.open=false;}scrollIntoView(){this.scrolled=true;}
 querySelectorAll(selector){return this.children.flatMap(c=>[...(selector==='.kn-star'&&c.classes.has('kn-star')?[c]:[]),...c.querySelectorAll(selector)]);}
 closest(selector){if(selector==='[data-kn-route]'&&this.dataset.knRoute)return this;return this.parent?.closest(selector)||null;}
 fire(type,event={}){for(const fn of this.listeners[type]||[])fn({target:this,...event});}
}
function fixture(href=base+'app.html#personal',denied=false){
 const doc={ids:new Map(),listeners:{},getElementById(id){return this.ids.get(id)||null;},createElement(tag){return new Element(tag,this);},addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}};
 doc.body=new Element('body',doc);doc.activeElement=doc.body;
 for(const id of ['personalForm','page-personal','page-ledger','page-qimen','reading-shichu','reading-tarot']){const el=doc.createElement(id.startsWith('reading-')?'details':'section');el.id=id;}
 let current=new URL(href);const opens=[],writes=[],scrolls=[],events={},storage=new Map();
 const win={location:current,scrollY:123,history:{pushState(_s,_t,url){current=new URL(url);win.location=current;writes.push(current.href);}},requestAnimationFrame:fn=>fn(),scrollTo:pos=>scrolls.push(pos),queueMicrotask:fn=>fn(),addEventListener(k,fn){(events[k]??=[]).push(fn);},KOYOMI_APP_NAVIGATION:{ready:false,open:args=>opens.push(args),hasReading:()=>true}};
 const store={getItem:k=>{if(denied)throw new Error('denied');return storage.get(k)||null;},setItem:(k,v)=>{if(denied)throw new Error('denied');storage.set(k,v);}};
 const ui=setupSharedNavigation({document:doc,window:win,store});
 return {doc,win,ui,opens,writes,scrolls,storage,events};
}
const f=fixture();assert.equal(f.doc.body.classes.has('kn-enabled'),true);assert.equal(f.doc.getElementById('kn-toolbar').children[0].textContent,'自分の総合鑑定');
f.ui.open();assert.equal(f.doc.getElementById('kn-picker').open,true);assert.equal(f.doc.activeElement.id,'kn-search');
let prevented=false;f.ui.navigate('shichu',{preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(f.opens.at(-1).target,'reading-shichu');assert.equal(f.doc.getElementById('reading-shichu').open,true);
assert.equal(f.doc.getElementById('kn-picker').open,false);assert.match(f.writes.at(-1),/nav=shichu#personal/);
f.ui.navigate('tarot',{preventDefault(){}});assert.equal(f.opens.at(-1).target,'reading-tarot');assert.equal(f.opens.length,2,'switching invokes navigation only, never a reading calculation');
f.ui.navigate('shichu',{preventDefault(){}});assert.equal(f.scrolls.at(-1).top,123,'returning restores previous scroll');
f.ui.navigate('records',{preventDefault(){}});assert.equal(f.opens.at(-1).panel,'readings');
f.ui.open();const search=f.doc.getElementById('kn-search');search.value='宿曜';search.fire('input');assert.equal(f.doc.getElementById('kn-picker').children.find(c=>c.attributes.role==='status').textContent,'1件の占術・機能');
search.value='';search.fire('input');const stars=f.doc.getElementById('kn-picker').querySelectorAll('.kn-star');stars[0].fire('click');assert.ok(f.storage.has('koyomi-nav-favorites-v1'));
assert.ok([...f.storage.values()].every(value=>!value.includes('birth')&&!value.includes('profile')),'only route IDs are saved');
const noReading=fixture();noReading.win.KOYOMI_APP_NAVIGATION.hasReading=()=>false;noReading.ui.navigate('tarot',{preventDefault(){}});assert.equal(noReading.doc.getElementById('personalForm').scrolled,true);
const external=fixture(base+'stock-reading.html',true);let intercepted=false;external.ui.navigate('tarot',{preventDefault(){intercepted=true;}});assert.equal(intercepted,false,'external pages retain normal link navigation');assert.equal(external.opens.length,0);
const deep=fixture(base+'app.html?nav=shichu#personal');deep.events['koyomi:app-ready'][0]();assert.equal(deep.opens.at(-1).target,'reading-shichu');
f.win.location=new URL(base+'app.html?nav=tarot#personal');f.events.popstate[0]();assert.equal(f.opens.at(-1).target,'reading-tarot');
const app=readFileSync('app.html','utf8');
for(const r of NAV_ROUTES.filter(r=>r.target))assert.ok(app.includes('id="'+r.target+'"'),r.id+' target must exist');
for(const file of ['index.html','app.html','today.html','financial.html','financial-astrology.html','stock-reading.html','market-outlook.html']){
 const html=readFileSync(file,'utf8');assert.equal(html.split('src="./src/ui/shared-navigation.js"').length,2,file+' loads navigation once');assert.ok(html.includes('href="./src/ui/shared-navigation.css"'));
}
assert.ok(app.includes('KOYOMI_APP_NAVIGATION'));assert.ok(app.includes("new Event('koyomi:app-ready')"));
const sw=readFileSync('service-worker.js','utf8');for(const file of ['navigation-routes.js','shared-navigation.js','shared-navigation.css'])assert.ok(sw.includes("'./src/ui/"+file+"'"));
console.log('Shared navigation: all routes, search, favorites, same-document switching, scroll restoration, storage denial and seven-page integration passed');
