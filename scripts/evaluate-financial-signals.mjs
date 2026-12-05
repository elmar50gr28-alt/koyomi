import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {parseMarketCSV} from '../src/financial/market-history.js';
import {readFinancialSky,FINANCIAL_ASTROLOGY_META} from '../src/financial/astrology-core.js';
import {marketDaySignal,MARKET_DIRECTION_RULES} from '../src/financial/market-direction.js';
import {evaluateWalkForward,summarizeSignals} from '../src/financial/walk-forward-audit.js';
const arg=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.split('=').slice(1).join('=');
const market=arg('market')||'nikkei';
const sources={nikkei:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=NIKKEI225',nasdaq:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=NASDAQ100'};
if(!sources[market])throw new Error('Unknown market');
let content;
if(arg('csv'))content=fs.readFileSync(arg('csv'),'utf8');
else{
 const response=await fetch(sources[market],{signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw new Error('History unavailable: '+response.status);
 content=await response.text();
}
const prices=parseMarketCSV(content).filter(r=>r.date<=new Date().toISOString().slice(0,10));
if(prices.length<1000)throw new Error('Insufficient history; refusing fabricated results');
const context={module:{exports:{}},exports:{},Date,Math};
vm.runInNewContext(fs.readFileSync(new URL('../vendor/astronomy-engine/2.1.19/astronomy.browser.min.js',import.meta.url),'utf8'),context);
const sky=new Map();
const symbolicAt=date=>{
 if(!sky.has(date)){
  const reading=readFinancialSky(new Date(date+'T12:00:00Z'),context.module.exports);
  const rounded={...reading,aspects:reading.aspects.map(a=>({...a,orb:Number(a.orb.toFixed(2))}))};
  sky.set(date,{current:marketDaySignal(reading).direction,rounded:marketDaySignal(rounded).direction});
 }
 return sky.get(date).current;
};
const reports=[5,20].map(horizon=>evaluateWalkForward({prices,horizon,symbolicAt}));
for(const report of reports){
 const previous=report.cases.map(c=>({...c,roundedSymbolic:sky.get(c.date).rounded}));
 report.roundedOrbComparison={changedSignals:previous.filter(c=>c.symbolic!==c.roundedSymbolic).length,
  previous:summarizeSignals(previous,'roundedSymbolic',report.costBps),current:report.metrics.symbolic};
}
const result={evaluatedAt:new Date().toISOString(),market,astronomyMethod:FINANCIAL_ASTROLOGY_META.schemaId,symbolicRule:MARKET_DIRECTION_RULES.id,signalTimeUTC:'12:00',source:arg('csv')?'local CSV':sources[market],
 sha256:createHash('sha256').update(content).digest('hex'),sourceFrom:prices[0].date,sourceTo:prices.at(-1).date,rows:prices.length,
 caveats:['Retrospective development evaluation, not an untouched prospective holdout.',
 'Symbolic model is the fixed decision-day sky score, shared across instruments; not company-specific astrology.',
 'Raw candidates plus old/new policy replay on earlier completed audit windows; UI rolling alignment differs.',
 'Revised daily index closes, not point-in-time constituent data. Index trades are hypothetical.',
 'Next-close entry, full liquidation, 10bp per side; no dividend, borrow, funding or tax.',
 'Wilson intervals are descriptive; serial dependence and multiple comparisons prevent significance claims.',
 'No calibrated probabilities or scientifically established astrology skill.'],reports};
const out=arg('out');if(out)fs.writeFileSync(out,JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,reports:reports.map(({cases,years,stressYears,costSensitivity,...r})=>r)},null,2));
