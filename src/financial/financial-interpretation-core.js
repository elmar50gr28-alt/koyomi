import {FINANCIAL_THEMES,FINANCIAL_FOCUSES,FINANCIAL_SCOPE_ACTIONS,FINANCIAL_INTERPRETATION_POLICY} from './financial-interpretation-rules.js';
const METHOD_LABELS=Object.freeze({astrology:'西洋占星術','company-astrology':'企業基準日の占星術',numerology:'コード数秘（独自方式）',tarot:'タロット'});
const clean=value=>typeof value==='string'?value.replace(/[\r\n\u0000-\u001f]/g,' ').trim().slice(0,240):'';
const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const forbidden=/\d\s*[%％]|必ず|絶対|確実に|買い推奨|売り推奨|株価.{0,15}(上がる|下がる|上昇する|下落する)/;
function contextOf(input){
 const scope=input.subject?.scope||'person';
 if(!['person','company','market'].includes(scope))throw new Error('invalid-subject');
 const subject={scope,key:clean(input.subject?.key),label:clean(input.subject?.label)||({person:'お金との向き合い方',company:'選択銘柄を調べる視点',market:'市場に共通する視点'}[scope])};
 const asOfDate=input.asOfDate??null,period=input.period??null,calculatedAt=input.calculatedAt??null;
 if(asOfDate!==null&&!validDay(asOfDate))throw new Error('invalid-asof');
 if(period&&(!validDay(period.from)||!validDay(period.to)||period.from>period.to))throw new Error('invalid-period');
 if(calculatedAt!==null&&(typeof calculatedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(calculatedAt)||!validDay(calculatedAt.slice(0,10))||!Number.isFinite(Date.parse(calculatedAt))))throw new Error('invalid-calculation-time');
 return {subject,asOfDate,sourceMethodId:clean(input.sourceMethodId)||null,period:period?{from:period.from,to:period.to}:null,calculatedAt:calculatedAt===null?null:new Date(calculatedAt).toISOString()};
}
function withheld(method,issues,context=null){
 const summary='金融の鑑定文へ読み替える計算根拠が不足しているため、判定を保留します。';
 return {available:false,status:'insufficient',method,methodLabel:METHOD_LABELS[method]||'未対応の占術',policy:FINANCIAL_INTERPRETATION_POLICY.id,basis:FINANCIAL_INTERPRETATION_POLICY.basis,
  ...(context||{}),summary,body:'元の占術の入力・計算結果と対象期間を確認してください。',reason:'元の占術の入力・計算結果と対象期間を確認してください。',actions:[],checks:[],claims:[],evidence:[],issues,
  probability:null,marketDataUsed:false,limitation:FINANCIAL_INTERPRETATION_POLICY.limitation,text:summary+'\n元の占術の入力・計算結果と対象期間を確認してください。'};
}
// Input is a typed adapter result. No free-text sentiment analysis or score fitting.
export function interpretFinancialEvidence(input,{focus='general'}={}){
 const method=input?.method;let context;
 try{context=contextOf(input||{});}catch(error){return withheld(method,[error.message]);}
 if(!Object.hasOwn(METHOD_LABELS,method))return withheld(method,['unsupported-method'],context);
 if(!Object.hasOwn(FINANCIAL_FOCUSES,focus))return withheld(method,['unsupported-focus'],context);
 if(!['good','caution','mixed'].includes(input.mode))return withheld(method,['invalid-source-mode'],context);
 if(!Array.isArray(input.evidence)||!input.evidence.length||input.evidence.length>200)return withheld(method,['missing-evidence'],context);
 const facts=[];const ids=new Set();
 for(const item of input.evidence){
  if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id)||!Object.hasOwn(FINANCIAL_THEMES,item.theme)||![-1,0,1].includes(item.tone)||
    !Number.isFinite(item.weight)||item.weight<0||item.weight>100000||!clean(item.source)||forbidden.test(item.source))return withheld(method,['invalid-evidence'],context);
  ids.add(item.id);facts.push({id:item.id,theme:item.theme,tone:item.tone,weight:item.weight,source:clean(item.source),role:item.weight===0?'advice':'judgment',score:item.tone*item.weight});
 }
 const used=facts.filter(f=>f.weight>0),score=used.reduce((sum,f)=>sum+f.score,0);
 if(!used.length)return withheld(method,['missing-judgment-evidence'],context);
 if((input.sourceScore!==undefined&&(!Number.isFinite(input.sourceScore)||Math.abs(input.sourceScore-score)>1e-8))||
    (input.mode==='good'&&score<=0)||(input.mode==='caution'&&score>=0))return withheld(method,['source-judgment-conflict'],context);
 const supports=used.filter(f=>f.tone>0),cautions=used.filter(f=>f.tone<0);
 const status=input.mode==='good'?'supportive':input.mode==='caution'?'cautious':supports.length&&cautions.length?'mixed':'neutral';
 const modeText={supportive:'支えになる象徴を、条件を整える視点として読みます。',cautious:'注意する象徴を、負担や前提を点検する視点として読みます。',mixed:'支えと注意の象徴が併存しています。両側の条件を分けて確かめます。',neutral:'強い吉凶にまとめず、お金に関して確認する観点として読みます。'}[status];
 // Stable ties preserve the calculator's order (orb/position), not card IDs.
 const rank=(a,b)=>Math.abs(b.score)-Math.abs(a.score);
 const sign=input.mode==='good'?1:input.mode==='caution'?-1:0;
 let primary=[...used].filter(f=>!sign||f.tone===sign).sort(rank).slice(0,2);
 if(status==='mixed')primary=[[...supports].sort(rank)[0],[...cautions].sort(rank)[0]];
 const counter=sign?[...used].filter(f=>f.tone===-sign).sort(rank).slice(0,1):[];
 const selected=[...primary,...counter,...facts.filter(f=>f.role==='advice')];
 const claims=[];
 const add=(kind,text,evidenceIds,ruleId)=>{const claim={id:'claim-'+(claims.length+1),kind,text,evidenceIds,ruleId};claims.push(claim);return claim;};
 add('summary',modeText,used.map(f=>f.id),'source-mode.'+input.mode);
 for(const f of selected){
  const theme=FINANCIAL_THEMES[f.theme];
  const financial=f.tone>0?theme.support:f.tone<0?theme.caution:theme.neutral;
  const role=f.role==='advice'?'吉凶の集計に加えない助言として':counter.includes(f)?'一方、反対の象徴として':'占術上は';
  const sentence=f.tone>0?'金融面では、'+financial+'という視点へ読み替えます。':f.tone<0?'金融面では、'+financial+'を点検する象徴として読みます。':'金融面では、'+financial+'を整理する観点として読みます。';
  add(f.role==='advice'?'advice':counter.includes(f)?'counter':'interpretation',role+'「'+f.source+'」を採用します。'+sentence,[f.id],method+'.'+f.theme+'.'+f.tone);
 }
 const actionFacts=[];const themes=new Set();
 for(const f of [primary[0],counter[0]||primary[1],...selected].filter(Boolean)){if(!themes.has(f.theme)){themes.add(f.theme);actionFacts.push(f);}if(actionFacts.length===2)break;}
 const chosenFocus=FINANCIAL_FOCUSES[focus];
 const scopeActions=FINANCIAL_SCOPE_ACTIONS[context.subject.scope];
 const focusTheme={cashflow:'cashflow',contracts:'agreement',research:'information'}[focus];
 const focusAction=chosenFocus?(scopeActions?.[focusTheme]||chosenFocus.action):null;
 const actions=actionFacts.map(f=>add('action',chosenFocus?'「'+FINANCIAL_THEMES[f.theme].label+'」を'+chosenFocus.label+'の面で確かめるため、'+focusAction+'。':(scopeActions?.[f.theme]||FINANCIAL_THEMES[f.theme].action)+'。',selected.filter(item=>item.theme===f.theme).map(item=>item.id),'action.'+context.subject.scope+'.'+focus+'.'+f.theme));
 const checks=[];const seenChecks=new Set();
 for(const f of actionFacts)for(const check of FINANCIAL_THEMES[f.theme].checks){
  if(!seenChecks.has(check)){seenChecks.add(check);checks.push(add('check',(context.subject.scope==='person'?'':'公表資料で確認：')+check,selected.filter(item=>item.theme===f.theme).map(item=>item.id),'check.'+context.subject.scope+'.'+f.theme));}
 }
 const methodLabel=METHOD_LABELS[method],scopeNote=method==='numerology'?'証券コードの識別子を使った独自の象徴計算です。企業の実態を計算した結果ではありません。':method==='astrology'?'市場に共通する天体の象徴です。個別銘柄固有の根拠ではありません。':method==='tarot'?'抽選されたカードの象徴です。銘柄別の市場データは使っていません。':'入力された企業基準日の天体関係を、仮時刻で読んだ象徴です。';
 const summary=methodLabel+'では、'+modeText;
 const body=claims.filter(c=>['interpretation','counter','advice'].includes(c.kind)).map(c=>c.text).join('\n');
 const reason='採用した根拠：'+selected.map(f=>f.source).join(' ／ ');
 const heading=context.subject.label+(context.asOfDate?' ／ 鑑定基準日 '+context.asOfDate:' ／ 基準日未指定')+(context.period?' ／ 対象 '+context.period.from+'〜'+context.period.to:'')+(context.calculatedAt?' ／ 計算時点 '+context.calculatedAt:'');
 return {available:true,status,method,methodLabel,policy:FINANCIAL_INTERPRETATION_POLICY.id,basis:FINANCIAL_INTERPRETATION_POLICY.basis,...context,summary,body,reason,actions,checks,claims,evidence:facts,issues:[],
  sourceMode:input.mode,sourceScore:input.sourceScore??null,normalizedScore:score,probability:null,marketDataUsed:false,limitation:scopeNote+' '+FINANCIAL_INTERPRETATION_POLICY.limitation,
  text:[heading,summary,body,'確認する一手：'+actions.map(c=>c.text).join(' '),'確認資料・条件：'+checks.map(c=>c.text).join('、'),scopeNote,FINANCIAL_INTERPRETATION_POLICY.limitation].join('\n')};
}
// Different methods keep separate scales. Agreement never becomes a probability.
export function combineFinancialInterpretations(readings){
 const sections=Array.isArray(readings)?readings.filter(Boolean).map(r=>r.policy===FINANCIAL_INTERPRETATION_POLICY.id&&typeof r.text==='string'&&(!r.available||(r.subject&&Array.isArray(r.claims)&&Array.isArray(r.evidence)))?r:withheld(null,['invalid-translation-result'])):[];
 const available=sections.filter(r=>r.available);
 if(!available.length)return {available:false,status:'insufficient',sections,text:'読み替えに使える計算根拠がありません。',probability:null};
 const first=available[0];
 const aligned=available.length===1||!!first.subject.key&&!!first.asOfDate&&available.every(r=>r.subject.scope===first.subject.scope&&r.subject.key===first.subject.key&&r.asOfDate===first.asOfDate&&r.calculatedAt===first.calculatedAt&&JSON.stringify(r.period)===JSON.stringify(first.period));
 const diverse=available.some(r=>r.status==='supportive')&&available.some(r=>r.status==='cautious');
 const status=!aligned?'separate-contexts':diverse?'divergent':available.length<sections.length?'partial':'parallel';
 const hasWithheld=available.length<sections.length;
 const summary=(status==='partial'?'利用できる見立てを別に読みます。':status==='separate-contexts'?'対象・基準日・期間をそろえられないため、各鑑定を別々に読みます。':diverse?'占術の見立てが分かれています。支えと注意の根拠を分けて確認してください。':'各占術の見立てを、別々の根拠として読みます。')+(hasWithheld?' 一部の占術は材料不足で読み替えを保留しています。':'');
 return {available:true,status,hasWithheld,sections,summary,probability:null,text:[summary,...sections.map(r=>r.text)].join('\n\n')};
}
