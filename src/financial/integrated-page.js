(function(root){
  'use strict';
  const FOCUSES=Object.freeze({income:'収入・貯蓄・固定費',purchase:'大きな買い物・契約'});
  function withInputs({document,getDate,setDate,calculate},focus,date){
    if(!Object.hasOwn(FOCUSES,focus))throw new Error('財運のテーマを選んでください。');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('鑑定日を確認してください。');
    const parsed=new Date(date+'T12:00:00');
    if(!Number.isFinite(parsed.getTime())||localDate(parsed)!==date)throw new Error('鑑定日を確認してください。');
    const values={theme:'money',qFocus:focus,question:'',memo:'',consultation:'',qMethodPriority:'shichu'};
    const fields=Object.keys(values).map(id=>document.getElementById(id)).filter(Boolean),previous=fields.map(el=>el.value),previousDate=getDate();
    try{fields.forEach(el=>el.value=values[el.id]);setDate(parsed);return calculate();}
    finally{fields.forEach((el,i)=>el.value=previous[i]);setDate(previousDate);}
  }
  function localDate(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
  function directVerdict(judgment,focus){
    if (judgment.scoreAvailable===false || judgment.status==='insufficient') return {
      label:'保留',title:'今回は、お金のテーマをまとめる材料が足りません。',
      reason:'計算できた占術が不足しています。',action:'プロフィールの生年月日など、未入力の項目を確認してください。',example:'入力できない項目は不明のままにし、計算できた占術の説明を個別に読みます。',check:'生年月日と鑑定日が正しいかを確認します。出生時刻は、わからない場合に推測で埋める必要はありません。'
    };
    const mode=['forward','test','protect'].includes(judgment.state)?judgment.state:
      (judgment.score>=72?'forward':judgment.score<42?'protect':'test');
    const phrases={
      income:{
        forward:['吉','金運は吉。お金の計画を具体化するテーマです。','増やしたい貯蓄の目的と、使う時期を書き出します。','たとえば、旅行や家電の買い替えに向けて、必要な金額と今ある貯蓄の差を確かめます。','毎月の手取りから、生活費と決まった支払いを引いた残りを確認します。'],
        test:['半吉半凶','金運は半吉半凶。収支を整理するテーマです。','毎月の支払いを一つ選び、使い方と料金を確かめます。','たとえば、動画サービスの利用回数と月額料金を並べ、続ける理由があるかを考えます。','月額だけでなく年間の支払額、更新日、解約条件も確認します。'],
        protect:['凶','金運は凶。負担を点検するテーマです。','今月と来月の支払予定を書き出します。','たとえば、カードの引き落とし、家賃、年払いの費用が同じ時期に重ならないかを調べます。','支払日と金額を、請求書や利用明細で確認します。凶は損失が起こる予告ではありません。']
      },
      purchase:{
        forward:['吉','買い物運は吉。希望と条件を具体化するテーマです。','必要な機能と予算の上限を、候補を見る前に書きます。','たとえば、家電なら本体価格に加えて設置費用や保証の条件を同じ表に並べます。','支払総額、納期、返品条件を確認します。吉だけで購入の可否は決めません。'],
        test:['半吉半凶','買い物運は半吉半凶。条件を比べるテーマです。','候補を二つ選び、同じ項目で比較します。','たとえば、携帯電話の契約なら初回の割引価格と、割引が終わった後の料金を分けます。','利用予定期間の総額、更新条件、追加料金を確認します。'],
        protect:['凶','買い物運は凶。負担や不明点を確かめるテーマです。','契約書や見積書で、説明がわからない項目を一つ確認します。','たとえば、途中でやめた場合の費用や、修理・交換を頼める範囲を販売元に確かめます。','必要性、支払える金額、解約条件を実際の資料で判断します。凶だけで契約を見送る必要はありません。']
      }
    };
    const [label,title,action,example,check]=phrases[focus]?.[mode]||phrases.income.test;
    const disagree=judgment.contradiction?'占術ごとの読みは分かれています。一つの結論に強く寄せず、それぞれの根拠も確認してください。':'';
    const reason=disagree+'「'+label+'」は、計算できた占術をアプリ独自の基準でまとめた象徴的な目安です。実際の収入・支出を調べた結果や、利益が出る確率ではありません。';
    return {label,title,reason,example,check,action:'今日の一手：'+action};
  }
  function createReading({legacy,methods,judgment,profile},bazi,focus,date){
    if(!legacy||!profile||!judgment)throw new Error('鑑定に必要なデータを取得できませんでした。');
    const structured=bazi.calculateBazi(profile,profile.baziSettings||root.KOYOMI_BAZI_SETTINGS?.()||{},{referenceDate:new Date(date+'T12:00:00')});
    const finance=bazi.buildBaziReading(structured,{locale:'ja'}).sections.finance;
    if(!finance)throw new Error('四柱推命の財運を取得できませんでした。');
    const views=methods.filter(method=>method.key!=='shichu').map(method=>{
      const available=method.available!==false&&method.conf?.available!==false;
      if(!available)return {label:method.label,available:false,text:'入力・計算条件が不足しているため、今回は判定を保留します。',evidence:method.factors||[]};
      const key=method.key;
      const adapted=root.KOYOMI_PERSONA_ADAPTER.applyDivination(legacy.divinations[key]||'',{
        methodId:key,system:method.label,domain:focus,date,score:method.score,confidence:method.conf?.score,
        evidence:method.factors,profileId:profile.personId||profile.id||profile.displayName,
        symbols:key==='tarot'?legacy.tarot:key==='runes'?legacy.runes:undefined,
        transitAssets:key==='astrology'&&legacy.astro?{transits:legacy.astro.transits}:undefined,
        level:'beginner',mode:'sister',generatedAction:true
      });
      return {label:method.label,available:true,text:adapted.text,evidence:method.factors||[]};
    });
    return {name:profile.displayName||'本人',date,focusLabel:FOCUSES[focus],judgment,finance,views,timeUnknown:!profile.birthData?.time||profile.birthData?.timeUnknown};
  }
  function mount({document,prepare,calculate,loadBazi=()=>import('../bazi/index.js')}){
    const form=document.getElementById('financialReadingForm');if(!form||form.dataset.bound)return;
    form.dataset.bound='1';
    const get=id=>document.getElementById(id),output=get('financialReadingResult'),status=get('financialReadingStatus'),button=get('financialReadingSubmit');
    get('financialReadingDate').value=localDate(new Date());
    const clear=()=>{output.hidden=true;output.replaceChildren();status.textContent='';};
    form.addEventListener('input',clear);
    function element(tag,text,className){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(className)node.className=className;return node;}
    function block(title,text){const section=element('section',null,'financial-block');section.append(element('h3',title),element('p',text));return section;}
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(button.disabled)return;
      clear();button.disabled=true;button.textContent='財運を鑑定中…';
      const focus=get('financialReadingFocus').value,date=get('financialReadingDate').value;
      try{
        const ready=await prepare();
        if(!ready){status.textContent='先に本人プロフィールを登録してください。登録後、このページで鑑定できます。';return;}
        const bazi=await loadBazi();
        const pack=calculate(focus,date),reading=createReading(pack,bazi,focus,date);
        if(focus!==get('financialReadingFocus').value||date!==get('financialReadingDate').value)return;
        output.append(element('h2',reading.name+'さんの財運'),element('p',date+' ／ '+reading.focusLabel,'financial-meta'));
        const j=reading.judgment,verdict=directVerdict(j,focus);
        const verdictBox=element('section',null,'financial-verdict');
        verdictBox.append(element('span','占術上の判定：'+verdict.label,'financial-verdict-label'),
          element('h3',verdict.title),element('p',verdict.action,'financial-verdict-action'),
          element('p',verdict.reason,'financial-meta'));
        output.append(verdictBox);
        output.append(block('身近な例にすると',verdict.example),block('実際に確認すること',verdict.check));
        const summary=j.scoreAvailable===false?'判定保留：利用できる計算結果がありません。':root.KOYOMI_MEANING_EVIDENCE.translate(j).join('\n');
        output.append(block('詳しい鑑定',summary));
        const finance=reading.finance;
        output.append(block('四柱推命から見る財運',[finance.beginnerSummary,finance.action,finance.caution].filter(Boolean).join('\n\n')));
        if(reading.timeUnknown)output.append(element('p','出生時刻が不明のため、四柱推命・西洋占星術の一部は限定した条件で読んでいます。','financial-meta'));
        for(const view of reading.views){const details=element('details');details.append(element('summary',view.label+(view.available?'':'（判定保留）')),element('p',view.text));if(view.evidence.length)details.append(element('p','根拠：'+view.evidence.join(' ／ '),'financial-meta'));output.append(details);}
        if(j.withheldSystems?.length)output.append(element('p','総合判定から除外：'+j.withheldSystems.join('・'),'financial-meta'));
        output.hidden=false;status.textContent='財運の鑑定ができました。';
      }catch(error){clear();status.textContent=error.message||'鑑定できませんでした。時間をおいてもう一度お試しください。';}
      finally{button.disabled=false;button.textContent='財運を総合鑑定する';}
    });
  }
  root.KOYOMI_FINANCIAL_PAGE=Object.freeze({FOCUSES,withInputs,createReading,directVerdict,mount});
})(typeof window==='undefined'?globalThis:window);
