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
    return [{evidenceId:fact.id,kind:claim.kind,text:role+'選択期間の'+BODY_LABELS[transit]+'は「'+TRANSIT[transit][0]+'」、企業基準日の'+BODY_LABELS[natal]+'は「'+NATAL[natal]+'」を考える象徴です。二つの関係「'+COMPANY_ASPECTS.find(x=>x.kind===aspect).label+'」では、'+ASPECT[aspect]+'。'+treatment,example:'確認例：'+TRANSIT[transit][1]+'これは天体の意味を資料の確認へ結び付けた例で、会社にその出来事が起きるという予測ではありません。'}];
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
