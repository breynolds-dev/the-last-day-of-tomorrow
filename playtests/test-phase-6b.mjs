import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {classifyEnding} from '../finale/endings/select-ending.mjs';
const fixture=JSON.parse(readFileSync(new URL('./phase-6b-results.json',import.meta.url),'utf8'));
for(const t of fixture.tests){assert.deepEqual(classifyEnding(t.input),{eligible:t.eligible,primary:t.primary},t.name);assert.equal(t.pass,true,t.name);}
console.log(`${fixture.tests.length} ending selection regression cases passed`);
