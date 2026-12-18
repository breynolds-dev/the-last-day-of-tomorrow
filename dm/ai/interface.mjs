import {inTransit,contactPending} from "../runtime/travel.mjs";
function assert(ok,msg){if(!ok)throw Error(msg)}

function clone(x){return JSON.parse(JSON.stringify(x))}

export function compactState(s,{actorIds=[],limit=12}={}){
 assert(Number.isInteger(limit)&&limit>=1&&limit<=30,"limit 1–30");
 const pcs=s.world.pcs.filter(p=>!actorIds.length||actorIds.includes(p.id));
 const locs=new Set(pcs.filter(p=>!inTransit(s,p.id)).map(p=>p.location));
 const known=s.persistent.facts;
 return {audience:"dm-private",revision:s.revision,loop:s.loop,clock:s.clock,deadline:s.deadline,status:s.status,pcs:pcs.map(p=>({id:p.id,location:inTransit(s,p.id)?null:p.location,hp:p.hp,maxHp:p.maxHp,dead:p.dead,resources:p.resources,conditions:p.conditions,effects:p.effects})),nearbyNpcs:Object.entries(s.world.npcs).filter(([id,n])=>!inTransit(s,id)&&locs.has(n.location)).slice(0,limit).map(([id,n])=>({id,location:n.location,dead:n.dead,override:n.override,combat:n.combat?clone(n.combat):null,support:n.support?{role:n.support.role,ref:n.support.ref,ready:n.support.ready,location:n.support.location,consent:n.support.consent}:null})),nearbyItems:Object.entries(s.world.items).filter(([id,i])=>locs.has(i.location)||pcs.some(p=>p.id===i.holder)).slice(0,limit).map(([id,i])=>({id,status:i.status,location:i.location,holder:i.holder,charges:i.charges})),knownFacts:known,flags:s.world.flags,energy:s.energy,containment:clone(s.containment??null),sinkCapacity:clone(s.sinkCapacity),sinkEnabled:clone(s.sinkEnabled),travel:clone(s.travel??{}),travelWatches:clone(s.travelWatches??[]),controlWork:clone(s.controlWork??null),kevinFeed:s.kevinFeed?{ready:s.kevinFeed.ready,compatibility:s.kevinFeed.compatibility,handler:s.kevinFeed.handler,handlerKind:s.kevinFeed.handlerKind,calm:s.kevinFeed.calm,willing:s.kevinFeed.willing,connected:s.kevinFeed.connected,communication:s.kevinFeed.communication}:null,kevinSample:clone(s.kevinSample??null),pending:s.pending.map(a=>({id:a.id,actor:a.actor,type:a.type,end:a.end,...(a.type==="control-work"?{operation:a.operation,control:a.control,sink:a.sink??null,operatorKind:a.operatorKind??"pc"}: {})})),decisions:s.decisions.map(d=>({id:d.id,clock:d.clock,outcome:d.outcome})),recent:s.log.slice(-limit).map(l=>({clock:l.clock,type:l.type,id:l.id??null})),recipes:s.persistent.recipes.map(r=>({id:r.id,version:r.version})),note:"Actual state only. Nearby list is capped; absence from list does not prove absence. Unverified items are not established as available."}
}

export function playerState(s,actorId,visibleFacts){
 const p=s.world.pcs.find(p=>p.id===actorId);assert(p,"Unknown actor");
 assert(Array.isArray(visibleFacts),"Explicit DM-approved visible fact IDs required");
 return {audience:"player",actor:p.id,location:inTransit(s,p.id)?null:p.location,hp:p.hp,maxHp:p.maxHp,dead:p.dead,resources:clone(p.resources),conditions:clone(p.conditions),inTransit:inTransit(s,p.id),knownFactIds:s.persistent.facts.filter(f=>visibleFacts.includes(f))};
}

export function retrieve(rows,ids,readRecord,{maxRecords=4,maxChars=18000}={}){
 assert(Array.isArray(ids)&&ids.length<=maxRecords&&maxRecords<=8&&Number.isInteger(maxRecords)&&maxRecords>0,"Record limit exceeded");
 assert(Number.isInteger(maxChars)&&maxChars>=1000&&maxChars<=40000,"Character budget 1000–40000");
 const output=[];let used=0;
 for(const id of [...new Set(ids)]){
 const r=rows.find(r=>r.id===id||(r.aliases||[]).includes(id));if(!r){output.push({id,status:"missing"});continue}
 const value=readRecord(r);const chars=typeof value==="string"?value.length:JSON.stringify(value).length;
 if(used+chars>maxChars){output.push({id:r.id,path:r.path,status:"over-budget",chars});continue}
 used+=chars;output.push({id:r.id,path:r.path,status:"ok",record:value});
 }
 return {audience:"dm-private",records:output,recordChars:used,note:"Character budget is not a token count. Oversized records omitted whole; retrieve a specific section privately. Canonical records plus explicit later overrides govern."};
}

export function prepareProposal(s,p){
 assert(s.status==="active","Loop inactive");
 assert(p&&typeof p.id==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(p.id)&&p.expectedRevision===s.revision&&p.loop===s.loop,"Invalid or stale proposal");
 assert(["schedule","transaction","advance","acknowledge"].includes(p.kind),"Unsupported proposal");
 assert(typeof p.reason==="string"&&p.reason.trim()&&p.reason.length<=2000,"Reason required");
 assert(Array.isArray(p.refs)&&p.refs.length>0&&p.refs.length<=8&&p.refs.every(x=>typeof x==="string"&&x.trim()),"Canonical references required");
 const a=clone(p.payload);assert(a&&typeof a==="object"&&!Array.isArray(a),"Payload required");
 for(const k of ["dmApproved","evidence","consent","warned","itemVerified","expectedRevision"])assert(!Object.hasOwn(a,k),"Approval fields reserved to trusted host: "+k);
 if(p.kind==="schedule"){assert(typeof a.actor==="string"&&!inTransit(s,a.actor)&&s.world.pcs.some(x=>x.id===a.actor&&!x.dead),"Unknown or dead actor");assert(Number.isSafeInteger(a.seconds)&&a.seconds>0&&a.seconds%6===0,"Invalid duration");assert(["source-off","source-on","outlet","stop-outlet","extension","release","flags","note"].includes(a.type),"Unsupported action");assert(!s.decisions.length,"Outstanding event notices")}
 if(p.kind==="transaction")assert(Array.isArray(a.operations)&&a.operations.length>0&&a.operations.length<=30,"Operations required");
 if(p.kind==="transaction")assert(!a.operations.some(o=>["npc-combat-init","npc-health","npc-conditions","npc-resource-spent"].includes(o.type)),"NPC combat snapshots and expenditures require trusted host");
 if(p.kind==="advance")assert(Number.isInteger(a.target)&&a.target>=s.clock&&a.target<=s.deadline&&(a.target-s.clock)%6===0&&!s.decisions.length&&!contactPending(s),"Invalid advance");
 if(p.kind==="acknowledge")assert(s.decisions.some(d=>d.id===a.id),"Unknown event notice");
 return {id:p.id,loop:p.loop,expectedRevision:p.expectedRevision,kind:p.kind,reason:p.reason,refs:clone(p.refs),payload:a};
}

export function executeApproved(s,p,approval,ctx,reg,api){
 const proposal=prepareProposal(s,p);
 // Approval is supplied out of band by a trusted DM host. Never expose this method directly as an agent tool.
 assert(approval&&approval.dmApproved===true&&approval.proposalId===proposal.id&&approval.expectedRevision===s.revision&&approval.loop===s.loop&&JSON.stringify(approval.reviewedProposal)===JSON.stringify(proposal),"Exact current proposal approval required");
 assert(typeof approval.evidence==="string"&&approval.evidence.trim(),"Actual adjudication evidence required");
 const next=clone(s),a=proposal.payload;
 if(proposal.kind==="schedule")api.schedule(next,{...a,id:proposal.id,dmApproved:true,evidence:approval.evidence,consent:approval.consent===true,warned:approval.warned===true,itemVerified:approval.itemVerified===true},ctx);
 else if(proposal.kind==="transaction")api.applyWorldTransaction(next,{operations:a.operations,expectedRevision:next.revision,dmApproved:true,evidence:approval.evidence},reg);
 else if(proposal.kind==="advance")api.advance(next,a.target,ctx);
 else api.acknowledge(next,a.id,approval.evidence);
 next.baseline=s.baseline;
 next.log.push({clock:next.clock,type:"approved-proposal",id:proposal.id,refs:proposal.refs,evidence:approval.evidence});
 Object.assign(s,next);return {revision:s.revision,loop:s.loop,clock:s.clock,status:s.status,decisions:clone(s.decisions)};
}
