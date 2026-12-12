import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {screen,profiles} from './encounter-screen.mjs';
const rows=Array.from({length:10},(_,i)=>JSON.parse(readFileSync(new URL('../encounters/conventional/enc-'+String(i+9).padStart(2,'0')+'.json',import.meta.url),'utf8')));
for(const e of rows){const md=readFileSync(new URL('../encounters/conventional/enc-'+e.id.slice(-2)+'.md',import.meta.url),'utf8');const p=e.preparation;assert.equal(p.levers.length,5);for(const x of [p.baseline,...p.levers,p.controls,p.peaceful,p.portfolios])assert.ok(md.includes(x),e.id);for(const v of e.variants)assert.equal(v.xp,v.roster.reduce((a,m)=>a+m.count*m.xpEach,0));}
const out=screen(rows,profiles);assert.equal(out.length,5760);let checks=0;
for(let i=0;i<out.length;i+=8){assert.ok(Math.abs(out[i+7].firstPoolRounds-out[i+7].baseRounds)<1e-9);for(let m=0;m<8;m++)for(let bit=1;bit<=4;bit*=2)if(!(m&bit)){assert.ok(out[i+(m|bit)].firstPoolRounds<=out[i+m].firstPoolRounds+1e-9);checks++;}}
assert.equal(checks,8640);console.log('5760 defensive screening rows; 8640 monotonic comparisons; canonical parity passed');
