import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile('src/financial/finance-navigation.js','utf8'),c={};vm.runInNewContext(source,c);
const api=c.KOYOMI_FINANCE_NAVIGATION;
class Element{constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.textContent='';}append(...nodes){this.children.push(...nodes);}setAttribute(k,v){this.attributes[k]=v;}}
const descendants=e=>e.children.flatMap(child=>[child,...descendants(child)]),document={createElement:tag=>new Element(tag)};
assert.equal(api.routes.length,5);assert.equal(new Set(api.routes.map(x=>x.href)).size,5);
for(const route of api.routes){
 const host=new Element();host.dataset.financeGuide=route.id;api.mount(host,document);
 const nodes=descendants(host),links=nodes.filter(x=>x.tag==='a'),current=nodes.find(x=>x.attributes['aria-current']==='page');
 assert.equal(links.length,4);assert.equal(nodes.filter(x=>x.attributes['aria-current']==='page').length,1);
 assert.ok(descendants(current).some(x=>x.textContent===route.label));assert.ok(!links.some(x=>x.href===route.href),'the current menu item does not reload and discard in-page inputs');
 assert.ok(nodes.some(x=>x.textContent==='まず：'+route.step));assert.equal(host.children[0].tag,'details');assert.equal(host.children[0].open,false,'other screens are not displaced by an expanded menu');
 const count=nodes.length;api.mount(host,document);assert.equal(descendants(host).length,count);
 for(const link of links)assert.match(link.href,/^\.\/(app\.html#financial|stock-reading\.html|financial-astrology\.html|financial\.html|market-outlook\.html)$/);
 assert.ok(nodes.some(x=>x.textContent.includes(route.id==='prices'?'実際の終値':'占いは気づき')));
}
const unknown=new Element();unknown.dataset.financeGuide='constructor';api.mount(unknown,document);assert.equal(unknown.children.length,0);
const delayedHost=new Element();delayedHost.dataset.financeGuide='personal';const events={};
const loadingDocument={...document,readyState:'loading',addEventListener:(type,fn)=>{events[type]=fn;},querySelectorAll:()=>[delayedHost]};
vm.runInNewContext(source,{document:loadingDocument});assert.equal(delayedHost.children.length,0);events.DOMContentLoaded();assert.equal(delayedHost.children.length,1);events.DOMContentLoaded();assert.equal(delayedHost.children.length,1);
const pages={'app.html':'personal','stock-reading.html':'stock','financial-astrology.html':'stars','financial.html':'cards','market-outlook.html':'prices'};
for(const [file,id]of Object.entries(pages)){
 const html=await readFile(file,'utf8');assert.ok(html.includes(`data-finance-guide="${id}"`));assert.ok(html.includes('src/financial/finance-navigation.css'));assert.ok(html.includes('src/financial/finance-navigation.js'));
}
const html=await readFile('financial-astrology.html','utf8');
assert.ok(html.indexOf('id="astroResult"')<html.indexOf('id="marketBoardHeading"'),'star reading is shown before price analysis');
assert.match(html,/<details class="panel lead-panel finance-research">/);assert.match(html,/<details class="panel market-forecast finance-research"/);
for(const id of ['astroResult','astroVerdict','astroSummary','leadRun','leadStatus','marketForecast','marketInstrument','marketRiskPanel','historyHeading'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,'keep every existing control and result unique: '+id);
const worker=await readFile('service-worker.js','utf8');for(const file of ['finance-navigation.js','finance-navigation.css'])assert.ok(worker.includes('./src/financial/'+file));
console.log('Financial navigation: five purpose-specific routes, symbolic/real-price distinction, preserved forms and research controls, idempotent mounting, no active-page reload and offline assets passed');
