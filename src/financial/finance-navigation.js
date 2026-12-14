(function(root){
 'use strict';
 const routes=Object.freeze([
  {id:'personal',label:'自分のお金について占う',description:'収入・貯蓄・大きな買い物を考える',step:'本人プロフィールと相談内容を選んで鑑定します。',kind:'占い',href:'./app.html#financial'},
  {id:'stock',label:'個別の銘柄を占う',description:'銘柄名・コードから、その銘柄のテーマを読む',step:'銘柄名・コードを入力するか、銘柄のボタンを押します。',kind:'占い',href:'./stock-reading.html'},
  {id:'stars',label:'市場全体の星のテーマを見る',description:'日付を選び、社会・経済に共通するテーマを読む',step:'日付を選ぶと、星の配置からの鑑定を表示します。',kind:'占い',href:'./financial-astrology.html'},
  {id:'cards',label:'カードでお金の考え方を整理する',description:'1枚・3枚・5枚のタロットから読む',step:'展開を選び、「カードを引く」を押します。',kind:'占い',href:'./financial.html'},
  {id:'prices',label:'実際の価格データを調べる',description:'日経平均・NASDAQ100の値動きと過去検証を見る',step:'対象市場と期間を選び、実価格の指標と検証結果を確認します。',kind:'価格分析・研究',href:'./market-outlook.html'}
 ].map(Object.freeze));
 function mount(host,document){
  if(!host||host.dataset.financeGuideBound)return;
  const current=routes.find(x=>x.id===host.dataset.financeGuide);if(!current)return;
  host.dataset.financeGuideBound='true';host.className='finance-orientation';
  const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const caption=make('div',undefined,'finance-current');caption.append(make('span',current.kind,'finance-kind'),make('strong',current.label),make('p','まず：'+current.step));
  const note=make('p',current.id==='prices'?'実際の終値を使う研究中の分析です。占いの吉凶とは別に、データ時点と検証結果を確認してください。':'占いは気づきや確認の視点を得るためのものです。実際の株価・業績を確認した結果や、上昇・下落の予測とは区別します。','finance-note');
  const details=make('details');details.open=host.dataset.financeGuideExpanded==='true';
  details.append(make('summary','目的に合う金融メニューを選ぶ'));
  const nav=make('nav',undefined,'finance-route-grid');nav.setAttribute('aria-label','金融の目的別メニュー');
  for(const route of routes){const item=make(route.id===current.id?'div':'a',undefined,'finance-route');
   if(route.id===current.id){item.setAttribute('aria-current','page');item.append(make('small','いま開いています'));}else item.href=route.href;
   item.append(make('small',route.kind),make('strong',route.label),make('span',route.description));nav.append(item);
  }
  if(details.open){details.append(nav);host.append(caption,note,details);}else{details.append(caption,note,nav);host.append(details);}
 }
 function setup(document){for(const host of document.querySelectorAll('[data-finance-guide]'))mount(host,document);}
 root.KOYOMI_FINANCE_NAVIGATION=Object.freeze({routes,mount,setup});
 if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setup(document),{once:true});else setup(document);
 }
})(typeof window==='undefined'?globalThis:window);
