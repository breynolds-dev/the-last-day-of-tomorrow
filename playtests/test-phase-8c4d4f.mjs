import assert from 'node:assert/strict';
import {profile,state} from './archivist-preparation-screen.mjs';
let rows=0,checks=0;
for(const save of [3,5,8,11])for(const ac of [16,18,20,22])for(const size of [3,4,5,6])for(let m=0;m<64;m++){const a=profile({...state(m),save,ac,size});rows++;for(let bit=1;bit<=32;bit*=2)if(!(m&bit)){const z=profile({...state(m|bit),save,ac,size});assert.ok(z.pool<=a.pool&&z.legendary<=a.legendary&&z.clawSequence<=a.clawSequence+1e-9&&z.roar12Failure<=a.roar12Failure&&z.roar3Damage<=a.roar3Damage+1e-9&&z.parchmentCost>=a.parchmentCost);checks++;}}
assert.equal(rows,4096);assert.equal(checks,12288);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
near(profile().roar12Failure,.7);near(profile({screen:true,warning:true}).roar12Failure,.49);near(profile().roar3Damage,37.4);near(profile({screen:true}).roar3Damage,18.7);near(profile({screen:true,warning:true}).roar3Damage,16.39);near(profile().clawSequence,94.2);near(profile({lair:false}).clawSequence,78.5);assert.equal(profile({regulator:false}).counterspellLevel,3);assert.equal(profile({binding:false}).parchmentCost,2);console.log('4096 Archivist profiles; 12288 monotonic comparisons');
