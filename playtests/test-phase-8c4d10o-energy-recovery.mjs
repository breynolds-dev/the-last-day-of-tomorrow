import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {seconds,schedule,adjudicate,abandonOutletWork,adjudicateContainment,queueControlWork,safe,reset,assertEnergy} from '../dm/runtime/state.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,playerState,prepareProposal} from '../dm/ai/interface.mjs';
import {ctx,reg,ids,A,B,E,route,hh,reject,approval,tx,init,to,walk,note,clue,work,isolate,outlet,release,classification,roundtrip} from './full-day-runtime-fixture.mjs';
const day=()=>{const d=init(),r=route('01');walk(d,r.steps[0].path);clue(d,'CL-28');walk(d,r.steps[2].path);to(d,seconds('16:00'));walk(d,[B,A,E]);note(d,ids,E,300,'Actual inspected accessible console and containment manifold');isolate(d,ids[0],'fallback');return d};
const queue=(d,sink,actor=ids[1])=>queueControlWork(d.s,approval(d,'Actual setup interval',{id:'recover-'+d.serial++,actor,operation:'outlet',control:'fallback',sink}),ctx);
const edit=(d,id,enabled,capacity,componentChanged)=>adjudicate(d.s,approval(d,'Actual temporary or changed outlet',{sink:{id,enabled,capacity,...(componentChanged===undefined?{}:{componentChanged})}}),ctx);
const abandon=(d,sink,abandoned=true)=>abandonOutletWork(d.s,approval(d,'Actual unfinished work deliberately abandoned',{sink,abandoned}),ctx);
const cell=(d,operation,id,extra={})=>adjudicateContainment(d.s,approval(d,'Verified actual physical cell and safety-line outcome',{operation,cell:id,...extra}),ctx);
const balances=d=>d.s.containment.cells.map(c=>c.balance);
const untilEmpty=d=>{while(d.s.status==='active'&&!safe(d.s)&&d.s.energy.stored>0)to(d,d.s.clock+6)};
const unsafeAttempt=d=>{assert(!safe(d.s));schedule(d.s,approval(d,'Actual attempted ordinary interlocked safeguard',{id:'unsafe-'+d.serial++,actor:ids[0],type:'release',seconds:60,consent:true,warned:true}),ctx);to(d,d.s.clock+60);assert.equal(d.s.status,'active');assert(!d.s.energy.safeguardDisengaged);assert.equal(classification(d).primary,null)};
const checkEnd=(d,name)=>{assertEnergy(d.s);assert(safe(d.s));assert.equal(d.s.status,'victory');roundtrip(d);console.log(name+' '+hh(d.s.clock)+' '+JSON.stringify(d.s.energy)+' cells '+JSON.stringify(balances(d)))};

// Exact previously reproduced blocker, temporary pause, explicit abandonment and component change.
{
 const d=day();work(d,ids[1],'outlet','fallback','return');queue(d,'return');
 edit(d,'return',false,12000);assert.equal(d.s.controlWork.outlet.done,1);assert(!d.s.pending.length);
 reject(d.s,()=>queue(d,'contain'));reject(d.s,()=>abandon(d,'contain'));reject(d.s,()=>abandon(d,'return',false));
 reject(d.s,()=>abandonOutletWork(d.s,{...approval(d,'stale',{sink:'return',abandoned:true}),expectedRevision:d.s.revision-1},ctx));
 roundtrip(d);abandon(d,'return');assert.equal(d.s.controlWork.outlet,null);assert.equal(d.s.sinkCapacity.return,12000);assert(!d.s.sinkEnabled.return);
 work(d,ids[1],'outlet','fallback','contain');queue(d,'contain');edit(d,'contain',true,10000,true);assert(!d.s.pending.length);assert.equal(d.s.controlWork.outlet,null);assert.equal(d.s.sinkCapacity.contain,10000);
 outlet(d,ids[1],'contain');to(d,d.s.clock+60);const before=d.s.energy.contained;
 edit(d,'return',true,12000);work(d,ids[2],'outlet','fallback','return');abandon(d,'return');
 assert.equal(d.s.energy.transfer,'contain');to(d,d.s.clock+60);assert(d.s.energy.contained>before);release(d,ids[0]);assert.equal(d.s.energy.contained,8220);checkEnd(d,'Abandoned partial project, previous transfer preserved');
}
// Timed setup canceled on actual disablement and cannot schedule a disabled outlet.
{
 const d=day(),timed=(sink)=>schedule(d.s,approval(d,'Actual timed setup',{id:'timed-'+d.serial++,actor:ids[1],type:'outlet',seconds:600,sink}),ctx);
 timed('return');to(d,d.s.clock+60);edit(d,'return',false,12000,true);assert(!d.s.pending.length);reject(d.s,()=>timed('return'));
 timed('contain');abandon(d,'contain');assert(!d.s.pending.length);assert.equal(d.s.energy.transfer,null);roundtrip(d);
}
// Actual first cell full, second partly filled; sealed damage retains energy; breach returns exact amount.
{
 const d=day();outlet(d,ids[1],'contain');to(d,d.s.clock+660);assert.deepEqual(balances(d),[4000,400,0]);assert.equal(d.s.energy.stored,3820);
 cell(d,'damage','cell-2',{sealedVerified:true});assert.deepEqual(balances(d),[4000,400,0]);assert.equal(d.s.sinkCapacity.contain,6900);assert.equal(d.s.energy.transfer,null);
 reject(d.s,()=>cell(d,'damage','cell-2',{sealedVerified:true}));
 cell(d,'breach','cell-1',{returnLineAvailable:true});assert.deepEqual(balances(d),[0,400,0]);assert.equal(d.s.energy.stored,7820);assert.equal(d.s.energy.contained,400);assert.equal(d.s.sinkCapacity.contain,2900);
 reject(d.s,()=>cell(d,'breach','cell-1',{returnLineAvailable:true}));reject(d.s,()=>edit(d,'contain',true,10000));roundtrip(d);
 outlet(d,ids[2],'return');release(d,ids[0]);assert.equal(d.s.energy.returned,7820);assert.equal(d.s.energy.contained,400);assert.equal(classification(d).primary,'END-08');assert.equal(d.s.clock,seconds('17:19')+6);checkEnd(d,'Sealed damage and exact safety return');
}
// Filled breach with unavailable line: held unsafe balance, interlock, actual recovery OR actual uncontrolled release/reset.
{
 const d=day();outlet(d,ids[1],'contain');untilEmpty(d);assert.deepEqual(balances(d),[4000,3500,720]);assert(safe(d.s));
 cell(d,'breach','cell-2',{returnLineAvailable:false});assert(!safe(d.s));assert(!d.s.world.flags.includes('energy-safe'));assert.equal(d.s.energy.stored,0);assert.deepEqual(balances(d),[4000,3500,720]);roundtrip(d);
 reject(d.s,()=>cell(d,'recover','cell-2',{returnLineAvailable:false}));reject(d.s,()=>cell(d,'unsafe-release',null,{releaseVerified:false}));
 // External actual unsafe release is a different outcome from pressing the normal interlock.
 const failed=decodeSave(encodeSave(d.s,ctx,reg),ctx,reg);
 adjudicateContainment(failed,{dmApproved:true,expectedRevision:failed.revision,evidence:'Actual uncontrolled release with failed safety line; collapse adjudicated',operation:'unsafe-release',releaseVerified:true},ctx);
 assert.equal(failed.status,'reset-required');assert.equal(failed.resetReason,'unsafe-containment-release');assertEnergy(failed);assert.equal(failed.energy.contained,8220);assert.equal(failed.energy.stored,0);
 const loaded=decodeSave(encodeSave(failed,ctx,reg),ctx,reg);reset(loaded,ctx);assert.deepEqual(loaded.containment.cells.map(c=>[c.status,c.balance]),[['intact',0],['intact',0],['intact',0]]);assert(loaded.containment.returnLine);assert.equal(loaded.sinkCapacity.contain,10000);assert.equal(loaded.history[0].reason,'unsafe-containment-release');
 unsafeAttempt(d);cell(d,'recover','cell-2',{returnLineAvailable:true});assert.equal(d.s.energy.stored,3500);assert.equal(d.s.energy.contained,4720);assert.deepEqual(balances(d),[4000,0,720]);
 reject(d.s,()=>cell(d,'recover','cell-2',{returnLineAvailable:true}));outlet(d,ids[2],'return');release(d,ids[0]);assert.equal(d.s.energy.returned,3500);assert.equal(d.s.clock,seconds('17:15')+18);checkEnd(d,'Unavailable line, failed interlock, verified recovery');
}
// Late extended loop: a real returned breach can cross the hard vessel ceiling immediately.
{
 const d=init({hourglass:true}),r=route('08');walk(d,r.steps[0].path);clue(d,'CL-50');note(d,ids,'LOC-OL-03',900,'Actual Hourglass loan and delivery');
 tx(d,'Actual Hourglass held',[{type:'item-transfer',id:'ART-22',fromLocation:'LOC-OL-03',status:'held',holder:ids[0]}]);
 schedule(d.s,approval(d,'Actual charged Hourglass extension',{id:'extension-hard-cap',actor:ids[0],type:'extension',seconds:6,itemVerified:true}),ctx);to(d,d.s.clock+6);tx(d,'Actual spent Hourglass',[{type:'item-charge',id:'ART-22',holder:ids[0],delta:-1}]);
 walk(d,r.steps[3].path);clue(d,'CL-28');walk(d,r.steps[6].path);to(d,seconds('16:00'));walk(d,[B,A,E]);note(d,ids,E,300,'Actual intact bank access, source remains connected');
 outlet(d,ids[1],'contain');to(d,d.s.clock+114);
 schedule(d.s,approval(d,'Actual stop after 20 flow intervals',{id:'stop-hard-cap',actor:ids[1],type:'stop-outlet',seconds:6}),ctx);to(d,d.s.clock+6);assert.equal(d.s.energy.contained,800);
 to(d,seconds('18:29'));assert.equal(d.s.status,'active');assert.equal(d.s.energy.drawn,12560);assert.equal(d.s.energy.stored,11760);
 cell(d,'breach','cell-1',{returnLineAvailable:true});assert.equal(d.s.status,'reset-required');assert.equal(d.s.resetReason,'hard-capacity');assert.equal(d.s.energy.stored,12560);assert.equal(d.s.energy.contained,0);assertEnergy(d.s);roundtrip(d);
}
// Legacy save: never guess per-cell occupancy; actual adoption sums to existing balance/capacity.
{
 const d=day();outlet(d,ids[1],'contain');to(d,d.s.clock+60);const actual=structuredClone(d.s.containment);
 delete d.s.containment;roundtrip(d);assert.equal(d.s.containment,undefined);
 reject(d.s,()=>cell(d,'breach','cell-1',{returnLineAvailable:true}));
 const bad=structuredClone(actual.cells);bad[0].balance++;
 reject(d.s,()=>cell(d,'adopt',null,{cells:bad,returnLineAvailable:true}));
 cell(d,'adopt',null,{cells:actual.cells,returnLineAvailable:true});assert.deepEqual(d.s.containment,actual);roundtrip(d);
 for(const mutate of [s=>s.containment.cells[0].balance++,s=>s.containment.cells[1].status='bogus',s=>s.containment.cells.reverse(),s=>s.sinkCapacity.contain--]){const s=structuredClone(d.s);mutate(s);assert.throws(()=>validateSave(s,ctx,reg))}
 assert.deepEqual(compactState(d.s).containment,actual);assert(!Object.hasOwn(playerState(d.s,ids[0],[]),'containment'));
 for(const kind of ['containment','abandon-outlet','sink'])assert.throws(()=>prepareProposal(d.s,{id:'forged',loop:d.s.loop,expectedRevision:d.s.revision,kind,reason:'test',refs:['Phase6A'],payload:{}}));
 // Real CLI, isolated scratch save. Stale command must not modify file.
 const dir=mkdtempSync(join(tmpdir(),'everwick-cell-'));try{
  const file=join(dir,'save.json'),a=join(dir,'approval.json');writeFileSync(file,encodeSave(d.s,ctx,reg));
  const run=(command)=>spawnSync(process.execPath,['dm/runtime/cli.mjs',command,file,a],{encoding:'utf8'});
  writeFileSync(a,JSON.stringify(approval(d,'Actual sealed cell damage',{operation:'damage',cell:'cell-1',sealedVerified:true})));
  assert.equal(run('containment').status,0);const bytes=readFileSync(file,'utf8'),s=decodeSave(bytes,ctx,reg);assert.equal(s.containment.cells[0].status,'sealed-damaged');
  assert.notEqual(run('containment').status,0);assert.equal(readFileSync(file,'utf8'),bytes);
  const status=run('status');assert.equal(status.status,0);assert.equal(JSON.parse(status.stdout).containment.cells[0].balance,400);
  const command=(cmd,extra)=>{const current=decodeSave(readFileSync(file,'utf8'),ctx,reg);writeFileSync(a,JSON.stringify({dmApproved:true,expectedRevision:current.revision,evidence:'Actual CLI-approved interaction',...extra}));const result=run(cmd);assert.equal(result.status,0,result.stderr);return decodeSave(readFileSync(file,'utf8'),ctx,reg)};
  assert.equal(command('sink',{sink:{id:'return',enabled:false,capacity:12000,componentChanged:true}}).sinkEnabled.return,false);
  assert.equal(command('work',{id:'cli-work',actor:ids[1],operation:'outlet',control:'fallback',sink:'contain'}).pending.length,1);
  assert.equal(command('abandon-outlet',{sink:'contain',abandoned:true}).pending.length,0);

 }finally{rmSync(dir,{recursive:true,force:true})}
}
console.log('Outlet abandonment, actual component replacement, ordered cells, sealed damage, breach/return, unsafe release, legacy adoption and trusted CLI passed');
