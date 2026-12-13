import assert from 'node:assert/strict';
import {reginaldDefense as d} from './reginald-screen.mjs';
assert.equal(d().ac,30);assert.equal(d({foundation:false}).ac,24);assert.equal(d({momentum:false}).ac,26);assert.equal(d({trained:true}).ac,26);assert.equal(d({courtyard:false}).ac,28);assert.equal(d({foundation:false,momentum:false,trained:true}).ac,16);assert.equal(d({incapacitated:true}).ac,16);assert.equal(d({restrained:true}).ac,26);assert.equal(d({foundation:false}).grounded,false);assert.equal(d({momentum:false}).finalForm,false);assert.equal(d({ground:false}).finalForm,false);let checks=0;
const state=m=>({foundation:!(m&1),momentum:!(m&2),courtyard:!(m&4),trained:!!(m&8)});
for(let m=0;m<16;m++)for(const bit of [1,2,4,8])if(!(m&bit)){const a=d(state(m)),b=d(state(m|bit));assert.ok(b.ac<=a.ac&&b.legendary<=a.legendary&&b.extraFist<=a.extraFist);checks++;}
assert.equal(checks,32);console.log('Reginald: 16 defensive states, 32 monotonic comparisons');
