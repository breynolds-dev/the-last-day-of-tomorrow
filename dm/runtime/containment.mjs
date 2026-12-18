// Campaign Phase6A physical containment cells: fill in 400/350/250 DEU order.
// All balances and capacities are integer tenths. No new sink or energy destination.
const ratings=[4000,3500,2500];
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
export const freshContainment=()=>({cells:ratings.map((_,i)=>({id:'cell-'+(i+1),status:'intact',balance:0})),returnLine:true});
const room=(c,i)=>c.status==='intact'?ratings[i]-c.balance:0;
export const containmentCapacity=c=>c.cells.reduce((n,x,i)=>n+x.balance+room(x,i),0);
export const containmentUnsafe=s=>!!s.containment?.cells.some(c=>c.status==='breached'&&c.balance>0);
export function validateContainment(s){
 if(!Object.hasOwn(s,'containment'))return true; // legacy aggregate; never guess named cell balances
 const c=s.containment;
 check(c&&Object.keys(c).sort().join(',')==='cells,returnLine'&&typeof c.returnLine==='boolean'&&Array.isArray(c.cells)&&c.cells.length===3,'Invalid containment record');
 for(const [i,x] of c.cells.entries())check(x&&Object.keys(x).sort().join(',')==='balance,id,status'&&x.id==='cell-'+(i+1)&&['intact','sealed-damaged','breached'].includes(x.status)&&Number.isInteger(x.balance)&&x.balance>=0&&x.balance<=ratings[i],'Invalid containment cell');
 check(c.cells.reduce((n,x)=>n+x.balance,0)===s.energy.contained,'Containment cell balance mismatch');
 check(containmentCapacity(c)===s.sinkCapacity.contain,'Containment cell capacity mismatch');
 return true;
}
export function fillContainment(s,n){
 if(!s.containment)return; // legacy balance remains aggregate until actual trusted adoption
 let left=n;
 for(const [i,c] of s.containment.cells.entries()){const add=Math.min(left,room(c,i));c.balance+=add;left-=add}
 check(left===0,'Containment overflow');
}
// Compatibility for earlier whole-bank capacity API: only a unique exact subset
// of currently empty intact cells may be lost. Never invent a filled-cell debit.
export function reduceContainment(s,capacity){
 if(!s.containment||capacity===s.sinkCapacity.contain)return;
 const choices=[],c=s.containment;
 for(let mask=1;mask<8;mask++){
  const indices=[0,1,2].filter(i=>mask&(1<<i));
  if(indices.every(i=>c.cells[i].status==='intact'&&c.cells[i].balance===0)&&s.sinkCapacity.contain-indices.reduce((n,i)=>n+ratings[i],0)===capacity)choices.push(indices);
 }
 check(choices.length===1,'Actual named cell change required; cannot invent capacity or lose filled balance');
 for(const i of choices[0])c.cells[i].status='breached';
}
export function changeContainment(s,a){
 const op=a.operation;
 if(op==='adopt'){
  check(!Object.hasOwn(s,'containment')&&Array.isArray(a.cells)&&a.cells.every(c=>c.status==='intact'||c.status==='breached'&&c.balance===0)&&typeof a.returnLineAvailable==='boolean','Actual legacy cell accounting required');
  s.containment={cells:structuredClone(a.cells),returnLine:a.returnLineAvailable};validateContainment(s);return {changed:false,returned:0};
 }
 check(s.containment,'Legacy aggregate requires trusted named-cell adoption');
 const c=s.containment;
 if(op==='unsafe-release'){
  check(a.releaseVerified===true&&!c.returnLine&&containmentUnsafe(s),'Actual uncontrolled release from a filled breach with unavailable safety line required');
  return {changed:false,returned:0,reset:true};
 }
 const cell=c.cells.find(x=>x.id===a.cell);check(cell,'Unknown containment cell');
 let returned=0;
 if(op==='damage'){
  check(cell.status==='intact'&&a.sealedVerified===true,'Actual damage with verified sealed cell required');cell.status='sealed-damaged';
 }else if(op==='breach'){
  check(cell.status!=='breached'&&typeof a.returnLineAvailable==='boolean','Actual new breach and verified safety-line state required');cell.status='breached';c.returnLine=a.returnLineAvailable;
  if(c.returnLine){returned=cell.balance;cell.balance=0;}
 }else if(op==='recover'){
  check(cell.status==='breached'&&cell.balance>0&&a.returnLineAvailable===true,'Actual unrecovered balance and verified restored safety line required');c.returnLine=true;returned=cell.balance;cell.balance=0;
 }else throw Error('Unknown containment operation');
 s.energy.contained-=returned;s.energy.stored+=returned;
 s.sinkCapacity.contain=containmentCapacity(c);
 validateContainment(s);
 return {changed:true,returned};
}
