// Conditional level-11 combat screen. No access, travel, geometry or route certification.
// Class resources use selected 2024 SRD actions; unmodeled features aren't granted.
export const parties={
 balanced:["fighter","paladin","cleric","wizard"],
 martial:["fighter","fighter","paladin","cleric"],
 caster:["fighter","cleric","wizard","wizard"]
};
const FULL=[0,4,3,3,3,2,1], HALF=[0,4,3,3,0,0,0];
const physical=new Set(["slashing","piercing","bludgeoning"]);
export function trial({boss="kevin",party="balanced",prior=true,mask=0,fresh=true,window=10,breath=true,spirit=true,appetiteAware=true,activationPlan=null,seed=1}={}){
 if(!parties[party]||!["kevin","aurelius"].includes(boss))throw Error("Unknown profile");
 if(activationPlan&&(activationPlan.boss!==boss||activationPlan.size!==parties[party].length||activationPlan.mask!==mask))throw Error("Activation plan mismatch");
 const staged=id=>activationPlan?.history.find(a=>a.actor===id&&a.round===-1&&a.action==="issue (60 seconds)");
 let actualExposure=0,actualInterrupt=0;
 const activationCounts={completed:0,missed:0,movement:0,issued:0};
 const lostStaging=new Set();
 let rng=seed>>>0;
 const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)};
 const dice=(n,s)=>Array.from({length:n},()=>die(s)).reduce((a,b)=>a+b,0);
 const d20=(adv=0)=>{const a=die(20);return adv===0?a:adv>0?Math.max(a,die(20)):Math.min(a,die(20))};
 const k=boss==="kevin",max=k?697:546;
 let hp=max,btemp=0,round=0,lr=k?6:prior?4:5,reserve=k||prior?0:3,legendary=0,ready=true;
 let halter=k&&prior,fore=k&&prior,sap=false,banishUsed=false,guidedUntil=-1,guidedBy=-1;
 const counts={slots:0,shield:0,surge:0,wind:0,lay:0,freeSmite:0,lr:0,reserve:0,concentrationLost:0,death:0,revived:0,banish:0,appetite:0,spiritTicks:0,sealDamage:0,intervention:0,mageArmor:0};
 const pcs=parties[party].map((role,id)=>{
  const martial=role==="fighter"||role==="paladin",max=role==="wizard"?68:role==="cleric"?91:103;
  const slots=role==="paladin"?HALF:role==="cleric"||role==="wizard"?FULL:[0,0,0,0,0,0,0];
  // Depleted case explicitly retains only half (rounded down) of each slot tier and HP.
  return {role,id,max,hp:fresh?max:Math.floor(max/2),temp:activationPlan?(staged(id)?.expires>0?60:0):(mask&4?60:0),sealUntil:staged(id)?.expires??0,sealStart:0,ac:role==="fighter"?19:role==="paladin"?20:role==="cleric"?18:15,
   initiative:die(20)+(role==="wizard"?2:role==="cleric"?0:1),slots:slots.map((x,i)=>Math.max(0,(fresh?x:Math.floor(x/2))-(role==="wizard"&&i===1?1:0))),
   surge:role==="fighter"&&fresh?1:0,wind:role==="fighter"?(fresh?4:2):0,lay:role==="paladin"?(fresh?55:27):0,
   freeSmite:role==="paladin"&&fresh,intervention:role==="cleric"&&fresh,shield:false,reaction:true,conc:0,
   fails:0,successes:0,dead:false,stable:false,banished:false,frightUntil:-1,weakenUntil:-1,front:martial||role==="cleric"&&spirit};
 });
 counts.mageArmor=pcs.filter(p=>p.role==="wizard").length;
 pcs.sort((a,b)=>b.initiative-a.initiative||a.id-b.id);
 const start=()=>round<window;
 const exposed=()=>!!(mask&1)&&(activationPlan?actualExposure>round*6&&!!activationPlan.snapshots[round]?.exposure:start());
 const interrupt=()=>!!(mask&2)&&(activationPlan?actualInterrupt>round*6&&!!activationPlan.snapshots[round]?.interrupt:start());
 const sealed=p=>!!(mask&4)&&(activationPlan?p.sealStart<=round*6&&p.sealUntil>round*6:start());
 const alive=p=>p.hp>0&&!p.dead,available=p=>alive(p)&&!p.banished;
 const standing=()=>pcs.filter(available);
 const aura=p=>p.front&&pcs.some(x=>x.role==="paladin"&&available(x))?3:0;
 const stat=(p,kind)=>({fighter:{str:9,dex:1,con:7,cha:0,wis:0},paladin:{str:5,dex:1,con:3,cha:7,wis:4},cleric:{str:1,dex:0,con:3,cha:4,wis:9},wizard:{str:0,dex:2,con:2,cha:0,wis:4}}[p.role][kind]??0)+aura(p);
 const save=(p,kind,dc)=>d20()+stat(p,kind)>=dc;
 const slot=(p,n)=>{if(!p.slots[n])return false;p.slots[n]--;counts.slots++;return true};
 const highest=(p,min,max=6)=>{for(let i=max;i>=min;i--)if(p.slots[i])return i;return 0};
 const heal=(p,n)=>{if(p.dead||p.banished)return;if(!p.hp&&n>0)counts.revived++;p.hp=Math.min(p.max,p.hp+n);if(p.hp>0){p.fails=0;p.successes=0;p.stable=false}};
 const dead=p=>{if(!p.dead){p.dead=true;p.hp=0;p.conc=0;counts.death++}};
 const loseConc=p=>{if(p.conc){p.conc=0;counts.concentrationLost++}};
 function hurt(p,components,critical=false){
  if(!p||p.dead||p.banished)return;
  let damage=0;
  for(const n of components){const part=sealed(p)?Math.floor(n/2):n;damage+=part;counts.sealDamage+=n-part}
  if(!damage)return;
  const absorb=Math.min(p.temp,damage);p.temp-=absorb;const net=damage-absorb;
  // Concentration save uses damage taken, including damage absorbed by temporary HP.
  if(p.conc&&!save(p,"con",Math.max(10,Math.min(30,Math.floor(damage/2)))))loseConc(p);
  if(!p.hp){if(net>=p.max)dead(p);else{p.stable=false;p.fails+=critical?2:1;if(p.fails>=3)dead(p)}return}
  if(net>=p.hp+p.max){dead(p);return}
  p.hp=Math.max(0,p.hp-net);if(!p.hp)loseConc(p);
 }
 function hitBoss(components,p){
  if(!hp)return;
  let damage=0;
  // Weakening damage penalty applied once per damage roll/event, not per damage type.
  let penalty=p&&p.weakenUntil>=round?die(10):0;
  for(const [type,n] of components){
   const minus=Math.min(n,penalty);penalty-=minus;let d=n-minus;
   if(type==="fire"||k&&type==="poison")d=0;
   else if(k&&physical.has(type)&&!exposed())d=Math.floor(d/2);
   damage+=d;
  }
  const a=Math.min(btemp,damage);btemp-=a;hp=Math.max(0,hp-(damage-a));
 }
 const ac=()=>exposed()?(k?15:14):(k?25:22);
 const frightened=p=>k&&p.frightUntil>=round&&!aura(p);
 function rollAttack(p,weapon=false){
  const advantage=guidedUntil>=round;guidedUntil=-1;
  const disadvantage=frightened(p)||weapon&&p.weakenUntil>=round;
  return d20(Number(advantage)-Number(disadvantage));
 }
 // Ration expires after ten minutes; all modeled rounds fall within that window.
 function absorbed(level){
  if(!k||prior)return false;
  hp=Math.min(max,hp+(level===0?5:10*level));counts.appetite++;return true;
 }
 const attackHits=(d,bonus,armor)=>d===20||d!==1&&d+bonus>=armor;
 function spellSave(p,kind,n,type,half,level){
  // LR policy: reserve for failed level-4+ damage saves, no auto-success on small cantrips.
  let ok=d20(k?1:0)+(kind==="wis"?(k?9:10):9)>=17;
  if(!ok&&lr&&level>=4){lr--;counts.lr++;ok=true}
  hitBoss([[type,ok?(half?Math.floor(n/2):0):n]],p);
 }
 const target=()=>standing().sort((a,b)=>(a.hp+a.temp)-(b.hp+b.temp)||a.id-b.id)[0];
 function bossAttack(type){
  const p=target();if(!p)return;
  const d=d20(sap?-1:0),bonus=k?19:17;sap=false;
  let armor=p.ac+(p.shield?5:0);
  if(!attackHits(d,bonus,armor))return;
  if(p.role==="wizard"&&p.reaction&&!p.shield&&d!==20&&d+bonus<armor+5&&slot(p,1)){
   p.shield=true;p.reaction=false;counts.shield++;return;
  }
  const crit=d===20,m=crit?2:1;
  if(type==="bite")hurt(p,[dice(4*m,12)+10],crit);
  else if(type==="limb")hurt(p,[dice((fore?3:4)*m,8)+10],crit);
  else hurt(p,[dice(2*m,8)+10,dice(2*m,8)],crit);
 }
 function spiritTick(p){
  if(p&&available(p)&&p.conc&&hp){counts.spiritTicks++;spellSave(p,"wis",dice(p.conc,8),"radiant",true,p.conc)}
 }
 function legendaryAction(next){
  if(!hp||!legendary||interrupt()||!standing().length)return;
  legendary--;
  if(!k&&breath&&!banishUsed){
   const p=next&&available(next)?next:target();banishUsed=true;counts.banish++;
   if(!save(p,"cha",24)){hurt(p,[dice(7,6)]);p.banished=true;loseConc(p)}return;
  }
  bossAttack(k?"limb":"rend");
 }
 function bossTurn(){
  for(const p of pcs)p.banished=false;
  if(!hp||!standing().length)return;
  legendary=k||prior?3:4;banishUsed=false;
  if(reserve){reserve--;counts.reserve++;btemp=Math.max(btemp,45)}
  if(!ready)ready=die(6)>=5;
  if(k&&halter){halter=false}
  else if(k&&fore){fore=false}
  else if(breath&&ready){
   ready=false;
   // Two conscious exposed targets, conditional cone geometry; one shared damage roll.
   const targets=standing().sort((a,b)=>a.hp+a.temp-b.hp-b.temp).slice(0,2),n=k?dice(12,12):dice(13,10);
   for(const p of targets){const ok=save(p,k?"con":"dex",k?27:24);hurt(p,[ok?Math.floor(n/2):n]);if(k&&!ok&&!aura(p))p.frightUntil=round+1}
  }else if(k){bossAttack("bite");for(let i=0;i<(interrupt()?1:3);i++)bossAttack("limb")}
  else {
   // Optional pressure policy: use Weakening Breath replacing one Rend, if new targets exist.
   const victims=standing().filter(p=>p.weakenUntil<round).slice(0,2);
   if(breath&&victims.length){for(const p of victims)if(!save(p,"str",24))p.weakenUntil=round+9;bossAttack("rend");bossAttack("rend")}
   else for(let i=0;i<3;i++)bossAttack("rend");
  }
  // Conditional boss ends turn within a concentrating cleric's emanation.
  for(const p of pcs){if(p.frightUntil===round)p.frightUntil=-1;spiritTick(p)}
 }
 function fighter(p){
  if(p.wind&&p.max-p.hp>=17){p.wind--;counts.wind++;heal(p,11+die(10))}
  let attacks=3;if(p.surge){p.surge--;counts.surge++;attacks+=3}
  for(let i=0;i<attacks&&hp;i++){
   const d=rollAttack(p,true);if(attackHits(d,9,ac()))hitBoss([["slashing",dice(d===20?4:2,6)+5]],p);
   else hitBoss([["slashing",5]]); // Graze mastery, no damage-roll bonus
  }
 }
 function paladin(p){
  let bonus=false;
  const need=pcs.filter(x=>!x.dead&&!x.banished&&x.front&&x.max-x.hp>=25).sort((a,b)=>a.hp-b.hp)[0];
  if(need&&p.lay){const n=Math.min(p.lay,need.max-need.hp,need.hp?30:25);p.lay-=n;counts.lay+=n;heal(need,n);bonus=true}
  for(let i=0;i<2&&hp;i++){
   const d=rollAttack(p,true);if(!attackHits(d,9,ac()))continue;sap=true;
   const crit=d===20?2:1,parts=[["slashing",dice(crit,8)+7],["radiant",dice(crit,8)]];
   if(!bonus){
    const n=highest(p,1,3);
    if(n&&(n>1||!p.freeSmite)){slot(p,n);parts.push(["radiant",dice((n+1)*crit,8)]);bonus=true}
    else if(p.freeSmite){p.freeSmite=false;counts.freeSmite++;parts.push(["radiant",dice(2*crit,8)]);bonus=true}
   }
   hitBoss(parts,p);
  }
 }
 function cleric(p){
  const need=pcs.filter(x=>!x.dead&&!x.banished&&x.max-x.hp>=20).sort((a,b)=>a.hp-b.hp)[0];
  if(need&&need.max-need.hp>=55&&slot(p,6)){heal(need,70);return}
  let bonus=false;
  if(need){const n=highest(p,1,3);if(n&&(need.hp===0||need.hp<=35)){slot(p,n);heal(need,dice(2*n,4)+5);bonus=true}}
  if(spirit&&!p.conc&&!bonus){
   const n=highest(p,3,5);
   if(p.intervention){p.intervention=false;counts.intervention++;p.conc=5;return}
   if(n){slot(p,n);p.conc=n;return}
  }
  // No ranged attack spell through active appetite; sacred flame is a save spell.
  if(!bonus&&(!k||prior||!appetiteAware)){
   const n=highest(p,1,5);
   if(n){slot(p,n);if(absorbed(n))return;const d=rollAttack(p);if(attackHits(d,9,ac())){hitBoss([["radiant",dice((n+3)*(d===20?2:1),6)]],p);guidedUntil=round+1;guidedBy=p.id}return}
  }
  spellSave(p,"dex",dice(3,8)+5,"radiant",false,0);
 }
 function wizard(p){
  const appetite=k&&!prior;
  const n=highest(p,3,6);
  if(n){slot(p,n);
   if(n===6)spellSave(p,"dex",dice(10,8),"lightning",true,n);
   else spellSave(p,"dex",dice(n+5,6),"lightning",true,n);
   return;
  }
  if(!appetite||!appetiteAware){
   const low=highest(p,1,2);
   // Reserve final first-level slot for Shield, if available.
   if(low&&(low===2||p.slots[1]>1)){slot(p,low);if(!absorbed(low))hitBoss([["force",dice(low+2,4)+low+2]],p);return}
   if(absorbed(0))return;const d=rollAttack(p);if(attackHits(d,9,ac()))hitBoss([["cold",dice(d===20?6:3,8)]],p);
  }else{
   // Save-based cantrip chosen instead of knowingly feeding Kevin (Acid Splash).
   spellSave(p,"dex",dice(3,6),"acid",false,0);
  }
 }
 function deathSave(p){
  if(p.stable||p.dead)return;
  const d=die(20);if(d===20){heal(p,1);return}
  if(d===1)p.fails+=2;else if(d<10)p.fails++;else p.successes++;
  if(p.fails>=3)dead(p);else if(p.successes>=3){p.stable=true;p.fails=0;p.successes=0}
 }
 for(;round<20&&hp&&pcs.some(alive);round++){
  for(const p of pcs){
   if(!sealed(p))p.temp=0;
   else if(activationPlan&&p.sealStart===round*6&&round>0&&p.hp>0)p.temp=60;
  }
  // Boss fixed initiative 28 / 26 exceeds selected PC maximum 22.
  bossTurn();
  for(let i=0;i<pcs.length&&hp;i++){
   const p=pcs[i],task=activationPlan?.history.find(a=>a.round===round&&a.actor===p.id);
   // The reserved tactical action never completes for an unavailable actor.
   if(p.dead||p.banished){if(task){activationCounts.missed++;if(task.action==="move only")lostStaging.add(p.id)}if(guidedBy===p.id&&guidedUntil===round)guidedUntil=-1;continue;}
   p.reaction=true;p.shield=false;if(p.role==="paladin")sap=false;
   if(!p.hp)deathSave(p);
   if(task){
    if(!p.hp||lostStaging.has(p.id)){activationCounts.missed++;if(task.action==="move only")lostStaging.add(p.id)}
    else if(task.action==="activate"){
     if(task.device==="exposure")actualExposure=task.expires;else actualInterrupt=task.expires;
     activationCounts.completed++;
    }else if(task.action==="issue"){
     p.sealStart=task.end;p.sealUntil=task.expires;activationCounts.issued++;
    }else if(task.action==="move only")activationCounts.movement++;
    // Reserved actions replace that PC's entire offensive/bonus-action policy;
    // actual movement paths are supplied by the conditional ledger, not tested here.
   }else if(p.hp){
    if(p.role==="fighter")fighter(p);else if(p.role==="paladin")paladin(p);else if(p.role==="cleric")cleric(p);else wizard(p);
    if(p.weakenUntil>=round&&save(p,"str",24))p.weakenUntil=-1;
   }
   if(guidedBy===p.id&&guidedUntil===round)guidedUntil=-1;
   legendaryAction(pcs.slice(i+1).find(available));
  }
 }
 return {win:hp===0&&pcs.some(alive),rounds:round,remaining:hp,standing:pcs.filter(alive).length,counts,activationCounts,
  resources:pcs.map(p=>({role:p.role,hp:p.hp,slots:p.slots,surge:p.surge,wind:p.wind,lay:p.lay,freeSmite:p.freeSmite,dead:p.dead}))};
}
export function summarize(o,seeds=100){
 let wins=0,remaining=0,deaths=0,revives=0,slots=0;
 for(let s=1;s<=seeds;s++){const t=trial({...o,seed:s*7919});wins+=Number(t.win);remaining+=t.remaining;deaths+=t.counts.death;revives+=t.counts.revived;slots+=t.counts.slots}
 return {wins,remaining:remaining/seeds,deaths,revives,slots};
}
export function run(){
 const rows=[];
 for(const boss of ["kevin","aurelius"])for(const party of Object.keys(parties))for(const prior of [true,false])for(const fresh of [true,false])for(let mask=0;mask<8;mask++)for(const window of [3,10])for(const breath of [true,false])for(const spirit of [true,false]){
  const o={boss,party,prior,fresh,mask,window,breath,spirit};rows.push({...o,...summarize(o,20)});
 }
 return rows;
}
