import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {offense,base,profiles} from './encounter-offense.mjs';
const records=Array.from({length:10},(_,i)=>JSON.parse(readFileSync(new URL('../encounters/conventional/enc-'+String(i+9).padStart(2,'0')+'.json',import.meta.url),'utf8')));
const rows=offense(records,base,profiles);assert.equal(rows.length,5760);for(let i=0;i<rows.length;i+=2){assert.ok(Number.isFinite(rows[i].damage));assert.ok(rows[i+1].damage<=rows[i].damage+1e-9);assert.equal(rows[i].hp,rows[i+1].hp);}
assert.ok(Math.abs(rows.find(x=>x.id==='ENC-09'&&x.variant==='standard'&&x.ac===18&&x.off).damage-50.4)<1e-9);
console.log('5760 offensive rows; 2880 monotonic comparisons passed');
