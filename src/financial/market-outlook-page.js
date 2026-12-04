import {readMarketMomentum,renderMarketMomentum} from './market-momentum.js';
import {renderOutlookResult} from './outlook-result-view.js';
import {forecastMarketOutlook} from './market-outlook-core.js';
import {fetchAutomaticMarket,reconcileMarketHistory,ageOfLastClose,AUTO_REFRESH_INTERVAL_MS} from './market-auto-import.js';
import {parseMarketCSV,validatePriceRows} from './market-history.js';
import {formatJapaneseDate} from '../shared/japanese-date-display.js';
const MARKETS={nikkei:'日経平均（225）',nasdaq:'NASDAQ100'},KEY='koyomi-market-outlook-v1-';
const instrument={nikkei:'NIKKEI225',nasdaq:'NASDAQ100'};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
export function setupMarketOutlook({document,fetchMarket=fetchAutomaticMarket,store,navigator=globalThis.navigator}={}){
 const get=id=>document.getElementById(id),datasets=new Map();let busy=false;const attempts=new Map();
 function status(text){get('outlookStatus').textContent=text;}
 function hide(){get('outlookResult').hidden=true;if(get('momentumResult'))get('momentumResult').hidden=true;}
 function source(){
  const market=get('outlookMarket').value,data=datasets.get(market);
  get('outlookSource').textContent=data?'対象：'+MARKETS[market]+' ／ 取得元：'+data.source+' ／ '+data.rows.length+'件 ／ 最終終値日 '+formatJapaneseDate(data.rows.at(-1).date)+' ／ 取得時刻 '+(data.downloadedAt||'不明')+(ageOfLastClose(data.rows).stale?' ／ 古い終値・最新価格ではありません':'')+(navigator?.onLine===false?' ／ オフライン・保存値':''):'この市場の実データは未取得です。';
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
   renderMarketMomentum({document,result:readMarketMomentum({prices:data.rows,asOfDate:get('outlookDate').value})});
   const result=forecastMarketOutlook({instrument:instrument[market],prices:data.rows,asOfDate:get('outlookDate').value,horizon:Number(get('outlookHorizon').value)});
   if(!result.available){status(result.reason);return;}
   renderOutlookResult({document,title:MARKETS[market],result});
   status('予測と過去検証を計算しました。'+(result.direction==='hold'?'現時点では判定保留です。':''));
  }catch(error){status('計算できません：'+error.message);}
 }
 async function refresh(){
  if(busy)return;busy=true;const market=get('outlookMarket').value;attempts.set(market,Date.now());get('outlookRefresh').disabled=true;hide();status('実市場データを取得しています。');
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
 for(const id of ['outlookHorizon','outlookDate'])get(id).addEventListener('change',run);
 get('outlookRun').addEventListener('click',run);get('outlookRefresh').addEventListener('click',refresh);
 get('outlookCSV').addEventListener('change',async()=>{
  const file=get('outlookCSV').files?.[0],market=get('outlookMarket').value;if(!file)return;
  hide();try{if(file.size>3500000)throw new Error('CSVの上限は3.5MBです。');const rows=parseMarketCSV(await file.text());
   save(market,{rows,source:'手動CSV：'+file.name.slice(0,80),downloadedAt:new Date().toISOString(),instrument:instrument[market]});if(get('outlookMarket').value===market)run();
  }catch(error){status('CSVを読み込めません：'+error.message);}finally{get('outlookCSV').value='';}
 });
 function refreshIfDue(){
  if(navigator?.onLine===false)return;
  const market=get('outlookMarket').value,data=datasets.get(market);
  const last=Math.max(Date.parse(data?.downloadedAt||'')||0,attempts.get(market)||0);
  if(Date.now()-last>=AUTO_REFRESH_INTERVAL_MS)void refresh();
 }
 source();if(datasets.has(get('outlookMarket').value))run();
 refreshIfDue();
 const host=globalThis.window;
 host?.addEventListener?.('online',refreshIfDue);
 host?.addEventListener?.('focus',refreshIfDue);
 const onVisible=()=>{if(document.visibilityState==='visible')refreshIfDue();};
 document.addEventListener?.('visibilitychange',onVisible);
 get('outlookMarket').addEventListener('change',()=>{run();refreshIfDue();});
 const timer=host?.setInterval?.(refreshIfDue,AUTO_REFRESH_INTERVAL_MS);
 if(navigator?.serviceWorker)navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
 return {run,refresh,refreshIfDue,destroy(){host?.clearInterval?.(timer);document.removeEventListener?.('visibilitychange',onVisible);host?.removeEventListener?.('online',refreshIfDue);host?.removeEventListener?.('focus',refreshIfDue);}};
}
if(typeof document!=='undefined'){let store;try{store=localStorage;}catch{}setupMarketOutlook({document,store});}
