import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {screen,profiles} from './encounter-screen.mjs';
const rows=Array.from({length:10},(_,i)=>JSON.parse(readFileSync(new URL('../encounters/conventional/enc-'+String(i+9).padStart(2,'0')+'.json',import.meta.url),'utf8')));
// Compare complete semantic sections despite their different presentation order.
for(const e of rows){
 const md=readFileSync(new URL('../encounters/conventional/enc-'+e.id.slice(-2)+'.md',import.meta.url),'utf8'),p=e.preparation;
 const physical=md.split('### Physical limits and peaceful adjudication\n')[1]?.split('\n\n')[0];
 const dialogueBlock=md.split('### Reactive dialogue\n')[1];
 assert.ok(physical&&dialogueBlock,e.id+' required sections');
 const lines=dialogueBlock.split('\n').filter(x=>x.startsWith('- ')).map(x=>x.slice(2));
 assert.equal(lines.length,8,e.id+' dialogue count');
 assert.equal(p.levers.length,8,e.id+' preparation count');
 assert.equal(new Set(p.levers.map(x=>x.match(/^L\d{2}-P\d+/)?.[0])).size,8,e.id+' unique lever IDs');
 for(const x of [p.baseline,...p.levers,p.portfolios])assert.ok(md.includes(x),e.id+' missing '+x);
 assert.ok(p.controls.endsWith(' '+physical),e.id+' physical limits parity');
 assert.ok(md.includes(p.controls.slice(0,-physical.length-1)),e.id+' original controls parity');
 const suffix=p.peaceful.endsWith(' No mechanical effect from dialogue.')?' No mechanical effect from dialogue.':' No mechanical effect.';
 const marker=' Reactive dialogue: ';
 const expected=marker+lines.join(' / ')+suffix;
 assert.ok(p.peaceful.endsWith(expected),e.id+' dialogue parity');
 assert.ok(md.includes(p.peaceful.slice(0,-expected.length)),e.id+' peaceful parity');
 for(const v of e.variants)assert.equal(v.xp,v.roster.reduce((a,m)=>a+m.count*m.xpEach,0));
}
const out=screen(rows,profiles);assert.equal(out.length,5760);let checks=0;
for(let i=0;i<out.length;i+=8){assert.ok(Math.abs(out[i+7].firstPoolRounds-out[i+7].baseRounds)<1e-9);for(let m=0;m<8;m++)for(let bit=1;bit<=4;bit*=2)if(!(m&bit)){assert.ok(out[i+(m|bit)].firstPoolRounds<=out[i+m].firstPoolRounds+1e-9);checks++;}}
assert.equal(checks,8640);console.log('5760 defensive screening rows; 8640 monotonic comparisons; canonical parity passed');
