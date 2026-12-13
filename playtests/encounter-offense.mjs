// Attack-roll screening only; selected ordinary attack sequences, not a combat simulator.
export const base={
  "animated-armor": [
    2,
    4,
    5.5,
    3.5
  ],
  "black-pudding": [
    1,
    5,
    17,
    14
  ],
  "ochre-jelly": [
    1,
    4,
    12.5,
    10.5
  ],
  "fire-elemental": [
    2,
    6,
    10,
    7
  ],
  "mimic": [
    1,
    5,
    12,
    9
  ],
  "mage": [
    3,
    6,
    16.5,
    13.5
  ],
  "wight": [
    2,
    4,
    11,
    9
  ],
  "wraith": [
    1,
    6,
    21,
    18
  ],
  "vrock": [
    2,
    6,
    20.5,
    17.5
  ],
  "invisible-stalker": [
    3,
    7,
    11,
    7
  ],
  "shield-guardian": [
    2,
    7,
    18,
    14
  ],
  "flesh-golem": [
    2,
    7,
    17.5,
    13.5
  ],
  "deva": [
    2,
    8,
    25.5,
    21.5
  ],
  "air-elemental": [
    2,
    8,
    14,
    9
  ],
  "stone-golem": [
    2,
    10,
    24,
    18
  ],
  "iron-golem": [
    2,
    12,
    31,
    24
  ],
  "water-elemental": [
    2,
    7,
    13,
    9
  ]
};
export const profiles={
  "ENC-09": {
    "bonus": 9,
    "every": true
  },
  "ENC-10": {
    "bonus": 9,
    "every": true
  },
  "ENC-11": {
    "bonus": 9,
    "every": true
  },
  "ENC-12": {
    "bonus": 9
  },
  "ENC-13": {
    "bonus": 9,
    "eligible": [
      "wight"
    ]
  },
  "ENC-14": {
    "bonus": 9
  },
  "ENC-15": {
    "accuracy": 4
  },
  "ENC-16": {
    "bonus": 13.5
  },
  "ENC-17": {
    "response": true
  },
  "ENC-18": {
    "bonus": 9
  }
};
export function offense(records,base,profiles){const out=[];for(const e of records)for(const v of e.variants)for(const ac of [16,18,20,22])for(const size of [3,4,5,6])for(const level of [11,12,13])for(const health of ["fresh","depleted"])for(const off of [false,true]){const p=profiles[e.id];let damage=0;const hit=(bonus)=>Math.max(.05,Math.min(.95,(21+bonus-ac)/20));for(const m of v.roster){const id=m.ref.split(":").at(-1),[n,a,d,c]=base[id],h=hit(a+(off?0:p.accuracy||0));let dpr=n*(h*d+.05*c);if(!off&&p.bonus&&(!p.eligible||p.eligible.includes(id))){const q=1-(1-h)**n;dpr+=p.bonus*(p.every?n*(h+.05):q*(1+.05/h));}damage+=m.count*dpr;}if(!off&&p.response){const stone=v.roster.some(m=>m.ref.endsWith(":stone-golem"));damage+=stone?hit(9)*22+.05*22:hit(10)*36+.05*36;}const hp=size*(8*level+8)*(health==="fresh"?1:.5);out.push({id:e.id,variant:v.id,ac,size,level,health,off,damage,hp,share:damage/hp});}return out;}
