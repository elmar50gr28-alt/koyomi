import {translateStockFinancialReading,translateTarotFinancialReading} from './financial-interpretation-adapters.js';
import {BODY_LABELS} from './astrology-core.js';
import {codeNumerology} from './stock-reading-core.js';
import {CYCLE_THEMES} from './code-numerology-symbols.js';
import {DECK} from './tarot.js';
import {FINANCIAL_THEMES,FINANCIAL_SCOPE_ACTIONS} from './financial-interpretation-rules.js';
import {normalizeStockCode} from './stock-directory.js';
import {COMPANY_ASPECTS} from './company-astrology-rules.js';
import {STOCK_DOCUMENT_GUIDES} from './stock-document-guides.js';

// App-authored explanations of already validated symbols, not company facts.
const TRANSIT={Jupiter:['広げる計画','計画の規模と必要な資金の記載を比べます。'],Saturn:['続ける責任や資金の制約','支払予定や長く続く費用の説明を確認します。'],Uranus:['従来の前提を変える動き','会社説明の変更点と、変更しない前提を分けます。'],Mars:['着手や実行の力','実施予定・担当・進捗が同じ計画に対応しているか確かめます。']};
const NATAL={Sun:'会社の目的や方針',Jupiter:'事業を広げる構想',Saturn:'長く維持する仕組みや責任'};
const ASPECT={conjunction:'二つのテーマが重なる所に焦点を当てます',sextile:'二つのテーマをつなぐための条件を考えます',square:'二つのテーマを両立する時に調整が必要な点を探します',trine:'二つのテーマをつなげて生かせる条件を考えます',opposition:'二つのテーマの間で、どちらかに偏っていないかを考えます'};
const COMPANY_SCENES=Object.freeze({
 'Jupiter:Sun':['事業の方針と、広げる計画','中期経営計画と新規事業の説明があれば、何を目指す計画か、必要な資金と開始時期は示されているかを照合します。','売上目標の大きさだけでなく、方針とのつながりや費用の裏付けも示されているか'],
 'Jupiter:Jupiter':['拡大する目標と、実現の道筋','前回と今回の成長計画があれば、対象事業、投資額、回収までの期間を比べます。目標と実績は別の欄に書き出します。','計画を広げた分だけ、資金や人員の準備も説明されているか'],
 'Jupiter:Saturn':['成長への投資と、長く続く負担','設備投資計画と借入・返済の説明があれば、支出時期と返済期限を並べます。投資額と毎年の維持費は分けます。','事業を広げながら、既存の支払いや維持費も賄える条件が示されているか'],
 'Saturn:Sun':['会社の方針と、使える資源の制約','事業方針と予算・人員の説明があれば、優先する事業と、抑える費用の対応を読みます。','掲げた方針に対して、何を優先し何を後回しにするかが明確か'],
 'Saturn:Jupiter':['成長目標と、予算や期限','会社予想と投資計画があれば、目標達成の前提、使える資金、予定の期限を同じ表に並べます。','成長の目標に対して、資金や期限の制約をどう扱うか説明されているか'],
 'Saturn:Saturn':['継続する責任と、負担の見直し','借入の返済期限や固定費の説明があれば、今期だけの費用と、翌期以降も続く負担を分けます。','支払いや維持の責任を、どの資金でいつまで担う計画か'],
 'Uranus:Sun':['方針を変える理由と、変えない目的','新方針や事業再編の発表があれば、以前の説明と比べ、変わる対象と継続する目的を探します。','方針の変更理由、対象事業、移行の手順が同じ説明につながっているか'],
 'Uranus:Jupiter':['新しい成長手段と、従来の計画','新技術や新市場への進出が公表されていれば、試行段階か本格展開か、従来の計画から何が変わるかを確認します。','新しい期待に対して、実施段階や追加費用の説明が伴っているか'],
 'Uranus:Saturn':['仕組みの変更と、維持する責任','システム刷新や設備更新の説明があれば、移行費用、稼働予定、既存の契約を続ける条件を照合します。','変更する間も事業を続けるための費用と手順が示されているか'],
 'Mars:Sun':['会社の方針と、実行する段取り','施策の発表があれば、目的に対して着手日、担当する部門、進捗の確認方法が記載されているかを読みます。','方針が実行の手順や予算に落とし込まれているか'],
 'Mars:Jupiter':['拡大計画と、実行の速さ','増産や出店計画があれば、予定数と実施済みの数を分け、追加の人員や費用も確認します。','進める速さに対して、人員・資金・供給の準備が追いつく条件が示されているか'],
 'Mars:Saturn':['実行したいことと、守る期限や上限','工事や開発計画があれば、工程、予算上限、納期、遅れた場合の対応の記載を照合します。','実行を急ぐ条件と、費用や期限を守る条件を両方説明できているか']
});
const ASPECT_QUESTIONS=Object.freeze({conjunction:'二つが重なる部分は、何を強め、どんな負担も増やしますか。',sextile:'二つをつなぐために、どの準備や協力が必要ですか。',square:'両立しにくい条件は何で、調整する順番は示されていますか。',trine:'生かせる条件は何で、その前提を資料で確認できますか。',opposition:'一方を優先したとき、もう一方にどんな負担や条件が残りますか。'});
function selectedFacts(section){
  if(!section.available||section.subject?.scope!=='company')return [];
  return section.claims.filter(c=>['interpretation','counter','advice'].includes(c.kind)).flatMap(claim=>claim.evidenceIds.map(id=>({claim,fact:section.evidence.find(f=>f.id===id)}))).filter(x=>x.fact);
}
function documentGuides(section){
  const facts=selectedFacts(section),ordered=[facts.find(x=>x.claim.kind!=='counter'),...facts.filter(x=>x.claim.kind==='counter'),...facts].filter(Boolean),seen=new Set(),guides=[];
  for(const {claim,fact}of ordered){
    const role=claim.kind==='counter'?'counter':'main',key=role+':'+fact.theme;
    if(seen.has(key)||!Object.hasOwn(STOCK_DOCUMENT_GUIDES,fact.theme))continue;seen.add(key);
    guides.push({...STOCK_DOCUMENT_GUIDES[fact.theme],theme:fact.theme,label:FINANCIAL_THEMES[fact.theme].label,evidenceIds:[fact.id],kind:role,
      framing:role==='counter'?'主な見立てとは別の側面から確認する問いです。':fact.tone>0?'支えの象徴を、現実の条件で確かめる問いです。':fact.tone<0?'注意の象徴を、資料の記載で点検する問いです。':'中立の象徴を、判断材料の整理に使う問いです。'});
    if(guides.length===2)break;
  }
  return guides;
}
function astrologyDetails(section){
  return selectedFacts(section).flatMap(({claim,fact})=>{
    const match=/^company:(Jupiter|Saturn|Uranus|Mars):(Sun|Jupiter|Saturn):(conjunction|sextile|square|trine|opposition)$/.exec(fact.id);if(!match)return [];
    const [,transit,natal,aspect]=match,role=claim.kind==='counter'?'主な見立てと異なる側面として、':'';
    const treatment=fact.tone>0?'この方式では支えの象徴です。':fact.tone<0?'この方式では注意の象徴です。':'この組合せには、この方式では吉凶を配点していません。';
    const scene=COMPANY_SCENES[transit+':'+natal];
    return [{evidenceId:fact.id,kind:claim.kind,focus:scene[0],scenario:scene[1],question:scene[2]+'。'+ASPECT_QUESTIONS[aspect],text:role+'選択期間の'+BODY_LABELS[transit]+'は「'+TRANSIT[transit][0]+'」、企業基準日の'+BODY_LABELS[natal]+'は「'+NATAL[natal]+'」を考える象徴です。二つの関係「'+COMPANY_ASPECTS.find(x=>x.kind===aspect).label+'」では、'+ASPECT[aspect]+'。'+treatment,example:'確認例：'+scene[1]+'読みを深める問い：'+scene[2]+'。'+ASPECT_QUESTIONS[aspect]+'これは天体の意味を資料の確認へ結び付けた例で、会社にその出来事が起きるという予測ではありません。'}];
  });
}
export function translateStockMethodDetails(reading,period){
  const translated=translateStockFinancialReading(reading,period);
  return {...translated,sections:translated.sections.map(section=>{
    let explanations=[];
    if(section.method==='company-astrology')explanations=astrologyDetails(section);
    if(section.method==='numerology'&&section.available){
      const cycle=period.codeCycle,base=codeNumerology(reading.stock.code),fact=section.evidence[0];
      explanations=[{evidenceId:fact.id,kind:'interpretation',text:'基礎数'+base.number+'「'+base.meaning+'」は、このコードの桁から得た固定のテーマです。今期の数'+cycle.number+'「'+CYCLE_THEMES[cycle.number].title+'」は、鑑定基準日と今回の30日区間を加えて求めたテーマです。',example:base.number===cycle.number?'固定と期間のテーマが同じ数でも、効果や成功率が倍になる意味ではありません。':'二つの数の違いは、企業の性格の矛盾ではなく、コードと期間という役割の違いです。'}];
    }
    return {...section,explanations,documentGuides:documentGuides(section)};
  })};
}
export function translateStockTarotDetails(verdict,context){
  const translated=translateTarotFinancialReading(verdict,{...context,spread:'daily'});
  const valid=translated.available&&translated.subject?.scope==='company'&&normalizeStockCode(translated.subject.key)===translated.subject.key&&!!translated.asOfDate;
  const explanations=valid?selectedFacts(translated).flatMap(({claim,fact})=>{
    const match=/^tarot:(major-\d+|minor-[0-3]-\d+):0$/.exec(fact.id),card=match&&DECK.find(x=>x.id===match[1]),contribution=card&&verdict.contributions[0];if(!card)return [];
    const reversed=contribution.orientation==='逆位置',meaning=reversed?card.caution:card.positive;
    return [{evidenceId:fact.id,kind:claim.kind,text:'「'+card.name+'」の'+contribution.orientation+'は「'+meaning+'」という意味です。この銘柄を調べる際の「'+FINANCIAL_THEMES[fact.theme].label+'」の観点に読み替えます。',example:'確認例：'+FINANCIAL_SCOPE_ACTIONS.company[fact.theme]+'。確認できた記載と、まだ分からない点を分けて残します。'+(reversed?'逆位置もカード固有の意味で読み、向きだけで悪い結果とは決めません。':'正位置も成功や値上がりの保証にはしません。')}];
  }):[];
  return {...translated,explanations,documentGuides:valid?documentGuides(translated):[]};
}
