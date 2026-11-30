import {forecastMarketOutlook} from './market-outlook-core.js';
import {fetchAutomaticMarket,reconcileMarketHistory} from './market-auto-import.js';
import {parseMarketCSV,validatePriceRows} from './market-history.js';
import {formatJapaneseDate} from '../shared/japanese-date-display.js';
const MARKETS={nikkei:'日経平均（225）',nasdaq:'NASDAQ100'},KEY='koyomi-market-outlook-v1-';
const instrument={nikkei:'NIKKEI225',nasdaq:'NASDAQ100'};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const signed=n=>(n>0?'+':'')+n.toFixed(2);
export function setupMarketOutlook({document,fetchMarket=fetchAutomaticMarket,store,navigator=globalThis.navigator}={}){
 const get=id=>document.getElementById(id),datasets=new Map();let busy=false;
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 function status(text){get('outlookStatus').textContent=text;}
 function hide(){get('outlookResult').hidden=true;}
 function source(){
  const market=get('outlookMarket').value,data=datasets.get(market);
  get('outlookSource').textContent=data?'対象：'+MARKETS[market]+' ／ 取得元：'+data.source+' ／ '+data.rows.length+'件 ／ 最終終値日 '+formatJapaneseDate(data.rows.at(-1).date):'この市場の実データは未取得です。';
 }
 function save(market,data){
  validatePriceRows(data.rows);
  if(data.rows.length>25000)throw new Error('終値データの上限は25000件です。');
  if(data.instrument&&data.instrument!==instrument[market])throw new Error('市場の識別情報が一致しません。');
  const clean={market,rows:data.rows.map(r=>({date:r.date,close:r.close})),source:String(data.source||'出典不明').slice(0,300),
   sourceId:data.sourceId||null,instrument:data.instrument||instrument[market],downloadedAt:data.downloadedAt||null};
  datasets.set(market,clean);try{store?.setItem(KEY+market,JSON.stringify(clean));}catch{}
 }
 function run(){
  hide();get('outlookDateLabel').textContent=formatJapaneseDate(get('outlookDate').value);source();
  const market=get('outlookMarket').value,data=datasets.get(market);if(!data){status('実市場データを取得するか、日次終値CSVを読み込んでください。');return;}
  try{
   const result=forecastMarketOutlook({prices:data.rows,asOfDate:get('outlookDate').value,horizon:Number(get('outlookHorizon').value)});
   if(!result.available){status(result.reason);return;}
   get('outlookResult').hidden=false;
   get('outlookHeading').textContent=MARKETS[market]+' · '+result.horizon+'取引日先';
   get('outlookDirection').textContent=result.label;get('outlookReason').textContent=result.reason;
   get('outlookAnchor').textContent='計算に使った最終終値：'+formatJapaneseDate(result.lastDate)+' ／ '+result.lastClose.toLocaleString('ja-JP')+'。この終値から'+result.horizon+'件先を推定（選択日より後の実データは不使用）。';
   const indicators=get('outlookIndicators');indicators.replaceChildren();
   for(const item of result.indicators){const box=make('div','');box.append(make('small',item.name),make('strong',item.value.toFixed(2)+item.unit));indicators.append(box);}
   const analogs=get('outlookAnalogs');analogs.replaceChildren();
   for(const [name,key]of [['上昇','up'],['横ばい','flat'],['下落','down']]){const box=make('div',name);box.append(make('strong',result.analog.counts[key]+' / '+result.analog.neighbors+'局面'));analogs.append(box);}
   const median=make('div','過去の騰落率の中央値');median.append(make('strong',signed(result.analog.medianReturnPct)+'%'));analogs.append(median);
   const v=result.validation;
   get('outlookValidation').textContent=v.n?'方向一致 '+v.correct+'/'+v.n+'件（'+v.accuracy.toFixed(1)+'%） ／ 単純基準 '+v.baselineCorrect+'/'+v.n+'件（'+v.baselineAccuracy.toFixed(1)+'%）':'過去検証に使える期間が足りません。';
   get('outlookValidationDetail').textContent='基準は、それぞれの検証時点までで最も多かった上昇・横ばい・下落を予測し続ける方法です。検証区間の重複を避け、比較用データと検証時点の間も空けています。'+(v.n?'検証期間：'+formatJapaneseDate(v.cases[0].date)+'〜'+formatJapaneseDate(v.cases.at(-1).end)+'。':'')+'件数は小さく、統計的な優位性を保証しません。';
   const cases=get('outlookCases');cases.replaceChildren();
   const labels={up:'上昇',down:'下落',flat:'横ばい'};
   for(const item of v.cases)cases.append(make('li',formatJapaneseDate(item.date)+' → '+formatJapaneseDate(item.end)+' ／ 推定 '+labels[item.predicted]+'・実際 '+labels[item.actual]+' ／ 比較データの結果確認期限 '+item.trainEnd));
   status('予測と過去検証を計算しました。'+(result.direction==='hold'?'現時点では判定保留です。':''));
  }catch(error){status('計算できません：'+error.message);}
 }
 async function refresh(){
  if(busy)return;busy=true;const market=get('outlookMarket').value;get('outlookRefresh').disabled=true;hide();status('実市場データを取得しています。');
  try{
   if(navigator?.onLine===false)throw new Error('オフラインです。保存済みデータで計算できます。');
   const incoming=await fetchMarket(market),prior=datasets.get(market);
   const reconciled=reconcileMarketHistory(prior,incoming);save(market,reconciled.data);
   if(get('outlookMarket').value===market){run();if(!reconciled.updated&&['conflict','different-instrument','older'].includes(reconciled.reason))status('新しい取得値と保存データが一致しないため、保存済みの終値を保持しました。');}
  }catch(error){if(get('outlookMarket').value===market){run();status('自動取得できません：'+error.message+' 保存済みの終値またはCSVを利用してください。');}}
  finally{busy=false;get('outlookRefresh').disabled=false;}
 }
 get('outlookDate').value=today();get('outlookDate').max=today();get('outlookDateLabel').textContent=formatJapaneseDate(today());
 for(const market of Object.keys(MARKETS)){
  try{const raw=JSON.parse(store?.getItem(KEY+market)||'null');if(raw?.market===market)save(market,raw);}catch{}
 }
 for(const id of ['outlookMarket','outlookHorizon','outlookDate'])get(id).addEventListener('change',run);
 get('outlookRun').addEventListener('click',run);get('outlookRefresh').addEventListener('click',refresh);
 get('outlookCSV').addEventListener('change',async()=>{
  const file=get('outlookCSV').files?.[0],market=get('outlookMarket').value;if(!file)return;
  hide();try{if(file.size>3500000)throw new Error('CSVの上限は3.5MBです。');const rows=parseMarketCSV(await file.text());
   save(market,{rows,source:'手動CSV：'+file.name.slice(0,80),instrument:instrument[market]});if(get('outlookMarket').value===market)run();
  }catch(error){status('CSVを読み込めません：'+error.message);}finally{get('outlookCSV').value='';}
 });
 source();if(datasets.has(get('outlookMarket').value))run();else void refresh();
 if(navigator?.serviceWorker)navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
 return {run,refresh};
}
if(typeof document!=='undefined'){let store;try{store=localStorage;}catch{}setupMarketOutlook({document,store});}
