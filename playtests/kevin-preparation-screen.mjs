export function profile({fore=false,hind=false,halter=false,mat=false,ration=false,behindBaffle=false}={}){return {clawMean:fore?19:28,clawCrit:fore?9:18,walk:hind?30:60,climb:hind?30:60,burrow:fore||hind?0:40,bellow:!halter,newBiteGrapple:!halter,worldShake:!(fore&&hind)&&!mat,appetite:!ration,bellowMultiplier:behindBaffle?.5:1}}

export function attack(b,ac,d,c){return Math.max(.05,Math.min(.95,(21+b-ac)/20))*d+.05*c}

export function screen(){const out=[];for(const ac of [16,18,20,22])for(const size of [3,4,5,6])for(let mask=0;mask<64;mask++){const s=Object.fromEntries(["fore","hind","halter","mat","ration","behindBaffle"].map((k,i)=>[k,Boolean(mask&(1<<i))]));const p=profile(s),n=3+Math.min(size,3),bite=attack(19,ac,36,26),claw=attack(19,ac,p.clawMean,p.clawCrit),tail=attack(19,ac,23.5,13.5);out.push({ac,size,mask,clawSequence:bite+n*claw,tailAlternative:bite+n*Math.max(claw,tail),...p})}return out}
