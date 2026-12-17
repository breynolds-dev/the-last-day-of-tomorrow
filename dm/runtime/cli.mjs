import {readFileSync,existsSync} from 'node:fs';
import {createRuntime,advance,acknowledge,schedule,reset,seconds,voluntaryReset,queueControlWork,interruptControlWork,invalidateControlWork} from './state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from './world.mjs';
import {saveFile,loadFile} from './persistence.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:read('world/travel.json').flags};
const reg=registry({placements:read('artifacts/placements.json'),npcs:read('npcs/schedules.json'),locations:read('world/locations.json'),facts:read('knowledge/facts.json')});
const [cmd,path,arg,...rest]=process.argv.slice(2);
const json=p=>JSON.parse(readFileSync(p,'utf8'));
if(!path)throw Error('Usage: cli.mjs init SAVE BASELINE.json | status SAVE | advance SAVE HH:MM | acknowledge SAVE EVENT NOTE | schedule SAVE ACTION.json | transaction SAVE TX.json | work SAVE ACTION.json | interrupt-work SAVE ACTION.json | invalidate-work SAVE ACTION.json | tick SAVE | reset SAVE | voluntary SAVE CONSENT.json');
if(cmd==='init'){if(existsSync(path))throw Error('Save already exists');const input=json(arg);const s=createRuntime({...ctx,baseline:initializeWorld(input.pcs,reg,input),persistent:input.persistent});saveFile(path,s,ctx,reg);console.log('Created save');}
else{const s=loadFile(path,ctx,reg);switch(cmd){case 'status':console.log(JSON.stringify({loop:s.loop,clock:s.clock,deadline:s.deadline,status:s.status,revision:s.revision,energy:s.energy,decisions:s.decisions,pending:s.pending,controlWork:s.controlWork??null},null,2));break;case 'advance':advance(s,seconds(arg),ctx);break;case 'acknowledge':acknowledge(s,arg,rest.join(' '));break;case 'schedule':schedule(s,json(arg),ctx);break;case 'work':queueControlWork(s,json(arg),ctx);break;case 'interrupt-work':interruptControlWork(s,json(arg));break;case 'invalidate-work':invalidateControlWork(s,json(arg));break;case 'tick':advance(s,s.clock+6,ctx);break;case 'transaction':applyWorldTransaction(s,json(arg),reg);break;case 'reset':reset(s,ctx);break;case 'voluntary':{const v=json(arg);voluntaryReset(s,v.ids,v);break}default:throw Error('Unknown command');}
if(cmd!=='status'){saveFile(path,s,ctx,reg);console.log(JSON.stringify({loop:s.loop,clock:s.clock,revision:s.revision,status:s.status,decisions:s.decisions}));}}
