import {MINOR_MEANINGS,TAROT_METHOD} from './tarot-card-meanings.js';
export {TAROT_METHOD};
// KOYOMI financial tarot: offline, non-predictive interpretive module.
const majors=[
["愚者","新しい可能性","見通しのない飛び込み"],["魔術師","手持ちの技能","落ち着かない状況や技能の使い方を点検する"],["女教皇","静かな観察","表面的な知識や思い込みを点検する"],["女帝","豊かさを育てる","込み入った事情を明らかにし、判断の揺れも点検する"],["皇帝","計画と管理","思いやりと未熟な管理の両面を確かめる"],["法王","信頼できる助言","協調を保ち、親切の行き過ぎや弱さを点検する"],["恋人","価値観に沿う選択","無理のある計画や合意の不成立を見直す"],["戦車","目的へ進む力","争いや対立で進め方が崩れないか確かめる"],["力","忍耐と節度","権限の乱用や力の不足を点検する"],["隠者","調査と熟考","隠し事や根拠のない警戒を見直す"],["運命の輪","状況の変化","増加や余剰の使い方を点検する"],["正義","公平な判断","偏見や厳し過ぎる判断、複雑な手続を点検する"],["吊るされた男","視点の切替","自己都合や周囲への迎合を見直す"],["死神","手放しと転換","惰性や停滞から抜ける条件を考える"],["節制","調整と配分","利害の衝突やかみ合わない組合せを見直す"],["悪魔","執着に気づく","弱さや盲点に気づき、狭い判断を見直す"],["塔","前提を見直す","抑圧や制約を含む混乱を丁寧に扱う"],["星","長期の希望","尊大さや力の出ない状態を点検する"],["月","不確実性の認識","揺らぐ状況や小さな誤りを一つずつ確かめる"],["太陽","成果の共有","喜びや満足を小さく受け取り、成果を分かち合う"],["審判","再評価と再出発","決断を検討し、弱気や単純化にも注意する"],["世界","一区切りと完成","固定化や停滞している条件を点検する"]
];
const suits=[
{name:"ワンド",symbol:"♜",theme:"行動・挑戦",positive:"意欲を具体的な一歩につなげる",caution:"勢いに任せて資金を動かさない"},
{name:"カップ",symbol:"♡",theme:"感情・人間関係",positive:"気持ちと人との縁を丁寧に扱う",caution:"気分だけでお金を使わない"},
{name:"ソード",symbol:"⚔",theme:"情報・判断",positive:"条件と数字を確かめる",caution:"考え過ぎや早合点に注意する"},
{name:"ペンタクル",symbol:"◈",theme:"資産・実務",positive:"収支や資源を着実に整える",caution:"目先の損得だけに縛られない"}];
const ranks=["エース","2","3","4","5","6","7","8","9","10","ペイジ","ナイト","クイーン","キング"];
export const DECK=[
...majors.map(([name,positive,caution],number)=>({id:"major-"+number,name,group:"大アルカナ",symbol:"✦",positive,caution,theme:"人生の節目と選択"})),
...suits.flatMap((s,si)=>ranks.map((rank,ri)=>({id:"minor-"+si+"-"+ri,name:s.name+" "+rank,group:"小アルカナ",symbol:s.symbol,theme:s.theme+"／"+MINOR_MEANINGS[si][ri][0],positive:MINOR_MEANINGS[si][ri][0],caution:MINOR_MEANINGS[si][ri][1],uprightTone:MINOR_MEANINGS[si][ri][2],reversedTone:MINOR_MEANINGS[si][ri][3]})))
];
if(DECK.length!==78||new Set(DECK.map(x=>x.id)).size!==78)throw new Error("Invalid tarot deck");
export const SPREADS={
daily:{title:"今日の金運",positions:["今日のメッセージ"],description:"1枚引き。今日のお金との付き合い方を象徴的に読み解きます。"},
personal:{title:"個人財運の流れ",positions:["いまの状況","向き合う課題","今日の一手"],description:"3枚引き。状況・課題・行動を整理するための鑑定です。"},
world:{title:"世界経済の象徴",positions:["現状","成長の象徴","注意点","転換の象徴","長期の視点"],description:"5枚引き。経済についての象徴的な内省で、実際の景気予測ではありません。"}
};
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
  message:POSITION_CONTEXT[position]?POSITION_CONTEXT[position]+'、'+meaning:meaning,method:TAROT_METHOD.id};
}
// A tarot verdict is computed only from drawn cards and their spread positions.
const BRIGHT_MAJORS = new Set([1,3,4,6,7,8,11,14,17,19,20,21]);
const CHALLENGE_MAJORS = new Set([12,13,15,16,18]);
const REVERSED_MAJOR_TONES=[-1,-1,-1,0,0,0,-1,-1,-1,-1,1,-1,-1,-1,-1,-1,-1,-1,0,1,0,0];
function cardDirection(item){
 const c=validateCard(item);
 if(c.group==='小アルカナ')return item.reversed?c.reversedTone:c.uprightTone;
 const major=Number(item.id.slice(6));
 if(item.reversed)return REVERSED_MAJOR_TONES[major];
 return BRIGHT_MAJORS.has(major)?1:CHALLENGE_MAJORS.has(major)?-1:0;
}
export function tarotVerdict(type,items){
  if(!Object.hasOwn(SPREADS,type)||!Array.isArray(items)||items.length!==SPREADS[type].positions.length)throw new Error('Invalid tarot spread');
  if(new Set(items.map(item=>item?.id)).size!==items.length)throw new Error('Duplicate tarot card');
  const weights={daily:[2],personal:[2,0,1],world:[2,0,0,1,1]}[type];
  const total=items.reduce((sum,item,index)=>{
    if(!DECK.some(card=>card.id===item.id)||typeof item.reversed!=='boolean')throw new Error('Invalid tarot card');
    return sum+cardDirection(item)*weights[index];
  },0);
  const mode=total>=2?'good':total<=-2?'caution':'mixed';
  const subject=type==='world'?'世界経済運':type==='personal'?'個人財運':'今日の金運';
  const phrases={
    good:['吉',subject+'は吉。前進の流れが勝る。','良い兆しが強い。準備を整え、次の一歩を具体化して。'],
    caution:['凶',subject+'は凶。無理な拡大は禁物。','警戒のカードが優勢。衝動を止め、守るべき条件を確認して。'],
    mixed:['半吉半凶',subject+'は半吉半凶。勝負を急ぐな。','好機と注意が混じる流れ。まず状況を整理し、条件を比べて。']
  };
  const [label,headline,action]=phrases[mode];
  const card=DECK.find(x=>x.id===items[0].id);
  const contributions=items.map((item,index)=>({position:SPREADS[type].positions[index],card:validateCard(item).name,weight:weights[index],tone:cardDirection(item)}));
  return {mode,label,headline,action,method:TAROT_METHOD.id,contributions,reason:'主な象徴：'+card.name+'（'+(items[0].reversed?'逆位置':'正位置')+'）。'+
    (items.length>1?'吉凶の集計位置：'+contributions.filter(x=>x.weight).map(x=>x.position).join('・')+'。課題・注意の位置は助言として別に読みます。':'このカードの意味を中心に鑑定しました。')+' '+TAROT_METHOD.scoringPolicy};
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
const evidence=document.getElementById("evidence");evidence.replaceChildren();readings.forEach(r=>evidence.append(node("p",r.position+"："+r.card.name+"／"+r.orientation+"／"+r.card.theme+"。採用した象意："+r.message)));
document.getElementById("results").scrollIntoView({behavior:"smooth",block:"start"});
}
if(typeof document!=="undefined" && document.getElementById("draw")){
if('serviceWorker'in navigator)navigator.serviceWorker.register(new URL('../../service-worker.js',import.meta.url)).catch(()=>{});
let chosen="daily";const buttons=[...document.querySelectorAll("[data-spread]")];
function select(type){chosen=type;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.spread===type)));document.getElementById("description").textContent=SPREADS[type].description;document.getElementById("results").hidden=true}
buttons.forEach(b=>b.addEventListener("click",()=>select(b.dataset.spread)));document.getElementById("draw").addEventListener("click",()=>render(chosen,chosen==="daily"?getDaily():drawCards(SPREADS[chosen].positions.length)));select(chosen)}
