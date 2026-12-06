// Explicit KOYOMI financial reinterpretation rules, not market forecasting laws.
const theme=(label,support,caution,neutral,action,checks)=>Object.freeze({label,support,caution,neutral,action,checks:Object.freeze(checks)});
export const FINANCIAL_THEMES=Object.freeze({
 information:theme('情報の確認','説明資料を比較し、判断材料を集める','不確かな情報や説明の食い違い','事実と見通しの区別','公表日・情報源・数値の前提を照合する',['公表日と情報源','確定値と見通しの区別']),
 agreement:theme('契約と合意','関係者の条件をすり合わせる','曖昧な約束や責任分担','合意する条件と未確定の条件','総額・期限・解約条件を一緒に確認する',['契約の総額と期限','解約費用と責任範囲']),
 growth:theme('拡張計画','計画の広げ方と必要な資源を検討する','拡大に伴う支出や楽観的な見積り','計画の規模と利用できる資源','必要費用・期間・資金が戻る時期を整理する',['追加費用と継続費用','計画と資金の対応']),
 budget:theme('支出と管理','支出の目的と配分を整える','管理の硬直化や支出の偏り','使うお金と確保するお金の配分','固定費と任意の支出を分けて一覧にする',['固定費の内訳','支出の目的と上限']),
 cashflow:theme('資金繰り','利用できる資金と支払時期を整理する','支払時期の集中や資金の余裕','入金と支払の時間差','入金予定と支払予定を同じ日付の表で確認する',['入金と支払の予定日','必要な資金の確保']),
 execution:theme('実行と手順','段取りを決めて取り組む','急ぎ過ぎや手順の省略','実行する順番と確認の手順','実行前の確認項目と担当を決める',['実行条件と手順','費用と担当の確認']),
 change:theme('変化への備え','変わる条件を調べ直す','想定外の変更や一つの前提への依存','変える条件と維持する条件','前提が変わった場合の代替案を一つ用意する',['前提条件の変更','代替案の有無']),
 structure:theme('収益と費用の構造','仕組みを長く保てるか検討する','偏った依存や構造的な負担','収入源と費用の関係','収入源・固定的な負担・依存先を分けて確認する',['収入源と費用構造','一つの相手や条件への依存']),
 review:theme('見直しと検証','これまでの結果を次の判断に生かす','古い前提や未検証の期待','継続する理由と見直す理由','以前の見積りと確認できた結果を比較する',['以前の見積りとの差','未確認の前提']),
 balance:theme('配分と均衡','複数の必要性を調整する','利害の衝突や一方への偏り','目的ごとの優先順位と配分','目的・期限・使える資源を並べて配分を見直す',['目的ごとの期限','配分の偏り']),
 capacity:theme('負担と余力','継続できる仕事量と費用に整える','抱え過ぎた作業や資金負担','引き受ける範囲と使える余力','増える負担と減らせる負担を分けて整理する',['継続して担える範囲','人手と費用の余力']),
 cooperation:theme('協力と共有','関係者と目標や条件を共有する','気持ちだけで決めた負担の分担','相手の期待と自分の条件','費用負担・役割・確認の時期を話し合う',['費用と役割の分担','双方が確認した条件']),
 outcome:theme('成果と区切り','確認できた成果と残る課題を整理する','一時的な結果を恒久的とみなすこと','完了したことと続けること','確認できた結果を記録し、次の費用と手順を点検する',['確認できた成果','継続に必要な費用']),
 resilience:theme('備えと立て直し','立て直すための条件を整える','中断や損失を招く条件','残っている資源と必要な備え','中断しても必要になる支出と対応手順を確認する',['中断時に必要な支出','利用できる支えと対応手順']),
 resources:theme('資源と技能','手元の技能や資源を生かす','資源の浪費や能力の過信','使える資源と不足する準備','使える技能・人手・資金と不足分を整理する',['利用できる資源','不足する準備']),
 priorities:theme('目的と選択','自分の目的に合う条件を選び直す','周囲への迎合や目的の曖昧さ','必要性と優先順位','目的・必要性・比較条件を言葉にして整理する',['判断する目的','比較する条件'])
});
export const BODY_FINANCE_THEME=Object.freeze({Sun:'priorities',Moon:'budget',Mercury:'information',Venus:'budget',Mars:'execution',Jupiter:'growth',Saturn:'cashflow',Uranus:'change',Neptune:'information',Pluto:'structure'});
export const MAJOR_FINANCE_THEME=Object.freeze(['priorities','resources','information','resources','budget','agreement','priorities','execution','capacity','review','change','agreement','review','change','balance','structure','resilience','growth','information','outcome','review','outcome']);
export const NUMBER_FINANCE_THEME=Object.freeze({1:'growth',2:'cooperation',3:'information',4:'structure',5:'change',6:'balance',7:'review',8:'budget',9:'outcome'});
// Card-specific applications of the canonical meanings, not traditional scores.
// Each row follows Ace..King; each pair is upright/reversed.
export const MINOR_FINANCE_THEMES=Object.freeze([
 [
  ['growth','review'],['resources','change'],['cooperation','review'],['outcome','outcome'],
  ['balance','balance'],['outcome','information'],['agreement','priorities'],['information','cooperation'],
  ['resilience','capacity'],['capacity','capacity'],['information','information'],['change','execution'],
  ['cooperation','balance'],['execution','balance']
 ],[
  ['cooperation','review'],['agreement','agreement'],['outcome','balance'],['priorities','resources'],
  ['resilience','cooperation'],['review','change'],['priorities','execution'],['priorities','balance'],
  ['outcome','review'],['cooperation','cooperation'],['information','information'],['agreement','agreement'],
  ['cooperation','information'],['cooperation','agreement']
 ],[
  ['priorities','execution'],['balance','agreement'],['resilience','information'],['capacity','budget'],
  ['resilience','cooperation'],['change','information'],['information','information'],['capacity','resilience'],
  ['resilience','information'],['resilience','review'],['information','resources'],['execution','budget'],
  ['resilience','information'],['agreement','agreement']
 ],[
  ['resources','balance'],['balance','capacity'],['resources','cooperation'],['budget','change'],
  ['cashflow','cooperation'],['balance','balance'],['review','cashflow'],['resources','priorities'],
  ['budget','information'],['resources','budget'],['resources','budget'],['execution','review'],
  ['resources','budget'],['budget','budget']
 ]
].map(suit=>Object.freeze(suit.map(pair=>Object.freeze(pair)))));
// Reversed majors whose application differs from the upright theme.
const REVERSED_MAJOR_THEMES=Object.freeze({0:'execution',3:'information',5:'balance',6:'agreement',8:'agreement',10:'budget',12:'priorities',17:'capacity',21:'change'});
export function tarotFinanceTheme(id,reversed){
 const major=/^major-(\d+)$/.exec(id||'');
 if(major){const rank=Number(major[1]);return id==='major-'+rank?(reversed&&REVERSED_MAJOR_THEMES[rank]||MAJOR_FINANCE_THEME[rank]||null):null;}
 const match=/^minor-([0-3])-(\d+)$/.exec(id||'');if(!match)return null;
 const suit=Number(match[1]),rank=Number(match[2]);
 return id==='minor-'+suit+'-'+rank?MINOR_FINANCE_THEMES[suit]?.[rank]?.[reversed?1:0]||null:null;
}
export const FINANCIAL_FOCUSES=Object.freeze({
 general:null,
 cashflow:Object.freeze({label:'資金繰り',action:'入金予定と支払予定を日付順に確認する'}),
 contracts:Object.freeze({label:'契約',action:'総額・期限・解約条件を並べて確認する'}),
 research:Object.freeze({label:'企業調査',action:'公表資料の出典・対象期間・前提を照合する'})
});
export const FINANCIAL_INTERPRETATION_POLICY=Object.freeze({id:'koyomi-financial-translation-v3-readable-prose',basis:'symbolic-interpretation',limitation:'占術の象徴を金融上の確認事項へ読み替えた文章です。実際の株価・収益・景気の予測や、売買の推奨ではありません。'});
// Scope-specific actions keep world/issuer readings distinct from household advice.
export const FINANCIAL_SCOPE_ACTIONS=Object.freeze({
 market:Object.freeze({
  information:'経済指標や公表資料の対象期間・更新日時・改訂の有無を確認する',
  agreement:'制度・政策・企業発表で確定した条件と協議中の条件を分ける',
  growth:'公表された成長見通しの前提と、企業の設備投資・必要資金の計画を照合する',
  budget:'公表資料で消費や費用の内訳と対象期間を比べる',
  cashflow:'公表された資金調達・返済期限・資金供給の条件を確認する',
  execution:'政策や企業計画の決定日・実施日・未実施の条件を分ける',
  change:'制度や経済指標の変更点と従来の前提を比較する',
  structure:'公表された産業や企業の収益源・費用構造を比較する',
  review:'以前の見通しと後に公表された実績・改訂値を比べる',
  balance:'複数の経済指標や公表見通しの対象期間と条件をそろえて比べる',
  capacity:'企業発表の生産・人員・設備の計画と制約条件を確認する',
  cooperation:'発表された協業・交渉の条件と未確定事項を分ける',
  outcome:'発表済みの実績と将来の見通しを分けて整理する',
  resilience:'公表資料で示されたリスク条件と対応策を確認する',
  resources:'公開情報の人員・設備・資金調達計画を照合する',
  priorities:'経済指標や企業発表のどの論点を確かめるか先に整理する'
 }),
 company:Object.freeze({
  information:'企業の公表資料で出典・対象期間・前提を照合する',
  agreement:'公表された契約・提携の条件と未確定事項を分ける',
  growth:'事業計画・設備投資計画と必要資金の記載を照合する',
  budget:'決算資料の費用内訳と前期からの変化を比較する',
  cashflow:'公表されたキャッシュフローと支払・借入の期限を確認する',
  execution:'企業発表の計画・実施時期・進捗を分けて確認する',
  change:'企業発表で変わった前提と従来の説明を比較する',
  structure:'公表資料で事業別の収益源と費用・依存先を確認する',
  review:'以前の企業見通しと確認できた実績を照合する',
  balance:'企業の事業計画と資源の配分を公表資料で比較する',
  capacity:'公表資料の人員・設備・費用の制約と事業計画を照合する',
  cooperation:'提携先との費用・役割分担について公表された条件を確認する',
  outcome:'確認できた事業実績と継続に必要な費用を公表資料で整理する',
  resilience:'企業が公表したリスク条件と対応策を確認する',
  resources:'公表された人員・設備・必要資金と計画の関係を確認する',
  priorities:'企業のどの事業・費用・計画を調べるか論点を先に整理する'
 })
});
