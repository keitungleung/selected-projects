const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const m=require('../web/music')
const html=readFileSync(join(__dirname,'../index.html'),'utf8')
const d=JSON.parse(html.match(/id="dataset">([^<]+)<\/script>/)[1])
const terms={advance:24000, marketing:10000, share:35, fee:12, growth:5, volatility:32, term:36}
const q={market:'Dune',media:'Film',start:5,months:6,assume:0}

test('rank within genre and round only the final sum',()=>{
  const example=d.scout.frames.at(-1)[d.scout.featured]
  assert.equal(m.score(example,d.scout.weights.Balanced),79)
  assert.equal(m.score({...example,pct:null},d.scout.weights.Balanced),null)
  assert.throws(()=>m.score(example,[0,0,0,0,0,0]))
  assert.equal(m.score({pct:[90,91],penalty:12},[5,5]),79)
})
test('replay never pads the top ten with known later outcomes',()=>{
  const actual=m.replay(d.scout,d.scout.weights.Balanced,10)
  assert.deepEqual(actual.map(w=>[w.ranked.hits,w.ranked.known,w.size.hits,w.size.known]),
    [[5,10,7,10],[5,9,6,8],[3,10,3,10],[9,10,3,10]])
  const altered=d.scout.frames.at(-1).map(r=>({...r,hit:!r.hit}))
  for(const weights of Object.values(d.scout.weights)){
    const order=rows=>m.scout(rows,weights).map(r=>r.artist)
    assert.deepEqual(order(altered),order(d.scout.frames.at(-1)))
  }
})
test('risk and opportunity scores remain bounded under all policies',()=>{
  for(const weights of Object.values(d.scout.weights)) for(const frame of d.scout.frames) {
    const rows=m.scout(frame,weights)
    assert.ok(rows.every(r=>r.score===null||r.score>=0&&r.score<=100))
    assert.ok(rows.every((r,i)=>!i||(rows[i-1].score??-1)>=(r.score??-1)))
  }
})
test('independent implementation agrees with all 240 Python treatment estimates',()=>{
  d.fans.panels.forEach((blocks,i)=>{
    const result=m.lift(blocks)
    assert.equal(Math.round(result.delta*1e6),d.fans.reference[i])
    assert.ok(result.low<=result.delta&&result.high>=result.delta)
  })
  const featured=m.lift(d.fans.panels[d.scout.featured])
  assert.ok(featured.naive<0&&featured.low>0)
})
test('each block alone needs no mix adjustment, both arms are required',()=>{
  for(const block of d.fans.panels[1])for(const step of [1,2,3]){
    const trial=m.lift([block],step)
    assert.equal(trial.naive,trial.delta)
  }
  assert.throws(()=>m.lift([]))
  assert.throws(()=>m.lift([[0,0,0,0,0,0,10,8,6,3]]))
})
test('metadata queues agree in both languages and show the cost of forced matches',()=>{
  const initial=m.resolve(d.identity.rows,84,8,new Map())
  assert.ok(initial.examples.every(r=>r.state===r.default))
  assert.deepEqual([initial.links,initial.correct,initial.known],[125,125,236])
  const loose=m.resolve(d.identity.rows,55,0,new Map())
  assert.equal(loose.links-loose.correct,34)
  assert.ok(loose.recall>initial.recall)
})
test('a manual link must honor contradictions and unlinks override auto-acceptance',()=>{
  const conflict=d.identity.rows.findIndex(r=>r.default==='Conflict')
  const id=d.identity.rows[conflict].options[0].code
  assert.throws(()=>m.resolve(d.identity.rows,84,8,new Map([[conflict,id]])))
  const linked=d.identity.rows.findIndex(r=>r.default==='Linked')
  const changed=m.resolve(d.identity.rows,84,8,new Map([[linked,null]]))
  assert.equal(changed.examples[linked].state,'Skipped')
  assert.equal(changed.links,124)
})
test('all sample dependencies participate in a clearance decision',()=>{
  const result=m.clearance(d.sync,'MX-006-0',q)
  assert.equal(result.trace.length,8)
  assert.deepEqual(result.findings.map(f=>f.ref),['MX-002-2/1','WK-001/1'])
  assert.equal(result.pass,false)
  assert.equal(m.clearance(d.sync,'MX-006-0',{...q,assume:1}).pass,true)
})
test('signature scenarios preserve all other blockers',()=>{
  const all=d.identity.masters
  let initial=0, projected=0
  for (const {code} of all) {
    const base=m.clearance(d.sync,code,q)
    const scenario=m.clearance(d.sync,code,{...q,assume:1})
    assert.deepEqual(scenario.findings,base.findings.filter(f=>f.issue!=='Consent missing'))
    initial+=Number(base.pass)
    projected+=Number(scenario.pass)
  }
  assert.deepEqual([initial,projected],[171,252])
  assert.equal(m.clearance(d.sync,'MX-006-0',{...q,assume:1,market:'All'}).pass,false)
})
test('missing dependencies, cycles, overclaims and gaps stop publication',()=>{
  const model=structuredClone(d.sync)
  const root='MX-001-0'
  model.nodes[root].links.push('unlisted',root)
  model.nodes[root].claims[0].bp=10500
  model.nodes['WK-001'].claims[0].bp=4000
  const issues=m.clearance(model,root,q).findings.map(f=>f.issue)
  for (const label of ['Dependency cycle','Missing asset','Overclaimed','Incomplete split'])
    assert.ok(issues.includes(label))
  assert.throws(()=>m.clearance(model,root,{...q,months:0}))
})
test('exclusive interval endpoint and shared composition traversal',()=>{
  const model=structuredClone(d.sync),root='MX-001-0'
  model.nodes[root].links.push('WK-001')
  const check=months=>m.clearance(model,root,{...q,assume:1,start:4,months})
  assert.equal(check(12).trace.length,2)
  assert.equal(check(12).pass,true)
  assert.equal(check(13).pass,false)
})
test('the month of recoupment can contain both applied and paid amounts',()=>{
  const result=m.settle([10001,12000,0],{advance:75,marketing:5,share:50,fee:0})
  assert.equal(result.recouped,2)
  assert.equal(result.months[0].applied,5001)
  assert.equal(result.months[1].paid,3501)
  assert.equal(result.balance,0)
})
test('conserve cash on each month across terms including full fees and no advance',()=>{
  for (const fee of [0,12,100]) for(const advance of [0,15,25000]) for(const share of [10,35,100]){
    const p={...terms,fee,advance,share}
    const result=m.settle([101,56001,0,20022],p)
    let received=0
    for(const r of result.months){
      received+=r.gross-r.cost
      assert.equal(r.label+r.artist+p.marketing*100,received)
      assert.equal(r.earned,r.applied+r.paid)
      assert.ok(r.balance>=0)
    }
    if(!advance) assert.equal(result.recouped,0)
  }
  assert.throws(()=>m.settle([-2],terms))
  assert.throws(()=>m.settle([20],{...terms,fee:101}))
})
test('counteroffer is the largest whole dollar advance recouped by at least 80%',()=>{
  const starting=d.scout.artists[d.scout.featured].receipts
  const {limit}=m.scenarios(starting,terms)
  assert.equal(limit,31346)
  assert.ok(m.scenarios(starting,{...terms,advance:limit}).recoup>=.8)
  assert.ok(m.scenarios(starting,{...terms,advance:limit+1}).recoup<.8)
})
test('fixed shocks permit comparisons and zero volatility is deterministic',()=>{
  assert.deepEqual(m.paths(1330,terms,10),m.paths(1330,{...terms,advance:0},10))
  const cash=m.paths(1300,{...terms,growth:0,volatility:0},2)
  assert.ok(cash.flat().every(n=>n===130000))
  assert.equal(m.scenarios(0,terms,4).loss,1)
  assert.equal(m.scenarios(0,terms,4).recoup,0)
})
