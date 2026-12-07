import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {build,lookup,record,markdown} from '../dm/reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const rows=build(read),ids=new Set(rows.map(r=>r.id));assert.equal(ids.size,rows.length);
const aliases=new Set();
for(const r of rows){assert.ok(r.name&&r.path,r.id);assert.ok(existsSync(new URL('../'+r.path,import.meta.url)),r.path);const v=record(r);if(typeof v==='object')assert.equal(v.id,r.id);for(const a of r.aliases||[]){assert.ok(!ids.has(a)&&!aliases.has(a),a);aliases.add(a);}}
for(const [q,id] of [['ART-01','ART-01'],['PLACE-01','ART-01'],['PLACE-36','ITEM-36'],['K26','K26'],['NPC-margaret','NPC-margaret'],['ENC-08','ENC-08'],['ROUTE-08','ROUTE-08'],['FEST-05','FEST-05']])assert.equal(lookup(rows,q)[0]?.id,id);
const clues=lookup(rows,'',{kind:'clue',location:'LOC-TE-04'});assert.ok(clues.length>0&&clues.every(r=>r.kind==='clue'&&r.location==='LOC-TE-04'));
assert.equal(lookup(rows,'',{limit:1}).length,1);assert.deepEqual(lookup(rows,'no such entity xyz'),[]);assert.ok(markdown(rows,'npc').includes('NPC-margaret'));
console.log(rows.length+' canonical rows; '+aliases.size+' aliases; all checks passed');
