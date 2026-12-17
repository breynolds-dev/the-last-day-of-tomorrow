// Conditional directed ENC-07 fixture. Local distances, sight, area and legal
// authority are adjudicated evidence, not inferred from a permit or map.
const check=(x,m)=>{if(!x)throw Error(m)};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const rooms=["LOC-AR-02","LOC-AR-03"],lair=s=>rooms.includes(s.boss.scene);
const controls={shield:"LOC-AR-02",regulator:"LOC-AR-02",binding:"LOC-AR-03"};
const active=(s,k)=>lair(s)&&s.controls[k].connected&&!s.controls[k].suppressed&&s.controls[k].hp>0;
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id];
const alive=p=>p&&!p.dead&&p.hp>0;
const local=(s,id)=>s.pcs[id]?.scene===s.boss.scene;
const hostile=(s,id)=>local(s,id)&&s.pcs[id].hostile&&!s.pcs[id].dead&&(!s.pcs[id].duty||s.pcs[id].attacked);
const log=(s,type,fields={})=>s.log.push({type,round:s.round,...fields});
const eligible=(s,id)=>hostile(s,id)&&alive(s.pcs[id]);
const paralyzed=(s,p)=>p.paralyzedUntil>s.clock;
const frightened=(s,p)=>p.frightenedUntil>s.clock;
const bound=(s,p)=>p.paper?.hp>0&&p.paper.untilTurn>=p.turnNumber;
const canAct=(s,id)=>alive(actor(s,id))&&(id==="boss"||!paralyzed(s,actor(s,id)));
const ready=(s,id)=>{check(s.turn?.id===id&&canAct(s,id),"not active or incapacitated");return s.turn};
const spend=(s,id,key="action")=>{const t=ready(s,id);check(t[key],"action spent");t[key]=false};
const distance=(s,id,e,max)=>check(local(s,id)&&e.visible===true&&int(e.distance,0,max),"not visible/local/in range");
export function createArchivist({party,scene=rooms[0],disabled=[],learned=[],verified=false,hostilities=false}={}){
 check(Array.isArray(party)&&party.length&&party.every(p=>typeof p.id==="string"&&p.id!=="boss"&&int(p.hp,1,250)&&int(p.ac,1,30)),"invalid party");
 check(verified||(!disabled.length&&!learned.length&&!hostilities),"unverified preparation/hostility");
 const pcs=Object.fromEntries(party.map(p=>[p.id,{...p,max:p.hp,scene:p.scene??scene,hostile:hostilities,attacked:false,duty:false,dead:false,stable:false,fails:0,successes:0,temp:0,exhaustion:0,frightenedUntil:0,paralyzedUntil:0,prone:false,paper:null,turnNumber:0,permit:null,loan:null}]));
 check(Object.keys(pcs).length===party.length&&disabled.every(k=>controls[k])&&learned.every(k=>pcs[k]),"invalid setup");
 return {pcs,boss:{hp:199,max:199,ac:17,temp:0,scene,dead:false,unconscious:false,roars:0,lr:rooms.includes(scene)?4:3,lrSpent:0,counter:3,reaction:false,legendary:0,legendarySpent:0,years:false,paper:false},controls:Object.fromEntries(Object.keys(controls).map(k=>[k,{connected:!disabled.includes(k),suppressed:false,hp:30,progress:0}])),learned:[...learned],warned:[],warnings:{},undertaking:null,proposal:null,order:["boss",...Object.keys(pcs)],cursor:0,clock:0,round:0,turn:null,after:null,log:[]};
}
function pcDeath(s,id){const p=s.pcs[id];p.dead=true;p.hp=0;p.stable=false;log(s,"death",{id})}
function damage(s,id,n,critical=false){
 const p=s.pcs[id];if(p.dead||!n)return;
 const prior=p.hp,absorb=Math.min(p.temp,n);p.temp-=absorb;n-=absorb;if(!n)return;
 if(n-prior>=p.max){pcDeath(s,id);return}
 p.hp=Math.max(0,prior-n);
 if(prior&&!p.hp){p.prone=true;p.fails=0;p.successes=0;p.stable=false;log(s,"down",{id})}
 else if(!prior){p.stable=false;p.fails+=critical?2:1;if(p.fails>=3)pcDeath(s,id)}
}
function heal(s,id,n){const p=s.pcs[id];check(p&&!p.dead&&int(n,1,100),"healing unavailable");const down=!p.hp;p.hp=Math.min(p.max,p.hp+n);if(down){p.fails=0;p.successes=0;p.stable=false;log(s,"revived",{id})}}
function roll(e,adv=false,dis=false){check(Array.isArray(e.rolls)&&e.rolls.length===2&&e.rolls.every(n=>int(n,1,20)),"two d20 results required");return adv===dis?e.rolls[0]:adv?Math.max(...e.rolls):Math.min(...e.rolls)}
function save(s,id,e,kind,dc){
 const p=s.pcs[id];check(int(e.mod,-5,20),"invalid save modifier");
 const roar=["first","second","third","repeat"].includes(kind),warning=roar&&!!s.warnings[id];
 if(warning)delete s.warnings[id];
 const adv=e.adv===true||warning||(kind==="first"||kind==="second"||kind==="repeat")&&e.screened===true;
 const total=roll(e,adv,e.dis===true)+e.mod-2*p.exhaustion;
 log(s,"save",{id,kind,warning,screened:e.screened===true,total,dc});return total>=dc;
}
function bossDamage(s,parts,lethal=true){
 const b=s.boss;check(alive(b)&&Array.isArray(parts)&&parts.length&&parts.every(([k,n])=>typeof k==="string"&&int(n,0,300)),"invalid boss damage");
 const n=parts.reduce((a,[k,d])=>a+(k==="psychic"?0:["radiant","necrotic"].includes(k)?Math.floor(d/2):d),0);
 const absorb=Math.min(b.temp,n);b.temp-=absorb;const old=b.hp;b.hp=Math.max(0,b.hp-n+absorb);log(s,"boss-damage",{hp:old-b.hp,temp:absorb});
 if(!b.hp){b.dead=lethal;b.unconscious=!lethal;b.legendary=0;b.reaction=false;log(s,lethal?"boss-death":"boss-unconscious")}
}
function claw(s,e){
 check(eligible(s,e.target),"not an eligible enemy");distance(s,e.target,e,5);
 const p=s.pcs[e.target],adv=paralyzed(s,p)||p.prone||bound(s,p)||e.adv===true,r=roll(e,adv,e.dis===true);
 check([0,2,5].includes(e.cover??0),"invalid claw cover");const ac=p.ac+(e.cover??0);
 const critical=r===20||paralyzed(s,p)&&r!==1&&r+12>=ac;
 check(int(e.damage,critical?14:10,critical?54:30),"invalid claw dice");
 if(r===20||r!==1&&r+12>=ac)damage(s,e.target,e.damage,critical);log(s,"claw",{id:e.target,critical,hit:r===20||r!==1&&r+12>=ac});
}
function legendary(s,cost){check(!s.turn&&s.after&&s.after!=="boss"&&alive(s.boss)&&s.boss.legendary>=cost,"legendary unavailable");s.after=null;s.boss.legendary-=cost;s.boss.legendarySpent+=cost}
function hostileAct(s,id){const p=s.pcs[id];p.hostile=true;p.attacked=true;p.duty=false;if(s.undertaking){s.undertaking=null;log(s,"undertaking-ended",{id})}}
function counter(s,id,e){
 const b=s.boss;
 if(!e.counter)return false;
 check(alive(b)&&b.counter>0&&b.reaction&&hostile(s,id)&&e.counter.visible===true&&int(e.counter.distance,0,60)&&e.counter.components===true,"counterspell unavailable");
 b.counter--;b.reaction=false;const level=active(s,"regulator")?5:3;
 const blocked=!save(s,id,e.counter,"counterspell",20);log(s,"counterspell",{id,level,blocked});return blocked;
}
function mutate(s,e){
 const b=s.boss,p=s.pcs[e.id],t=s.turn;
 switch(e.type){
 case "start":{
  check(!t&&s.order[s.cursor]===e.id,"initiative order");
  if(s.cursor===0){s.round++;s.clock=(s.round-1)*6}
  s.after=null;
  for(const k of Object.keys(s.warnings))if(s.warnings[k]===e.id)delete s.warnings[k];
  if(p)p.turnNumber++;
  s.turn={id:e.id,action:canAct(s,e.id),bonus:canAct(s,e.id),attacks:0,roar:false,slotted:false};
  if(e.id==="boss"&&alive(b)){b.legendary=lair(s)?4:3;b.legendarySpent=0;b.years=false;b.paper=false;b.reaction=true;if(active(s,"shield"))b.temp=40}
  break;
 }
 case "end":{
  check(t?.id===e.id,"wrong turn");
  if(p&&!p.dead&&!p.hp&&!p.stable)check(t.deathSaved,"death save required");
  if(p&&!p.dead&&paralyzed(s,p))check(t.repeatSaved,"paralysis repeat required");
  if(p?.paper&&p.paper.untilTurn<=p.turnNumber)p.paper=null;
  s.turn=null;s.after=p&&!p.dead?e.id:null;s.cursor=(s.cursor+1)%s.order.length;break;
 }
 case "warning":ready(s,"boss");check(p&&local(s,e.id)&&e.received===true,"warning not received");if(!s.warned.includes(e.id))s.warned.push(e.id);break;
 case "misconduct":check(p&&e.verified===true&&s.warned.includes(e.id)&&e.continued===true&&!p.duty,"hostility not established");p.hostile=true;break;
 case "credential":{
  check(p&&e.verified===true&&e.received===true&&["visitor","staff","restricted"].includes(e.kind),"authorization not verified");
  if(t)spend(s,e.id);p.permit=e.kind;p.duty=e.kind==="staff"&&e.actualDuty===true&&!p.attacked;
  if(e.compliant===true&&!p.attacked)p.hostile=false;log(s,"credential",{id:e.id,kind:e.kind});break;
 }
 case "loan":check(p&&p.permit&&e.verified===true&&e.signed===true&&e.actualTransfer===true&&["ART-08","ART-09"].includes(e.item)&&typeof e.due==="string"&&e.due.length&&!Object.values(s.pcs).some(q=>q.loan?.item===e.item)&&!p.loan,"separate loan/custody not established");p.loan={item:e.item,due:e.due};break;
 case "proposal":check(p&&local(s,e.id)&&e.evidence===true&&e.credible===true&&e.nonviolent===true,"invalid preservation plan");spend(s,e.id);s.proposal={id:e.id,scene:b.scene};break;
 case "undertaking":ready(s,"boss");check(s.proposal?.scene===b.scene&&e.consent===true&&e.honored===true&&!Object.values(s.pcs).some(q=>q.attacked&&q.hostile),"undertaking not agreed");s.undertaking=s.proposal;s.proposal=null;break;
 case "cease":check(p&&e.verified===true&&e.accepted===true,"cessation not accepted");p.hostile=false;p.attacked=false;break;
 case "claw":ready(s,"boss");check(t.attacks<2&&(t.action||t.attacks>0)&&!t.roar,"multiattack unavailable");if(!t.attacks)spend(s,"boss");t.attacks++;claw(s,e);break;
 case "roar":{
  ready(s,"boss");check(!t.roar&&(t.action||t.attacks>0)&&b.roars<3&&!s.undertaking,"roar unavailable");
  const target=Object.keys(s.pcs).filter(id=>hostile(s,id)&&e.area?.includes(id));
  check(e.exactArea===true&&Array.isArray(e.area)&&new Set(e.area).size===e.area.length&&e.area.every(id=>s.pcs[id]&&local(s,id))&&Array.isArray(e.saves)&&e.saves.length===target.length&&new Set(e.saves.map(x=>x.id)).size===target.length&&target.every(id=>e.saves.some(x=>x.id===id)),"area not established");
  if(t.action)spend(s,"boss");t.roar=true;const n=++b.roars,kind=["","first","second","third"][n];
  if(n===3)check(int(e.damage,8,80),"invalid thunder roll");
  for(const id of target){const q=s.pcs[id],v=e.saves.find(x=>x.id===id),success=save(s,id,v,kind,20);
   if(n===1&&!success)q.frightenedUntil=s.clock+60;
   if(n===2&&!success)q.paralyzedUntil=s.clock+60;
   if(n===3){let amount=success?Math.floor(e.damage/2):e.damage;if(v.screened===true)amount=Math.floor(amount/2);damage(s,id,amount);if(!success)q.prone=true}
  }log(s,"roar",{n,targets:target});break;
 }
 case "repeat":check(p&&!p.dead&&t?.id===e.id&&paralyzed(s,p)&&!t.repeatSaved,"repeat unavailable");t.repeatSaved=true;if(save(s,e.id,e,"repeat",20))p.paralyzedUntil=0;break;
 case "prowl":check(int(e.teleportDistance,0,30)&&(e.teleportDistance===0||e.destinationVisible===true&&e.unoccupied===true),"teleport not established");legendary(s,1);claw(s,e);break;
 case "years":check(eligible(s,e.target)&&!b.years,"years unavailable");distance(s,e.target,e,120);legendary(s,1);b.years=true;if(!save(s,e.target,e,"years",16)){const q=s.pcs[e.target];q.exhaustion++;if(q.exhaustion>=6)pcDeath(s,e.target)}break;
 case "paper":check(eligible(s,e.target)&&!b.paper&&!s.undertaking,"paper unavailable");distance(s,e.target,e,60);legendary(s,active(s,"binding")?1:2);b.paper=true;if(!save(s,e.target,e,"paper",20)){const q=s.pcs[e.target];q.paper={hp:5,untilTurn:q.turnNumber+1}}break;
 case "escapePaper":check(p&&bound(s,p)&&int(e.mod,-5,20),"paper absent");spend(s,e.id);if(roll(e,false,false)+e.mod-2*p.exhaustion>=20)p.paper=null;break;
 case "cutPaper":{const q=s.pcs[e.target];check(q&&bound(s,q)&&p&&p.scene===q.scene&&e.visible===true&&int(e.distance,0,5)&&int(e.bonus,-5,30)&&int(e.damage,0,100),"paper inaccessible");spend(s,e.id);const r=roll(e,false,bound(s,p)||frightened(s,p)&&e.seesBoss===true);if(r===20||r!==1&&r+e.bonus-2*p.exhaustion>=10){if(!["poison","psychic"].includes(e.damageType))q.paper.hp=Math.max(0,q.paper.hp-e.damage);if(!q.paper.hp)q.paper=null}break}
 case "study":check(p&&s.learned.includes(e.id)&&local(s,e.id)&&e.seesOrHears===true&&int(e.distance,0,60),"study unavailable");if(e.ally!==undefined)check(e.ally!==e.id&&alive(s.pcs[e.ally])&&local(s,e.ally)&&e.signal===true&&int(e.allyDistance,0,30),"ally unavailable");spend(s,e.id);for(const id of [e.id,e.ally].filter(Boolean))if(!s.warnings[id])s.warnings[id]=e.id;break;
 case "attack":{
  check(p&&alive(b)&&Array.isArray(e.hits)&&e.hits.length&&e.hits.length<=(p.attackLimit??1)&&[5,80,150].includes(e.range)&&[0,2,5].includes(e.cover??0),"invalid attack");distance(s,e.id,e,e.range);spend(s,e.id);hostileAct(s,e.id);
  for(const h of e.hits){check(int(h.bonus,-5,30),"invalid attack bonus");if(!alive(b))break;const r=roll(h,h.adv===true,bound(s,p)||frightened(s,p)&&e.visible||p.prone||h.dis===true);if(r===20||r!==1&&r+h.bonus-2*p.exhaustion>=17+(e.cover??0))bossDamage(s,h.parts,h.lethal!==false)}break;
 }
 case "spell":{
  check(p&&alive(b)&&p.slots?.[e.slot]>0&&!t?.slotted&&int(e.dc,1,30)&&int(e.mod,-5,20),"invalid spell");distance(s,e.id,e,e.range??60);spend(s,e.id);hostileAct(s,e.id);
  if(counter(s,e.id,e))break;p.slots[e.slot]--;t.slotted=true;const success=roll(e,false,false)+e.mod>=e.dc;
  check(!e.useLR||!success&&b.lr>0,"resistance unavailable");if(e.useLR){b.lr--;b.lrSpent++}
  bossDamage(s,e.parts.map(([k,n])=>[k,success||e.useLR?(e.half?Math.floor(n/2):0):n]));break;
 }
 case "heal":{
  const q=s.pcs[e.target];check(p&&q&&!q.dead&&p.scene===q.scene&&e.visible===true,"healing unavailable");
  if(e.kind==="wind"){check(e.target===e.id&&p.role==="fighter"&&p.wind>0&&int(e.amount,12,21),"wind unavailable");spend(s,e.id,"bonus");p.wind--}
  else if(e.kind==="lay"){check(p.role==="paladin"&&int(e.distance,0,5)&&int(e.amount,1,p.lay),"lay unavailable");spend(s,e.id,"bonus");p.lay-=e.amount}
  else{check(e.kind==="word"&&p.role==="cleric"&&int(e.slot,1,3)&&p.slots[e.slot]>0&&!t?.slotted&&int(e.distance,0,60)&&int(e.amount,2*e.slot+5,8*e.slot+5),"word unavailable");spend(s,e.id,"bonus");if(counter(s,e.id,e))break;p.slots[e.slot]--;t.slotted=true}
  heal(s,e.target,e.amount);break;
 }
 case "deathSave":{
  check(p&&!p.dead&&!p.hp&&!p.stable&&t?.id===e.id&&!t.deathSaved&&int(e.roll,1,20),"death save unavailable");t.deathSaved=true;
  if(e.roll===20){heal(s,e.id,1);t.action=t.bonus=!paralyzed(s,p)}
  else if(e.roll===1||e.roll-2*p.exhaustion<10){p.fails+=e.roll===1?2:1;if(p.fails>=3)pcDeath(s,e.id)}
  else if(++p.successes>=3){p.stable=true;p.fails=0;p.successes=0}break;
 }
 case "stand":ready(s,e.id);check(p?.prone&&!bound(s,p)&&e.movementAvailable===true,"stand unavailable");p.prone=false;break;
 case "disconnect":{const c=s.controls[e.key];check(p&&c?.connected&&c.hp>0&&p.scene===controls[e.key]&&e.access===true&&int(e.distance,0,5),"control inaccessible");spend(s,e.id);if(++c.progress>=2){c.connected=false;if(e.key==="shield")b.temp=0}break}
 case "controlDamage":{const c=s.controls[e.key];check(p&&c?.hp>0&&p.scene===controls[e.key]&&e.access===true&&int(e.distance,0,5)&&int(e.bonus,-5,30)&&int(e.damage,0,200),"control inaccessible");spend(s,e.id);const r=roll(e,false,bound(s,p)||p.prone||frightened(s,p)&&e.seesBoss===true);if((r===20||r!==1&&r+e.bonus-2*p.exhaustion>=17)&&!["psychic","poison"].includes(e.damageType))c.hp=Math.max(0,c.hp-e.damage);if(!c.hp){c.connected=false;if(e.key==="shield")b.temp=0}break}
 case "suppress":check(s.controls[e.key]&&e.verified===true&&typeof e.on==="boolean","suppression unverified");s.controls[e.key].suppressed=e.on;if(e.key==="shield"&&e.on)b.temp=0;break;
 case "travel":{
  check(!t&&actor(s,e.id)&&e.verified===true&&e.actualTravel===true&&typeof e.scene==="string"&&e.scene!==actor(s,e.id).scene,"travel unverified");
  const was=lair(s);actor(s,e.id).scene=e.scene;
  if(e.id==="boss"&&was&&!lair(s)){b.temp=0;b.lr=Math.min(b.lr,Math.max(0,3-b.lrSpent));b.legendary=Math.min(b.legendary,Math.max(0,3-b.legendarySpent))}
  if(e.id==="boss")s.undertaking=null;break;
 }
 default:throw Error("unknown event");
 }
}
export function archivistStep(s,e){const n=structuredClone(s);mutate(n,e);Object.assign(s,n);return s}

export const portfolios={
 raw:{disabled:[],learned:false,screen:false,scene:rooms[0]},
 shield:{disabled:["shield"],learned:false,screen:false,scene:rooms[0]},
 isolated:{disabled:["shield","regulator","binding"],learned:false,screen:false,scene:rooms[0]},
 screened:{disabled:["shield","regulator","binding"],learned:true,screen:true,scene:rooms[0]},
 outside:{disabled:[],learned:true,screen:false,scene:"LOC-AR-01"}
};
export function archivistBattle({portfolio="raw",fresh=true,seed=1}={}){
 const cfg=portfolios[portfolio];check(cfg,"unknown portfolio");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0),rolls=()=>[die(20),die(20)];
 const party=["fighter","paladin","cleric","wizard"].map((role,i)=>({id:"p"+i,role,hp:[103,103,91,68][i],ac:[19,20,18,15][i],attackLimit:[3,2,1,1][i],wind:fresh?4:2,lay:fresh?55:27,slots:(i>=2?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map(n=>fresh?n:Math.floor(n/2))}));
 const names=party.map(p=>p.id),s=createArchivist({party,scene:cfg.scene,verified:true,hostilities:true,disabled:cfg.disabled,learned:cfg.learned?names:[]});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const p=id=>s.pcs[id],go=(type,e={})=>archivistStep(s,{type,...e}),targets=()=>names.filter(id=>eligible(s,id)).sort((a,b)=>p(a).hp-p(b).hp||a.localeCompare(b));
 const saveRoll=(id,kind)=>({rolls:rolls(),mod:kind==="wis"?[1,3,8,5][names.indexOf(id)]:kind==="dex"?[2,1,1,2][names.indexOf(id)]:[7,3,3,2][names.indexOf(id)]});
 const screen=id=>cfg.screen&&["p2","p3"].includes(id); // conditional actual screening only for selected PCs
 function attack(type,id){
  const rr=rolls(),q=p(id),r=paralyzed(s,q)||q.prone||bound(s,q)?Math.max(...rr):rr[0],crit=r===20||paralyzed(s,q)&&r!==1&&r+12>=q.ac;
  go(type,{target:id,visible:true,distance:5,rolls:rr,damage:dice(crit?8:4,6)+6,destinationVisible:true,unoccupied:true,teleportDistance:0});
 }
 function maybeCounter(id){
  if(s.boss.counter&&s.boss.reaction)return {...saveRoll(id,"con"),visible:true,distance:5,components:true};
 }
 function bossTurn(){
  for(let i=0;i<2;i++){const id=targets()[0];if(id)attack("claw",id)}
  if(s.boss.roars<3&&targets().length){
   const area=names.filter(id=>!p(id).dead),n=s.boss.roars+1;
   go("roar",{exactArea:true,area,saves:area.map(id=>({id,...saveRoll(id,n===3?"con":"wis"),screened:screen(id)})),damage:dice(8,10)});
  }
 }
 function pcTurn(id){
  const a=p(id),role=a.role;
  if(a.prone&&!bound(s,a))go("stand",{id,movementAvailable:true});
  if(role==="fighter"&&a.wind&&a.max-a.hp>=20)go("heal",{id,target:id,kind:"wind",visible:true,distance:0,amount:11+die(10)});
  const needy=names.filter(k=>!p(k).dead&&p(k).hp<=35).sort((x,y)=>p(x).hp-p(y).hp)[0];
  if(role==="paladin"&&a.lay&&needy)go("heal",{id,target:needy,kind:"lay",visible:true,distance:5,amount:Math.min(a.lay,p(needy).max-p(needy).hp,25)});
  if(role==="cleric"&&needy){const slot=[3,2,1].find(n=>a.slots[n]);if(slot)go("heal",{id,target:needy,kind:"word",visible:true,distance:5,slot,amount:dice(2*slot,4)+5,counter:maybeCounter(id)})}
  if(cfg.learned&&s.boss.roars===1&&!s.warnings[id]){
   const ally=names.find(k=>k!==id&&alive(p(k))&&!s.warnings[k]);go("study",{id,ally,distance:5,seesOrHears:true,allyDistance:5,signal:true});return;
  }
  if(bound(s,a)){go("escapePaper",{id,mod:role==="fighter"||role==="paladin"?9:2,rolls:rolls()});return}
  if(role==="wizard"&&a.slots[4]&&!s.turn.slotted){
   const rr=rolls();go("spell",{id,visible:true,distance:5,range:30,slot:4,dc:17,mod:11,rolls:rr,useLR:rr[0]+11<17&&s.boss.lr>0,half:true,parts:[["necrotic",dice(8,8)]],counter:maybeCounter(id)});return;
  }
  const hits=Array.from({length:a.attackLimit},()=>{
   const rr=rolls(),dis=frightened(s,a)||a.prone||role==="wizard"||role==="cleric",r=dis?Math.min(...rr):rr[0],c=r===20?2:1;
   return {rolls:rr,dis,bonus:role==="cleric"?6:9,parts:[[role==="wizard"?"fire":role==="cleric"?"piercing":"slashing",dice(c*(role==="wizard"?3:1),role==="wizard"?10:8)+(role==="wizard"?0:role==="cleric"?2:5)]]};
  });go("attack",{id,visible:true,distance:5,range:role==="wizard"?150:role==="cleric"?80:5,hits});
 }
 let outcome="round-limit";
 outer:for(let r=0;r<20;r++)for(const id of s.order){
  go("start",{id});
  if(id==="boss")bossTurn();
  else if(canAct(s,id))pcTurn(id);
  else if(!p(id).dead&&!p(id).hp&&!p(id).stable)go("deathSave",{id,roll:die(20)});
  if(id!=="boss"&&!p(id).dead&&paralyzed(s,p(id)))go("repeat",{id,...saveRoll(id,"wis"),screened:screen(id)});
  go("end",{id});
  if(!alive(s.boss)){outcome="boss-defeated";break outer}
  if(!names.some(k=>alive(p(k)))){outcome="incapacitated";break outer}
  if(id!=="boss"&&s.after&&s.boss.legendary){
   const target=targets()[0];
   if(target){
    if(!s.boss.years)go("years",{target,visible:true,distance:5,...saveRoll(target,"con")});
    else if(!s.boss.paper&&s.boss.legendary>=(active(s,"binding")?1:2)&&!paralyzed(s,p(target))&&!bound(s,p(target)))go("paper",{target,visible:true,distance:5,...saveRoll(target,"dex")});
    else attack("prowl",target);
   }
  }
  if(!names.some(k=>alive(p(k)))){outcome="incapacitated";break outer}
 }
 return {outcome,rounds:s.round,deaths:names.filter(k=>p(k).dead).length,standing:names.filter(k=>alive(p(k))).length,damage:s.log.filter(x=>x.type==="boss-damage").reduce((n,x)=>n+x.hp,0),roars:s.boss.roars,counters:3-s.boss.counter,blocked:s.log.filter(x=>x.type==="counterspell"&&x.blocked).length,repeat:s.log.filter(x=>x.kind==="repeat").length};
}
