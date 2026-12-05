export const NUMEROLOGY_CYCLE_META=Object.freeze({id:'koyomi-code-cycle-v1',basis:'identifier-symbolism'});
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
