import {financialInstant,shiftFinancialDay} from './financial-time.js';
export const NUMEROLOGY_CYCLE_META=Object.freeze({id:'koyomi-code-cycle-v2-bound-context',basis:'identifier-symbolism'});
const root=value=>1+(value-1)%9;
// Receives a canonical code, so the translator needs no stock catalog import.
export function codeCycleNumbers(ticker,anchorDate,periodOffset=0){
 if(typeof ticker!=='string'||!/^[0-9][0-9A-Z]{3}$/.test(ticker)||/^0+$/.test(ticker))throw new RangeError('証券コードを確認してください。');
 financialInstant(anchorDate,'12:00','UTC');
 if(anchorDate<'1900-01-01'||anchorDate>'2099-12-31')throw new RangeError('実在する1900〜2099年の日付を入力してください。');
 if(!Number.isInteger(periodOffset)||periodOffset<0||periodOffset>2)throw new RangeError('占い期間を確認してください。');
 const values=[...ticker].map(ch=>/[0-9]/.test(ch)?Number(ch):ch.charCodeAt(0)-64);
 const coreNumber=root(values.reduce((s,v)=>s+v,0));
 const positionRoot=root(values.reduce((s,v,i)=>s+v*(i+1),0));
 const dateRoot=root([...anchorDate.replaceAll('-','')].reduce((s,ch)=>s+Number(ch),0));
 const sum=coreNumber+positionRoot+dateRoot+periodOffset;
 return {ticker,anchorDate,periodOffset,coreNumber,positionRoot,dateRoot,sum,number:root(sum),
  period:{from:shiftFinancialDay(anchorDate,periodOffset*30+1),to:shiftFinancialDay(anchorDate,(periodOffset+1)*30)}};
}
// Canonical code-cycle symbolism; shared by calculation and financial translation.
export const CYCLE_THEMES=Object.freeze({
  1:{title:'始動',mood:'吉',theme:'新しい選択肢を整理する',focus:'新規事業・新製品の公表情報',caution:'勢いだけで飛び付かない'},
  2:{title:'連携',mood:'平',theme:'関係を整え、協力の条件を確かめる',focus:'提携・取引先との関係',caution:'思惑を事実と混同しない'},
  3:{title:'発信',mood:'吉',theme:'情報の流れを見直す',focus:'企業発表や説明資料',caution:'話題性だけで判断しない'},
  4:{title:'土台',mood:'平',theme:'基礎を点検し、持続性を考える',focus:'財務と事業の継続性',caution:'目先の変化に振り回されない'},
  5:{title:'変化',mood:'慎重',theme:'変化への備えを整える',focus:'事業環境・制度変更',caution:'急な結論を避ける'},
  6:{title:'均衡',mood:'吉',theme:'バランスを調べる',focus:'収益源と支出の構成',caution:'好材料だけを集めない'},
  7:{title:'検証',mood:'平',theme:'根拠を深く確かめる',focus:'決算資料と数字の整合性',caution:'一つの指標に依存しない'},
  8:{title:'実務',mood:'吉',theme:'計画と実行力を見直す',focus:'設備投資・事業計画',caution:'目標だけで評価しない'},
  9:{title:'区切り',mood:'慎重',theme:'これまでの前提を再評価する',focus:'方針の転換・事業整理',caution:'変化を売買の確定合図にしない'}
});

for(const item of Object.values(CYCLE_THEMES))Object.freeze(item);
