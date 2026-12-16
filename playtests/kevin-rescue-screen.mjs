// EX-58 revised attack-only sensitivity, distinct from historical boss-rescue-screen.
// All rows assume already fitted halter/foreboots and appetite dose, with legal targets.
// No movement, conditions, swallowing, death saves, allies, spellcasting, or acquisition simulated.
export function trial({size=4,level=11,fresh=true,style="mixed",mask=0,window=10,treatmentWindow=window,beaconWindow=window,sealWindow=window,seed=1,partyFirst=false,remove=true,breath=false,fighter=false}={}){
 if(fighter&&style!=="physical")throw Error("Fighter proxy uses physical greatswords");
 let rng=seed>>>0;
 const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)};
 const hit=(bonus,ac)=>{const d=die(20);return d===20?2:d!==1&&d+bonus>=ac?1:0};
 let hp=697,rounds=0,fore=true,halter=true,ready=true,legendary=3,removed=0,surges=0,winds=0;
 const pcs=Array.from({length:size},(_,i)=>({hp:(fighter?13+(level-1)*9:8*level+8)*(fresh?1:.5),max:fighter?13+(level-1)*9:8*level+8,temp:mask&4?60:0,surge:fighter&&fresh,winds:fighter&&fresh?4:0,type:style==="mixed"?(i%2?"force":"physical"):style}));
 const alive=()=>pcs.filter(p=>p.hp>0);
 // Independent effective coverage windows (loss/expiry sensitivity, not a movement model).
 const exposed=()=>!!(mask&1)&&rounds<treatmentWindow, beacon=()=>!!(mask&2)&&rounds<beaconWindow, sealed=()=>!!(mask&4)&&rounds<sealWindow;
 const hurt=(p,n)=>{if(!p)return;if(sealed())n=Math.floor(n/2);const absorb=Math.min(p.temp,n);p.temp-=absorb;p.hp=Math.max(0,p.hp-n+absorb)};
 const target=()=>alive().sort((a,b)=>a.hp+a.temp-b.hp-b.temp)[0];
 const attack=(d,c)=>{const h=hit(19,18);if(h)hurt(target(),d+(h===2?c:0))};
 const limb=()=>attack(fore?23.5:28,fore?13.5:18); // strongest available mean: Tail or Claw
 function pcTurn(p){
  if(!p.hp||!hp)return;
  if(p.winds&&p.max-p.hp>=level+5){p.winds--;winds++;p.hp=Math.min(p.max,p.hp+level+die(10))}
  const attacks=(fighter||fresh?3:2)+(p.surge?3:0);
  if(p.surge){p.surge=false;surges++}
  for(let j=0;j<attacks&&hp>0;j++){
   const h=hit(level===13?10:9,exposed()?15:25);if(!h)continue;
   let d=fighter?die(6)+die(6)+5+(h===2?die(6)+die(6):0):(fresh?13:10)+(h===2?7:0);
   if(p.type==="physical"&&!exposed())d=Math.floor(d/2);
   hp=Math.max(0,hp-d);
  }
  // One legal legendary option after this creature's turn, not after each attack.
  if(hp>0&&!beacon()&&legendary>0&&alive().length){legendary--;limb()}
 }
 function turn(){
  if(hp<=0||!alive().length)return;
  legendary=3;
  if(!ready)ready=die(6)>=5;
  // Harness removal no longer reverses treatment; do not waste an enemy turn on it.
  if(remove&&halter){halter=false;removed++}
  else if(remove&&fore){fore=false;removed++}
  else if(breath&&ready&&!halter){
   ready=false;
   // Stress proxy: up to two exposed creatures; no fright/deafened effects.
   const victims=alive().sort((a,b)=>a.hp+a.temp-b.hp-b.temp).slice(0,2);
   for(const p of victims)hurt(p,78*(die(20)+(fighter?(level===13?8:7):8)<27?1:.5));
  }else{attack(36,26);for(let i=0;i<(beacon()?1:3);i++)limb()}
 }
 // For party-first, no initial legendary uses are assumed (boss hasn't taken first turn).
 if(partyFirst)legendary=0;
 for(;rounds<20&&hp>0&&alive().length;rounds++){
  if(!sealed())for(const p of pcs)p.temp=0;
  if(!partyFirst)turn();
  for(const p of pcs)pcTurn(p);
  if(partyFirst)turn();
 }
 return {win:hp<=0&&alive().length>0,rounds,remaining:hp,standing:alive().length,removed,surges,winds};
}
export function summarize(options,seeds=100){
 let wins=0,remaining=0;for(let s=1;s<=seeds;s++){const x=trial({...options,seed:s*7919});wins+=Number(x.win);remaining+=x.remaining}
 return {wins,remaining:remaining/seeds};
}
export function run(){
 const rows=[];
 for(const size of [3,4,6])for(const level of [11,13])for(const fresh of [true,false])for(const style of ["mixed","force","physical","fighter"])for(let mask=0;mask<8;mask++)for(const window of [3,10])for(const partyFirst of [true,false])for(const remove of [true,false])for(const breath of [true,false]){
  const options={size,level,fresh,style:style==="fighter"?"physical":style,fighter:style==="fighter",mask,window,partyFirst,remove,breath};
  rows.push({...options,...summarize(options,20)});
 }
 return rows;
}
