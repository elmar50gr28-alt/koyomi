(function(root,factory){root.KOYOMI_METHOD_READING_OVERVIEW=factory();if(root.document)root.KOYOMI_METHOD_READING_OVERVIEW.setup(root.document,root)})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const METHODS=Object.freeze({
  shichu:['四柱推命','命式の性質と、長期・年・選択日の流れを読む'],
  sukuyo:['宿曜占星術','本命宿と選択日の関係を読む。人同士の相性とは別'],
  kyusei:['九星気学','出生年の星と選択日の星から、動き方や環境を読む'],
  astrology:['西洋占星術','生まれた時の星と現在の星の関係を読む'],
  tarot:['タロット','引いたカードの意味を、展開位置と正逆に沿って読む'],
  runes:['ルーン','引いた象徴を、置かれた位置の役割に沿って読む'],
  name:['姓名判断','名前の画数から算出した分類と意味を読む'],
  numerology:['数秘術','生年月日から求めた数と、今年のテーマを読む'],
  kabbalah:['カバラ・ゲマトリア','生年月日とローマ字名の数を比べる、本アプリの象徴解釈'],
  rokusei:['六星占術系','本アプリ独自の参考周期を読む。公式判定とは別'],
  timing:['暦・時期','長期の方針と、年・選択日の流れを分けて読む']
 });
 function sections(text){const result=[];for(const match of String(text||'').matchAll(/【([^】]+)】\s*([\s\S]*?)(?=【[^】]+】|$)/g))result.push({heading:match[1],text:match[2].trim()});return result;}
 function excerpt(text,max=180){const value=String(text||'').trim(),chars=Array.from(value);if(chars.length<=max)return value;const cut=chars.slice(0,max).join(''),end=Math.max(cut.lastIndexOf('。'),cut.lastIndexOf('\n'));return (end>max/2?cut.slice(0,end+1):cut)+'…';}
 function targetText(method,target){
  // The asynchronous precision renderer uses structured HTML instead of the
  // narrative's text headings. Read its current cards, never an earlier result.
  if(method==='shichu'&&target?.querySelector?.('.koyomi-bazi-guidance-card.conclusion')){
   const field=key=>{const node=target.querySelector('.koyomi-bazi-guidance-card.'+key);return node?node.textContent.replace(node.querySelector('b')?.textContent||'','').trim():'';};
   return '【総合結論】\n'+[field('conclusion'),field('evidence')].filter(Boolean).join('\n\n')+'\n【今日の一歩】\n'+field('action')+'\n【気をつけたいこと】\n'+field('caution');
  }
  return target?.textContent||'';
 }
 function describe(method,text,{stale=false,hasReading=true}={}){
  const spec=METHODS[method];if(!spec)return null;
  const base={method,label:spec[0],purpose:spec[1],meaning:'',action:'',caution:''},source=String(text||'').trim();
  if(stale)return {...base,status:'stale',preview:'人物・日付・条件が変わっています。再鑑定すると、この占術の解釈を表示します。'};
  if(!hasReading||!source||/^(本鑑定後|まだ鑑定|入力後|鑑定中)/.test(source))return {...base,status:'pending',preview:'人物と日付を選び、「鑑定開始」でこの占術の文章を作成します。'};
  const parts=sections(source),first=parts[0];
  if(first?.heading==='判定保留')return {...base,status:'withheld',preview:excerpt(first.text),meaning:first.text};
  const reason=parts.find(p=>p.heading==='この占術から読み取れること')||parts.find(p=>p.heading==='読みの根拠')||parts.find(p=>p.heading==='総合結論');
  const action=parts.find(p=>['今日の一歩','今できること','今日どう行動するか','行動指針'].includes(p.heading));
  const caution=parts.find(p=>['気をつけたいこと','控えること','止める条件','注意点'].includes(p.heading));
  if(!reason?.text)return {...base,status:'limited',preview:'この条件では短い解釈を表示できません。鑑定本文で入力条件・注意点を確認してください。'};
  const meaning=reason.text.split('\n').filter(line=>!/^(確度|Confidence|出典ID|流派ID)[：:]/.test(line)).join('\n').trim();
  if(!/[。！？]/.test(meaning))return {...base,status:'limited',preview:'算出値はありますが、意味を説明する文章が不足しています。鑑定本文で確認してください。'};
  return {...base,status:'ready',meaning,preview:excerpt(meaning),action:action?.text||'',caution:caution?.text||''};
 }
 function setup(doc,win){
  const index=doc.querySelector('.reading-index');if(!index)return null;
  const anchors=[...index.querySelectorAll('a[href^="#reading-"]')],panels=new Map();
  function sync(){
   const api=win.KOYOMI_APP_NAVIGATION,context=api?.context?.()||{},hasReading=Boolean(api?.hasReading?.());
   for(const anchor of anchors){
    const method=anchor.getAttribute('href').replace('#reading-',''),target=doc.getElementById(method+'Reading'),panel=doc.getElementById('reading-'+method);
    const view=describe(method,targetText(method,target),{hasReading,stale:Boolean(context.stale)});if(!view)continue;
    const make=(tag,text,cls)=>{const node=doc.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;};
    anchor.classList.add('method-overview-card');anchor.dataset.readingStatus=view.status;
    anchor.replaceChildren(make('strong',view.label),make('small',view.purpose),make('span',view.preview,'method-overview-preview'),make('span',view.status==='ready'?'鑑定文・一手・注意点を読む ›':view.status==='withheld'?'不足している条件を見る ›':view.status==='limited'?'鑑定本文を確認する ›':'入力条件を確認する ›','method-overview-link'));
    let intro=panels.get(method);
    if(view.status!=='ready'&&view.status!=='withheld'){if(intro)intro.hidden=true;continue;}
    if(!intro&&panel){intro=make('section','','method-reading-intro');intro.setAttribute('aria-label',view.label+'の解釈');panel.insertBefore(intro,panel.children[1]||null);panels.set(method,intro);}
    if(intro){intro.hidden=false;intro.replaceChildren(make('h3',view.status==='withheld'?'この占術は判定保留です':'この占術から読み取れること'),make('p',view.meaning));
     if(view.action)intro.append(make('h4','具体的な一手'),make('p',view.action));
     if(view.caution)intro.append(make('h4','注意すること'),make('p',view.caution));
    }
   }
  }
  const observer=win.MutationObserver?new win.MutationObserver(sync):null;
  for(const method of Object.keys(METHODS)){const target=doc.getElementById(method+'Reading');if(target)observer?.observe(target,{childList:true,subtree:true,characterData:true});}
  for(const event of ['koyomi:app-ready','koyomi:reading-context','koyomi:page-change'])win.addEventListener?.(event,sync);
  doc.addEventListener?.('input',sync);doc.addEventListener?.('change',sync);sync();
  return {sync,disconnect:()=>observer?.disconnect()};
 }
 return Object.freeze({METHODS,sections,describe,targetText,setup});
});
