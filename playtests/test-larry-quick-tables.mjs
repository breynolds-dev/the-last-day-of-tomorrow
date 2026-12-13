import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const text=readFileSync(new URL('../encounters/lucky-larry-reaction-tables.md',import.meta.url),'utf8');
const groups=[...text.matchAll(/^## (.+) — d20 \((\w+)\)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)];
assert.equal(groups.length,6);
for(const [,name,id,body] of groups){const rs=[...body.matchAll(/^\| (\d+) \| (.+) \| (SAVE|NUDGE|CUSHION|NORMAL) \|$/gm)];assert.equal(rs.length,20);rs.forEach((x,i)=>assert.equal(Number(x[1]),i+1));}
function spark({left=6,usedRound=false,usedEvent=false,suppressed=false,isolated=false,failedUsed=false,type="SAVE",damaging=true}={}){const active=!suppressed&&!isolated&&left>0&&!usedRound&&!usedEvent;const spend=active&&(type==="SAVE"||((type==="NUDGE"||type==="CUSHION")&&!failedUsed&&(type!=="CUSHION"||damaging)));return {spent:spend,left:left-Number(spend),usedRound:usedRound||spend,usedEvent:usedEvent||spend}}
let checks=0;
for(let left=0;left<=6;left++)for(let mask=0;mask<64;mask++)for(const type of ['SAVE','NUDGE','CUSHION','NORMAL']){const [usedRound,usedEvent,suppressed,isolated,failedUsed,damaging]=Array.from({length:6},(_,i)=>!!(mask&(1<<i)));const s={left,usedRound,usedEvent,suppressed,isolated,failedUsed,damaging,type};const q=spark(s);assert.ok(q.left>=0&&q.left<=left);if(suppressed||isolated||usedRound||usedEvent||left===0)assert.equal(q.spent,false);assert.equal(spark({...s,...q}).spent,false);checks++;}
assert.equal(checks,1792);console.log('120 table entries; 1792 spark budget checks');
