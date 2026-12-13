// Conditional attack-only sensitivity. Existing preparations assumed; no legal access/geometry proof.
export function trial({boss="kevin",size=4,level=11,fresh=true,style="mixed",mask=0,window=10,seed=1,partyFirst=false,remove=true,breath=false}={}){
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)};const hit=(bonus,ac)=>{const d=die(20);return d===20?2:d!==1&&d+bonus>=ac?1:0};
 const k=boss==="kevin",max=k?697:546;let hp=max,temp=0,rounds=0,fore=k,halter=k,treatment=!!(mask&1),ready=true;
 const pcs=Array.from({length:size},(_,i)=>({hp:(8*level+8)*(fresh?1:.5),temp:mask&4?60:0,type:style==="mixed"?(i%2?"force":"physical"):style}));let removed=0,spent=0;const alive=()=>pcs.filter(p=>p.hp>0);const active=()=>rounds<window;
 const hurt=(p,n)=>{if(!p)return;if(mask&4&&active())n=Math.floor(n/2);const absorb=Math.min(p.temp,n);p.temp-=absorb;p.hp=Math.max(0,p.hp-n+absorb);};const target=()=>alive().sort((a,b)=>a.hp+a.temp-b.hp-b.temp)[0];const attack=(d,c)=>{const h=hit(k?19:17,18);if(h)hurt(target(),d+(h===2?c:0))};
 // Existing preparation assumed completed for every row: ration, halter, foreboots / reserve and seal cutoff.
 function party(){for(const p of alive())for(let j=0;j<(fresh?3:2)&&hp>0;j++){const exposed=active()&&treatment,h=hit(level===13?10:9,exposed?(k?17:14):(k?25:22));if(!h)continue;let d=(fresh?13:10)+(h===2?7:0);if(k&&p.type==="physical"&&!exposed)d=Math.floor(d/2);hp=Math.max(0,hp-d);}}
 function turn(){if(hp<=0||!alive().length)return;if(!ready)ready=die(6)>=5;
 if(k&&remove&&halter){halter=false;removed++}else if(k&&remove&&fore){fore=false;removed++}else if(k&&remove&&treatment&&active()){treatment=false;removed++}else if(breath&&ready&&!halter){ready=false;hurt(target(),(k?78:71.5)*(die(20)+8<(k?27:24)?1:.5));}else{if(k){attack(36,26);for(let i=0;i<3;i++)attack(fore?23.5:28,fore?13.5:18)}else for(let i=0;i<3;i++)attack(28,18);}
 }
 function legendary(){if(hp<=0||mask&2&&active())return;for(let i=0,n=Math.min(3,alive().length);i<n;i++)attack(k?(fore?23.5:28):28,k?(fore?13.5:18):18);}
 for(;rounds<20&&hp>0&&alive().length;rounds++){if(!active())for(const p of pcs)p.temp=0;if(partyFirst){party();turn();legendary()}else{turn();legendary();party()}}
 return {win:hp<=0&&alive().length>0,rounds,remaining:hp,standing:alive().length,removed};
}
export function run(){const rows=[];for(const boss of ["kevin","aurelius"])for(const size of [3,4,6])for(const level of [11,13])for(const fresh of [true,false])for(const style of ["mixed","force","physical"])for(const mask of [0,1,2,3,4,5,6,7])for(const window of [3,10])for(const partyFirst of [true,false])for(const remove of [true,false]){let wins=0,remaining=0;for(let s=1;s<=20;s++){const x=trial({boss,size,level,fresh,style,mask,window,partyFirst,remove,seed:s*7919});wins+=Number(x.win);remaining+=x.remaining}rows.push({boss,size,level,fresh,style,mask,window,partyFirst,remove,wins,remaining:remaining/20})}return rows}
