import {translateSkyFinancialReading} from './financial-interpretation-adapters.js';
import {explainFinancialSky} from './astrology-explanation.js';
import {financialInstant,financialDateKey,shiftFinancialDay,FINANCIAL_TIME_ZONES} from './financial-time.js';
import {readFinancialSky, readFinancialWindow} from './astrology-core.js';
import {forecastMarketDirection} from './market-direction.js';

let latestSkyDays=[];

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function byId(id) { return document.getElementById(id); }
function chartTime(){
 return {time:byId('astroTime')?.value??'12:00',timeZone:byId('astroTimeZone')?.value??'Asia/Tokyo'};
}
function fromInput(value){const {time,timeZone}=chartTime();return financialInstant(value,time,timeZone);}
function fillAspects(aspects) {
  const list = byId('astroAspects');
  list.replaceChildren();
  if (!aspects.length) {
    list.append(el('p','主要なアスペクトは本日の判定範囲では見つかりませんでした。','empty'));
    return;
  }
  aspects.forEach(item => {
    const box = el('article',undefined,'aspect');
    box.append(
      el('strong',item.label + ' · ' + item.aspect),
      el('span',item.meaning + '。'),
      el('small','象徴：'+item.topic+' ／ 角度のずれ '+item.orb.toFixed(3)+'°')
    );
    list.append(box);
  });
}
function renderMarketDirection() {
  if (!latestSkyDays.length) return;
  const market=byId('marketInstrument').value||'nikkei';
  const horizon=Number(byId('marketHorizon').value)||7;
  const result=forecastMarketDirection(latestSkyDays,market,horizon);
  byId('marketDirection').textContent=result.label;
  byId('marketDirection').dataset.direction=result.direction;
  byId('marketHeadline').textContent=result.headline;
  byId('marketSummary').textContent=result.summary;
  byId('marketPeriod').textContent=result.marketLabel+' ／ '+result.periodStart+' ～ '+result.periodEnd+'（暦日'+result.observedDays+'日） ／ 起点時刻：'+latestSkyDays[0].calculatedAt;
  byId('marketEvidence').textContent=result.reason;
  byId('marketCounter').textContent=result.counterEvidence;
  const list=byId('marketDaily');
  list.replaceChildren();
  result.daily.forEach(day=>{
    const row=el('div',undefined,'market-day');
    row.dataset.direction=day.direction;
    row.append(el('strong',day.date.slice(5).replace('-','/')),el('span',day.label));
    list.append(row);
  });
}
function drawCurve(days) {
  const host=byId('astroCurve');
  host.replaceChildren();
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 600 175');
  svg.setAttribute('aria-hidden','true');
  const x=index=>32+index*536/Math.max(days.length-1,1);
  const y=mode=>mode==='good'?38:mode==='caution'?131:84;
  const shape=(tag,attributes,text)=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attributes)) node.setAttribute(key,String(value));
    if(text!==undefined)node.textContent=text;
    svg.append(node);return node;
  };
  [['good','吉'],['mixed','平'],['caution','凶']].forEach(([mode,label])=>{
    const yy=y(mode);
    shape('line',{x1:30,y1:yy,x2:572,y2:yy,stroke:'#45566a','stroke-width':1});
    shape('text',{x:7,y:yy+4,fill:'#d2d9db','font-size':12},label);
  });
  shape('polyline',{points:days.map((day,index)=>x(index)+','+y(day.verdict.mode)).join(' '),
    fill:'none',stroke:'#f0ce86','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'});
  days.forEach((day,index)=>{
    shape('circle',{cx:x(index),cy:y(day.verdict.mode),r:3.5,fill:'#f8deab'});
  });
  shape('text',{x:31,y:164,fill:'#d5dade','font-size':12},days[0].date.slice(5));
  shape('text',{x:563,y:164,'text-anchor':'end',fill:'#d5dade','font-size':12},days.at(-1).date.slice(5));
  host.append(svg);
  host.setAttribute('aria-label','経済運の占星術上の吉凶：'+days.map(day=>day.date+' '+(day.verdict.factors.length?day.verdict.label:'保留')).join('、'));
}
function fillWindow(days) {
  drawCurve(days);
  const list=byId('astroWindow');
  list.replaceChildren();
  days.forEach(day=>{
    const row=el('div',undefined,'day');
    row.append(el('strong',day.date.slice(5).replace('-','/')),
      el('span',day.verdict.factors.length?day.verdict.headline:'採点対象の天体関係なし'),el('em','占術上：'+(day.verdict.factors.length?day.verdict.label:'保留')));
    list.append(row);
  });
}
function fillExplanation(sky){
  const explanation=explainFinancialSky(sky);
  for(const [id,rows]of [['astroGlossary',explanation.glossary],['astroMethod',explanation.method]]){
    const host=byId(id);host.replaceChildren();
    for(const [term,meaning]of rows){const row=el('div');row.append(el('dt',term),el('dd',meaning));host.append(row);}
  }
  byId('astroScoreBreakdown').textContent=explanation.breakdown;
  byId('astroFactorList').replaceChildren(...explanation.evidence.map(text=>el('li',text)));
  return explanation;
}
function renderDate() {
  const status=byId('astroStatus');
  try {
    const day=fromInput(byId('astroDate').value);
    const astronomy=window.Astronomy;
    const settings=chartTime();
    const result=readFinancialSky(day,astronomy,settings);
    const days=readFinancialWindow(day,astronomy,14,settings);
    latestSkyDays=days;
    renderMarketDirection();
    byId('marketForecast').hidden=false;
    const explanation=fillExplanation(result);
    byId('astroVerdict').textContent=result.verdict.factors.length?result.verdict.label:'判定保留';
    byId('astroVerdict').dataset.mode=result.verdict.mode;
    byId('astroHeadline').textContent=result.verdict.factors.length?result.headline:'経済運は判定保留。採点する材料がありません。';
    const financial=translateSkyFinancialReading(result,{period:{from:result.date,to:result.date}});
    const overview=byId('astroEconomicOverview');
    if(overview){
      overview.replaceChildren();
      if(financial.economicSynthesis){
        const synthesis=financial.economicSynthesis,section=el('section',undefined,'economic-synthesis');
        section.append(el('h3','経済運・相場運の総合鑑定'),el('p',synthesis.headline,'astro-action'));
        for(const paragraph of synthesis.paragraphs)section.append(el('h4',paragraph.title),el('p',paragraph.text));
        section.append(el('p',synthesis.limitation,'small'));overview.append(section);
      }
      overview.append(el('h3','経済運と相場心理を、3つの視点で読む'),el('p','対象は選択日の計算時点です。3つの視点は同じ天体配置を別の面から読むもので、独立した予測や成功率ではありません。','small'));
      for(const lens of financial.economicOverview||[]){
        const article=el('article',undefined,'economic-lens');
        article.append(el('h4',lens.title));
        if(lens.plain)article.append(el('p',lens.plain,'astro-action'));
        if(!lens.available)article.append(el('p',lens.reading));
        for(const [label,sources]of [['支えの配置をやさしく読む',lens.support],['注意の配置をやさしく読む',lens.caution]]){
          if(!sources.length)continue;
          article.append(el('h5',label),el('p',sources[0].text,'small'),el('p',sources[0].reading));
        }
        if(lens.story){
          const steps=el('ol');for(const step of lens.steps)steps.append(el('li',step));
          article.append(el('p',lens.story),el('h5','確認する順番'),steps,el('h5','確かめた後、どう受け止める？'),el('p',lens.followup),el('p','言葉の意味：'+lens.words,'small'));
        }
        if(lens.example){
          const details=el('details',undefined,'astro-explanation');
          details.append(el('summary','ほかの根拠と、公表資料の詳しい見方'),el('p',lens.reading),el('p',lens.example));
          for(const source of [...lens.support.slice(1),...lens.caution.slice(1)])details.append(el('p',source.text,'small'),el('p',source.reading));
          article.append(el('p','考える問い：'+lens.question,'astro-action'),details);
        }
        overview.append(article);
      }
      if(!financial.available)overview.append(el('p','計算根拠が不足しているため、詳しい総合鑑定を保留します。'));
      overview.append(el('p','星の読みは実際の景気や相場心理を測定した結果ではありません。上昇・下落や利益の予測は、実価格による分析と区別して確認してください。','small'));
    }
    byId('astroSummary').textContent=explanation.reading;
    byId('astroInterpretation').textContent='お金や経済の場面で読むと：'+(financial.reading||financial.body);
    byId('astroTranslation').textContent=financial.body;
    byId('astroAction').textContent='今日の確認：'+(financial.actions.length?financial.actions.map(c=>c.text).join(' '):'入力と計算の根拠を確認してください。')+' たとえば、資料の数字を比べる場合は、同じ期間・同じ単位か、発表日がいつかを確かめます。この星の読みから、実際の景気や株価の動きを断定することはできません。';
    byId('astroReason').textContent=financial.reason+(financial.checks.length?' ／ 確認する条件：'+financial.checks.map(c=>c.text).join('、'):'')+' ／ '+result.verdict.reason;
    byId('astroPhase').textContent=result.phase.label;
    byId('astroPhaseTheme').textContent='象徴：'+result.phase.theme+' ／ 太陽と月の黄経差 '+Math.round(result.phase.angle)+'°';
    byId('astroRetrogrades').textContent=result.retrogrades.length
      ? result.retrogrades.map(item=>item.label+'（'+item.theme+'）').join('、')
      : 'この日に逆行と計算された主要惑星はありません。';
    fillAspects(result.aspects);
    fillWindow(days);
    const stationary=result.motions.filter(item=>item.motion==='stationary');
    if(stationary.length)byId('astroRetrogrades').textContent+=' ／ 留付近：'+stationary.map(x=>x.label).join('・')+'（数値上の低速判定）';
    status.textContent=result.date+'の天文計算結果。計算時刻：'+settings.time+' '+FINANCIAL_TIME_ZONES[settings.timeZone].label+'（'+result.calculatedAt+'）'+'。地心・トロピカル方式。吉凶の配点はこよみ独自です。';
    byId('astroResult').hidden=false;
  } catch (error) {
    latestSkyDays=[];
    status.textContent='表示できません：'+(error?.message||'日付と計算環境を確認してください。');
    byId('marketForecast').hidden=true;
    byId('astroResult').hidden=true;
    byId('astroAspects').replaceChildren();
    byId('astroWindow').replaceChildren();
    byId('astroCurve').replaceChildren();
  }
}
function updateDate(offset) {
  try{
    const key=shiftFinancialDay(byId('astroDate').value,offset);
    if (key<'1900-01-01'||key>'2099-12-31')return;
    byId('astroDate').value=key;
    renderDate();
  }catch(error){byId('astroStatus').textContent=error.message;}
}
function setup() {
  const tabs=[...document.querySelectorAll('[data-panel]')];
  tabs.forEach(tab=>tab.addEventListener('click',()=>{
    const chosen=tab.dataset.panel;
    tabs.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.panel===chosen)));
    byId('worldPanel').hidden=chosen!=='world';
    byId('personalPanel').hidden=chosen!=='personal';
  }));
  byId('astroDate').value=financialDateKey(new Date(),chartTime().timeZone);
  byId('astroDate').addEventListener('change',renderDate);
  byId('astroTime')?.addEventListener('change',renderDate);
  byId('astroTimeZone')?.addEventListener('change',renderDate);
  byId('marketInstrument').addEventListener('change',renderMarketDirection);
  byId('marketHorizon').addEventListener('change',renderMarketDirection);
  byId('astroPrev').addEventListener('click',()=>updateDate(-1));
  byId('astroNext').addEventListener('click',()=>updateDate(1));
  byId('astroToday').addEventListener('click',()=>{
    byId('astroDate').value=financialDateKey(new Date(),chartTime().timeZone);renderDate();
  });
  renderDate();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
  }
}
if (typeof document !== 'undefined') setup();
