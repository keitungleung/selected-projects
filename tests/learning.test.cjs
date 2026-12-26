const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const L=require('../web/learning')
const html=readFileSync(join(__dirname,'../index.html'),'utf8')
const model=JSON.parse(html.match(/id="dataset">([^<]+)<\/script>/)[1]).scout
const run=L.fit(model,36)
const artist=run.rows.find(r=>r.artist===model.featured)
const trained=run.models[artist.fold]
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,`${x} != ${y}`)

test('no training artist or unresolved outcome crosses a forecast boundary',()=>{
  for(const week of [20,28,36]) {
    const testArtists=new Set()
    for(let k=0;k<5;k++){
      const {train,test}=L.partition(model,week,k)
      for(const r of test) {
        assert.equal(r.week,week)
        assert.ok(!('y' in r) && !('hit' in r))
        assert.ok(!testArtists.has(r.artist))
        testArtists.add(r.artist)
      }
      assert.ok(train.every(r=>r.artist%5!==k && r.week+8<=week && [0,1].includes(r.y)))
    }
    const frame=model.frames[model.weeks.indexOf(week)]
    assert.deepEqual(testArtists,new Set(frame.filter(r=>model.eligible.includes(r.status)&&r.raw).map(r=>r.artist)))
  }
  assert.throws(()=>L.partition(model,12,1),/No prior/)
})

test('changing future observations and test labels cannot change the fitted forecasts',()=>{
  const altered=structuredClone(model)
  altered.frames[2]=altered.frames[2].map(r=>({...r,hit:!r.hit}))
  altered.frames[3]=[]
  assert.deepEqual(L.fit(altered,28,10).rows,L.fit(model,28,10).rows)
})

test('training is seeded, loss decreases and the network is sensitive to inputs',()=>{
  assert.deepEqual(L.fit(model,36).rows,run.rows)
  for(const m of run.models)assert.ok(m.loss.at(-1)<m.loss[0])
  const changed=artist.x.slice()
  changed[0]=-60
  assert.notEqual(trained.predict(changed).net,artist.net)
  assert.notEqual(L.fit(model,36,60,42).rows[0].net,run.rows[0].net)
  assert.ok(run.rows.every(r=>[r.blend,r.peers,r.base,r.net].every(p=>p>=0&&p<=1)))
})

test('distinct neighbors vote once and blend equally with the network',()=>{
  for(const r of run.rows){
    const m=run.models[r.fold], peers=m.neighbors(m.standard(r.x))
    assert.equal(new Set(peers.map(p=>p.artist)).size,15)
    assert.ok(peers.every((p,i)=>p.artist!==r.artist && (!i || p.d>=peers[i-1].d)))
    near(r.peers,peers.filter(p=>p.y===1).length/15)
    near(r.blend,(r.peers+r.net)/2)
  }
})

test('all eight feature allocations add to the prediction and a constant feature gets zero',()=>{
  const atMean=L.explain(trained,trained.center)
  assert.ok(atMean.effects.every(v=>v===0))
  for(const r of run.rows.slice(0,14)){
    const e=L.explain(run.models[r.fold],r.x)
    near(e.reference+e.effects.reduce((a,b)=>a+b),r.net)
    near(e.net,r.net)
  }
  const x=artist.x.slice()
  x[2]=trained.center[2]
  near(L.explain(trained,x).effects[2],0)
})

test('changing a review threshold cannot change Brier error or calibration',()=>{
  const low=L.evaluate(model,run,36,'blend',0), high=L.evaluate(model,run,36,'blend',1)
  assert.equal(low.picked,116)
  assert.equal(high.picked,0)
  assert.equal(low.hits,high.missed)
  assert.equal(low.brier,high.brier)
  assert.deepEqual(low.bins,high.bins)
  assert.equal(low.bins.reduce((n,b)=>n+b.n,0),116)
  assert.throws(()=>L.evaluate(model,run,20),/Misaligned/)
})

test('published comparison includes the reversal at week 28 and missing outcomes',()=>{
  for(const [week,expected] of [[20,146],[28,112],[36,116]]){
    const output=week===36?run:L.fit(model,week)
    const neural=L.evaluate(model,output,week,'net'), base=L.evaluate(model,output,week,'base')
    assert.equal(neural.rows.length,expected)
    assert.equal(neural.brier<base.brier,week!==28)
    const independent=neural.rows.map(r=>(r.p-r.y)**2).reduce((a,b)=>a+b)/expected
    near(neural.brier,independent)
  }
})
