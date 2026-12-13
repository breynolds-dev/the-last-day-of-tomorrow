import assert from 'node:assert/strict';
import {profile} from './mortimer-preparation-screen.mjs';
let rows=0,checks=0;
for(let active=0;active<64;active++)for(let spent=0;spent<64;spent++)for(const ac of [16,18,20,22]){const a=profile({active,spent,ac});rows++;for(let bit=1;bit<=32;bit*=2)if(active&bit){const z=profile({active:active^bit,spent,ac});assert.ok(z.totalBodyHP<=a.totalBodyHP);checks++;}for(const opts of [{rack:false},{office:false},{capacitor:false},{warning:1},{warning:2}]){const z=profile({active,spent,ac,...opts});assert.ok(z.attack<=a.attack+1e-9&&z.pool<=a.pool);checks++;}}
assert.equal(rows,16384);assert.equal(checks,131072);assert.equal(profile().totalBodyHP,1190);assert.equal(profile({active:0}).totalBodyHP,170);assert.equal(profile({spent:63}).returns,0);assert.ok(Math.abs(profile().attack-83.5)<1e-9);assert.ok(Math.abs(profile({rack:false}).attack-69.2)<1e-9);console.log('16384 Mortimer profiles; 131072 comparisons');
