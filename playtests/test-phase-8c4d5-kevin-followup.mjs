import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {run,summarize,trial} from './kevin-rescue-screen.mjs';
const rows=run();assert.equal(rows.length,6144);
assert.ok(rows.every(r=>r.wins>=0&&r.wins<=20&&r.remaining>=0&&r.remaining<=697));
const sample=(fighter,breath)=>[0,3,5,7].map(mask=>summarize({mask,fighter,style:fighter?'physical':'mixed',breath}).wins);
assert.deepEqual(sample(false,false),[0,66,22,100]);
assert.deepEqual(sample(false,true),[0,0,23,100]);
assert.deepEqual(sample(true,false),[0,100,92,100]);
assert.deepEqual(sample(true,true),[0,37,93,100]);
assert.equal(summarize({mask:7,window:3}).wins,0);
assert.equal(summarize({mask:7,treatmentWindow:3}).wins,5);
assert.equal(summarize({mask:7,beaconWindow:3}).wins,100);
assert.equal(summarize({mask:7,sealWindow:3}).wins,99);
for(let seed=1;seed<=100;seed++){
 const x=trial({size:4,mask:7,fighter:true,style:'physical',seed});
 assert.ok(x.surges<=4&&x.winds<=16&&x.removed<=2);
 const y=trial({size:4,mask:7,fighter:true,style:'physical',fresh:false,seed});
 assert.equal(y.surges,0);assert.equal(y.winds,0);
}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const encounter=read('encounters/kevin.md');
for(const mark of ['AC25 HP697','AC becomes 15','independently of the harness','Bite plus one Claw or Tail','six actual seals total','K-A/B/C/G remain independent','1400 DEU total capacity'])assert.ok(encounter.includes(mark),mark);
const scenes=JSON.parse(read('knowledge/scenes.json'));
for(const id of ['CL-12','CL-14','CL-31']){
 const clue=scenes.find(c=>c.id===id);assert.ok(clue&&/Multiattack/i.test(clue.evidence)&&/treatment/i.test(clue.evidence));
}
console.log(rows.length+' Kevin follow-up profiles; '+rows.length*20+' seeded matrix trials; 2000 directed portfolio trials; 200 finite-resource trials');
