import {ASPECT_DEFINITIONS,FINANCIAL_ECONOMY_RULES,BODY_LABELS} from './astrology-core.js';
import {FINANCIAL_TIME_ZONES} from './financial-time.js';
export const ASTROLOGY_GLOSSARY=Object.freeze([
 ['アスペクト','二つの天体の位置を、地球から見た角度で比べた関係です。'],
 ['オーブ','採用する角度から、どれだけずれているかを表す度数です。小さいほど角度が近く、的中率を表す数値ではありません。'],
 ['逆行','地球から見た天体の位置が、通常とは逆向きに動くことです。惑星そのものが逆走する意味ではありません。'],
 ['トロピカル','春分点を起点に黄道を12等分する方式です。実際の星座の境界をそのまま使う方式とは区別します。'],
 ['地心','地球を基準に天体の位置を見ることです。この市場共通の鑑定では個人の出生場所やハウスを使いません。']
].map(Object.freeze));
// Presentation only: use the actual contributions, never fit another score.
export function explainFinancialSky(sky){
 const verdict=sky?.verdict,factors=verdict?.factors,rules=FINANCIAL_ECONOMY_RULES;
 if(!Array.isArray(factors)||factors.some(f=>!Number.isFinite(f.strength)||![-1,1].includes(f.direction)))throw new Error('説明に必要な計算根拠を確認できません。');
 const support=factors.filter(f=>f.direction>0).reduce((s,f)=>s+f.strength,0),caution=factors.filter(f=>f.direction<0).reduce((s,f)=>s+f.strength,0);
 if(verdict.score!==support-caution)throw new Error('説明と元の採点が一致しません。');
 const reading=!factors.length?'採点対象の天体関係がなく、吉凶の判断は保留です。':verdict.mode==='good'?'支えになる象徴が優勢です。計画を進める条件を確かめる視点として読みます。':verdict.mode==='caution'?'注意する象徴が優勢です。負担や前提を点検する視点として読みます。':support&&caution?'支えと注意の象徴が併存しています。それぞれの条件を分けて確認します。':'象徴はありますが、吉凶を強くまとめる基準に届いていません。';
 const expectedMode=verdict.score>=rules.threshold?'good':verdict.score<=-rules.threshold?'caution':'mixed';
 if(verdict.mode!==expectedMode)throw new Error('説明と元の判定が一致しません。');
 const method=[
  ['対象','市場に共通する天体の象徴。個別銘柄・個人の出生図は使いません。'],
  ['基準日・時間帯',sky.date+' ／ '+(FINANCIAL_TIME_ZONES[sky.calendarTimeZone]?.label||'時間帯未指定')],
  ['天体配置の基準時刻',sky.calculatedAt||'時刻未指定'],
  ['天体計算','Astronomy Engine ／ '+(sky.meta?.ephemerisId||'版未指定')+'。地心・トロピカル、日付黄道座標の視位置。'],
  ['解釈方式','こよみ独自の金融象徴ルール。特定の古典流派や実証済みの金融予測モデルを再現したものではありません。'],
  ['採点対象',rules.financeBodies.map(b=>BODY_LABELS[b]).join('・')+'のいずれかを含む天体関係。水星・金星の逆行も注意に加点します。'],
  ['角度と配点','トライン・セクスタイルは支持、スクエア・オポジションは注意。合は金星と木星を支持、土星と火星／天王星を注意とし、ほかの合は採点しません。'],
  ['角度の許容範囲',ASPECT_DEFINITIONS.map(a=>a.label+' '+a.degrees+'°±'+a.orb+'°').join(' ／ ')],
  ['重み','採用角度からのずれが'+rules.tightOrb+'°以内は'+rules.tightPoints+'点、それ以外は'+rules.ordinaryPoints+'点。水星・金星の逆行は各1点の注意。丸め前の値で判定します。'],
  ['吉凶の基準','支持点－注意点が'+rules.threshold+'点以上は吉、－'+rules.threshold+'点以下は凶、それ以外は平。対象要因なしは判断保留。月相は参考情報で配点しません。'],
  ['規則の識別子',sky.meta?.ruleId||rules.id]
 ];
 const breakdown='支持'+support+'点－注意'+caution+'点＝差引'+verdict.score+'点。これは象徴の配点であり、確率や価格変化率ではありません。';
 const evidence=factors.map(f=>f.explanation+' ／ '+(f.kind==='aspect'?'オーブ '+f.orb.toFixed(3)+'° ／ ':'')+(f.direction>0?'支持 ＋':'注意 －')+f.strength+'点');
 return {reading,method,breakdown,evidence:evidence.length?evidence:['採点対象の要因なし。平穏や値動きのなさを予測する意味ではありません。'],glossary:ASTROLOGY_GLOSSARY};
}
