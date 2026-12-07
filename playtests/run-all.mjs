import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const scripts=readdirSync(new URL('./',import.meta.url)).filter(x=>/^test-.*\.mjs$/.test(x)).sort();
if(!scripts.length)throw Error('No regression scripts found');
const results=[];
for(const script of scripts){
 const r=spawnSync(process.execPath,['playtests/'+script],{cwd:root,stdio:'inherit',timeout:120000});
 results.push({suite:script,passed:r.status===0,error:r.error?.message??null,exit:r.status});
}
const py=spawnSync(process.env.PYTHON||'python3',['-m','unittest','discover','-s','srd/scripts','-p','test_*.py'],{cwd:root,stdio:'inherit',timeout:120000});
results.push({suite:'SRD Python unit tests',passed:py.status===0,error:py.error?.message??null,exit:py.status});
console.log(JSON.stringify(results,null,2));
if(results.some(r=>!r.passed))process.exitCode=1;
