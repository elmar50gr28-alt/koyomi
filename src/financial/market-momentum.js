import {validatePriceRows} from './market-history.js';
import {validDay} from './economic-calendar.js';
import {formatJapaneseDate} from '../shared/japanese-date-display.js';
export const MOMENTUM_LEVELS=['強い下落','下落','弱い下落','中立','弱い上昇','上昇','強い上昇'];
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const pct=(a,b)=>(a/b-1)*100;
const clip=x=>Math.max(-1,Math.min(1,x));
export function momentumLevel(score){
 if(!Number.isFinite(score)||Math.abs(score)>100)throw new Error('モメンタム指数が不正です。');
 const strength=Math.abs(score)<=10?0:Math.abs(score)<=30?1:Math.abs(score)<=60?2:3;
 const level=strength?strength*Math.sign(score):0;return {level,label:MOMENTUM_LEVELS[level+3]};
}
function point(rows,i){
 const prices=rows.slice(i-59,i+1).map(r=>r.close),close=prices.at(-1);
 const changes=prices.slice(-21).slice(1).map((c,j)=>pct(c,prices[prices.length-21+j]));
 const avg=mean(changes),vol=Math.sqrt(mean(changes.map(x=>(x-avg)**2)));
 const diffs=prices.slice(-15).slice(1).map((c,j)=>c-prices[prices.length-15+j]);
 const gain=mean(diffs.map(x=>Math.max(x,0))),loss=mean(diffs.map(x=>Math.max(-x,0))),rsi=gain+loss===0?50:100*gain/(gain+loss);
 const roc5=pct(close,rows[i-5].close),roc20=pct(close,rows[i-20].close),ma20=pct(close,mean(prices.slice(-20)));
 // Fixed descriptive scale, normalized by recent daily variation. Not a probability.
 const scale=Math.max(vol,.2);
 const components=[{name:'5取引日の騰落率',value:roc5,unit:'%',contribution:25*clip(roc5/(scale*Math.sqrt(5)*2))},
  {name:'20取引日の騰落率',value:roc20,unit:'%',contribution:25*clip(roc20/(scale*Math.sqrt(20)*2))},
  {name:'20日移動平均からの乖離',value:ma20,unit:'%',contribution:25*clip(ma20/(scale*Math.sqrt(20)))},
  {name:'RSI（14日・単純平均）',value:rsi,unit:'',contribution:25*clip((rsi-50)/30)}];
 const score=Math.round(components.reduce((s,c)=>s+c.contribution,0)*10)/10;
 return {score,...momentumLevel(score),components};
}
export function readMarketMomentum({prices,asOfDate}){
 validatePriceRows(prices);if(!validDay(asOfDate)||prices.length>25000)throw new Error('基準日または価格件数が不正です。');
 const rows=prices.filter(r=>r.date<=asOfDate).slice(-66);
 if(rows.length<65)return {available:false,reason:'モメンタムには65件以上の日次終値が必要です。'};
 if((Date.parse(asOfDate)-Date.parse(rows.at(-1).date))/86400000>7||rows.slice(1).some((r,i)=>(Date.parse(r.date)-Date.parse(rows[i].date))/86400000>14))return {available:false,reason:'終値が古いか長い欠測があるため、モメンタムを表示できません。'};
 const gaps=rows.slice(1).map((r,i)=>(Date.parse(r.date)-Date.parse(rows[i].date))/86400000).sort((a,b)=>a-b);
 if(gaps[Math.floor(gaps.length/2)]>3)return {available:false,reason:'日次終値を使用してください。'};
 const current=point(rows,rows.length-1),previous=point(rows,rows.length-6),delta=Math.round((current.score-previous.score)*10)/10;
 const change=Math.abs(delta)<=5?'勢いはほぼ横ばい':previous.score*current.score<0?'方向が切り替わっています':current.score===0?'中立に近づいています':Math.abs(current.score)>Math.abs(previous.score)?(current.score>0?'上昇':'下落')+'の勢いが強まっています':(previous.score>0?'上昇':'下落')+'の勢いが弱まっています';
 return {available:true,...current,previousScore:previous.score,previousDate:rows.at(-6).date,delta,change,lastDate:rows.at(-1).date,policy:'momentum-descriptive-v1'};
}
export function renderMarketMomentum({document,result}){
 const get=id=>document.getElementById(id);if(!get('momentumResult'))return;
 get('momentumResult').hidden=false;get('momentumScale').replaceChildren();get('momentumFactors').replaceChildren();
 get('momentumHeading').textContent=result.available?result.label+' ／ '+(result.score>0?'+':'')+result.score+'点':'モメンタム：判定保留';
 get('momentumChange').textContent=result.available?result.change+'（5取引日前比 '+(result.delta>0?'+':'')+result.delta+'点）':result.reason;
 get('momentumDate').textContent=result.available?'最終終値日 '+formatJapaneseDate(result.lastDate)+' ／ 比較日 '+formatJapaneseDate(result.previousDate):'';
 if(!result.available)return;
 for(const [i,label]of MOMENTUM_LEVELS.entries()){const e=document.createElement('li');e.textContent=label;if(i===result.level+3){e.setAttribute('aria-current','step');e.textContent+=' ← 現在';}get('momentumScale').append(e);}
 for(const factor of result.components){const e=document.createElement('li');e.textContent=factor.name+'：'+factor.value.toFixed(2)+factor.unit+' ／ 寄与 '+(factor.contribution>0?'+':'')+factor.contribution.toFixed(1)+'点';get('momentumFactors').append(e);}
}
