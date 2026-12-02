import {NAV_ROUTES,findRoute,searchRoutes,routeURL,currentRoute,readRouteList} from './navigation-routes.js';
const FAVORITES='koyomi-nav-favorites-v1',RECENT='koyomi-nav-recent-v1';
export function setupSharedNavigation({document,window,store}={}){
 if(document.getElementById('kn-toolbar'))return;
 const base=new URL('../../',import.meta.url),make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 let current=currentRoute(window.location.href),opener=null;
 const scrolls=new Map();let favorites=readRouteList(store,FAVORITES),recent=readRouteList(store,RECENT);
 const save=(key,list)=>{try{store?.setItem(key,JSON.stringify(list));}catch{}};
 const toolbar=make('header',undefined,'kn-toolbar');toolbar.id='kn-toolbar';
 const name=make('span',current.label,'kn-current'),switcher=make('button','占術を切り替える ▾','kn-switch');switcher.type='button';switcher.setAttribute('aria-haspopup','dialog');switcher.setAttribute('aria-controls','kn-picker');toolbar.append(name,switcher);
 const dialog=make('dialog',undefined,'kn-picker');dialog.id='kn-picker';dialog.setAttribute('aria-labelledby','kn-title');
 if(typeof dialog.showModal!=='function')return;
 const top=make('div',undefined,'kn-picker-top'),title=make('h2','占術・機能を選ぶ');title.id='kn-title';
 const close=make('button','閉じる','kn-close');close.type='button';top.append(title,close);
 const searchLabel=make('label','占術名・目的で検索','kn-search-label'),search=make('input');search.type='search';search.id='kn-search';search.placeholder='例：四柱推命、相性、タロット';searchLabel.htmlFor=search.id;
 const hint=make('p','ホームに戻らず機能へ移動できます。本鑑定内の切り替えでは入力や結果を保持します。','kn-hint');
 const results=make('div',undefined,'kn-results'),announce=make('p','','kn-status');announce.setAttribute('role','status');
 dialog.append(top,searchLabel,search,hint,announce,results);
 const bottom=make('nav',undefined,'kn-bottom');bottom.setAttribute('aria-label','共通メニュー');
 const links=[];
 for(const [id,label]of [['home','ホーム'],['picker','占術一覧'],['records','記録'],['settings','設定']]){
  const element=make(id==='picker'?'button':'a',label);if(id==='picker'){element.type='button';element.setAttribute('aria-haspopup','dialog');element.setAttribute('aria-controls','kn-picker');}else{element.href=routeURL(id,base);element.dataset.knRoute=id;}
  bottom.append(element);links.push([id,element]);
 }
 function update(){name.textContent=current.label;
  for(const [id,el]of links){const active=id==='picker'?!['home','records','settings'].includes(current.id):id===current.id;el.classList.toggle('kn-active',active);if(active)el.setAttribute('aria-current',id==='picker'?'true':'page');else el.removeAttribute('aria-current');}
 }
 function render(){
  results.replaceChildren();const matches=searchRoutes(search.value);announce.textContent=matches.length+'件の占術・機能';
  function section(label,items,allowStar=true){if(!items.length)return;const group=make('section',undefined,'kn-group');group.append(make('h3',label));
   for(const r of items){const row=make('div',undefined,'kn-row'),link=make('a',r.label);link.href=routeURL(r.id,base);link.dataset.knRoute=r.id;if(r.id===current.id)link.setAttribute('aria-current','page');row.append(link);
    if(allowStar){const star=make('button',favorites.includes(r.id)?'★':'☆','kn-star');star.type='button';star.setAttribute('aria-label',r.label+'をお気に入り'+(favorites.includes(r.id)?'から外す':'に追加'));star.setAttribute('aria-pressed',String(favorites.includes(r.id)));star.addEventListener('click',()=>{favorites=favorites.includes(r.id)?favorites.filter(id=>id!==r.id):[r.id,...favorites].slice(0,12);save(FAVORITES,favorites);window.dispatchEvent?.(new Event("koyomi:navigation-change"));render();const replacement=[...results.querySelectorAll('.kn-star')].find(b=>b.getAttribute('aria-label')?.startsWith(r.label+'を'));replacement?.focus();});row.append(star);}
    group.append(row);
   }results.append(group);
  }
  if(!search.value.trim()){
   section('お気に入り',favorites.map(findRoute).filter(Boolean));section('最近使った機能',recent.map(findRoute).filter(Boolean).slice(0,4));
  }
  for(const group of [...new Set(matches.map(r=>r.group))])section(group,matches.filter(r=>r.group===group));
  if(!matches.length)results.append(make('p','一致する機能がありません。別の名前や目的で検索してください。','kn-hint'));
 }
 function openPicker(){favorites=readRouteList(store,FAVORITES);recent=readRouteList(store,RECENT);opener=document.activeElement;search.value='';render();dialog.showModal();search.focus();}
 function closePicker(restore=true){if(dialog.open)dialog.close();if(restore)opener?.focus();}
 function applyRoute(r,{restoreScroll=true}={}){
  const bridge=window.KOYOMI_APP_NAVIGATION;
  if(r.file!=='app.html'||!bridge)return false;
  bridge.open({page:r.page,target:r.target||'',panel:r.id==='records'?'readings':''});
  window.requestAnimationFrame(()=>{
   const target=r.target&&bridge.hasReading()?document.getElementById(r.target):document.getElementById(r.target?'personalForm':'page-'+r.page);
   if(restoreScroll&&scrolls.has(r.id))window.scrollTo({top:scrolls.get(r.id),behavior:'instant'});
   else{if(target?.tagName==='DETAILS')target.open=true;target?.scrollIntoView({block:'start'});}
   target?.setAttribute('tabindex','-1');target?.focus({preventScroll:true});
  });return true;
 }
 function navigate(id,event){
  const r=findRoute(id);if(!r)return;
  recent=[id,...recent.filter(x=>x!==id)].filter(x=>findRoute(x)?.group).slice(0,12);save(RECENT,recent);
  const sameApp=window.location.pathname.endsWith('/app.html')&&r.file==='app.html'&&window.KOYOMI_APP_NAVIGATION;
  if(!sameApp)return;event.preventDefault();scrolls.set(current.id,window.scrollY);current=r;closePicker(false);
  const url=new URL(window.location.href);url.searchParams.set('nav',r.id);url.hash=r.page;
  if(url.href!==window.location.href)window.history.pushState(null,'',url.href);
  applyRoute(r);update();
 }
 function delegated(event){
  if(event.defaultPrevented||event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  let link=event.target.closest?.('[data-kn-route]');
  if(!link&&window.location.pathname.endsWith('/app.html')){
   const old=event.target.closest?.('.reading-index a');const target=old?.getAttribute('href')?.slice(1);
   const r=NAV_ROUTES.find(r=>r.target===target&&target);if(r){link={dataset:{knRoute:r.id}};}
  }
  if(link)navigate(link.dataset.knRoute,event);
 }
 switcher.addEventListener('click',openPicker);links.find(([id])=>id==='picker')[1].addEventListener('click',openPicker);close.addEventListener('click',()=>closePicker());
 dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)closePicker();}});
 search.addEventListener('input',render);document.addEventListener('click',delegated);
 const sync=()=>{current=currentRoute(window.location.href);update();};
 window.addEventListener('hashchange',sync);window.addEventListener('popstate',()=>{sync();applyRoute(current);});
 window.addEventListener('koyomi:page-change',event=>{if(current.page!==event.detail.page){current=NAV_ROUTES.find(r=>r.file==='app.html'&&r.page===event.detail.page&&!r.target)||current;update();}});
 window.addEventListener('koyomi:app-ready',()=>{const r=currentRoute(window.location.href);if(new URL(window.location.href).searchParams.has('nav')){current=r;applyRoute(r,{restoreScroll:false});update();}});
 const editing=()=>{const el=document.activeElement;const input=el?.matches?.('textarea,[contenteditable="true"],input:not([type="button"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="submit"]):not([type="file"])');document.body.classList.toggle('kn-editing',Boolean(input));};
 document.addEventListener('focusin',editing);document.addEventListener('focusout',()=>window.queueMicrotask(editing));
 document.body.prepend(toolbar);document.body.append(dialog,bottom);document.body.classList.add('kn-enabled');update();
 if(window.KOYOMI_APP_NAVIGATION?.ready&&new URL(window.location.href).searchParams.has('nav'))applyRoute(current,{restoreScroll:false});
 return {open:openPicker,navigate:(id,event={preventDefault(){}})=>navigate(id,event)};
}
if(typeof document!=='undefined'){let store;try{store=localStorage;}catch{}setupSharedNavigation({document,window,store});}
