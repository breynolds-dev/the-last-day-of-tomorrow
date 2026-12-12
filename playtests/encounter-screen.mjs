// Defensive workload screen only; not a combat simulator or CR calculator.
export const profiles=[
  {
    "ac": 4,
    "temp": 25
  },
  {
    "ac": 5,
    "temp": 35
  },
  {
    "ac": 4,
    "temp": 40
  },
  {
    "ac": 6,
    "resist": true
  },
  {
    "ac": 5,
    "temp": 45,
    "exclude": [
      "mage"
    ]
  },
  {
    "ac": 5,
    "temp": 45
  },
  {
    "temp": 60,
    "resist": true
  },
  {
    "ac": 5,
    "temp": 65
  },
  {
    "ac": 5,
    "temp": 80
  },
  {
    "ac": 5,
    "temp": 50
  }
];
export function screen(records,profiles){const out=[];for(let i=0;i<records.length;i++)for(const v of records[i].variants)for(const level of [11,12,13])for(const size of [3,4,5,6])for(const resource of ["fresh","depleted"])for(let mask=0;mask<8;mask++){const p=profiles[i],bonus=level===13?10:9,attacks=size*(resource==="fresh"?3:2),dmg=resource==="fresh"?13:10;let work=0,tempWork=0,baseWork=0;for(const m of v.roster){const active=!p.exclude?.includes(m.ref.split(":").at(-1));const ac=m.ac[0]+(active&&!(mask&1)?p.ac||0:0),res=active&&!(mask&2)&&p.resist?.valueOf()?0.5:1,t=active&&!(mask&4)?p.temp||0:0;const hit=Math.min(.95,Math.max(.05,(21+bonus-ac)/20));const baseHit=Math.min(.95,Math.max(.05,(21+bonus-m.ac[0])/20));work+=m.count*m.hp/(hit*res);tempWork+=m.count*t/(hit*res);baseWork+=m.count*m.hp/baseHit;}const capacity=attacks*dmg;out.push({id:records[i].id,variant:v.id,level,size,resource,mask,bodyRounds:work/capacity,firstPoolRounds:(work+tempWork)/capacity,refreshBurden:tempWork/capacity,baseRounds:baseWork/capacity});}return out;}
