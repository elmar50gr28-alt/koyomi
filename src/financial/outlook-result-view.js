import {formatJapaneseDate} from '../shared/japanese-date-display.js';
const signed=n=>(n>0?'+':'')+n.toFixed(2);
export function renderOutlookResult({document,prefix='outlook',title,result}){
 const get=suffix=>document.getElementById(prefix+suffix);
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 get('Result').hidden=false;
 get('Heading').textContent=title+' · '+result.horizon+'取引日先';
 get('Direction').textContent=result.label;get('Reason').textContent=result.reason;
 get('Anchor').textContent='予測基準日：'+formatJapaneseDate(result.asOfDate)+'（終値公表後）。確率は未較正のため表示しません。計算に使った最終終値：'+formatJapaneseDate(result.lastDate)+' ／ '+result.lastClose.toLocaleString('ja-JP')+'。この終値から'+result.horizon+'件先を推定（選択日より後の実データは不使用）。';
 const indicators=get('Indicators');indicators.replaceChildren();
 for(const item of result.indicators){const box=make('div','');box.append(make('small',item.name),make('strong',item.value.toFixed(2)+item.unit));indicators.append(box);}
 const analogs=get('Analogs');analogs.replaceChildren();
 for(const [name,key]of [['上昇','up'],['横ばい','flat'],['下落','down']]){const box=make('div',name);box.append(make('strong',result.analog.counts[key]+' / '+result.analog.neighbors+'局面'));analogs.append(box);}
 analogs.append(make('small','類似局面の内訳です。将来の上昇・下落確率ではありません。'));
 const median=make('div','過去の騰落率の中央値');median.append(make('strong',signed(result.analog.medianReturnPct)+'%'));analogs.append(median);
 const v=result.validation;
 get('Validation').textContent=v.n?'方向一致 '+v.correct+'/'+v.n+'件（'+v.accuracy.toFixed(1)+'%） ／ 単純基準 '+v.baselineCorrect+'/'+v.n+'件（'+v.baselineAccuracy.toFixed(1)+'%）':'過去検証に使える期間が足りません。';
 get('ValidationDetail').textContent='基準は、それぞれの検証時点までで最も多かった上昇・横ばい・下落を予測し続ける方法です。検証区間の重複を避け、比較用データと検証時点の間も空けています。'+(v.n?'検証期間：'+formatJapaneseDate(v.cases[0].date)+'〜'+formatJapaneseDate(v.cases.at(-1).end)+'。':'')+'翌取引日終値で売買した仮定、往復20bp控除後の平均損益 '+(v.meanNetReturnPct??0).toFixed(2)+'%。指数の仮想売買で、配当・借株料・税は含みません。過去の方向一致率は将来確率ではありません。';
 const cases=get('Cases');cases.replaceChildren();
 const labels={up:'上昇',down:'下落',flat:'横ばい'};
 for(const item of v.cases)cases.append(make('li',formatJapaneseDate(item.date)+' → '+formatJapaneseDate(item.end)+' ／ 推定 '+labels[item.predicted]+'・実際 '+labels[item.actual]+' ／ 比較データの結果確認期限 '+item.trainEnd));
}
