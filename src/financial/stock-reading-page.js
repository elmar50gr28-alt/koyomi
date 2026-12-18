import {translateStockTarotDetails} from './stock-method-explanations.js';
import {summarizeStockPeriod} from './stock-reading-summary.js';
import {ageOfLastClose} from './market-auto-import.js';
import {setupStockPriceOutlook} from './stock-price-outlook.js';
import {setupEconomicValues} from './economic-values.js';
import {setupEconomicCalendar} from './economic-calendar-view.js';
import {formatJapaneseDate,formatDatesInText} from '../shared/japanese-date-display.js';
import {
  BUILTIN_STOCKS,STOCK_CATALOG_META,updateStockCatalog,
  stockSearch,lookupStock,makeManualStock,normalizeStockCode
} from './stock-directory.js';
import {readStockSymbolic} from './stock-reading-core.js';
import {drawCards,interpret,tarotVerdict} from './tarot.js';
import {parseMarketCSV,validatePriceRows} from './market-history.js';
import {priceRiskAt} from './market-crash-research.js';

const get=id=>document.getElementById(id);
const elt=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e;};
const SELECTED_KEY='koyomi-stock-reading-selection-v1';
const SAVED_KEY='koyomi-stock-reading-saved-v1';
const RECENT_KEY='koyomi-stock-reading-recent-v1';
const REFERENCE_KEY='koyomi-stock-reading-reference-v1-';
const PRICE_KEY='koyomi-stock-reading-close-v1-';
const USER_KEY='koyomi-stock-reading-user-v1-';
let catalog=BUILTIN_STOCKS,selected=null,economicCalendar=null,stockOutlook=null;
let selectionRevision=0;
let activePeriod=0;
function showPeriod(index){
  const cards=Array.from(get('stockMonths').children);if(!cards.length)return;
  activePeriod=Math.max(0,Math.min(cards.length-1,index));
  cards.forEach((card,i)=>{card.hidden=i!==activePeriod;});
  const controls=get('stockPeriodControls');
  if(controls)Array.from(controls.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===activePeriod)));
  const note=get('stockPeriodStatus');
  if(note)note.textContent=selected.code+' '+selected.name+' ／ 鑑定日 '+formatJapaneseDate(get('stockDate').value)+' ／ '+cards[activePeriod].dataset.periodLabel+'の結果';
}
function changeSelection(){
  const query=get('stockQuery');query.focus?.({preventScroll:true});query.select?.();
  get('stockSearchPanel')?.scrollIntoView?.({block:'start',behavior:'instant'});
  status('銘柄名・コードを入力するか、お気に入り・最近見た銘柄から選んでください。');
}
function editSettings(){
  const reference=get('stockReferenceSettings');if(reference)reference.open=true;
  get('stockDate').focus?.({preventScroll:true});get('stockCompanySettings')?.scrollIntoView?.({block:'start',behavior:'instant'});
}
const priceImports=new Map();
function readStorage(key){
  try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}
}
function writeStorage(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
const dateToday=()=>{
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
function userStocks(){
  const list=readStorage(USER_KEY);
  return Array.isArray(list)?list.filter(x=>normalizeStockCode(x?.code)&&typeof x.name==='string'
    &&x.name.trim().length>=2).slice(0,100):[];
}
function allStocks(){
  const map=new Map(BUILTIN_STOCKS.map(x=>[x.code,x]));
  for(const item of catalog)map.set(item.code,item);
  for(const item of userStocks())if(!map.has(item.code))map.set(item.code,item);
  return [...map.values()];
}
function status(text){get('stockSearchStatus').textContent=text;}
function renderResults(){
  const query=get('stockQuery').value.trim(),host=get('stockResults');
  host.replaceChildren();
  if(!query){host.hidden=true;status(catalog.length>1000?
    '銘柄名、証券コードで検索できます。':'主要銘柄を内蔵しています。オンラインで銘柄一覧を取得すると検索範囲が広がります。');return;}
  const matches=stockSearch(query,allStocks(),12);
  host.hidden=!matches.length;
  for(const item of matches){
    const button=elt('button',undefined,'stock-result');button.type='button';
    button.append(elt('strong',item.code),elt('span',item.name+' · '+(item.sector||'業種未確認')));
    button.addEventListener('click',()=>selectStock(item,{focus:true}));
    host.append(button);
  }
  status(matches.length?matches.length+'件の候補を表示。銘柄名・コードを確認して選択してください。':
    '一致する銘柄がありません。正しい証券コードと企業名を確認の上、手動登録できます。');
}
function submitSearch(){
  const query=get('stockQuery').value.trim();
  if(!query){renderResults();get('stockQuery').focus?.();return;}
  const list=allStocks(),exact=lookupStock(query,list);
  const matches=stockSearch(query,list,2);
  const item=exact||(selected&&query===selected.code+' '+selected.name?selected:null)||(matches.length===1?matches[0]:null);
  if(item){selectStock(item,{focus:true});return;}
  renderResults();
  if(matches.length>1)status('候補が複数あります。銘柄名とコードを確認して、鑑定する銘柄を選んでください。');
}
function recentCodes(){
  const rows=readStorage(RECENT_KEY);
  return Array.isArray(rows)?[...new Set(rows.filter(x=>typeof x==='string').map(normalizeStockCode).filter(Boolean))].slice(0,6):[];
}
function renderQuickStocks(){
  const host=get('stockQuickChoices');if(!host)return;
  host.replaceChildren();const list=allStocks();
  const groups=[['お気に入り',favorites()],['最近見た銘柄',recentCodes()],['銘柄を選んですぐ鑑定',['7203','9432','6758','9984','6480']]];
  for(const [label,codes]of groups){
    const items=[...new Set(codes)].map(code=>lookupStock(code,list)).filter(Boolean).slice(0,6);if(!items.length)continue;
    const section=elt('section'),buttons=elt('div',undefined,'stock-quick-list');section.append(elt('h3',label),buttons);
    for(const item of items){
      const button=elt('button');button.type='button';
      button.append(elt('small',item.code),elt('span',item.name));
      button.setAttribute('aria-label',item.code+' '+item.name+'を鑑定');
      if(selected?.code===item.code)button.setAttribute('aria-current','true');
      button.addEventListener('click',()=>selectStock(item,{focus:true}));buttons.append(button);
    }
    host.append(section);
  }
}
function loadReference(code){
  const r=readStorage(REFERENCE_KEY+code);
  get('stockReferenceType').value=r?.referenceType==='established'?'established':'listing';
  get('stockReferenceDate').value=typeof r?.date==='string'?r.date:'';
}
function loadPrice(code){
  const host=get('stockPriceResult');
  host.hidden=true;
  stockOutlook?.clear();
  const stored=readStorage(PRICE_KEY+code);
  if(!Array.isArray(stored?.rows)||stored.rows.length<2){
    get('stockPriceStatus').textContent='この銘柄の価格は未取得です。実際の株価は推測しません。';return;
  }
  try{
    const rows=stored.rows.map(([date,close])=>({date,close}));
    validatePriceRows(rows);
    displayPrices(rows,stored.source||'端末に保存されたCSV',stored.importedAt);
  }catch{get('stockPriceStatus').textContent='保存された価格データが不正のため使用しません。';}
}
function displayPrices(rows,source,importedAt=null){
  const last=rows.at(-1);
  stockOutlook?.setData(selected,rows,source);
  get('stockPriceResult').hidden=false;
  get('stockLastClose').textContent=last.close.toLocaleString('ja-JP',{maximumFractionDigits:4});
  get('stockPriceDate').textContent=formatJapaneseDate(last.date)+' 終値';
  const age=ageOfLastClose(rows);
  get('stockPriceStatus').textContent='実市場データ：'+rows.length+'営業日分 ／ '+source+' ／ 端末取込：'+(importedAt||'不明（旧保存データ）')+' ／ '+(age.stale?'古い終値です。最新CSVを再取込してください。':'日次終値。リアルタイム価格ではありません。')+(globalThis.navigator?.onLine===false?' ／ オフライン：保存済みデータを表示中。':'');
  try{
    const risk=priceRiskAt(rows,get('stockDate').value);
    get('stockPriceWarning').textContent=risk.available?
      risk.label+'：'+risk.reason+'。事前に株価下落を予言したものではありません。':
      '価格警戒は判定保留：'+risk.reason;
  }catch(e){get('stockPriceWarning').textContent='価格警戒は計算できません：'+e.message;}
}
function favorites(){
  const x=readStorage(SAVED_KEY);
  return Array.isArray(x)?x.filter(y=>typeof y==='string').slice(0,100):[];
}
function renderFavorite(){
  if(!selected)return;
  const active=favorites().includes(selected.code),button=get('stockFavorite');
  button.setAttribute('aria-pressed',String(active));
  button.textContent=active?'★ 登録済':'☆ お気に入り';
}
function toggleFavorite(){
  if(!selected)return;
  const fav=favorites(),idx=fav.indexOf(selected.code);
  if(idx>=0)fav.splice(idx,1);
  else if(fav.length<100)fav.unshift(selected.code);
  const saved=writeStorage(SAVED_KEY,fav);renderFavorite();renderQuickStocks();
  if(!saved)status('お気に入りを保存できませんでした。端末の保存設定を確認してください。鑑定はそのまま利用できます。');
}
function selectStock(item,{focus=false}={}){
  const code=normalizeStockCode(item.code);
  if(!code||!item.name)return;
  selected={code,name:item.name,sector:item.sector||'',source:item.source};
  activePeriod=0;
  selectionRevision++;
  get('stockQuery').value=code+' '+item.name;
  get('stockResults').hidden=true;
  get('stockReading').hidden=false;
  get('selectedStockName').textContent=selected.name;
  get('selectedStockCode').textContent=code;
  get('selectedStockSector').textContent=selected.sector;
  get('selectedStockSource').textContent=(selected.source==='user-entered'?
    'ご自身が登録した銘柄情報。市場への上場・銘柄名の正確性は未確認。':
    '銘柄名の参考：'+STOCK_CATALOG_META.source+'（元資料 '+STOCK_CATALOG_META.snapshotDate+' 時点）。現在の上場状況はJPXで確認してください。');
  loadReference(code);loadPrice(code);renderFavorite();
  get('stockForecast').hidden=true;get('stockTarotResult').textContent='';
  get('stockStatus').textContent='鑑定ボタンを押すと、今後90日の象徴を計算します。';
  writeStorage(SELECTED_KEY,code);
  writeStorage(RECENT_KEY,[code,...recentCodes().filter(x=>x!==code)].slice(0,6));
  renderQuickStocks();
  status('選択中：'+code+' '+selected.name);
  renderStock();
  if(focus){
    const target=get('stockForecast').hidden?get('selectedStockName'):get('stockForecastHeading');
    target.focus?.({preventScroll:true});(get('stockForecast').hidden?get('stockReading'):get('stockForecast')).scrollIntoView?.({block:'start',behavior:'instant'});
  }
}
function updateDateLabels(){
  get('stockDateDisplay').textContent=formatJapaneseDate(get('stockDate').value);
  get('stockReferenceDateDisplay').textContent=formatJapaneseDate(get('stockReferenceDate').value);
}
function renderStock(){
  updateDateLabels();
  economicCalendar?.render();
  stockOutlook?.run();
  if(!selected)return;
  try{
    const date=get('stockDate').value,referenceDate=get('stockReferenceDate').value||null;
    const referenceType=get('stockReferenceType').value;
    const reading=readStockSymbolic({stock:selected,asOfDate:date,referenceDate,
      referenceType,astronomy:window.Astronomy});
    const months=get('stockMonths');months.replaceChildren();
    get('stockForecast').hidden=false;
    get('stockBasis').textContent=reading.basis==='company-date'?
      '企業の'+(referenceType==='listing'?'上場日':'設立日')+'を使った星の象徴と、'+
        selected.code+'のコード数秘を区別して表示。株価の騰落ではありません。':
      '今回は'+selected.code+'の数字から読む占い（コード数秘）です。企業の日付は未登録です。';
    get('stockForecastHeading').textContent=selected.name+'の鑑定結果';
    const controls=get('stockPeriodControls');controls?.replaceChildren();
    for(const [periodIndex,period]of reading.periods.entries()){
      const card=elt('article',undefined,'month');card.dataset.mood=period.mood;
      card.id='stockPeriod'+periodIndex;card.dataset.periodLabel=period.label;
      if(controls){const button=elt('button',period.label.replace(/後$/,''));button.type='button';button.setAttribute('aria-label',period.label);button.setAttribute('aria-controls',card.id);button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>showPeriod(periodIndex));controls.append(button);}
      const plain=summarizeStockPeriod(reading,period),translated=plain.translated;
      card.append(elt('small',period.label+' / '+formatJapaneseDate(period.from)+'〜'+formatJapaneseDate(period.to)),
        elt('small',plain.subject,'period-subject'),elt('strong',plain.shortTitle),elt('p',plain.theme,'period-reading'));
      for(const section of plain.sections){
        const block=elt('section',undefined,'period-method');
        const label=section.method==='numerology'?'銘柄コードの数字から読む':section.method==='company-astrology'?'企業の日付と星の動きから読む':section.label;
        block.append(elt('h3',label),elt('p',section.title,'method-reading-status'),elt('p',section.reading));
        for(const highlight of section.astrologyHighlights){
          block.append(elt('h4',(highlight.kind==='counter'?'別の側面：':'今回の焦点：')+highlight.focus),
            elt('p',highlight.text,'method-symbol-reading'),elt('p','資料で確かめる例：'+highlight.scenario,'method-symbol-example'),
            elt('p','考える問い：'+highlight.question,'method-document-question'));
        }
        const more=elt('details',undefined,'method-more');more.append(elt('summary',section.label+'の意味と詳しい調べ方'));
        for(const explanation of section.explanations){more.append(elt('p',explanation.text,'method-symbol-reading'),elt('p',explanation.example,'method-symbol-example'));}
        for(const guide of section.documentGuides){
          block.append(elt('p',(guide.kind==='counter'?'別の側面からの問い：':'調べる問い：')+guide.question,'method-document-question'));
          const how=elt('details',undefined,'method-document-guide'),list=elt('dl');
          how.append(elt('summary','資料と比べ方を見る：'+guide.label),elt('p',guide.framing));
          for(const [label,value]of [['見る資料の例',guide.document],['比べるポイント',guide.compare],['言葉の意味',guide.term],['分からない時',guide.unknown]])list.append(elt('dt',label),elt('dd',value));
          how.append(list);more.append(how);
        }
        if(section.available)block.append(more);
        card.append(block);
      }
      if(plain.example)card.append(elt('h3','この銘柄で確認すること'),elt('p',plain.example,'period-example'),elt('p','読み過ぎないための注意：'+plain.caution,'period-caution'));
      card.append(elt('p',plain.relationship,'period-relationship'),elt('p',plain.limitation,'period-limit'));
      const calculation=elt('details',undefined,'period-calculation');calculation.append(elt('summary','吉凶・計算式・天体の根拠を確認'));
      const number=elt('div','コード数秘 · 基礎数 '+period.codeCycle.coreNumber+' ／ 今期 '+
        period.codeCycle.number+' · '+period.codeCycle.title+' ／ 数秘の見立て：'+period.codeCycle.mood,'period-number');
      const action=elt('p','コード数秘で確認する視点：'+period.codeCycle.focus+
        ' ／ 注意：'+period.codeCycle.caution,'period-focus');
      const codeBasis=elt('small',period.codeCycle.basis,'period-code-basis');
      calculation.append(
        elt('strong',(period.companySpecific?'企業占星術：':'コード数秘：')+(period.astrologySummary?.state==='none'?'判定保留':period.mood)),elt('span',period.message),number,
        action,elt('p',formatDatesInText(period.grounds[0])),codeBasis);
      for(const ground of period.grounds.slice(1))calculation.append(elt('p',formatDatesInText(ground)));
      if(period.astrologySummary)calculation.append(elt('p',period.astrologySummary.text,'period-astrology-basis'));
      if(period.marketContext)calculation.append(elt('p',period.marketContext,'market-context'));
      card.append(calculation);
      const details=elt('details',undefined,'financial-translation');
      details.append(elt('summary','金融鑑定文と確認する一手'),elt('p',translated.summary||translated.text));
      for(const section of translated.sections){
        details.append(elt('h4',section.methodLabel));
        if(!section.available){details.append(elt('p',section.summary),elt('p',section.body),elt('p',section.limitation));continue;}
        details.append(elt('p',section.body),elt('p','確認する一手：'+section.actions.map(c=>c.text).join(' ')),elt('p','確認する条件：'+section.checks.map(c=>c.text).join('、')),elt('p',section.limitation));
      }
      card.append(details);
      months.append(card);
    }
    showPeriod(activePeriod);
    get('stockReferenceExplanation').textContent=reading.referenceNote+
      ' 同じ設立日・上場日を入力すると星の位置も同じになります。数秘による銘柄別の象徴と混同しないでください。 / '+reading.meta.warning;
    get('stockNumerology').textContent=reading.numerology.number;
    get('stockNumerologyText').textContent=reading.numerology.meaning;
    get('stockNumerologyReason').textContent=reading.numerology.formula+'。'+reading.numerology.note;
    get('stockStatus').textContent='鑑定日 '+formatJapaneseDate(date)+'。'+
      (referenceDate?'入力した企業基準日 '+formatJapaneseDate(referenceDate)+' を反映しました。企業星回りと数秘は独立した象徴です。':
        'コードの数秘周期を表示中です。企業固有の占星術を使うには設立日または上場日を入力してください。');
    if(referenceDate)writeStorage(REFERENCE_KEY+selected.code,{date:referenceDate,referenceType});
    else try{localStorage.removeItem(REFERENCE_KEY+selected.code);}catch{}
    const stored=readStorage(PRICE_KEY+selected.code);
    if(stored?.rows?.length>=2)loadPrice(selected.code);
  }catch(e){
    get('stockForecast').hidden=true;
    get('stockStatus').textContent='鑑定できません：'+(e?.message||'日付や天文計算を確認してください。');
  }
}
async function importPriceFile(){
  if(!selected)return;
  const stock={...selected},code=stock.code;
  const input=get('stockCSV'),file=input.files?.[0];
  if(!file)return;
  const token=(priceImports.get(code)||0)+1;priceImports.set(code,token);
  stockOutlook?.clear('終値CSVを読み込んでいます。');
  try{
    if(file.size>3500000)throw new Error('CSVファイルの上限は3.5MBです。');
    const rows=parseMarketCSV(await file.text());
    if(priceImports.get(code)!==token)return;
    // Associate the file with its ORIGINAL selection, even when the person switches stocks while reading.
    const source='手動取込：'+file.name.slice(0,80);
    const importedAt=new Date().toISOString();
    writeStorage(PRICE_KEY+code,{importedAt,rows:rows.slice(-15000).map(r=>[r.date,r.close]),source});
    if(selected?.code===code)displayPrices(rows,source,importedAt);
  }catch(e){
    if(priceImports.get(code)===token&&selected?.code===code){
      get('stockPriceResult').hidden=true;
      get('stockPriceStatus').textContent='終値CSVを読めません：'+e.message;
      stockOutlook?.clear('終値CSVを読み込めないため、方向推定を表示しません。正しい日次終値CSVを選び直してください。');
    }
  }finally{if(priceImports.get(code)===token&&selected?.code===code)input.value='';}
}
function drawTarot(){
  if(!selected)return;
  try{
    const card=drawCards(1)[0],reading=interpret(card,'この銘柄に向き合う視点');
    const financial=translateStockTarotDetails(tarotVerdict('daily',[card]),{subject:{scope:'company',key:selected.code,label:selected.code+' '+selected.name+'を調べる視点'},asOfDate:get('stockDate').value});
    get('stockTarotResult').textContent=reading.card.symbol+' '+reading.card.name+
      '（'+reading.orientation+'）\n'+selected.code+' '+selected.name+' ／ 鑑定日 '+formatJapaneseDate(get('stockDate').value)+'\n'+financial.summary+'\nカードの意味：'+(financial.explanations.length?financial.explanations.map(x=>x.text+'\n'+x.example).join('\n'):reading.meaning)+'\n'+(financial.reading||financial.body)+'\n'+financial.documentGuides.map(guide=>'調べる問い：'+guide.question+'\n見る資料の例：'+guide.document+'\n比べるポイント：'+guide.compare+'\n言葉の意味：'+guide.term+'\n分からない時：'+guide.unknown).join('\n')+'\nカードは独立した無作為抽選で、株価への暗示ではありません。';
  }catch(e){get('stockTarotResult').textContent='カードを引けません：'+e.message;}
}
function saveManual(){
  try{
    const item=makeManualStock(get('stockManualCode').value,get('stockManualName').value);
    const fromCatalog=lookupStock(item.code,catalog);
    if(fromCatalog && fromCatalog.name!==item.name){
      throw new Error('登録済みのコードが別の銘柄名と一致しています。一覧から選択してください。');
    }
    if(fromCatalog){selectStock(fromCatalog,{focus:true});return;}
    const own=userStocks().filter(x=>x.code!==item.code);
    own.push(item);
    writeStorage(USER_KEY,own);
    selectStock(item,{focus:true});
  }catch(e){status('手動登録できません：'+e.message);}
}
function setup(){
  get('stockDate').value=dateToday();
  updateDateLabels();
  let calendarStore;try{calendarStore=localStorage;}catch{}
  economicCalendar=setupEconomicCalendar({document,store:calendarStore});
  setupEconomicValues({document});
  stockOutlook=setupStockPriceOutlook({document});
  get('stockDate').addEventListener('input',updateDateLabels);
  get('stockReferenceDate').addEventListener('input',updateDateLabels);
  get('stockQuery').addEventListener('input',renderResults);
  get('stockQuery').addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
    e.preventDefault?.();submitSearch();
  });
  get('stockSearchRead')?.addEventListener('click',submitSearch);
  get('stockManualSave').addEventListener('click',saveManual);
  get('stockRead').addEventListener('click',renderStock);
  get('stockDate').addEventListener('change',renderStock);
  get('stockReferenceDate').addEventListener('change',renderStock);
  get('stockReferenceType').addEventListener('change',renderStock);
  get('stockCSV').addEventListener('change',importPriceFile);
  get('stockFavorite').addEventListener('click',toggleFavorite);
  get('stockChangeSelection')?.addEventListener('click',changeSelection);
  get('stockEditSettings')?.addEventListener('click',editSettings);
  get('stockTarotDraw').addEventListener('click',drawTarot);
  const prev=readStorage(SELECTED_KEY);
  const q=typeof window!=='undefined'?new URLSearchParams(window.location?.search||'').get('code'):null;
  const preferred=normalizeStockCode(q)||normalizeStockCode(prev);
  if(preferred){
    const found=lookupStock(preferred,allStocks());
    if(found)selectStock(found);
    else get('stockQuery').value=preferred;
  }
  renderQuickStocks();
  const restoreRevision=selectionRevision;
  // No query terms, favorite information, or other personal data are sent to the catalog provider.
  const store=typeof localStorage==='undefined'?null:localStorage;
  void updateStockCatalog({store}).then(result=>{
    catalog=result.items;
    renderQuickStocks();
    if(!selected)renderResults();
    if(!get('stockQuery').value.trim())get('stockSearchStatus').textContent= result.error?
      'オンライン一覧を利用できません。端末内の'+catalog.length+'銘柄で検索できます。':
      '銘柄一覧 '+catalog.length+'件から検索できます。資料基準 '+STOCK_CATALOG_META.snapshotDate+'。';
    if(preferred&&selectionRevision===restoreRevision){
      const match=lookupStock(preferred,allStocks());
      if(match&&(!selected||selected.code!==preferred))selectStock(match);
    }
  }).catch(()=>{if(!selected)status('オンライン銘柄一覧を取得できません。端末内の銘柄は使えます。');});
  if('serviceWorker'in navigator){
    navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
  }
}
if(typeof document!=='undefined')setup();
