import assert from 'node:assert/strict';
import {evaluateWalkForward,summarizeSignals} from '../src/financial/walk-forward-audit.js';
import {forecastMarketOutlook,wilsonLower} from '../src/financial/market-outlook-core.js';
const prices=[];let d=new Date('2007-01-01'),close=100;
while(prices.length<540){if(![0,6].includes(d.getUTCDay())){const i=prices.length;close*=Math.exp(.0002+.01*Math.sin(i/12));prices.push({date:d.toISOString().slice(0,10),close});}d=new Date(+d+86400000);}
for(const horizon of [5,20]){
 const result=evaluateWalkForward({prices,horizon,symbolicAt:()=> 'down'});
 assert.ok(result.cases.length>10);
 assert.ok(result.cases.every(c=>c.trainEnd<c.date&&c.date<c.entry&&c.entry<c.end));
 for(let i=1;i<result.cases.length;i++)assert.ok(result.cases[i-1].end<=result.cases[i].entry);
 const cut=prices[400].date;
 const before=evaluateWalkForward({prices:prices.slice(0,401),horizon,symbolicAt:()=> 'down'});
 assert.deepEqual(result.cases.filter(c=>c.end<=cut),before.cases,'future labels and normalization never affect prior decisions');
 const changed=evaluateWalkForward({prices:prices.map((r,i)=>({...r,close:i>400?r.close*9:r.close})),horizon,symbolicAt:()=> 'down'});
 assert.deepEqual(changed.cases.filter(c=>c.end<=cut),before.cases);
 assert.equal(result.metrics.cash.meanNetReturnPct,0);
 assert.ok(result.costSensitivity[50].meanNetReturnPct<=result.costSensitivity[0].meanNetReturnPct);
 const live=forecastMarketOutlook({prices,asOfDate:prices.at(-1).date,horizon});
 assert.equal(live.probability,null);assert.equal(live.signalBasis,'market-prices-only');
 if(live.direction!=='hold')assert.ok(live.validation.n>=30&&live.validation.pairedWinLower95>.5&&live.validation.meanNetReturnPct>0);
}
const known=[{predicted:'up',actual:'up',change:2,executionReturnPct:2},{predicted:'down',actual:'down',change:-1,executionReturnPct:-1}];
const metric=summarizeSignals(known,'predicted',20);
assert.ok(Math.abs(metric.meanNetReturnPct-1.3)<1e-12);
assert.ok(Math.abs(metric.compoundedNetPct-((1.018*1.008)-1)*100)<1e-10);
assert.equal(wilsonLower(0,0),0);assert.ok(wilsonLower(30,30)>.5);
assert.throws(()=>evaluateWalkForward({prices,horizon:7}));
console.log('Walk-forward audit: strict embargo, next-close execution, prefix invariance, disjoint trades, cash/cost arithmetic and uncalibrated probability passed');
