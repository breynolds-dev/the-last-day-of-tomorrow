import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
export function build(read){
 const rows=[];
 const add=(kind,id,name,path,extra={})=>rows.push({kind,id,name,path,...extra});
 const scenes=read('knowledge/scenes.json'), placements=read('artifacts/placements.json');
 const deityAliases={'NPC-tock':'Tock','NPC-malachar':'Malachar','NPC-fortuna':'Fortuna','NPC-mortis':'Mortis','NPC-justicar':'Justicar','NPC-aletheia':'Aletheia','NPC-vesper':'Vesper'};
 for(const [kind,path,name,location] of [
 ['district','world/districts.json','name','hub'],['location','world/locations.json','name','id'],
 ['npc','npcs/schedules.json','name','initial'],['event','timeline/events.json','description','location'],
 ['intervention','timeline/interventions.json','name','location'],['fact','knowledge/facts.json','statement',null],
 ['clue','knowledge/scenes.json','sourceKey','location']]){
 for(const r of read(path))add(kind,r.id,r[name],path,{...(location?{location:r[location]}:{}),...(r.time?{time:r.time}:{}),...(r.window?{window:r.window}:{}),...(kind==='npc'?{role:r.role,moves:r.moves,...(deityAliases[r.id]?{aliases:[deityAliases[r.id]]}:{})}:{}),...(kind==='fact'?{scenes:scenes.filter(s=>s.reveals.includes(r.id)).map(s=>s.id)}:{}),...(kind==='clue'?{facts:r.reveals,minutes:r.minutes,requiresFlags:r.requiresFlags}:{}),...(kind==='location'?{access:r.access,district:r.district}:{})});
 }
 for(const dir of ['core','additional','standard'])for(const r of read('artifacts/'+dir+'/index.json')){
 const p=placements.find(p=>p.id===r.id||p.id===r.placementId||p.artifactId===r.id||p.itemId===r.id);
 if(!p)throw Error('Missing placement '+r.id);
 add('item',r.id,r.name,'artifacts/'+dir+'/'+r.file,{location:p.location,window:p.window,attunement:r.attunement,aliases:[...new Set([p.id,r.placementId,'PLACE-'+r.id.split('-').pop()].filter(a=>a&&a!==r.id))]});
 }
 const major=[['Sir Reginald','sir-reginald','LOC-CR-02'],['Lucky Larry','lucky-larry','LOC-MK-02'],['Kevin','kevin','LOC-SA-02'],['Aurelius','aurelius','LOC-CR-03'],['Mortimer','mortimer','LOC-AC-04'],['Celestial Executioner','celestial-executioner','LOC-TE-07'],['Celestial Archivist','celestial-archivist','LOC-AR-02'],['Bane (local avatar)','malachar','LOC-CI-04']];
 major.forEach(([name,file,location],i)=>add('encounter','ENC-'+String(i+1).padStart(2,'0'),name,'encounters/'+file+'.md',{location}));
 for(const [kind,dir] of [['encounter','encounters/conventional'],['quest','quests/false-leads'],['quest','quests/standalone'],['festival','festival'],['ending','finale/endings'],['route','finale/routes'],['session','campaign/sessions']])for(const r of read(dir+'/index.json'))add(kind,r.id,r.name||r.title,dir+'/'+r.file,{location:r.location||r.hookLocation,window:r.window||r.hookWindow,time:r.time,variants:r.variants?.map(v=>({id:v.id,xp:v.xp}))});
 return JSON.parse(JSON.stringify(rows));
}
export function lookup(rows,query,{kind,location,limit=20}={}){
 if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('limit must be 1–100');
 const q=query.trim().toLowerCase(),filtered=rows.filter(r=>(!kind||r.kind===kind)&&(!location||r.location===location));
 const exact=filtered.filter(r=>r.id.toLowerCase()===q||(r.aliases||[]).some(a=>a.toLowerCase()===q));
 return (exact.length?exact:filtered.filter(r=>!q||r.name.toLowerCase().includes(q)||r.id.toLowerCase().includes(q))).slice(0,limit);
}
export function record(row,readFile=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')){
 const content=readFile(row.path);if(!row.path.endsWith('.json'))return content;
 const parsed=JSON.parse(content);if(!Array.isArray(parsed)){if(parsed.id!==row.id)throw Error('Mismatched ID '+row.id);return parsed;}
 const found=parsed.find(x=>x.id===row.id);if(!found)throw Error('Missing canonical record '+row.id);return found;
}
export function markdown(rows,kind){
 const safe=v=>String(v??'').replace(/\|/g,'/').replace(/\n/g,' ');
 return '# '+kind+' directory (DM only)\n\nBaseline, not live state. Read canonical records.\n\n| ID | Name | Location | Time/window | Reference |\n|---|---|---|---|---|\n'+rows.filter(r=>r.kind===kind).map(r=>'| '+[r.id,r.name,r.location,r.time||(typeof r.window==='object'?r.window.start+'–'+r.window.end:r.window),'['+r.path+'](../'+r.path+')'].map(safe).join(' | ')+' |').join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [command,query='',...args]=process.argv.slice(2);
 const rows=build(read);
 if(command==='build'){writeFileSync(new URL('./reference-index.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');for(const kind of ['npc','location','event','fact','clue','item','encounter','quest','festival'])writeFileSync(new URL('./'+kind+'-directory.md',import.meta.url),markdown(rows,kind));}
 else if(command==='find'||command==='show'){const options={};for(let i=0;i<args.length;i+=2){const key=args[i];if(!['--kind','--location','--limit'].includes(key)||args[i+1]===undefined)throw Error('Invalid option '+key);options[key.slice(2)]=key==='--limit'?Number(args[i+1]):args[i+1];}const matches=lookup(rows,query,options);if(command==='show'){if(matches.length!==1)throw Error('Choose exact ID; matches: '+matches.map(r=>r.id).join(', '));const value=record(matches[0]);console.log(typeof value==='string'?value:JSON.stringify(value,null,2));}else console.log(JSON.stringify(matches,null,2));}
 else{console.error('Usage: node dm/reference.mjs build | find QUERY [--kind KIND] [--location LOC-ID] [--limit N] | show ID');process.exitCode=1;}
}
