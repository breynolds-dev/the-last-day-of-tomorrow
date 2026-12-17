// Conditional local geometry + real Phase6 ledger; no access or route grants.
import {readFileSync} from 'node:fs';
import {shortest} from '../finale/routes/route-engine.mjs';
import {initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {createMalachar,malacharStep} from './malachar-turn-screen.mjs';
import {createRuntime,schedule,advance,adjudicate,acknowledge,assertEnergy,seconds,queueControlWork,interruptControlWork} from '../dm/runtime/state.mjs';
const read=x=>JSON.parse(readFileSync(new URL('../'+x,import.meta.url),'utf8'));
const travelGraph=read('world/travel.json'),locations=read('world/locations.json');
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:travelGraph.flags};
const fixtureReg={locations:locations.map(x=>x.id),items:[],npcs:[],facts:[]};
export const G='LOC-CI-03',T='LOC-CI-04',E='LOC-CI-05';
const check=(v,m)=>{if(!v)throw Error(m)},actor=(s,id)=>id==='boss'?s.combat.boss:s.combat.pcs[id],ids=s=>s.combat.order;
const pos=(s,id)=>s.pos[id],distance=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i]))),eye=p=>[p[0],p[1],p[2]+5];
const box=(x,y,h)=>({lo:[x-2.5,y-2.5,0],hi:[x+2.5,y+2.5,h]});
const boards={[G]:{size:[80,60],solids:[box(30,20,15),box(50,40,15)]},[T]:{size:[100,80],solids:[box(20,20,10),box(80,20,10),box(20,60,10),box(80,60,10),box(50,65,10)]},[E]:{size:[60,60],solids:[]}};
export const housings={life:[15,15,0],form:[65,15,0],power:[15,45,0],rule:[65,45,0]};
const controls={[T]:[50,35,0],[E]:[30,30,0]};
// Interior gate-adjacent cells; energy chamber arrivals are explicit sample hypotheses.
export const passages={[G]:{[T]:[40,55,0],[E]:[75,30,0]},[T]:{[G]:[50,5,0],[E]:[95,40,0]},[E]:{[G]:[5,25,0],[T]:[30,5,0]}};
const inTransit=(s,id)=>!!s.transit?.[id]&&s.transit[id].mode!=='contact';
const corridorBoard={size:[60,30],solids:[]};
const boardFor=scene=>boards[scene]??(scene.startsWith('corridor:')?corridorBoard:null);
const inside=(p,b)=>p.every((x,i)=>x>=b.lo[i]&&x<=b.hi[i]);
function crosses(a,b,box){let lo=0,hi=1;for(let i=0;i<3;i++){const d=b[i]-a[i];if(!d){if(a[i]<box.lo[i]||a[i]>box.hi[i])return false;continue}const u=(box.lo[i]-a[i])/d,v=(box.hi[i]-a[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false}return true}
const solids=(s,id)=>boardFor(actor(s,id).scene).solids;
const clear=(s,id,a,b)=>!solids(s,id).some(o=>crosses(a,b,o));
const legal=(s,id,p)=>{const board=boardFor(actor(s,id).scene);return board&&Array.isArray(p)&&p.length===3&&p.every(x=>Number.isInteger(x)&&x%5===0)&&p[0]>=5&&p[0]<=board.size[0]-5&&p[1]>=5&&p[1]<=board.size[1]-5&&p[2]>=0&&p[2]<=(id==='boss'?20:0)&&!board.solids.some(b=>inside(p,b))&&!ids(s).some(k=>k!==id&&!actor(s,k).dead&&actor(s,k).scene===actor(s,id).scene&&distance(pos(s,k),p)===0)};
const measurePoint=(s,id,p)=>({distance:distance(pos(s,id),p),visible:clear(s,id,eye(pos(s,id)),eye(p)),cover:0});
export const measure=(s,a,b)=>!inTransit(s,a)&&!inTransit(s,b)&&actor(s,a).scene===actor(s,b).scene?measurePoint(s,a,pos(s,b)):{distance:Infinity,visible:false,cover:0};
const ready=(s,id)=>{const c=s.combat,p=actor(s,id);check(!inTransit(s,id)&&c.turn?.id===id&&p.hp>0&&!p.dead&&(id==='boss'||!p.incapUntil||p.incapUntil<p.turnNumber),'actor not ready');return c.turn};
const spend=(s,id)=>{const t=ready(s,id);check(t.action,'action spent');t.action=false};
const canStep=(s,id,a,b)=>legal(s,id,b)&&clear(s,id,a,b)&&(s.combat.turn.disengaged||!ids(s).some(k=>k!==id&&(id==='boss')!==(k==='boss')&&actor(s,k).hp>0&&actor(s,k).scene===actor(s,id).scene&&distance(a,pos(s,k))<=(k==='boss'?10:5)&&distance(b,pos(s,k))>(k==='boss'?10:5)));
export function pathTo(s,id,goal,range){const t=ready(s,id),start=pos(s,id);if(actor(s,id).prone)return [];const q=[{p:start,path:[]}],seen=new Set([start.join()]);let best=q[0];for(let i=0;i<q.length;i++){const {p,path}=q[i];if(distance(p,goal)<=range&&clear(s,id,eye(p),eye(goal)))return path;if(distance(p,goal)<distance(best.p,goal))best=q[i];if(path.length*5>=t.move)continue;for(const dx of [-5,0,5])for(const dy of [-5,0,5])for(const dz of id==='boss'?[-5,0,5]:[0]){if(!dx&&!dy&&!dz)continue;const b=[p[0]+dx,p[1]+dy,p[2]+dz];if(seen.has(b.join())||!canStep(s,id,p,b))continue;seen.add(b.join());q.push({p:b,path:[...path,b]})}}return best.path}
export function coneTargets(s,aim){check(Array.isArray(aim)&&aim.length===3&&aim.every(Number.isFinite),'invalid aim');const from=pos(s,'boss'),v=aim.map((x,i)=>x-from[i]),len=Math.hypot(...v);check(len>0,'zero cone direction');return Object.keys(s.combat.pcs).filter(id=>{if(actor(s,id).dead||!measure(s,'boss',id).visible)return false;const delta=pos(s,id).map((x,i)=>x-from[i]),ax=delta.reduce((n,x,i)=>n+x*v[i]/len,0);return ax>0&&ax<=60&&Math.hypot(...delta.map((x,i)=>x-ax*v[i]/len))<=ax/2+1e-9})}
const ack=r=>{for(const d of [...r.decisions])acknowledge(r,d.id,'conditional fixture: DM notice reviewed; no further world changes')};
function until(r,target){while(r.status==='active'&&r.clock<target){ack(r);advance(r,target,ctx)}ack(r)}
function sync(s){const r=s.runtime;for(const p of Object.values(s.combat.pcs)){if(r.status!=='active')break;const q=r.world.pcs.find(x=>x.id===p.id);if(p.hp!==q.hp||p.dead!==q.dead)adjudicate(r,{pc:{id:p.id,hp:p.hp,dead:p.dead},dmApproved:true,evidence:'actual fixture combat HP/death'},ctx)}if(s.job&&!r.pending.some(x=>x.id===s.job.id))s.job=null;
 if(s.incremental&&r.status==='active'){const work=r.pending.find(x=>x.type==='control-work');if(work){const p=s.combat.pcs[work.actor];if(p.incapUntil>0&&p.incapUntil>=p.turnNumber)interruptControlWork(r,{id:work.id,dmApproved:true,expectedRevision:r.revision,evidence:'actual fixture incapacitation before interval completion'})}}
}
function bell(s){const c=s.combat,h=c.bell.holder;if(c.bell.spent)malacharStep(c,{type:'bellRange',verified:true,inRange:measure(s,h,'boss').visible&&measure(s,h,'boss').distance<=30})}
export function createCitadel({party,bossPos,returnPos=[40,30,0],start=seconds('17:00'),incremental=false,travelEnabled=false,corridorEnabled=false,verifiedRoutes=[],...options}){
 check(options.verified===true&&options.sourceConnected!==false,'conditional actual prior access and connected start required');
 const combat=createMalachar({party,...options}),baseline={pcs:party.map(p=>({id:p.id,hp:p.hp,maxHp:p.hp,dead:false,location:combat.pcs[p.id].scene})),flags:['seal-intact'],npcs:{},items:{}};
 check(!travelEnabled||incremental,'travel fixture requires incremental control work');
 check(!corridorEnabled||travelEnabled,'corridor fixture requires travel');
 check(verifiedRoutes.every(x=>Array.isArray(x)&&x.length===2&&passages[x[0]]?.[x[1]]),'invalid verified route');
 const runtime=createRuntime({...ctx,baseline:travelEnabled?initializeWorld(baseline.pcs,fixtureReg):baseline});until(runtime,start);
 check(runtime.status==='active'&&start>=seconds('16:00'),'invalid starting time');
 const s={combat,runtime,pos:{boss:[...bossPos],...Object.fromEntries(party.map(p=>[p.id,[...p.pos]]))},returnPos,start,completed:0,job:null,serial:0,operations:0,incremental,travelEnabled,corridorEnabled,verifiedRoutes:structuredClone(verifiedRoutes),transit:{},journeys:[]};
 for(const id of ids(s))check(legal(s,id,pos(s,id)),'invalid cell '+id);return s
}
function control(s,e){const c=s.combat,r=s.runtime,p=actor(s,e.id),point=controls[p.scene];check(point&&measurePoint(s,e.id,point).visible&&distance(pos(s,e.id),point)<=5,'control inaccessible');const spec= e.operation==='source-off'?{rounds:2}:e.operation==='outlet'&&['return','contain','disperse'].includes(e.sink)&&p.scene===E?{rounds:100,sink:e.sink}:e.operation==='release'&&p.scene===E&&e.consent===true&&e.warned===true?{rounds:1,consent:true,warned:true}:null;
 check(spec,'unsupported or unauthorized operation');spend(s,e.id);
 if(s.incremental&&e.operation!=='release'){
  queueControlWork(r,{id:'citadel-'+(++s.serial),actor:e.id,operation:e.operation,control:p.scene===T?'primary':'fallback',...(e.sink?{sink:e.sink}:{}),dmApproved:true,expectedRevision:r.revision,evidence:'actual fixture adjacent console Utilize action, verified access'},ctx);s.operations++;return;
 }
 if(!s.job){check(e.operation!=='source-off'||r.energy.sourceConnected,'already isolated');const id='citadel-'+(++s.serial);schedule(r,{id,actor:e.id,type:e.operation,seconds:spec.rounds*6,dmApproved:true,evidence:'conditional known procedure, actual adjacent intact control and verified operator access',...spec},ctx);s.job={id,actor:e.id,operation:e.operation,sink:e.sink,rounds:spec.rounds,work:0,last:0};}
 const j=s.job;check(j.actor===e.id&&j.operation===e.operation&&j.sink===e.sink&&j.last!==c.round,'operator or operation mismatch');j.last=c.round;j.work++;s.operations++;
}
function depart(s,e){
 const c=s.combat,r=s.runtime,id=e.id,p=actor(s,id),t=ready(s,id),from=p.scene,to=e.scene,gate=passages[from]?.[to];
 check(!s.transit[id]&&s.travelEnabled&&e.verified===true&&s.verifiedRoutes.some(x=>x[0]===from&&x[1]===to),'actual passage access required');
 check(gate&&distance(pos(s,id),gate)===0&&t.move>=5&&!p.prone,'must reach passage and have movement');
 check(t.disengaged||!ids(s).some(k=>k!==id&&(id==='boss')!==(k==='boss')&&c.hostile&&actor(s,k).hp>0&&actor(s,k).scene===from&&distance(gate,pos(s,k))<=(k==='boss'?10:5)),'unresolved opportunity attack at departure');
 const route=shortest(travelGraph,locations,from,to,r.world.flags);
 check(route&&route.path.length===2&&route.minutes>0,'direct route unavailable');
 const note='journey-'+(++s.serial),arrive=r.clock+route.minutes*60;
 if(id!=='boss'&&!s.corridorEnabled)schedule(r,{id:note,actor:id,type:'note',seconds:route.minutes*60,dmApproved:true,evidence:'verified unobstructed direct passage, no corridor encounter assumed'},ctx);
 s.transit[id]={from,to,depart:r.clock,arrive,note,...(s.corridorEnabled?{mode:'travel',total:route.minutes*20,progress:0,canTravel:true}: {})};p.scene='transit:'+id;t.move=0;t.action=false;t.bonus=false;s.journeys.push({type:'depart',id,from,to,clock:r.clock,arrive});bell(s);
}
// In the opt-in corridor abstraction, a graph travel interval is two half-tick
// units. Contact at a mid-interval crossing gets only the actual partial credit.
// No physical feet-per-minute or canon corridor map is inferred from graph time.
const edge=j=>[j.from,j.to].sort().join('|');
const position=j=>j.from<j.to?j.progress:j.total-j.progress;
const setPosition=(j,x)=>{j.progress=j.from<j.to?x:j.total-x};
const direction=j=>j.from<j.to?1:-1;
const corridorScene=j=>'corridor:'+edge(j);
const mobile=(s,id)=>{const p=actor(s,id);return p.hp>0&&!p.dead&&!p.prone&&(id==='boss'||!p.incapUntil||p.incapUntil<p.turnNumber)};
function enterContact(s,id,x){
 const j=s.transit[id],p=actor(s,id);setPosition(j,x);j.mode='contact';p.scene=corridorScene(j);
 // Explicit sampled contact geometry only; a room scene cannot reach into it.
 const candidates=id==='boss'?[[25,10,0],[25,15,0]]:[[35,10,0],[40,10,0],[45,10,0],[50,10,0],[35,15,0],[40,15,0]];
 const cell=candidates.find(p=>legal(s,id,p));check(cell,'contact placement unavailable');s.pos[id]=cell;
 s.journeys.push({type:'intercept',id,edge:edge(j),progress:j.progress,clock:s.runtime.clock});
}
function corridorAdvance(s){
 const active=Object.entries(s.transit),b=s.transit.boss;
 const steps=new Map(active.map(([id,j])=>[id,{old:position(j),next:position(j)+(j.mode==='travel'&&j.canTravel&&mobile(s,id)?direction(j)*Math.min(2,j.total-j.progress):0)}]));
 // Find first actual crossing of the moving boss and a PC on the same edge.
 // A stationary contact can receive later travelers. Moving away from an
 // existing contact is permitted only after an explicit resolution/resume.
 if(b&&s.combat.hostile&&s.combat.boss.hp>0&&!s.combat.boss.dead){
  let contact=null;
  const bs=steps.get('boss');
  for(const [id,j] of active){
   if(id==='boss'||edge(j)!==edge(b)||actor(s,id).dead||j.mode==='contact'&&b.mode==='contact')continue;
   const ps=steps.get(id),d0=ps.old-bs.old,d1=ps.next-bs.next;
   if(d0===0&&j.resumedAt===s.runtime.clock-6&&b.mode==='contact')continue;
   if(d0===0&&b.resumedAt===s.runtime.clock-6&&j.mode==='contact')continue;
   if(d0!==0&&d0*d1>0)continue;
   const f=d0===0?0:d0/(d0-d1);
   const x=bs.old+(bs.next-bs.old)*f;
   if(f<0||f>1||!Number.isFinite(x))continue;
   if(!contact||f<contact.f)contact={f,x};
  }
  if(contact){
   const {f,x}=contact;
   // Only those actually at the encounter point at this boundary join.
   if(b.mode!=='contact')enterContact(s,'boss',x);
   for(const [id,j] of active){
    if(id==='boss'||j.mode==='contact'||edge(j)!==edge(b)||actor(s,id).dead)continue;
    const p=steps.get(id);
    // Allies crossing the stopped boss later in the same interval also meet it.
    const at=p.old+(p.next-p.old)*f;
    if(at===x||(at-x)*(p.next-x)<=0)enterContact(s,id,x);
   }
   bell(s);
  }
 }
 for(const [id,j] of active)if(j.mode==='travel')setPosition(j,steps.get(id).next);
}
function resumeCorridor(s,e){
 const id=e.id,j=s.transit[id],p=actor(s,id),t=ready(s,id),to=e.scene;
 check(s.corridorEnabled&&j?.mode==='contact'&&e.verified===true&&(to===j.to||to===j.from),'actual corridor continuation required');
 const from=to===j.to?j.from:j.to;
 check(s.verifiedRoutes.some(x=>x[0]===from&&x[1]===to),'actual passage access required');
 const route=shortest(travelGraph,locations,from,to,s.runtime.world.flags);
 check(route?.path.length===2&&route.minutes*20===j.total,'direct passage no longer available');
 const opponents=ids(s).filter(k=>k!==id&&(id==='boss')!==(k==='boss')&&actor(s,k).scene===p.scene&&actor(s,k).hp>0&&!actor(s,k).dead);
 // Active hostility requires actual retreat from the sampled corridor boundary,
 // not an unearned departure or automatic escape. A peaceful/defeated contact can resume directly.
 if(s.combat.hostile&&opponents.length){
  const gate=[to>from?55:5,15,0];
  check(distance(pos(s,id),gate)===0&&t.move>=5&&!p.prone,'must reach corridor boundary');
  check(t.disengaged||!opponents.some(k=>distance(pos(s,id),pos(s,k))<=(k==='boss'?10:5)),'unresolved corridor opportunity attack');
 }
 check(!p.prone&&t.move>=5,'movement unavailable');
 const x=position(j);j.from=from;j.to=to;setPosition(j,x);j.mode='travel';j.canTravel=true;j.resumedAt=s.runtime.clock;p.scene='transit:'+id;
 t.move=0;t.action=false;t.bonus=false;s.journeys.push({type:'resume',id,from,to,progress:j.progress,clock:s.runtime.clock});bell(s);
}
function arrivals(s){
 const r=s.runtime,c=s.combat;
 if(r.status!=='active')return;
 if(s.corridorEnabled)corridorAdvance(s);
 for(const [id,j] of Object.entries(s.transit)){
  if(s.corridorEnabled?(j.mode!=='travel'||j.progress<j.total):r.clock<j.arrive)continue;
  const p=actor(s,id);
  if(p.dead||p.hp<=0)continue; // no automatic corpse transport or rescue
  if(id!=='boss'&&!s.corridorEnabled)check(r.log.some(x=>x.type==='action-complete'&&x.id===j.note),'travel completion not recorded');
  const gate=passages[j.to][j.from],old=p.scene;p.scene=j.to;const vacant=legal(s,id,gate);p.scene=old;
  if(!vacant)continue; // doorway occupied; wait outside until a legal arrival cell is available.
  malacharStep(c,{type:'travel',id,scene:j.to,verified:true,actualTravel:true});
  if(id!=='boss')applyWorldTransaction(r,{expectedRevision:r.revision,dmApproved:true,evidence:'actual elapsed direct journey and vacant arrival gate',operations:[{type:'pc-move',id,location:j.to}]},fixtureReg);
  s.pos[id]=[...gate];delete s.transit[id];s.journeys.push({type:'arrive',id,scene:j.to,clock:r.clock});bell(s);
 }
}
function apply(s,e){const c=s.combat,r=s.runtime,id=e.id;
 check(r.status==='active','runtime ended');
 if(e.type!=='start'&&e.type!=='roundBoundary'&&!(s.corridorEnabled&&e.type==='cease'))check(s.completed<c.round,'no active round');
 if(s.travelEnabled&&!['start','end','roundBoundary','deathSave'].includes(e.type)){
  const source=['teleport','catastrophe','scepter','legendScepter','rebuke','explain','pwk','disintegrate'].includes(e.type)?'boss':id;
  check(!inTransit(s,source)&&!inTransit(s,e.target),'traveler unavailable in local scene');
 }
 if(e.type==='roundBoundary'){check(!c.turn&&c.cursor===0&&c.round===s.completed+1,'incomplete round');if(s.job){const j=s.job;check(j.last===c.round,'interrupted operation: fixture requires explicit interruption adjudication');check(j.work===j.rounds||r.pending.find(x=>x.id===j.id).end>r.clock+6,'insufficient actual work')}
  if(s.incremental){const a=r.pending.find(x=>x.type==='control-work');if(a){const p=actor(s,a.actor),point=controls[p.scene];if(!point||distance(pos(s,a.actor),point)>5||!measurePoint(s,a.actor,point).visible)interruptControlWork(r,{id:a.id,dmApproved:true,expectedRevision:r.revision,evidence:'operator left actual control before boundary'})}}
  until(r,r.clock+6);s.completed++;if(s.travelEnabled)arrivals(s);check(r.clock===s.start+s.completed*6,'clock drift');if(s.job&&!r.pending.some(x=>x.id===s.job.id))s.job=null;malacharStep(c,{type:'sourceState',verified:true,connected:r.energy.sourceConnected});assertEnergy(r);return}
 if(e.type==='start'){check(c.cursor!==0||s.completed===c.round,'advance shared round before next turn');const old=c.boss.body;bell(s);malacharStep(c,e);if(c.boss.body!==old){if(s.corridorEnabled&&s.transit.boss){delete s.transit.boss;s.journeys.push({type:'restored',id:'boss',scene:c.boss.scene,clock:r.clock})}check(legal(s,'boss',s.returnPos),'Life return cell not available');s.pos.boss=[...s.returnPos];bell(s)}c.turn.move=id==='boss'?120:30;if(inTransit(s,id)){if(s.corridorEnabled)s.transit[id].canTravel=mobile(s,id);c.turn.move=0;c.turn.action=false;c.turn.bonus=false}return}
 if(e.type==='depart'){depart(s,e);return}
 if(e.type==='resumeCorridor'){resumeCorridor(s,e);return}
 if(e.type==='control'){control(s,e);return}
 if(e.type==='move'){const t=ready(s,id);check(!actor(s,id).prone&&Array.isArray(e.path)&&e.path.length*5<=t.move,'movement unavailable');for(const p of e.path){check(distance(pos(s,id),p)===5&&canStep(s,id,pos(s,id),p),'illegal step or unresolved opportunity attack');s.pos[id]=[...p];c.turn.move-=5;bell(s)}return}
 if(e.type==='disengage'){spend(s,id);c.turn.disengaged=true;return}
 if(e.type==='stand'){const t=ready(s,id);check(t.move>=15,'insufficient movement');malacharStep(c,{...e,movementAvailable:true});c.turn.move-=15;return}
 if(e.type==='teleport'){check((!e.scene||e.scene===c.boss.scene)&&legal(s,'boss',e.destination),'illegal destination');const m=measurePoint(s,'boss',e.destination);malacharStep(c,{...e,...m,unoccupied:true,scene:c.boss.scene,destination:e.destination.slice(0,2)});s.pos.boss=[...e.destination];bell(s);return}
 if(e.type==='catastrophe'){const targets=coneTargets(s,e.aim);check(Array.isArray(e.saves)&&targets.length===e.saves.length&&targets.every(k=>e.saves.some(x=>x.id===k)),'incorrect cone membership');e={...e,exactArea:true,saves:e.saves.map(x=>({...x,inArea:true}))}}
 else if(['pwk','disintegrate','scepter','legendScepter','rebuke','explain'].includes(e.type)){const m=measure(s,'boss',e.target);e={...e,...m,hearing:m.visible}}
 else if(['attack','spell','study'].includes(e.type)){const m=measure(s,id,'boss');e={...e,...m,seesOrHears:m.visible};if(e.ally){const a=measure(s,id,e.ally);e={...e,allyDistance:a.distance,signal:a.visible}}}
 else if(['heal','ward'].includes(e.type))e={...e,...measure(s,id,e.target)};
 else if(['disconnect','housingAttack','repair','shears','legalRule'].includes(e.type)){const m=measurePoint(s,id,housings[e.key]);e={...e,...m,access:m.visible}}
 else if(e.type==='bell')e={...e,inRange:measure(s,id,'boss').visible&&measure(s,id,'boss').distance<=30};
 else check(['end','deathSave'].includes(e.type)||s.corridorEnabled&&e.type==='cease'&&Object.values(s.transit).some(j=>j.mode==='contact'),'unsupported spatial event');
 if(e.counter)e={...e,counter:{...e.counter,...measure(s,id,'boss')}};
 malacharStep(c,e);if(e.type==='end'&&inTransit(s,id))c.after=null;sync(s);bell(s);
}
export function citadelStep(s,e){const n=structuredClone(s);apply(n,e);Object.assign(s,n);return s}
