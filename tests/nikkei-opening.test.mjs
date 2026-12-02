import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateOpening,openingView,openingStats,setupNikkeiOpening} from '../src/financial/nikkei-opening.js';
const current={status:'ok',policy:'futures-change-v1',direction:'up',targetDate:'2026-12-02',previousDate:'2026-12-01',symbol:'NIYZ26.CME',observedAt:'2026-12-02T08:20:00+09:00',predictedAt:'2026-12-02T08:40:00+09:00',referenceAt:'2026-12-01T15:30:00+09:00',indicativeChangePct:.5};
const data={schema:'koyomi-opening/v1',policy:'futures-change-v1',current,history:[],updatedAt:current.predictedAt,source:'test'};
assert.equal(openingView(data,new Date('2026-12-02T08:45:00+09:00')).active,true);
assert.equal(openingView(data,new Date('2026-12-03T08:45:00+09:00')).title,'判定保留');
assert.equal(openingView(data,new Date('2026-12-02T08:30:00+09:00')).title,'判定保留');
assert.equal(openingView({...data,current:{...current,observedAt:'2026-12-02T07:30:00+09:00'}},new Date('2026-12-02T08:45:00+09:00')).title,'判定保留');
assert.equal(openingView(data,new Date('2026-12-02T09:00:00+09:00')).active,false);
assert.match(openingView(data,new Date('2026-12-02T09:00:00+09:00')).detail,/記録/);
for(const patch of [{symbol:'NKD=F'},{observedAt:'2026-12-02T08:41:00+09:00'},{predictedAt:'2026-12-02T09:00:00+09:00'},{indicativeChangePct:NaN}])assert.throws(()=>validateOpening({...data,current:{...current,...patch}}));
assert.deepEqual(openingStats({...data,history:[{...current,actual:'up'}]},new Date('2026-12-03T08:00:00+09:00')),{n:1,correct:1,baseline:1});
assert.equal(openingStats({...data,history:[{...current,actual:'up'}]},new Date('2026-12-02T08:45:00+09:00')).n,0);
const ids=Object.fromEntries(['openingDirection','openingDetail','openingSource','openingTiming','openingValidation','openingRefresh','openingStatus'].map(id=>[id,{textContent:'',addEventListener(){}}]));
const saved=new Map();let fail=false;
const ui=setupNikkeiOpening({document:{getElementById:id=>ids[id],addEventListener(){}},store:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},now:()=>new Date('2026-12-02T08:45:00+09:00'),fetcher:async()=>{if(fail)throw Error();return {ok:true,text:async()=>JSON.stringify(data)};}});
try{
 await ui.ready;assert.equal(ids.openingDirection.textContent,'高く寄り付く方向');assert.equal(saved.size,1);
 fail=true;await ui.refresh();assert.match(ids.openingStatus.textContent,/保存済み/);assert.equal(ids.openingDirection.textContent,'高く寄り付く方向');assert.equal(ids.openingRefresh.disabled,false);
}finally{ui.destroy();}
const [page,sw,workflow]=await Promise.all(['market-outlook.html','service-worker.js','.github/workflows/nikkei-opening.yml'].map(f=>readFile(f,'utf8')));
assert.ok(page.includes('openingRefresh'));assert.ok(sw.includes('./src/financial/nikkei-opening.js'));
assert.ok(workflow.includes('10,40,50 23 * * 0-4'));assert.ok(!workflow.includes('pull-requests: write'));
assert.equal(validateOpening(JSON.parse(await readFile('data/financial/nikkei-opening.json','utf8'))).current.status,'hold');
console.log('Nikkei opening: pre-open freshness, future/stale rejection, recorded outcomes, identity and offline integration passed');
