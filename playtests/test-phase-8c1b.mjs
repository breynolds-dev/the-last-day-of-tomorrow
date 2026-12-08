import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const records=read('srd/conventional-creatures.json').records;
const base=new Map(records.map(x=>[x.id,x]));
const idx=new Map(read('srd/index/monsters.json').map(x=>[x.id,x]));
const used=new Set();let variants=0,entries=0;
for(let i=9;i<=18;i++){const e=read('encounters/conventional/enc-'+String(i).padStart(2,'0')+'.json');for(const v of e.variants){variants++;let xp=0;for(const m of v.roster){entries++;const id=m.ref.split(':').at(-1),b=base.get(id),p=idx.get(id);assert.ok(b&&p,id);used.add(id);assert.deepEqual(m.ac,b.ac,id);assert.equal(m.hp,b.hp,id);assert.equal(m.cr,b.cr,id);assert.equal(m.xpEach,b.xp,id);for(const k of ['ac','hp','cr','xp'])assert.deepEqual(p[k],b[k],id+' '+k);xp+=m.count*m.xpEach;}assert.equal(xp,v.xp,e.id+' '+v.id);}}
assert.equal(base.size,17);assert.equal(used.size,17);assert.equal(variants,30);assert.equal(entries,47);console.log('17 official numeric baselines, 30 variants, 47 roster entries passed');
