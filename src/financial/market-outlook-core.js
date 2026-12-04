// Price-based analog model. Forecast inputs end at the selected close.
// Economic-calendar embeds and astrology never enter the feature vector.
import {validatePriceRows} from './market-history.js';
import {validDay} from './economic-calendar.js';
export const OUTLOOK_POLICY=Object.freeze({id:'market-analog-v2-audited',lookback:60,minTrain:120,
  neighbors:30,maxTrain:1200,maxRows:5000,maxValidation:60,minValidation:30,horizons:[5,20]});
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const pct=(a,b)=>(a/b-1)*100;
const label=(r,h)=>r>(h===5?.5:1)?'up':r<-(h===5?.5:1)?'down':'flat';
const names={up:'上昇',down:'下落',flat:'横ばい',hold:'判定保留'};
export function marketFeatures(rows,i){
  if(!Number.isInteger(i)||i<60||i>=rows.length)throw new Error('過去60取引日の終値が必要です。');
  const close=rows[i].close,prices=rows.slice(i-59,i+1).map(r=>r.close);
  const returns=rows.slice(i-20,i+1).map(r=>r.close).slice(1).map((v,j)=>Math.log(v/rows[i-20+j].close)*100);
  const avg=mean(returns),vol=Math.sqrt(mean(returns.map(v=>(v-avg)**2)));
  const changes=rows.slice(i-14,i+1).map(r=>r.close).slice(1).map((v,j)=>v-rows[i-14+j].close);
  const gain=mean(changes.map(v=>Math.max(0,v))),loss=mean(changes.map(v=>Math.max(0,-v)));
  const rsi=gain+loss===0?50:100*gain/(gain+loss);
  const vector=[pct(close,mean(prices.slice(-20))),pct(close,mean(prices)),pct(close,rows[i-20].close),rsi,vol,pct(close,Math.max(...prices))];
  return {vector,indicators:[
    {name:'20日移動平均からの乖離',value:vector[0],unit:'%'},
    {name:'60日移動平均からの乖離',value:vector[1],unit:'%'},
    {name:'20日騰落率',value:vector[2],unit:'%'},
    {name:'RSI（14日・単純平均）',value:rsi,unit:''},
    {name:'日次変動率（20日標準偏差）',value:vol,unit:'%'},
    {name:'60日高値からの下落率',value:vector[5],unit:'%'}]};
}
function pool(samples,origin,horizon){
  return samples.filter(s=>s.i+horizon<origin).slice(-OUTLOOK_POLICY.maxTrain);
}
export function classifyMarketAnalogs(samples,x,horizon){
  const means=x.map((_,j)=>mean(samples.map(s=>s.x[j])));
  const std=x.map((_,j)=>Math.max(1e-6,Math.sqrt(mean(samples.map(s=>(s.x[j]-means[j])**2)))));
  const neighbors=samples.map(s=>({...s,d:s.x.reduce((total,v,j)=>total+((v-x[j])/std[j])**2,0)}))
    .sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,OUTLOOK_POLICY.neighbors);
  const counts={up:0,down:0,flat:0};for(const n of neighbors)counts[n.y]++;
  const ordered=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b));
  // Ties are a flat assessment, never resolved into an arbitrary bullish call.
  const direction=counts[ordered[0]]===counts[ordered[1]]?'flat':ordered[0];
  const values=neighbors.map(n=>n.change).sort((a,b)=>a-b);
  return {direction,counts,neighbors:neighbors.length,
    medianReturnPct:(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2,
    trainingEnd:Math.max(...samples.map(s=>s.i+horizon))};
}
function validate(samples,rows,horizon){
  const eligible=samples.filter(s=>s.i+horizon+1<rows.length&&s.i>=OUTLOOK_POLICY.lookback+OUTLOOK_POLICY.minTrain+horizon);
  const tests=[];
  // Work back from the newest fully observed outcome. Test outcome windows do not overlap.
  let next=Infinity;
  for(let j=eligible.length-1;j>=0&&tests.length<OUTLOOK_POLICY.maxValidation;j--){
    const test=eligible[j];if(test.i+horizon>next)continue;
    const training=pool(samples,test.i,horizon);if(training.length<OUTLOOK_POLICY.minTrain)continue;
    const result=classifyMarketAnalogs(training,test.x,horizon);
    const counts={up:0,down:0,flat:0};for(const r of training)counts[r.y]++;
    const baseline=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b))[0];
    tests.unshift({date:rows[test.i].date,end:rows[test.i+horizon].date,trainEnd:rows[result.trainingEnd].date,entry:rows[test.i+1].date,executionEnd:rows[test.i+horizon+1].date,
      predicted:result.direction,actual:test.y,baseline,correct:result.direction===test.y,baselineCorrect:baseline===test.y,
      executionReturnPct:pct(rows[test.i+horizon+1].close,rows[test.i+1].close)});
    next=test.i;
  }
  return summarizeOutlookValidation(tests);
}
export function summarizeOutlookValidation(tests){
  const n=tests.length,correct=tests.filter(s=>s.correct).length,base=tests.filter(s=>s.baselineCorrect).length;
  const wins=tests.filter(s=>s.correct&&!s.baselineCorrect).length;
  const losses=tests.filter(s=>!s.correct&&s.baselineCorrect).length;
  const discordant=wins+losses;
  const lower=wilsonLower(wins,discordant);
  // Next close entry, horizon holding period; 10bp each side. A research proxy only.
  const net=tests.map(s=>s.predicted==='flat'?0:(s.predicted==='up'?1:-1)*s.executionReturnPct-.2);
  const meanNet=n?mean(net):null;
  return {cases:tests,n,correct,baselineCorrect:base,pairedWins:wins,pairedLosses:losses,
    pairedWinLower95:lower,meanNetReturnPct:meanNet,roundTripCostBps:20,accuracy:n?100*correct/n:null,
    baselineAccuracy:n?100*base/n:null,betterThanBaseline:n>=OUTLOOK_POLICY.minValidation&&lower>.5&&meanNet>0};
}
export function wilsonLower(successes,n){
  if(!n)return 0;
  const z=1.96,p=successes/n;
  return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);
}
export function forecastMarketOutlook({prices,asOfDate,horizon=5,instrument=null}){
  validatePriceRows(prices);
  if(prices.length>25000||!validDay(asOfDate)||!OUTLOOK_POLICY.horizons.includes(horizon))throw new Error('予測条件が不正です。');
  const rows=prices.filter(r=>r.date<=asOfDate).slice(-OUTLOOK_POLICY.maxRows);
  if(rows.length<OUTLOOK_POLICY.lookback+OUTLOOK_POLICY.minTrain+horizon+1)return {available:false,reason:'最低'+(181+horizon)+'件の過去の日次終値が必要です。'};
  const gaps=rows.slice(1).map((r,i)=>(Date.parse(r.date)-Date.parse(rows[i].date))/86400000).sort((a,b)=>a-b);
  if(gaps[Math.floor(gaps.length/2)]>3||gaps.at(-1)>14)return {available:false,reason:'日次終値に長い欠測があります。連続した日次データを使用してください。'};
  const last=rows.at(-1),lag=(Date.parse(asOfDate)-Date.parse(last.date))/86400000;
  if(lag>7)return {available:false,reason:'選択日から7日以内の終値がありません。',lastDate:last.date};
  const samples=[];
  for(let i=OUTLOOK_POLICY.lookback;i+horizon<rows.length;i++){
    const change=pct(rows[i+horizon].close,rows[i].close);
    samples.push({i,x:marketFeatures(rows,i).vector,change,y:label(change,horizon)});
  }
  const i=rows.length-1,features=marketFeatures(rows,i),training=pool(samples,i,horizon);
  if(training.length<OUTLOOK_POLICY.minTrain)return {available:false,reason:'学習に必要な過去の比較事例が不足しています。'};
  const analog=classifyMarketAnalogs(training,features.vector,horizon),validation=validate(samples,rows,horizon);
  const direction=validation.betterThanBaseline?analog.direction:'hold';
  return {available:true,policy:OUTLOOK_POLICY.id,instrument,asOfDate,lastDate:last.date,lastClose:last.close,
    horizon,probability:null,probabilityStatus:'uncalibrated',signalBasis:'market-prices-only',
    predictionTiming:'after-selected-close',sourceStart:rows[0].date,sourceRows:rows.length,direction,label:names[direction],candidate:names[analog.direction],
    reason:direction==='hold'?(validation.n<OUTLOOK_POLICY.minValidation?'過去の検証件数が不足しています。':'過去検証で基準予測との差とコスト控除後の条件を満たしていません。'):
      '複数の指標が似た過去の局面を参考にした実験的な推定です。',
    indicators:features.indicators,analog,validation};
}
