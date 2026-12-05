import {interpretFinancialEvidence,combineFinancialInterpretations} from './financial-interpretation-core.js';
import {BODY_FINANCE_THEME,NUMBER_FINANCE_THEME,tarotFinanceTheme} from './financial-interpretation-rules.js';
import {BODY_LABELS,ASPECT_DEFINITIONS} from './astrology-core.js';
import {MAJOR_MEANINGS,MINOR_MEANINGS,SPREADS,TAROT_METHOD} from './tarot-card-meanings.js';
import {CYCLE_THEMES,NUMEROLOGY_CYCLE_META} from './code-numerology-symbols.js';
const aspects=Object.fromEntries(ASPECT_DEFINITIONS.map(a=>[a.id,a.label]));
const modes={'吉':'good','慎重':'caution','平':'mixed'};
function input(method,mode,evidence,context,sourceScore,sourceMethodId){return {...context,method,mode,evidence,sourceScore,sourceMethodId};}
export function translateSkyFinancialReading(sky,context={},options){
 const evidence=(Array.isArray(sky?.verdict?.factors)?sky.verdict.factors:[]).flatMap(f=>{
  if(!f||!Array.isArray(f.bodies)||!f.bodies.every(b=>Object.hasOwn(BODY_LABELS,b)))return [];
  const body=['Mercury','Saturn','Jupiter','Venus','Mars','Uranus','Neptune','Pluto','Sun','Moon'].find(b=>f.bodies.includes(b));
  const source=f.kind==='retrograde'&&f.bodies.length===1?BODY_LABELS[f.bodies[0]]+'の逆行':f.kind==='aspect'&&f.bodies.length===2&&Object.hasOwn(aspects,f.aspect)?f.bodies.map(b=>BODY_LABELS[b]).join('と')+'の'+aspects[f.aspect]:null;
  return source?[{id:f.id,theme:BODY_FINANCE_THEME[body],tone:f.direction,weight:f.strength,source}]:[];
 });
 return interpretFinancialEvidence(input('astrology',sky?.verdict?.mode,evidence,{...context,subject:{scope:'market',key:'shared-sky',label:context.subject?.scope==='market'?context.subject.label:'市場に共通する金融の視点'},asOfDate:sky?.date,calculatedAt:sky?.calculatedAt},sky?.verdict?.score,sky?.meta?.schemaId),options);
}
function tarotCard(id,reversed){
 const major=/^major-(\d+)$/.exec(id||'');
 if(major&&id!=='major-'+Number(major[1]))return null;
 if(major){const row=MAJOR_MEANINGS[Number(major[1])];return row?{name:row[0],meaning:row[reversed?2:1],tone:row[reversed?4:3]}:null;}
 const minor=/^minor-([0-3])-(\d+)$/.exec(id||'');if(!minor)return null;
 const suit=Number(minor[1]),rank=Number(minor[2]);if(id!=='minor-'+suit+'-'+rank)return null;const row=MINOR_MEANINGS[suit]?.[rank];
 return row?{name:['ワンド','カップ','ソード','ペンタクル'][suit]+' '+['エース','2','3','4','5','6','7','8','9','10','ペイジ','ナイト','クイーン','キング'][rank],meaning:row[reversed?1:0],tone:row[reversed?3:2]}:null;
}
export function translateTarotFinancialReading(verdict,{spread='daily',...context}={},options){
 context={...context,subject:context.subject||{scope:spread==='world'?'market':'person',key:spread,label:SPREADS[spread]?.title}};
 const spec=Object.hasOwn(SPREADS,spread)?SPREADS[spread]:null,evidence=[];const contributions=Array.isArray(verdict?.contributions)?verdict.contributions:[];let valid=!!spec&&contributions.length===spec.positions.length;
 for(const [i,f]of contributions.entries()){
  if(!f){valid=false;continue;}
  const reversed=f.orientation==='逆位置',card=tarotCard(f.id,reversed);
  if(!card||!['正位置','逆位置'].includes(f.orientation)||f.meaning!==card.meaning||f.tone!==card.tone||f.weight!==spec?.weights[i]||f.position!==spec?.positions[i]){valid=false;continue;}
  evidence.push({id:'tarot:'+f.id+':'+i,theme:tarotFinanceTheme(f.id,reversed),tone:card.tone,weight:f.weight,source:f.position+'の'+card.name+'（'+f.orientation+'、象意：'+card.meaning+'）'});
 }
 if(spread==='daily'&&context.period&&(context.period.from!==context.asOfDate||context.period.to!==context.asOfDate))valid=false;
 return interpretFinancialEvidence(input('tarot',verdict?.mode,valid?evidence:[],context,verdict?.score,TAROT_METHOD.id),options);
}
export function translateNumerologyFinancialReading(cycle,context={},options){
 const definition=CYCLE_THEMES[cycle?.number];
 const valid=Number.isInteger(cycle?.number)&&definition&&definition.mood===cycle.mood;
 const mode=modes[cycle?.mood];
 const evidence=valid?[{id:'code-cycle:'+cycle.number,theme:NUMBER_FINANCE_THEME[cycle.number],tone:mode==='good'?1:mode==='caution'?-1:0,weight:1,source:'コード数秘の今期の数'+cycle.number+'『'+definition.title+'』'}]:[];
 return interpretFinancialEvidence(input('numerology',mode,evidence,context,undefined,NUMEROLOGY_CYCLE_META.id),options);
}
export function translateStockFinancialReading(reading,period,options){
 if(!reading?.stock?.code||!period?.codeCycle)return combineFinancialInterpretations([interpretFinancialEvidence({method:'numerology',mode:'mixed',evidence:[]})]);
 const context={subject:{scope:'company',key:reading.stock.code,label:reading.stock.code+' '+reading.stock.name+'を調べる視点'},asOfDate:reading.asOfDate,period:{from:period.from,to:period.to}};
 const numerology=translateNumerologyFinancialReading(period.codeCycle,context,options);
 if(!period.companySpecific)return combineFinancialInterpretations([numerology]);
 const evidence=(Array.isArray(period.astrologyEvidence)?period.astrologyEvidence:[]).flatMap(f=>{
  if(!f||!Object.hasOwn(BODY_LABELS,f.transitBody)||!Object.hasOwn(BODY_LABELS,f.natalBody)||!Object.hasOwn(aspects,f.aspect)||!Number.isFinite(f.totalScore)||![-1,0,1].includes(f.score)||Math.abs(f.totalScore-f.score*f.days)>1e-8||!Number.isInteger(f.days)||f.days<1||f.days>period.scanDays||!Number.isFinite(period.scanDays)||period.scanDays<=0)return [];
  return [{id:'company:'+f.transitBody+':'+f.natalBody+':'+f.aspect,theme:BODY_FINANCE_THEME[f.transitBody],tone:Math.sign(f.totalScore),weight:f.days/period.scanDays,
   source:BODY_LABELS[f.transitBody]+'の企業基準日の'+BODY_LABELS[f.natalBody]+'への'+aspects[f.aspect]+'（該当'+f.days+'日）'}];
 });
 const astrology=interpretFinancialEvidence(input('company-astrology',modes[period.mood],evidence,context,period.astrologyScore,reading.meta?.id),options);
 return combineFinancialInterpretations([astrology,numerology]);
}
