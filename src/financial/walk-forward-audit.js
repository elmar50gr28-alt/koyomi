import {validatePriceRows} from './market-history.js';
import {marketFeatures,classifyMarketAnalogs,OUTLOOK_POLICY,wilsonLower,summarizeOutlookValidation} from './market-outlook-core.js';
const average=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const label=(r,h)=>r>(h===5?.5:1)?'up':r<-(h===5?.5:1)?'down':'flat';
const position=d=>d==='up'?1:d==='down'?-1:0;
export const AUDIT_PROTOCOL=Object.freeze({id:'financial-walk-forward-v1',horizons:[5,20],
  roundTripCostBps:20,entry:'next-close',minTrain:120,maxTrain:1200,
  stressYears:[1987,2000,2001,2002,2008,2011,2020,2022,2024]});
export function summarizeSignals(cases,key,costBps=20){
 let wealth=1,peak=1,maxDrawdown=0,trades=0;
 const selected=cases.filter(c=>['up','down','flat'].includes(c[key]));
 const correct=selected.filter(c=>c[key]===c.actual).length;
 const directional=selected.filter(c=>position(c[key]));
 const binaryCorrect=directional.filter(c=>position(c[key])*c.change>0).length;
 const returns=cases.map(c=>{
  const p=position(c[key]);if(p)trades++;
  const net=p*c.executionReturnPct-(p?costBps/100:0);
  wealth*=1+net/100;peak=Math.max(peak,wealth);maxDrawdown=Math.min(maxDrawdown,(wealth/peak-1)*100);
  return net;
 });
 return {n:cases.length,classified:selected.length,coverage:cases.length?directional.length/cases.length:0,
  threeClassAccuracy:selected.length?correct/selected.length:null,directionalN:directional.length,
  directionalAccuracy:directional.length?binaryCorrect/directional.length:null,
  directionalWilsonLower95:wilsonLower(binaryCorrect,directional.length),trades,
  meanNetReturnPct:average(returns),compoundedNetPct:(wealth-1)*100,maxDrawdownPct:maxDrawdown};
}
// Full expanding-origin evaluation. Normalization, neighbor labels and majority
// baseline use only outcomes strictly observed BEFORE each decision close.
// One complete next-close trade per disjoint window; no same-close execution.
export function evaluateWalkForward({prices,horizon=5,symbolicAt=()=> 'unclear',costBps=20}){
 validatePriceRows(prices);
 if(!AUDIT_PROTOCOL.horizons.includes(horizon)||!Number.isFinite(costBps)||costBps<0)throw new Error('Invalid audit conditions');
 const samples=[];
 for(let i=60;i+horizon<prices.length;i++){
  const change=(prices[i+horizon].close/prices[i].close-1)*100;
  samples.push({i,x:marketFeatures(prices,i).vector,change,y:label(change,horizon)});
 }
 const cases=[];
 for(let i=60+120+horizon;i+horizon+1<prices.length;i+=horizon+1){
  const training=samples.filter(s=>s.i+horizon<i).slice(-OUTLOOK_POLICY.maxTrain);
  if(training.length<120)continue;
  // A gap invalidates the window instead of quietly treating missing months as days.
  const window=prices.slice(i-60,i+horizon+2);
  if(window.some((r,j)=>j&&(Date.parse(r.date)-Date.parse(window[j-1].date))/86400000>14))continue;
  const predicted=classifyMarketAnalogs(training,marketFeatures(prices,i).vector,horizon).direction;
  const counts={up:0,down:0,flat:0};training.forEach(s=>counts[s.y]++);
  const majority=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b))[0];
  const change=(prices[i+horizon].close/prices[i].close-1)*100;
  cases.push({date:prices[i].date,entry:prices[i+1].date,end:prices[i+horizon+1].date,
   trainEnd:prices[training.at(-1).i+horizon].date,predicted,majority,alwaysUp:'up',cash:'flat',
   momentum:prices[i].close>=prices[i-20].close?'up':'down',symbolic:symbolicAt(prices[i].date,horizon),
   actual:label(change,horizon),change,executionReturnPct:(prices[i+horizon+1].close/prices[i+1].close-1)*100});
 }
 return summarizeWalkForwardCases({cases,horizon,costBps});
}
export function summarizeWalkForwardCases({cases,horizon,costBps=20}){
 // Policy replay uses only completed earlier windows. It cannot select a rule
 // using the outcome of the signal it is currently deciding whether to publish.
 for(const current of cases){
  const prior=cases.filter(c=>c.end<current.date).slice(-60);
  const tests=prior.map(c=>({predicted:c.predicted,correct:c.predicted===c.actual,
   baselineCorrect:c.majority===c.actual,executionReturnPct:c.executionReturnPct}));
  const old=tests.slice(-24);
  current.legacyGated=old.length>=8&&old.filter(c=>c.correct).length>old.filter(c=>c.baselineCorrect).length?current.predicted:'hold';
  current.auditedGated=summarizeOutlookValidation(tests).betterThanBaseline?current.predicted:'hold';
 }
 const keys=['predicted','symbolic','legacyGated','auditedGated','majority','alwaysUp','momentum','cash'];
 const summarize=rows=>Object.fromEntries(keys.map(k=>[k,summarizeSignals(rows,k,costBps)]));
 return {protocol:AUDIT_PROTOCOL,horizon,costBps,from:cases[0]?.date,to:cases.at(-1)?.end,
  metrics:summarize(cases),matchedDirectionalBaselines:Object.fromEntries(['predicted','symbolic'].map(key=>[key,summarize(cases.filter(c=>position(c[key])))])),costSensitivity:Object.fromEntries([0,10,20,50].map(c=>[c,summarizeSignals(cases,'predicted',c)])),
  stressYears:Object.fromEntries(AUDIT_PROTOCOL.stressYears.map(y=>[y,summarize(cases.filter(c=>c.date.startsWith(String(y))))])),
  years:Object.fromEntries([...new Set(cases.map(c=>c.date.slice(0,4)))].map(y=>[y,summarize(cases.filter(c=>c.date.startsWith(y)))])),cases};
}
