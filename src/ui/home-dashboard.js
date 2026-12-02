import {findRoute,readRouteList,routeURL} from './navigation-routes.js';
export function homeLists(store){
 const favorites=readRouteList(store,'koyomi-nav-favorites-v1');
 const recent=readRouteList(store,'koyomi-nav-recent-v1').filter(id=>!['records','settings'].includes(id));
 return {favorites,recent:recent.slice(0,4)};
}
export function setupHome({document,window,store}){
 const base=new URL('../../',import.meta.url);
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 function link(id){const r=findRoute(id),a=make('a',r.label);a.href=routeURL(id,base);a.dataset.knRoute=id;return a;}
 function render(){
  const state=homeLists(store);
  for(const key of ['favorites','recent']){
   const host=document.getElementById('home-'+key);host.replaceChildren();
   if(!state[key].length){host.append(make('p',key==='favorites'?'占術一覧の☆を押すと、ここからすぐに開けます。':'使った占術・機能がここに表示されます。'));continue;}
   for(const id of state[key]){
    const row=make('div');row.className='home-shortcut';row.append(link(id));
    if(key==='favorites'){const remove=make('button','★');remove.type='button';remove.setAttribute('aria-label',findRoute(id).label+'をお気に入りから外す');remove.addEventListener('click',()=>{
     try{store?.setItem('koyomi-nav-favorites-v1',JSON.stringify(state.favorites.filter(x=>x!==id)));}catch{}
     window.dispatchEvent(new window.Event('koyomi:navigation-change'));render();document.getElementById('home-favorites').focus();
    });row.append(remove);}host.append(row);
   }
  }
  const continuation=document.getElementById('home-continue');continuation.replaceChildren();
  if(state.recent.length){continuation.append(make('h2','前回使った機能'),link(state.recent[0]));}
  continuation.hidden=!state.recent.length;
 }
 const purposes=document.getElementById('home-purposes');
 for(const [title,ids] of [['自分を知る',['personal','shichu','astrology','name']],['相性・人生の流れ',['compat','timeline']],['カード・時期・方位',['tarot','runes','timing','qimen']],['社会と世界',['mundane','history']]]){
  const section=make('section'),heading=make('h3',title);section.append(heading);for(const id of ids)section.append(link(id));purposes.append(section);
 }
 document.getElementById('home-clear-recent').addEventListener('click',()=>{try{store?.removeItem('koyomi-nav-recent-v1');}catch{}window.dispatchEvent(new window.Event('koyomi:navigation-change'));render();});
 window.addEventListener('storage',render);window.addEventListener('pageshow',render);window.addEventListener('koyomi:navigation-change',render);render();
}
if(typeof document!=='undefined'){let store;try{store=localStorage;}catch{}setupHome({document,window,store});}
