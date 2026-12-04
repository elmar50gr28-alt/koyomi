import {MINOR_MEANINGS,TAROT_METHOD} from './tarot-card-meanings.js';
export {TAROT_METHOD};
// KOYOMI financial tarot: offline, non-predictive interpretive module.
const majors=[
["愚者","新しい可能性","見通しのない飛び込み",0,-1],
["魔術師","手持ちの技能","落ち着かない状況や技能の使い方を点検する",1,-1],
["女教皇","静かな観察","表面的な知識や思い込みを点検する",0,-1],
["女帝","豊かさを育てる","込み入った事情を明らかにし、判断の揺れも点検する",1,0],
["皇帝","計画と管理","思いやりと未熟な管理の両面を確かめる",1,0],
["法王","信頼できる助言","協調を保ち、親切の行き過ぎや弱さを点検する",0,0],
["恋人","価値観に沿う選択","無理のある計画や合意の不成立を見直す",1,-1],
["戦車","目的へ進む力","争いや対立で進め方が崩れないか確かめる",1,-1],
["力","忍耐と節度","権限の乱用や力の不足を点検する",1,-1],
["隠者","調査と熟考","隠し事や根拠のない警戒を見直す",0,-1],
["運命の輪","状況の変化","増加や余剰の使い方を点検する",0,1],
["正義","公平な判断","偏見や厳し過ぎる判断、複雑な手続を点検する",1,-1],
["吊るされた男","視点の切替","自己都合や周囲への迎合を見直す",-1,-1],
["死神","手放しと転換","惰性や停滞から抜ける条件を考える",-1,-1],
["節制","調整と配分","利害の衝突やかみ合わない組合せを見直す",1,-1],
["悪魔","執着に気づく","弱さや盲点に気づき、狭い判断を見直す",-1,-1],
["塔","前提を見直す","抑圧や制約を含む混乱を丁寧に扱う",-1,-1],
["星","長期の希望","尊大さや力の出ない状態を点検する",1,-1],
["月","不確実性の認識","揺らぐ状況や小さな誤りを一つずつ確かめる",-1,0],
["太陽","成果の共有","喜びや満足を小さく受け取り、成果を分かち合う",1,1],
["審判","再評価と再出発","決断を検討し、弱気や単純化にも注意する",1,0],
["世界","一区切りと完成","固定化や停滞している条件を点検する",1,0]
];
const suits=[
{name:"ワンド",symbol:"♜",theme:"行動・挑戦",positive:"意欲を具体的な一歩につなげる",caution:"勢いに任せて資金を動かさない"},
{name:"カップ",symbol:"♡",theme:"感情・人間関係",positive:"気持ちと人との縁を丁寧に扱う",caution:"気分だけでお金を使わない"},
{name:"ソード",symbol:"⚔",theme:"情報・判断",positive:"条件と数字を確かめる",caution:"考え過ぎや早合点に注意する"},
{name:"ペンタクル",symbol:"◈",theme:"資産・実務",positive:"収支や資源を着実に整える",caution:"目先の損得だけに縛られない"}];
const ranks=["エース","2","3","4","5","6","7","8","9","10","ペイジ","ナイト","クイーン","キング"];
export const DECK=Object.freeze([
...majors.map(([name,positive,caution,uprightTone,reversedTone],number)=>({id:"major-"+number,name,group:"大アルカナ",symbol:"✦",positive,caution,uprightTone,reversedTone,theme:"人生の節目と選択"})),
...suits.flatMap((s,si)=>ranks.map((rank,ri)=>({id:"minor-"+si+"-"+ri,name:s.name+" "+rank,group:"小アルカナ",symbol:s.symbol,theme:s.theme+"／"+MINOR_MEANINGS[si][ri][0],positive:MINOR_MEANINGS[si][ri][0],caution:MINOR_MEANINGS[si][ri][1],uprightTone:MINOR_MEANINGS[si][ri][2],reversedTone:MINOR_MEANINGS[si][ri][3]})))
].map(card=>Object.freeze(card)));
if(DECK.length!==78||new Set(DECK.map(x=>x.id)).size!==78)throw new Error("Invalid tarot deck");
export const SPREADS={
daily:{title:"今日の金運",positions:["今日のメッセージ"],weights:[2],description:"1枚引き。今日のお金との付き合い方を象徴的に読み解きます。"},
personal:{title:"個人財運の流れ",positions:["いまの状況","向き合う課題","今日の一手"],weights:[2,0,1],description:"3枚引き。状況・課題・行動を整理するための鑑定です。"},
world:{title:"世界経済の象徴",positions:["現状","成長の象徴","注意点","転換の象徴","長期の視点"],weights:[2,0,0,1,1],description:"5枚引き。経済についての象徴的な内省で、実際の景気予測ではありません。"}
};
for(const spread of Object.values(SPREADS)){Object.freeze(spread.positions);Object.freeze(spread.weights);Object.freeze(spread);}
Object.freeze(SPREADS);
function randomInt(max){const limit=Math.floor(4294967296/max)*max;const sample=new Uint32Array(1);do{crypto.getRandomValues(sample)}while(sample[0]>=limit);return sample[0]%max}
export function drawCards(count){if(!Number.isInteger(count)||count<1||count>78)throw new RangeError("Invalid count");const pool=DECK.map((_,i)=>i),out=[];for(let i=0;i<count;i++){const j=i+randomInt(pool.length-i);[pool[i],pool[j]]=[pool[j],pool[i]];out.push({id:DECK[pool[i]].id,reversed:randomInt(2)===1})}return out}
function localDay(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
let dailyMemory;
export function getDaily(){
const key="koyomi-financial-tarot-v1-"+localDay();
if(dailyMemory?.key===key)return dailyMemory.cards.map(c=>({...c}));
let cards;
try{const old=JSON.parse(localStorage.getItem(key)||"null");if(Array.isArray(old)&&old.length===1&&old[0]&&DECK.some(c=>c.id===old[0].id)&&typeof old[0].reversed==="boolean")cards=[{id:old[0].id,reversed:old[0].reversed}]}catch{}
if(!cards){cards=drawCards(1);try{localStorage.setItem(key,JSON.stringify(cards))}catch{}}
dailyMemory={key,cards};
return cards.map(c=>({...c}));
}
function validateCard(item){
 const c=DECK.find(x=>x.id===item?.id);
 if(!c||typeof item.reversed!=='boolean')throw new Error('Invalid tarot card');
 return c;
}
const POSITION_CONTEXT={
 '今日のメッセージ':'今日のお金との向き合い方として',
 'いまの状況':'現在の状況を点検する視点として',
 '向き合う課題':'向き合う課題として',
 '今日の一手':'次の行動を検討する材料として',
 '現状':'現状を点検する象徴として',
 '成長の象徴':'育てる条件を考える象徴として',
 '注意点':'注意して扱う象徴として',
 '転換の象徴':'転換を検討する視点として',
 '長期の視点':'長く保つ姿勢を考える視点として'
};
export function interpret(item,position){
 const c=validateCard(item),meaning=item.reversed?c.caution:c.positive;
 return {card:c,position,orientation:item.reversed?'逆位置':'正位置',meaning,
  tone:item.reversed?c.reversedTone:c.uprightTone,theme:c.theme.split('／')[0]+'／'+meaning,
  message:POSITION_CONTEXT[position]?POSITION_CONTEXT[position]+'、'+meaning:meaning,method:TAROT_METHOD.id};
}
// Meanings, orientation, tone and displayed evidence share the same card record.
export function tarotVerdict(type,items){
  if(!Object.hasOwn(SPREADS,type)||!Array.isArray(items)||items.length!==SPREADS[type].positions.length)throw new Error('Invalid tarot spread');
  if(new Set(items.map(item=>item?.id)).size!==items.length)throw new Error('Duplicate tarot card');
  const contributions=items.map((item,index)=>{
    const reading=interpret(item,SPREADS[type].positions[index]);
    const weight=SPREADS[type].weights[index];
    return {id:item.id,position:reading.position,card:reading.card.name,orientation:reading.orientation,
      meaning:reading.meaning,theme:reading.theme,weight,tone:reading.tone,score:reading.tone*weight};
  });
  const total=contributions.reduce((sum,item)=>sum+item.score,0);
  const mode=total>=2?'good':total<=-2?'caution':'mixed';
  const subject=type==='world'?'世界経済運':type==='personal'?'個人財運':'今日の金運';
  const phrases={
    good:['吉',subject+'は吉。支えになる象徴が優勢。','活かせる象徴を、条件の確認につなげてください。'],
    caution:['凶',subject+'は凶。注意する象徴が優勢。','注意する象徴を、負担や条件の点検につなげてください。'],
    mixed:['半吉半凶',subject+'は半吉半凶。強い吉凶にはまとめません。','象徴の意味を整理し、条件を比べてください。']
  };
  let [label,headline,guidance]=phrases[mode];
  const sign=mode==='good'?1:mode==='caution'?-1:0;
  const scored=contributions.filter(item=>item.weight>0);
  const dominant=[...scored].filter(item=>!sign||Math.sign(item.score)===sign)
    .sort((a,b)=>Math.abs(b.score)-Math.abs(a.score))[0];
  const supportCount=scored.filter(item=>item.score>0).length,cautionCount=scored.filter(item=>item.score<0).length;
  const evidenceState=!supportCount&&!cautionCount?'neutral':supportCount&&cautionCount?'opposed':'one-sided';
  const supportScore=scored.reduce((sum,item)=>sum+Math.max(0,item.score),0),cautionScore=scored.reduce((sum,item)=>sum+Math.max(0,-item.score),0);
  if(mode==='mixed'&&evidenceState!=='opposed'){
    label='平';
    headline=subject+'は平。'+(evidenceState==='neutral'?'吉凶の偏りは示されていません。':'吉凶を強く判断する基準に届いていません。');
  }
  const action='中心の読み：'+dominant.meaning+'。'+guidance;
  const reason='主な象徴：'+dominant.position+'の'+dominant.card+'（'+dominant.orientation+'）。'+
    (evidenceState==='neutral'?'吉凶の強い偏りを示す集計材料はありません。':'判定に用いた支持'+supportCount+'件（計'+supportScore+'点）・注意'+cautionCount+'件（計'+cautionScore+'点）。')+
    (items.length>1?'吉凶の集計位置：'+scored.map(x=>x.position).join('・')+'。課題・注意の位置は助言として別に読みます。':'このカードの意味を中心に鑑定しました。')+' '+TAROT_METHOD.scoringPolicy;
  return {mode,label,headline,action,score:total,method:TAROT_METHOD.id,contributions,dominant,evidenceState,supportCount,cautionCount,supportScore,cautionScore,reason};

}
function node(tag,content,className){const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(className)e.className=className;return e}
function render(type,items){const spread=SPREADS[type],readings=items.map((item,i)=>interpret(item,spread.positions[i]));
document.getElementById("results").hidden=false;document.getElementById("resultTitle").textContent=spread.title;
const cards=document.getElementById("cards");cards.replaceChildren();
readings.forEach(r=>{const el=node("div",undefined,"card");el.append(node("span",r.card.symbol,"glyph"),node("small",r.position),node("strong",r.card.name),node("em",r.orientation));cards.append(el)});
const verdict=tarotVerdict(type,items);
document.getElementById("tarotVerdict").textContent=verdict.headline;
document.getElementById("tarotVerdict").dataset.mode=verdict.mode;
document.getElementById("reading").textContent=verdict.action+"\n"+verdict.reason+"\n\n"+
  readings.map(r=>r.position+"：「"+r.card.name+"」"+r.orientation+"。"+r.message+"。").join("\n")+
  "\n\n解釈基準："+TAROT_METHOD.school+"。ウェイト『タロット図解』を参考に、金融向けに読み替えています。\nRWS系の象徴を金融の内省向けに読み替えた吉凶です。逆位置は一律に凶ではありません。実際の売買や家計の判断は、数字と契約条件で確かめてください。";
const evidence=document.getElementById("evidence");evidence.replaceChildren();readings.forEach(r=>evidence.append(node("p",r.position+"："+r.card.name+"／"+r.orientation+"／"+r.theme+"。採用した象意："+r.message)));
document.getElementById("results").scrollIntoView({behavior:"smooth",block:"start"});
}
if(typeof document!=="undefined" && document.getElementById("draw")){
if('serviceWorker'in navigator)navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
let chosen="daily";const buttons=[...document.querySelectorAll("[data-spread]")];
function select(type){chosen=type;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.spread===type)));document.getElementById("description").textContent=SPREADS[type].description;document.getElementById("results").hidden=true}
buttons.forEach(b=>b.addEventListener("click",()=>select(b.dataset.spread)));document.getElementById("draw").addEventListener("click",()=>render(chosen,chosen==="daily"?getDaily():drawCards(SPREADS[chosen].positions.length)));select(chosen)}
