import {readFileSync} from 'node:fs';
import {seconds,createRuntime,safe,assertEnergy,schedule,advance,acknowledge,adjudicate,voluntaryReset,reset} from '../dm/runtime/state.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:read('world/travel.json').flags};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const baseline={"pcs":[{"id":"PC1","hp":80,"maxHp":80,"dead":false,"resources":{"slots":[4,3,3]}},{"id":"PC2","hp":80,"maxHp":80,"dead":false,"resources":{"slots":[4,3,3]}},{"id":"PC3","hp":80,"maxHp":80,"dead":false,"resources":{"slots":[4,3,3]}},{"id":"PC4","hp":80,"maxHp":80,"dead":false,"resources":{"slots":[4,3,3]}}],"flags":["seal-intact"],"npcs":{},"items":{}};
const approve=(s,type,seconds,extra={})=>schedule(s,{id:type+"-"+s.revision,actor:"PC1",type,seconds,evidence:"test fixture: actual prerequisites satisfied",dmApproved:true,...extra},ctx);
function runTo(s,t){while(s.status==="active"){for(const d of [...s.decisions])acknowledge(s,d.id,"fixture adjudicated; no additional changes");if(s.clock>=t)break;advance(s,t,ctx)}return s}
const s=runTo(createRuntime({...ctx,baseline}),seconds('16:20'));approve(s,'source-off',60);runTo(s,seconds('16:21'));check(s.energy.stored===8220,'822 DEU');approve(s,'outlet',600,{sink:'contain'});runTo(s,seconds('16:51')+36);check(safe(s),'safe');approve(s,'release',60,{consent:true,warned:true});runTo(s,seconds('16:52')+36);check(s.status==='victory','victory');assertEnergy(s);
const t=runTo(createRuntime({...ctx,baseline}),seconds('17:50'));approve(t,'extension',6,{itemVerified:true});runTo(t,seconds('18:30'));check(t.resetReason==='hard-capacity'&&t.clock===seconds('18:27')+36,'hard capacity');reset(t,ctx);check(t.loop===2&&t.clock===seconds('06:00'),'reset');console.log('Runtime baseline, release and extended-collapse regressions passed');
