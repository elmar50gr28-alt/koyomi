import {translateStockMethodDetails} from './stock-method-explanations.js';
import {CYCLE_THEMES} from './code-numerology-symbols.js';

// Examples of reading public documents, not assertions about this company's
// events, business performance or future prices. Use only validated translations.
const EXAMPLES=Object.freeze({
  1:'新規事業や新製品の公表資料があれば、開始予定・必要な費用・収益化の説明を探します。記載がない項目は未確認として残します。',
  2:'提携の発表があれば、相手先・双方の役割・実施時期を確認します。「検討中」と「契約済み」を分けて読みます。',
  3:'企業ニュースは見出しだけで判断せず、発表日と対象事業を本文で確かめます。会社の発表と第三者の感想を分けます。',
  4:'決算資料で、事業を続けるための資金や費用の説明を探します。利益の数字と、実際のお金の出入りを同じものとして扱わないようにします。',
  5:'制度や事業環境の変更が公表されていれば、適用時期と対象事業を確認します。この会社への影響が記載されているかも確かめます。',
  6:'事業別の売上や費用の内訳があれば、どの事業に収益が集中しているかを確認します。良い数字だけでなく増えた負担にも目を向けます。',
  7:'決算の実績と会社予想を比べる時は、対象期間・単位・修正の有無をそろえます。一つの数字だけで全体の良し悪しを決めません。',
  8:'設備投資や事業計画があれば、予定金額・実施時期・進捗の記載を照合します。目標として掲げた内容と、実施済みの内容を分けます。',
  9:'前回と今回の会社説明を比べ、変更・終了する計画や引き継ぐ事業があるかを確認します。一時的な費用と継続する費用も分けて読みます。'
});
const STATUS=Object.freeze({supportive:'進めるための条件を確かめる読み',cautious:'負担や前提を点検する読み',mixed:'支えと注意の両方を確認する読み',neutral:'強い吉凶にまとめず、条件を整理する読み'});

export function summarizeStockPeriod(reading,period){
  const translated=translateStockMethodDetails(reading,period);
  const sections=translated.sections.map(section=>({method:section.method,label:section.methodLabel,available:section.available,
    title:section.available?STATUS[section.status]||'確認する観点':'材料不足のため判定保留',
    reading:section.available?section.reading:section.body,source:section.reason||'',
    actions:section.available?section.actions.map(x=>x.text):[],explanations:section.explanations,documentGuides:section.documentGuides,
    astrologyHighlights:section.method==='company-astrology'&&section.available?[section.explanations.find(x=>x.kind!=='counter'),section.explanations.find(x=>x.kind==='counter')].filter(Boolean):[]}));
  const code=translated.sections.find(x=>x.method==='numerology'&&x.available),definition=code&&CYCLE_THEMES[period.codeCycle.number];
  return {
    subject:reading?.stock?reading.stock.code+' '+reading.stock.name:'銘柄未確認',
    asOfDate:reading?.asOfDate||null,from:period?.from||null,to:period?.to||null,
    title:definition?'コード数秘の「'+definition.title+'」を、資料を読む手掛かりに':'計算根拠を確認してください',
    shortTitle:definition?'数字から読むテーマ：「'+definition.title+'」':'計算根拠を確認してください',
    theme:definition?definition.theme+'ための象徴的なテーマです。':'確認できる根拠が不足しているため、具体的な読みを保留します。',
    example:definition?EXAMPLES[period.codeCycle.number]:'',caution:definition?definition.caution:'',
    relationship:translated.status==='divergent'?'企業占星術とコード数秘の見立てが分かれています。一つの吉凶にまとめず、それぞれの確認点を読んでください。':translated.hasWithheld?'一部の占術は材料不足です。読める根拠だけを表示しています。':period?.companySpecific?'企業占星術とコード数秘は、別々の根拠による読みです。重なっても確実性が高まるとは限りません。':'今回はコード数秘による読みです。企業固有の占星術には、確認済みの設立日または上場日が必要です。',
    limitation:'資料を読むための視点です。実際に企業の発表を取得・確認した結果や、株価の上昇・下落の予測ではありません。',
    sections,translated,probability:null
  };
}
