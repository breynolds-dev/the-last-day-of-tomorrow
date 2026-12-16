import assert from 'node:assert/strict';
import {parties,run,summarize,trial} from './mixed-party-screen.mjs';
const rows=run();assert.equal(rows.length,1536);
assert.ok(rows.every(r=>r.wins>=0&&r.wins<=20&&r.remaining>=0&&r.remaining<=(r.boss==='kevin'?697:546)));
const sample=(boss,party,breath)=>[0,3,5,6,7].map(mask=>summarize({boss,party,breath,mask}).wins);
assert.deepEqual(sample('kevin','balanced',false),[0,100,90,5,100]);
assert.deepEqual(sample('kevin','balanced',true),[0,47,76,0,100]);
assert.deepEqual(sample('kevin','martial',false),[0,100,98,1,100]);
assert.deepEqual(sample('kevin','martial',true),[0,81,95,0,100]);
assert.deepEqual(sample('kevin','caster',false),[0,41,0,1,100]);
assert.deepEqual(sample('kevin','caster',true),[0,1,0,0,99]);
assert.deepEqual(sample('aurelius','balanced',false),[0,87,100,100,100]);
assert.deepEqual(sample('aurelius','balanced',true),[0,16,24,84,100]);
assert.deepEqual(sample('aurelius','martial',false),[0,96,100,100,100]);
assert.deepEqual(sample('aurelius','martial',true),[0,64,59,99,100]);
assert.deepEqual(sample('aurelius','caster',false),[0,3,97,100,100]);
assert.deepEqual(sample('aurelius','caster',true),[0,0,0,83,97]);
const stress=(boss,party)=>[
 summarize({boss,party,prior:false,mask:0}).wins,
 summarize({boss,party,mask:7,window:3}).wins,
 summarize({boss,party,mask:7,fresh:false}).wins,
 summarize({boss,party,mask:7,spirit:false}).wins
];
assert.deepEqual(stress('kevin','balanced'),[0,0,67,100]);
assert.deepEqual(stress('kevin','martial'),[0,0,100,100]);
assert.deepEqual(stress('kevin','caster'),[0,0,0,88]);
assert.deepEqual(stress('aurelius','balanced'),[0,5,90,100]);
assert.deepEqual(stress('aurelius','martial'),[0,14,100,100]);
assert.deepEqual(stress('aurelius','caster'),[0,0,0,87]);
let checks=0,appetiteObserved=false,reviveObserved=false,banishObserved=false,concLossObserved=false;
for(const boss of ['kevin','aurelius'])for(const party of Object.keys(parties))for(const fresh of [true,false])for(let seed=1;seed<=50;seed++){
 const prior=seed%2===0,mask=seed%8,t=trial({boss,party,fresh,prior,mask,appetiteAware:false,seed:seed*7919});
 const c=t.counts,roles=parties[party],n=r=>roles.filter(x=>x===r).length;
 const caps=r=>r==='paladin'?[0,4,3,3,0,0,0]:r==='wizard'||r==='cleric'?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0];
 let used=0;
 for(const p of t.resources){
  const initial=caps(p.role).map(x=>fresh?x:Math.floor(x/2));
  if(p.role==='wizard')initial[1]--;
  assert.ok(p.slots.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=initial[i]));
  used+=initial.reduce((a,v,i)=>a+v-p.slots[i],0);
 }
 assert.equal(c.slots,used);assert.equal(c.mageArmor,n('wizard'));
 assert.ok(c.surge<=n('fighter')*Number(fresh)&&c.wind<=n('fighter')*(fresh?4:2));
 assert.ok(c.lay<=n('paladin')*(fresh?55:27)&&c.freeSmite<=n('paladin')*Number(fresh));
 assert.ok(c.intervention<=n('cleric')*Number(fresh)&&c.shield<=c.slots);
 assert.ok(c.lr<=(boss==='kevin'?6:prior?4:5));assert.ok(c.reserve<=(boss==='aurelius'&&!prior?3:0));
 if(!(mask&4))assert.equal(c.sealDamage,0);
 if(prior||boss==='aurelius')assert.equal(c.appetite,0);
 if((mask&2)&&t.rounds<=10)assert.equal(c.banish,0);
 if(boss==='kevin'&&!prior&&c.appetite)appetiteObserved=true;
 reviveObserved||=c.revived>0;banishObserved||=c.banish>0;concLossObserved||=c.concentrationLost>0;
 checks++;
}
assert.equal(checks,600);
assert.ok(appetiteObserved&&reviveObserved&&banishObserved&&concLossObserved);
console.log(rows.length+' mixed-party profiles; '+rows.length*20+' seeded matrix trials; 8400 directed sensitivity trials; '+checks+' finite-resource checks');
