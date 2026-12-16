// Conditional preparation ledgers, not runtime state mutation or authority grants.
import {readFileSync} from "node:fs";
import {shortest} from "../finale/routes/route-engine.mjs";
const read=p=>JSON.parse(readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const locations=read("world/locations.json"),travel=read("world/travel.json"),npcs=read("npcs/schedules.json"),scenes=read("knowledge/scenes.json"),events=read("timeline/events.json");
const minute=s=>{const [h,m]=s.split(":").map(Number);return h*60+m};
const at=id=>minute(events.find(e=>e.id===id).time);
const path=(a,b,flags=[])=>shortest(travel,locations,a,b,flags);
function check(ok,message){if(!ok)throw Error(message)}
export function npcPresent(id,location,start,end=start){
 const n=npcs.find(x=>x.id===id);check(n,"unknown NPC");
 let loc=n.initial,available=0;
 for(const move of n.moves){
  const arrival=minute(move.arrive),journey=path(loc,move.to);check(journey,"no NPC route");
  const departure=arrival-journey.minutes;
  if(loc===location&&start>=available&&end<=departure&&start<departure)return true;
  available=arrival;loc=move.to;
 }
 return loc===location&&start>=available;
}
const SA="LOC-SA-02",CR="LOC-CR-03",REC="LOC-CR-04";
function makeLedger(permissions){
 let clock=360,location="LOC-IN-01";const rows=[],facts=new Set(),flags=new Set();
 const record=(id,duration,actor=null)=>{
  const start=clock,end=clock+duration;
  check(end<=1080,"action crosses loop deadline");
  check(!actor||npcPresent(actor,location,start,end),id+": actor absent for full action");
  rows.push({id,location,start,end,actor});clock=end;
 };
 const go=(where)=>{
  const d=path(location,where,[...flags]);check(d,"no route");
  check(where!==CR||flags.has("treasury-authorized"),"treasury attendance not granted");
  check(clock+d.minutes<=1080,"travel crosses loop deadline");
  const entry={id:"travel",location:where,from:location,path:d.path,start:clock,end:clock+d.minutes};
  if(d.minutes)rows.push(entry);clock=entry.end;location=where;
 };
 const wait=t=>{if(clock<t)record("wait",t-clock)};
 const clue=id=>{
  const c=scenes.find(x=>x.id===id);check(c&&c.location===location,id+": wrong location");
  wait(minute(c.window.start));check(clock+c.minutes<=minute(c.window.end),id+": window closed");
  for(const e of c.events)check(clock>=at(e),id+": event not occurred");
  for(const a of c.actors)check(npcPresent(a,location,clock,clock+c.minutes),id+": actor absent");
  record(id,c.minutes);for(const f of c.reveals)facts.add(f);
 };
 const permit=(key,id,minutes,actor=null)=>{check(permissions[key]===true,id+": actual permission/cooperation required");record(id,minutes,actor)};
 return {go,wait,clue,record,permit,flags,rows,facts,get clock(){return clock},get location(){return location}};
}
export const required={
 kevin:["staffAccess","voluntaryFitting","rationConsent","beaconAccess","cabinetAccess"],
 aurelius:["attendance","reserveReconciliation","safeguardAccess","maintenanceAccess"]
};
export function dayPlan(boss,{permissions={},late=0}={}){
 check(required[boss],"unknown boss");check(Number.isInteger(late)&&late>=0,"invalid delay");
 const l=makeLedger(permissions);
 if(boss==="kevin"){
  l.go("LOC-SA-01");l.clue("CL-12");l.clue("CL-31");
  // Public viewing rail does NOT grant entry to staff enclosure.
  l.go(SA);l.wait(480+late);l.clue("CL-14");
  l.permit("staffAccess","supervised staff access / safety request",5,"NPC-margaret");
  l.permit("voluntaryFitting","K-P2 halter",5,"NPC-margaret");
  l.record("physical reposition / handling",1,"NPC-margaret");
  l.permit("voluntaryFitting","K-P6 foreboots",5,"NPC-margaret");
  l.record("physical reposition / handling",1,"NPC-margaret");
  l.permit("voluntaryFitting","K-P10 fit ONLY; do not activate",5,"NPC-margaret");
  l.record("physical reposition to feed trough",1);
  l.permit("rationConsent","K-P1 ration prepare without feeding",5,"NPC-margaret");
  l.record("physical reposition to west rack",1);
  l.permit("beaconAccess","K-P11 west arm",2);
  l.permit("cabinetAccess","K-P12 west prepare",2);
  l.record("walk to east rack",1);
  l.permit("beaconAccess","K-P11 east arm",2);
  l.permit("cabinetAccess","K-P12 east prepare",2);
  const ready=l.clock;
  // Margaret's scheduled absence is respected; no assumed NPC combat help.
  l.wait(655);l.record("physical reposition to trough / actual feeding",1);
  l.permit("rationConsent","K-P1 voluntary eat",1,"NPC-margaret");
  const rationExpires=l.clock+10;
  l.record("walk to actual staging positions",1);
  check(l.clock<=at("EVT-07"),"not ready at fireworks");
  l.wait(at("EVT-07"));
  return {boss,ready,trigger:l.clock,rationExpires,rows:l.rows,conditional:true,flags:[...l.flags],facts:[...l.facts]};
 }else{
  l.go(REC);l.wait(at("EVT-31")+late);l.clue("CL-37");
  l.permit("reserveReconciliation","A-P8 signed reconciliation from Tamsin",10,"NPC-clerk");
  l.permit("attendance","I-11 appointment paperwork",5,"NPC-clerk");l.flags.add("treasury-authorized");
  l.go(CR);l.wait(at("EVT-34"));
  // Actual keeper/guardian present and permission explicitly granted; no free authority.
  l.permit("safeguardAccess","emergency safety servicing authorization",5);
  l.permit("reserveReconciliation","A-P8 present signed reconciliation",5,"NPC-aurelius");
  l.record("walk to audit desk",1);
  l.permit("maintenanceAccess","A-P5 lair plate disconnect",2);
  l.record("walk to prism",1);l.permit("safeguardAccess","A-P13 align (not activate)",2);
  l.record("walk to interlock",1);l.permit("safeguardAccess","A-P14 arm",2);
  l.record("walk to west dispenser",1);l.permit("safeguardAccess","A-P15 west prepare",2);
  l.record("walk to east dispenser",1);l.permit("safeguardAccess","A-P15 east prepare",2);
  return {boss,ready:l.clock,trigger:null,rows:l.rows,conditional:true,flags:[...l.flags],facts:[...l.facts]};
 }
}

// Tactical board hypotheses: selected open squares, actual movement still DM-adjudicated.
// 5-ft grid; Chebyshev steps; pool/known shelf footprints and column/rack squares blocked.
// Unknown boulder extent, rail crossings, objects/occupants and reach are not certified.
export const boards={
 kevin:{width:150,height:120,center:[75,60],exposure:[65,55],interrupt:[30,30],second:[120,25],cabinets:[[30,30],[120,25]],
  obstacles:[[30,30],[120,25]],rects:[[10,45,40,85]]},
 aurelius:{width:100,height:80,center:[50,55],exposure:[50,45],interrupt:[50,15],cabinets:[[20,30],[80,30]],
  obstacles:[[30,30],[70,30],[30,65],[70,65],[50,25],[50,45],[50,15],[20,30],[80,30]],rects:[[10,40,25,65],[75,40,90,65]]}
};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export const distance=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
const adjacent=(a,b)=>distance(a,b)<=5;
const inRect=(p,r)=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3];
const valid=(b,p,center=b.center)=>p.every(x=>Number.isInteger(x)&&x%5===0)&&p[0]>=5&&p[0]<=b.width-5&&p[1]>=15&&p[1]<=b.height-5&&!b.obstacles.some(o=>same(o,p))&&!b.rects.some(r=>inRect(p,r))&&distance(p,center)>=15;
function gridRoute(b,from,to,center=b.center,occupied=[]){
 const q=[from],seen=new Set([from.join(",")]),prev=new Map();
 for(let i=0;i<q.length;i++){
  const p=q[i];
  if(same(p,to)){
   const route=[p];while(!same(route[0],from))route.unshift(prev.get(route[0].join(",")));
   return route;
  }
  for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
   const n=[p[0]+dx,p[1]+dy],key=n.join(",");
   if((dx||dy)&&valid(b,n,center)&&!seen.has(key)&&!occupied.some(o=>same(o,n))){seen.add(key);prev.set(key,p);q.push(n)}
  }
 }
 return null;
}
function near(b,from,fixture,center,occupied=[]){
 const candidates=[];
 for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
  const p=[fixture[0]+dx,fixture[1]+dy];
  if(!same(p,fixture)&&valid(b,p,center)&&!occupied.some(o=>same(o,p))){
   const route=gridRoute(b,from,p,center,occupied);if(route)candidates.push({p,feet:(route.length-1)*5,route});
  }
 }
 return candidates.sort((a,b)=>a.feet-b.feet||a.p[0]-b.p[0]||a.p[1]-b.p[1])[0];
}
// A round is modeled conservatively: party activation completes at end of its six-second
// round, boss sampled first at its start. Equal-time completions precede next boss sample.
export function tactical({boss,size=4,mask=7,preissue=true,delay=0,speed=30,center=boards[boss]?.center,initialCenter=boards[boss]?.center,bossMoves=[],destroy=[],lineBreak=[],helper=false,beaconSide=0,westCount=Math.min(3,size)}={}){
 const b=boards[boss];check(b&&Number.isInteger(size)&&size>=3&&size<=6,"invalid party");
 check([25,30,35].includes(speed)&&Number.isInteger(delay)&&delay>=0&&delay%6===0,"invalid timing");
 check(!helper,"No NPC helper without actual independent action ledger");
 // Preissued seals completed delay seconds before first boss turn; each recipient
 // spent its own 60 seconds at its own cabinet; all stock finite, never more than three/site.
 check([0,1].includes(beaconSide)&&(boss==="kevin"||beaconSide===0),"invalid beacon");
 check(Number.isInteger(westCount)&&westCount>=0&&westCount<=3&&size-westCount<=3,"invalid cabinet allocation");
 const beacon=beaconSide?b.second:b.interrupt;
 const stock=[3,3],actors=[];
 for(let i=0;i<size;i++){
  const side=i<westCount?0:1,cab=b.cabinets[side],occupied=actors.map(a=>a.pos);
  const spot=near(b,[cab[0],cab[1]-5],cab,initialCenter,occupied);check(spot&&Number.isFinite(spot.feet),"no staged position");
  actors.push({id:i,side,pos:spot.p,sealUntil:0,issued:false});
 }
 const initialPositions=actors.map(a=>({id:a.id,side:a.side,pos:[...a.pos]}));
 const history=[],effects={exposureUntil:0,interruptUntil:0},dead=new Set(destroy.filter(x=>x.round<0).map(x=>x.device));
 const issue=(a,end)=>{check(stock[a.side]>0&&!a.issued,"seal stock/recipient exhausted");stock[a.side]--;a.issued=true;a.sealUntil=end+60};
 if((mask&4)&&preissue)for(const a of actors){if(destroy.some(d=>d.device==="cabinet"+a.side&&d.round<0))continue;issue(a,-delay);history.push({round:-1,actor:a.id,action:"issue (60 seconds)",side:a.side,end:-delay,expires:a.sealUntil})}
 // Pair/all portfolios: select activation operators by legal grid distance. Each actor
 // can do one main action/round, with movement bounded by speed; no assumed Surge/Dash+Utilize.
 let exposureSpent=false,interruptSpent=false;
 const snapshots=[];
 for(let r=0;r<12;r++){
  const t=r*6;
  for(const d of destroy.filter(x=>x.round===r))dead.add(d.device);
  const move=bossMoves.filter(x=>x.round<=r).at(-1);const here=move?.center??center;
  const present=here[0]>=0&&here[0]<=b.width&&here[1]>=0&&here[1]<=b.height;
  const e=effects.exposureUntil>t&&(boss==="kevin"||present&&!dead.has("exposure")&&!lineBreak.includes(r)&&distance(here,b.exposure)<=60);
  const i=effects.interruptUntil>t&&!dead.has("interrupt")&&present&&(boss==="aurelius"||distance(here,beacon)<=60);
  const count=actors.filter(a=>a.sealUntil>t).length;
  snapshots.push({round:r,t,exposure:e,interrupt:i,seals:count,full:(!(mask&1)||e)&&(!(mask&2)||i)&&(!(mask&4)||count===size)});
  const acted=new Set();
  if(mask&4&&!preissue)for(const a of actors){
   if(!a.issued&&!dead.has("cabinet"+a.side)&&adjacent(a.pos,b.cabinets[a.side])){
    issue(a,t+6);acted.add(a.id);history.push({round:r,actor:a.id,action:"issue",side:a.side,end:t+6,expires:a.sealUntil});
   }
  }
  for(const [key,bit,spent,base] of [["exposure",1,exposureSpent,b.exposure],["interrupt",2,interruptSpent,beacon]]){
   if(!(mask&bit)||spent||dead.has(key))continue;
   // Kevin's buckle follows him; original coordinate is a conditional fitted position.
   const fixture=key==="exposure"&&boss==="kevin"?[base[0]+here[0]-b.center[0],base[1]+here[1]-b.center[1]]:base;
   if(!present||key==="interrupt"&&boss==="kevin"&&distance(here,base)>60||key==="exposure"&&boss==="aurelius"&&(distance(here,base)>60||lineBreak.includes(r)))continue;
   let choices=[];
   for(const a of actors.filter(x=>!acted.has(x.id))){
    const occupied=actors.filter(o=>o.id!==a.id).map(o=>o.pos);
    const dest=near(b,a.pos,fixture,here,occupied);
    if(dest&&Number.isFinite(dest.feet))choices.push({a,...dest});
   }
   choices.sort((a,b)=>a.feet-b.feet||a.a.id-b.a.id);const use=choices[0];
   if(!use)continue;
   if(use.feet>speed){
    // Walk the first speed/5 legal steps of the selected shortest path; no teleport.
    const route=use.route.slice(0,speed/5+1),p=route.at(-1);
    use.a.pos=p;acted.add(use.a.id);history.push({round:r,actor:use.a.id,action:"move only",device:key,feet:(route.length-1)*5,to:p,path:route});
    continue;
   }
   use.a.pos=use.p;acted.add(use.a.id);
   if(key==="exposure")exposureSpent=true;else interruptSpent=true;
   effects[key+"Until"]=t+66;
   history.push({round:r,actor:use.a.id,action:"activate",device:key,feet:use.feet,to:use.p,path:use.route,end:t+6,expires:t+66});
  }
 }
 return {boss,size,mask,preissue,delay,speed,history,snapshots,initialPositions,stock,fullRounds:snapshots.filter(s=>s.full).length,firstFull:snapshots.find(s=>s.full)?.round??null,
  firstRound:snapshots[0],activations:Number(exposureSpent)+Number(interruptSpent)};
}
