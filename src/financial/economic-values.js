// Display the provider's supported calendar embed without copying its data.
// No stock code, company dates, query string, or local storage leaves this module.
export const ECONOMIC_VALUES_PROVIDER='https://jp.tradingview.com/economic-calendar/';
export function economicValuesUrl(country='all'){
  const currency={all:'USD,JPY',JP:'JPY',US:'USD'}[country];
  if(!currency)throw new Error('国・地域を確認してください。');
  const url=new URL('https://www.tradingview-widget.com/embed-widget/events/');
  url.searchParams.set('locale','ja');
  url.hash=encodeURIComponent(JSON.stringify({width:'100%',height:600,colorTheme:'dark',
    isTransparent:false,currencyFilter:currency,importanceFilter:'-1,0,1'}));
  return url.href;
}
export function setupEconomicValues({document,navigator=globalThis.navigator,
  setTimer=setTimeout,clearTimer=clearTimeout}={}){
  const get=id=>document.getElementById(id);
  const button=get('economicValuesLoad'),host=get('economicValuesFrameHost'),status=get('economicValuesStatus');
  let current=null,timer=null,attempt=0;
  function reset(){
    attempt++;if(timer!==null)clearTimer(timer);timer=null;
    host.replaceChildren();host.hidden=true;current=null;
    button.disabled=false;button.textContent='前回・予想・結果を表示';
  }
  function load(){
    reset();
    if(navigator?.onLine===false){
      status.textContent='数値カレンダーはオンラインで利用できます。接続後にもう一度表示してください。保存済みの公式発表予定は引き続き確認できます。';return;
    }
    const token=attempt;
    current=document.createElement('iframe');
    current.title='TradingView 日本・米国の経済指標：結果・予想・前回値';
    current.lang='ja';current.referrerPolicy='no-referrer';
    current.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    current.src=economicValuesUrl(get('economicValuesCountry').value);
    const frame=current;
    status.textContent='TradingViewの数値カレンダーを読み込んでいます。';
    button.disabled=true;
    const finish=message=>{
      if(token!==attempt)return;
      if(timer!==null)clearTimer(timer);timer=null;
      button.disabled=false;button.textContent='数値カレンダーを再読み込み';status.textContent=message;
    };
    frame.addEventListener('load',()=>finish('提供元の表示を開きました。数値が表示されない場合は、下のTradingViewへのリンクから確認してください。'));
    frame.addEventListener('error',()=>finish('数値カレンダーを読み込めません。再読み込みするか、TradingViewで確認してください。'));
    timer=setTimer(()=>finish('読み込みに時間がかかっています。表示されない場合は、再読み込みするかTradingViewで確認してください。'),15000);
    host.hidden=false;host.append(frame);
  }
  button.addEventListener('click',load);
  get('economicValuesCountry').addEventListener('change',()=>{
    if(current)load();
  });
  return {load};
}
