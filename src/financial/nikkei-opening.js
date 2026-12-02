const KEY='koyomi-nikkei-opening-v1';
export const OPENING_URL='https://raw.githubusercontent.com/elmar50gr28-alt/koyomi/market-data/data/financial/nikkei-opening.json';
const labels={up:'高く寄り付く方向',down:'安く寄り付く方向',flat:'小幅・方向を保留'};
const jstDay=now=>new Date(now.getTime()+9*3600000).toISOString().slice(0,10);
const validStamp=value=>typeof value==='string'&&/\+09:00$/.test(value)&&Number.isFinite(Date.parse(value));
export function validateOpening(data){
 if(data?.schema!=='koyomi-opening/v1'||data.policy!=='futures-change-v1'||!Array.isArray(data.history)||data.history.length>250||!['ok','hold'].includes(data.current?.status))throw new Error('予測データの形式が一致しません。');
 if(data.updatedAt!==null&&!validStamp(data.updatedAt))throw new Error('更新時刻が不正です。');
 for(const r of [data.current,...data.history]){
  if(r.status==='hold')continue;
  if(r.status!=='ok'||r.policy!==data.policy||!labels[r.direction]||!/^NIY[HMUZ]\d{2}\.CME$/.test(r.symbol)||!/^\d{4}-\d{2}-\d{2}$/.test(r.targetDate)||
    !validStamp(r.observedAt)||!validStamp(r.predictedAt)||!validStamp(r.referenceAt)||r.predictedAt.slice(0,10)!==r.targetDate||
    Number(r.predictedAt.slice(11,13))!==8||Date.parse(r.referenceAt)>=Date.parse(r.observedAt)||Date.parse(r.observedAt)>Date.parse(r.predictedAt)||
    !Number.isFinite(r.indicativeChangePct)||Math.abs(r.indicativeChangePct)>20||(r.actual!==undefined&&!labels[r.actual]))throw new Error('予測の銘柄・時刻・数値が不正です。');
 }
 if(new Set(data.history.map(r=>r.targetDate)).size!==data.history.length)throw new Error('予測の対象日が重複しています。');
 return data;
}
export function openingView(data,now=new Date()){
 validateOpening(data);const r=data.current,today=jstDay(now),hour=new Date(now.getTime()+9*3600000).getUTCHours();
 const future=data.updatedAt&&Date.parse(data.updatedAt)>now.getTime()+60000;
 if(r.status!=='ok'||future||r.targetDate!==today||Date.parse(r.predictedAt)>now.getTime())return {title:'判定保留',detail:future?'更新時刻を確認できません。':r.status==='hold'?String(r.reason||'データを取得できません。'):'本日の朝の予測はまだありません。',active:false};
 if(hour<9&&now.getTime()-Date.parse(r.observedAt)>3600000)return {title:'判定保留',detail:'先物価格の観測から60分以上経過しています。',active:false};
 return {title:labels[r.direction],detail:(hour>=9?'本日の寄り付き前に記録した予測です。現在の売買方向ではありません。':'前営業日の日経平均終値に対する、今朝の寄り付きの方向です。')+' 先物変化による示唆：'+(r.indicativeChangePct>0?'+':'')+r.indicativeChangePct.toFixed(2)+'%。',active:hour<9};
}
export function openingStats(data,now=new Date()){
 const cases=data.history.filter(r=>r.targetDate<jstDay(now)&&labels[r.actual]);
 return {n:cases.length,correct:cases.filter(r=>r.direction===r.actual).length,baseline:cases.filter(r=>r.actual==='up').length};
}
export function setupNikkeiOpening({document,store,fetcher=globalThis.fetch,now=()=>new Date()}={}){
 const get=id=>document.getElementById(id);let data,busy=false;
 function render(){if(!data)return;const view=openingView(data,now()),r=data.current;
  get('openingDirection').textContent=view.title;get('openingDetail').textContent=view.detail;
  get('openingSource').textContent='取得元：'+data.source+(data.updatedAt?' ／ 処理時刻 '+data.updatedAt.replace('T',' '):'');
  get('openingTiming').textContent=r.status==='ok'?'対象日 '+r.targetDate+' ／ '+r.symbol+' ／ 先物の足の終了時刻 '+r.observedAt.replace('T',' ')+' ／ 比較時点 '+r.referenceAt.replace('T',' '):'';
  const stats=openingStats(data,now());get('openingValidation').textContent=stats.n?'事前記録を実際の始値と照合：'+stats.correct+'/'+stats.n+'件一致。常に上昇とする基準：'+stats.baseline+'/'+stats.n+'件。'+(stats.n<30?'30件未満のため参考記録です。':'過去の一致率は将来の上昇確率ではありません。'):'過去検証はこれから蓄積します。まだ精度は確認できていません。';
 }
 async function refresh(){if(busy)return;busy=true;get('openingRefresh').disabled=true;get('openingStatus').textContent='朝の予測記録を確認しています。';
  try{const response=await fetcher(OPENING_URL,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!response.ok)throw new Error();const text=await response.text();if(text.length>300000)throw new Error();data=validateOpening(JSON.parse(text));try{store?.setItem(KEY,JSON.stringify(data));}catch{}render();get('openingStatus').textContent='記録を確認しました。これは画面の更新で、先物価格のリアルタイム取得ではありません。';}
  catch{get('openingStatus').textContent=data?'自動更新の記録を取得できません。保存済みの記録を表示します。':'自動更新の記録は未取得です。初回更新前・オフライン・取得先の停止が考えられます。';render();}
  finally{busy=false;get('openingRefresh').disabled=false;}
 }
 try{data=validateOpening(JSON.parse(store?.getItem(KEY)||'null'));render();}catch{}
 get('openingRefresh').addEventListener('click',refresh);
 // Recheck freshness after a background tab is resumed, without requesting prices repeatedly.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 const timer=globalThis.setInterval(()=>render(),60000);globalThis.addEventListener?.('pagehide',()=>clearInterval(timer),{once:true});
 const ready=refresh();return {refresh,render,ready,destroy:()=>clearInterval(timer)};
}
if(typeof document!=='undefined'){let store;try{store=localStorage;}catch{}setupNikkeiOpening({document,store});}
