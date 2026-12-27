const test=require('node:test')
const assert=require('node:assert/strict')
const Bill=require('../web/bill')

const rules={slots:1,duration:90,budget:2600,lock:null,unique:true,guests:false}
const artist=(id,host,raw,ai,solo=host)=>({
  ...Bill.terms(id,{name:'Act '+id,draw:200,genre:id%3}),host,solo,raw,ai
})
const pool=[artist(0,100,[0,null],.1),artist(1,66,[90,96],.3),artist(2,28,[null,70],.9)]
const pick=(r,key)=>r.plans[key].acts.map(a=>a.id)

test('a guest zero counts, a blank has no weight and all three bills are scored across objectives',()=>{
  const result=Bill.festival(pool,rules)
  assert.deepEqual(result.roster.map(a=>a.group),[50,84,49])
  assert.deepEqual(pick(result,'group'),[1])
  assert.deepEqual(pick(result,'solo'),[0])
  assert.deepEqual(pick(result,'ai'),[2])
  assert.deepEqual(result.plans.group.totals,{group:84,solo:66,ai:.3})
  assert.deepEqual(result.plans.solo.totals,{group:50,solo:100,ai:.1})
  assert.deepEqual(result.plans.ai.totals,{group:49,solo:28,ai:.9})
  assert.equal(result.ties.filter(a=>a.on.length===1).length,3)
})

test('partial guests-only voting restricts every lineup to the same artist pool',()=>{
  const acts=[...pool,artist(3,100,[null,null],1),artist(4,null,[100,100],1)]
  const result=Bill.festival(acts,{...rules,guests:true})
  assert.deepEqual(result.roster.map(a=>a.group),[0,93,70])
  assert.deepEqual(pick(result,'group'),[1])
  assert.deepEqual(pick(result,'solo'),[0])
  assert.deepEqual(pick(result,'ai'),[2])
  assert.deepEqual(Bill.festival(acts,{...rules,guests:true,lock:3}).plans,{})
  assert.deepEqual(Bill.festival(acts.slice(3),{...rules,guests:true}).plans,{})
})

test('a personal comparison never double counts a guest and an edit replaces their previous rating',()=>{
  const personal=pool.map(a=>({...a,solo:a.raw[0]??40}))
  const first=Bill.festival(personal,rules)
  assert.deepEqual(pick(first,'solo'),[1])
  assert.deepEqual(pick(first,'group'),[1])
  assert.equal(first.plans.group.totals.group,84)
  const revised=Bill.festival([artist(0,100,[99,null],.1,99),...personal.slice(1)],rules)
  assert.deepEqual(pick(revised,'group'),[0])
  assert.deepEqual(pick(revised,'ai'),pick(first,'ai'))
  assert.equal(revised.plans.group.totals.group,99.5)
})

test('host alone, no training week, empty pool and unaffordable headliner never fabricate votes or forecasts',()=>{
  const early=pool.map(a=>({...a,ai:null,raw:[]}))
  const r=Bill.festival(early,rules)
  assert.deepEqual(r.keys,['group','solo'])
  assert.deepEqual(pick(r,'group'),pick(r,'solo'))
  assert.deepEqual(r.plans.group.totals,{group:100,solo:100})
  assert.deepEqual(Bill.festival([],{...rules}).plans,{})
  assert.deepEqual(Bill.festival(pool,{...rules,lock:2,budget:900}).plans,{})
})

test('every possible vote count keeps integer units and correct averages for up to 24 scouts',()=>{
  const acts=Array.from({length:25},(_,i)=>artist(i,100,Array(i).fill(99),.5))
  const r=Bill.festival(acts,{...rules,slots:6,budget:12000,duration:270,unique:false})
  for(const a of r.roster){
    assert.equal(a.group,(100+a.id*99)/(1+a.id))
    assert.ok(Number.isSafeInteger(a.units.group*6))
  }
  assert.deepEqual(pick(r,'group'),[0,1,2,3,4,5])
})

test('a single pin, genre restriction, curfew and budget govern all three searches',()=>{
  const acts=[...pool,artist(3,99,[100,100],.87)]
  const result=Bill.festival(acts,{...rules,slots:3,lock:0,duration:85})
  for(const p of Object.values(result.plans)){
    assert.equal(p.acts.length,2)
    assert.ok(p.minutes<=85&&p.cost<=rules.budget)
    assert.equal(p.schedule.at(-1).id,0)
    assert.ok(!p.acts.some(a=>a.id===3))
  }
  assert.equal(result.ties[0].on.length,3)
})
