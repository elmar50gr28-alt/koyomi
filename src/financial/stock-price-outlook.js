import {forecastMarketOutlook} from './market-outlook-core.js';
import {renderOutlookResult} from './outlook-result-view.js';
export function setupStockPriceOutlook({document}={}){
 const get=id=>document.getElementById(id);let data=null;
 function clear(message='この銘柄の日次終値CSVを読み込むと、複合指標による方向推定ができます。'){
  data=null;get('stockOutlookResult').hidden=true;get('stockOutlookSource').textContent='';
  get('stockOutlookStatus').textContent=message;
 }
 function run(){
  get('stockOutlookResult').hidden=true;
  if(!data)return;
  const {stock,rows,source}=data;
  get('stockOutlookSource').textContent='対象：'+stock.code+' '+stock.name+' ／ '+source+' ／ '+rows.length+'件。CSVと選択銘柄の対応は利用者が確認してください。';
  try{
   const result=forecastMarketOutlook({instrument:stock.code,prices:rows,asOfDate:get('stockDate').value,horizon:Number(get('stockOutlookHorizon').value)});
   if(!result.available){get('stockOutlookStatus').textContent=result.reason;return;}
   renderOutlookResult({document,prefix:'stockOutlook',title:stock.code+' '+stock.name,result});
   get('stockOutlookStatus').textContent='この銘柄の実際の終値から計算しました。'+(result.direction==='hold'?'過去検証の条件を満たさないため判定保留です。':'研究段階の方向推定です。');
  }catch(error){get('stockOutlookStatus').textContent='方向推定できません：'+error.message;}
 }
 function setData(stock,rows,source){data={stock:{code:stock.code,name:stock.name},rows,source};run();}
 get('stockOutlookRun').addEventListener('click',run);
 get('stockOutlookHorizon').addEventListener('change',run);clear();
 return {clear,setData,run};
}
