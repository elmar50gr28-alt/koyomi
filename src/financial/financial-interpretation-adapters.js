import {COMPANY_ASTROLOGY_POLICY,companyPeriodMood,summarizeCompanyEvidence} from './company-astrology-rules.js';
import {interpretFinancialEvidence,combineFinancialInterpretations} from './financial-interpretation-core.js';
import {BODY_FINANCE_THEME,NUMBER_FINANCE_THEME,tarotFinanceTheme} from './financial-interpretation-rules.js';
import {BODY_LABELS,ASPECT_DEFINITIONS,interpretEconomy} from './astrology-core.js';
import {MAJOR_MEANINGS,MINOR_MEANINGS,SPREADS,TAROT_METHOD,tarotModeForScore} from './tarot-card-meanings.js';
import {CYCLE_THEMES,NUMEROLOGY_CYCLE_META,codeCycleNumbers} from './code-numerology-symbols.js';
import {financialDateKey} from './financial-time.js';
import {skyFactorExplanation,economicSkyOverview,synthesizeEconomicSky} from './financial-interpretation-language.js';
const aspects=Object.fromEntries(ASPECT_DEFINITIONS.map(a=>[a.id,a.label]));
const modes={'吉':'good','慎重':'caution','平':'mixed'};
function input(method,mode,evidence,context,sourceScore,sourceMethodId){return {...context,method,mode,evidence,sourceScore,sourceMethodId};}
export function translateSkyFinancialReading(sky,context={},options){
 const factors=Array.isArray(sky?.verdict?.factors)?sky.verdict.factors:[],aspectInputs=[],retrogradeInputs=[],seen=new Set();
 const evidence=factors.flatMap(f=>{
  if(!f||!Array.isArray(f.bodies)||!f.bodies.every(b=>Object.hasOwn(BODY_LABELS,b)))return [];
  const key=f.kind+':'+[...f.bodies].sort().join(':')+':'+(f.aspect||'');
  if(seen.has(key)||new Set(f.bodies).size!==f.bodies.length)return [];seen.add(key);
  let canonical;
  if(f.kind==='aspect'&&f.bodies.length===2){
   const spec=ASPECT_DEFINITIONS.find(a=>a.id===f.aspect);
   if(!spec||!Number.isFinite(f.orb)||f.orb<0||f.orb>spec.orb)return [];
   const aspect={bodies:f.bodies,type:f.aspect,orb:f.orb,label:f.bodies.map(b=>BODY_LABELS[b]).join('と'),aspect:spec.label};
   canonical=interpretEconomy([aspect],[],{label:''}).factors[0];aspectInputs.push(aspect);
  }else if(f.kind==='retrograde'&&f.bodies.length===1){
   const transit={body:f.bodies[0],label:BODY_LABELS[f.bodies[0]]};
   canonical=interpretEconomy([],[transit],{label:''}).factors[0];retrogradeInputs.push(transit);
  }
  if(!canonical||f.direction!==canonical.direction||f.strength!==canonical.strength)return [];
  const body=['Mercury','Saturn','Jupiter','Venus','Mars','Uranus','Neptune','Pluto','Sun','Moon'].find(b=>f.bodies.includes(b));
  const source=f.kind==='retrograde'&&f.bodies.length===1?BODY_LABELS[f.bodies[0]]+'の逆行':f.kind==='aspect'&&f.bodies.length===2&&Object.hasOwn(aspects,f.aspect)?f.bodies.map(b=>BODY_LABELS[b]).join('と')+'の'+aspects[f.aspect]:null;
  return source?[{id:f.id,theme:BODY_FINANCE_THEME[body],tone:f.direction,weight:f.strength,source}]:[];
 });
 const canonical=interpretEconomy(aspectInputs,retrogradeInputs,{label:''});
 let instantMatches=true;
 if(sky?.calendarTimeZone!=null){try{instantMatches=financialDateKey(new Date(sky.calculatedAt),sky.calendarTimeZone)===sky.date;}catch{instantMatches=false;}}
 const valid=instantMatches&&evidence.length===factors.length&&Number.isFinite(sky?.verdict?.score)&&sky.verdict.mode===canonical.mode&&
  (context.asOfDate==null||context.asOfDate===sky.date)&&(!context.period||(context.period.from===sky.date&&context.period.to===sky.date));
 const result=interpretFinancialEvidence(input('astrology',sky?.verdict?.mode,valid?evidence:[],{...context,subject:{scope:'market',key:'shared-sky',label:context.subject?.scope==='market'?context.subject.label:'市場に共通する金融の視点'},asOfDate:sky?.date,calculatedAt:sky?.calculatedAt},sky?.verdict?.score,sky?.meta?.schemaId),options);
 if(!result.available)return result;
 const claims=result.claims.map(claim=>{
  if(!claim.reading)return claim;
  const factor=factors.find(f=>claim.evidenceIds.includes(f.id));
  const detail=factor?skyFactorExplanation(factor,BODY_LABELS,aspects):'';
  return {...claim,reading:claim.reading+detail,text:claim.text+detail,ruleId:claim.ruleId+'.sky-depth-v1'};
 });
 const narrative=claims.filter(c=>c.reading),body=narrative.map(c=>c.text).join('\n\n');
 const economicOverview=economicSkyOverview(result,factors);
 return {...result,claims,body,reading:narrative.map(c=>c.reading).join('\n\n'),text:result.text.replace(result.body,body),economicOverview,economicSynthesis:synthesizeEconomicSky(result,economicOverview)};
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
 const spec=Object.hasOwn(SPREADS,spread)?SPREADS[spread]:null,evidence=[];const contributions=Array.isArray(verdict?.contributions)?verdict.contributions:[];let valid=!!spec&&contributions.length===spec.positions.length&&Number.isFinite(verdict?.score)&&verdict.mode===tarotModeForScore(verdict.score)&&new Set(contributions.map(f=>f?.id)).size===contributions.length;
 for(const [i,f]of contributions.entries()){
  if(!f){valid=false;continue;}
  const reversed=f.orientation==='逆位置',card=tarotCard(f.id,reversed);
  if(!card||!['正位置','逆位置'].includes(f.orientation)||f.meaning!==card.meaning||f.tone!==card.tone||f.weight!==spec?.weights[i]||f.score!==card.tone*f.weight||f.position!==spec?.positions[i]){valid=false;continue;}
  evidence.push({id:'tarot:'+f.id+':'+i,theme:tarotFinanceTheme(f.id,reversed),tone:card.tone,weight:f.weight,source:f.position+'の'+card.name+'（'+f.orientation+'、象意：'+card.meaning+'）'});
 }
 if(spread==='daily'&&context.period&&(context.period.from!==context.asOfDate||context.period.to!==context.asOfDate))valid=false;
 return interpretFinancialEvidence(input('tarot',verdict?.mode,valid?evidence:[],context,verdict?.score,TAROT_METHOD.id),options);
}
export function translateNumerologyFinancialReading(cycle,context={},options){
 let expected;
 try{expected=codeCycleNumbers(cycle?.ticker,cycle?.anchorDate,cycle?.periodOffset);}catch{}
 const definition=CYCLE_THEMES[cycle?.number];
 const samePeriod=(a,b)=>a?.from===b?.from&&a?.to===b?.to;
 const valid=expected&&Object.keys(expected).every(k=>k==='period'?samePeriod(cycle.period,expected.period):cycle[k]===expected[k])&&
  cycle.methodId===NUMEROLOGY_CYCLE_META.id&&definition&&definition.mood===cycle.mood&&
  (!context.subject||(context.subject.scope==='company'&&context.subject.key===expected.ticker))&&
  (context.asOfDate==null||context.asOfDate===expected.anchorDate)&&(!context.period||samePeriod(context.period,expected.period));
 const boundContext=expected?{...context,subject:{scope:'company',key:expected.ticker,label:context.subject?.label||expected.ticker+'のコード数秘'},asOfDate:expected.anchorDate,period:expected.period}:context;
 const mode=modes[cycle?.mood];
 const evidence=valid?[{id:'code-cycle:'+cycle.number,theme:NUMBER_FINANCE_THEME[cycle.number],tone:mode==='good'?1:mode==='caution'?-1:0,weight:1,source:'証券コード'+expected.ticker+'のコード数秘：基礎数'+expected.coreNumber+'＋加重数'+expected.positionRoot+'＋基準日数'+expected.dateRoot+'＋区間補正'+expected.periodOffset+'＝'+expected.sum+' → 今期の数'+cycle.number+'『'+definition.title+'』'}]:[];
 return interpretFinancialEvidence(input('numerology',mode,evidence,boundContext,undefined,NUMEROLOGY_CYCLE_META.id),options);
}
export function translateStockFinancialReading(reading,period,options){
 if(!reading?.stock?.code||!period?.codeCycle)return combineFinancialInterpretations([interpretFinancialEvidence({method:'numerology',mode:'mixed',evidence:[]})]);
 const context={subject:{scope:'company',key:reading.stock.code,label:reading.stock.code+' '+reading.stock.name+'を調べる視点'},asOfDate:reading.asOfDate,period:{from:period.from,to:period.to}};
 const numerology=translateNumerologyFinancialReading(period.codeCycle,context,options);
 if(!period.companySpecific)return combineFinancialInterpretations([numerology]);
 const sourceContext=period.astrologyContext;
 const contextValid=sourceContext&&sourceContext.asOfDate===reading.asOfDate&&sourceContext.referenceDate===reading.referenceDate&&sourceContext.referenceType===reading.referenceType&&
  sourceContext.from===period.from&&sourceContext.to===period.to&&sourceContext.time==='12:00'&&sourceContext.timeZone==='UTC'&&sourceContext.ruleId===COMPANY_ASTROLOGY_POLICY.id&&period.scanDays===30;
 const factors=Array.isArray(period.astrologyEvidence)?period.astrologyEvidence:[];
 const verified=summarizeCompanyEvidence(factors,period.from,period.to);
 const summaryValid=verified&&period.astrologySummary&&Object.keys(verified).every(k=>period.astrologySummary[k]===verified[k])&&companyPeriodMood(verified.averageScore)===period.mood;
 const evidence=factors.flatMap(f=>{
  if(!f||!Object.hasOwn(BODY_LABELS,f.transitBody)||!Object.hasOwn(BODY_LABELS,f.natalBody)||!Object.hasOwn(aspects,f.aspect)||!Number.isFinite(f.totalScore)||![-1,0,1].includes(f.score)||Math.abs(f.totalScore-f.score*f.days)>1e-8||!Number.isInteger(f.days)||f.days<1||f.days>period.scanDays||!Number.isFinite(period.scanDays)||period.scanDays<=0)return [];
  return [{id:'company:'+f.transitBody+':'+f.natalBody+':'+f.aspect,theme:BODY_FINANCE_THEME[f.transitBody],tone:Math.sign(f.totalScore),weight:f.days/period.scanDays,
   source:BODY_LABELS[f.transitBody]+'の企業基準日の'+BODY_LABELS[f.natalBody]+'への'+aspects[f.aspect]+'（該当'+f.days+'日、角度のずれが最小の日'+f.date+'）'}];
 });
 const astrology=interpretFinancialEvidence(input('company-astrology',modes[period.mood],contextValid&&summaryValid&&evidence.length===factors.length&&Number.isFinite(period.astrologyScore)?evidence:[],context,period.astrologyScore,reading.meta?.id),options);
 return combineFinancialInterpretations([astrology,numerology]);
}
