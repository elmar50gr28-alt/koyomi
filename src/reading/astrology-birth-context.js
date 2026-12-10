(function(root){
 'use strict';
 const number=value=>['number','string'].includes(typeof value)&&String(value).trim()!==''&&Number.isFinite(Number(value))?Number(value):null;
 function dateKey(value){
  if(typeof value?.getTime==='function')return Number.isFinite(value.getTime())?[String(value.getFullYear()).padStart(4,'0'),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-'):'';
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
  const date=new Date(value+'T12:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?value:'';
 }
 function capture(input={},options={}){
  const time=Object.hasOwn(options,'birthTime')&&options.birthTime!==input.birthTime?'':input.birthTime;
  return Object.freeze({version:1,birthDate:dateKey(input.birthDate),birthTime:typeof time==='string'?time:'',timeAccuracy:options.timeAccuracy||'unknown',latitude:number(input.lat),longitude:number(input.lon),utcOffset:number(options.utcOffset)});
 }
 function assess(context,current){
  const reasons=[];
  if(!context||context.version!==1)return {available:false,reasons:['鑑定時の出生情報を確認できません。出生情報を確認して再鑑定してください。']};
  if(!context.birthDate||dateKey(context.birthDate)!==context.birthDate)reasons.push('有効な生年月日を確認できません。');
  if(typeof context.birthTime!=='string'||!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(context.birthTime))reasons.push('出生時刻を確認できません。');
  if(context.timeAccuracy!=='exact'){const labels={within30:'出生時刻は前後30分程度の情報です。',approx:'出生時刻は概算です。',unknown:'出生時刻が不明です。'};reasons.push(Object.hasOwn(labels,context.timeAccuracy)?labels[context.timeAccuracy]:'出生時刻の確度を確認できません。');}
  if(typeof context.latitude!=='number'||!Number.isFinite(context.latitude)||Math.abs(context.latitude)>90||typeof context.longitude!=='number'||!Number.isFinite(context.longitude)||Math.abs(context.longitude)>180)reasons.push('出生地の有効な緯度・経度を確認できません。');
  if(typeof context.utcOffset!=='number'||!Number.isFinite(context.utcOffset)||Math.abs(context.utcOffset)>14)reasons.push('出生地の時差を確認できません。');
  if(arguments.length>1){const keys=['version','birthDate','birthTime','timeAccuracy','latitude','longitude','utcOffset'];if(!current||keys.some(key=>context[key]!==current[key]))reasons.push('出生情報が鑑定時と異なるか、現在の入力を確認できません。入力を確認して再鑑定してください。');}
  return {available:reasons.length===0,reasons};
 }
 function withheldReading(context,current){
  const state=arguments.length>1?assess(context,current):assess(context);
  return ['【判定保留】',...state.reasons,'本アプリでは、正確な出生時刻・出生地・時差を確認できるまで、出生時の角度や生活分野、出生図と選択日の天体の関係の詳細鑑定を保留します。','12時などの仮置きから、あなたの生活分野を確定することはありません。','分からない時刻を推測で埋めず、確認できる資料があれば入力して再鑑定してください。他の占術は、それぞれに必要な条件で鑑定できます。'].join('\n');
 }
 root.KOYOMI_ASTROLOGY_BIRTH_CONTEXT=Object.freeze({capture,assess,withheldReading});
})(typeof globalThis!=='undefined'?globalThis:this);
