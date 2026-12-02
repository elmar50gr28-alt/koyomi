export function contextText(context){
 const person=context.name?.trim()||'人物未選択';
 return {person,date:context.date||'日付未選択',notice:context.stale?'人物・条件・日付が変更されています。表示中の結果を更新するには再鑑定してください。':context.resultDate?'表示中の結果：'+context.resultName+' ／ '+context.resultDate:'人物と日付を確認して鑑定してください。'};
}
export function setupReadingContext({document,window}){
 if(document.getElementById('reading-context'))return;
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const bar=make('section');bar.id='reading-context';bar.hidden=true;bar.className='reading-context';bar.setAttribute('aria-label','鑑定する人物と基準日');
 const heading=make('h2','鑑定する人物・基準日'),person=make('span'),date=make('span'),notice=make('p');notice.setAttribute('role','status');
 const changePerson=make('button','人物を変更'),changeDate=make('button','日付を変更');changePerson.type=changeDate.type='button';
 bar.append(heading,person,changePerson,date,changeDate,notice);
 function sync(){const api=window.KOYOMI_APP_NAVIGATION;if(!api?.context)return;const c=api.context(),text=contextText(c);bar.hidden=!['personal','calendar'].includes(c.page);person.textContent='人物：'+text.person;date.textContent='基準日：'+text.date;notice.textContent=text.notice;bar.classList.toggle('reading-context-stale',Boolean(c.stale));}
 changePerson.addEventListener('click',()=>window.KOYOMI_APP_NAVIGATION?.changePerson());
 changeDate.addEventListener('click',()=>window.KOYOMI_APP_NAVIGATION?.changeReadingDate());
 for(const event of ['koyomi:app-ready','koyomi:page-change','koyomi:reading-context'])window.addEventListener(event,sync);
 document.addEventListener('input',sync);document.addEventListener('change',sync);
 const host=document.getElementById('kn-toolbar');if(host)host.after(bar);else document.body.prepend(bar);sync();
}
if(typeof document!=='undefined')setupReadingContext({document,window});
