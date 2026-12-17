// Conditional three-round, ground-only opening policy. No access or victory certification.
import * as g from './spatial-combat-screen.mjs';
import {parties} from './mixed-party-screen.mjs';
const hp={fighter:103,paladin:103,cleric:91,wizard:68};
const ac={fighter:19,paladin:20,cleric:18,wizard:15};
const attacks={fighter:3,paladin:2,cleric:1,wizard:1};
const dist=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
export function opening({boss="kevin",party="balanced",mask=7,prior=true,preissue=true,fresh=true,seed=1,rounds=3,strategy="fixed",clearPrism=false,pressure="baseline",dragonMagic=false,fullBattle=false,tactics=false}={}){
 const k=boss==="kevin";
 if(!["baseline","abilities","counterplay"].includes(pressure))throw Error("bad pressure policy");
 const expanded=pressure!=="baseline";
 if(tactics&&!fullBattle)throw Error("tactics requires full battle");
 if(fullBattle&&!expanded)throw Error("full battle requires expanded policy");
 if(dragonMagic&&(k||!expanded))throw Error("dragon magic requires expanded Aurelius policy");
 if(!["fixed","adaptive","staged"].includes(strategy)||![false,true,"south"].includes(clearPrism)||clearPrism&&k||strategy==="staged"&&(!preissue||!(mask&4)))throw Error("bad staging profile");
 if(!parties[party]||!Number.isInteger(mask)||mask<0||mask>7||!Number.isInteger(rounds)||rounds<1||rounds>(fullBattle?20:3))throw Error("bad opening profile");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)};
 const dice=(n,s)=>Array.from({length:n},()=>die(s)).reduce((a,b)=>a+b,0);
 const d20=(adv=0)=>{const a=die(20);return adv>0?Math.max(a,die(20)):adv<0?Math.min(a,die(20)):a};
 const roles=Object.fromEntries(parties[party].map((r,i)=>["p"+i,r]));
 const starts=k?[[25,30],[25,35],[115,25],[115,30]]:[[15,30],[20,35],[75,30],[80,35]];
 const pcs=Object.entries(roles).map(([id,role],i)=>({id,pos:starts[i],hp:hp[role],ac:ac[role],attackLimit:attacks[role],initiative:die(20)+(role==="wizard"?2:1),slots:(role==="wizard"||role==="cleric"?[0,4,3,3,3,2,1]:role==="paladin"?[0,4,3,3]:[0,0,0,0]).map((n,j)=>Math.max(0,(fresh?n:Math.floor(n/2))-(role==="wizard"&&j===1?1:0)))}));
 const s=g.create(boss,{pcs,anchor:clearPrism==="south"?[40,25]:clearPrism?[40,50]:undefined,halter:k&&prior,fore:k&&prior,hind:k&&prior,hostileAudit:!k,lifeCycle:fullBattle,tacticalSeed:tactics?(seed^0x9e3779b9)>>>0:null});
 if(!k&&prior)g.setPlate(s,true);
 s.harnessFitted=k&&!!(mask&1);
 if(fullBattle&&k&&prior)s.appetiteSuppressedUntil=420;if(fullBattle&&!k)s.reserveTokens=prior?0:3;
 const stats={activation:0,issued:0,walk:0,missedReach:0,slots:0,swallowed:0,opportunities:0,legendary:0,healing:0,downed:0,stagedFeet:0,stagedSeconds:0,coverage:0,fullCoverage:0,activations:[],breaths:0,breathTargets:0,shakes:0,banishes:0,mobileLegendaryFeet:0,deviceActions:0,devicesDestroyed:0,removed:0,weakening:0,weakTargets:0,weakRepeats:0,guiding:0,guidingLight:0,flameStrikes:0,deathSaves:0,revived:0,deaths:0,sealExpired:0,exposureExpired:0,interruptExpired:0,smite:0,lay:0,outcome:null};
 const ids=Object.keys(roles),a=id=>s.actors[id],active=id=>a(id).hp>0&&!a(id).banished,inside=id=>s.swallowed.includes(id);
 const targets=(board=s)=>ids.filter(id=>board.actors[id].hp>0&&!board.actors[id].banished&&!board.swallowed.includes(id)).sort((x,y)=>board.actors[x].hp+board.actors[x].temp-board.actors[y].hp-board.actors[y].temp||x.localeCompare(y));
 for(const id of ids){if(!fresh)a(id).hp=Math.floor(a(id).max/2);a(id).surge=roles[id]==="fighter"&&fresh?1:0;a(id).wind=roles[id]==="fighter"?(fresh?4:2):0;if(fullBattle){a(id).role=roles[id];a(id).lay=roles[id]==="paladin"?(fresh?55:27):0;a(id).freeSmite=roles[id]==="paladin"&&fresh}}
 const initialSlots=ids.reduce((n,id)=>n+a(id).slots.reduce((x,y)=>x+y,0),0);
 for(const id of ["westCabinet","eastCabinet"])s.devices[id].prepared=!!(mask&4);
 if(mask&4&&preissue)for(let i=0;i<ids.length;i++){g.issueSeal(s,ids[i],i<2?"westCabinet":"eastCabinet",{preissue:true,elapsed:12});stats.issued++}
 const device=k?"westBeacon":"interlock";
 const exposure=k?"harness":"prism";
 const pending=new Set([...(mask&1?[exposure]:[]),...(mask&2?[device]:[])]);
 const assign={p0:device,p2:exposure};
 const pointFor=op=>op==="harness"?a("boss").pos:s.devices[op].pos;
 const choices=token=>k&&token===device?["westBeacon","eastBeacon"]:[token];
 // Assign by the board and currently remaining turns, not by seed or outcome.
 // Reachable routes outrank partial approaches; ties are stable.
 function candidates(token,people,{staging=false}={}){
  const out=[];
  for(const op of choices(token)){
   if(!staging&&!g.controlReady(s,op))continue;
   const point=pointFor(op);
   for(const id of people){
    const p=a(id);if(!active(id)||inside(id)||!p.pos||p.auditRestraint||s.grapples.includes(id)||p.conditions.includes("restrained"))continue;
    const budget=staging?p.speed:id===s.turn?.id?s.turn.move:p.speed-(p.conditions.includes("prone")?15:0);
    const plan=g.approach(s,id,{point,sight:false,budget,avoidBoss:staging});
    const end=plan.path.at(-1)??p.pos;
    const score=(plan.reached?0:1000)+plan.feet+2*Math.max(0,dist(end,point)-5);
    out.push({token,op,id,point,plan,score});
   }
  }
  return out.sort((x,y)=>x.score-y.score||x.id.localeCompare(y.id)||x.op.localeCompare(y.op));
 }
 if(strategy==="staged"){
  // Two nonoverlapping six-second walking windows after actual issuance at -12s.
  // Staging near a blocked control is permitted, activation is not.
  const used=new Set();
  for(const token of pending){
   const best=candidates(token,ids.filter(id=>!used.has(id)),{staging:true})[0];if(!best)continue;
   used.add(best.id);
   stats.stagedFeet+=g.stageWalk(s,best.id,best.plan.path,{authorized:true,calm:true});
   stats.stagedSeconds+=6;
  }
 }
 function assignment(id){
  if(strategy==="fixed")return pending.has(assign[id])?{token:assign[id],op:assign[id],point:pointFor(assign[id])}:null;
  const eligible=ids.filter(x=>!s.turned.includes(x)||x===id);
  const best=[...pending].map(token=>candidates(token,eligible)[0]).filter(Boolean);
  return best.filter(x=>x.id===id).sort((x,y)=>x.score-y.score||x.op.localeCompare(y.op))[0]??null;
 }
 // Each operator has one assignment; other PCs do not magically teleport to help.
 const rangeFor=r=>r==="fighter"||r==="paladin"?5:60;
 function attackSpec(name,target,from="boss",board=s){
  const t=board.actors[target],f=board.actors[from];
  const prone=t.conditions.includes("prone"),restrained=t.conditions.includes("restrained")||t.auditRestraint;
  const close=g.reach(board,from,target)<=5;const roll=d20(Number(restrained||prone&&close||dragonMagic&&g.guided(board,target))-Number(prone&&!close||f.conditions.includes("restrained")||f.conditions.includes("prone")||f.conditions.includes("frightened")&&!g.aura(board,from)||dragonMagic&&g.weakened(board,from))),m=roll===20?2:1;
  if(from!=="boss"){const role=roles[from];if(role==="paladin"){const slash=dice(m,8)+7,rad=dice(m,8);return {target,name,roll,damage:slash+rad,components:[["slashing",slash],["radiant",rad]],weakenPenalty:dragonMagic&&g.weakened(board,from)?die(10):0}}return {target,name,roll,damage:role==="fighter"?dice(2*m,6)+5:1+dice(m,4),weakenPenalty:dragonMagic&&g.weakened(board,from)?die(10):0};}
  if(name==="rend"){const slash=dice(2*m,8)+10,fire=dice(2*m,8);return {target,name,roll,damage:slash+fire,components:[["slashing",slash],["fire",fire]]}}
  return {target,name,roll,damage:dice((name==="bite"?4:name==="tail"?3:board.fore?2:4)*m,name==="bite"?12:8)+10};
 }
 const reaction=({from,to,options,state})=>{if(from!=="boss"&&!["fighter","paladin"].includes(roles[from]))return null;stats.opportunities++;return attackSpec(options[0],to,from,expanded?state:s)};
 function walk(id,goal){
  const result=g.approach(s,id,goal);if(result.path.length&&active(id))stats.walk+=g.move(s,id,result.path,{reaction});
  return result;
 }
 const strSave=(id,board=s)=>fullBattle&&!board.actors[id].hp?0:d20(g.weakened(board,id)?-1:0)+(roles[id]==="fighter"?9:roles[id]==="paladin"?5:1)+g.saveBonus(board,id);
 const penalty=id=>dragonMagic&&g.weakened(s,id)?die(10):0;
 function guidingSpec(target,board=s){
  const p=board.actors[target],prone=p.conditions.includes("prone"),adjacent=g.reach(board,"boss",target)<=5;
  const disadvantage=prone&&!adjacent||targets(board).some(id=>g.reach(board,"boss",id)<=5&&!g.cover(board,"boss",id).total);
  const roll=d20(Number(g.guided(board,target)||p.conditions.includes("restrained")||p.auditRestraint||prone&&adjacent)-Number(disadvantage));
  return {name:"guidingBolt",target,roll,amount:dice(roll===20?14:7,6)};
 }
 function flamePlan(){
  let best=null;const ts=targets().map(id=>a(id).pos),points=[...ts];
  for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++)points.push(ts[i].map((x,k)=>5*Math.round((x+ts[j][k])/10)));
  for(const center of points){let hit;try{hit=g.flameStrikeTargets(s,center)}catch(e){if(e.message==="invalid flame strike center")continue;throw e}
   if(hit.includes("boss"))continue;
   if(!best||hit.filter(active).length>best.hit.filter(active).length)best={center,hit};
  }
  return best;
 }
 function bossTurn(){
  if(k&&s.halter){g.removeHalter(s);return}
  // Actual reserve is bounded, and only when the chest is within range.
  if(!k&&!prior&&g.footprint(s,"boss").some(p=>dist(p,[50,65])<=60)){if(fullBattle){if(s.reserveTokens>0&&a("boss").temp<45){s.reserveTokens--;a("boss").temp=45}}else if(s.round<=3)a("boss").temp=Math.max(a("boss").temp,45)}
  const first=targets()[0];if(!first)return;
  if(pressure==="counterplay"){
   // Known active controls only; do not attack a merely hypothesized or distant object.
   const devices=k?Object.keys(s.interrupts).filter(op=>s.interrupts[op]>s.clock&&s.devices[op].hp>0&&g.liveInterrupt(s)):
    [...(g.liveInterrupt(s)?["interlock"]:[]),...(g.liveExposure(s)?["prism"]:[])];
   for(const op of devices){
    if(!g.canAttackDevice(s,"boss",op)){
     const plan=g.approach(s,"boss",{point:s.devices[op].pos,range:15});
     if(!plan.reached)continue;
     if(plan.path.length)stats.walk+=g.move(s,"boss",plan.path,{reaction});
    }
    if(!a("boss").hp)return;
    if(g.canAttackDevice(s,"boss",op)){
     const roll=die(20),m=roll===20?2:1,amount=k?dice((s.fore?2:4)*m,8)+10:dice(4*m,8)+10;
     g.attackDevice(s,"boss",op,{roll,amount});stats.deviceActions++;return;
    }
   }
   // Deliberately hostile response to visibly fitted equipment; not an automatic trigger.
   if(k&&s.harnessFitted&&!s.harnessSpent&&!g.liveInterrupt(s)){g.removeHarness(s);stats.removed++;return}
  }
  if(expanded){
   if(dragonMagic&&!s.flameStrikeUsed){
    const plan=flamePlan();if(plan?.hit.filter(active).length>=2){
     const rolls=Object.fromEntries(plan.hit.map(id=>[id,fullBattle&&!active(id)?0:die(20)+(roles[id]==="wizard"?2:1)+g.saveBonus(s,id)]));
     g.flameStrike(s,plan.center,rolls,dice(6,6),dice(6,6));stats.flameStrikes++;return;
    }
   }
   if((k?s.bellowReady&&!s.halter:s.fireReady)){
    const cone=g.bestCone(s,k?150:90,fullBattle?{eligible:active}:{});
    if(cone?.targets.filter(active).length>=2){
     const rolls=Object.fromEntries(cone.targets.map(id=>[id,fullBattle&&!k&&!active(id)?0:die(20)+(k?roles[id]==="fighter"?7:roles[id]==="wizard"?2:3:roles[id]==="wizard"?2:1)+(k?0:g.cover(s,"boss",id).half?2:0)+g.saveBonus(s,id)]));
     g.bossCone(s,cone,rolls,k?dice(12,12):dice(13,10));stats.breaths++;stats.breathTargets+=cone.targets.length;return;
    }
   }
   if(k&&s.fore&&s.hind&&!g.liveInterrupt(s)){g.removeBootPair(s,"hind");stats.removed++;return}
  }
  if(!g.canTarget(s,"boss",first,15))walk("boss",{target:first,range:15});
  if(!a("boss").hp)return;
  const next=(range)=>targets().find(id=>g.canTarget(s,"boss",id,range));
  if(dragonMagic){
   g.dragonMultiattack(s,(i,board)=>{
    if(i===0){
     const cone=g.bestCone(board,90,{eligible:id=>!g.weakened(board,id)});
     const eligible=cone?g.weakTargets(board,cone):[];
     if(eligible.length>=2){stats.weakening++;stats.weakTargets+=eligible.length;return {name:"weakeningBreath",cone,rolls:Object.fromEntries(eligible.map(id=>[id,strSave(id,board)]))}}
     const target=targets(board).find(id=>g.canTarget(board,"boss",id,120));
     if(target){stats.guiding++;return guidingSpec(target,board)}
    }
    const target=targets(board).find(id=>g.canTarget(board,"boss",id,15));
    return target?attackSpec("rend",target,"boss",board):null;
   });return;
  }
  if(!next(15))return;
  g.selectedBossAttack(s,(i)=>{const name=k?i===0?"bite":s.fore?"tail":"claw":"rend",target=next(name==="tail"?30:15);return target?attackSpec(name,target):null});
  const victim=s.grapples.find(id=>active(id));if(k&&!s.halter&&victim&&s.swallowed.length<6){
   if(g.swallow(s,victim,die(20)+(roles[victim]==="fighter"?9:5)))stats.swallowed++;
  }
 }
 function legendary(){
  if(!a("boss").hp||!s.legendary||g.liveInterrupt(s))return;
  const name=k?"tail":"rend",range=k?30:15;
  if(expanded){
   const candidates=targets();
   if(!k&&!s.banishUsed){
    // Target next eligible actor, not a free extra turn; choose actual visible range.
    const target=candidates.filter(id=>g.canTarget(s,"boss",id,120)).sort((x,y)=>Number(s.turned.includes(x))-Number(s.turned.includes(y))||a(y).initiative-a(x).initiative||x.localeCompare(y))[0];
    if(target){g.legendaryBanish(s,target,die(20)+(roles[target]==="paladin"?7:roles[target]==="cleric"?4:0)+g.saveBonus(s,target),dice(7,6),a(target).pos);stats.banishes++;stats.legendary++;return}
   }
   if(k&&g.shakeReady(s)&&candidates.length){
    const first=candidates[0],plan=g.approach(s,"boss",{target:first,range:10,budget:g.bossSpeed(s)});
    // No special movement if a legal destination cannot be reached; shake from actual position.
    const start=s.log.length;
    g.worldShake(s,plan.path,reaction);stats.shakes++;stats.legendary++;
    stats.mobileLegendaryFeet+=s.log.slice(start).filter(e=>e.type==="move"&&e.id==="boss").reduce((sum,e)=>sum+e.feet,0);return;
   }
   if(dragonMagic){
    const target=candidates.find(id=>!g.guided(s,id)&&g.canTarget(s,"boss",id,120)&&g.reach(s,"boss",id)>15);
    if(target){g.legendaryGuidingLight(s,target,guidingSpec(target));stats.guidingLight++;stats.legendary++;return}
   }
   for(const target of candidates){
    const plan=g.approach(s,"boss",{target,range,budget:Math.floor(g.bossSpeed(s)/2)});
    if(!plan.reached)continue;
    const start=s.log.length;
    g.legendaryMoveAttack(s,plan.path,target,board=>attackSpec(name,target,"boss",board),reaction);stats.legendary++;
    stats.mobileLegendaryFeet+=s.log.slice(start).filter(e=>e.type==="move"&&e.id==="boss").reduce((sum,e)=>sum+e.feet,0);return;
   }
   return;
  }
  const target=targets().find(id=>g.canTarget(s,"boss",id,range));
  if(target){g.legendaryMoveAttack(s,[],target,attackSpec(name,target));stats.legendary++}
 }
 function partyTurn(id){
  const r=roles[id],p=a(id);if(!active(id))return;
  if(p.conditions.includes("prone")&&!p.conditions.includes("restrained")&&!p.auditRestraint&&s.turn.move>=15)g.stand(s,id);
  if(!inside(id)&&s.grapples.includes(id)&&r!=="fighter"&&r!=="paladin"){g.escapeGrapple(s,id,die(20)+1);return}
  if(p.auditRestraint){g.escapeAudit(s,id,die(20)+2);return} // selected Acrobatics (Dex), not Strength
  if(tactics&&!inside(id)&&["paladin","cleric"].includes(r)){
   // Rescue before routine controls: only a legal reachable living downed ally.
   const range=r==="paladin"?5:60,resource=r==="paladin"?p.lay:p.slots.slice(1,4).some(Boolean)||p.slots[6];
   if(resource){
    const rescue=ids.filter(x=>!a(x).dead&&!a(x).hp&&!a(x).banished&&!inside(x)).map(x=>({x,plan:g.approach(s,id,{target:x,range})})).filter(q=>q.plan.reached).sort((x,y)=>a(y.x).deathFails-a(x.x).deathFails||x.plan.feet-y.plan.feet)[0];
    if(rescue){walk(id,{target:rescue.x,range});if(!active(id))return;
     if(g.reach(s,id,rescue.x)<=range&&!g.cover(s,id,rescue.x).total){
      if(r==="paladin")g.layOnHands(s,id,rescue.x,Math.min(p.lay,25));
      else {const slot=[3,2,1].find(n=>p.slots[n]);if(slot)g.selectedHeal(s,id,rescue.x,{slot,bonus:true,range,amount:dice(2*slot,4)+5});else {g.selectedHeal(s,id,rescue.x,{slot:6,range,amount:70});stats.healing++;return}}
      stats.healing++;
     }
    }
   }
  }
  if(!inside(id)&&mask&4&&!p.sealIssued){
   const cab=ids.indexOf(id)<2?"westCabinet":"eastCabinet";
   walk(id,{point:s.devices[cab].pos,sight:false});
   if(active(id)&&dist(p.pos,s.devices[cab].pos)<=5&&s.devices[cab].stock&&s.devices[cab].hp>0){g.issueSeal(s,id,cab);stats.issued++;return}
  }
  const job=!inside(id)?assignment(id):null;
  if(job){
   const {op,point,token}=job;
   walk(id,{point,sight:false});
   if(active(id)&&p.pos&&dist(p.pos,point)<=5){
    const valid=op==="harness"||op==="interlock"||g.footprint(s,"boss").some(x=>dist(x,point)<=60)&&
     (op!=="prism"||g.footprint(s,"boss").every(x=>dist(x,point)>0));
    if(valid&&(!expanded||g.controlReady(s,op))){
     // Activation remains subject to the spatial verifier's actual ray/clearance check.
     if(op==="prism"){
      const probe=structuredClone(s);try{g.activateDevice(probe,id,op)}catch(e){if(e.message==="prism range/line")return;throw e}
     }
     if(op==="harness")g.activateHarness(s,id,point);else g.activateDevice(s,id,op);
     pending.delete(token);stats.activation++;stats.activations.push({id,op,round:s.round,clock:s.clock,pos:[...a(id).pos],bossPos:[...a("boss").pos]});return;
    }
   }
  }
  if(!active(id))return;
  if(!inside(id)&&r==="fighter"&&p.wind&&p.max-p.hp>=20){
   p.wind--;g.selectedHeal(s,id,id,{amount:11+die(10),bonus:true});stats.healing++;
  }
  if(fullBattle&&!inside(id)&&r==="paladin"&&p.lay&&s.turn.bonus){
   const wounded=ids.filter(x=>!a(x).dead&&!a(x).banished&&!inside(x)&&a(x).max-a(x).hp>=20&&g.reach(s,id,x)<=5&&!g.cover(s,id,x).total).sort((x,y)=>a(x).hp-a(y).hp)[0];
   if(wounded){const amount=Math.min(p.lay,a(wounded).max-a(wounded).hp,a(wounded).hp?30:25);g.layOnHands(s,id,wounded,amount);stats.healing++}
  }
  if(fullBattle&&!inside(id)&&r==="cleric"){
   const wounded=ids.filter(x=>!a(x).dead&&!a(x).banished&&!inside(x)&&a(x).max-a(x).hp>=20&&g.reach(s,id,x)<=60&&!g.cover(s,id,x).total).sort((x,y)=>a(x).hp-a(y).hp)[0];
   if(wounded){
    if(!s.turn.slotted&&p.slots[6]&&a(wounded).max-a(wounded).hp>=55){g.selectedHeal(s,id,wounded,{slot:6,range:60,amount:70});stats.healing++;return}
    const slot=[3,2,1].find(n=>p.slots[n]);if(s.turn.bonus&&slot&&(a(wounded).hp===0||a(wounded).hp<=35)){g.selectedHeal(s,id,wounded,{slot,bonus:true,range:60,amount:dice(2*slot,4)+5});stats.healing++}
   }
  }else if(!inside(id)&&r==="cleric"&&p.slots[1]){
   const wounded=ids.find(x=>!a(x).dead&&!a(x).banished&&!inside(x)&&a(x).max-a(x).hp>=25&&g.reach(s,id,x)<=60&&!g.cover(s,id,x).total);
   if(wounded){g.selectedHeal(s,id,wounded,{slot:1,bonus:true,range:60,amount:dice(2,4)+5});stats.slots++;stats.healing++}
  }
  if(tactics&&(r==="cleric"||r==="paladin")&&!inside(id)&&!p.conc&&!s.turn.slotted&&p.slots[1]&&s.round<=5){
   const eligible=ids.filter(x=>active(x)&&!inside(x)&&!g.blessed(s,x)&&g.reach(s,id,x)<=30&&!g.cover(s,id,x).total);
   if(eligible.length>=2&&eligible.some(x=>["fighter","paladin"].includes(roles[x]))){
    g.castBless(s,id,eligible.sort((x,y)=>Number(!["fighter","paladin"].includes(roles[x]))-Number(!["fighter","paladin"].includes(roles[y]))||Number(y===id)-Number(x===id)).slice(0,3));return;
   }
  }
  const range=rangeFor(r);
  if(!inside(id)&&!g.canTarget(s,id,"boss",range))walk(id,{target:"boss",range});
  if(!active(id)||!g.canTarget(s,id,"boss",range)){stats.missedReach++;return}
  if(r==="fighter"||r==="paladin"){
   const strike=()=>g.pcMultiattack(s,id,Array.from({length:attacks[r]},()=>{
    const roll=d20(p.conditions.includes("restrained")||p.conditions.includes("frightened")&&!g.aura(s,id)||p.conditions.includes("prone")||inside(id)||dragonMagic&&g.weakened(s,id)?-1:0);
    if(r==="paladin"){const m=roll===20?2:1,slash=dice(m,8)+7,rad=dice(m,8);const slot=fullBattle?[3,2,1].find(n=>a(id).slots[n]):null;const smite=fullBattle&&(slot||a(id).freeSmite)&&s.turn.bonus?{slot:slot??0,amount:dice(((slot??1)+1)*m,8)}:null;return {target:"boss",roll,damage:slash+rad,components:[["slashing",slash],["radiant",rad]],weakenPenalty:penalty(id),smite}}
    return {target:"boss",roll,damage:dice(roll===20?4:2,6)+5,weakenPenalty:penalty(id)};
   }));
   strike();if(p.surge&&a("boss").hp){g.actionSurge(s,id);strike()}return;
  }
  // No caster melee fallback or interior spell model in this opening policy.
  if(inside(id))return;
  if(r==="cleric"){g.selectedSaveSpell(s,id,{name:"sacredFlame",amount:dice(3,8)+5,total:d20(k?1:0)+(k?0:2),weakenPenalty:penalty(id)});return}
  if(p.slots[6]){
   const total=d20(k?1:0)+(k?0:2),useLR=total<17&&s.lrSpent<(k?6:prior?4:5);
   g.selectedSaveSpell(s,id,{name:"chainLightning",slot:6,amount:dice(10,8),total,useLR,weakenPenalty:penalty(id)});stats.slots++;return;
  }
  if(fullBattle&&r==="wizard"){
   const slot=[5,4,3].find(n=>p.slots[n]);
   if(slot){
    const direction=g.footprint(s,"boss").map(q=>q.map((x,i)=>x-p.pos[i])).find(d=>g.lightningLine(s,id,d));
    if(direction){const total=d20(k?1:0)+(k?0:2),useLR=total<17&&s.lrSpent<(k?6:prior?4:5)&&slot>=4;g.selectedSaveSpell(s,id,{name:"lightningBolt",slot,point:direction,amount:dice(slot+5,6),total,useLR,weakenPenalty:penalty(id)});return}
   }
   const low=[5,4,3,2,...(tactics?[]:[1])].find(n=>p.slots[n])??(tactics&&p.slots[1]>1?1:null);
   if(low&&(!k||s.appetiteSuppressedUntil>s.clock)){g.missile(s,id,{slot:low,amount:dice(low+2,4)+low+2,weakenPenalty:penalty(id)});return}
  }
  const point=g.footprint(s,"boss").find(q=>dist(p.pos,q)<=60&&ids.every(x=>!a(x).pos||(fullBattle?a(x).dead:!active(x))||dist(a(x).pos,q)>5));
  if(point){
   const probe=structuredClone(s);
   const spec={name:"acidSplash",point,amount:dice(3,6),total:d20(k?1:0)+(k?0:2),weakenPenalty:penalty(id)};
   try{g.selectedSaveSpell(probe,id,spec)}catch(e){if(e.message==="invalid splash origin")return;throw e}
   g.selectedSaveSpell(s,id,spec);
  }
 }
 for(let r=0;r<rounds&&a("boss").hp&&ids.some(id=>fullBattle?!a(id).dead&&(a(id).hp>0||!a(id).stable||inside(id)):expanded?a(id).hp>0:active(id));r++){
  g.beginRound(s);if(fullBattle){stats.sealExpired=ids.filter(id=>a(id).sealIssued&&!a(id).sealUntil).length;stats.exposureExpired=Number(s.exposureUntil>0&&s.exposureUntil<=s.clock);stats.interruptExpired=Number(Object.values(s.interrupts).some(t=>t<=s.clock))}if(g.liveExposure(s)&&g.liveInterrupt(s)){stats.coverage++;if(ids.every(id=>a(id).sealUntil>s.clock))stats.fullCoverage++}if(expanded)for(const id of ids)if(a(id).banished)a(id).returnPos=g.returnBanishSquare(s,id);g.startTurn(s,"boss",{acid:dice(16,6),recharge:expanded?die(6):null});bossTurn();g.endTurn(s);
  const order=[...ids].sort((x,y)=>a(y).initiative-a(x).initiative||x.localeCompare(y));
  function audit(){
   if(k||s.auditRound===s.round)return;
   const target=targets().find(id=>g.canTarget(s,"boss",id,60));
   if(!target){g.auditTick(s);return}
   const dev=s.auditLast==="penalty"?"seizure":"penalty";g.auditTick(s,{device:dev,target,total:die(20)+2+g.saveBonus(s,target),amount:dice(6,8)});
  }
  for(const id of order){
   if(!a("boss").hp)break;if(!k&&a(id).initiative<20)audit();
   if(!active(id)&&(!fullBattle||a(id).dead||a(id).banished))continue;
   g.startTurn(s,id);
   if(fullBattle&&!a(id).hp&&!a(id).stable){g.deathSave(s,id,die(20));stats.deathSaves++}
   if(active(id))partyTurn(id);
   if(fullBattle&&k&&!a("boss").hp&&active(id)&&inside(id)&&s.turn.move>=20){const free=g.freeAdjacent(s,id);if(free)g.corpseEscape(s,id,free)}
   // On this selected policy only, reserve a resistance for actual triggered ejection;
   // if exhausted, enumerate legal nonoverlapping ejection squares.
   if(k&&s.insideDamage>=60&&a("boss").hp){
    const conTotal=die(20)+10;
    if(conTotal<20&&s.lrSpent>=6){
     const q=structuredClone(s),positions={};
     for(const x of [...q.swallowed]){positions[x]=g.freeAdjacent(q,x,10);if(!positions[x])throw Error("no ejection square");q.actors[x].pos=positions[x];q.swallowed=q.swallowed.filter(y=>y!==x)}
     g.endTurn(s,{conTotal,ejectPositions:positions});
    }else g.endTurn(s,{conTotal,useLR:conTotal<20});
   }else if(dragonMagic&&g.weakened(s,id)&&a(id).hp>0){stats.weakRepeats++;g.endTurn(s,{weakenTotal:strSave(id)})}else g.endTurn(s);
   if(a("boss").hp)legendary();
  }
  if(!k&&a("boss").hp)audit();
 }
 if(fullBattle){
  stats.combatRounds=s.round;
  // One explicit post-defeat movement window only if a conscious victim remains inside Kevin.
  // No free healing/recovery or automatic evacuation of unconscious victims.
  if(k&&!a("boss").hp&&s.swallowed.some(id=>active(id))){
   g.beginRound(s);
   for(const id of [...ids].sort((x,y)=>a(y).initiative-a(x).initiative||x.localeCompare(y))){
    if(a(id).dead||a(id).banished)continue;
    g.startTurn(s,id);if(!a(id).hp&&!a(id).stable){g.deathSave(s,id,die(20));stats.deathSaves++}
    if(active(id)&&inside(id)&&s.turn.move>=20){const free=g.freeAdjacent(s,id);if(free)g.corpseEscape(s,id,free)}
    g.endTurn(s);
   }
  }
  stats.slots=initialSlots-ids.reduce((n,id)=>n+a(id).slots.reduce((x,y)=>x+y,0),0);
  stats.deaths=ids.filter(id=>a(id).dead).length;
  stats.revived=s.log.filter(e=>e.type==="revived").length;
  stats.smite=s.log.filter(e=>e.type==="smite").length;
  stats.lay=s.log.filter(e=>e.type==="lay").reduce((n,e)=>n+e.amount,0);
  stats.unrescuedInside=s.swallowed.filter(id=>!a(id).dead).length;
  stats.consciousOutside=ids.filter(id=>active(id)&&!inside(id)).length;
  stats.outcome=!a("boss").hp?(stats.consciousOutside?"boss-defeated":"boss-defeated-no-conscious-outside"):stats.deaths===ids.length?"party-dead":ids.every(id=>a(id).dead||!a(id).hp&&a(id).stable&&!inside(id))?"party-incapacitated":"round-limit";
 }
 stats.downed=ids.filter(id=>!a(id).hp).length;stats.devicesDestroyed=Object.values(s.devices).filter(d=>!d.hp).length;
 return {s,stats,bossDamage:a("boss").max-a("boss").hp,active:ids.filter(active).length,pending:[...pending]};
}
