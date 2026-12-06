import {shiftFinancialDay} from './financial-time.js';
// KOYOMI symbolic rules, shared by calculation and translation; not market odds.
export const COMPANY_ASTROLOGY_POLICY=Object.freeze({id:'koyomi-company-aspects-v1',orb:3,threshold:0.55,
 natalBodies:Object.freeze(['Sun','Jupiter','Saturn']),transitBodies:Object.freeze(['Jupiter','Saturn','Uranus','Mars'])});
export const COMPANY_ASPECTS=Object.freeze([
 {angle:0,label:'合',kind:'conjunction'}, {angle:60,label:'セクスタイル',kind:'sextile'},
 {angle:90,label:'スクエア',kind:'square'}, {angle:120,label:'トライン',kind:'trine'},
 {angle:180,label:'オポジション',kind:'opposition'}
].map(Object.freeze));
export function companyAspectScore(transit,natal,aspect){
 if(!COMPANY_ASTROLOGY_POLICY.transitBodies.includes(transit)||!COMPANY_ASTROLOGY_POLICY.natalBodies.includes(natal)||!COMPANY_ASPECTS.some(a=>a.kind===aspect))return null;
 if(transit==='Jupiter'&&['conjunction','trine','sextile'].includes(aspect))return 1;
 return ['Saturn','Mars','Uranus'].includes(transit)&&['square','opposition','conjunction'].includes(aspect)?-1:0;
}
export const companyPeriodMood=score=>score>=COMPANY_ASTROLOGY_POLICY.threshold?'吉':score<=-COMPANY_ASTROLOGY_POLICY.threshold?'慎重':'平';
// Reconstruct all 30 daily scores from dated factors. Quiet days remain in the
// denominator; multiple aspects on one day are points, never extra days.
export function summarizeCompanyEvidence(evidence,from,to){
 try{
  if(!Array.isArray(evidence)||evidence.length>60||shiftFinancialDay(from,29)!==to)return null;
  const days=Array.from({length:30},(_,i)=>shiftFinancialDay(from,i)),daily=new Map(days.map(d=>[d,{support:0,caution:0}])),seen=new Set(),dailyPairs=new Set();
  let neutralCount=0;
  for(const f of evidence){
   if(!f)return null;
   const score=companyAspectScore(f.transitBody,f.natalBody,f.aspect),key=f.transitBody+':'+f.natalBody+':'+f.aspect;
   if(score===null||seen.has(key)||f.score!==score||!Number.isFinite(f.orb)||f.orb<0||f.orb>COMPANY_ASTROLOGY_POLICY.orb||
    !Array.isArray(f.activeDates)||f.activeDates.length!==f.days||!Number.isInteger(f.days)||f.days<1||f.days>30||f.totalScore!==score*f.days||!f.activeDates.includes(f.date))return null;
   seen.add(key);
   for(let i=0;i<f.activeDates.length;i++){
    const date=f.activeDates[i],day=daily.get(date);
    const pair=date+':'+f.transitBody+':'+f.natalBody;
    if(!day||(i>0&&date<=f.activeDates[i-1])||dailyPairs.has(pair))return null;
    dailyPairs.add(pair);
    day.support+=Math.max(0,score);day.caution+=Math.max(0,-score);
   }
   if(score===0)neutralCount+=f.days;
  }
  const values=[...daily.values()],supportPoints=values.reduce((s,d)=>s+d.support,0),cautionPoints=values.reduce((s,d)=>s+d.caution,0);
  const totalScore=supportPoints-cautionPoints,averageScore=totalScore/30;
  const supportDays=values.filter(d=>d.support>0).length,cautionDays=values.filter(d=>d.caution>0).length;
  const opposedDays=values.filter(d=>d.support>0&&d.caution>0).length,quietDays=values.filter(d=>!d.support&&!d.caution).length;
  const state=!evidence.length?'none':supportPoints&&cautionPoints?'opposed':supportPoints||cautionPoints?'one-sided':'neutral';
  const text='占術の配点：支持'+supportPoints+'点・注意'+cautionPoints+'点、差引'+totalScore+'点÷30日＝平均'+averageScore.toFixed(3)+'点。支持のある日'+supportDays+'日・注意のある日'+cautionDays+'日（同日併存'+opposedDays+'日）、吉凶配点のない日'+quietDays+'日。件数や平均点は的中率ではありません。';
  return {state,scanDays:30,supportPoints,cautionPoints,totalScore,averageScore,supportDays,cautionDays,opposedDays,quietDays,neutralCount,text};
 }catch{return null;}
}
export function companyPeriodMessage(summary){
 if(summary.state==='none')return '対象の主要な天体関係に該当がなく、吉凶を判断する材料がありません。';
 if(summary.state==='neutral')return '天体関係は見られますが、この方式では吉凶の配点をしない中立の象徴です。';
 if(companyPeriodMood(summary.averageScore)==='平')return summary.state==='opposed'?
  '期間内に支えと注意の象徴が併存し、差引の平均は吉凶を強くまとめる基準に届いていません。材料不足と相殺を区別して読みます。':
  '一方向の象徴はありますが、30日平均は吉凶を強くまとめる基準に届いていません。';
 return companyPeriodMood(summary.averageScore)==='吉'?'占術上は発展・協調がテーマ。実際の値上がりを意味しません。':'占術上は見直し・調整がテーマ。実際の値下がりを意味しません。';
}
