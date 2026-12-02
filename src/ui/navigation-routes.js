const route=(id,label,group,page,target='',keywords='')=>({id,label,group,file:'app.html',page,target,keywords});
export const NAV_ROUTES=Object.freeze([
 route('calendar','今日の運勢・暦','今日と暦','calendar'),
 {id:'today',label:'今日の暦を詳しく',group:'今日と暦',file:'today.html'},
 route('personal','自分の総合鑑定','自分を知る','personal'),
 ...[['shichu','四柱推命','しちゅう しちゅうすいめい'],['sukuyo','宿曜占星術','すくよう'],['kyusei','九星気学','きゅうせい'],['astrology','西洋占星術','せいよう 星 ホロスコープ'],['name','姓名判断','せいめい 名前'],['numerology','数秘術','すうひ'],['kabbalah','カバラ・ゲマトリア','かばら'],['rokusei','六星占術系','ろくせい']].map(([id,label,keywords])=>route(id,label,'自分を知る','personal','reading-'+id,keywords)),
 route('compat','相性を占う','相性と人生','compat'),route('timeline','人生の流れ・年表','相性と人生','timeline'),
 route('tarot','タロット','カード・時期・方位','personal','reading-tarot','たろっと'),
 route('runes','ルーン','カード・時期・方位','personal','reading-runes','るーん'),
 route('timing','暦で時期を選ぶ','カード・時期・方位','personal','reading-timing'),
 route('qimen','奇門遁甲・方位と時間','カード・時期・方位','qimen','','きもん 運命航法盤'),
 route('financial','財運の総合鑑定','お金・経済・株式','financial'),
 {id:'financial-tarot',label:'財運タロット',group:'お金・経済・株式',file:'financial.html',keywords:'金運'},
 {id:'financial-astrology',label:'金融占星術',group:'お金・経済・株式',file:'financial-astrology.html'},
 {id:'stock',label:'個別銘柄の占い・価格予測',group:'お金・経済・株式',file:'stock-reading.html',keywords:'株 経済カレンダー'},
 {id:'market',label:'市場全体の複合指標予測',group:'お金・経済・株式',file:'market-outlook.html',keywords:'日経平均 NASDAQ 先物 寄り付き 朝 CME'},
 route('mundane','社会・世界の占星術','社会と世界','mundane','','マンデン'),
 route('history','世界の歴史を調べる','社会と世界','history','','タイムマシン'),
 route('records','鑑定記録・人物','記録と設定','ledger'),route('settings','設定・ことば案内','記録と設定','settings'),
 {id:'home',label:'ホーム',group:'',file:'index.html'}
].map(Object.freeze));
export const findRoute=id=>NAV_ROUTES.find(r=>r.id===id)||null;
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
export function searchRoutes(query){const terms=norm(query).split(/\s+/).filter(Boolean);return NAV_ROUTES.filter(r=>r.group&&terms.every(t=>norm(r.label+' '+r.group+' '+(r.keywords||'')).includes(t)));}
export function routeURL(id,base){const r=findRoute(id);if(!r)throw new Error('Unknown navigation route');const url=new URL(r.file,base);if(r.page){url.searchParams.set('nav',r.id);url.hash=r.page;}return url.href;}
export function currentRoute(url){const u=new URL(url),file=u.pathname.split('/').at(-1)||'index.html';
 if(file==='app.html'){const preferred=findRoute(u.searchParams.get('nav'));if(preferred?.page===u.hash.slice(1))return preferred;
 return NAV_ROUTES.find(r=>r.file==='app.html'&&r.page===(u.hash.slice(1)||'calendar')&&!r.target)||findRoute('calendar');}
 return NAV_ROUTES.find(r=>r.file===file)||findRoute('home');}
export function readRouteList(store,key){try{const list=JSON.parse(store?.getItem(key)||'[]');return Array.isArray(list)?[...new Set(list.filter(id=>findRoute(id)?.group))].slice(0,12):[];}catch{return [];}}
