(function(root){
 'use strict';
 function captureForm(doc){
  const value=id=>doc?.getElementById(id)?.value;
  return root.KOYOMI_ASTROLOGY_BIRTH_CONTEXT?.capture({birthDate:value('birthDate'),birthTime:value('birthTime'),lat:value('latitude'),lon:value('longitude')},{timeAccuracy:value('birthTimeAccuracy'),utcOffset:value('timezoneOffset')});
 }
 function apply(result,doc){
  if(!result?.astro||!doc)return;
  const api=root.KOYOMI_ASTROLOGY_BIRTH_CONTEXT,context=result.astro.birthContext,current=captureForm(doc);
  if(api?.assess(context,current).available)return;
  const text=api?api.withheldReading(context,current):'【判定保留】\n出生情報の確認機能を読み込めません。再読み込みしてから再鑑定してください。';
  if(result.divinations)result.divinations.astrology=text;
  const reading=doc.getElementById('astrologyReading');if(reading)reading.textContent=text;
  const meta=doc.getElementById('astrologyMeta');if(meta)meta.textContent='出生情報の確認が必要です。詳細鑑定は判定保留です。';
  for(const id of ['astroAngles','astroDetails','astroBalance','aspectList','transitList']){
   const node=doc.getElementById(id);if(node)node.textContent='出生情報が揃っていないため、この専門データは判定保留です。';
  }
  const table=doc.getElementById('astroHouseTable');
  if(table){const row=doc.createElement('tr'),cell=doc.createElement('td');cell.colSpan=4;cell.textContent='出生時刻・出生地・時差を確認すると表示できます。';row.appendChild(cell);table.replaceChildren(row);}
 }
 root.KOYOMI_ASTROLOGY_BIRTH_UI=Object.freeze({apply,captureForm});
})(typeof globalThis!=='undefined'?globalThis:this);
