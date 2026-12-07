import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {shortest,evaluateEnergy} from '../finale/routes/route-engine.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const travel=read('../world/travel.json'),locations=read('../world/locations.json'),config=read('../finale/energy-config.json');
const fixture=read('./phase-6d-results.json');
assert.equal(shortest(travel,locations,'LOC-IN-02','LOC-IN-01').minutes,10);
assert.equal(shortest(travel,locations,'LOC-TE-07','LOC-CI-01',[]),null);
assert.equal(shortest(travel,locations,'LOC-TE-07','LOC-CI-01',['citadel-open']).minutes,5);
for(const r of [...fixture.routes,...fixture.sensitivity])assert.deepEqual(evaluateEnergy(config,r.inputs),r.result,r.id||r.name);
for(const r of fixture.routes){const q=read('../finale/routes/'+r.id.toLowerCase()+'.json');for(const s of q.steps.filter(s=>s.kind==='travel'))assert.deepEqual(shortest(travel,locations,s.from,s.to,s.flags),{minutes:s.graphMinutes,path:s.path});}
console.log('Route ledger fixtures and gateway regression checks passed');
