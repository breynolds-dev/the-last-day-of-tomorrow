import assert from 'node:assert/strict';
import {profile,screen} from './aurelius-preparation-screen.mjs';
const rows=screen();assert.equal(rows.length,2048);let checks=0;
for(let i=0;i<rows.length;i+=128)for(let m=0;m<32;m++)for(let bit=1;bit<=16;bit*=2)if(!(m&bit))for(let spent=0;spent<4;spent++){const a=rows[i+m*4+spent],z=rows[i+(m|bit)*4+spent];assert.ok(z.d<=a.d+1e-9&&z.pool<=a.pool&&z.remaining<=a.remaining&&z.fireMultiplier<=a.fireMultiplier&&Number(z.warning)>=Number(a.warning));checks++;}
assert.equal(checks,5120);assert.equal(profile().remaining,135);assert.equal(profile({spent:2}).remaining,45);assert.equal(profile({spent:3}).pool,0);assert.equal(profile({exemption:true}).remaining,0);assert.equal(profile({exemption:true}).legendary,4);assert.equal(profile({lair:false}).legendary,3);assert.equal(profile({shutter:true}).fireMultiplier,.5);console.log('2048 Aurelius profiles; 5120 comparisons passed');
