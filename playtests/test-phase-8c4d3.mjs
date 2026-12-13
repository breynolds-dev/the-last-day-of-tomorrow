import assert from 'node:assert/strict';
import {hit,fail,attack,majorScreen} from './major-encounter-screen.mjs';
const rows=majorScreen();assert.equal(rows.length,1344);let checks=0;
for(let i=0;i<rows.length;i+=2){const a=rows[i],b=rows[i+1];assert.equal(a.id,b.id);assert.ok(b.dpr>=a.dpr&&b.firstPool<=a.firstPool&&b.offense<=a.offense+1e-9&&b.recovery<=a.recovery);checks++;}
assert.equal(checks,672);assert.equal(hit(9,30),.05);assert.equal(hit(9,18),.6);assert.equal(fail(24,8),.75);assert.equal(fail(21,8),.6);assert.ok(Math.abs(attack(17,18,48.5,40.5)-48.1)<1e-9);assert.ok(rows.filter(x=>x.id==='ENC-08'&&!x.prepared).every(x=>x.work===null&&x.dpr===0));console.log('1344 major boss screening rows; 672 comparisons passed');
