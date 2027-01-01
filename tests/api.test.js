// Ablauf über die echten API-Funktionen mit Arbeitsspeicher statt Datenbank.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.PLOTLAND_MEMORY='1';delete process.env.DATABASE_URL;
const game=(await import('../api/game.js')).default, world=(await import('../api/world.js')).default;
async function call(h,{method='POST',body={},key,query={}}={}){let out;const res={code:200,status(c){this.code=c;return this},setHeader(){},json(o){out={code:this.code,...o}},end(){out={code:this.code}}};await h({method,headers:key?{'x-plotland-key':key}:{},body,query},res);return out;}
test('Beitreten, bauen, Herz schenken, Welt lesen',async()=>{
 const a=await call(game,{body:{action:'join',name:'Ulf',plotName:'Sonnenwinkel'}});assert.equal(a.code,200);assert.equal(a.plot.px,0);assert.equal(a.me.coins,300);
 const b=await call(game,{body:{action:'join',name:'Maren'}});assert.equal(b.plot.name,'Marens Grundstück');assert.deepEqual([b.plot.px,b.plot.py],[1,0]);
 assert.equal((await call(game,{body:{action:'join',name:'x'}})).code,400);
 const me=await call(game,{key:a.key,body:{action:'me'}});assert.equal(me.bonus.coins,100);assert.equal(me.me.coins,400);
 const p=await call(game,{key:a.key,body:{action:'place',key:'2,3',id:'tree'}});assert.equal(p.code,200);assert.equal(p.me.coins,375);assert.deepEqual(p.plot.tiles,{'2,3':{t:'tree'}});
 assert.equal((await call(game,{key:a.key,body:{action:'place',key:'9,9',id:'tree'}})).code,400);
 assert.equal((await call(game,{body:{action:'place',key:'1,1',id:'tree'}})).code,401);
 const h=await call(game,{key:b.key,body:{action:'heart',plotId:a.plot.id}});assert.equal(h.code,200);assert.equal(h.plot.hearts,1);
 assert.equal((await call(game,{key:b.key,body:{action:'heart',plotId:a.plot.id}})).code,400);
 assert.equal((await call(game,{key:a.key,body:{action:'heart',plotId:a.plot.id}})).code,400);
 const w=await call(world,{method:'GET',query:{px0:-2,py0:-2,px1:2,py1:2}});assert.equal(w.plots.length,2);assert.equal(w.stats.plots,2);assert.ok(w.events.some(e=>e.text.includes('mag')));
 const one=await call(world,{method:'GET',query:{plot:String(a.plot.id)}});assert.equal(one.plot.owner_name,'Ulf');
 const r=await call(game,{key:a.key,body:{action:'rename',plotName:'Villa Kunterbunt'}});assert.equal(r.plot.name,'Villa Kunterbunt');
});
