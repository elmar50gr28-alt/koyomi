import fs from 'node:fs';
import {createHash} from 'node:crypto';
const dates=['1900-01-01','2000-01-01','2026-01-01','2026-03-20','2099-01-01'];
const bodies={Sun:10,Moon:301,Mercury:199,Venus:299,Mars:499,Jupiter:599,Saturn:699,Uranus:799,Neptune:899,Pluto:999};
const observations=[];
for(const [body,id] of Object.entries(bodies)){
 const parameters={format:'json',COMMAND:"'"+id+"'",CENTER:"'500@399'",MAKE_EPHEM:"'YES'",OBJ_DATA:"'NO'",EPHEM_TYPE:"'OBSERVER'",TLIST:"'"+dates.map(d=>Date.parse(d+'T00:00:00Z')/86400000+2440587.5).join(' ') +"'",QUANTITIES:"'31'",CSV_FORMAT:"'YES'",EXTRA_PREC:"'YES'",TIME_TYPE:"'UT'"};
 const url=new URL('https://ssd.jpl.nasa.gov/api/horizons.api');for(const[k,v]of Object.entries(parameters))url.searchParams.set(k,v);
 const response=await fetch(url,{signal:AbortSignal.timeout(40000)});
 if(!response.ok)throw new Error('JPL HTTP '+response.status);
 const data=await response.json(),text=data.result||'';
 const table=text.split('$$SOE')[1]?.split('$$EOE')[0];
 if(!table||data.error)throw new Error(data.error||text);
 const rows=table.trim().split('\n').map(line=>line.split(',').map(x=>x.trim()));
 if(rows.length!==dates.length)throw new Error('Unexpected reference count');
 observations.push({body,url:String(url),parameters,responseSha256:createHash('sha256').update(text).digest('hex'),positions:rows.map((row,i)=>({instant:dates[i]+'T00:00:00Z',longitude:Number(row[3])}))});
 console.log('Fetched '+body);
}
const fixture={source:'NASA/JPL Horizons',retrievedAt:new Date().toISOString(),frame:'Geocentric apparent ecliptic-of-date IAU76/80, quantity 31, UT; no topocentric parallax',toleranceDegrees:0.02,observations};
fs.mkdirSync('tests/fixtures',{recursive:true});fs.writeFileSync('tests/fixtures/financial-jpl-longitudes.json',JSON.stringify(fixture,null,2)+'\n');
