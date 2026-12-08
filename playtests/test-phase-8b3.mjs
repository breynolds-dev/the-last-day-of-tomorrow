import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const places=read('artifacts/placements.json'),sq=read('quests/standalone/index.json'),fl=read('quests/false-leads/index.json'),fest=read('festival/index.json');
const ids=new Set(places.map(p=>p.artifactId||p.itemId||p.id));
assert.equal(ids.size,36);assert.equal(places.length,36);
const cl=new Set(read('knowledge/scenes.json').map(x=>x.id)),ev=new Set(read('timeline/events.json').map(x=>x.id)),np=new Set(read('npcs/schedules.json').map(x=>x.id)),lo=new Set(read('world/locations.json').map(x=>x.id));
for(const p of places)assert.ok(lo.has(p.location),p.id);
const entries=[...sq,...fl,...fest];assert.equal(entries.length,45);
for(const r of entries){for(const i of r.items||[])assert.ok(ids.has(i),r.id+' item '+i);for(const i of r.clues||r.sceneIds||[])assert.ok(cl.has(i),r.id+' clue '+i);for(const i of r.events||[])assert.ok(ev.has(i),r.id+' event '+i);if(r.actor)assert.ok(np.has(r.actor),r.id+' actor');assert.ok(lo.has(r.location||r.hookLocation),r.id+' location')}
assert.deepEqual(read('quests/standalone/sq-06.json').hookWindow,read('festival/fest-05.json').window);
assert.deepEqual(sq.find(x=>x.id==='SQ-06').hookWindow,fest.find(x=>x.id==='FEST-05').window);
assert.ok(places.find(x=>x.id==='ART-10').method.includes('by12:00'));
assert.ok(places.find(x=>x.id==='ART-03').method.includes('by07:15'));
console.log('36 unique items, 45 quest/festival index entries and shared timing checks passed');
